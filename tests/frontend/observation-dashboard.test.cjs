const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('frontend/world/observation-dashboard.js','utf8');
const factory=vm.runInNewContext(code+'\ncreateObservationDashboard');
const catalog=[{id:'WX.01',name:'最高気温',category:'WX',unit:'℃',supported:true},{id:'WX.02',name:'最低気温',category:'WX',unit:'℃',supported:true},{id:'WX.08',name:'相対湿度',category:'WX',unit:'%',supported:true},{id:'X.1',name:'未分類',category:'X',unit:'kg',supported:true}];
const d=factory({catalog,groups:{WX:'気象',X:'その他'},validate:r=>r,numeric:r=>Number.isFinite(r.payload.value_numeric),partialRecord:r=>r.payload.partial===true});
const row=(id,v,date='2026-01-01',extra={},other={})=>({metric_id:id,source_id:'s',location_id:'l',data_type:'OBS',local_date:date,payload:{canonical_unit:'℃',value_numeric:v,fetched_at:'2026-01-03T00:00:00Z',extra,...other}});
test('all supported metrics exactly once; temperature grouped, humidity separate',()=>{const cards=d.makeCards();assert.equal(cards.length,3);assert.equal(cards[0].metrics.length,2);assert.equal(new Set(cards.flatMap(c=>c.metrics.map(m=>m.id))).size,4)});
test('different model identities, missing and partial excluded; zero retained',()=>{const card=d.makeCards()[0],s=d.collectSeries([row('WX.01',0),row('WX.01',10,'2026-01-02',{model:'other'}),row('WX.02',null),row('WX.02',3,'2026-01-02',{}, {partial:true})],card,'OBS');assert.equal(s.length,2);assert.equal(s.find(x=>x.values.has('2026-01-01')).values.get('2026-01-01'),0)});
test('fixed bounds flag overflow instead of discarding value',()=>{const b=d.bounds([{values:new Map([['a',60],['b',-5]])}],[-10,50],'line');assert.equal(b.lo,-10);assert.equal(b.hi,50);assert.equal(b.overflow,true)});
test('summary and paired correlation',()=>{const s=d.summary([1,2,3]);assert.equal(s.mean,2);assert.equal(s.median,2);assert.equal(d.correlation(new Map([['a',1],['b',2],['c',3]]),new Map([['a',2],['b',4],['c',6]])).r.toFixed(5),'1.00000')});
test('stack cannot fill missing dates or mix providers',()=>{const a={id:'a',source:'x',location:'l',unit:'MW',values:new Map([['2024-01-01',2]])},b={...a,id:'b',values:new Map([['2024-01-02',2]])};assert.equal(d.canStack([a,b]),false);assert.equal(d.canStack([a,{...b,values:new Map([['2024-01-01',3]])}]),true);assert.equal(d.canStack([a,{...b,source:'y',values:new Map([['2024-01-01',3]])}]),false)});
test('forecast snapshots are isolated',()=>{const a={...row('WX.01',1),data_type:'FCST'},b={...a,payload:{...a.payload,fetched_at:'2026-01-04T00:00:00Z'}};assert.notEqual(d.identity(a),d.identity(b))});

test('stack rejects gaps and differing aggregation contexts',()=>{const a={id:'a',source:'x',location:'l',unit:'MW',context:'daily',values:new Map([['2024-01-01',2],['2024-01-03',3]])};assert.equal(d.canStack([a,{...a,id:'b'}]),false);const b={...a,values:new Map([['2024-01-01',2]])};assert.equal(d.canStack([b,{...b,id:'c',context:'hourly'}]),false)});

test('every real catalog item has a named theme; supported items exactly once, no singleton theme',()=>{
 const c=vm.runInNewContext(fs.readFileSync('world500-catalog.js','utf8')+'\n({catalog:WORLD500_CATALOG,groups:WORLD500_GROUPS})');
 const template=fs.readFileSync('frontend/world/world.template.js','utf8');
 vm.runInNewContext(template.slice(template.indexOf('for(const m of [{"id":"AIR.30"'),template.indexOf('const metricMap=')),{WORLD500_CATALOG:c.catalog});
 const audit=factory(c).auditClassification();assert.equal(audit.unclassified.length,0);assert.equal(audit.missing.length,0);assert.equal(audit.duplicate,0);assert.equal(audit.orphanPanels.length,0);assert.equal(audit.assigned,audit.supported);assert.ok(audit.cards.length<501);
});
