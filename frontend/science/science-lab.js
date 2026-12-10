/* NEXUS science lab: pure calculations, no DOM, network or storage.
 * Callers normalize timestamps to interval boundaries and quality-screen source values.
 * No implicit unit conversion, spatial interpolation, or missing-value imputation.
 */
function createScienceLab() {
    const finite = v => typeof v === 'number' && Number.isFinite(v);
    const mean = a => a.reduce((s,v)=>s+v,0)/a.length;
    const median = a => {
        const sorted = [...a].sort((x,y)=>x-y), m = Math.floor(sorted.length/2);
        if(sorted.length%2)return sorted[m];
        const lo=sorted[m-1],hi=sorted[m];
        return lo<0&&hi>0 ? (lo+hi)/2 : lo+(hi-lo)/2;
    };
    function timestamp(v) {
        if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(v)) throw Error('Explicit offset timestamp required');
        const date=v.slice(0,10), midnight=Date.parse(date+'T00:00:00Z');
        if(!Number.isFinite(midnight)||new Date(midnight).toISOString().slice(0,10)!==date||+v.slice(11,13)>23||+v.slice(14,16)>59||+v.slice(17,19)>59) throw Error('Invalid timestamp');
        const t=Date.parse(v);
        if(!Number.isFinite(t)) throw Error('Invalid timestamp');
        return t;
    }
    function interval(s) {
        const start=timestamp(s.start),end=timestamp(s.end);
        if(start>=end)throw Error('Invalid interval');
        return {start,end,key:start+'|'+end};
    }
    function index(samples) {
        const out=new Map();
        for(const s of samples){
            const t=interval(s);
            if(out.has(t.key))throw Error('Duplicate interval: select one series/snapshot first');
            out.set(t.key,{...t,sample:s});
        }
        return out;
    }
    const usable = s => s?.quality==='valid' && finite(s.value);
    function match(a,b) {
        const x=index(a),y=index(b),pairs=[];
        for(const [key,p] of x) {
            const q=y.get(key);
            if(q&&usable(p.sample)&&usable(q.sample))pairs.push([p,q]);
        }
        pairs.sort((p,q)=>p[0].start-q[0].start);
        return {pairs,leftCount:x.size,rightCount:y.size,matched:pairs.length};
    }
    function quality(samples) {
        const rows=[...index(samples).values()];
        const valid=rows.filter(r=>usable(r.sample)).length;
        return {total:rows.length,valid,unusable:rows.length-valid,
            fraction:rows.length?valid/rows.length:null,
            note:'Coverage of supplied intervals only; expected time grid not inferred'};
    }
    function correlation(a,b,{minPairs=10}={}) {
        if(!Number.isInteger(minPairs)||minPairs<3)throw Error('minPairs must be at least 3');
        const {pairs,leftCount,rightCount,matched}=match(a,b);
        const info={leftCount,rightCount,matched,coefficient:null};
        if(matched<minPairs)return {...info,reason:'insufficient_pairs'};
        const x=pairs.map(([p])=>p.sample.value),y=pairs.map(([,q])=>q.sample.value);
        const mx=mean(x),my=mean(y);
        let xx=0,yy=0,xy=0;
        for(let i=0;i<x.length;i++){const dx=x[i]-mx,dy=y[i]-my;xx+=dx*dx;yy+=dy*dy;xy+=dx*dy}
        if(!xx||!yy)return {...info,reason:'constant_series'};
        const coefficient=xy/(Math.sqrt(xx)*Math.sqrt(yy));
        if(!finite(coefficient))return {...info,reason:'numeric_overflow'};
        return {...info,coefficient:Math.max(-1,Math.min(1,coefficient)),reason:null,note:'Pearson correlation, not evidence of causation'};
    }
    function verifyForecast(observation,forecast,{mapping=null,minPairs=1,leadMinHours=0,leadMaxHours=Infinity}={}) {
        if(observation.kind!=='OBS'||forecast.kind!=='FCST')throw Error('OBS and FCST required');
        for(const series of [observation,forecast]){
            if(![series.metric,series.unit,series.location,series.source,series.aggregation].every(v=>typeof v==='string'&&v.trim()))throw Error('Series metadata required');
        }
        if(observation.metric!==forecast.metric||observation.unit!==forecast.unit||observation.aggregation!==forecast.aggregation)throw Error('Metric, unit and aggregation must match');
        if(!mapping||mapping.observationLocation!==observation.location||mapping.forecastLocation!==forecast.location||typeof mapping.method!=='string'||!mapping.method.trim())throw Error('Explicit spatial mapping required');
        if(!Number.isInteger(minPairs)||minPairs<1||!finite(leadMinHours)||leadMinHours<0||!(leadMaxHours>leadMinHours))throw Error('Invalid verification settings');
        const {pairs,leftCount,rightCount,matched}=match(observation.samples,forecast.samples);
        const errors=[];
        let excludedTiming=0,excludedLead=0;
        for(const [o,f] of pairs){
            let run,issued;
            try{run=timestamp(f.sample.modelRunAt);issued=timestamp(f.sample.issuedAt)}catch{excludedTiming++;continue}
            // Only forecasts issued before the target interval starts; unknown issuance is excluded.
            if(run>issued||issued>f.start){excludedTiming++;continue}
            const lead=(f.start-run)/3600000;
            if(lead<leadMinHours||lead>=leadMaxHours){excludedLead++;continue}
            errors.push({start:o.sample.start,end:o.sample.end,observed:o.sample.value,forecast:f.sample.value,error:f.sample.value-o.sample.value,leadHours:lead});
        }
        const result={leftCount,rightCount,matched,verified:errors.length,excludedTiming,excludedLead,
            bias:null,mae:null,rmse:null,errors,mapping:{...mapping}};
        if(errors.length<minPairs)return {...result,reason:'insufficient_verified_pairs'};
        const es=errors.map(x=>x.error);
        const bias=mean(es),mae=mean(es.map(Math.abs)),rmse=Math.sqrt(mean(es.map(x=>x*x)));
        if(![bias,mae,rmse].every(finite))return {...result,reason:'numeric_overflow'};
        return {...result,bias,mae,rmse,reason:null};
    }
    function anomalies(history,target,{minSamples=20,zThreshold=3.5,absoluteThreshold=null}={}) {
        if(!Number.isInteger(minSamples)||minSamples<3||!finite(zThreshold)||zThreshold<=0||(absoluteThreshold!==null&&(!finite(absoluteThreshold)||absoluteThreshold<=0)))throw Error('Invalid anomaly settings');
        const t=interval(target);
        const previous=[...index(history).values()].filter(x=>x.end<=t.start&&usable(x.sample)).map(x=>x.sample.value);
        const out={sampleCount:previous.length,median:null,mad:null,robustZ:null,flag:null};
        if(!usable(target)||previous.length<minSamples)return {...out,reason:'insufficient_valid_data'};
        const center=median(previous),deviations=previous.map(x=>Math.abs(x-center)),delta=target.value-center;
        if(!finite(center)||!deviations.every(finite)||!finite(delta))return {...out,reason:'numeric_overflow'};
        const mad=median(deviations);
        if(!finite(mad))return {...out,reason:'numeric_overflow'};
        if(!mad)return {...out,median:center,mad,flag:absoluteThreshold===null?null:Math.abs(delta)>=absoluteThreshold,reason:'zero_mad'};
        const z=0.67448975*delta/mad;
        if(!finite(z))return {...out,median:center,mad,reason:'numeric_overflow'};
        return {...out,median:center,mad,robustZ:z,flag:Math.abs(z)>=zThreshold&&(absoluteThreshold===null||Math.abs(delta)>=absoluteThreshold),reason:null};
    }
    function gaussianPlume({emissionGs,windMs,crosswindM,heightM,effectiveStackM,sigmaYM,sigmaZM}) {
        if(![emissionGs,windMs,crosswindM,heightM,effectiveStackM,sigmaYM,sigmaZM].every(finite)||emissionGs<0||windMs<=0||heightM<0||effectiveStackM<0||sigmaYM<=0||sigmaZM<=0)throw Error('Invalid plume parameters');
        // Steady point source with ground reflection; supplied dispersion widths at a chosen downwind distance.
        const cross=Math.exp(-0.5*(crosswindM/sigmaYM)**2);
        const vertical=Math.exp(-0.5*((heightM-effectiveStackM)/sigmaZM)**2)+Math.exp(-0.5*((heightM+effectiveStackM)/sigmaZM)**2);
        const concentrationUgM3=1e6*emissionGs/(2*Math.PI*windMs*sigmaYM*sigmaZM)*cross*vertical;
        if(!finite(concentrationUgM3))throw Error('Plume calculation overflow');
        return {concentrationUgM3,note:'Educational steady-state idealization; not an observation, operational forecast or regulatory assessment'};
    }
    return {quality,correlation,verifyForecast,anomalies,gaussianPlume};
}
