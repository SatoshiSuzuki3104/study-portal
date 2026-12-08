/* Observation dashboard: explicit chart families, strict series identity, bounded requests. */
function createObservationDashboard({catalog,groups,req,cfg,validate,numeric,partialRecord,shift,validDate,el,$,sources,types}) {
const byId=new Map(catalog.map(m=>[m.id,m]));
const specs=[
['気温・体感・露点・湿球温度','line',[-10,50],'WX.01 WX.02 WX.03 WX.10 WX.34 WX.41 WX.42 WX.48 WX.53 WX.54'],
['気温平年差','bar',[-15,15],'WX.05 WX.06'],['日較差','line',[0,25],'WX.07'],
['相対湿度','line',[0,100],'WX.08 WX.55 WX.56'],
['地上気圧','line',[950,1050],'WX.12 WX.13 WX.58 WX.59'],
['風速','line',[0,40],'WX.15 WX.16 WX.17 WX.62'],
['卓越風向（日別の出現頻度）','rose',[0,100],'WX.18'],
['降水量・最大時間雨量','bar',[0,100],'WX.19 WX.20 WX.49 WX.50 WX.51 WX.52'],
['雲量','line',[0,100],'WX.29 WX.30 WX.31 WX.32'],
['日射強度','line',[0,1200],'WX.26 WX.27'],
['日射積算','bar',[0,12],'SOL.01 SOL.02 SOL.03'],
['日射最大強度','line',[0,1200],'SOL.05 SOL.06'],
['蒸発散量','bar',[0,15],'WX.38 WX.39'],
['水蒸気圧不足量','line',[0,8],'WX.36 WX.37'],
['視程','line',[0,30000],'WX.33 WX.57'],
['高層気温','line',[-80,40],'UP.01 UP.02 UP.03 UP.04 UP.05'],
['高層湿度','line',[0,100],'UP.08 UP.09 UP.10'],
['粒子状物質','line',[0,100],'AIR.01 AIR.02 AIR.16 AIR.17'],
['窒素酸化物','line',[0,150],'AIR.04 AIR.05 AIR.06 AIR.18'],
['二酸化硫黄','line',[0,100],'AIR.07 AIR.19'],
['一酸化炭素','line',[0,3000],'AIR.08 AIR.20'],
['オゾン','line',[0,250],'AIR.09 AIR.21'],
['地温','line',[-10,60],'SOIL.01 SOIL.02 SOIL.03 SOIL.04 SOIL.10 SOIL.11'],
['土壌水分','line',[0,1],'SOIL.05 SOIL.06 SOIL.07 SOIL.08 SOIL.09 SOIL.12'],
['高度別風速','line',[0,50],'WND.01 WND.02 WND.03 WND.07 WND.08 WND.09'],
['高度別理論風力密度','line',[0,2000],'WND.04 WND.05 WND.06'],
['電力需要・供給力','line',[0,40000],'PWR.01 PWR.02 PWR.04 PWR.05'],
['発電出力（電源別）','stack',[0,40000],'PWR.08 PWR.09 PWR.10 PWR.11 PWR.12 PWR.13'],
['電力使用率・予備率・再エネ比率','line',[0,100],'PWR.06 PWR.07 PWR.18'],
['日本の電源別発電量割合','line',[0,100],'PWR.23 PWR.24 PWR.25 PWR.26 PWR.27'],
['世界主要地点の気温','line',[-60,60],'GLB.06 GLB.07 GLB.08'],
['地震発生数（定義域別）','bar',[0,150],'EQ.01 EQ.02 EQ.03 EQ.04 EQ.16 EQ.17'],
['最大マグニチュード（日別）','point',[0,10],'EQ.05 EQ.06'],
['太陽風磁場','line',[-40,40],'SW.09 SW.10'],
['原油価格','line',[0,200],'FIN.14 FIN.15'],
['日米国債利回り','line',[-2,10],'FIN.11 FIN.12'],
['気候循環指数','line',[-6,6],'CLM.01 CLM.02 CLM.03 CLM.04'],
['水道・衛生サービス普及率','line',[0,100],'WAT.01 WAT.02 WAT.03 WAT.04'],
['用途別淡水取水割合','line',[0,100],'WAT.05 WAT.06 WAT.07'],
['産業別付加価値の対GDP比','line',[0,100],'IND.01 IND.02 IND.03 IND.04'],
['食料・作物・畜産生産指数','line',[0,200],'AGR.07 AGR.08 AGR.09'],
['労働力率','line',[0,100],'LAB.01 LAB.02 LAB.03'],
['産業別就業者割合','line',[0,100],'LAB.05 LAB.06 LAB.07'],
['居住者・非居住者特許出願','line',null,'SCI.03 SCI.04'],
['居住者・非居住者意匠出願','line',null,'SCI.05 SCI.06'],
['天然資源レント対GDP比','line',null,'RES.01 RES.02 RES.03 RES.04 RES.05 RES.06'],
['商品輸出・輸入総額','line',null,'TRD.01 TRD.02']
];
const colors=['#187ca4','#c44d36','#23835b','#8257b8','#ac7416','#b43d84','#4970c5','#627d36','#d07d37','#536477','#00a1a1','#a64848'];
const unitRange={'%':[0,100],'℃':[-10,50],'m/s':[0,40],'mm':[0,100],'hPa':[0,1100],'W/m²':[0,1200],'Kp':[0,9],'h':[0,24],'s':[0,86400],'°':[0,360]};
const nonnumeric=new Set(['JST','WMO','class','G','S','R','震度','節気','地名']);
function makeCards(items=catalog) {
 const allowed=new Map(items.filter(m=>m.supported).map(m=>[m.id,m])),used=new Set(),cards=[];
 for(const [title,style,axis,ids] of specs){
  const buckets=new Map();
  for(const id of ids.split(' ')){const m=allowed.get(id);if(!m||used.has(id))continue;const k=JSON.stringify([m.category,m.unit,m.period_type||'day']);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(m);used.add(id)}
  for(const ms of buckets.values())cards.push({id:ms[0].id,title,style,axis,metrics:ms,category:ms[0].category,unit:ms[0].unit,period:ms[0].period_type||'day'});
 }
 // Conservative automatic families: only same physical quantity at different pressure/depth levels.
 const families=new Map();
 for(const m of allowed.values()){
  if(used.has(m.id)||!['UP','SOIL','WND'].includes(m.category))continue;
  const name=m.name.replace(/\d+(?:\.\d+)?\s*(?:hPa|cm|m)(?=気温|湿度|高度|風|日| |$)/g,'〈高度・深さ〉');
  if(name===m.name)continue;
  const key=JSON.stringify([m.category,m.unit,m.period_type||'day',name]);if(!families.has(key))families.set(key,[]);families.get(key).push(m);
 }
 for(const ms of families.values())if(ms.length>1){for(const m of ms)used.add(m.id);cards.push({id:ms[0].id,title:ms.map(m=>m.name).join(' / '),style:'line',axis:unitRange[ms[0].unit]||null,metrics:ms,category:ms[0].category,unit:ms[0].unit,period:ms[0].period_type||'day'})}
 for(const m of allowed.values())if(!used.has(m.id)){
  const style=/風向|波向/.test(m.name)&&m.unit==='°'?'rose':/前日差|偏差|平年差/.test(m.name)?'bar':'line';
  const axis=/前日差|偏差|平年差|収支|増減|利回り|水ストレス|総就学率|増加率/.test(m.name)?null:unitRange[m.unit]||null;
  cards.push({id:m.id,title:m.name,style,axis,metrics:[m],category:m.category,unit:m.unit,period:m.period_type||'day'});
 }
 return cards.sort((a,b)=>Object.keys(groups).indexOf(a.category)-Object.keys(groups).indexOf(b.category)||Number(a.period!=='day')-Number(b.period!=='day'));
}
function identity(r){
 const p=r.payload,e=p.extra||{},l=p.location||{};
 const begin=Date.parse(p.valid_from),end=Date.parse(p.valid_to),day=Date.parse(r.local_date+'T00:00:00Z');
 const window=Number.isFinite(begin)&&Number.isFinite(end)&&!e.period_type?[begin-day,end-begin]:null;
 return JSON.stringify([r.metric_id,r.source_id,r.location_id,r.data_type,p.canonical_unit||'',p.dataset_id||'',p.adapter_version||'',l.latitude??null,l.longitude??null,l.altitude??null,l.depth??null,l.datum??null,e.model??null,e.source_variable??null,e.variable??null,e.series_id??null,e.formula??null,e.date_basis??null,e.aggregation_timezone??null,e.aggregation??null,e.aggregation_method??null,e.aggregation_window??null,e.height??null,e.depth??null,e.height_m??null,e.depth_m??null,e.pressure_hpa??null,e.datum??null,e.period_type??null,e.time_basis??null,window,r.data_type==='FCST'?snapshot(r):null]);
}
function snapshot(r){const p=r.payload;return JSON.stringify([p.model_run_at||'',p.issued_at||'',p.fetched_at||''])}
function collectSeries(rows,card,kind){
 const ids=new Set(card.metrics.map(m=>m.id)),map=new Map();
 for(const r of rows){
  if(!r?.payload||!ids.has(r.metric_id)||r.data_type!==kind||!validate([r],r.local_date).length||!numeric(r)||partialRecord(r)||nonnumeric.has(r.payload.canonical_unit))continue;
  if(/欠測|INVALID|MISSING|REJECTED/i.test(String(r.payload.quality_flag||'')))continue;
  const p=r.payload,key=identity(r);let s=map.get(key);
  if(!s){s={key,id:r.metric_id,source:r.source_id,location:r.location_id,locationName:p.location?.name||r.location_id,unit:p.canonical_unit||'',snapshot:kind==='FCST'?snapshot(r):null,model:p.extra?.model||'',context:JSON.stringify([p.dataset_id||'',p.adapter_version||'',p.extra?.date_basis||'',p.extra?.aggregation_timezone||'',p.extra?.aggregation||'',p.extra?.aggregation_method||'',p.extra?.aggregation_window||'',p.extra?.time_basis||'',JSON.parse(key).at(-2)]),dateMap:new Map()};map.set(key,s)}
  const old=s.dateMap.get(r.local_date);
  if(!old||String(p.fetched_at||'')>String(old.payload.fetched_at||'')||String(p.fetched_at||'')===String(old.payload.fetched_at||'')&&(r.revision||0)>(old.revision||0))s.dateMap.set(r.local_date,r);
 }
 return [...map.values()].map(s=>({...s,values:new Map([...s.dateMap].map(([d,r])=>[d,r.payload.value_numeric]))})).sort((a,b)=>card.metrics.findIndex(m=>m.id===a.id)-card.metrics.findIndex(m=>m.id===b.id)||a.key.localeCompare(b.key));
}
function summary(values){const a=[...values].filter(Number.isFinite).sort((x,y)=>x-y);if(!a.length)return null;const mean=a.reduce((x,y)=>x+y,0)/a.length;return {n:a.length,min:a[0],max:a.at(-1),mean,median:(a[(a.length-1)>>1]+a[a.length>>1])/2,sd:Math.sqrt(a.reduce((x,y)=>x+(y-mean)**2,0)/a.length)}}
function correlation(a,b){const pairs=[...a].filter(([d,x])=>Number.isFinite(x)&&Number.isFinite(b.get(d))).map(([d,x])=>[x,b.get(d)]);if(pairs.length<3)return null;const sx=summary(pairs.map(p=>p[0])),sy=summary(pairs.map(p=>p[1]));if(!sx.sd||!sy.sd)return null;return {n:pairs.length,r:pairs.reduce((s,[x,y])=>s+(x-sx.mean)*(y-sy.mean),0)/(pairs.length*sx.sd*sy.sd)}}
function bounds(series,fixed,style){
 const a=summary(series.flatMap(s=>[...s.values.values()]));if(!a)return {lo:0,hi:1,overflow:false};
 let min=a.min,max=a.max;if(style==='bar'||style==='stack'){min=Math.min(0,min);max=Math.max(0,max)}
 if(fixed)return {lo:fixed[0],hi:fixed[1],overflow:min<fixed[0]||max>fixed[1]};
 const span=max-min||Math.max(Math.abs(max)*.1,1),pad=span*.08;return {lo:min-pad,hi:max+pad,overflow:false};
}
function canStack(series){
 if(series.length<2||new Set(series.map(s=>s.id)).size!==series.length||new Set(series.map(s=>JSON.stringify([s.source,s.location,s.unit,s.model,s.snapshot,s.context]))).size!==1)return false;
 const dates=[...series[0].values.keys()].sort();return dates.length>0&&dates.every((d,i)=>!i||Date.parse(d)-Date.parse(dates[i-1])===86400000)&&series.every(s=>s.values.size===dates.length&&dates.every(d=>s.values.has(d)&&s.values.get(d)>=0));
}
const cache=new Map(),axisMemory=new Map(),customAxes=new Map();let pending=0,queue=[],generation=0,observer=null;
function limited(task,token){
 return new Promise((resolve,reject)=>{queue.push({task,token,resolve,reject});pump()});
}
function pump(){while(pending<2&&queue.length){const job=queue.shift();if(job.token!==generation){job.reject(Error('cancelled'));continue}pending++;Promise.resolve().then(job.task).then(job.resolve,job.reject).finally(()=>{pending--;pump()})}}
function cached(key,task,token,force=false){
 const old=cache.get(key);if(!force&&old&&(old.settled||old.token===token)&&Date.now()-old.at<120000)return old.promise;
 const entry={at:Date.now(),token,settled:false,promise:limited(task,token)};cache.set(key,entry);entry.promise.then(()=>{entry.settled=true},()=>{});
 while(cache.size>24)cache.delete(cache.keys().next().value);
 entry.promise.catch(()=>{if(cache.get(key)===entry)cache.delete(key)});return entry.promise;
}
function params(card,kind,start,end){return {metric_id:'in.('+card.metrics.map(m=>m.id).join(',')+')',data_type:'eq.'+kind,local_date:'gte.'+start,and:'(local_date.lte.'+end+')'}}
async function discover(card,kind,start,end,c,token){
 const p=params(card,kind,start,end);
 // Metadata only, bounded sample. Explicitly label sampling and offer manual exact-ID selection.
 return cached(JSON.stringify(['locations',c.root,p]),()=>req('world500_records',{...p,select:'metric_id,location_id,source_id,local_date',order:'local_date.desc,record_id.asc',limit:200},c),token);
}
async function records(card,kind,start,end,c,location,token,force){
 const p={...params(card,kind,start,end),location_id:'eq.'+location};
 return cached(JSON.stringify(['records',c.root,p]),async()=>{
  const result=[];for(let offset=0;offset<6000;offset+=500){
   if(token!==generation)throw Error('cancelled');
   const rows=await req('world500_records',{...p,select:'record_id,metric_id,local_date,data_type,source_id,location_id,revision,payload',order:'record_id.asc',limit:500,offset},c);result.push(...rows);
   if(rows.length<500)return result;
  }throw Error('6,000行の取得上限。期間または項目を絞ってください。');
 },token,force);
}
function fmtNumber(n){return Math.abs(n)>=100000||Math.abs(n)>0&&Math.abs(n)<.001?n.toExponential(2):Number(n.toPrecision(5)).toLocaleString('ja-JP')}
function labelSeries(s){return (byId.get(s.id)?.name||s.id)+' ｜ '+(sources[s.source]?.[0]||s.source)+(s.model?' ｜ '+s.model:'')}
function svgNode(svg,tag,attrs,text){const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;svg.append(n);return n}
function draw(root,series,card,start,end,auto){
 if(!series.length){root.append(el('p','対象期間に完全な数値記録がありません（欠測を0にしません）。','muted'));return}
 const style=card.style==='stack'&&(series.length!==card.metrics.length||!canStack(series))?'line':card.style;
 if(card.style==='stack'&&style!=='stack')root.append(el('small','電源別の全項目・連続した共通日・共通提供元・集計条件・非負値が揃わないため、積み上げせず折れ線で表示します。','muted'));
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 740 270');svg.setAttribute('role','img');svg.setAttribute('aria-label',card.title);svg.style.cssText='width:100%;height:auto;display:block;min-height:150px';
 const put=(tag,attrs,text)=>svgNode(svg,tag,attrs,text);
 if(style==='rose'){
  const count=Array(16).fill(0);let total=0;for(const v of series[0].values.values())if(v>=0&&v<=360){count[Math.round(v/22.5)%16]++;total++}
  if(!total){root.append(el('p','数値の方位記録なし','muted'));return}
  for(const r of [20,40,60,80])put('circle',{cx:370,cy:125,r,stroke:'currentColor',opacity:.18,fill:'none'});
  for(let i=0;i<16;i++){const a=i*Math.PI/8,r=count[i]/total*80;put('line',{x1:370,y1:125,x2:370+r*Math.sin(a),y2:125-r*Math.cos(a),stroke:colors[0],'stroke-width':9});}
  for(const [t,x,y] of [['N',370,25],['E',470,130],['S',370,232],['W',270,130]])put('text',{x,y,'text-anchor':'middle',fill:'currentColor','font-size':12},t);
  root.append(el('p','日別卓越風向の頻度（時別風配図ではない）｜ '+labelSeries(series[0])+' ｜ '+total+'日','muted'),svg);return;
 }
 const axisKey=JSON.stringify([card.id,series[0].unit]);
 const sums=style==='stack'?new Map([...series[0].values.keys()].map(d=>[d,series.reduce((a,s)=>a+s.values.get(d),0)])):null;
 const domainSeries=sums?[{values:sums},...series]:series;
 let axis=auto?null:customAxes.get(axisKey)||card.axis||axisMemory.get(axisKey);
 if(!auto&&!axis){const a=bounds(domainSeries,null,style);axis=[a.lo,a.hi];axisMemory.set(axisKey,axis)}
 let b=bounds(domainSeries,axis,style);
 if(b.overflow){const warn=el('p','固定軸の範囲外に値があります。矢印で示します。「自動軸」で全値を確認できます。','muted');root.append(warn)}
 if(!auto)root.append(el('small','固定軸 '+fmtNumber(b.lo)+' ～ '+fmtNumber(b.hi)+(customAxes.has(axisKey)?'（手動設定）':card.axis?'（項目標準）':'（初回取得時の範囲・画面内で保持）'),'muted'));
 const x0=72,x1=715,y0=18,y1=220,days=Math.max(1,Math.round((Date.parse(end)-Date.parse(start))/86400000)),x=d=>x0+(x1-x0)*Math.max(0,Math.min(1,(Date.parse(d)-Date.parse(start))/86400000/days)),y=v=>y1-(y1-y0)*(Math.max(b.lo,Math.min(b.hi,v))-b.lo)/(b.hi-b.lo);
 for(let i=0;i<=4;i++){const v=b.lo+(b.hi-b.lo)*i/4;put('line',{x1:x0,x2:x1,y1:y(v),y2:y(v),stroke:'currentColor',opacity:.14});put('text',{x:x0-5,y:y(v)+4,'text-anchor':'end',fill:'currentColor','font-size':11},fmtNumber(v))}
 for(let i=0;i<=4;i++){const d=shift(start,Math.round(days*i/4));put('text',{x:x(d),y:242,'text-anchor':i===0?'start':i===4?'end':'middle',fill:'currentColor','font-size':10},d)}
 put('text',{x:4,y:12,fill:'currentColor','font-size':11},series[0].unit||'単位なし');
 const barW=Math.max(.5,Math.min(18,(x1-x0)/Math.max(1,days)/Math.max(1,series.length)*.8));
 let lower=new Map();
 series.forEach((s,i)=>{
  const c=colors[i%colors.length],points=[...s.values].sort((a,b)=>a[0].localeCompare(b[0]));let prev=null,path='',stackUpper=[],stackLower=[];
  for(const [d,v] of points){const xx=x(d),base=style==='stack'?lower.get(d)||0:0,top=style==='stack'?base+v:v,yy=y(top);let p;
   if(style==='stack'){stackUpper.push([xx,yy]);stackLower.push([xx,y(base)]);lower.set(d,top)}
   else if(style==='bar'){p=put('rect',{x:xx+(i-(series.length-1)/2)*barW-barW/2,y:Math.min(y(0),yy),width:barW,height:Math.max(v===0?0:1,Math.abs(y(0)-yy)),fill:c,opacity:.78})}
   else {const expected=card.period==='year'?370:card.period==='month'?32:1;const gap=!prev||(Date.parse(d)-Date.parse(prev))/86400000>expected;path+=(gap?'M':'L')+xx+' '+yy+' ';prev=d;if(points.length<=120||style==='point'||gap)p=put('circle',{cx:xx,cy:yy,r:2.7,fill:c})}
   if(top<b.lo||top>b.hi)p=put('text',{x:xx,y:top>b.hi?y0+10:y1-2,fill:c,'font-size':12},top>b.hi?'↑':'↓');
   if(p){const t=document.createElementNS(svg.namespaceURI,'title');t.textContent=d+' '+labelSeries(s)+' '+v+' '+s.unit;p.append(t)}
  }
  if(style==='stack'&&stackUpper.length>1){const points=stackUpper.concat(stackLower.reverse());put('polygon',{points:points.map(p=>p.join(',')).join(' '),fill:c,opacity:.7})}
  else if(style==='line'&&path)put('path',{d:path,fill:'none',stroke:c,'stroke-width':1.7,'stroke-linejoin':'round'});
 });
 root.append(svg);
 const legend=el('div');legend.style.cssText='display:flex;flex-wrap:wrap;gap:6px 12px';
 series.forEach((s,i)=>{const item=el('span');item.style.cssText='font-size:12px;overflow-wrap:anywhere';const sw=el('span','● ');sw.style.color=colors[i%colors.length];item.append(sw,document.createTextNode(labelSeries(s)));legend.append(item)});root.append(legend);
 const details=el('details');details.append(el('summary','基礎統計・系列条件・相関'));
 for(const s of series){const a=summary(s.values.values());if(!a)continue;details.append(el('p',labelSeries(s)+' ｜ n='+a.n+' ｜ 最小 '+fmtNumber(a.min)+' ｜ 最大 '+fmtNumber(a.max)+' ｜ 平均 '+fmtNumber(a.mean)+' ｜ 中央値 '+fmtNumber(a.median)+' ｜ 標準偏差 '+fmtNumber(a.sd)+' ｜ '+s.unit+' ｜ '+s.locationName));}
 if(series.length>=2){const first=series[0];for(const s of series.slice(1)){const c=correlation(first.values,s.values);if(c)details.append(el('small',labelSeries(first)+' × '+labelSeries(s)+'：r='+c.r.toFixed(3)+' (共通日 n='+c.n+'、因果関係を示さない)'))}}
 root.append(details);
 const csv=el('button','表示系列CSV');csv.type='button';csv.onclick=()=>{const cell=v=>{let s=String(v??'');if(typeof v!=='number'&&/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'},rows=[['date','metric_id','source_id','location_id','data_type','unit','value','series_identity']];for(const s of series)for(const [d,v] of s.values)rows.push([d,s.id,s.source,s.location,JSON.parse(s.key)[3],s.unit,v,s.key]);const a=el('a');a.download='NEXUS_statistics_'+card.id+'_'+start+'_'+end+'.csv';a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};root.append(csv);
}
function addSelect(parent,label,items,value,onchange){const wrap=el('label',label+' '),s=el('select');for(const [v,t] of items)s.append(new Option(t,v));s.value=value;s.onchange=()=>onchange(s.value);wrap.append(s);parent.append(wrap);return s}
let mode='all',axisMode='fixed';
function cancel(){generation++;if(observer){observer.disconnect();observer=null}for(const job of queue)job.reject(Error('cancelled'));queue=[];pump()}
function refresh(){cache.clear();render()}
function render(){
 cancel();const token=generation,root=$('world500Chart'),status=$('world500ChartStatus'),end=$('world500Date').value,kind=$('world500Series').value,period=Number($('world500Period').value),selected=$('world500Metric').value,c=cfg();
 root.replaceChildren();if(!validDate(end)||!Number.isInteger(period)||period<1||period>3650)return;
 if(!c){status.textContent='既存Supabaseの接続設定が必要です';return}
 const start=shift(end,1-period),all=makeCards(selected==='__all__'?catalog:catalog.filter(m=>m.id===selected)),cards=all.filter(x=>mode==='all'||x.category===mode);
 status.textContent=start+' ～ '+end+' JST ｜ '+cards.length+'グラフ枠・順次取得（同時最大2件）｜ 月次・年次は選択期間の対象期間終了日';
 const controls=el('div');controls.style.cssText='display:flex;gap:10px;flex-wrap:wrap;margin:12px 0';
 addSelect(controls,'分野',[['all','全分野'],...Object.entries(groups)],mode,v=>{mode=v;render()});
 addSelect(controls,'縦軸',[['fixed','固定（標準・初回・手動範囲）'],['auto','自動調整']],axisMode,v=>{axisMode=v;render()});
 root.append(controls,el('p','代表地点は期間内の取得候補から選択。実測・解析・計算・派生・予報は別表示。空欄や不完全日を補間しません。','muted'));
 const activate=[];
 let lastCategory='';
 for(const card of cards){
  if(card.category!==lastCategory){root.append(el('h3',groups[card.category]||card.category));lastCategory=card.category}
  const panel=el('section','','world500-item');panel.style.cssText='min-height:260px;margin:12px 0;padding:12px;border:1px solid rgba(127,127,127,.28);border-radius:8px;overflow-wrap:anywhere';
  panel.append(el('h4',card.title+' ｜ '+(card.unit||'単位なし')+' ｜ '+(card.period==='day'?'日別':card.period==='month'?'月次':'年次')),el('small',card.metrics.map(m=>m.name).join(' / '),'muted'));
  const holder=el('div'),msg=el('p','表示位置に近づくと読み込みます。','muted'),chart=el('div');panel.append(holder,msg,chart);root.append(panel);
  let started=false,serial=0,location='',allSeries=[],snapshotChoice='',offset=0;
  const active=()=>token===generation;
  function paint(){
   chart.replaceChildren();let list=allSeries;
   if(kind==='FCST'&&list.length){const shots=[...new Set(list.map(s=>s.snapshot))].sort().reverse();if(!shots.includes(snapshotChoice))snapshotChoice=shots[0];addSelect(chart,'予報スナップショット',shots.map(s=>[s,JSON.parse(s).filter(Boolean).join(' / ')||'時刻不明']),snapshotChoice,v=>{snapshotChoice=v;offset=0;paint()});list=list.filter(s=>s.snapshot===snapshotChoice)}
   if(!list.length){chart.append(el('p','有効な数値系列なし（未取得・欠測・対象外など）。','muted'));return}
   const unitGroups=new Map();for(const s of list){if(!unitGroups.has(s.unit))unitGroups.set(s.unit,[]);unitGroups.get(s.unit).push(s)}
   for(const [unit,ss] of unitGroups){
    const sub=el('div');chart.append(sub);
    if(card.style!=='rose'&&axisMode==='fixed'){
     const key=JSON.stringify([card.id,unit]),range=customAxes.get(key)||(unit===card.unit?card.axis:null)||axisMemory.get(key);
     const axisBox=el('div');axisBox.style.cssText='display:flex;gap:6px;flex-wrap:wrap;align-items:center';const min=el('input'),max=el('input');for(const [input,label,value] of [[min,'縦軸最小値',range?.[0]],[max,'縦軸最大値',range?.[1]]]){input.type='number';input.step='any';input.setAttribute('aria-label',label);input.placeholder=label;input.style.maxWidth='120px';if(Number.isFinite(value))input.value=String(value)}const apply=el('button','固定範囲を設定'),reset=el('button','標準範囲に戻す'),hint=el('small');apply.type=reset.type='button';apply.onclick=()=>{const a=Number(min.value),b=Number(max.value);if(!min.value||!max.value||!Number.isFinite(a)||!Number.isFinite(b)||a>=b){hint.textContent='最小値 < 最大値の数値を指定してください';return}customAxes.set(key,[a,b]);paint()};reset.onclick=()=>{customAxes.delete(key);axisMemory.delete(key);paint()};axisBox.append(min,max,apply,reset,hint);sub.append(axisBox);
    }
    if(ss.length>12||card.style==='rose'&&ss.length>1){
     const step=card.style==='rose'?1:12;const pageCount=Math.ceil(ss.length/step),page=Math.min(offset,pageCount-1);
     addSelect(sub,'表示系列',Array.from({length:pageCount},(_,i)=>[String(i),String(i*step+1)+'–'+Math.min(ss.length,(i+1)*step)+' / '+ss.length]),String(page),v=>{offset=Number(v);paint()});
     draw(sub,ss.slice(page*step,(page+1)*step),{...card,axis:unit===card.unit?card.axis:null},start,end,axisMode==='auto');
    }else draw(sub,ss,{...card,axis:unit===card.unit?card.axis:null},start,end,axisMode==='auto');
   }
  }
  async function load(loc,force=false){if(!loc||!active())return;const n=++serial;location=loc;msg.textContent='取得中…';chart.replaceChildren();try{const rows=await records(card,kind,start,end,c,loc,token,force);if(!active()||n!==serial)return;allSeries=collectSeries(rows,card,kind);offset=0;msg.textContent=loc+' ｜ 保存行 '+rows.length+'件 ｜ 有効系列 '+allSeries.length+'（不完全集計は除外）';paint()}catch(e){if(active()&&n===serial)msg.textContent='取得失敗：'+e.message}}
  async function open(){if(started||!active())return;started=true;msg.textContent='地点候補を検索中…';try{
   const rows=await discover(card,kind,start,end,c,token);if(!active())return;
   const counts=new Map();for(const r of rows){if(!counts.has(r.location_id))counts.set(r.location_id,new Set());counts.get(r.location_id).add(r.metric_id)}
   const locs=[...counts].sort((a,b)=>Number(b[0].startsWith('tsukamoto'))-Number(a[0].startsWith('tsukamoto'))||b[1].size-a[1].size||a[0].localeCompare(b[0])).map(x=>x[0]);
   if(locs.length){const pick=addSelect(holder,'地点候補（最大200行のサンプル）',locs.map(l=>[l,l]),locs[0],v=>load(v));location=pick.value}
   const manual=el('input');manual.placeholder='正確な地点ID（任意）';manual.setAttribute('aria-label','正確な地点ID');manual.maxLength=160;const go=el('button','地点IDで取得');go.type='button';go.onclick=()=>load(manual.value.trim());const refresh=el('button','再取得');refresh.type='button';refresh.onclick=()=>load(location,true);holder.append(manual,go,refresh);
   if(location)await load(location);else msg.textContent='対象期間の保存地点なし。';
  }catch(e){if(active())msg.textContent='地点検索失敗：'+e.message}}
  activate.push([panel,open]);
 }
 if(typeof IntersectionObserver==='function'){const opens=new Map(activate);observer=new IntersectionObserver(entries=>{if(token!==generation)return;for(const e of entries)if(e.isIntersecting){observer?.unobserve(e.target);opens.get(e.target)?.()}},{rootMargin:'250px 0px'});for(const [panel] of activate)observer.observe(panel)}
 else {for(const [panel,open] of activate){const b=el('button','読み込む');b.type='button';b.onclick=open;panel.append(b)}if(activate.length)activate[0][1]()}
}
return {makeCards,collectSeries,identity,summary,correlation,bounds,canStack,render,cancel,refresh};
}
