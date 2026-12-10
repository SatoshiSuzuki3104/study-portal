const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../../frontend/science/science-lab.js'),'utf8');
const lab=vm.runInNewContext(code+'\ncreateScienceLab()',{});
const start=i=>new Date(Date.UTC(2026,11,7,i)).toISOString();
const sample=(i,value,quality='valid')=>({start:start(i),end:start(i+1),value,quality});
const series=(kind,samples)=>({kind,metric:'AIR.07',unit:'ug/m3',aggregation:'hourly mean',source:kind==='OBS'?'station':'model',location:kind==='OBS'?'station-a':'grid-a',samples});
const mapping={observationLocation:'station-a',forecastLocation:'grid-a',method:'explicit nearest grid'};
const forecasts=(values)=>values.map((v,i)=>({...sample(i,v),modelRunAt:start(-6),issuedAt:start(-3)}));
test('quality excludes missing values and does not invent expected coverage',()=>{
    const q=lab.quality([sample(0,0),sample(1,null),sample(2,10,'invalid')]);
    assert.equal(q.valid,1);assert.equal(q.unusable,2);assert.equal(q.fraction,1/3);
    assert.equal(lab.quality([]).fraction,null);
});
test('correlation aligns intervals and excludes invalid values',()=>{
    const x=[sample(0,0),sample(1,1),sample(2,2),sample(3,3),sample(4,100,'invalid')];
    const y=[sample(1,6),sample(2,4),sample(3,2),sample(4,500)];
    const r=lab.correlation(x,y,{minPairs:3});
    assert.equal(r.matched,3);assert.ok(Math.abs(r.coefficient+1)<1e-12);
    assert.equal(lab.correlation(x,y).reason,'insufficient_pairs');
});
test('constant series and duplicate intervals are rejected as applicable',()=>{
    const a=[sample(0,1),sample(1,1),sample(2,1)];
    assert.equal(lab.correlation(a,a,{minPairs:3}).reason,'constant_series');
    assert.throws(()=>lab.quality([a[0],a[0]]),/Duplicate interval/);
    assert.throws(()=>lab.quality([{...a[0],start:'2026-12-07T00:00:00'}]),/offset/);
});
test('forecast errors use only issued-in-advance matched intervals',()=>{
    const obs=series('OBS',[sample(0,2),sample(1,4),sample(2,6),sample(3,8)]);
    const f=forecasts([3,2,10,20]);
    f[2].issuedAt=start(3);delete f[3].issuedAt;
    const r=lab.verifyForecast(obs,series('FCST',f),{mapping,minPairs:2});
    assert.equal(r.verified,2);assert.equal(r.excludedTiming,2);
    assert.equal(r.bias,-0.5);assert.equal(r.mae,1.5);assert.equal(r.rmse,Math.sqrt(2.5));
});
test('forecast mapping, aggregation, units and lead windows are explicit',()=>{
    const obs=series('OBS',[sample(0,1)]);
    const f=series('FCST',forecasts([2]));
    assert.throws(()=>lab.verifyForecast(obs,f),/mapping/);
    assert.throws(()=>lab.verifyForecast(obs,{...f,unit:'ppb'},{mapping}),/must match/);
    assert.throws(()=>lab.verifyForecast(obs,{...f,aggregation:'instant'},{mapping}),/must match/);
    const r=lab.verifyForecast(obs,f,{mapping,leadMinHours:12});
    assert.equal(r.excludedLead,1);assert.equal(r.mae,null);
});
test('anomaly baseline excludes future/target intervals and flags large deviations',()=>{
    const hist=[sample(0,1),sample(1,2),sample(2,3),sample(3,4),sample(5,500)];
    const r=lab.anomalies(hist,sample(4,100),{minSamples:4});
    assert.equal(r.sampleCount,4);assert.equal(r.median,2.5);assert.equal(r.flag,true);
});
test('zero MAD is not silently converted to an infinite z score',()=>{
    const hist=[sample(0,2),sample(1,2),sample(2,2)],target=sample(3,8);
    assert.equal(lab.anomalies(hist,target,{minSamples:3}).flag,null);
    assert.equal(lab.anomalies(hist,target,{minSamples:3,absoluteThreshold:5}).flag,true);
});
test('educational Gaussian plume has expected scaling and rejects calm wind',()=>{
    const p={emissionGs:1,windMs:2,crosswindM:0,heightM:0,effectiveStackM:0,sigmaYM:10,sigmaZM:10};
    const a=lab.gaussianPlume(p).concentrationUgM3,b=lab.gaussianPlume({...p,windMs:4}).concentrationUgM3;
    assert.ok(Math.abs(a-1e6/(200*Math.PI))<1e-9);
    assert.equal(b,a/2);
    assert.throws(()=>lab.gaussianPlume({...p,windMs:0}),/Invalid/);
});

test('anomaly extreme finite values never create a nonfinite baseline or a false flag',()=>{
    const max=Number.MAX_VALUE;
    const tiny=Number.MIN_VALUE;
    const small=lab.anomalies([sample(0,tiny),sample(1,tiny),sample(2,tiny),sample(3,tiny)],sample(4,tiny),{minSamples:3});
    assert.equal(small.median,tiny);
    assert.equal(small.mad,0);
    const stable=lab.anomalies([sample(0,max),sample(1,max),sample(2,max),sample(3,max)],sample(4,max),{minSamples:3});
    assert.equal(stable.median,max);
    assert.equal(stable.mad,0);
    assert.equal(stable.flag,null);
    assert.equal(stable.reason,'zero_mad');
    const overflow=lab.anomalies([sample(0,-max),sample(1,max),sample(2,max)],sample(3,-max),{minSamples:3});
    assert.equal(overflow.reason,'numeric_overflow');
    assert.equal(overflow.median,null);
    assert.equal(overflow.mad,null);
    assert.equal(overflow.robustZ,null);
    assert.equal(overflow.flag,null);
});
