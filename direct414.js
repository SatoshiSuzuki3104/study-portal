function direct414BookmarkFunction(destination){
  const ID='sp263-panel';
  const previous=document.getElementById(ID);if(previous)previous.remove();
  const panel=document.createElement('div');panel.id=ID;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Study Portal');panel.style.cssText='position:fixed;top:12px;right:12px;z-index:2147483647;width:min(420px,calc(100vw - 24px));max-height:85vh;overflow:auto;padding:16px;box-sizing:border-box;background:#fff;color:#172520;border:2px solid #35745d;border-radius:12px;box-shadow:0 4px 24px #0005;font:14px/1.55 sans-serif;text-align:left;';
  const head=document.createElement('div');head.textContent='Study Portal 4.1.4｜直接登録';head.style.cssText='font-weight:bold;margin-bottom:8px';panel.append(head);
  const close=document.createElement('button');close.type='button';close.textContent='閉じる';close.style.cssText='float:right;padding:4px 8px;color:#172520;background:#eee;border:1px solid #aaa;border-radius:5px';close.onclick=()=>panel.remove();head.prepend(close);
  const status=document.createElement('div');status.textContent='分類データを検索しています…';status.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';panel.append(status);document.body.append(panel);
  const controls=document.createElement('div');controls.style.cssText='margin-top:8px';panel.append(controls);
  const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='display:block;width:100%;margin:6px 0;padding:8px;color:#172520;background:#e6f1e9;border:1px solid #8ba899;border-radius:6px;cursor:pointer;text-align:left';b.onclick=fn;controls.append(b);return b};
  const textarea=(value,placeholder)=>{const t=document.createElement('textarea');t.value=value;t.placeholder=placeholder;t.style.cssText='display:block;width:100%;box-sizing:border-box;min-height:80px;margin:8px 0;padding:8px;color:#172520;background:#fff;border:1px solid #8ba899;border-radius:4px';controls.append(t);return t};
  if(!['chatgpt.com','chat.openai.com'].includes(location.hostname)||!/^\/(?:c\/[^/]+|share\/[^/]+|g\/[^/]+\/c\/[^/]+)\/?$/.test(location.pathname)){status.textContent='ChatGPTの個別会話ページで押してください。';return}
  const url=location.origin+location.pathname;
  const valid=m=>{if(!m||!Array.isArray(m.rows)||!m.rows.length)return false;if(m.type==='municipalPractice')return m.version===1&&['discover','explain'].includes(m.mode)&&m.rows.length<=50&&(m.mode!=='explain'||m.rows.length===1)&&m.rows.every(r=>r&&typeof r.id==='string'&&r.id.trim()&&typeof r.name==='string'&&r.name.trim());if(m.scope)return typeof m.scope==='string'&&m.scope.split('|').length===3&&m.rows.length<=200&&m.rows.every(r=>r&&Number.isInteger(r.q)&&r.q>0&&r.q<=300&&typeof r.genre==='string'&&r.genre.trim()&&r.genre!=='短いジャンル名'&&typeof r.topic==='string'&&r.topic!=='具体的な出題論点');return m.version===1&&['discover','explain'].includes(m.mode)&&m.rows.length<=20&&(m.mode!=='explain'||m.rows.length===1)&&m.rows.every(r=>r&&typeof r.title==='string'&&r.title!=='確認済み原題'&&typeof r.url==='string')};
  const extract=raw=>{const s=String(raw||'');const out=[];const re=/STUDY_PORTAL_(?:(PAPER|PRACTICE)_)?META\s*[:：]?\s*(?:```(?:json|text|plaintext)?\s*)?/gi;let hit;while((hit=re.exec(s))){const start=re.lastIndex;if(s[start]!=='{')continue;let depth=0,quoted=false,escaped=false;for(let j=start;j<s.length&&j-start<250000;j++){const c=s[j];if(quoted){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')quoted=false;continue}if(c==='"'){quoted=true;continue}if(c==='{')depth++;if(c==='}'&&--depth===0){try{const m=JSON.parse(s.slice(start,j+1));if(valid(m)&&(hit[1]==='PRACTICE'?m.type==='municipalPractice':hit[1]==='PAPER'?m.type!=='municipalPractice'&&!m.scope:!!m.scope&&m.type!=='municipalPractice'))out.push(m)}catch(e){}re.lastIndex=j+1;break}}}return out};
  const unique=list=>[...new Map(list.map(m=>[JSON.stringify(m),m])).values()];
  const label=m=>m.type==='municipalPractice'?'実務｜'+m.rows.map(r=>r.name).join(' ／ '):m.mode?'論文 '+m.mode+'｜'+m.rows.map(r=>r.titleJa||r.title).join(' ／ '):m.scope+'｜'+m.rows.map(r=>'問'+r.q+' '+r.genre).join(' ／ ');
  const copy=m=>{controls.replaceChildren();const packet='SP26:'+JSON.stringify({url,meta:m});const success=()=>{status.textContent='URL＋分類をまとめてコピーしました。\nPortalの共通登録欄に貼り付けるか、クリップボードから自動登録してください。\n'+label(m);controls.replaceChildren();button('もう一度コピー',()=>copy(m))};const failure=()=>{status.textContent='自動コピーが許可されませんでした。下の結合済みデータを Ctrl+C（スマホは長押し→全選択→コピー）でコピーしてください。';controls.replaceChildren();const t=textarea(packet,'');t.readOnly=true;t.focus();t.select()};const t=textarea(packet,'');t.focus();t.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}if(ok){success();return}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(packet).then(success).catch(failure)}else failure()};
  const sendDirect=m=>{
    if(!m.scope||m.type==='municipalPractice'){status.textContent='直接登録は資格学習専用です。従来のコピー方式を使います。';copy(m);return}
    const packet='SP26:'+JSON.stringify({url,meta:m});
    const encoded=encodeURIComponent(packet);
    if(encoded.length>48000){status.textContent='データが長いため従来のコピー方式を使います。';copy(m);return}
    const a=document.createElement('a');a.href=destination+'#sp414='+encoded;a.target='_blank';a.rel='noopener';a.referrerPolicy='origin';a.style.display='none';document.body.append(a);a.click();a.remove();
    status.textContent='登録用タブを開きました（別タブの結果を確認してください）。\n'+label(m);controls.replaceChildren();button('開かなかった場合・従来のコピー方式',()=>copy(m));
  };
  const manual=()=>{controls.replaceChildren();status.textContent='分類コードを自動取得できませんでした。解説末尾のコードをコピーして、下に貼り付けるとURLと結合できます。';const t=textarea('','STUDY_PORTAL_META / STUDY_PORTAL_PAPER_META / STUDY_PORTAL_PRACTICE_META ...');button('貼り付けた分類とURLを結合',()=>{const a=unique(extract(t.value));if(a.length===1)copy(a[0]);else status.textContent='有効な登録コードが1件必要です。JSONの閉じ括弧・rowsの件数・種別を確認して、解説末尾のコード全体を貼り付けてください。'});t.addEventListener('paste',e=>{const a=unique(extract(e.clipboardData?.getData('text/plain')));if(a.length===1){e.preventDefault();copy(a[0])}});t.focus()};
  try{
    const rootsOf=base=>{const roots=[base];for(let i=0;i<roots.length&&i<80;i++){const root=roots[i];for(const el of root.querySelectorAll('*')){if(el.id===ID||el.closest?.('#'+ID))continue;if(el.shadowRoot)roots.push(el.shadowRoot);if(el.tagName==='IFRAME')try{if(el.contentDocument)roots.push(el.contentDocument)}catch(e){}}}return roots};
    const roots=rootsOf(document);const assistants=roots.flatMap(r=>Array.from(r.querySelectorAll('[data-message-author-role="assistant"]'))).filter(e=>!e.closest('#'+ID));
    if(document.querySelector('button[data-testid="stop-button"],button[aria-label="Stop generating"],button[aria-label="生成を停止"],button[aria-label="回答を停止"]')){status.textContent='回答生成中です。完了してから押してください。';return}const turns=Array.from(document.querySelectorAll('[data-message-author-role]'));if(turns.at(-1)?.getAttribute('data-message-author-role')==='user'){status.textContent='最新の回答がまだありません。回答完了後に押してください。';return}const latest=assistants[assistants.length-1];if(!latest){manual();return}if(/事前照合で停止/.test(String(latest.innerText||latest.textContent||'').slice(0,250))){status.textContent='事前照合で停止した回答です。登録は行いません。';return}const bases=rootsOf(latest);
    let found=[];for(const r of bases){for(const el of r.querySelectorAll('pre,code,textarea,[data-language]')){if(el.closest?.('#'+ID))continue;found.push(...extract(el.value||el.textContent),...extract(el.innerText))}}
    if(!found.length){for(const r of bases){const el=r.body||r;found.push(...extract(el.innerText),...extract(el.textContent))}}
    found=unique(found);
    if(found.length===1){sendDirect(found[0]);return}
    if(found.length>1){status.textContent='複数の分類データを検出したため直接登録しません。対象を選択して従来のコピー方式を使用してください。';for(const m of found.slice().reverse().slice(0,20))button(label(m),()=>copy(m));button('分類コードを貼り付ける',manual);return}
    manual();
  }catch(e){manual();status.textContent='分類の自動検索でエラーが発生しました。コードを貼り付けて結合できます。'}
}
/* Direct handoff: only the existing Portal tab writes through the normal importer. */
(()=>{
  'use strict';
  const CHANNEL='study-portal-direct-414:'+new URL('.',location.href).pathname;
  const id=()=>crypto.randomUUID?.()||String(Date.now())+'-'+Math.random().toString(36).slice(2);
  const validId=v=>typeof v==='string'&&/^[a-zA-Z0-9-]{8,100}$/.test(v);
  if(document.getElementById('direct414Receiver')){receiver();return;}
  const link=document.getElementById('direct414Bookmark');if(!link)return;
  const supported=(location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname))&&typeof BroadcastChannel==='function';
  if(!supported){link.removeAttribute('href');link.setAttribute('aria-disabled','true');document.getElementById('direct414Copy').disabled=true;document.getElementById('direct414Help').textContent='直接登録はHTTPS公開版の対応ブラウザで使用できます。ローカルHTMLでは従来のコピー方式を使用してください。';return;}
  const dest=new URL('register414.html',location.href);dest.search='';dest.hash='';
  const code='javascript:'+encodeURIComponent('('+direct414BookmarkFunction.toString()+')('+JSON.stringify(dest.href)+');void 0');
  link.href=code;link.onclick=e=>{e.preventDefault();toast('このリンクをブックマークバーへドラッグしてください');};document.getElementById('direct414Copy').onclick=()=>copyGenreText(code);
  const channel=new BroadcastChannel(CHANNEL),tab=id(),offers=new Map(),used=new Set();
  channel.onmessage=async({data:d})=>{
    if(!d||!validId(d.request))return;
    if(d.type==='discover'){
      const challenge=id();offers.set(d.request,{challenge,time:Date.now()});
      for(const [k,v] of offers)if(Date.now()-v.time>60000)offers.delete(k);
      channel.postMessage({type:'offer',request:d.request,tab,challenge});return;
    }
    if(d.type!=='register'||d.tab!==tab||used.has(d.request))return;
    const offer=offers.get(d.request);if(!offer||offer.challenge!==d.challenge||Date.now()-offer.time>60000)return;
    offers.delete(d.request);used.add(d.request);if(used.size>200)used.delete(used.values().next().value);
    const reply=(ok,message)=>channel.postMessage({type:'result',request:d.request,tab,ok,message});
    try{
      const block=window.sp414RegistrationBlock?.();if(block!==''&&block!==undefined)throw Error(block);
      if(!window.sp414RegistrationBlock||!window.portalDB?.ready||window.portalDB.fault||!$('storageStartup').hidden||$('global40').inert)throw Error('Portalの保存準備が完了していません。');
      if(busy40||window.portalHasDraft?.()||$('packet40').value.trim()||$('conversation40').value.trim())throw Error('Portalに未保存の入力、または登録処理があります。先に保存してください。');
      if(typeof d.packet!=='string'||d.packet.length>250000)throw Error('登録データが不正です。');
      const p=sp40Packet(d.packet);if(p.kind!=='qual'||!p.url)throw Error('資格の分類コードと会話URLが必要です。');
      sp40QualPlan(p); // Validate scope and rows before any mutation.
      const ok=await sp40Register(d.packet,'direct414');reply(ok===true,$('status40').textContent);
    }catch(e){reply(false,e.message||String(e));}
  };
  function receiver(){
    const status=document.getElementById('direct414Status'),retry=document.getElementById('direct414Retry'),copy=document.getElementById('direct414Fallback'),open=document.getElementById('direct414Open'),preview=document.getElementById('direct414Preview');
    let packet='',running=false,finished=false,bc=null;
    try{if(!location.hash.startsWith('#sp414='))throw Error('登録データがありません。ChatGPTの回答から開いてください。');packet=decodeURIComponent(location.hash.slice(7));if(packet.length>250000||!packet.startsWith('SP26:'))throw Error('登録データが不正です。');const p=JSON.parse(packet.slice(5));const u=new URL(p.url);if(u.protocol!=='https:'||!['chatgpt.com','chat.openai.com'].includes(u.hostname)||u.username||u.password||u.port||!/^\/(?:c\/[^/]+|share\/[^/]+|g\/[^/]+\/c\/[^/]+)\/?$/.test(u.pathname)||!p.meta?.scope||!Array.isArray(p.meta.rows)||!p.meta.rows.length||p.meta.rows.length>200)throw Error('資格の登録コードまたは会話URLが不正です。');preview.textContent=p.meta.scope+' ｜ '+p.meta.rows.map(r=>'問'+r.q).join('、');}
    catch(e){packet='';status.textContent=e.message;retry.disabled=true;copy.disabled=true;return;}
    finally{try{history.replaceState(null,'',location.pathname+location.search)}catch(_){}}
    const fallback=msg=>{running=false;status.textContent=msg;retry.disabled=false;copy.disabled=false;};
    copy.onclick=async()=>{try{await navigator.clipboard.writeText(packet);status.textContent='コピーしました。Portalの共通教材登録から登録してください。';}catch(_){const t=document.getElementById('direct414Packet');t.hidden=false;t.value=packet;t.focus();t.select();status.textContent='手動でコピーしてPortalの共通教材登録へ貼り付けてください。';}};
    open.onclick=()=>{window.open(new URL('技術資格 Study Portal Ver.2.6.html',location.href).href,'_blank','noopener');status.textContent='Portalを開き、保存準備完了後に「再試行」を押してください。既に開いている場合は新規タブを増やさないでください。';};
    function run(){
      if(running||finished)return;
      if(typeof BroadcastChannel!=='function'){fallback('このブラウザでは直接登録できません。コピー方式を使ってください。');return;}
      running=true;retry.disabled=true;status.textContent='開いているPortalを確認しています…';const request=id(),offers=new Map();let phase='discover',timer;
      bc?.close();bc=new BroadcastChannel(CHANNEL);
      bc.onmessage=({data:d})=>{if(!d||d.request!==request)return;
        if(phase==='discover'&&d.type==='offer'&&validId(d.tab)&&validId(d.challenge))offers.set(d.tab,d.challenge);
        else if(phase==='register'&&d.type==='result'&&d.tab===target){clearTimeout(timer);bc.close();running=false;finished=d.ok===true;status.textContent=(finished?'登録処理完了：':'登録不可：')+String(d.message||'');retry.disabled=finished;copy.disabled=finished;document.getElementById('direct414Close').hidden=!finished;}
      };let target='';
      bc.postMessage({type:'discover',request});timer=setTimeout(()=>{
        if(offers.size!==1){bc.close();fallback(offers.size?'Portalが複数タブ開いています。1タブだけ残して再試行してください。':'開いている対応版Portalが見つかりません。Portalを1タブ開いてから再試行、またはコピー方式を使ってください。');return;}
        target=[...offers.keys()][0];phase='register';status.textContent='Portalで登録・端末保存を確認しています…';bc.postMessage({type:'register',request,tab:target,challenge:offers.get(target),packet});
        timer=setTimeout(()=>{status.textContent='登録結果の応答がまだありません。Portalの登録状況を確認してください。重複操作を避けるため、この画面からの再試行は停止しています。';},20000);
      },1200);
    }
    retry.onclick=run;document.getElementById('direct414Close').onclick=()=>window.close();
    let trusted=false;try{trusted=['https://chatgpt.com','https://chat.openai.com'].includes(new URL(document.referrer).origin)}catch(_){}
    if(trusted)run();else status.textContent='ChatGPTからの遷移を自動確認できません。内容を確認して「登録／再試行」を押してください。';
  }
})();
