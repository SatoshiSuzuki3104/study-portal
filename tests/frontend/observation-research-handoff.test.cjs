const { test } = require('node:test');
const assert = require('node:assert/strict');

test('observation research handoff: validation and explicit draft transfer', async () => {
  const { buildObservationResearchDraft, createObservationResearchHandoff } = await import(
    '../../frontend/expansion/research/observation-handoff.mjs'
  );
  const catalog = new Map([["WX.01",{"name":"最高気温","supported":true}],["WX.02",{"name":"最低気温","supported":true}]]);
  const row = {"id":"WX.01","source":"jma_obs","unit":"℃","location":"osaka","kind":"OBS"};
  const sample = { ...{"start":"2026-12-01","end":"2026-12-09","period":"day","style":"line"}, series: [row] };
  function runHandoffCase(mode) {
  let session = { authorized: true, scope: 'test', epoch: 1 };
  let dispatched = 0;
  const question = { value: mode === 'replace' || mode === 'cancel' ? 'old' : '', dispatchEvent() { dispatched++; }, focus() {} };
  const context = { value: '' };
  const document = {
    defaultView: { Event: class {} },
    getElementById(id) { return id === 'paperResearchQuestion' ? question : mode === 'missing' ? null : context; },
  };
  const handoff = createObservationResearchHandoff({
    catalog,
    getSession: () => session,
    openResearch: () => {
      if (mode === 'stale') session = { ...session, epoch: 2 };
      return true;
    },
    document,
    confirmReplace: () => mode === 'replace',
  });
  const result = handoff(sample);
  return { result, question: question.value, context: context.value, dispatched };
}
  const cases = [
    ["valid", ()=>!!buildObservationResearchDraft(sample,catalog)],
    ["zero raw data export", ()=>!buildObservationResearchDraft({...sample,series:[{...row,values:[12345],access:'secret'}]},catalog).context.includes('12345')],
    ["leap invalid", ()=>buildObservationResearchDraft({...sample,start:'2026-02-29'},catalog)===null],
    ["reverse", ()=>buildObservationResearchDraft({...sample,start:'2026-12-10'},catalog)===null],
    ["duplicate", ()=>buildObservationResearchDraft({...sample,series:[row,row]},catalog)===null],
    ["unrecognized id", ()=>buildObservationResearchDraft({...sample,series:[{...row,id:'bad'}]},catalog)===null],
    ["forecast snapshot required", ()=>buildObservationResearchDraft({...sample,series:[{...row,kind:'FCST'}]},catalog)===null],
    ["forecast preserved", ()=>JSON.parse(buildObservationResearchDraft({...sample,series:[{...row,kind:'FCST',snapshot:'2026-12-01T00:00:00Z'}]},catalog).context).series[0].kind==='FCST'],
    ["transformed", ()=>buildObservationResearchDraft({...sample,style:'index'},catalog)===null],
    ["five series", ()=>buildObservationResearchDraft({...sample,series:Array(5).fill(row)},catalog)===null],
    ["control characters", ()=>buildObservationResearchDraft({...sample,series:[{...row,source:'a\nb'}]},catalog)===null],
    ["missing source", ()=>buildObservationResearchDraft({...sample,series:[{...row,source:''}]},catalog)===null],
    ["handoff", ()=>{const r=runHandoffCase('valid');return r.result==='ready'&&r.dispatched===1&&r.context.includes('jma_obs');}],
    ["stale", ()=>{const r=runHandoffCase('stale');return r.result==='unavailable'&&!r.question&&!r.context&&r.dispatched===0;}],
    ["cancel", ()=>{const r=runHandoffCase('cancel');return r.result==='cancelled'&&r.question==='old'&&!r.context;}],
    ["replace", ()=>runHandoffCase('replace').result==='ready'],
    ["missing form", ()=>runHandoffCase('missing').result==='unavailable'],
  ];
  for (const [name, check] of cases) assert.ok(check(), name);
});
