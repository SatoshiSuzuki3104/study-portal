/* NEXUS World Observation Encyclopedia 5.2.8. No external API for fixed text. */
(() => {
  'use strict';
  const VER = '5.2.8',
    SCHEMA = '5.2.4',
    BASE = new URL('assets/world-encyclopedia/', document.currentScript?.src || document.baseURI),
    states = ['未学習', '学習中', '理解済み', '要復習'];
  const E = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };
  const button = (text, fn) => {
    const b = E('button', text);
    b.type = 'button';
    b.onclick = fn;
    return b;
  };
  const fmt = (n) =>
    Number.isFinite(n)
      ? Number(n.toPrecision(7)).toLocaleString('ja-JP', { maximumFractionDigits: 8 })
      : '—';
  /* @NEXUS_ENC_FALLBACK@ */
  /* @NEXUS_ENC_VALIDATOR@ */
  /* @NEXUS_ENC_REPOSITORY@ */
  /* @NEXUS_ENC_EDITORIAL@ */
  const validator = createEncyclopediaValidator();
  const { STATUS528, wiki528 } = validator;
  const { url, fallback524, json, meta528, resolve528, loadMeta528, saveMeta528, status528 } =
    createEncyclopediaRepository(BASE, VER, SCHEMA, bundled524, validator);

  function editorialLegend526() {
    const legend = E('details', null, 'world526-legend');
    legend.append(E('summary', '色・マーカーの見方'));
    const guide = E('div');
    for (const [role, label] of [
      ['critical', '注意・誤解'],
      ['principle', '科学原理'],
      ['practice', '実務'],
      ['number', '重要数値'],
      ['advanced', '発展知識'],
      ['contrast', '比較・条件'],
      ['definition world526-marker', '最重要事項'],
    ]) {
      guide.append(E('span', label, 'world526-emphasis world526-ink-' + role));
    }
    legend.append(guide);
    return legend;
  }
  function wikipedia528(c) {
    let w = c.entry?.wikipedia;
    const d = E('details', null, 'world528-wiki');
    d.open = c.wikiOpen !== false;
    d.ontoggle = () => {
      if (d.isConnected) c.wikiOpen = d.open;
    };
    d.append(E('summary', 'Wikipediaによる導入'));
    if (wiki528(w)) {
      try {
        d.dataset.editorialDensity =
          localStorage.getItem('nexus.encyclopedia.editorialDensity.v1') || 'normal';
      } catch {
        d.dataset.editorialDensity = 'normal';
      }
      const summary = E('section', null, 'world528-wiki-intro');
      summary.append(E('h4', '基本概念'));
      for (const paragraph of wikipediaParagraphs526(w.summary))
        summary.append(E('p', paragraph, 'world526-editorial world526-key'));
      const difference = E('section', null, 'world528-wiki-difference');
      difference.append(E('h4', '世界観測データとの違い'), E('small', w.scope));
      for (const paragraph of wikipediaParagraphs526(w.difference))
        difference.append(E('p', paragraph, 'world526-editorial world526-key'));
      d.append(summary, difference);
      applyEditorial526(d, c.entry, wikipediaEditorialRules526(c.entry));
      if (d.querySelector('.world526-emphasis')) d.insertBefore(editorialLegend526(), summary);
      let links = E('p');
      for (const [k, l] of [
        ['ja', '日本語'],
        ['en', 'English'],
      ]) {
        if (links.childNodes.length) links.append(document.createTextNode('　'));
        links.append(
          w[k]
            ? safeLink(w[k].url, l + '｜' + w[k].title + ' ↗')
            : E('span', l + '：対応記事未確認'),
        );
      }
      d.append(links, E('small', '独自要約・参照日：' + w.checked_at));
      if (w.attribution) d.append(E('small', w.attribution));
    } else
      d.append(
        E(
          'p',
          c.loading
            ? '導入を読み込み中…'
            : 'Wikipedia導入は未整備です。確認済みの個別解説が追加されるまで表示しません。',
        ),
      );
    return d;
  }

  function safeLink(href, label) {
    try {
      const u = new URL(href);
      if (u.protocol !== 'https:') return E('span', '出典URL未確認');
      const a = E('a', label);
      a.href = u.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      return a;
    } catch {
      return E('span', '出典URL未確認');
    }
  }
  function section(parent, title, value, editorial = false) {
    if (value == null || value === '' || (Array.isArray(value) && !value.length)) return;
    parent.append(E('h3', title));
    if (Array.isArray(value)) {
      const ul = E('ul');
      for (const t of value) ul.append(E('li', t, editorial ? 'world526-editorial' : undefined));
      parent.append(ul);
    } else parent.append(E('p', value, editorial ? 'world526-editorial' : undefined));
  }
  function table(parent, rows) {
    let t = E('table');
    for (const [k, v] of rows) {
      let tr = E('tr'),
        th = E('th', k),
        td = E('td', v);
      th.scope = 'row';
      tr.append(th, td);
      t.append(tr);
    }
    parent.append(t);
    return t;
  }
  let dialog,
    main,
    header,
    body,
    footer,
    tabbar,
    context,
    serial = 0,
    returnFocus;
  function init() {
    if (dialog) return;
    let style = E('style');
    style.textContent = `.world-depth-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0 14px}.world523-main .world-depth-card{display:grid;gap:6px;min-height:64px;padding:10px 12px;text-align:left;border:1px solid color-mix(in srgb,var(--depth-color) 35%,transparent);background:color-mix(in srgb,var(--depth-color) 5%,transparent)}.world523-main .world-depth-card[aria-pressed=true]{border:2px solid var(--depth-color);background:color-mix(in srgb,var(--depth-color) 12%,transparent)}.world-depth-card span{font-size:.85em}.world-depth-track{height:4px;border-radius:5px;background:#8883;overflow:hidden}.world-depth-track>span{display:block;height:100%;background:var(--depth-color)}@media(max-width:600px){.world-depth-grid{grid-template-columns:1fr}}.world523-open{font-size:.8rem;margin:3px 0;padding:4px 8px;cursor:pointer}.world523-dialog{box-sizing:border-box;width:min(880px,95vw);max-width:95vw;max-height:92dvh;padding:0;border:1px solid #8887;border-radius:18px;color:var(--text,var(--fg,CanvasText));background:var(--card,Canvas);overflow:auto;overscroll-behavior:contain}.world523-dialog::backdrop{background:#0009}.world523-main{padding:18px 22px;line-height:1.7;overflow-wrap:anywhere;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Hiragino Sans","Yu Gothic",sans-serif}.world523-main button,.world523-main select,.world523-main input{font:inherit;color:inherit;background:transparent;border:1px solid #8886;border-radius:9px;padding:5px 10px;max-width:100%;cursor:pointer}.world523-main button:hover{background:#8881}.world523-main button:disabled{opacity:.5;cursor:default}.world523-main a{color:inherit;text-decoration:underline}.world523-main h2{font-size:1.2rem;margin:.2em 0}.world523-main h3{font-size:1rem;margin:1em 0 .3em}.world523-main p{white-space:pre-wrap;margin:.35em 0 .8em}.world523-main small{display:block;opacity:.8}.world523-top{display:flex;justify-content:space-between;gap:12px;align-items:start}.world523-head{display:flex;gap:12px;align-items:center}.world523-icon{flex:none;width:64px;height:64px;object-fit:contain;border-radius:12px;background:#64748b22;display:grid;place-items:center;font-weight:bold}.world523-value{font-size:1.65rem;font-weight:700;color:#1c9988}.world523-tabs,.world523-actions{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}.world523-tabs button[aria-selected=true],.world523-actions button[aria-pressed=true]{outline:2px solid #8a5ad2;outline-offset:1px;font-weight:bold}.world523-main table{width:100%;border-collapse:collapse;font-size:.9rem;margin:8px 0}.world523-main th,.world523-main td{border-bottom:1px solid #8884;padding:8px 4px;text-align:left;vertical-align:top;white-space:normal}.world523-main th{width:42%}.world523-main figure{margin:12px 0}.world523-main figure img{max-width:100%;height:auto}.world523-main math{font-size:1.2em;max-width:100%;overflow-x:auto}.world523-formula{padding:8px;overflow:auto;text-align:center}.world523-main select{max-width:100%;white-space:normal}.world523-main a{overflow-wrap:anywhere}.world523-footer{border-top:1px solid #8885;margin-top:18px;padding-top:8px}.world523-chart{width:100%;height:auto;max-height:230px}.world523-main :focus-visible{outline:2px solid #8a5ad2;outline-offset:2px}@media(max-width:600px){.world523-dialog{width:100%;max-width:100%;height:100dvh;max-height:100dvh;margin:0;border:0;border-radius:0}.world523-main{padding:12px}.world523-icon{width:48px;height:48px}.world523-tabs button{flex:1 1 40%;font-size:.85rem}}
.world526-article{font-size:1.04rem;line-height:1.95;max-width:76ch;margin:auto}.world526-article p{margin:.7em 0 1.1em;white-space:pre-wrap}.world526-kicker{font-size:.74rem;font-weight:700;letter-spacing:.10em;color:#178372}.world526-article .world526-title{font-size:1.8rem;line-height:1.45;letter-spacing:.02em;margin:.5em 0}.world526-lead{font-size:1.12em;font-weight:550;border-left:4px solid #178372;padding-left:14px}.world526-toc{background:#64748b0c;border:1px solid #64748b35;padding:14px;border-radius:10px;margin:18px 0}.world526-toc button{display:block;text-align:left;border:0;padding:4px 0;text-decoration:underline;text-underline-offset:3px;white-space:normal}.world526-chapter{padding:20px 0 10px;border-top:1px solid #8884}.world526-chapter h3{font-size:1.3rem;line-height:1.5;margin:.2em 0 .8em;scroll-margin-top:15px}.world526-depth{font-size:.73rem;letter-spacing:.05em;color:#178372;font-weight:700}.world526-equation{overflow-x:auto;max-width:100%;padding:12px 6px;background:#64748b0a;border-radius:8px;line-height:1.6;text-align:center;margin:12px 0 3px}.world526-equation mjx-container{margin:0!important;min-width:max-content}.world526-equation svg{max-width:none}.world526-article mjx-assistive-mml{position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip-path:inset(50%)!important;white-space:nowrap!important}.world526-inline{display:inline-block;max-width:100%;overflow-x:auto;vertical-align:middle}.world526-note{font-size:.88rem;opacity:.86;line-height:1.65;margin:.3em 0 1em!important}.world526-figure{margin:20px 0!important;border:1px solid #8883;padding:8px;border-radius:12px}.world526-figure img{display:block;width:100%;border-radius:8px}.world526-figure figcaption{font-size:.88rem;line-height:1.65;margin-top:7px}.world526-key{background:#17837210;border-left:4px solid #178372;padding:12px 15px;border-radius:3px;margin:12px 0}.world526-quiz{padding:12px;border:1px solid #8885;border-radius:8px;margin:15px 0}.world526-quiz summary{cursor:pointer;font-weight:600}.world526-sim{margin:16px 0;padding:14px;background:#64748b09;border:1px solid #8884;border-radius:12px}.world526-sim h4{margin:0 0 10px;font-size:1rem}.world526-sliders label{display:block;margin:10px 0}.world526-sliders input{display:block;width:100%;padding:0;margin:5px 0;accent-color:#178372}.world526-result strong{font-size:1.15em}.world526-sim svg{display:block;width:100%;height:auto}.world526-barrow{font-size:.86rem;margin:6px 0}.world526-track{height:9px;background:#64748b20;border-radius:4px;overflow:hidden}.world526-track i{display:block;height:100%}.world526-main .world526-article{min-width:0}@media(max-width:600px){.world526-article{font-size:1rem;line-height:1.85}.world526-article .world526-title{font-size:1.45rem}.world526-chapter h3{font-size:1.15rem}.world526-sim{padding:10px}}

.world523-dialog .world526-emphasis{font-weight:700}
.world523-dialog .world526-ink-critical{color:#a51d25}
.world523-dialog .world526-ink-principle{color:#1558a6}
.world523-dialog .world526-ink-practice{color:#176740}
.world523-dialog .world526-ink-number{color:#855400}
.world523-dialog .world526-ink-advanced{color:#75429c}
.world523-dialog .world526-ink-contrast{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px}
.world523-dialog.world526-dark-ink .world526-ink-critical{color:#ff9da3}
.world523-dialog.world526-dark-ink .world526-ink-principle{color:#95c7ff}
.world523-dialog.world526-dark-ink .world526-ink-practice{color:#8fe1ad}
.world523-dialog.world526-dark-ink .world526-ink-number{color:#f9ce82}
.world523-dialog.world526-dark-ink .world526-ink-advanced{color:#d6b4ff}

.world523-dialog .world526-marker{background:linear-gradient(transparent 58%,#f4d65a8c 58%,#f4d65a8c 94%,transparent 94%);color:inherit;box-decoration-break:clone;-webkit-box-decoration-break:clone;border-radius:1px}
.world523-dialog .world526-marker.world526-ink-critical{color:#a51d25}
.world523-dialog .world526-marker.world526-ink-principle{color:#1558a6}
.world523-dialog.world526-dark-ink .world526-marker{background:linear-gradient(transparent 58%,#d5ab354f 58%,#d5ab354f 94%,transparent 94%)}
.world523-dialog.world526-dark-ink .world526-marker.world526-ink-critical{color:#ff9da3}
.world523-dialog.world526-dark-ink .world526-marker.world526-ink-principle{color:#95c7ff}
.world523-dialog .world526-ink-number{font-variant-numeric:tabular-nums}
.world523-dialog .world526-ink-contrast{text-decoration-thickness:2px;text-decoration-color:#758f9c;text-underline-offset:4px;text-decoration-skip-ink:auto}
.world523-dialog.world526-dark-ink .world526-ink-contrast{text-decoration-color:#aecbd8}
.world523-dialog .world526-legend{font-size:.8rem;margin:6px 0 14px;color:inherit}
.world523-dialog .world526-legend summary{cursor:pointer;width:fit-content}
.world523-dialog .world526-legend div{display:flex;flex-wrap:wrap;gap:6px 14px;padding:7px 0}
@media(forced-colors:active){.world523-dialog .world526-marker{background:transparent;text-decoration:underline double}}

.world523-dialog .world526-study-tools{border-block:1px solid #8884;margin:8px 0 16px;padding:10px 0}
.world523-dialog .world526-study-controls{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center}
.world523-dialog .world526-study-controls label{font-size:.85rem;display:flex;gap:6px;align-items:center}
.world523-dialog .world526-chapter-nav{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}
.world523-dialog .world526-chapter-nav:empty{display:none}
.world523-dialog .world526-chapter-nav select{min-width:0;max-width:100%;flex:1 1 220px}
.world523-dialog .world526-study-hidden{display:none!important}
.world523-dialog .world526-review-panel[hidden],.world523-dialog .world526-personal-notes[hidden]{display:none}
.world523-dialog .world526-review-quote{border-left:3px solid #178372;padding-left:12px}
.world523-dialog [data-editorial-density=none] .world526-emphasis{color:inherit!important;font-weight:inherit;text-decoration:none;background:none!important}
.world523-dialog [data-editorial-density=light] .world526-emphasis:not(.world526-marker):not(.world526-ink-critical){color:inherit;font-weight:inherit;text-decoration:none;background:none}
.world523-dialog [data-editorial-density=strong] .world526-emphasis{font-weight:800;text-decoration:underline;text-underline-offset:3px}
.world523-dialog .world526-recall-word{display:inline;color:inherit;background:#d05a5a22;border:1px solid #b64545;padding:0 7px;min-width:2.8em;font-weight:700;border-radius:4px;line-height:1.5}
.world523-dialog .world526-recall-word[aria-expanded=true]{background:transparent;color:inherit}
.world523-dialog .world526-term-word{display:inline;color:#1558a6;padding:0;border:0;border-radius:0;text-decoration:underline dotted;text-underline-offset:3px;font-weight:700;line-height:inherit}
.world523-dialog.world526-dark-ink .world526-term-word{color:#95c7ff}
.world523-dialog .world526-term-panel{margin:8px 0 14px;border:1px solid #8885;border-radius:8px;padding:10px;background:#64748b0a}
.world523-dialog .world526-personal-notes{margin-top:10px;font-size:.86rem}
.world523-dialog .world526-personal-notes summary{cursor:pointer}
.world523-dialog .world526-personal-notes textarea{box-sizing:border-box;display:block;width:100%;margin:6px 0;padding:8px;font:inherit;color:inherit;background:transparent;border:1px solid #8886;border-radius:6px}
.world523-dialog .world526-note-item{margin-top:8px;padding:6px 0;border-top:1px solid #8884;overflow-wrap:anywhere}
.world523-dialog .world526-personal-mark{background:#b3df9c80;color:inherit;border-bottom:1px solid #278a58;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.world523-dialog.world526-dark-ink .world526-personal-mark{background:#478f5555;border-color:#8fe1ad}

.world528-wiki{margin:14px 0;padding:12px 15px;border:1px solid #8885;border-radius:10px;background:#64748b0a}.world528-wiki summary{font-weight:700;cursor:pointer}.world528-wiki p{margin:.65em 0}.world528-progress{margin:8px 0;min-height:1.5em}
`;
    style.textContent += `.world523-main .official-hero{position:relative;isolation:isolate;box-sizing:border-box;overflow:hidden;border:1px solid #92a7bd66;border-radius:16px;padding:clamp(12px,2.5vw,22px);margin:12px 0 20px;background:radial-gradient(ellipse at 88% 4%,var(--indicator-glow,#79b6e9) 0%,transparent 58%),linear-gradient(145deg,#f7fbff,#eef4fa);color:#142b45;overflow-wrap:anywhere}.official-hero:before{content:"";position:absolute;z-index:-1;inset:0;background:radial-gradient(ellipse 90px 28px at 91% 14%,#fff9 0 65%,transparent 70%),radial-gradient(ellipse 60px 20px at 78% 9%,#fff8 0 65%,transparent 70%);pointer-events:none}.official-hero[data-background="wx01"]:before,.official-hero[data-background="soil04"]:before{background-position:right top;background-repeat:no-repeat;background-size:100% auto}.official-hero[data-background="wx01"]:before{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20820%20360%22%3E%3Cdefs%3E%3CradialGradient%20id%3D%22sun%22%3E%3Cstop%20stop-color%3D%22%23ffcf72%22%20stop-opacity%3D%22.75%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23ffcf72%22%20stop-opacity%3D%220%22%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%22fade%22%3E%3Cstop%20stop-color%3D%22%23fff%22%20stop-opacity%3D%220%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23f9c480%22%20stop-opacity%3D%22.3%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%22724%22%20cy%3D%2276%22%20r%3D%22113%22%20fill%3D%22url(%23sun)%22%2F%3E%3Ccircle%20cx%3D%22724%22%20cy%3D%2276%22%20r%3D%2236%22%20fill%3D%22%23fff0b8%22%20opacity%3D%22.85%22%2F%3E%3Cg%20stroke%3D%22%23ffe3a2%22%20stroke-width%3D%228%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D%22M724%2022v-13M770%2034l12-10M781%2076h15%22%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23fff8e7%22%20stroke-width%3D%224%22%20opacity%3D%22.8%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D%22M650%20116q-10%2014%200%2028t0%2028M669%20108q-10%2014%200%2028t0%2028%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M340%20236Q440%20195%20520%20222T660%20184T820%20220V360H340Z%22%20fill%3D%22url(%23fade)%22%2F%3E%3Cpath%20d%3D%22M340%20236Q440%20195%20520%20222T660%20184T820%20220%22%20fill%3D%22none%22%20stroke%3D%22%23f5bc73%22%20stroke-opacity%3D%22.45%22%20stroke-width%3D%223%22%2F%3E%3Ccircle%20cx%3D%22660%22%20cy%3D%22184%22%20r%3D%226%22%20fill%3D%22%23f5bc73%22%2F%3E%3Cg%20transform%3D%22translate(756%20117)%22%20opacity%3D%22.85%22%3E%3Crect%20x%3D%22-8%22%20y%3D%220%22%20width%3D%2216%22%20height%3D%2256%22%20rx%3D%228%22%20fill%3D%22%23fff9ed%22%2F%3E%3Cpath%20d%3D%22M0%2014V56%22%20stroke%3D%22%23ef9e74%22%20stroke-width%3D%226%22%20stroke-linecap%3D%22round%22%2F%3E%3Ccircle%20cy%3D%2255%22%20r%3D%2212%22%20fill%3D%22%23f3a27b%22%20stroke%3D%22%23fff9ed%22%20stroke-width%3D%223%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="soil04"]:before{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20820%20360%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22fade%22%3E%3Cstop%20stop-color%3D%22%23fff%22%20stop-opacity%3D%220%22%2F%3E%3Cstop%20offset%3D%22.55%22%20stop-color%3D%22%23cba78a%22%20stop-opacity%3D%22.16%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23cba78a%22%20stop-opacity%3D%22.46%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22heat%22%3E%3Cstop%20stop-color%3D%22%23f4bc85%22%20stop-opacity%3D%220%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23f4bc85%22%20stop-opacity%3D%22.5%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cpath%20d%3D%22M290%20107Q480%20116%20620%2097T820%2095V360H290Z%22%20fill%3D%22url(%23fade)%22%2F%3E%3Cpath%20d%3D%22M430%20106Q600%20111%20820%2092%22%20fill%3D%22none%22%20stroke%3D%22%23b5bc8d%22%20stroke-width%3D%225%22%20opacity%3D%22.65%22%2F%3E%3Cpath%20d%3D%22M390%20153Q590%20139%20820%20154M390%20209Q590%20196%20820%20210M390%20269Q590%20256%20820%20270%22%20fill%3D%22none%22%20stroke%3D%22%23b38f74%22%20stroke-opacity%3D%22.2%22%20stroke-width%3D%2216%22%2F%3E%3Cpath%20d%3D%22M390%20220Q600%20229%20820%20212V245Q600%20260%20390%20246Z%22%20fill%3D%22url(%23heat)%22%2F%3E%3Cg%20stroke%3D%22%23fff6e7%22%20stroke-width%3D%222%22%20fill%3D%22none%22%20opacity%3D%22.9%22%3E%3Cpath%20d%3D%22M725%20110V292M716%20110h18M718%20155h14M718%20200h14M718%20245h14M716%20292h18%22%2F%3E%3Ccircle%20cx%3D%22725%22%20cy%3D%22230%22%20r%3D%226%22%20fill%3D%22%23efb17f%22%2F%3E%3Cpath%20d%3D%22M754%2095Q750%20117%20738%20127M754%2095Q760%20114%20771%20128%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M754%2096V72%22%20stroke%3D%22%23a7af79%22%20stroke-width%3D%223%22%2F%3E%3Cpath%20d%3D%22M754%2078Q729%2074%20731%2058Q753%2058%20754%2078M754%2072Q756%2050%20779%2051Q778%2071%20754%2072%22%20fill%3D%22%23a7af79%22%20opacity%3D%22.8%22%2F%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx02"]:before,.official-hero[data-background="wx03"]:before,.official-hero[data-background="wx04"]:before{background-position:right top;background-repeat:no-repeat;background-size:100% auto}.official-hero[data-background="wx02"]:before{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20820%20360%22%3E%3Ccircle%20cx%3D%22728%22%20cy%3D%2276%22%20r%3D%2243%22%20fill%3D%22%23c7d9f3%22%20opacity%3D%22.45%22%2F%3E%3Cpath%20d%3D%22M738%2043a34%2034%200%201%200%2019%2054%2038%2038%200%200%201-19-54Z%22%20fill%3D%22%23f1f5ff%22%20opacity%3D%22.9%22%2F%3E%3Cg%20fill%3D%22%23fff%22%20opacity%3D%22.8%22%3E%3Ccircle%20cx%3D%22665%22%20cy%3D%2244%22%20r%3D%223%22%2F%3E%3Ccircle%20cx%3D%22785%22%20cy%3D%2237%22%20r%3D%222.5%22%2F%3E%3Ccircle%20cx%3D%22680%22%20cy%3D%2295%22%20r%3D%222%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M410%20216Q500%20250%20590%20267T820%20210%22%20fill%3D%22none%22%20stroke%3D%22%23779ac6%22%20stroke-width%3D%223%22%20opacity%3D%22.35%22%2F%3E%3Ccircle%20cx%3D%22590%22%20cy%3D%22267%22%20r%3D%226%22%20fill%3D%22%23779ac6%22%20opacity%3D%22.45%22%2F%3E%3Cg%20transform%3D%22translate(778%20116)%22%20opacity%3D%22.72%22%3E%3Crect%20x%3D%22-7%22%20width%3D%2214%22%20height%3D%2254%22%20rx%3D%227%22%20fill%3D%22%23f5f9ff%22%2F%3E%3Cpath%20d%3D%22M0%2039V54%22%20stroke%3D%22%23739fc8%22%20stroke-width%3D%226%22%20stroke-linecap%3D%22round%22%2F%3E%3Ccircle%20cy%3D%2254%22%20r%3D%2210%22%20fill%3D%22%23739fc8%22%20stroke%3D%22%23f5f9ff%22%20stroke-width%3D%223%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx03"]:before{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20820%20360%22%3E%3Cpath%20d%3D%22M405%20210Q490%20120%20570%20170T820%20151V360H405Z%22%20fill%3D%22%239bb9d2%22%20opacity%3D%22.12%22%2F%3E%3Cpath%20d%3D%22M405%20210Q490%20120%20570%20170T820%20151%22%20fill%3D%22none%22%20stroke%3D%22%237faac9%22%20stroke-width%3D%223%22%20opacity%3D%22.38%22%2F%3E%3Cpath%20d%3D%22M400%20183H820%22%20stroke%3D%22%237faac9%22%20stroke-width%3D%223%22%20stroke-dasharray%3D%229%209%22%20opacity%3D%22.5%22%2F%3E%3Cg%20transform%3D%22translate(720%2082)%22%20opacity%3D%22.65%22%3E%3Ccircle%20r%3D%2244%22%20fill%3D%22%23edf5fc%22%20stroke%3D%22%239ab7cb%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M-19%20-9H19M-19%209H19%22%20stroke%3D%22%2389a9c3%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%2F%3E%3Ccircle%20cx%3D%22-26%22%20cy%3D%22-27%22%20r%3D%224%22%20fill%3D%22%23e6b679%22%2F%3E%3Ccircle%20cx%3D%2225%22%20cy%3D%2228%22%20r%3D%224%22%20fill%3D%22%2391b6d3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx04"]:before{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20820%20360%22%3E%3Cg%20transform%3D%22translate(732%2079)%22%20opacity%3D%22.66%22%3E%3Ccircle%20r%3D%2244%22%20fill%3D%22%23f4f9ff%22%20stroke%3D%22%238db0ce%22%20stroke-width%3D%223%22%2F%3E%3Cpath%20d%3D%22M0-33V-28M33%200H28M0%2033V28M-33%200H-28M0%200V-21M0%200L17%2010%22%20stroke%3D%22%23779cbe%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%2F%3E%3Ccircle%20r%3D%224%22%20fill%3D%22%23779cbe%22%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%239ab9d2%22%20opacity%3D%22.28%22%3E%3Cpath%20d%3D%22M435%20250H820M435%20207H820M435%20164H820M490%20145V260M550%20145V260M610%20145V260M670%20145V260M730%20145V260M790%20145V260%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M435%20238L490%20222%20550%20232%20610%20179%20670%20155%20730%20187%20790%20208%20820%20218%22%20fill%3D%22none%22%20stroke%3D%22%2380abc9%22%20stroke-width%3D%223%22%20opacity%3D%22.48%22%2F%3E%3Cg%20fill%3D%22%2380abc9%22%20opacity%3D%22.55%22%3E%3Ccircle%20cx%3D%22490%22%20cy%3D%22222%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22550%22%20cy%3D%22232%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22610%22%20cy%3D%22179%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22670%22%20cy%3D%22155%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22730%22%20cy%3D%22187%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22790%22%20cy%3D%22208%22%20r%3D%224%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx05"]:before,.official-hero[data-background="wx06"]:before,.official-hero[data-background="wx07"]:before,.official-hero[data-background="wx08"]:before,.official-hero[data-background="wx09"]:before,.official-hero[data-background="wx10"]:before,.official-hero[data-background="wx11"]:before,.official-hero[data-background="wx12"]:before,.official-hero[data-background="wx13"]:before,.official-hero[data-background="wx14"]:before,.official-hero[data-background="wx15"]:before{background-position:right top;background-repeat:no-repeat;background-size:100% auto}.official-hero[data-background="wx05"]:before{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20820%20360%22%3E%3Cg%20opacity%3D%22.54%22%3E%3Cpath%20d%3D%22M440%20180H810%22%20fill%3D%22none%22%20stroke%3D%22%2395adc1%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20stroke-dasharray%3D%228%209%22%2F%3E%3Cpath%20d%3D%22M460%20205Q540%20218%20620%20156T810%20120%22%20fill%3D%22none%22%20stroke%3D%22%23d8a77c%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Cpath%20d%3D%22M710%20180V142m-7%207%207-7%207%207%22%20fill%3D%22none%22%20stroke%3D%22%23d8a77c%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Cpath%20d%3D%22M560%20180V214m-7-7%207%207%207-7%22%20fill%3D%22none%22%20stroke%3D%22%2388accd%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Ccircle%20cx%3D%22620%22%20cy%3D%22156%22%20r%3D%226%22%20fill%3D%22%23d8a77c%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx06"]:before{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20820%20360%22%3E%3Cg%20opacity%3D%22.54%22%3E%3Cpath%20d%3D%22M440%20180H810%22%20fill%3D%22none%22%20stroke%3D%22%2395adc1%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20stroke-dasharray%3D%228%209%22%2F%3E%3Cpath%20d%3D%22M455%20148Q525%20115%20600%20186T810%20207%22%20fill%3D%22none%22%20stroke%3D%22%238daecb%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Cpath%20d%3D%22M725%20180V211m-7-7%207%207%207-7%22%20fill%3D%22none%22%20stroke%3D%22%238daecb%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Cpath%20d%3D%22M530%20180V125m-7%207%207-7%207%207%22%20fill%3D%22none%22%20stroke%3D%22%23d8a77c%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Ccircle%20cx%3D%22725%22%20cy%3D%22211%22%20r%3D%225%22%20fill%3D%22%238caeca%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx07"]:before{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20820%20360%22%3E%3Cg%20opacity%3D%22.54%22%3E%3Cpath%20d%3D%22M435%20211Q500%20251%20560%20227T670%20108T810%20189%22%20fill%3D%22none%22%20stroke%3D%22%238caeca%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Ccircle%20cx%3D%22670%22%20cy%3D%22108%22%20r%3D%227%22%20fill%3D%22%23e1b486%22%2F%3E%3Ccircle%20cx%3D%22500%22%20cy%3D%22239%22%20r%3D%227%22%20fill%3D%22%238caeca%22%2F%3E%3Cpath%20d%3D%22M759%20108V239M746%20108h26M746%20239h26%22%20fill%3D%22none%22%20stroke%3D%22%239ea6b9%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Cpath%20d%3D%22M760%20117l-7%209m7-9%207%209M760%20230l-7-9m7%209%207-9%22%20fill%3D%22none%22%20stroke%3D%22%239ea6b9%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx08"]:before{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20820%20360%22%3E%3Cg%20opacity%3D%22.54%22%3E%3Cpath%20transform%3D%22translate(730%2088)%20scale(1.7)%22%20d%3D%22M0-28C-8-15-23%201-23%2013a23%2023%200%200%200%2046%200C23%201%208-15%200-28Z%22%20fill%3D%22%239ac9df%22%2F%3E%3Cpath%20transform%3D%22translate(785%20130)%20scale(0.55)%22%20d%3D%22M0-28C-8-15-23%201-23%2013a23%2023%200%200%200%2046%200C23%201%208-15%200-28Z%22%20fill%3D%22%239ac9df%22%2F%3E%3Cpath%20transform%3D%22translate(655%20128)%20scale(0.7)%22%20d%3D%22M0-28C-8-15-23%201-23%2013a23%2023%200%200%200%2046%200C23%201%208-15%200-28Z%22%20fill%3D%22%239ac9df%22%2F%3E%3Cpath%20d%3D%22M470%20219H800M470%20235H710%22%20fill%3D%22none%22%20stroke%3D%22%23a0b9d0%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Cpath%20d%3D%22M715%2087h30m-27%2012%2024-24%22%20stroke%3D%22%23f7fbff%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx09"]:before{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20820%20360%22%3E%3Cg%20opacity%3D%22.54%22%3E%3Cg%20fill%3D%22%23d7e9f4%22%20stroke%3D%22%238fb5ce%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22M650%2078l90-36%2060%2042-90%2037Z%22%2F%3E%3Cpath%20d%3D%22M650%2078v100l60%2043V121Z%22%2F%3E%3Cpath%20d%3D%22M710%20121v100l90-38V84Z%22%2F%3E%3C%2Fg%3E%3Cpath%20transform%3D%22translate(690%20133)%20scale(0.48)%22%20d%3D%22M0-28C-8-15-23%201-23%2013a23%2023%200%200%200%2046%200C23%201%208-15%200-28Z%22%20fill%3D%22%239ac9df%22%2F%3E%3Cpath%20transform%3D%22translate(755%20155)%20scale(0.55)%22%20d%3D%22M0-28C-8-15-23%201-23%2013a23%2023%200%200%200%2046%200C23%201%208-15%200-28Z%22%20fill%3D%22%239ac9df%22%2F%3E%3Cpath%20transform%3D%22translate(745%2074)%20scale(0.3)%22%20d%3D%22M0-28C-8-15-23%201-23%2013a23%2023%200%200%200%2046%200C23%201%208-15%200-28Z%22%20fill%3D%22%239ac9df%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx10"]:before{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20820%20360%22%3E%3Cg%20opacity%3D%22.54%22%3E%3Cpath%20transform%3D%22translate(740%20105)%20scale(1.05)%22%20d%3D%22M0-28C-8-15-23%201-23%2013a23%2023%200%200%200%2046%200C23%201%208-15%200-28Z%22%20fill%3D%22%239ac9df%22%2F%3E%3Cpath%20d%3D%22M470%2070Q570%20102%20810%20170%22%20fill%3D%22none%22%20stroke%3D%22%2388aacb%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Cpath%20d%3D%22M470%20205Q570%20185%20810%20124%22%20fill%3D%22none%22%20stroke%3D%22%23a7bdce%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Ccircle%20cx%3D%22698%22%20cy%3D%22146%22%20r%3D%227%22%20fill%3D%22%238caeca%22%2F%3E%3Cpath%20d%3D%22M640%20244H810%22%20fill%3D%22none%22%20stroke%3D%22%23a0b9d0%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Cpath%20transform%3D%22translate(670%20226)%20scale(0.32)%22%20d%3D%22M0-28C-8-15-23%201-23%2013a23%2023%200%200%200%2046%200C23%201%208-15%200-28Z%22%20fill%3D%22%239ac9df%22%2F%3E%3Cpath%20transform%3D%22translate(775%20226)%20scale(0.38)%22%20d%3D%22M0-28C-8-15-23%201-23%2013a23%2023%200%200%200%2046%200C23%201%208-15%200-28Z%22%20fill%3D%22%239ac9df%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx11"]:before{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20820%20360%22%3E%3Cg%20opacity%3D%22.54%22%3E%3Cg%20stroke%3D%22%239cb6cc%22%20fill%3D%22none%22%20stroke-width%3D%222%22%3E%3Crect%20x%3D%22645%22%20y%3D%2247%22%20width%3D%22158%22%20height%3D%22160%22%20rx%3D%2214%22%2F%3E%3Cpath%20d%3D%22M632%2087h35m-9-8%209%208-9%208M785%20165h35m-9-8%209%208-9%208%22%2F%3E%3C%2Fg%3E%3Ccircle%20cx%3D%22668%22%20cy%3D%2277%22%20r%3D%225%22%20fill%3D%22%238caeca%22%2F%3E%3Ccircle%20cx%3D%22722%22%20cy%3D%2294%22%20r%3D%225%22%20fill%3D%22%238caeca%22%2F%3E%3Ccircle%20cx%3D%22773%22%20cy%3D%22122%22%20r%3D%225%22%20fill%3D%22%238caeca%22%2F%3E%3Ccircle%20cx%3D%22684%22%20cy%3D%22169%22%20r%3D%225%22%20fill%3D%22%238caeca%22%2F%3E%3Ccircle%20cx%3D%22742%22%20cy%3D%22183%22%20r%3D%225%22%20fill%3D%22%238caeca%22%2F%3E%3Ccircle%20cx%3D%22774%22%20cy%3D%2266%22%20r%3D%225%22%20fill%3D%22%238caeca%22%2F%3E%3Cpath%20transform%3D%22translate(720%20138)%20scale(0.55)%22%20d%3D%22M0-28C-8-15-23%201-23%2013a23%2023%200%200%200%2046%200C23%201%208-15%200-28Z%22%20fill%3D%22%239ac9df%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx12"]:before{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20820%20360%22%3E%3Cg%20opacity%3D%22.54%22%3E%3Cpath%20d%3D%22M435%20230L560%20204%20650%20143%20700%20175%20810%20132%22%20fill%3D%22none%22%20stroke%3D%22%239aaeb2%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Cg%20transform%3D%22translate(745%2084)%22%3E%3Cpath%20d%3D%22M-49%2023A54%2054%200%201%201%2049%2023%22%20fill%3D%22%23eef5fb%22%20stroke%3D%22%2391aec8%22%20stroke-width%3D%223%22%2F%3E%3Cpath%20d%3D%22M-36-21l7%205M0-45v9M36-21l-7%205M0%200l23-23%22%20stroke%3D%22%237299bc%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%2F%3E%3Ccircle%20r%3D%225%22%20fill%3D%22%237299bc%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M745%20136V160%22%20fill%3D%22none%22%20stroke%3D%22%2388a3b6%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20stroke-dasharray%3D%225%205%22%2F%3E%3Ccircle%20cx%3D%22745%22%20cy%3D%22160%22%20r%3D%225%22%20fill%3D%22%238caeca%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx13"]:before{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20820%20360%22%3E%3Cg%20opacity%3D%22.54%22%3E%3Cpath%20d%3D%22M440%20224Q480%20210%20520%20224T600%20224T680%20224T760%20224T820%20224%22%20fill%3D%22none%22%20stroke%3D%22%237eafca%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Cpath%20d%3D%22M520%20216L630%2095%20720%20216%22%20fill%3D%22none%22%20stroke%3D%22%23a4b5b3%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Cg%20transform%3D%22translate(751%2074)%22%3E%3Cpath%20d%3D%22M-49%2023A54%2054%200%201%201%2049%2023%22%20fill%3D%22%23eef5fb%22%20stroke%3D%22%2391aec8%22%20stroke-width%3D%223%22%2F%3E%3Cpath%20d%3D%22M-36-21l7%205M0-45v9M36-21l-7%205M0%200l23-23%22%20stroke%3D%22%237299bc%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%2F%3E%3Ccircle%20r%3D%225%22%20fill%3D%22%237299bc%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M751%20128V215%22%20fill%3D%22none%22%20stroke%3D%22%2388a3b6%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20stroke-dasharray%3D%226%206%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx14"]:before{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20820%20360%22%3E%3Cg%20opacity%3D%22.54%22%3E%3Cg%20transform%3D%22translate(635%2094)%22%3E%3Cpath%20d%3D%22M-49%2023A54%2054%200%201%201%2049%2023%22%20fill%3D%22%23eef5fb%22%20stroke%3D%22%2391aec8%22%20stroke-width%3D%223%22%2F%3E%3Cpath%20d%3D%22M-36-21l7%205M0-45v9M36-21l-7%205M0%200l23-23%22%20stroke%3D%22%237299bc%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%2F%3E%3Ccircle%20r%3D%225%22%20fill%3D%22%237299bc%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22translate(775%2094)%22%3E%3Cpath%20d%3D%22M-49%2023A54%2054%200%201%201%2049%2023%22%20fill%3D%22%23eef5fb%22%20stroke%3D%22%2391aec8%22%20stroke-width%3D%223%22%2F%3E%3Cpath%20d%3D%22M-36-21l7%205M0-45v9M36-21l-7%205M0%200l23-23%22%20stroke%3D%22%237299bc%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%2F%3E%3Ccircle%20r%3D%225%22%20fill%3D%22%237299bc%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M658%20207H752m-12-10%2012%2010-12%2010%22%20fill%3D%22none%22%20stroke%3D%22%2391a8bd%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Cpath%20d%3D%22M635%20150v35M775%20150v35%22%20fill%3D%22none%22%20stroke%3D%22%23a3b7ca%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx15"]:before{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20820%20360%22%3E%3Cg%20opacity%3D%22.54%22%3E%3Cpath%20d%3D%22M470%2083H699Q737%2083%20737%2059T700%2035%22%20fill%3D%22none%22%20stroke%3D%22%238fb6cc%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Cpath%20d%3D%22M430%20128H775Q810%20128%20810%20101T780%2077%22%20fill%3D%22none%22%20stroke%3D%22%238fb6cc%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Cpath%20d%3D%22M470%20170H695Q729%20170%20729%20193T695%20215%22%20fill%3D%22none%22%20stroke%3D%22%238fb6cc%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3Cpath%20d%3D%22M555%20240H790%22%20fill%3D%22none%22%20stroke%3D%22%23a6c2d5%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx16"]:before,.official-hero[data-background="wx17"]:before,.official-hero[data-background="wx18"]:before,.official-hero[data-background="wx19"]:before,.official-hero[data-background="wx20"]:before,.official-hero[data-background="wx21"]:before,.official-hero[data-background="wx22"]:before,.official-hero[data-background="wx23"]:before,.official-hero[data-background="wx24"]:before,.official-hero[data-background="wx25"]:before,.official-hero[data-background="wx26"]:before,.official-hero[data-background="wx27"]:before,.official-hero[data-background="wx28"]:before,.official-hero[data-background="wx29"]:before,.official-hero[data-background="wx30"]:before,.official-hero[data-background="wx31"]:before,.official-hero[data-background="wx32"]:before,.official-hero[data-background="wx33"]:before{background-position:right top;background-repeat:no-repeat;background-size:100% auto}.official-hero[data-background="wx16"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M440 82h280q45 0 45-28t-42-25M440 126h335q38 0 38-25t-32-24M510 170h200q35 0 35 22t-32 22%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M768 145h45m-13-10 13 10-13 10%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx17"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M465 90h130l28-22 27 62 40-96 26 56h84%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M455 184h240q37 0 37 24t-34 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx18"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22730%22 cy%3D%22113%22 r%3D%2262%22 fill%3D%22%23e0ecf4%22%2F%3E%3Cpath d%3D%22M730 49v128M666 113h128M685 158l90-90m-90 0 90 90%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M730 113l28-43-11 48Z%22 fill%3D%22%2391b5cb%22 stroke%3D%22none%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx19"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M682 84q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M700 105l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M728 105l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M756 105l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M465 217H810M495 217v-45h28v45m27 0v-67h28v67m27 0v-31h28v31m27 0v-83h28v83%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx20"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M690 81q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M690 97l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M710 97l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M730 97l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M750 97l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M770 97l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Ccircle cx%3D%22624%22 cy%3D%22155%22 r%3D%2235%22 fill%3D%22%23dceaf2%22%2F%3E%3Cpath d%3D%22M624 133v22l16 9%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M445 238h360m-138 0v-63h32v63m28 0v-36h32v36%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx21"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M690 81q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M738 100q-20 25 0 29 20-4 0-29Z%22 fill%3D%22%23a6cce2%22 stroke%3D%22none%22%2F%3E%3Ccircle cx%3D%22646%22 cy%3D%22165%22 r%3D%2239%22 fill%3D%22%23dceaf2%22%2F%3E%3Cpath d%3D%22M632 179l28-28%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Ccircle cx%3D%22632%22 cy%3D%22151%22 r%3D%225%22 fill%3D%22%2386aec8%22%2F%3E%3Ccircle cx%3D%22660%22 cy%3D%22179%22 r%3D%225%22 fill%3D%22%2386aec8%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx22"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M693 85q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M686 124h24m-12-12v24m-8-20 16 16m0-16-16 16%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M723 143h24m-12-12v24m-8-20 16 16m0-16-16 16%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M761 115h24m-12-12v24m-8-20 16 16m0-16-16 16%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M440 230H810M545 230v-25h30v25m28 0v-57h30v57m28 0v-38h30v38%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx23"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M450 220Q530 196 610 207T810 179V250H450Z%22 fill%3D%22%23dcecf8%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M755 77v153m0-130h18m-18 25h10m-10 25h18m-18 25h10m-10 25h18%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M678 85h24m-12-12v24m-8-20 16 16m0-16-16 16%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx24"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22743%22 cy%3D%2280%22 r%3D%2231%22 fill%3D%22%23f2d297%22%2F%3E%3Cpath d%3D%22M743 30v-13m0 113v13m-50-63h-13m113 0h13%22 fill%3D%22none%22 stroke%3D%22%23e3b879%22%2F%3E%3Ccircle cx%3D%22630%22 cy%3D%22155%22 r%3D%2235%22 fill%3D%22%23dceaf2%22%2F%3E%3Cpath d%3D%22M630 133v22l16 9%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M460 236h350M530 236q110-150 220 0%22 fill%3D%22none%22 stroke%3D%22%23dcb97c%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx25"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22745%22 cy%3D%2265%22 r%3D%2231%22 fill%3D%22%23f2d297%22%2F%3E%3Cpath d%3D%22M745 15v-13m0 113v13m-50-63h-13m113 0h13%22 fill%3D%22none%22 stroke%3D%22%23e3b879%22%2F%3E%3Cpath d%3D%22M704 107l-64 108m98-107-37 108m70-101-11 101%22 fill%3D%22none%22 stroke%3D%22%23dcb97c%22%2F%3E%3Cpath d%3D%22M510 218h300l-45 28H465Z%22 fill%3D%22%23d5e4ec%22 stroke%3D%22none%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx26"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22743%22 cy%3D%2265%22 r%3D%2231%22 fill%3D%22%23f2d297%22%2F%3E%3Cpath d%3D%22M743 15v-13m0 113v13m-50-63h-13m113 0h13%22 fill%3D%22none%22 stroke%3D%22%23e3b879%22%2F%3E%3Cpath d%3D%22M719 104l-90 98m119-95-90 98m116-89-90 98%22 fill%3D%22none%22 stroke%3D%22%23dcb97c%22%2F%3E%3Cpath d%3D%22M585 182l116 65 22-35-116-65Z%22 fill%3D%22%23bfd9e9%22 stroke%3D%22none%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx27"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22741%22 cy%3D%2265%22 r%3D%2231%22 fill%3D%22%23f2d297%22%2F%3E%3Cpath d%3D%22M741 15v-13m0 113v13m-50-63h-13m113 0h13%22 fill%3D%22none%22 stroke%3D%22%23e3b879%22%2F%3E%3Cpath d%3D%22M610 100q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M682 111l-96 102m115-94-10 94m33-97 58 97%22 fill%3D%22none%22 stroke%3D%22%23bdc8b2%22%2F%3E%3Cpath d%3D%22M440 234H820%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx28"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22749%22 cy%3D%2277%22 r%3D%2231%22 fill%3D%22%23f2d297%22%2F%3E%3Cpath d%3D%22M749 27v-13m0 113v13m-50-63h-13m113 0h13%22 fill%3D%22none%22 stroke%3D%22%23e3b879%22%2F%3E%3Cpath d%3D%22M693 117l-72 105m104-100-32 100m66-99 9 99%22 fill%3D%22none%22 stroke%3D%22%23b8a6d0%22%2F%3E%3Cpath d%3D%22M480 231h335%22 fill%3D%22none%22 stroke%3D%22%23b8a6d0%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx29"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M590 85q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M682 123q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M707 69q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Ccircle cx%3D%22766%22 cy%3D%2246%22 r%3D%2231%22 fill%3D%22%23f2d297%22%2F%3E%3Cpath d%3D%22M766 -4v-13m0 113v13m-50-63h-13m113 0h13%22 fill%3D%22none%22 stroke%3D%22%23e3b879%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx30"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M440 234H820%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M620 185q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M718 175q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M460 185h100%22 fill%3D%22none%22 stroke%3D%22%23a4b7c6%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx31"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M440 234H820%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M620 120q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M718 103q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M460 115h100%22 fill%3D%22none%22 stroke%3D%22%23a4b7c6%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx32"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M440 234H820%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M585 61q50-18 97 0t115-10M600 83q50-18 96 0t110-10M620 100q35-10 78 1t93-8%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx33"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M490 230l110-93 100 93m-32 0 70-78 78 78%22 fill%3D%22%23c9dce7%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M450 100h358M510 130h305M450 160h325M500 190h315%22 fill%3D%22none%22 stroke%3D%22%23c8d9e5%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx34"]:before,.official-hero[data-background="wx35"]:before,.official-hero[data-background="wx36"]:before,.official-hero[data-background="wx37"]:before,.official-hero[data-background="wx38"]:before,.official-hero[data-background="wx39"]:before,.official-hero[data-background="wx40"]:before,.official-hero[data-background="wx41"]:before,.official-hero[data-background="wx42"]:before,.official-hero[data-background="wx43"]:before,.official-hero[data-background="wx44"]:before,.official-hero[data-background="wx45"]:before,.official-hero[data-background="wx46"]:before,.official-hero[data-background="wx47"]:before,.official-hero[data-background="wx48"]:before,.official-hero[data-background="wx49"]:before,.official-hero[data-background="wx50"]:before,.official-hero[data-background="wx51"]:before,.official-hero[data-background="wx52"]:before,.official-hero[data-background="wx53"]:before,.official-hero[data-background="wx54"]:before,.official-hero[data-background="wx55"]:before,.official-hero[data-background="wx56"]:before,.official-hero[data-background="wx57"]:before,.official-hero[data-background="wx58"]:before,.official-hero[data-background="wx59"]:before,.official-hero[data-background="wx60"]:before,.official-hero[data-background="wx61"]:before,.official-hero[data-background="wx62"]:before{background-position:right top;background-repeat:no-repeat;background-size:100% auto}.official-hero[data-background="wx34"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22710%22 cy%3D%2267%22 r%3D%2218%22 fill%3D%22%23bdd1e1%22%2F%3E%3Cpath d%3D%22M710 90v62m-40-33 40-20 40 20m-40 33-28 51m28-51 28 51%22 fill%3D%22none%22 stroke%3D%22%239eb7cb%22%2F%3E%3Ccircle cx%3D%22780%22 cy%3D%2279%22 r%3D%2226%22 fill%3D%22%23f2d297%22%2F%3E%3Cpath d%3D%22M780 41v-10m0 86v10m-38-48h-10m86 0h10%22 fill%3D%22none%22 stroke%3D%22%23e3b879%22%2F%3E%3Cpath d%3D%22M470 100h140q35 0 35-25t-30-20M450 140h220q34 0 34 22t-32 22%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx35"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22653%22 cy%3D%2268%22 r%3D%2226%22 fill%3D%22%23f2d297%22%2F%3E%3Cpath d%3D%22M653 30v-10m0 86v10m-38-48h-10m86 0h10%22 fill%3D%22none%22 stroke%3D%22%23e3b879%22%2F%3E%3Cpath d%3D%22M706 111q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M732 126l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M757 126l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M782 126l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M650 150q-20 25 0 29 20-4 0-29Z%22 fill%3D%22%23a6cce2%22 stroke%3D%22none%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx36"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M460 128q130-70 320-32M460 185q130-70 320-32%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M729 110v57m-8-47 8-10 8 10m-8 37-8 10-8-10%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M620 196q-20 25 0 29 20-4 0-29Z%22 fill%3D%22%23a6cce2%22 stroke%3D%22none%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx37"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M455 112q130-100 340-48M455 188q130-50 340-52%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M690 67v92m-8-82 8-10 8 10m-8 72-8 10-8-10%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M770 196q-20 25 0 29 20-4 0-29Z%22 fill%3D%22%23a6cce2%22 stroke%3D%22none%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx38"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M680 205q-80-75 35-92-4 77-35 92Z%22 fill%3D%22%23bed6bb%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M665 223l45-100%22 fill%3D%22none%22 stroke%3D%22%239dbd9c%22%2F%3E%3Cpath d%3D%22M690 175V83m-10 12 10-12 10 12M740 160V65m-10 12 10-12 10 12%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M460 233h355%22 fill%3D%22none%22 stroke%3D%22%23a8c5b7%22%2F%3E%3Cpath d%3D%22M592 173q-20 25 0 29 20-4 0-29Z%22 fill%3D%22%23a6cce2%22 stroke%3D%22none%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx39"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M500 223h305m-280 0 5-26m35 26 5-25m35 25 5-26m35 26 5-25m35 25 5-26m35 26 5-25%22 fill%3D%22none%22 stroke%3D%22%23a0c2a0%22%2F%3E%3Cpath d%3D%22M690 175V83m-10 12 10-12 10 12M740 160V65m-10 12 10-12 10 12%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Ccircle cx%3D%22775%22 cy%3D%2280%22 r%3D%2226%22 fill%3D%22%23f2d297%22%2F%3E%3Cpath d%3D%22M775 42v-10m0 86v10m-38-48h-10m86 0h10%22 fill%3D%22none%22 stroke%3D%22%23e3b879%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx40"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22730%22 cy%3D%2281%22 r%3D%2234%22 fill%3D%22%23dceaf2%22%2F%3E%3Cpath d%3D%22M730 61v20l15 9%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M640 140q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M665 157l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M690 157l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M715 157l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx41"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cg transform%3D%22translate(680 78)%22%3E%3Crect x%3D%22-8%22 y%3D%220%22 width%3D%2216%22 height%3D%2270%22 rx%3D%228%22 fill%3D%22%23edf5fb%22%2F%3E%3Cpath d%3D%22M0 40V70%22 stroke%3D%22%2380b5cf%22 stroke-width%3D%227%22%2F%3E%3Ccircle cy%3D%2270%22 r%3D%2213%22 fill%3D%22%2380b5cf%22%2F%3E%3C%2Fg%3E%3Cpath d%3D%22M668 145q12 13 24 0v25h-24Z%22 fill%3D%22%23a9d6e6%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M750 131q-20 25 0 29 20-4 0-29Z%22 fill%3D%22%23a6cce2%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M470 100h140q35 0 35-25t-30-20M450 140h220q34 0 34 22t-32 22%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx42"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cg transform%3D%22translate(680 78)%22%3E%3Crect x%3D%22-8%22 y%3D%220%22 width%3D%2216%22 height%3D%2270%22 rx%3D%228%22 fill%3D%22%23edf5fb%22%2F%3E%3Cpath d%3D%22M0 22V70%22 stroke%3D%22%2380b5cf%22 stroke-width%3D%227%22%2F%3E%3Ccircle cy%3D%2270%22 r%3D%2213%22 fill%3D%22%2380b5cf%22%2F%3E%3C%2Fg%3E%3Cpath d%3D%22M668 145q12 13 24 0v25h-24Z%22 fill%3D%22%23a9d6e6%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M750 131q-20 25 0 29 20-4 0-29Z%22 fill%3D%22%23a6cce2%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M470 100h140q35 0 35-25t-30-20M450 140h220q34 0 34 22t-32 22%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Ccircle cx%3D%22765%22 cy%3D%2260%22 r%3D%2212%22 fill%3D%22%23e3bc8c%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx43"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22745%22 cy%3D%2275%22 r%3D%2234%22 fill%3D%22%23dceaf2%22%2F%3E%3Cpath d%3D%22M745 55v20l15 9%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cg transform%3D%22translate(645 97)%22%3E%3Crect x%3D%22-8%22 y%3D%220%22 width%3D%2216%22 height%3D%2270%22 rx%3D%228%22 fill%3D%22%23edf5fb%22%2F%3E%3Cpath d%3D%22M0 56V70%22 stroke%3D%22%2383afd4%22 stroke-width%3D%227%22%2F%3E%3Ccircle cy%3D%2270%22 r%3D%2213%22 fill%3D%22%2383afd4%22%2F%3E%3C%2Fg%3E%3Cpath d%3D%22M760 145h36m-18-18v36m-13-31 26 26m0-26-26 26%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx44"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M622 148l86-62 86 62v88H622Z%22 fill%3D%22%23dbe5ee%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M605 151l103-75 103 75M704 236v-55h37v55%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M640 199q-10-12 0-24t0-24m18 48q-10-12 0-24t0-24%22 fill%3D%22none%22 stroke%3D%22%23d6a27d%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx45"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M622 148l86-62 86 62v88H622Z%22 fill%3D%22%23dbe5ee%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M605 151l103-75 103 75M704 236v-55h37v55%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M650 179h103m-103 20h103%22 fill%3D%22none%22 stroke%3D%22%2383b5d1%22%2F%3E%3Ccircle cx%3D%22710%22 cy%3D%22144%22 r%3D%2214%22 fill%3D%22%23dceaf2%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx46"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M590 90q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M615 110l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M640 110l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M665 110l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M680 205q-80-75 35-92-4 77-35 92Z%22 fill%3D%22%23bed6bb%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M665 223l45-100%22 fill%3D%22none%22 stroke%3D%22%239dbd9c%22%2F%3E%3Cpath d%3D%22M690 175V83m-10 12 10-12 10 12M740 160V65m-10 12 10-12 10 12%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M630 236h140%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx47"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22720%22 cy%3D%2278%22 r%3D%2234%22 fill%3D%22%23dceaf2%22%2F%3E%3Cpath d%3D%22M720 58v20l15 9%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M655 131q-20 25 0 29 20-4 0-29Z%22 fill%3D%22%23a6cce2%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M710 147q-20 25 0 29 20-4 0-29Z%22 fill%3D%22%23a6cce2%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M765 129q-20 25 0 29 20-4 0-29Z%22 fill%3D%22%23a6cce2%22 stroke%3D%22none%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx48"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M740 81q-20 25 0 29 20-4 0-29Z%22 fill%3D%22%23a6cce2%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M475 84q150 10 318 88M475 212q150-50 318-96%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Ccircle cx%3D%22705%22 cy%3D%22142%22 r%3D%227%22 fill%3D%22%239ebfd5%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx49"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M610 88q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M695 88q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M635 106l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M665 106l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M695 106l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M725 106l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M755 106l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M785 106l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx50"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M690 90q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M713 60q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M710 108l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M735 108l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M760 108l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M785 108l-10 24%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M748 103l-24 46h21l-17 41 47-55h-24l17-32Z%22 fill%3D%22%23e7c683%22 stroke%3D%22none%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx51"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Crect x%3D%22510%22 y%3D%22204%22 width%3D%2225%22 height%3D%2221%22 rx%3D%223%22 fill%3D%22%238eb9d1%22%2F%3E%3Crect x%3D%22554%22 y%3D%22191%22 width%3D%2225%22 height%3D%2234%22 rx%3D%223%22 fill%3D%22%238eb9d1%22%2F%3E%3Crect x%3D%22598%22 y%3D%22156%22 width%3D%2225%22 height%3D%2269%22 rx%3D%223%22 fill%3D%22%238eb9d1%22%2F%3E%3Crect x%3D%22642%22 y%3D%22172%22 width%3D%2225%22 height%3D%2253%22 rx%3D%223%22 fill%3D%22%23d5e5ee%22%2F%3E%3Crect x%3D%22686%22 y%3D%22198%22 width%3D%2225%22 height%3D%2227%22 rx%3D%223%22 fill%3D%22%23d5e5ee%22%2F%3E%3Crect x%3D%22730%22 y%3D%22210%22 width%3D%2225%22 height%3D%2215%22 rx%3D%223%22 fill%3D%22%23d5e5ee%22%2F%3E%3Ccircle cx%3D%22757%22 cy%3D%2278%22 r%3D%2234%22 fill%3D%22%23dceaf2%22%2F%3E%3Cpath d%3D%22M757 58v20l15 9%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M510 238v8h113v-8%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx52"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Crect x%3D%22510%22 y%3D%22204%22 width%3D%2225%22 height%3D%2221%22 rx%3D%223%22 fill%3D%22%238eb9d1%22%2F%3E%3Crect x%3D%22554%22 y%3D%22191%22 width%3D%2225%22 height%3D%2234%22 rx%3D%223%22 fill%3D%22%238eb9d1%22%2F%3E%3Crect x%3D%22598%22 y%3D%22156%22 width%3D%2225%22 height%3D%2269%22 rx%3D%223%22 fill%3D%22%238eb9d1%22%2F%3E%3Crect x%3D%22642%22 y%3D%22172%22 width%3D%2225%22 height%3D%2253%22 rx%3D%223%22 fill%3D%22%238eb9d1%22%2F%3E%3Crect x%3D%22686%22 y%3D%22198%22 width%3D%2225%22 height%3D%2227%22 rx%3D%223%22 fill%3D%22%238eb9d1%22%2F%3E%3Crect x%3D%22730%22 y%3D%22210%22 width%3D%2225%22 height%3D%2215%22 rx%3D%223%22 fill%3D%22%238eb9d1%22%2F%3E%3Ccircle cx%3D%22757%22 cy%3D%2278%22 r%3D%2234%22 fill%3D%22%23dceaf2%22%2F%3E%3Cpath d%3D%22M757 58v20l15 9%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M510 238v8h245v-8%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx53"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22710%22 cy%3D%2267%22 r%3D%2218%22 fill%3D%22%23bdd1e1%22%2F%3E%3Cpath d%3D%22M710 90v62m-40-33 40-20 40 20m-40 33-28 51m28-51 28 51%22 fill%3D%22none%22 stroke%3D%22%239eb7cb%22%2F%3E%3Cpath d%3D%22M470 100h140q35 0 35-25t-30-20M450 140h220q34 0 34 22t-32 22%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cg transform%3D%22translate(780 120)%22%3E%3Crect x%3D%22-8%22 y%3D%220%22 width%3D%2216%22 height%3D%2270%22 rx%3D%228%22 fill%3D%22%23edf5fb%22%2F%3E%3Cpath d%3D%22M0 56V70%22 stroke%3D%22%2383afd4%22 stroke-width%3D%227%22%2F%3E%3Ccircle cy%3D%2270%22 r%3D%2213%22 fill%3D%22%2383afd4%22%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx54"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22710%22 cy%3D%2267%22 r%3D%2218%22 fill%3D%22%23bdd1e1%22%2F%3E%3Cpath d%3D%22M710 90v62m-40-33 40-20 40 20m-40 33-28 51m28-51 28 51%22 fill%3D%22none%22 stroke%3D%22%239eb7cb%22%2F%3E%3Ccircle cx%3D%22780%22 cy%3D%2265%22 r%3D%2226%22 fill%3D%22%23f2d297%22%2F%3E%3Cpath d%3D%22M780 27v-10m0 86v10m-38-48h-10m86 0h10%22 fill%3D%22none%22 stroke%3D%22%23e3b879%22%2F%3E%3Cg transform%3D%22translate(780 120)%22%3E%3Crect x%3D%22-8%22 y%3D%220%22 width%3D%2216%22 height%3D%2270%22 rx%3D%228%22 fill%3D%22%23edf5fb%22%2F%3E%3Cpath d%3D%22M0 18V70%22 stroke%3D%22%23dca883%22 stroke-width%3D%227%22%2F%3E%3Ccircle cy%3D%2270%22 r%3D%2213%22 fill%3D%22%23dca883%22%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx55"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M720 81q-20 25 0 29 20-4 0-29Z%22 fill%3D%22%23a6cce2%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M480 190q100-10 200 30t120-10%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Ccircle cx%3D%22680%22 cy%3D%22220%22 r%3D%226%22 fill%3D%22%238eb4ce%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx56"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M720 81q-20 25 0 29 20-4 0-29Z%22 fill%3D%22%23a6cce2%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M768 103q-20 25 0 29 20-4 0-29Z%22 fill%3D%22%23a6cce2%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M480 195q110 30 190-60t130 10%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Ccircle cx%3D%22670%22 cy%3D%22135%22 r%3D%226%22 fill%3D%22%238eb4ce%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx57"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M485 230l105-100 100 100 65-72 65 72%22 fill%3D%22%23d6e4ec%22 stroke%3D%22none%22%2F%3E%3Cpath d%3D%22M460 100h350M460 130h350M460 160h350M460 190h350%22 fill%3D%22none%22 stroke%3D%22%23c7d9e5%22%2F%3E%3Cpath d%3D%22M520 245h120m-120-7v14m120-14v14%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx58"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22740%22 cy%3D%2298%22 r%3D%2252%22 fill%3D%22%23dceaf2%22%2F%3E%3Cpath d%3D%22M704 83l8 5M740 56v9M776 83l-8 5M740 98l-26 12%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Ccircle cx%3D%22740%22 cy%3D%2298%22 r%3D%225%22 fill%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M455 230q40-12 80 0t80 0t80 0t80 0%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx59"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22740%22 cy%3D%2298%22 r%3D%2252%22 fill%3D%22%23dceaf2%22%2F%3E%3Cpath d%3D%22M704 83l8 5M740 56v9M776 83l-8 5M740 98l26 -28%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Ccircle cx%3D%22740%22 cy%3D%2298%22 r%3D%225%22 fill%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M455 230q40-12 80 0t80 0t80 0t80 0%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx60"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22755%22 cy%3D%2278%22 r%3D%2226%22 fill%3D%22%23f2d297%22%2F%3E%3Cpath d%3D%22M755 40v-10m0 86v10m-38-48h-10m86 0h10%22 fill%3D%22none%22 stroke%3D%22%23e3b879%22%2F%3E%3Cpath d%3D%22M625 100q-25-30 12-39 13-36 45-18 29-12 39 17 28 7 13 40Z%22 fill%3D%22%23d0e0ec%22 stroke%3D%22none%22%2F%3E%3Ccircle cx%3D%22665%22 cy%3D%22170%22 r%3D%2234%22 fill%3D%22%23dceaf2%22%2F%3E%3Cpath d%3D%22M665 150v20l15 9%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx61"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Ccircle cx%3D%22750%22 cy%3D%2282%22 r%3D%2234%22 fill%3D%22%23dceaf2%22%2F%3E%3Cpath d%3D%22M750 62v20l15 9%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M470 145h135q23 0 23-16t-20-16M490 180h100%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="wx62"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 viewBox%3D%220 0 820 360%22%3E%3Cg opacity%3D%22.52%22 stroke-width%3D%223%22 stroke-linecap%3D%22round%22 stroke-linejoin%3D%22round%22%3E%3Cpath d%3D%22M460 190h90l24-16 23 16 35-90 28 60 23-28 37 58h90%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3Cpath d%3D%22M470 100h140q35 0 35-25t-30-20M450 140h220q34 0 34 22t-32 22%22 fill%3D%22none%22 stroke%3D%22%2387aac3%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E")}.official-hero[data-background="soil01"]:before,.official-hero[data-background="soil02"]:before,.official-hero[data-background="soil03"]:before,.official-hero[data-background="soil05"]:before,.official-hero[data-background="soil06"]:before,.official-hero[data-background="soil07"]:before,.official-hero[data-background="soil08"]:before,.official-hero[data-background="soil09"]:before,.official-hero[data-background="soil10"]:before,.official-hero[data-background="soil11"]:before,.official-hero[data-background="soil12"]:before,.official-hero[data-background="soil13"]:before,.official-hero[data-background="soil14"]:before,.official-hero[data-background="soil15"]:before,.official-hero[data-background="soil16"]:before,.official-hero[data-background="soil17"]:before,.official-hero[data-background="soil18"]:before,.official-hero[data-background="wnd01"]:before,.official-hero[data-background="wnd02"]:before,.official-hero[data-background="wnd03"]:before,.official-hero[data-background="wnd04"]:before,.official-hero[data-background="wnd05"]:before,.official-hero[data-background="wnd06"]:before,.official-hero[data-background="wnd07"]:before,.official-hero[data-background="wnd08"]:before,.official-hero[data-background="wnd09"]:before,.official-hero[data-background="air01"]:before,.official-hero[data-background="air02"]:before,.official-hero[data-background="air03"]:before,.official-hero[data-background="air04"]:before,.official-hero[data-background="air05"]:before,.official-hero[data-background="air06"]:before,.official-hero[data-background="air07"]:before,.official-hero[data-background="air08"]:before,.official-hero[data-background="air09"]:before,.official-hero[data-background="air10"]:before,.official-hero[data-background="air11"]:before,.official-hero[data-background="air12"]:before,.official-hero[data-background="air13"]:before,.official-hero[data-background="air14"]:before,.official-hero[data-background="air15"]:before,.official-hero[data-background="air16"]:before,.official-hero[data-background="air17"]:before,.official-hero[data-background="air18"]:before,.official-hero[data-background="air19"]:before,.official-hero[data-background="air20"]:before,.official-hero[data-background="air21"]:before,.official-hero[data-background="air22"]:before,.official-hero[data-background="air23"]:before,.official-hero[data-background="air24"]:before,.official-hero[data-background="air25"]:before,.official-hero[data-background="air26"]:before,.official-hero[data-background="air27"]:before,.official-hero[data-background="air28"]:before,.official-hero[data-background="air29"]:before{background-position:right top;background-repeat:no-repeat;background-size:100% auto}.official-hero[data-background="soil01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 100h18' stroke='%23a98e79' fill='none'/%3E%3Ccircle cx='750' cy='100' r='6' fill='%23b98d6d'/%3E%3Crect x='684' y='70' width='12' height='44' rx='4' fill='%23f7f4ed'/%3E%3Cpath d='M690 91v25' stroke='%23dba282' fill='none'/%3E%3Ccircle cx='690' cy='116' r='9' fill='%23dba282'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soil02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 121h18' stroke='%23a98e79' fill='none'/%3E%3Ccircle cx='750' cy='121' r='6' fill='%23b98d6d'/%3E%3Crect x='684' y='91' width='12' height='44' rx='4' fill='%23f7f4ed'/%3E%3Cpath d='M690 112v25' stroke='%23dba282' fill='none'/%3E%3Ccircle cx='690' cy='137' r='9' fill='%23dba282'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soil03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 158h18' stroke='%23a98e79' fill='none'/%3E%3Ccircle cx='750' cy='158' r='6' fill='%23b98d6d'/%3E%3Crect x='684' y='128' width='12' height='44' rx='4' fill='%23f7f4ed'/%3E%3Cpath d='M690 149v25' stroke='%23dba282' fill='none'/%3E%3Ccircle cx='690' cy='174' r='9' fill='%23dba282'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soil05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 100h18M741 105h18' stroke='%23a98e79' fill='none'/%3E%3Crect x='760' y='100' width='30' height='5' rx='4' fill='%23b6d5e1'/%3E%3Cpath d='M685 98q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3Cpath d='M650 102q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soil06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 105h18M741 113h18' stroke='%23a98e79' fill='none'/%3E%3Crect x='760' y='105' width='30' height='8' rx='4' fill='%23b6d5e1'/%3E%3Cpath d='M685 98q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3Cpath d='M650 106q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soil07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 113h18M741 130h18' stroke='%23a98e79' fill='none'/%3E%3Crect x='760' y='113' width='30' height='17' rx='4' fill='%23b6d5e1'/%3E%3Cpath d='M685 109.5q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3Cpath d='M650 118.5q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soil08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 130h18M741 183h18' stroke='%23a98e79' fill='none'/%3E%3Crect x='760' y='130' width='30' height='53' rx='4' fill='%23b6d5e1'/%3E%3Cpath d='M685 144.5q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3Cpath d='M650 153.5q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soil09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 183h18M741 278h18' stroke='%23a98e79' fill='none'/%3E%3Crect x='760' y='183' width='30' height='95' rx='4' fill='%23b6d5e1'/%3E%3Cpath d='M685 218.5q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3Cpath d='M650 227.5q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soil10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 100h18' stroke='%23a98e79' fill='none'/%3E%3Ccircle cx='750' cy='100' r='6' fill='%23b98d6d'/%3E%3Crect x='684' y='70' width='12' height='44' rx='4' fill='%23f7f4ed'/%3E%3Cpath d='M690 108v8' stroke='%2389b4d1' fill='none'/%3E%3Ccircle cx='690' cy='116' r='9' fill='%2389b4d1'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soil11"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 100h18' stroke='%23a98e79' fill='none'/%3E%3Ccircle cx='750' cy='100' r='6' fill='%23b98d6d'/%3E%3Crect x='684' y='70' width='12' height='44' rx='4' fill='%23f7f4ed'/%3E%3Cpath d='M690 79v37' stroke='%23dba282' fill='none'/%3E%3Ccircle cx='690' cy='116' r='9' fill='%23dba282'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soil12"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 100h18M741 183h18' stroke='%23a98e79' fill='none'/%3E%3Crect x='760' y='100' width='30' height='83' rx='4' fill='%23b6d5e1'/%3E%3Cpath d='M685 129.5q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3Cpath d='M650 138.5q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soil13"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 100h18M741 278h18' stroke='%23a98e79' fill='none'/%3E%3Crect x='760' y='100' width='30' height='178' rx='4' fill='%23b6d5e1'/%3E%3Cpath d='M685 177q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3Cpath d='M650 186q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soil14"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 100h18M741 105h18' stroke='%23a98e79' fill='none'/%3E%3Crect x='760' y='100' width='30' height='5' rx='4' fill='%23b6d5e1'/%3E%3Cpath d='M685 98q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3Cpath d='M650 102q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3Cpath d='M610 107v36m-7-29 7-7 7 7m-7 22-7 7 7-7' stroke='%23a88d7f' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soil15"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 121h18' stroke='%23a98e79' fill='none'/%3E%3Ccircle cx='750' cy='121' r='6' fill='%23b98d6d'/%3E%3Crect x='684' y='91' width='12' height='44' rx='4' fill='%23f7f4ed'/%3E%3Cpath d='M690 112v25' stroke='%23dba282' fill='none'/%3E%3Ccircle cx='690' cy='137' r='9' fill='%23dba282'/%3E%3Cpath d='M610 107v36m-7-29 7-7 7 7m-7 22-7 7 7-7' stroke='%23a88d7f' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soil16"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 158h18' stroke='%23a98e79' fill='none'/%3E%3Ccircle cx='750' cy='158' r='6' fill='%23b98d6d'/%3E%3Crect x='684' y='128' width='12' height='44' rx='4' fill='%23f7f4ed'/%3E%3Cpath d='M690 149v25' stroke='%23dba282' fill='none'/%3E%3Ccircle cx='690' cy='174' r='9' fill='%23dba282'/%3E%3Cpath d='M610 140v36m-7-29 7-7 7 7m-7 22-7 7 7-7' stroke='%23a88d7f' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soil17"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 239h18' stroke='%23a98e79' fill='none'/%3E%3Ccircle cx='750' cy='239' r='6' fill='%23b98d6d'/%3E%3Crect x='684' y='209' width='12' height='44' rx='4' fill='%23f7f4ed'/%3E%3Cpath d='M690 230v25' stroke='%23dba282' fill='none'/%3E%3Ccircle cx='690' cy='255' r='9' fill='%23dba282'/%3E%3Cpath d='M610 221v36m-7-29 7-7 7 7m-7 22-7 7 7-7' stroke='%23a88d7f' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soil18"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 100Q610 90 820 100V280H480Z' stroke='none' fill='%23d9c5b2'/%3E%3Cpath d='M480 100Q610 90 820 100' stroke='%239bb58b' fill='none'/%3E%3Cpath d='M500 133H820M500 174H820M500 225H820' stroke='%23c1a58c' fill='none'/%3E%3Cpath d='M750 100V280M741 183h18M741 278h18' stroke='%23a98e79' fill='none'/%3E%3Crect x='760' y='183' width='30' height='95' rx='4' fill='%23b6d5e1'/%3E%3Cpath d='M685 218.5q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3Cpath d='M650 227.5q-22 30 0 25 22-5 0-25Z' stroke='none' fill='%23a0c9e1'/%3E%3Cpath d='M610 212.5v36m-7-29 7-7 7 7m-7 22-7 7 7-7' stroke='%23a88d7f' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wnd01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M710 245V150m-8 0h16M500 245H820' stroke='%2391adbd' fill='none'/%3E%3Cpath d='M475 150h245q32 0 32-22t-29-22M525 167h260q25 0 25 17t-25 17' stroke='%2387b4ca' fill='none'/%3E%3Cpath d='M685 175h70' stroke='%23a6b9c4' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wnd02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M710 245V115m-8 0h16M500 245H820' stroke='%2391adbd' fill='none'/%3E%3Cpath d='M475 115h245q32 0 32-22t-29-22M525 132h260q25 0 25 17t-25 17' stroke='%2387b4ca' fill='none'/%3E%3Cpath d='M685 140h70' stroke='%23a6b9c4' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wnd03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M710 245V65m-8 0h16M500 245H820' stroke='%2391adbd' fill='none'/%3E%3Cpath d='M475 65h245q32 0 32-22t-29-22M525 82h260q25 0 25 17t-25 17' stroke='%2387b4ca' fill='none'/%3E%3Cpath d='M685 90h70' stroke='%23a6b9c4' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wnd04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M710 245V150m-8 0h16M500 245H820' stroke='%2391adbd' fill='none'/%3E%3Cpath d='M475 150h245q32 0 32-22t-29-22M525 167h260q25 0 25 17t-25 17' stroke='%2387b4ca' fill='none'/%3E%3Ccircle cx='710' cy='150' r='10' fill='%23a9c3d2'/%3E%3Cpath d='M710 150l-36-24m36 24 40-20m-40 20-2 43' stroke='%2382a9be' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wnd05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M710 245V115m-8 0h16M500 245H820' stroke='%2391adbd' fill='none'/%3E%3Cpath d='M475 115h245q32 0 32-22t-29-22M525 132h260q25 0 25 17t-25 17' stroke='%2387b4ca' fill='none'/%3E%3Ccircle cx='710' cy='115' r='10' fill='%23a9c3d2'/%3E%3Cpath d='M710 115l-36-24m36 24 40-20m-40 20-2 43' stroke='%2382a9be' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wnd06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M710 245V65m-8 0h16M500 245H820' stroke='%2391adbd' fill='none'/%3E%3Cpath d='M475 65h245q32 0 32-22t-29-22M525 82h260q25 0 25 17t-25 17' stroke='%2387b4ca' fill='none'/%3E%3Ccircle cx='710' cy='65' r='10' fill='%23a9c3d2'/%3E%3Cpath d='M710 65l-36-24m36 24 40-20m-40 20-2 43' stroke='%2382a9be' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wnd07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M710 245V150m-8 0h16M500 245H820' stroke='%2391adbd' fill='none'/%3E%3Cpath d='M475 150h245q32 0 32-22t-29-22M525 167h260q25 0 25 17t-25 17' stroke='%2387b4ca' fill='none'/%3E%3Cpath d='M650 198h35l18-33 16 33h44' stroke='%2389a6b9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wnd08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M710 245V115m-8 0h16M500 245H820' stroke='%2391adbd' fill='none'/%3E%3Cpath d='M475 115h245q32 0 32-22t-29-22M525 132h260q25 0 25 17t-25 17' stroke='%2387b4ca' fill='none'/%3E%3Cpath d='M650 163h35l18-33 16 33h44' stroke='%2389a6b9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wnd09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M710 245V65m-8 0h16M500 245H820' stroke='%2391adbd' fill='none'/%3E%3Cpath d='M475 65h245q32 0 32-22t-29-22M525 82h260q25 0 25 17t-25 17' stroke='%2387b4ca' fill='none'/%3E%3Cpath d='M650 113h35l18-33 16 33h44' stroke='%2389a6b9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='565' cy='65' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='638' cy='112' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='711' cy='159' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='784' cy='66' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='622' cy='113' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='695' cy='160' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='768' cy='67' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='606' cy='114' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='679' cy='161' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='752' cy='68' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='590' cy='115' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='663' cy='162' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='736' cy='69' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='574' cy='116' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='647' cy='163' r='3' fill='%23a5b5c0'/%3E%3Cpath d='M510 225H810' stroke='%239bb2c3' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='565' cy='65' r='10' fill='%23a5b5c0'/%3E%3Ccircle cx='638' cy='112' r='8' fill='%23a5b5c0'/%3E%3Ccircle cx='711' cy='159' r='8' fill='%23a5b5c0'/%3E%3Ccircle cx='784' cy='66' r='10' fill='%23a5b5c0'/%3E%3Ccircle cx='622' cy='113' r='8' fill='%23a5b5c0'/%3E%3Ccircle cx='695' cy='160' r='8' fill='%23a5b5c0'/%3E%3Ccircle cx='768' cy='67' r='10' fill='%23a5b5c0'/%3E%3Ccircle cx='606' cy='114' r='8' fill='%23a5b5c0'/%3E%3Ccircle cx='679' cy='161' r='8' fill='%23a5b5c0'/%3E%3Ccircle cx='752' cy='68' r='10' fill='%23a5b5c0'/%3E%3Cpath d='M510 225H810' stroke='%239bb2c3' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='565' cy='65' r='8' fill='%23a5b5c0'/%3E%3Ccircle cx='638' cy='112' r='6' fill='%23a5b5c0'/%3E%3Ccircle cx='711' cy='159' r='6' fill='%23a5b5c0'/%3E%3Ccircle cx='784' cy='66' r='8' fill='%23a5b5c0'/%3E%3Ccircle cx='622' cy='113' r='6' fill='%23a5b5c0'/%3E%3Ccircle cx='695' cy='160' r='6' fill='%23a5b5c0'/%3E%3Ccircle cx='768' cy='67' r='8' fill='%23a5b5c0'/%3E%3Ccircle cx='606' cy='114' r='6' fill='%23a5b5c0'/%3E%3Ccircle cx='679' cy='161' r='6' fill='%23a5b5c0'/%3E%3Ccircle cx='752' cy='68' r='8' fill='%23a5b5c0'/%3E%3Ccircle cx='590' cy='115' r='6' fill='%23a5b5c0'/%3E%3Ccircle cx='663' cy='162' r='6' fill='%23a5b5c0'/%3E%3Cpath d='M510 215H805m-295 10h295' stroke='%2391adbd' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M670 94l45 40 49-40' stroke='%2391adbd' fill='none'/%3E%3Ccircle cx='715' cy='134' r='16' fill='%2396b4c9'/%3E%3Ccircle cx='670' cy='94' r='14' fill='%23d2a596'/%3E%3Ccircle cx='764' cy='94' r='14' fill='%23d2a596'/%3E%3Cpath d='M510 225H810' stroke='%239bb2c3' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M675 99L728 139' stroke='%2396b4c9' fill='none'/%3E%3Ccircle cx='675' cy='99' r='13' fill='%2396b4c9'/%3E%3Ccircle cx='728' cy='139' r='11' fill='%23c6dce8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M630 95L668 118' stroke='%2396b4c9' fill='none'/%3E%3Ccircle cx='630' cy='95' r='13' fill='%2396b4c9'/%3E%3Ccircle cx='668' cy='118' r='11' fill='%23c6dce8'/%3E%3Cpath d='M705 164l35-35 35 35' stroke='%2391adbd' fill='none'/%3E%3Ccircle cx='740' cy='129' r='13' fill='%2396b4c9'/%3E%3Ccircle cx='705' cy='164' r='10' fill='%23d2a596'/%3E%3Ccircle cx='775' cy='164' r='10' fill='%23d2a596'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M665 100l50 32 48-32' stroke='%2391adbd' fill='none'/%3E%3Ccircle cx='715' cy='132' r='19' fill='%23d9c68b'/%3E%3Ccircle cx='665' cy='100' r='13' fill='%23d2a596'/%3E%3Ccircle cx='763' cy='100' r='13' fill='%23d2a596'/%3E%3Cpath d='M510 225H810' stroke='%239bb2c3' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M668 118L734 118' stroke='%23a3b0bd' fill='none'/%3E%3Ccircle cx='668' cy='118' r='13' fill='%23a3b0bd'/%3E%3Ccircle cx='734' cy='118' r='11' fill='%23c6dce8'/%3E%3Cpath d='M510 225H810' stroke='%239bb2c3' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M663 127l48-45 48 45' stroke='%2391adbd' fill='none'/%3E%3Ccircle cx='663' cy='127' r='15' fill='%23d2a596'/%3E%3Ccircle cx='711' cy='82' r='15' fill='%23d2a596'/%3E%3Ccircle cx='759' cy='127' r='15' fill='%23d2a596'/%3E%3Cpath d='M685 76l-80 146m115-146-34 146m69-146 20 146' stroke='%23b6a9d4' fill='none'/%3E%3Ccircle cx='728' cy='56' r='24' fill='%23f0d39d'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M663 127l48-45 48 45' stroke='%2391adbd' fill='none'/%3E%3Ccircle cx='663' cy='127' r='15' fill='%23d2a596'/%3E%3Ccircle cx='711' cy='82' r='15' fill='%23d2a596'/%3E%3Ccircle cx='759' cy='127' r='15' fill='%23d2a596'/%3E%3Cpath d='M510 215h295' stroke='%23a5bdce' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air11"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M640 120l45-35 45 35 45-35' stroke='%2391adbd' fill='none'/%3E%3Ccircle cx='640' cy='120' r='13' fill='%2396b4c9'/%3E%3Ccircle cx='685' cy='85' r='13' fill='%2396b4c9'/%3E%3Ccircle cx='730' cy='120' r='13' fill='%2396b4c9'/%3E%3Ccircle cx='775' cy='85' r='13' fill='%2396b4c9'/%3E%3Cpath d='M510 225H810' stroke='%239bb2c3' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air12"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='565' cy='65' r='8' fill='%23ccb69b'/%3E%3Ccircle cx='638' cy='112' r='6' fill='%23ccb69b'/%3E%3Ccircle cx='711' cy='159' r='6' fill='%23ccb69b'/%3E%3Ccircle cx='784' cy='66' r='8' fill='%23ccb69b'/%3E%3Ccircle cx='622' cy='113' r='6' fill='%23ccb69b'/%3E%3Ccircle cx='695' cy='160' r='6' fill='%23ccb69b'/%3E%3Ccircle cx='768' cy='67' r='8' fill='%23ccb69b'/%3E%3Ccircle cx='606' cy='114' r='6' fill='%23ccb69b'/%3E%3Ccircle cx='679' cy='161' r='6' fill='%23ccb69b'/%3E%3Ccircle cx='752' cy='68' r='8' fill='%23ccb69b'/%3E%3Ccircle cx='590' cy='115' r='6' fill='%23ccb69b'/%3E%3Ccircle cx='663' cy='162' r='6' fill='%23ccb69b'/%3E%3Ccircle cx='736' cy='69' r='8' fill='%23ccb69b'/%3E%3Cpath d='M475 170h245q32 0 32-22t-29-22M525 187h260q25 0 25 17t-25 17' stroke='%2387b4ca' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air13"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 210H820M480 100H820' stroke='%23b1c3d0' fill='none'/%3E%3Cpath d='M520 48l245 184M570 48l245 184' stroke='%23c7b98e' fill='none'/%3E%3Ccircle cx='565' cy='65' r='7' fill='%23a5b5c0'/%3E%3Ccircle cx='638' cy='112' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='711' cy='159' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='784' cy='66' r='7' fill='%23a5b5c0'/%3E%3Ccircle cx='622' cy='113' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='695' cy='160' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='768' cy='67' r='7' fill='%23a5b5c0'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air14"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='545' y='130' width='32' height='55' rx='4' fill='%23a6c7ab'/%3E%3Crect x='587' y='130' width='32' height='55' rx='4' fill='%23cfcea0'/%3E%3Crect x='629' y='130' width='32' height='55' rx='4' fill='%23dfbd91'/%3E%3Crect x='671' y='130' width='32' height='55' rx='4' fill='%23d5a3a0'/%3E%3Crect x='713' y='130' width='32' height='55' rx='4' fill='%23b5a5c8'/%3E%3Crect x='755' y='130' width='32' height='55' rx='4' fill='%23b19aa7'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air15"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='720' cy='116' r='48' fill='%23e1e7eb'/%3E%3Ccircle cx='720' cy='116' r='8' fill='%23a0b1bf'/%3E%3Cpath transform='rotate(0 720 116)' d='M710 99l-13-21a44 44 0 0 1 46 0l-13 21Z' fill='%23a0b1bf'/%3E%3Cpath transform='rotate(120 720 116)' d='M710 99l-13-21a44 44 0 0 1 46 0l-13 21Z' fill='%23a0b1bf'/%3E%3Cpath transform='rotate(240 720 116)' d='M710 99l-13-21a44 44 0 0 1 46 0l-13 21Z' fill='%23a0b1bf'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air16"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='565' cy='65' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='638' cy='112' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='711' cy='159' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='784' cy='66' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='622' cy='113' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='695' cy='160' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='768' cy='67' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='606' cy='114' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='679' cy='161' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='752' cy='68' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='590' cy='115' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='663' cy='162' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='736' cy='69' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='574' cy='116' r='3' fill='%23a5b5c0'/%3E%3Ccircle cx='647' cy='163' r='3' fill='%23a5b5c0'/%3E%3Cpath d='M510 226h90l22-18 22 18 28-55 28 55h88' stroke='%2386a8be' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air17"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='565' cy='65' r='10' fill='%23a5b5c0'/%3E%3Ccircle cx='638' cy='112' r='8' fill='%23a5b5c0'/%3E%3Ccircle cx='711' cy='159' r='8' fill='%23a5b5c0'/%3E%3Ccircle cx='784' cy='66' r='10' fill='%23a5b5c0'/%3E%3Ccircle cx='622' cy='113' r='8' fill='%23a5b5c0'/%3E%3Ccircle cx='695' cy='160' r='8' fill='%23a5b5c0'/%3E%3Ccircle cx='768' cy='67' r='10' fill='%23a5b5c0'/%3E%3Ccircle cx='606' cy='114' r='8' fill='%23a5b5c0'/%3E%3Ccircle cx='679' cy='161' r='8' fill='%23a5b5c0'/%3E%3Ccircle cx='752' cy='68' r='10' fill='%23a5b5c0'/%3E%3Cpath d='M510 226h90l22-18 22 18 28-55 28 55h88' stroke='%2386a8be' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air18"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M670 94l45 40 49-40' stroke='%2391adbd' fill='none'/%3E%3Ccircle cx='715' cy='134' r='16' fill='%2396b4c9'/%3E%3Ccircle cx='670' cy='94' r='14' fill='%23d2a596'/%3E%3Ccircle cx='764' cy='94' r='14' fill='%23d2a596'/%3E%3Cpath d='M510 226h90l22-18 22 18 28-55 28 55h88' stroke='%2386a8be' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air19"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M665 100l50 32 48-32' stroke='%2391adbd' fill='none'/%3E%3Ccircle cx='715' cy='132' r='19' fill='%23d9c68b'/%3E%3Ccircle cx='665' cy='100' r='13' fill='%23d2a596'/%3E%3Ccircle cx='763' cy='100' r='13' fill='%23d2a596'/%3E%3Cpath d='M510 226h90l22-18 22 18 28-55 28 55h88' stroke='%2386a8be' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air20"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M668 118L734 118' stroke='%23a3b0bd' fill='none'/%3E%3Ccircle cx='668' cy='118' r='13' fill='%23a3b0bd'/%3E%3Ccircle cx='734' cy='118' r='11' fill='%23c6dce8'/%3E%3Cpath d='M510 226h90l22-18 22 18 28-55 28 55h88' stroke='%2386a8be' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air21"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M663 127l48-45 48 45' stroke='%2391adbd' fill='none'/%3E%3Ccircle cx='663' cy='127' r='15' fill='%23d2a596'/%3E%3Ccircle cx='711' cy='82' r='15' fill='%23d2a596'/%3E%3Ccircle cx='759' cy='127' r='15' fill='%23d2a596'/%3E%3Cpath d='M510 226h90l22-18 22 18 28-55 28 55h88' stroke='%2386a8be' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air22"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 210H820M480 100H820' stroke='%23b1c3d0' fill='none'/%3E%3Cpath d='M520 48l245 184M570 48l245 184' stroke='%23c7b98e' fill='none'/%3E%3Ccircle cx='565' cy='65' r='7' fill='%23a5b5c0'/%3E%3Ccircle cx='638' cy='112' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='711' cy='159' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='784' cy='66' r='7' fill='%23a5b5c0'/%3E%3Ccircle cx='622' cy='113' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='695' cy='160' r='5' fill='%23a5b5c0'/%3E%3Ccircle cx='768' cy='67' r='7' fill='%23a5b5c0'/%3E%3Cpath d='M510 226h90l22-18 22 18 28-55 28 55h88' stroke='%2386a8be' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air23"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='670' cy='110' r='42' fill='%23dce6ec'/%3E%3Ccircle cx='670' cy='110' r='17' fill='%239cbdd2'/%3E%3Ccircle cx='765' cy='110' r='42' fill='%23b7c9d3'/%3E%3Cpath d='M650 180h140m-140 10h80' stroke='%2391adbd' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air24"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M650 120h132' stroke='%2391adbd' fill='none'/%3E%3Ccircle cx='650' cy='120' r='15' fill='%23d2a596'/%3E%3Ccircle cx='716' cy='120' r='17' fill='%2396b4c9'/%3E%3Ccircle cx='782' cy='120' r='15' fill='%23d2a596'/%3E%3Cpath d='M510 225H810' stroke='%239bb2c3' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air25"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M715 125l-48-42m48 42 48-42m-48 42-48 42m48-42 48 42' stroke='%2391adbd' fill='none'/%3E%3Ccircle cx='715' cy='125' r='19' fill='%2396b4c9'/%3E%3Ccircle cx='667' cy='83' r='10' fill='%23dbe6eb'/%3E%3Ccircle cx='763' cy='83' r='10' fill='%23dbe6eb'/%3E%3Ccircle cx='667' cy='167' r='10' fill='%23dbe6eb'/%3E%3Ccircle cx='763' cy='167' r='10' fill='%23dbe6eb'/%3E%3Cpath d='M510 225H810' stroke='%239bb2c3' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air26"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M685 76l-80 146m115-146-34 146m69-146 20 146' stroke='%23b6a9d4' fill='none'/%3E%3Ccircle cx='728' cy='56' r='24' fill='%23f0d39d'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air27"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='565' cy='65' r='9' fill='%23c9b598'/%3E%3Ccircle cx='638' cy='112' r='7' fill='%23c9b598'/%3E%3Ccircle cx='711' cy='159' r='7' fill='%23c9b598'/%3E%3Ccircle cx='784' cy='66' r='9' fill='%23c9b598'/%3E%3Ccircle cx='622' cy='113' r='7' fill='%23c9b598'/%3E%3Ccircle cx='695' cy='160' r='7' fill='%23c9b598'/%3E%3Ccircle cx='768' cy='67' r='9' fill='%23c9b598'/%3E%3Ccircle cx='606' cy='114' r='7' fill='%23c9b598'/%3E%3Ccircle cx='679' cy='161' r='7' fill='%23c9b598'/%3E%3Ccircle cx='752' cy='68' r='9' fill='%23c9b598'/%3E%3Ccircle cx='590' cy='115' r='7' fill='%23c9b598'/%3E%3Ccircle cx='663' cy='162' r='7' fill='%23c9b598'/%3E%3Cpath d='M510 226h90l22-18 22 18 28-55 28 55h88' stroke='%2386a8be' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air28"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M685 76l-80 146m115-146-34 146m69-146 20 146' stroke='%23b6a9d4' fill='none'/%3E%3Ccircle cx='728' cy='56' r='24' fill='%23f0d39d'/%3E%3Ccircle cx='635' cy='175' r='27' fill='%23dce7f1'/%3E%3Cpath d='M635 157v18l13 7' stroke='%2391adbd' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="air29"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M663 127l48-45 48 45' stroke='%2391adbd' fill='none'/%3E%3Ccircle cx='663' cy='127' r='15' fill='%23d2a596'/%3E%3Ccircle cx='711' cy='82' r='15' fill='%23d2a596'/%3E%3Ccircle cx='759' cy='127' r='15' fill='%23d2a596'/%3E%3Cpath d='M510 225h295m-240-12h50m10-15h50m10-15h50' stroke='%2399b1c5' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up01"]:before,.official-hero[data-background="up02"]:before,.official-hero[data-background="up03"]:before,.official-hero[data-background="up04"]:before,.official-hero[data-background="up05"]:before,.official-hero[data-background="up06"]:before,.official-hero[data-background="up07"]:before,.official-hero[data-background="up08"]:before,.official-hero[data-background="up09"]:before,.official-hero[data-background="up10"]:before,.official-hero[data-background="up11"]:before,.official-hero[data-background="up12"]:before,.official-hero[data-background="up13"]:before,.official-hero[data-background="up14"]:before,.official-hero[data-background="up15"]:before,.official-hero[data-background="up16"]:before,.official-hero[data-background="up17"]:before,.official-hero[data-background="up18"]:before,.official-hero[data-background="up19"]:before,.official-hero[data-background="up20"]:before,.official-hero[data-background="up21"]:before,.official-hero[data-background="up22"]:before,.official-hero[data-background="up23"]:before,.official-hero[data-background="up24"]:before,.official-hero[data-background="up25"]:before,.official-hero[data-background="up26"]:before,.official-hero[data-background="up27"]:before,.official-hero[data-background="up28"]:before,.official-hero[data-background="up29"]:before,.official-hero[data-background="up30"]:before,.official-hero[data-background="up31"]:before,.official-hero[data-background="up32"]:before,.official-hero[data-background="up33"]:before,.official-hero[data-background="up34"]:before,.official-hero[data-background="up35"]:before,.official-hero[data-background="up36"]:before,.official-hero[data-background="up37"]:before,.official-hero[data-background="up38"]:before,.official-hero[data-background="up39"]:before,.official-hero[data-background="up40"]:before,.official-hero[data-background="up41"]:before,.official-hero[data-background="up42"]:before,.official-hero[data-background="up43"]:before,.official-hero[data-background="up44"]:before,.official-hero[data-background="up45"]:before,.official-hero[data-background="up46"]:before,.official-hero[data-background="up47"]:before,.official-hero[data-background="up48"]:before,.official-hero[data-background="up49"]:before,.official-hero[data-background="up50"]:before,.official-hero[data-background="up51"]:before,.official-hero[data-background="up52"]:before,.official-hero[data-background="up53"]:before,.official-hero[data-background="up54"]:before,.official-hero[data-background="up55"]:before,.official-hero[data-background="up56"]:before,.official-hero[data-background="up57"]:before,.official-hero[data-background="up58"]:before,.official-hero[data-background="up59"]:before,.official-hero[data-background="ast01"]:before,.official-hero[data-background="ast02"]:before,.official-hero[data-background="ast03"]:before,.official-hero[data-background="ast04"]:before,.official-hero[data-background="ast05"]:before,.official-hero[data-background="ast06"]:before,.official-hero[data-background="ast07"]:before,.official-hero[data-background="ast08"]:before,.official-hero[data-background="ast09"]:before,.official-hero[data-background="ast10"]:before,.official-hero[data-background="ast11"]:before,.official-hero[data-background="ast12"]:before,.official-hero[data-background="ast13"]:before,.official-hero[data-background="ast14"]:before,.official-hero[data-background="ast15"]:before,.official-hero[data-background="ast16"]:before,.official-hero[data-background="ast17"]:before,.official-hero[data-background="ast18"]:before,.official-hero[data-background="ast19"]:before,.official-hero[data-background="ast20"]:before,.official-hero[data-background="ast21"]:before,.official-hero[data-background="ast22"]:before,.official-hero[data-background="ast23"]:before,.official-hero[data-background="ast24"]:before,.official-hero[data-background="ast25"]:before,.official-hero[data-background="ast26"]:before,.official-hero[data-background="ast27"]:before,.official-hero[data-background="ast28"]:before,.official-hero[data-background="ast29"]:before,.official-hero[data-background="ast30"]:before,.official-hero[data-background="sol01"]:before,.official-hero[data-background="sol02"]:before,.official-hero[data-background="sol03"]:before,.official-hero[data-background="sol04"]:before,.official-hero[data-background="sol05"]:before,.official-hero[data-background="sol06"]:before{background-position:right top;background-repeat:no-repeat;background-size:100% auto}.official-hero[data-background="up01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 224H805' stroke='%238eafc8' fill='none'/%3E%3Crect x='729' y='188' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M735 205v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='735' cy='232' r='9' fill='%23d6a182'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 202H805' stroke='%238eafc8' fill='none'/%3E%3Crect x='729' y='166' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M735 183v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='735' cy='210' r='9' fill='%23d6a182'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 168H805' stroke='%238eafc8' fill='none'/%3E%3Crect x='729' y='132' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M735 149v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='735' cy='176' r='9' fill='%23d6a182'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 115H805' stroke='%238eafc8' fill='none'/%3E%3Crect x='729' y='79' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M735 96v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='735' cy='123' r='9' fill='%23d6a182'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 54H805' stroke='%238eafc8' fill='none'/%3E%3Crect x='729' y='18' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M735 35v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='735' cy='62' r='9' fill='%23d6a182'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 202H805' stroke='%238eafc8' fill='none'/%3E%3Crect x='729' y='166' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M735 183v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='735' cy='210' r='9' fill='%23d6a182'/%3E%3Cpath d='M680 161q-22 30 0 29 22-1 0-29Z' stroke='none' fill='%23a6cde2'/%3E%3Cpath d='M630 220V145m-8 10 8 -10 8 10' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 202H805' stroke='%238eafc8' fill='none'/%3E%3Crect x='729' y='166' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M735 183v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='735' cy='210' r='9' fill='%23d6a182'/%3E%3Cpath d='M630 220V145m-8 10 8 -10 8 10' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 202H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M735 168q-22 30 0 29 22-1 0-29Z' stroke='none' fill='%23a6cde2'/%3E%3Cpath d='M680 176q-22 30 0 29 22-1 0-29Z' stroke='none' fill='%23a6cde2'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 168H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M735 134q-22 30 0 29 22-1 0-29Z' stroke='none' fill='%23a6cde2'/%3E%3Cpath d='M680 142q-22 30 0 29 22-1 0-29Z' stroke='none' fill='%23a6cde2'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 115H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M735 81q-22 30 0 29 22-1 0-29Z' stroke='none' fill='%23a6cde2'/%3E%3Cpath d='M680 89q-22 30 0 29 22-1 0-29Z' stroke='none' fill='%23a6cde2'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up11"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 202H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M755 246V202m-9 0h18' stroke='%2392b3c9' fill='none'/%3E%3Ccircle cx='755' cy='202' r='5' fill='%23d4e3ed'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up12"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 168H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M755 246V168m-9 0h18' stroke='%2392b3c9' fill='none'/%3E%3Ccircle cx='755' cy='168' r='5' fill='%23d4e3ed'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up13"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 115H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M755 246V115m-9 0h18' stroke='%2392b3c9' fill='none'/%3E%3Ccircle cx='755' cy='115' r='5' fill='%23d4e3ed'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up14"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 54H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M755 246V54m-9 0h18' stroke='%2392b3c9' fill='none'/%3E%3Ccircle cx='755' cy='54' r='5' fill='%23d4e3ed'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up15"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 202H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M565 194h150q29 0 29-18t-22-18M610 210h169' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up16"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 202H805' stroke='%238eafc8' fill='none'/%3E%3Ccircle cx='737' cy='202' r='27' fill='%23d4e3ed'/%3E%3Cpath d='M737 179v46M714 202h46M737 202l17-15' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up17"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 168H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M565 160h150q29 0 29-18t-22-18M610 176h169' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up18"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 115H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M565 107h150q29 0 29-18t-22-18M610 123h169' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up19"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 54H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M565 46h150q29 0 29-18t-22-18M610 62h169' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up20"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 54H805' stroke='%238eafc8' fill='none'/%3E%3Ccircle cx='737' cy='54' r='27' fill='%23d4e3ed'/%3E%3Cpath d='M737 31v46M714 54h46M737 54l17-15' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up21"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 168H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M710 230V100m-8 10 8 -10 8 10' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M765 100V220m-8 -10 8 10 8 -10' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up22"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 115H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M745 78a40 40 0 1 0 20 55l-14-2 14 2 2-14' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up23"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Crect x='530' y='115' width='275' height='131' rx='3' fill='%23c2d9e6'/%3E%3Cpath d='M775 115v131m-10-131h20m-20 131h20' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up24"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M720 246l-30-44 20-34-55-53 25-61' stroke='%23d5a48d' fill='none'/%3E%3Cpath d='M620 153h170' stroke='%23a7bbc9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up25"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M660 165Q700 140 680 95L655 118Z' stroke='none' fill='%23d6bda0'/%3E%3Cpath d='M620 246Q700 180 655 118T700 54' stroke='%238eabc3' fill='none'/%3E%3Cpath d='M650 246Q655 180 710 118T680 54' stroke='%23d3a88e' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up26"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M620 246Q655 212 665 190L650 246Z' stroke='none' fill='%23a7c8de'/%3E%3Cpath d='M620 246Q700 180 655 118T700 54' stroke='%238eabc3' fill='none'/%3E%3Cpath d='M650 246Q655 180 710 118T680 54' stroke='%23d3a88e' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up27"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M620 246Q700 180 655 118T700 54' stroke='%238eabc3' fill='none'/%3E%3Cpath d='M650 246Q655 180 710 118T680 54' stroke='%23d3a88e' fill='none'/%3E%3Ccircle cx='660' cy='198' r='7' fill='%238eafc8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up28"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M620 246Q700 180 655 118T700 54' stroke='%238eabc3' fill='none'/%3E%3Cpath d='M650 246Q655 180 710 118T680 54' stroke='%23d3a88e' fill='none'/%3E%3Ccircle cx='681' cy='160' r='7' fill='%238eafc8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up29"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M620 246Q700 180 655 118T700 54' stroke='%238eabc3' fill='none'/%3E%3Cpath d='M650 246Q655 180 710 118T680 54' stroke='%23d3a88e' fill='none'/%3E%3Ccircle cx='687' cy='91' r='7' fill='%238eafc8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up30"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Crect x='677' y='54' width='85' height='192' rx='3' fill='%23c8e0ed'/%3E%3Cpath d='M719 61q-22 30 0 29 22-1 0-29Z' stroke='none' fill='%23a6cde2'/%3E%3Cpath d='M719 111q-22 30 0 29 22-1 0-29Z' stroke='none' fill='%23a6cde2'/%3E%3Cpath d='M719 161q-22 30 0 29 22-1 0-29Z' stroke='none' fill='%23a6cde2'/%3E%3Cpath d='M719 211q-22 30 0 29 22-1 0-29Z' stroke='none' fill='%23a6cde2'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up31"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Crect x='530' y='115' width='275' height='87' rx='3' fill='%23c2d9e6'/%3E%3Cpath d='M565 194h150q29 0 29-18t-22-18M610 210h169' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M565 107h150q29 0 29-18t-22-18M610 123h169' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M790 202l-24 -87' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up32"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Crect x='530' y='115' width='275' height='87' rx='3' fill='%23c2d9e6'/%3E%3Crect x='674' y='166' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M680 183v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='680' cy='210' r='9' fill='%23d6a182'/%3E%3Crect x='749' y='79' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M755 96v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='755' cy='123' r='9' fill='%23d6a182'/%3E%3Cpath d='M680 202L755 115' stroke='%23c9a990' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up33"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Crect x='530' y='202' width='275' height='22' rx='3' fill='%23c2d9e6'/%3E%3Cpath d='M565 216h150q29 0 29-18t-22-18M610 232h169' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M565 194h150q29 0 29-18t-22-18M610 210h169' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M790 224l-24 -22' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up34"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 168H805' stroke='%238eafc8' fill='none'/%3E%3Crect x='729' y='132' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M735 149v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='735' cy='176' r='9' fill='%23d6a182'/%3E%3Cpath d='M635 240V100m-8 10 8 -10 8 10' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up35"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 115H805' stroke='%238eafc8' fill='none'/%3E%3Crect x='729' y='79' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M735 96v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='735' cy='123' r='9' fill='%23d6a182'/%3E%3Cpath d='M635 240V100m-8 10 8 -10 8 10' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up36"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 202H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M710 173q-22 30 0 29 22-1 0-29Z' stroke='none' fill='%23a6cde2'/%3E%3Ccircle cx='758' cy='182' r='8' fill='%23d4e3ed'/%3E%3Ccircle cx='780' cy='197' r='6' fill='%23d4e3ed'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up37"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 168H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M710 139q-22 30 0 29 22-1 0-29Z' stroke='none' fill='%23a6cde2'/%3E%3Ccircle cx='758' cy='148' r='8' fill='%23d4e3ed'/%3E%3Ccircle cx='780' cy='163' r='6' fill='%23d4e3ed'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up38"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 224H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M735 200q-22 30 0 29 22-1 0-29Z' stroke='none' fill='%23a6cde2'/%3E%3Cpath d='M620 242h70' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up39"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 54H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M735 30q-22 30 0 29 22-1 0-29Z' stroke='none' fill='%23a6cde2'/%3E%3Cpath d='M620 72h70' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up40"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 224H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M755 246V224m-9 0h18' stroke='%2392b3c9' fill='none'/%3E%3Ccircle cx='755' cy='224' r='5' fill='%23d4e3ed'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up41"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 168H805' stroke='%238eafc8' fill='none'/%3E%3Ccircle cx='737' cy='168' r='27' fill='%23d4e3ed'/%3E%3Cpath d='M737 145v46M714 168h46M737 168l17-15' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up42"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 115H805' stroke='%238eafc8' fill='none'/%3E%3Ccircle cx='737' cy='115' r='27' fill='%23d4e3ed'/%3E%3Cpath d='M737 92v46M714 115h46M737 115l17-15' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up43"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 224H805' stroke='%238eafc8' fill='none'/%3E%3Crect x='729' y='188' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M735 205v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='735' cy='232' r='9' fill='%23d6a182'/%3E%3Cpath d='M630 240V150m-8 10 8 -10 8 10' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up44"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Crect x='530' y='115' width='275' height='53' rx='3' fill='%23c2d9e6'/%3E%3Crect x='674' y='132' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M680 149v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='680' cy='176' r='9' fill='%23d6a182'/%3E%3Crect x='749' y='79' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M755 96v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='755' cy='123' r='9' fill='%23d6a182'/%3E%3Cpath d='M680 168L755 115' stroke='%23c9a990' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up45"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Crect x='530' y='168' width='275' height='34' rx='3' fill='%23c2d9e6'/%3E%3Crect x='674' y='166' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M680 183v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='680' cy='210' r='9' fill='%23d6a182'/%3E%3Crect x='749' y='132' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M755 149v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='755' cy='176' r='9' fill='%23d6a182'/%3E%3Cpath d='M680 202L755 168' stroke='%23c9a990' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up46"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 224H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M565 216h150q29 0 29-18t-22-18M610 232h169' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M590 247h45l22-33 23 33h50' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up47"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 202H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M565 194h150q29 0 29-18t-22-18M610 210h169' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M590 225h45l22-33 23 33h50' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up48"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 168H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M565 160h150q29 0 29-18t-22-18M610 176h169' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M590 191h45l22-33 23 33h50' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up49"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 115H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M565 107h150q29 0 29-18t-22-18M610 123h169' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M590 138h45l22-33 23 33h50' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up50"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 54H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M565 46h150q29 0 29-18t-22-18M610 62h169' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M590 77h45l22-33 23 33h50' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up51"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 224H805' stroke='%238eafc8' fill='none'/%3E%3Crect x='729' y='188' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M735 205v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='735' cy='232' r='9' fill='%23d6a182'/%3E%3Cpath d='M770 209v30m-10-30h20m-20 30h20' stroke='%23a8b2c4' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up52"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 202H805' stroke='%238eafc8' fill='none'/%3E%3Crect x='729' y='166' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M735 183v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='735' cy='210' r='9' fill='%23d6a182'/%3E%3Cpath d='M770 187v30m-10-30h20m-20 30h20' stroke='%23a8b2c4' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up53"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 168H805' stroke='%238eafc8' fill='none'/%3E%3Crect x='729' y='132' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M735 149v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='735' cy='176' r='9' fill='%23d6a182'/%3E%3Cpath d='M770 153v30m-10-30h20m-20 30h20' stroke='%23a8b2c4' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up54"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 115H805' stroke='%238eafc8' fill='none'/%3E%3Crect x='729' y='79' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M735 96v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='735' cy='123' r='9' fill='%23d6a182'/%3E%3Cpath d='M770 100v30m-10-30h20m-20 30h20' stroke='%23a8b2c4' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up55"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 54H805' stroke='%238eafc8' fill='none'/%3E%3Crect x='729' y='18' width='12' height='42' rx='3' fill='%23f6f4ed'/%3E%3Cpath d='M735 35v27' stroke='%23d6a182' fill='none'/%3E%3Ccircle cx='735' cy='62' r='9' fill='%23d6a182'/%3E%3Cpath d='M770 39v30m-10-30h20m-20 30h20' stroke='%23a8b2c4' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up56"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 202H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M720 246V202' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M770 187v30m-10-30h20m-20 30h20' stroke='%23a8b2c4' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up57"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 168H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M720 246V168' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M770 153v30m-10-30h20m-20 30h20' stroke='%23a8b2c4' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up58"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 115H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M720 246V115' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M770 100v30m-10-30h20m-20 30h20' stroke='%23a8b2c4' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="up59"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M470 246H820M490 224H820M490 202H820M490 168H820M490 115H820M490 54H820' stroke='%23c3d6e3' fill='none'/%3E%3Cpath d='M530 54H805' stroke='%238eafc8' fill='none'/%3E%3Cpath d='M720 246V54' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M770 39v30m-10-30h20m-20 30h20' stroke='%23a8b2c4' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M510 200Q665 20 820 200' stroke='%23a5bbd0' fill='none'/%3E%3Ccircle cx='560' cy='191' r='26' fill='%23efd09a'/%3E%3Cpath d='M560 155v-10m0 82v10m-36-46h-10m82 0h10' stroke='%23e3bd86' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M510 200Q665 20 820 200' stroke='%23a5bbd0' fill='none'/%3E%3Ccircle cx='780' cy='191' r='26' fill='%23efd09a'/%3E%3Cpath d='M780 155v-10m0 82v10m-36-46h-10m82 0h10' stroke='%23e3bd86' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M510 200Q665 20 820 200' stroke='%23a5bbd0' fill='none'/%3E%3Ccircle cx='665' cy='110' r='26' fill='%23efd09a'/%3E%3Cpath d='M665 74v-10m0 82v10m-36-46h-10m82 0h10' stroke='%23e3bd86' fill='none'/%3E%3Ccircle cx='765' cy='70' r='23' fill='%23d4e3ed'/%3E%3Cpath d='M765 55v15l10 6' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M510 200Q665 20 820 200' stroke='%23a5bbd0' fill='none'/%3E%3Ccircle cx='665' cy='110' r='26' fill='%23efd09a'/%3E%3Cpath d='M665 74v-10m0 82v10m-36-46h-10m82 0h10' stroke='%23e3bd86' fill='none'/%3E%3Cpath d='M665 200V110m0 90h110' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='120' r='58' fill='%23d4e3ed'/%3E%3Cpath d='M730 62v116M672 120h116M690 80l80 80m-80 0 80-80' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M730 120l48-26' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='120' r='58' fill='%23d4e3ed'/%3E%3Cpath d='M730 62v116M672 120h116M690 80l80 80m-80 0 80-80' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M730 120l-48-26' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M510 200Q665 20 820 200' stroke='%23a5bbd0' fill='none'/%3E%3Ccircle cx='665' cy='110' r='26' fill='%23efd09a'/%3E%3Cpath d='M665 74v-10m0 82v10m-36-46h-10m82 0h10' stroke='%23e3bd86' fill='none'/%3E%3Cpath d='M510 220h310m-310-8v16m310-16v16' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M510 200Q665 20 820 200' stroke='%23a5bbd0' fill='none'/%3E%3Cpath d='M510 222h310M550 240h230m-270-25v14m310-14v14' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M510 210H810' stroke='%23a4b3cf' fill='none'/%3E%3Ccircle cx='560' cy='210' r='18' fill='%23eacda6'/%3E%3Cpath d='M760 200v10' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M510 210H810' stroke='%23a4b3cf' fill='none'/%3E%3Ccircle cx='780' cy='210' r='18' fill='%23eacda6'/%3E%3Cpath d='M760 200v10' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast11"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M510 221H810' stroke='%23a4b3cf' fill='none'/%3E%3Ccircle cx='560' cy='221' r='18' fill='%23b9c9e1'/%3E%3Cpath d='M760 200v21' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast12"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M510 221H810' stroke='%23a4b3cf' fill='none'/%3E%3Ccircle cx='780' cy='221' r='18' fill='%23b9c9e1'/%3E%3Cpath d='M760 200v21' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast13"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M510 232H810' stroke='%23a4b3cf' fill='none'/%3E%3Ccircle cx='560' cy='232' r='18' fill='%239daed0'/%3E%3Cpath d='M760 200v32' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast14"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M510 232H810' stroke='%23a4b3cf' fill='none'/%3E%3Ccircle cx='780' cy='232' r='18' fill='%239daed0'/%3E%3Cpath d='M760 200v32' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast15"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M560 125a115 65 0 1 0 230 0 115 65 0 1 0-230 0' stroke='%23b5c9dc' fill='none'/%3E%3Ccircle cx='665' cy='125' r='30' fill='%23d1e0ec'/%3E%3Ccircle cx='760' cy='90' r='27' fill='%23d8e3f0'/%3E%3Cpath d='M768 65a25 25 0 1 0 13 44 30 30 0 0 1-13-44Z' stroke='none' fill='%23a4bad2'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast16"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='720' cy='120' r='55' fill='%23b1c3da'/%3E%3Cpath d='M720 65a55 55 0 0 1 0 110Z' stroke='none' fill='%23f2f3e8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast17"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M510 200Q665 20 820 200' stroke='%23a5bbd0' fill='none'/%3E%3Ccircle cx='560' cy='191' r='27' fill='%23d8e3f0'/%3E%3Cpath d='M568 166a25 25 0 1 0 13 44 30 30 0 0 1-13-44Z' stroke='none' fill='%23a4bad2'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast18"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M510 200Q665 20 820 200' stroke='%23a5bbd0' fill='none'/%3E%3Ccircle cx='780' cy='191' r='27' fill='%23d8e3f0'/%3E%3Cpath d='M788 166a25 25 0 1 0 13 44 30 30 0 0 1-13-44Z' stroke='none' fill='%23a4bad2'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast19"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M510 200Q665 20 820 200' stroke='%23a5bbd0' fill='none'/%3E%3Ccircle cx='665' cy='110' r='27' fill='%23d8e3f0'/%3E%3Cpath d='M673 85a25 25 0 1 0 13 44 30 30 0 0 1-13-44Z' stroke='none' fill='%23a4bad2'/%3E%3Ccircle cx='765' cy='70' r='23' fill='%23d4e3ed'/%3E%3Cpath d='M765 55v15l10 6' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast20"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M510 200Q665 20 820 200' stroke='%23a5bbd0' fill='none'/%3E%3Ccircle cx='665' cy='110' r='27' fill='%23d8e3f0'/%3E%3Cpath d='M673 85a25 25 0 1 0 13 44 30 30 0 0 1-13-44Z' stroke='none' fill='%23a4bad2'/%3E%3Cpath d='M665 200V110m0 90h110' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast21"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='120' r='58' fill='%23d4e3ed'/%3E%3Cpath d='M730 62v116M672 120h116M690 80l80 80m-80 0 80-80' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M730 120l43 32' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast22"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='120' r='58' fill='%23d4e3ed'/%3E%3Cpath d='M730 62v116M672 120h116M690 80l80 80m-80 0 80-80' stroke='%2392b3c9' fill='none'/%3E%3Cpath d='M730 120l-43 32' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast23"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='575' cy='120' r='40' fill='%23a7c9d7'/%3E%3Ccircle cx='785' cy='120' r='27' fill='%23d8e3f0'/%3E%3Cpath d='M793 95a25 25 0 1 0 13 44 30 30 0 0 1-13-44Z' stroke='none' fill='%23a4bad2'/%3E%3Cpath d='M620 120h133' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast24"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='565' cy='120' r='26' fill='%23efd09a'/%3E%3Cpath d='M565 84v-10m0 82v10m-36-46h-10m82 0h10' stroke='%23e3bd86' fill='none'/%3E%3Ccircle cx='785' cy='120' r='21' fill='%23a7c9d7'/%3E%3Cpath d='M600 120h155' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast25"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='720' cy='110' r='48' fill='%23a4b6cd'/%3E%3Ccircle cx='620' cy='182' r='23' fill='%23d4e3ed'/%3E%3Cpath d='M620 167v15l10 6' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast26"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='720' cy='110' r='48' fill='%23f0efdf'/%3E%3Ccircle cx='620' cy='182' r='23' fill='%23d4e3ed'/%3E%3Cpath d='M620 167v15l10 6' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast27"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M560 125a115 65 0 1 0 230 0 115 65 0 1 0-230 0' stroke='%23b5c9dc' fill='none'/%3E%3Ccircle cx='675' cy='125' r='26' fill='%23efd09a'/%3E%3Cpath d='M675 89v-10m0 82v10m-36-46h-10m82 0h10' stroke='%23e3bd86' fill='none'/%3E%3Ccircle cx='785' cy='125' r='8' fill='%23b1c9ad'/%3E%3Ccircle cx='675' cy='190' r='8' fill='%23e7cd9e'/%3E%3Ccircle cx='565' cy='125.00000000000001' r='8' fill='%23d4b0a2'/%3E%3Ccircle cx='675' cy='60' r='8' fill='%23b4c9e0'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast28"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M560 125a115 65 0 1 0 230 0 115 65 0 1 0-230 0' stroke='%23b5c9dc' fill='none'/%3E%3Ccircle cx='785' cy='125' r='7' fill='%23b0c9ad'/%3E%3Ccircle cx='730' cy='181.2916512459885' r='7' fill='%23c4d5b5'/%3E%3Ccircle cx='620' cy='181.29165124598853' r='7' fill='%23e5ce9d'/%3E%3Ccircle cx='565' cy='125.00000000000001' r='7' fill='%23e0b69e'/%3E%3Ccircle cx='620' cy='68.7083487540115' r='7' fill='%23b9c6dc'/%3E%3Ccircle cx='730' cy='68.7083487540115' r='7' fill='%23a8bdd9'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast29"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M560 125a115 65 0 1 0 230 0 115 65 0 1 0-230 0' stroke='%23b5c9dc' fill='none'/%3E%3Ccircle cx='620' cy='100' r='21' fill='%23e3c19b'/%3E%3Ccircle cx='765' cy='155' r='15' fill='%23a6bfd8'/%3E%3Ccircle cx='710' cy='70' r='6' fill='%23d4e3ed'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ast30"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M550 76l100 70m-20-102 100 70m-15-80 90 60' stroke='%239db6d2' fill='none'/%3E%3Ccircle cx='590' cy='190' r='4' fill='%23d4e3ed'/%3E%3Ccircle cx='770' cy='200' r='4' fill='%23d4e3ed'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sol01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='750' cy='60' r='26' fill='%23efd09a'/%3E%3Cpath d='M750 24v-10m0 82v10m-36-46h-10m82 0h10' stroke='%23e3bd86' fill='none'/%3E%3Cpath d='M705 95l-90 100m115-100-90 100m115-100-90 100' stroke='%23e0c092' fill='none'/%3E%3Cpath d='M580 165l120 108' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sol02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='750' cy='60' r='26' fill='%23efd09a'/%3E%3Cpath d='M750 24v-10m0 82v10m-36-46h-10m82 0h10' stroke='%23e3bd86' fill='none'/%3E%3Cpath d='M705 95l-90 100m115-100-90 100m115-100-90 100' stroke='%23e0c092' fill='none'/%3E%3Cpath d='M565 205l205-78 15 28-205 78Z' stroke='none' fill='%23b7cedd'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sol03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='750' cy='60' r='26' fill='%23efd09a'/%3E%3Cpath d='M750 24v-10m0 82v10m-36-46h-10m82 0h10' stroke='%23e3bd86' fill='none'/%3E%3Cpath d='M510 200Q660 110 820 200' stroke='%23afc6db' fill='none'/%3E%3Cpath d='M705 95l-90 100m115-100-90 100m115-100-90 100' stroke='%23e0c092' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sol04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='750' cy='60' r='26' fill='%23efd09a'/%3E%3Cpath d='M750 24v-10m0 82v10m-36-46h-10m82 0h10' stroke='%23e3bd86' fill='none'/%3E%3Cpath d='M700 95l-130 100m130-100 15 100m0-100 85 100' stroke='%23b9c8be' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sol05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='750' cy='60' r='26' fill='%23efd09a'/%3E%3Cpath d='M750 24v-10m0 82v10m-36-46h-10m82 0h10' stroke='%23e3bd86' fill='none'/%3E%3Cpath d='M705 95l-90 100m115-100-90 100m115-100-90 100' stroke='%23e0c092' fill='none'/%3E%3Cpath d='M440 200H820' stroke='%23b3c9d8' fill='none'/%3E%3Cpath d='M590 243h45l22-33 23 33h50' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sol06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='750' cy='60' r='26' fill='%23efd09a'/%3E%3Cpath d='M750 24v-10m0 82v10m-36-46h-10m82 0h10' stroke='%23e3bd86' fill='none'/%3E%3Cpath d='M705 95l-90 100m115-100-90 100m115-100-90 100' stroke='%23e0c092' fill='none'/%3E%3Cpath d='M565 205l205-78 15 28-205 78Z' stroke='none' fill='%23b7cedd'/%3E%3Cpath d='M590 263h45l22-33 23 33h50' stroke='%2392b3c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea01"]:before,.official-hero[data-background="sea02"]:before,.official-hero[data-background="sea03"]:before,.official-hero[data-background="sea04"]:before,.official-hero[data-background="sea05"]:before,.official-hero[data-background="sea06"]:before,.official-hero[data-background="sea07"]:before,.official-hero[data-background="sea08"]:before,.official-hero[data-background="sea09"]:before,.official-hero[data-background="sea10"]:before,.official-hero[data-background="sea11"]:before,.official-hero[data-background="sea12"]:before,.official-hero[data-background="sea13"]:before,.official-hero[data-background="sea14"]:before,.official-hero[data-background="sea15"]:before,.official-hero[data-background="sea16"]:before,.official-hero[data-background="sea17"]:before,.official-hero[data-background="sea18"]:before,.official-hero[data-background="sea19"]:before,.official-hero[data-background="sea20"]:before,.official-hero[data-background="sea21"]:before,.official-hero[data-background="sea22"]:before,.official-hero[data-background="sea23"]:before,.official-hero[data-background="sea24"]:before,.official-hero[data-background="sea25"]:before,.official-hero[data-background="sea26"]:before,.official-hero[data-background="sea27"]:before,.official-hero[data-background="sea28"]:before,.official-hero[data-background="sea29"]:before,.official-hero[data-background="sea30"]:before,.official-hero[data-background="sea31"]:before,.official-hero[data-background="sea32"]:before,.official-hero[data-background="sea33"]:before,.official-hero[data-background="sea34"]:before,.official-hero[data-background="sea35"]:before,.official-hero[data-background="sea36"]:before,.official-hero[data-background="sea37"]:before,.official-hero[data-background="sea38"]:before,.official-hero[data-background="sea39"]:before,.official-hero[data-background="sea40"]:before,.official-hero[data-background="sea41"]:before,.official-hero[data-background="sea42"]:before,.official-hero[data-background="sea43"]:before,.official-hero[data-background="sea44"]:before,.official-hero[data-background="sea45"]:before,.official-hero[data-background="sea46"]:before,.official-hero[data-background="sea47"]:before,.official-hero[data-background="sea48"]:before,.official-hero[data-background="sea49"]:before,.official-hero[data-background="sea50"]:before,.official-hero[data-background="sea51"]:before,.official-hero[data-background="sea52"]:before,.official-hero[data-background="sea53"]:before,.official-hero[data-background="sea54"]:before,.official-hero[data-background="sea55"]:before,.official-hero[data-background="sea56"]:before,.official-hero[data-background="riv01"]:before,.official-hero[data-background="riv02"]:before,.official-hero[data-background="riv03"]:before,.official-hero[data-background="riv04"]:before,.official-hero[data-background="riv05"]:before,.official-hero[data-background="riv06"]:before,.official-hero[data-background="riv07"]:before,.official-hero[data-background="riv08"]:before,.official-hero[data-background="riv09"]:before,.official-hero[data-background="riv10"]:before,.official-hero[data-background="riv11"]:before,.official-hero[data-background="riv12"]:before,.official-hero[data-background="riv13"]:before,.official-hero[data-background="riv14"]:before,.official-hero[data-background="riv15"]:before,.official-hero[data-background="riv16"]:before,.official-hero[data-background="riv17"]:before,.official-hero[data-background="riv18"]:before,.official-hero[data-background="riv19"]:before,.official-hero[data-background="riv20"]:before,.official-hero[data-background="riv21"]:before,.official-hero[data-background="riv22"]:before,.official-hero[data-background="riv23"]:before,.official-hero[data-background="riv24"]:before,.official-hero[data-background="eq01"]:before,.official-hero[data-background="eq02"]:before,.official-hero[data-background="eq03"]:before,.official-hero[data-background="eq04"]:before,.official-hero[data-background="eq05"]:before,.official-hero[data-background="eq06"]:before,.official-hero[data-background="eq07"]:before,.official-hero[data-background="eq08"]:before,.official-hero[data-background="eq09"]:before,.official-hero[data-background="eq10"]:before,.official-hero[data-background="eq11"]:before,.official-hero[data-background="eq12"]:before,.official-hero[data-background="eq13"]:before,.official-hero[data-background="eq14"]:before,.official-hero[data-background="eq15"]:before,.official-hero[data-background="eq16"]:before,.official-hero[data-background="eq17"]:before,.official-hero[data-background="eq18"]:before,.official-hero[data-background="eq19"]:before,.official-hero[data-background="eq20"]:before,.official-hero[data-background="eq21"]:before,.official-hero[data-background="eq22"]:before,.official-hero[data-background="eq23"]:before,.official-hero[data-background="eq24"]:before,.official-hero[data-background="eq25"]:before,.official-hero[data-background="eq26"]:before,.official-hero[data-background="eq27"]:before,.official-hero[data-background="eq28"]:before,.official-hero[data-background="eq29"]:before,.official-hero[data-background="eq30"]:before,.official-hero[data-background="eq31"]:before,.official-hero[data-background="eq32"]:before,.official-hero[data-background="eq33"]:before,.official-hero[data-background="eq34"]:before,.official-hero[data-background="eq35"]:before,.official-hero[data-background="eq36"]:before,.official-hero[data-background="eq37"]:before,.official-hero[data-background="eq38"]:before,.official-hero[data-background="eq39"]:before,.official-hero[data-background="eq40"]:before,.official-hero[data-background="eq41"]:before,.official-hero[data-background="eq42"]:before,.official-hero[data-background="eq43"]:before,.official-hero[data-background="eq44"]:before,.official-hero[data-background="eq45"]:before,.official-hero[data-background="eq46"]:before,.official-hero[data-background="eq47"]:before,.official-hero[data-background="eq48"]:before,.official-hero[data-background="eq49"]:before,.official-hero[data-background="sw01"]:before,.official-hero[data-background="sw02"]:before,.official-hero[data-background="sw03"]:before,.official-hero[data-background="sw04"]:before,.official-hero[data-background="sw05"]:before,.official-hero[data-background="sw06"]:before,.official-hero[data-background="sw07"]:before,.official-hero[data-background="sw08"]:before,.official-hero[data-background="sw09"]:before,.official-hero[data-background="sw10"]:before,.official-hero[data-background="sw11"]:before,.official-hero[data-background="sw12"]:before,.official-hero[data-background="sw13"]:before,.official-hero[data-background="sw14"]:before,.official-hero[data-background="sw15"]:before,.official-hero[data-background="sw16"]:before,.official-hero[data-background="sw17"]:before,.official-hero[data-background="sw18"]:before,.official-hero[data-background="sw19"]:before,.official-hero[data-background="sw20"]:before,.official-hero[data-background="sw21"]:before,.official-hero[data-background="sw22"]:before,.official-hero[data-background="sw23"]:before,.official-hero[data-background="sw24"]:before,.official-hero[data-background="sw25"]:before,.official-hero[data-background="sw26"]:before,.official-hero[data-background="sw27"]:before,.official-hero[data-background="sw28"]:before,.official-hero[data-background="sw29"]:before,.official-hero[data-background="sw30"]:before,.official-hero[data-background="sw31"]:before,.official-hero[data-background="sw32"]:before,.official-hero[data-background="sw33"]:before,.official-hero[data-background="sw34"]:before,.official-hero[data-background="sw35"]:before,.official-hero[data-background="sw36"]:before,.official-hero[data-background="sw37"]:before,.official-hero[data-background="sw38"]:before,.official-hero[data-background="sw39"]:before,.official-hero[data-background="sw40"]:before,.official-hero[data-background="sw41"]:before{background-position:right top;background-repeat:no-repeat;background-size:100% auto}.official-hero[data-background="sea01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 145Q560 65 640 145T800 145' stroke='%2386b1ca' fill='none'/%3E%3Ccircle cx='750' cy='85' r='26' fill='%23e3edf4'/%3E%3Cpath d='M750 68v17l13 7' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='560' cy='105' r='5' fill='%23a6c5d8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 145Q560 65 640 145T800 145' stroke='%2386b1ca' fill='none'/%3E%3Cpath d='M560 100v50m-9-50h18M551 150h18' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 145Q560 225 640 145T800 145' stroke='%2386b1ca' fill='none'/%3E%3Ccircle cx='750' cy='85' r='26' fill='%23e3edf4'/%3E%3Cpath d='M750 68v17l13 7' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='560' cy='185' r='5' fill='%23a6c5d8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 145Q560 225 640 145T800 145' stroke='%2386b1ca' fill='none'/%3E%3Cpath d='M560 140v50m-9-50h18M551 190h18' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 145Q560 65 640 145T800 145' stroke='%2386b1ca' fill='none'/%3E%3Cpath d='M755 105v80m-9-80h18M746 185h18' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='645' cy='112' r='24' fill='%23a6c5da'/%3E%3Ccircle cx='755' cy='112' r='21' fill='%23e1d0a8'/%3E%3Cpath d='M535 195Q630 160 730 195T820 195' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 145Q560 65 640 145T800 145' stroke='%2386b1ca' fill='none'/%3E%3Cpath d='M485 145H815' stroke='%23b7c9d8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 145Q560 225 640 145T800 145' stroke='%2386b1ca' fill='none'/%3E%3Cpath d='M732 130h36l-8 12h-20Z' stroke='none' fill='%23b3c8d4'/%3E%3Cpath d='M750 130v-33m-9 8h18' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='750' cy='94' r='6' fill='%23dbbd91'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 145Q560 65 640 145T800 145' stroke='%2386b1ca' fill='none'/%3E%3Cpath d='M480 170Q560 100 640 170T800 170' stroke='%23c1a9a1' fill='none'/%3E%3Cpath d='M600 127v36m-9-36h18M591 163h18' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 145q28 -38 56 0t56 0q28 -38 56 0t56 0q28 -38 56 0t56 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M770 109v72m-9-72h18M761 181h18' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea11"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 155q36 -20 72 0t72 0q36 -20 72 0t72 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M550 205h144m-144-8v16m144-16v16' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea12"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 150q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M610 100L760 134M750 125L760 134 747 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea13"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 150q39 -32 78 0t78 0q39 -32 78 0t78 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M770 120v60m-9-60h18M761 180h18' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea14"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 155q40 -24 80 0t80 0q40 -24 80 0t80 0' stroke='%2382b1ce' fill='none'/%3E%3Ccircle cx='750' cy='85' r='26' fill='%23e3edf4'/%3E%3Cpath d='M750 68v17l13 7' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea15"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 190q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Crect x='729' y='77' width='12' height='54' rx='3' fill='%23f0f3f4'/%3E%3Cpath d='M735 97V131' stroke='%23d1a18b' fill='none'/%3E%3Ccircle cx='735' cy='131' r='10' fill='%23d1a18b'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea16"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 190q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Crect x='729' y='77' width='12' height='54' rx='3' fill='%23f0f3f4'/%3E%3Cpath d='M735 105V131' stroke='%23d1a18b' fill='none'/%3E%3Ccircle cx='735' cy='131' r='10' fill='%23d1a18b'/%3E%3Cpath d='M510 220h290m-220-12 45 12 50-26 45 26' stroke='%23cda88f' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea17"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 185q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Ccircle cx='630' cy='110' r='5' fill='%23b3c4d0'/%3E%3Ccircle cx='670' cy='133' r='5' fill='%23b3c4d0'/%3E%3Ccircle cx='710' cy='110' r='5' fill='%23b3c4d0'/%3E%3Ccircle cx='750' cy='133' r='5' fill='%23b3c4d0'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea18"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 195q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M550 110L730 110M718 103L730 110 718 117' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea19"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 195q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M660 150L755 85M741 86L755 85 749 98' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea20"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 95q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Ccircle cx='660' cy='155' r='7' fill='%23aac7d7'/%3E%3Ccircle cx='694' cy='185' r='8' fill='%23aac7d7'/%3E%3Ccircle cx='728' cy='155' r='9' fill='%23aac7d7'/%3E%3Ccircle cx='762' cy='185' r='10' fill='%23aac7d7'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea21"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 145q28 -38 56 0t56 0q28 -38 56 0t56 0q28 -38 56 0t56 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M500 225h85l22-15 24 15 30-55 30 55h85' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea22"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 155q17.5 -19 35 0t35 0q17.5 -19 35 0t35 0q17.5 -19 35 0t35 0q17.5 -19 35 0t35 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M500 220H810' stroke='%23a9b8c5' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea23"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 155q17.5 -29 35 0t35 0q17.5 -29 35 0t35 0q17.5 -29 35 0t35 0q17.5 -29 35 0t35 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M500 220h85l22-15 24 15 30-55 30 55h85' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea24"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 145q17.5 -19 35 0t35 0q17.5 -19 35 0t35 0q17.5 -19 35 0t35 0q17.5 -19 35 0t35 0' stroke='%2382b1ce' fill='none'/%3E%3Ccircle cx='750' cy='74' r='26' fill='%23e3edf4'/%3E%3Cpath d='M750 57v17l13 7' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea25"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 155q32.5 -24 65 0t65 0q32.5 -24 65 0t65 0' stroke='%2382b1ce' fill='none'/%3E%3Ccircle cx='750' cy='74' r='26' fill='%23e3edf4'/%3E%3Cpath d='M750 57v17l13 7' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M500 220h85l22-15 24 15 30-55 30 55h85' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea26"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 150q19 -30 38 0t38 0q19 -30 38 0t38 0q19 -30 38 0t38 0q19 -30 38 0t38 0' stroke='%2382b1ce' fill='none'/%3E%3Ccircle cx='750' cy='72' r='26' fill='%23e3edf4'/%3E%3Cpath d='M750 55v17l13 7' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='620' cy='104' r='6' fill='%23a6c5d8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea27"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 160q39 -28 78 0t78 0q39 -28 78 0t78 0' stroke='%2382b1ce' fill='none'/%3E%3Ccircle cx='750' cy='72' r='26' fill='%23e3edf4'/%3E%3Cpath d='M750 55v17l13 7' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='640' cy='108' r='6' fill='%23a6c5d8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea28"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 160q39 -40 78 0t78 0q39 -40 78 0t78 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M500 240h85l22-15 24 15 30-55 30 55h85' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea29"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 85Q640 48 800 85V205Q650 235 520 205Z' stroke='none' fill='%23d8e7ef'/%3E%3Crect x='540' y='112' width='48' height='37' rx='3' fill='%23d6b6a4'/%3E%3Cpath d='M530 158h270' stroke='%23a7bfce' fill='none'/%3E%3Cpath d='M480 220q26 -12 52 0t52 0q26 -12 52 0t52 0q26 -12 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea30"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 85Q640 48 800 85V205Q650 235 520 205Z' stroke='none' fill='%23d8e7ef'/%3E%3Crect x='569' y='142' width='48' height='37' rx='3' fill='%23d6b6a4'/%3E%3Cpath d='M530 158h270' stroke='%23a7bfce' fill='none'/%3E%3Cpath d='M480 220q26 -12 52 0t52 0q26 -12 52 0t52 0q26 -12 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea31"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 85Q640 48 800 85V205Q650 235 520 205Z' stroke='none' fill='%23d8e7ef'/%3E%3Crect x='598' y='112' width='48' height='37' rx='3' fill='%23d6b6a4'/%3E%3Cpath d='M530 158h270' stroke='%23a7bfce' fill='none'/%3E%3Cpath d='M480 220q26 -12 52 0t52 0q26 -12 52 0t52 0q26 -12 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea32"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 85Q640 48 800 85V205Q650 235 520 205Z' stroke='none' fill='%23d8e7ef'/%3E%3Crect x='627' y='142' width='48' height='37' rx='3' fill='%23d6b6a4'/%3E%3Cpath d='M530 158h270' stroke='%23a7bfce' fill='none'/%3E%3Cpath d='M480 220q26 -12 52 0t52 0q26 -12 52 0t52 0q26 -12 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea33"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 85Q640 48 800 85V205Q650 235 520 205Z' stroke='none' fill='%23d8e7ef'/%3E%3Crect x='656' y='112' width='48' height='37' rx='3' fill='%23d6b6a4'/%3E%3Cpath d='M530 158h270' stroke='%23a7bfce' fill='none'/%3E%3Cpath d='M480 220q26 -12 52 0t52 0q26 -12 52 0t52 0q26 -12 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea34"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 85Q640 48 800 85V205Q650 235 520 205Z' stroke='none' fill='%23d8e7ef'/%3E%3Crect x='685' y='142' width='48' height='37' rx='3' fill='%23d6b6a4'/%3E%3Cpath d='M530 158h270' stroke='%23a7bfce' fill='none'/%3E%3Cpath d='M480 220q26 -12 52 0t52 0q26 -12 52 0t52 0q26 -12 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea35"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 85Q640 48 800 85V205Q650 235 520 205Z' stroke='none' fill='%23d8e7ef'/%3E%3Crect x='714' y='112' width='48' height='37' rx='3' fill='%23d6b6a4'/%3E%3Cpath d='M530 158h270' stroke='%23a7bfce' fill='none'/%3E%3Cpath d='M480 220q26 -12 52 0t52 0q26 -12 52 0t52 0q26 -12 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea36"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 85Q640 48 800 85V205Q650 235 520 205Z' stroke='none' fill='%23d8e7ef'/%3E%3Crect x='743' y='142' width='48' height='37' rx='3' fill='%23d6b6a4'/%3E%3Cpath d='M530 158h270' stroke='%23a7bfce' fill='none'/%3E%3Cpath d='M480 220q26 -12 52 0t52 0q26 -12 52 0t52 0q26 -12 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea37"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 190q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Crect x='729' y='77' width='12' height='54' rx='3' fill='%23f0f3f4'/%3E%3Cpath d='M735 114V131' stroke='%23d1a18b' fill='none'/%3E%3Ccircle cx='735' cy='131' r='10' fill='%23d1a18b'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea38"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 190q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Crect x='729' y='77' width='12' height='54' rx='3' fill='%23f0f3f4'/%3E%3Cpath d='M735 82V131' stroke='%23d1a18b' fill='none'/%3E%3Ccircle cx='735' cy='131' r='10' fill='%23d1a18b'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea39"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 195q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M550 110L730 110M718 103L730 110 718 117' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M500 238h85l22-15 24 15 30-55 30 55h85' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea40"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 195q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M590 115L745 115M733 108L745 115 733 122' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea41"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 195q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M690 155L690 55M683 67L690 55 697 67' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea42"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 175q17.5 -24 35 0t35 0q17.5 -24 35 0t35 0q17.5 -24 35 0t35 0q17.5 -24 35 0t35 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M560 85L730 130M720 120L730 130 717 134' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea43"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 175q40 -24 80 0t80 0q40 -24 80 0t80 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M560 85L730 130M720 120L730 130 717 134' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea44"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 175q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M480 130H820' stroke='%23b0c6d4' fill='none'/%3E%3Cpath d='M760 138v50m-9-50h18M751 188h18' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea45"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 115q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M480 170H820' stroke='%23b0c6d4' fill='none'/%3E%3Cpath d='M760 110v50m-9-50h18M751 160h18' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea46"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 130q26 -30 52 0t52 0q26 -30 52 0t52 0q26 -30 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M480 190q26 -30 52 0t52 0q26 -30 52 0t52 0q26 -30 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M770 130v60m-9-60h18M761 190h18' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea47"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 185q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Ccircle cx='740' cy='85' r='36' fill='%23e1ebf2'/%3E%3Cpath d='M740 58L740 120M747 108L740 120 733 108' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea48"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 205l80-68 80 68 80-68 60 68' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M590 137v68h80' stroke='%23b9b9ad' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea49"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 145q28 -34 56 0t56 0q28 -34 56 0t56 0q28 -34 56 0t56 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M702 110h36l-8 12h-20Z' stroke='none' fill='%23b3c8d4'/%3E%3Cpath d='M720 110v-33m-9 8h18' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='720' cy='74' r='6' fill='%23dbbd91'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea50"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 160q32.5 -18 65 0t65 0q32.5 -18 65 0t65 0' stroke='%2382b1ce' fill='none'/%3E%3Ccircle cx='650' cy='75' r='26' fill='%23e3edf4'/%3E%3Cpath d='M650 58v17l13 7' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea51"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 150q27.5 -18 55 0t55 0q27.5 -18 55 0t55 0q27.5 -18 55 0t55 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M620 75L750 120M741 109L750 120 736 123' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea52"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 150q40 -33 80 0t80 0q40 -33 80 0t80 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M620 118v64m-9-64h18M611 182h18' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea53"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 155q40 -25 80 0t80 0q40 -25 80 0t80 0' stroke='%2382b1ce' fill='none'/%3E%3Ccircle cx='650' cy='75' r='26' fill='%23e3edf4'/%3E%3Cpath d='M650 58v17l13 7' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea54"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 195q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Crect x='644' y='82' width='12' height='54' rx='3' fill='%23f0f3f4'/%3E%3Cpath d='M650 102V136' stroke='%23d1a18b' fill='none'/%3E%3Ccircle cx='650' cy='136' r='10' fill='%23d1a18b'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea55"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 195q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M535 135L745 135M733 128L745 135 733 142' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sea56"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 195q26 -18 52 0t52 0q26 -18 52 0t52 0q26 -18 52 0t52 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M590 150L720 95M706 93L720 95 712 106' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='590' cy='150' r='7' fill='%23a6c5d8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Cpath d='M760 100v100m-9-100h18M751 200h18' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Cpath d='M760 100v100m-9-100h18M751 200h18' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M735 175L735 120M728 132L735 120 742 132' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Cpath d='M590 110L715 145M705 135L715 145 702 149' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 170h165l35-70h45l-25 145H510Z' stroke='none' fill='%23d3dee6'/%3E%3Cpath d='M675 170l35-70h45l-25 145' stroke='%23a6b7c3' fill='none'/%3E%3Cpath d='M480 140q17 -9 34 0t34 0q17 -9 34 0t34 0q17 -9 34 0t34 0q17 -9 34 0t34 0q17 -9 34 0t34 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M580 70l-13 28' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M619 70l-13 28' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M658 70l-13 28' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M697 70l-13 28' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M736 70l-13 28' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M775 70l-13 28' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Cpath d='M580 70l-13 28' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M619 70l-13 28' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M658 70l-13 28' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M697 70l-13 28' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M736 70l-13 28' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M775 70l-13 28' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M575 104Q630 55 702 90T775 180Q715 235 630 203T575 104Z' stroke='none' fill='%23c2dce9'/%3E%3Cpath d='M760 100v100m-9-100h18M751 200h18' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M575 104Q630 55 702 90T775 180Q715 235 630 203T575 104Z' stroke='none' fill='%23c2dce9'/%3E%3Cpath d='M760 100v100m-9-100h18M751 200h18' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M735 175L735 120M728 132L735 120 742 132' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 170h165l35-70h45l-25 145H510Z' stroke='none' fill='%23d3dee6'/%3E%3Cpath d='M675 170l35-70h45l-25 145' stroke='%23a6b7c3' fill='none'/%3E%3Cpath d='M480 140q17 -9 34 0t34 0q17 -9 34 0t34 0q17 -9 34 0t34 0q17 -9 34 0t34 0q17 -9 34 0t34 0' stroke='%2382b1ce' fill='none'/%3E%3Crect x='545' y='155' width='120' height='65' rx='3' fill='%23c6dce8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 170h165l35-70h45l-25 145H510Z' stroke='none' fill='%23d3dee6'/%3E%3Cpath d='M675 170l35-70h45l-25 145' stroke='%23a6b7c3' fill='none'/%3E%3Cpath d='M480 140q17 -9 34 0t34 0q17 -9 34 0t34 0q17 -9 34 0t34 0q17 -9 34 0t34 0q17 -9 34 0t34 0' stroke='%2382b1ce' fill='none'/%3E%3Crect x='545' y='155' width='95' height='65' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M545 155h120v65' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 170h165l35-70h45l-25 145H510Z' stroke='none' fill='%23d3dee6'/%3E%3Cpath d='M675 170l35-70h45l-25 145' stroke='%23a6b7c3' fill='none'/%3E%3Cpath d='M480 140q17 -9 34 0t34 0q17 -9 34 0t34 0q17 -9 34 0t34 0q17 -9 34 0t34 0q17 -9 34 0t34 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M730 225L810 225M798 218L810 225 798 232' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv11"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Crect x='734' y='77' width='12' height='54' rx='3' fill='%23f0f3f4'/%3E%3Cpath d='M740 95V131' stroke='%23d1a18b' fill='none'/%3E%3Ccircle cx='740' cy='131' r='10' fill='%23d1a18b'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv12"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Ccircle cx='620' cy='95' r='4' fill='%23bbad96'/%3E%3Ccircle cx='653' cy='109' r='4' fill='%23bbad96'/%3E%3Ccircle cx='686' cy='123' r='4' fill='%23bbad96'/%3E%3Ccircle cx='719' cy='137' r='4' fill='%23bbad96'/%3E%3Ccircle cx='642' cy='151' r='4' fill='%23bbad96'/%3E%3Ccircle cx='675' cy='165' r='4' fill='%23bbad96'/%3E%3Ccircle cx='708' cy='179' r='4' fill='%23bbad96'/%3E%3Ccircle cx='631' cy='193' r='4' fill='%23bbad96'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv13"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M690 102q-21 28 0 26 21-2 0-26Z' stroke='none' fill='%23a9d0e3'/%3E%3Cpath d='M545 195h260' stroke='%2391b2c9' fill='none'/%3E%3Crect x='550' y='190' width='36' height='12' rx='3' fill='%23d2b1a0'/%3E%3Crect x='600' y='190' width='36' height='12' rx='3' fill='%23e2caa0'/%3E%3Crect x='650' y='190' width='36' height='12' rx='3' fill='%23b7cbb5'/%3E%3Crect x='700' y='190' width='36' height='12' rx='3' fill='%23a6c9cf'/%3E%3Crect x='750' y='190' width='36' height='12' rx='3' fill='%23aebed8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv14"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Cpath d='M675 95v72m55-72v72m-55-36h55' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv15"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Crect x='745' y='85' width='43' height='22' rx='3' fill='%23c6dbe8'/%3E%3Crect x='745' y='118' width='43' height='22' rx='3' fill='%23c8d2b6'/%3E%3Crect x='745' y='151' width='43' height='22' rx='3' fill='%23e4cca0'/%3E%3Crect x='745' y='184' width='43' height='22' rx='3' fill='%23d7aea7'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv16"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M575 104Q630 55 702 90T775 180Q715 235 630 203T575 104Z' stroke='none' fill='%23c2dce9'/%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Cpath d='M780 62q-21 28 0 26 21-2 0-26Z' stroke='none' fill='%23a9d0e3'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv17"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Cpath d='M650 90L695 140M692 126L695 140 682 136' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M690 185L750 215M742 203L750 215 736 216' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M520 240q90-20 275-30' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv18"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Cpath d='M650 90L695 140M692 126L695 140 682 136' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M690 185L750 215M742 203L750 215 736 216' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M520 240q90-30 275-20L795 250H520Z' stroke='none' fill='%23bad3e4'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv19"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Cpath d='M650 90L695 140M692 126L695 140 682 136' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M690 185L750 215M742 203L750 215 736 216' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M520 240q90-25 275-30' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv20"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Cpath d='M650 90L695 140M692 126L695 140 682 136' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M690 185L750 215M742 203L750 215 736 216' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M520 240q90-34 275-20L795 250H520Z' stroke='none' fill='%23bad3e4'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv21"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Cpath d='M650 90L695 140M692 126L695 140 682 136' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M690 185L750 215M742 203L750 215 736 216' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M520 240q90-30 275-30' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv22"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Cpath d='M650 90L695 140M692 126L695 140 682 136' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M690 185L750 215M742 203L750 215 736 216' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M520 240q90-38 275-20L795 250H520Z' stroke='none' fill='%23bad3e4'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv23"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Cpath d='M650 90L695 140M692 126L695 140 682 136' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M690 185L750 215M742 203L750 215 736 216' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M520 240q90-35 275-30' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="riv24"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 45Q690 80 610 145T745 260L805 260Q660 175 690 135T610 45Z' stroke='none' fill='%23c4dce8'/%3E%3Cpath d='M650 90L695 140M692 126L695 140 682 136' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M690 185L750 215M742 203L750 215 736 216' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M520 240q90-42 275-20L795 250H520Z' stroke='none' fill='%23bad3e4'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='705' cy='125' r='65' fill='%23dce7ed'/%3E%3Cpath d='M640 125h130M705 60q-52 65 0 130m0-130q52 65 0 130M650 93h110M650 157h110' stroke='%23a3becc' fill='none'/%3E%3Ccircle cx='662' cy='90' r='4' fill='%23b899a0'/%3E%3Ccircle cx='689' cy='133' r='4' fill='%23b899a0'/%3E%3Ccircle cx='716' cy='106' r='4' fill='%23b899a0'/%3E%3Ccircle cx='743' cy='149' r='4' fill='%23b899a0'/%3E%3Ccircle cx='680' cy='122' r='4' fill='%23b899a0'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='705' cy='125' r='65' fill='%23dce7ed'/%3E%3Cpath d='M640 125h130M705 60q-52 65 0 130m0-130q52 65 0 130M650 93h110M650 157h110' stroke='%23a3becc' fill='none'/%3E%3Crect x='720' y='92' width='30' height='40' rx='3' fill='%23bacbd6'/%3E%3Cpath d='M480 220h65l15-6 14 12 14-18 15 24 15-18 15 6h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M500 120h320v130H500Z' stroke='none' fill='%23dfd5ca'/%3E%3Cpath d='M500 155h320M500 205h320' stroke='%23b8aa9e' fill='none'/%3E%3Cpath d='M725 110l-90 150' stroke='%23a58d8d' fill='none'/%3E%3Cpath d='M480 220h65l15-8 14 16 14-24 15 32 15-24 15 8h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M500 120h320v130H500Z' stroke='none' fill='%23dfd5ca'/%3E%3Cpath d='M500 155h320M500 205h320' stroke='%23b8aa9e' fill='none'/%3E%3Cpath d='M725 110l-90 150' stroke='%23a58d8d' fill='none'/%3E%3Cpath d='M480 205h65l15-6 14 12 14-18 15 24 15-18 15 6h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='705' cy='125' r='65' fill='%23dce7ed'/%3E%3Cpath d='M640 125h130M705 60q-52 65 0 130m0-130q52 65 0 130M650 93h110M650 157h110' stroke='%23a3becc' fill='none'/%3E%3Cpath d='M480 220h65l15-20 14 40 14-60 15 80 15-60 15 20h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M500 120h320v130H500Z' stroke='none' fill='%23dfd5ca'/%3E%3Cpath d='M500 155h320M500 205h320' stroke='%23b8aa9e' fill='none'/%3E%3Cpath d='M725 110l-90 150' stroke='%23a58d8d' fill='none'/%3E%3Cpath d='M480 220h65l15-17 14 34 14-51 15 68 15-51 15 17h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M600 200v-65l52-43 52 43v65Z' stroke='none' fill='%23d1dce4'/%3E%3Cpath d='M480 230h65l15-13.5 14 27 14-40.5 15 54 15-40.5 15 13.5h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M500 120h320v130H500Z' stroke='none' fill='%23dfd5ca'/%3E%3Cpath d='M500 155h320M500 205h320' stroke='%23b8aa9e' fill='none'/%3E%3Cpath d='M725 110l-90 150' stroke='%23a58d8d' fill='none'/%3E%3Cpath d='M770 120v110m-9-110h18M761 230h18' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='705' cy='125' r='65' fill='%23dce7ed'/%3E%3Cpath d='M640 125h130M705 60q-52 65 0 130m0-130q52 65 0 130M650 93h110M650 157h110' stroke='%23a3becc' fill='none'/%3E%3Ccircle cx='720' cy='105' r='8' fill='%23bc999b'/%3E%3Cpath d='M720 90v-25' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 130h65l15-7.5 14 15 14-22.5 15 30 15-22.5 15 7.5h155' stroke='%23a7a0b8' fill='none'/%3E%3Cpath d='M510 220q45-52 90 0t90 0t90 0' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq11"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M480 170q40 -38 80 0t80 0q40 -38 80 0t80 0' stroke='%2382b1ce' fill='none'/%3E%3Cpath d='M690 235l80-65 50 65' stroke='none' fill='%23b8c7c8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq12"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 238l120-130 30 18 23-18 130 130Z' stroke='none' fill='%23d4c0b5'/%3E%3Cpath d='M650 120q-30-40 0-65t35-12M670 115q32-38 10-65' stroke='%23b9a5a1' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq13"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 238l120-130 30 18 23-18 130 130Z' stroke='none' fill='%23d4c0b5'/%3E%3Cpath d='M650 120q-30-40 0-65t35-12M670 115q32-38 10-65' stroke='%23b9a5a1' fill='none'/%3E%3Cpath d='M480 250h65l15-6.5 14 13 14-19.5 15 26 15-19.5 15 6.5h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq14"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 238l120-130 30 18 23-18 130 130Z' stroke='none' fill='%23d4c0b5'/%3E%3Cpath d='M650 120q-30-40 0-65t35-12M670 115q32-38 10-65' stroke='%23b9a5a1' fill='none'/%3E%3Crect x='760' y='65' width='30' height='20' rx='3' fill='%23c7d6c1'/%3E%3Crect x='760' y='92' width='30' height='20' rx='3' fill='%23d7d8b0'/%3E%3Crect x='760' y='119' width='30' height='20' rx='3' fill='%23e0c5a0'/%3E%3Crect x='760' y='146' width='30' height='20' rx='3' fill='%23d6aca1'/%3E%3Crect x='760' y='173' width='30' height='20' rx='3' fill='%23c0a6b9'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq15"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='705' cy='125' r='65' fill='%23dce7ed'/%3E%3Cpath d='M640 125h130M705 60q-52 65 0 130m0-130q52 65 0 130M650 93h110M650 157h110' stroke='%23a3becc' fill='none'/%3E%3Cpath d='M620 125a85 85 0 1 1 25 60l-5-18m5 18 18-5' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq16"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='705' cy='125' r='65' fill='%23dce7ed'/%3E%3Cpath d='M640 125h130M705 60q-52 65 0 130m0-130q52 65 0 130M650 93h110M650 157h110' stroke='%23a3becc' fill='none'/%3E%3Cpath d='M480 220h65l15-11 14 22 14-33 15 44 15-33 15 11h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq17"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='705' cy='125' r='65' fill='%23dce7ed'/%3E%3Cpath d='M640 125h130M705 60q-52 65 0 130m0-130q52 65 0 130M650 93h110M650 157h110' stroke='%23a3becc' fill='none'/%3E%3Cpath d='M480 220h65l15-16 14 32 14-48 15 64 15-48 15 16h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq18"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='705' cy='125' r='65' fill='%23dce7ed'/%3E%3Cpath d='M640 125h130M705 60q-52 65 0 130m0-130q52 65 0 130M650 93h110M650 157h110' stroke='%23a3becc' fill='none'/%3E%3Cpath d='M480 220h65l15-21.5 14 43 14-64.5 15 86 15-64.5 15 21.5h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq19"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M500 120h320v130H500Z' stroke='none' fill='%23dfd5ca'/%3E%3Cpath d='M500 155h320M500 205h320' stroke='%23b8aa9e' fill='none'/%3E%3Cpath d='M725 110l-90 150' stroke='%23a58d8d' fill='none'/%3E%3Ccircle cx='690' cy='143' r='7' fill='%23b899a0'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq20"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M500 120h320v130H500Z' stroke='none' fill='%23dfd5ca'/%3E%3Cpath d='M500 155h320M500 205h320' stroke='%23b8aa9e' fill='none'/%3E%3Cpath d='M725 110l-90 150' stroke='%23a58d8d' fill='none'/%3E%3Ccircle cx='670' cy='185' r='7' fill='%23b899a0'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq21"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M500 120h320v130H500Z' stroke='none' fill='%23dfd5ca'/%3E%3Cpath d='M500 155h320M500 205h320' stroke='%23b8aa9e' fill='none'/%3E%3Cpath d='M725 110l-90 150' stroke='%23a58d8d' fill='none'/%3E%3Ccircle cx='640' cy='235' r='7' fill='%23b899a0'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq22"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M500 120h320v130H500Z' stroke='none' fill='%23dfd5ca'/%3E%3Cpath d='M500 155h320M500 205h320' stroke='%23b8aa9e' fill='none'/%3E%3Cpath d='M725 110l-90 150' stroke='%23a58d8d' fill='none'/%3E%3Cpath d='M760 152v66m-9-66h18M751 218h18' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='760' cy='185' r='6' fill='%23a6c5d8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq23"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='705' cy='125' r='65' fill='%23dce7ed'/%3E%3Cpath d='M640 125h130M705 60q-52 65 0 130m0-130q52 65 0 130M650 93h110M650 157h110' stroke='%23a3becc' fill='none'/%3E%3Crect x='710' y='90' width='37' height='48' rx='3' fill='%23bed0da'/%3E%3Cpath d='M480 220h65l15-8.5 14 17 14-25.5 15 34 15-25.5 15 8.5h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq24"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='705' cy='125' r='65' fill='%23dce7ed'/%3E%3Cpath d='M640 125h130M705 60q-52 65 0 130m0-130q52 65 0 130M650 93h110M650 157h110' stroke='%23a3becc' fill='none'/%3E%3Crect x='710' y='90' width='37' height='48' rx='3' fill='%23bed0da'/%3E%3Cpath d='M480 220h65l15-13.5 14 27 14-40.5 15 54 15-40.5 15 13.5h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq25"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='705' cy='125' r='65' fill='%23dce7ed'/%3E%3Cpath d='M640 125h130M705 60q-52 65 0 130m0-130q52 65 0 130M650 93h110M650 157h110' stroke='%23a3becc' fill='none'/%3E%3Crect x='710' y='90' width='37' height='48' rx='3' fill='%23bed0da'/%3E%3Cpath d='M500 240h85l22-15 24 15 30-55 30 55h85' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq26"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M590 102q60-38 140-5l38 35-110 40-68-33Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Ccircle cx='625' cy='115' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='653' cy='138' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='681' cy='161' r='4' fill='%23b99ea6'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq27"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M590 102q60-38 140-5l38 35-110 40-68-33Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Cpath d='M480 245h65l15-15 14 30 14-45 15 60 15-45 15 15h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq28"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M610 70l45 28 75 108-20 22-50-40-56-88Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Ccircle cx='633' cy='115' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='661' cy='138' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='689' cy='161' r='4' fill='%23b99ea6'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq29"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M610 70l45 28 75 108-20 22-50-40-56-88Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Cpath d='M480 245h65l15-15 14 30 14-45 15 60 15-45 15 15h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq30"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M580 104l85 16 25 32 77 28-25 25-92-37Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Ccircle cx='641' cy='115' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='669' cy='138' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='697' cy='161' r='4' fill='%23b99ea6'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq31"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M580 104l85 16 25 32 77 28-25 25-92-37Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Cpath d='M480 245h65l15-15 14 30 14-45 15 60 15-45 15 15h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq32"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M650 55q55 40 50 90t-35 95l-34-30 20-75Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Ccircle cx='649' cy='115' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='677' cy='138' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='705' cy='161' r='4' fill='%23b99ea6'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq33"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M650 55q55 40 50 90t-35 95l-34-30 20-75Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Cpath d='M480 245h65l15-15 14 30 14-45 15 60 15-45 15 15h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq34"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M630 98q45-45 85-8l45 38-70 35-65-28Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Ccircle cx='657' cy='115' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='685' cy='138' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='713' cy='161' r='4' fill='%23b99ea6'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq35"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M630 98q45-45 85-8l45 38-70 35-65-28Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Cpath d='M480 245h65l15-15 14 30 14-45 15 60 15-45 15 15h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq36"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 110q80-40 132 0t100 30l-55 30-85-22-92 4Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Ccircle cx='665' cy='115' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='693' cy='138' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='721' cy='161' r='4' fill='%23b99ea6'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq37"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 110q80-40 132 0t100 30l-55 30-85-22-92 4Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Cpath d='M480 245h65l15-15 14 30 14-45 15 60 15-45 15 15h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq38"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M560 184l45-70 50 36 60-80 75 115Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Ccircle cx='673' cy='115' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='701' cy='138' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='729' cy='161' r='4' fill='%23b99ea6'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq39"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M560 184l45-70 50 36 60-80 75 115Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Cpath d='M480 245h65l15-15 14 30 14-45 15 60 15-45 15 15h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq40"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M685 55l35 26-25 125-35-20Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Ccircle cx='681' cy='115' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='709' cy='138' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='737' cy='161' r='4' fill='%23b99ea6'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq41"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M685 55l35 26-25 125-35-20Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Cpath d='M480 245h65l15-15 14 30 14-45 15 60 15-45 15 15h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq42"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 130l70-8 32 17 45-10 75 25-30 16-85-8-77 7Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Ccircle cx='689' cy='115' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='717' cy='138' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='745' cy='161' r='4' fill='%23b99ea6'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq43"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 130l70-8 32 17 45-10 75 25-30 16-85-8-77 7Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Cpath d='M480 245h65l15-15 14 30 14-45 15 60 15-45 15 15h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq44"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M665 70l36 42-15 32 32 48-32 20-44-60Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Ccircle cx='697' cy='115' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='725' cy='138' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='753' cy='161' r='4' fill='%23b99ea6'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq45"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M665 70l36 42-15 32 32 48-32 20-44-60Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Cpath d='M480 245h65l15-15 14 30 14-45 15 60 15-45 15 15h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq46"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M720 55l35 30-64 65-43 68-24-24 54-78Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Ccircle cx='705' cy='115' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='733' cy='138' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='761' cy='161' r='4' fill='%23b99ea6'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq47"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M720 55l35 30-64 65-43 68-24-24 54-78Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Cpath d='M480 245h65l15-15 14 30 14-45 15 60 15-45 15 15h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq48"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M620 90l15 20-15 20-15-20ZM715 125l15 20-15 20-15-20ZM770 190l12 15-12 15-12-15Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Ccircle cx='713' cy='115' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='741' cy='138' r='4' fill='%23b99ea6'/%3E%3Ccircle cx='769' cy='161' r='4' fill='%23b99ea6'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="eq49"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M620 90l15 20-15 20-15-20ZM715 125l15 20-15 20-15-20ZM770 190l12 15-12 15-12-15Z' stroke='%23a7bac8' fill='%23d3dfe6'/%3E%3Cpath d='M480 245h65l15-15 14 30 14-45 15 60 15-45 15 15h155' stroke='%23a7a0b8' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Ccircle cx='695' cy='80' r='4' fill='%23bca18e'/%3E%3Ccircle cx='714' cy='103' r='5' fill='%23bca18e'/%3E%3Ccircle cx='733' cy='126' r='6' fill='%23bca18e'/%3E%3Ccircle cx='752' cy='102' r='4' fill='%23bca18e'/%3E%3Ccircle cx='709' cy='125' r='5' fill='%23bca18e'/%3E%3Ccircle cx='728' cy='101' r='6' fill='%23bca18e'/%3E%3Ccircle cx='747' cy='124' r='4' fill='%23bca18e'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Cpath d='M640 80q-50 25 0 50M615 65q-85 45 0 90M590 50q-110 60 0 120' stroke='%23a8b6d2' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Cpath d='M740 55q-30-35 20-35t25 27' stroke='%23d6a48c' fill='none'/%3E%3Cpath d='M500 220h85l22-15 24 15 30-55 30 55h85' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Cpath d='M740 55q-30-22 20-22t25 14' stroke='%23d6a48c' fill='none'/%3E%3Crect x='530' y='195' width='22' height='20' rx='3' fill='%23d7bba1'/%3E%3Crect x='565' y='183' width='22' height='32' rx='3' fill='%23d7bba1'/%3E%3Crect x='600' y='171' width='22' height='44' rx='3' fill='%23d7bba1'/%3E%3Crect x='635' y='159' width='22' height='56' rx='3' fill='%23d7bba1'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Cpath d='M740 55q-30-30 20-30t25 22' stroke='%23d6a48c' fill='none'/%3E%3Ccircle cx='695' cy='80' r='4' fill='%23bca18e'/%3E%3Ccircle cx='714' cy='103' r='5' fill='%23bca18e'/%3E%3Ccircle cx='733' cy='126' r='6' fill='%23bca18e'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M475 75L595 75M583 68L595 75 583 82' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M475 111L595 111M583 104L595 111 583 118' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M475 147L595 147M583 140L595 147 583 154' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M475 183L595 183M583 176L595 183 583 190' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Ccircle cx='490' cy='65' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='527' cy='106' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='564' cy='147' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='601' cy='188' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='638' cy='84' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='675' cy='125' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='492' cy='166' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='529' cy='207' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='566' cy='103' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='603' cy='144' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='640' cy='185' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='677' cy='81' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='494' cy='122' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='531' cy='163' r='4' fill='%23b4bdd6'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Ccircle cx='490' cy='65' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='527' cy='106' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='564' cy='147' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='601' cy='188' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='638' cy='84' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='675' cy='125' r='4' fill='%23b4bdd6'/%3E%3Crect x='604' y='77' width='12' height='54' rx='3' fill='%23f0f3f4'/%3E%3Cpath d='M610 85V131' stroke='%23d1a18b' fill='none'/%3E%3Ccircle cx='610' cy='131' r='10' fill='%23d1a18b'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M730 55Q560 30 585 125T730 195M730 55Q900 30 875 125T730 195M730 70Q630 80 640 125T730 180M730 70Q830 80 820 125T730 180' stroke='%23a0b9d4' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M730 55Q560 30 585 125T730 195M730 55Q900 30 875 125T730 195M730 70Q630 80 640 125T730 180M730 70Q830 80 820 125T730 180' stroke='%23a0b9d4' fill='none'/%3E%3Cpath d='M730 45L730 111M737 99L730 111 723 99' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw11"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M475 75L595 75M583 68L595 75 583 82' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M475 111L595 111M583 104L595 111 583 118' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M475 147L595 147M583 140L595 147 583 154' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M475 183L595 183M583 176L595 183 583 190' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M610 125L675 125M663 118L675 125 663 132' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw12"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M730 55Q560 30 585 125T730 195M730 55Q900 30 875 125T730 195M730 70Q630 80 640 125T730 180M730 70Q830 80 820 125T730 180' stroke='%23a0b9d4' fill='none'/%3E%3Cpath d='M500 230h85l22-15 24 15 30-55 30 55h85' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw13"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M730 55Q560 30 585 125T730 195M730 55Q900 30 875 125T730 195M730 70Q630 80 640 125T730 180M730 70Q830 80 820 125T730 180' stroke='%23a0b9d4' fill='none'/%3E%3Cpath d='M500 230H810' stroke='%23a9b8c5' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw14"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M730 55Q560 30 585 125T730 195M730 55Q900 30 875 125T730 195M730 70Q630 80 640 125T730 180M730 70Q830 80 820 125T730 180' stroke='%23a0b9d4' fill='none'/%3E%3Cpath d='M490 145q70-65 140 0t140 0' stroke='%23abb9d4' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw15"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M730 55Q560 30 585 125T730 195M730 55Q900 30 875 125T730 195M730 70Q630 80 640 125T730 180M730 70Q830 80 820 125T730 180' stroke='%23a0b9d4' fill='none'/%3E%3Crect x='500' y='230' width='20' height='15' rx='3' fill='%23c2b2cd'/%3E%3Crect x='530' y='216' width='20' height='29' rx='3' fill='%23c2b2cd'/%3E%3Crect x='560' y='202' width='20' height='43' rx='3' fill='%23c2b2cd'/%3E%3Crect x='590' y='188' width='20' height='57' rx='3' fill='%23c2b2cd'/%3E%3Crect x='620' y='174' width='20' height='71' rx='3' fill='%23c2b2cd'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw16"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Ccircle cx='490' cy='65' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='527' cy='106' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='564' cy='147' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='601' cy='188' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='638' cy='84' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='675' cy='125' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='492' cy='166' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='529' cy='207' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='566' cy='103' r='4' fill='%23b4bdd6'/%3E%3Cpath d='M505 220h180' stroke='%23d2b8a2' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw17"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Cpath d='M740 55q-30-30 20-30t25 22' stroke='%23d6a48c' fill='none'/%3E%3Cpath d='M640 80q-50 25 0 50M615 65q-85 45 0 90M590 50q-110 60 0 120' stroke='%23a8b6d2' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw18"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Ccircle cx='490' cy='65' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='527' cy='106' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='564' cy='147' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='601' cy='188' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='638' cy='84' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='675' cy='125' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='492' cy='166' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='529' cy='207' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='566' cy='103' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='603' cy='144' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='640' cy='185' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='677' cy='81' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='494' cy='122' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='531' cy='163' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='568' cy='204' r='4' fill='%23b4bdd6'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw19"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Ccircle cx='490' cy='65' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='527' cy='106' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='564' cy='147' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='601' cy='188' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='638' cy='84' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='675' cy='125' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='492' cy='166' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='529' cy='207' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='566' cy='103' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='603' cy='144' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='640' cy='185' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='677' cy='81' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='494' cy='122' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='531' cy='163' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='568' cy='204' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='605' cy='100' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='642' cy='141' r='4' fill='%23b4bdd6'/%3E%3Cpath d='M525 215h210' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw20"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M675 125a55 55 0 0 1 110 0M660 125a70 70 0 0 1 140 0' stroke='%239bbbd0' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw21"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M475 75L595 75M583 68L595 75 583 82' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M475 111L595 111M583 104L595 111 583 118' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M475 147L595 147M583 140L595 147 583 154' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M500 220H810' stroke='%23a9b8c5' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw22"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M475 75L595 75M583 68L595 75 583 82' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M475 111L595 111M583 104L595 111 583 118' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M475 147L595 147M583 140L595 147 583 154' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M500 220h85l22-15 24 15 30-55 30 55h85' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw23"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Ccircle cx='490' cy='65' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='527' cy='106' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='564' cy='147' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='601' cy='188' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='638' cy='84' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='675' cy='125' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='492' cy='166' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='529' cy='207' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='566' cy='103' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='603' cy='144' r='4' fill='%23b4bdd6'/%3E%3Cpath d='M500 220H810' stroke='%23a9b8c5' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw24"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Ccircle cx='490' cy='65' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='527' cy='106' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='564' cy='147' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='601' cy='188' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='638' cy='84' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='675' cy='125' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='492' cy='166' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='529' cy='207' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='566' cy='103' r='4' fill='%23b4bdd6'/%3E%3Ccircle cx='603' cy='144' r='4' fill='%23b4bdd6'/%3E%3Cpath d='M500 220h85l22-15 24 15 30-55 30 55h85' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw25"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Crect x='604' y='77' width='12' height='54' rx='3' fill='%23f0f3f4'/%3E%3Cpath d='M610 85V131' stroke='%23d1a18b' fill='none'/%3E%3Ccircle cx='610' cy='131' r='10' fill='%23d1a18b'/%3E%3Cpath d='M500 220H810' stroke='%23a9b8c5' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw26"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M475 75L595 75M583 68L595 75 583 82' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M475 111L595 111M583 104L595 111 583 118' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M475 147L595 147M583 140L595 147 583 154' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M475 183L595 183M583 176L595 183 583 190' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M500 220H810' stroke='%23a9b8c5' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw27"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M730 55Q560 30 585 125T730 195M730 55Q900 30 875 125T730 195M730 70Q630 80 640 125T730 180M730 70Q830 80 820 125T730 180' stroke='%23a0b9d4' fill='none'/%3E%3Cpath d='M500 240H810' stroke='%23a9b8c5' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw28"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M730 55Q560 30 585 125T730 195M730 55Q900 30 875 125T730 195M730 70Q630 80 640 125T730 180M730 70Q830 80 820 125T730 180' stroke='%23a0b9d4' fill='none'/%3E%3Cpath d='M500 240h85l22-15 24 15 30-55 30 55h85' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw29"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M730 55Q560 30 585 125T730 195M730 55Q900 30 875 125T730 195M730 70Q630 80 640 125T730 180M730 70Q830 80 820 125T730 180' stroke='%23a0b9d4' fill='none'/%3E%3Cpath d='M730 50L730 110M737 98L730 110 723 98' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M500 240H810' stroke='%23a9b8c5' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw30"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M730 55Q560 30 585 125T730 195M730 55Q900 30 875 125T730 195M730 70Q630 80 640 125T730 180M730 70Q830 80 820 125T730 180' stroke='%23a0b9d4' fill='none'/%3E%3Cpath d='M730 50L730 135M737 123L730 135 723 123' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M795 150v50m-9-50h18M786 200h18' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw31"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M730 55Q560 30 585 125T730 195M730 55Q900 30 875 125T730 195M730 70Q630 80 640 125T730 180M730 70Q830 80 820 125T730 180' stroke='%23a0b9d4' fill='none'/%3E%3Cpath d='M680 125L785 125M773 118L785 125 773 132' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M500 240H810' stroke='%23a9b8c5' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw32"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='730' cy='125' r='42' fill='%23bad6e3'/%3E%3Cpath d='M730 55Q560 30 585 125T730 195M730 55Q900 30 875 125T730 195M730 70Q630 80 640 125T730 180M730 70Q830 80 820 125T730 180' stroke='%23a0b9d4' fill='none'/%3E%3Cpath d='M730 50L730 110M737 98L730 110 723 98' stroke='%2391b2c9' fill='none'/%3E%3Crect x='510' y='215' width='140' height='11' rx='3' fill='%23b0c3d8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw33"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Ccircle cx='695' cy='80' r='4' fill='%23bca18e'/%3E%3Ccircle cx='714' cy='103' r='5' fill='%23bca18e'/%3E%3Ccircle cx='733' cy='126' r='6' fill='%23bca18e'/%3E%3Ccircle cx='752' cy='102' r='4' fill='%23bca18e'/%3E%3Ccircle cx='709' cy='125' r='5' fill='%23bca18e'/%3E%3Ccircle cx='728' cy='101' r='6' fill='%23bca18e'/%3E%3Ccircle cx='747' cy='124' r='4' fill='%23bca18e'/%3E%3Ccircle cx='704' cy='100' r='5' fill='%23bca18e'/%3E%3Ccircle cx='723' cy='123' r='6' fill='%23bca18e'/%3E%3Ccircle cx='742' cy='99' r='4' fill='%23bca18e'/%3E%3Ccircle cx='699' cy='122' r='5' fill='%23bca18e'/%3E%3Ccircle cx='718' cy='98' r='6' fill='%23bca18e'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw34"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Ccircle cx='695' cy='80' r='4' fill='%23bca18e'/%3E%3Ccircle cx='714' cy='103' r='5' fill='%23bca18e'/%3E%3Ccircle cx='733' cy='126' r='6' fill='%23bca18e'/%3E%3Ccircle cx='752' cy='102' r='4' fill='%23bca18e'/%3E%3Ccircle cx='745' cy='85' r='22' fill='none'/%3E%3Cpath d='M723 85h44m-22-22v44' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw35"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Cpath d='M740 55q-30-13 20-13t25 5' stroke='%23d6a48c' fill='none'/%3E%3Crect x='545' y='210' width='25' height='15' rx='3' fill='%23d8c6ab'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw36"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Cpath d='M740 55q-30-23 20-23t25 15' stroke='%23d6a48c' fill='none'/%3E%3Crect x='545' y='195' width='25' height='30' rx='3' fill='%23d8bda3'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw37"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Cpath d='M740 55q-30-38 20-38t25 30' stroke='%23d6a48c' fill='none'/%3E%3Crect x='545' y='173' width='25' height='52' rx='3' fill='%23d4ae98'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw38"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Cpath d='M740 55q-30-12 20-12t25 4' stroke='%23d6a48c' fill='none'/%3E%3Ccircle cx='695' cy='80' r='4' fill='%23bca18e'/%3E%3Ccircle cx='714' cy='103' r='5' fill='%23bca18e'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw39"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Cpath d='M740 55q-30-19 20-19t25 11' stroke='%23d6a48c' fill='none'/%3E%3Ccircle cx='695' cy='80' r='4' fill='%23bca18e'/%3E%3Ccircle cx='714' cy='103' r='5' fill='%23bca18e'/%3E%3Ccircle cx='733' cy='126' r='6' fill='%23bca18e'/%3E%3Ccircle cx='752' cy='102' r='4' fill='%23bca18e'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw40"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Cpath d='M740 55q-30-26 20-26t25 18' stroke='%23d6a48c' fill='none'/%3E%3Ccircle cx='695' cy='80' r='4' fill='%23bca18e'/%3E%3Ccircle cx='714' cy='103' r='5' fill='%23bca18e'/%3E%3Ccircle cx='733' cy='126' r='6' fill='%23bca18e'/%3E%3Ccircle cx='752' cy='102' r='4' fill='%23bca18e'/%3E%3Ccircle cx='709' cy='125' r='5' fill='%23bca18e'/%3E%3Ccircle cx='728' cy='101' r='6' fill='%23bca18e'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sw41"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='725' cy='105' r='56' fill='%23edd5a8'/%3E%3Cpath d='M740 55q-30-34 20-34t25 26' stroke='%23d6a48c' fill='none'/%3E%3Ccircle cx='695' cy='80' r='4' fill='%23bca18e'/%3E%3Ccircle cx='714' cy='103' r='5' fill='%23bca18e'/%3E%3Ccircle cx='733' cy='126' r='6' fill='%23bca18e'/%3E%3Ccircle cx='752' cy='102' r='4' fill='%23bca18e'/%3E%3Ccircle cx='709' cy='125' r='5' fill='%23bca18e'/%3E%3Ccircle cx='728' cy='101' r='6' fill='%23bca18e'/%3E%3Ccircle cx='747' cy='124' r='4' fill='%23bca18e'/%3E%3Ccircle cx='704' cy='100' r='5' fill='%23bca18e'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr01"]:before,.official-hero[data-background="pwr02"]:before,.official-hero[data-background="pwr03"]:before,.official-hero[data-background="pwr04"]:before,.official-hero[data-background="pwr05"]:before,.official-hero[data-background="pwr06"]:before,.official-hero[data-background="pwr07"]:before,.official-hero[data-background="pwr08"]:before,.official-hero[data-background="pwr09"]:before,.official-hero[data-background="pwr10"]:before,.official-hero[data-background="pwr11"]:before,.official-hero[data-background="pwr12"]:before,.official-hero[data-background="pwr13"]:before,.official-hero[data-background="pwr14"]:before,.official-hero[data-background="pwr15"]:before,.official-hero[data-background="pwr16"]:before,.official-hero[data-background="pwr17"]:before,.official-hero[data-background="pwr18"]:before,.official-hero[data-background="pwr19"]:before,.official-hero[data-background="pwr20"]:before,.official-hero[data-background="pwr21"]:before,.official-hero[data-background="pwr22"]:before,.official-hero[data-background="pwr23"]:before,.official-hero[data-background="pwr24"]:before,.official-hero[data-background="pwr25"]:before,.official-hero[data-background="pwr26"]:before,.official-hero[data-background="pwr27"]:before,.official-hero[data-background="pwr28"]:before,.official-hero[data-background="pwr29"]:before,.official-hero[data-background="pwr30"]:before,.official-hero[data-background="pwr31"]:before,.official-hero[data-background="pwr32"]:before,.official-hero[data-background="pwr33"]:before,.official-hero[data-background="pwr34"]:before,.official-hero[data-background="pwr35"]:before,.official-hero[data-background="ghg01"]:before,.official-hero[data-background="ghg02"]:before,.official-hero[data-background="ghg03"]:before,.official-hero[data-background="ghg04"]:before,.official-hero[data-background="ghg05"]:before,.official-hero[data-background="ghg06"]:before,.official-hero[data-background="ghg07"]:before,.official-hero[data-background="ghg08"]:before,.official-hero[data-background="agr01"]:before,.official-hero[data-background="agr02"]:before,.official-hero[data-background="agr03"]:before,.official-hero[data-background="agr04"]:before,.official-hero[data-background="agr05"]:before,.official-hero[data-background="agr06"]:before,.official-hero[data-background="agr07"]:before,.official-hero[data-background="agr08"]:before,.official-hero[data-background="agr09"]:before,.official-hero[data-background="agr10"]:before,.official-hero[data-background="agr11"]:before,.official-hero[data-background="agr12"]:before,.official-hero[data-background="agr13"]:before,.official-hero[data-background="agr14"]:before,.official-hero[data-background="agr15"]:before,.official-hero[data-background="wat01"]:before,.official-hero[data-background="wat02"]:before,.official-hero[data-background="wat03"]:before,.official-hero[data-background="wat04"]:before,.official-hero[data-background="wat05"]:before,.official-hero[data-background="wat06"]:before,.official-hero[data-background="wat07"]:before,.official-hero[data-background="wat08"]:before,.official-hero[data-background="wat09"]:before,.official-hero[data-background="wat10"]:before,.official-hero[data-background="wat11"]:before,.official-hero[data-background="wat12"]:before,.official-hero[data-background="ind01"]:before,.official-hero[data-background="ind02"]:before,.official-hero[data-background="ind03"]:before,.official-hero[data-background="ind04"]:before,.official-hero[data-background="ind05"]:before,.official-hero[data-background="ind06"]:before,.official-hero[data-background="ind07"]:before,.official-hero[data-background="ind08"]:before,.official-hero[data-background="ind09"]:before,.official-hero[data-background="ind10"]:before,.official-hero[data-background="ind11"]:before,.official-hero[data-background="ind12"]:before,.official-hero[data-background="env01"]:before,.official-hero[data-background="env02"]:before,.official-hero[data-background="env03"]:before,.official-hero[data-background="env04"]:before,.official-hero[data-background="env05"]:before,.official-hero[data-background="env06"]:before,.official-hero[data-background="env07"]:before,.official-hero[data-background="env08"]:before,.official-hero[data-background="env09"]:before,.official-hero[data-background="env10"]:before,.official-hero[data-background="res01"]:before,.official-hero[data-background="res02"]:before,.official-hero[data-background="res03"]:before,.official-hero[data-background="res04"]:before,.official-hero[data-background="res05"]:before,.official-hero[data-background="res06"]:before,.official-hero[data-background="res07"]:before,.official-hero[data-background="res08"]:before,.official-hero[data-background="res09"]:before,.official-hero[data-background="res10"]:before,.official-hero[data-background="bio01"]:before,.official-hero[data-background="bio02"]:before,.official-hero[data-background="bio03"]:before,.official-hero[data-background="bio04"]:before,.official-hero[data-background="bio05"]:before,.official-hero[data-background="bio06"]:before,.official-hero[data-background="bio07"]:before,.official-hero[data-background="bio08"]:before,.official-hero[data-background="bio09"]:before,.official-hero[data-background="bio10"]:before,.official-hero[data-background="bio11"]:before,.official-hero[data-background="bio12"]:before,.official-hero[data-background="bio13"]:before,.official-hero[data-background="bio14"]:before,.official-hero[data-background="bio15"]:before,.official-hero[data-background="glb01"]:before,.official-hero[data-background="glb02"]:before,.official-hero[data-background="glb03"]:before,.official-hero[data-background="glb04"]:before,.official-hero[data-background="glb05"]:before,.official-hero[data-background="glb06"]:before,.official-hero[data-background="glb07"]:before,.official-hero[data-background="glb08"]:before,.official-hero[data-background="clm01"]:before,.official-hero[data-background="clm02"]:before,.official-hero[data-background="clm03"]:before,.official-hero[data-background="clm04"]:before{background-position:right top;background-repeat:no-repeat;background-size:100% auto}.official-hero[data-background="pwr01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M640 240l45-156 45 156M655 190h60m-51-32h42m-34-32h26M630 120h110M645 145h80M645 120l75 120m0-120-75 120' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M700 100l-32 62h29l-12 45 52-73h-32l16-34Z' stroke='none' fill='%23e3c594'/%3E%3Cpath d='M505 215q65-30 105-12t95-45 100-33' stroke='%239bb5ca' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M640 240l45-156 45 156M655 190h60m-51-32h42m-34-32h26M630 120h110M645 145h80M645 120l75 120m0-120-75 120' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M510 230h60l25-35 30 35h25l40-65 30 65h85' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M640 240l45-156 45 156M655 190h60m-51-32h42m-34-32h26M630 120h110M645 145h80M645 120l75 120m0-120-75 120' stroke='%2391b2c9' fill='none'/%3E%3Crect x='540' y='211' width='26' height='19' rx='3' fill='%23c6dce8'/%3E%3Crect x='585' y='192' width='26' height='38' rx='3' fill='%23c6dce8'/%3E%3Crect x='630' y='173' width='26' height='57' rx='3' fill='%23c6dce8'/%3E%3Crect x='675' y='211' width='26' height='19' rx='3' fill='%23c6dce8'/%3E%3Crect x='720' y='192' width='26' height='38' rx='3' fill='%23c6dce8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M640 240l45-156 45 156M655 190h60m-51-32h42m-34-32h26M630 120h110M645 145h80M645 120l75 120m0-120-75 120' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M510 220q70-75 140-35t155-38' stroke='%23b6bccd' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M640 240l45-156 45 156M655 190h60m-51-32h42m-34-32h26M630 120h110M645 145h80M645 120l75 120m0-120-75 120' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M535 230v-83l60-34v34l60-34v34l60-34v117Z' stroke='none' fill='%23c6d7df'/%3E%3Crect x='735' y='82' width='28' height='148' rx='3' fill='%23c6dce8'/%3E%3Crect x='565' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='617' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='669' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='140' r='66' fill='%23dfe9ef'/%3E%3Cpath d='M652 170a56 56 0 1 1 96 0M700 140l32-35' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='700' cy='140' r='7' fill='%23a6c5d8'/%3E%3Cpath d='M780 120l-32 62h29l-12 45 52-73h-32l16-34Z' stroke='none' fill='%23e3c594'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='140' r='66' fill='%23dfe9ef'/%3E%3Cpath d='M652 170a56 56 0 1 1 96 0M700 140l32-35' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='700' cy='140' r='7' fill='%23a6c5d8'/%3E%3Cpath d='M540 220h92m-92 10h120' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M560 190l45-77h167l-45 77Z' stroke='none' fill='%23a5bfd3'/%3E%3Cpath d='M580 156h168m-112-43-45 77m105-77-45 77' stroke='%23e0ebf2' fill='none'/%3E%3Cpath d='M650 190v40m70-40v40' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='740' cy='65' r='30' fill='%23ead3a2'/%3E%3Cpath d='M740 22v-10m0 96v10m-43-53h-10m96 0h10' stroke='%23d6bc8b' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M695 230V108m0 0-57-43m57 43 67-28m-67 28-9 76' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='695' cy='108' r='10' fill='%23a6c5d8'/%3E%3Cpath d='M490 235q40-18 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 165h154l40-70h45l-25 145H510Z' stroke='none' fill='%23c8d9e4'/%3E%3Cpath d='M664 165l40-70h45l-25 145' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M490 140q40-18 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M750 210L800 210M789 203L800 210 789 217' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr11"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M535 230v-83l60-34v34l60-34v34l60-34v117Z' stroke='none' fill='%23c6d7df'/%3E%3Crect x='735' y='82' width='28' height='148' rx='3' fill='%23c6dce8'/%3E%3Crect x='565' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='617' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='669' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Cpath d='M690 40q25 30 4 45 24-12 27-31 45 73-31 83-65-7-35-57 2 22 19 17-20-27 16-57Z' stroke='none' fill='%23d7b09b'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr12"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M535 230v-83l60-34v34l60-34v34l60-34v117Z' stroke='none' fill='%23c6d7df'/%3E%3Crect x='735' y='82' width='28' height='148' rx='3' fill='%23c6dce8'/%3E%3Crect x='565' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='617' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='669' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Ccircle cx='700' cy='135' r='12' fill='%23b3b3ce'/%3E%3Cellipse cx='700' cy='135' rx='67' ry='24' transform='rotate(0 700 135)' fill='none' stroke='%23aab7cd'/%3E%3Cellipse cx='700' cy='135' rx='67' ry='24' transform='rotate(60 700 135)' fill='none' stroke='%23aab7cd'/%3E%3Cellipse cx='700' cy='135' rx='67' ry='24' transform='rotate(120 700 135)' fill='none' stroke='%23aab7cd'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr13"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M535 230v-83l60-34v34l60-34v34l60-34v117Z' stroke='none' fill='%23c6d7df'/%3E%3Crect x='735' y='82' width='28' height='148' rx='3' fill='%23c6dce8'/%3E%3Crect x='565' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='617' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='669' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Cpath d='M680 98q-75-60 20-84 25 60-20 84Z' stroke='none' fill='%23b4cbae'/%3E%3Cpath d='M660 125l45-105' stroke='%2393b397' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr14"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 165h154l40-70h45l-25 145H510Z' stroke='none' fill='%23c8d9e4'/%3E%3Cpath d='M664 165l40-70h45l-25 145' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M490 140q40-18 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M755 90L755 195M762 184L755 195 748 184' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr15"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 165h154l40-70h45l-25 145H510Z' stroke='none' fill='%23c8d9e4'/%3E%3Cpath d='M664 165l40-70h45l-25 145' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M490 140q40-18 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M755 210L755 105M748 116L755 105 762 116' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr16"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='575' y='106' width='178' height='88' rx='3' fill='%23c3d8df'/%3E%3Crect x='753' y='130' width='13' height='40' rx='3' fill='%23c6dce8'/%3E%3Crect x='585' y='116' width='98' height='68' rx='3' fill='%23afc9b2'/%3E%3Cpath d='M607 150h29m-14-14v28M711 150h25' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M600 225L730 225M719 218L730 225 719 232' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M730 246L600 246M611 253L600 246 611 239' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr17"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M640 240l45-156 45 156M655 190h60m-51-32h42m-34-32h26M630 120h110M645 145h80M645 120l75 120m0-120-75 120' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M520 205L625 205M614 198L625 205 614 212' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M810 205L745 205M756 212L745 205 756 198' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr18"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M560 190l45-77h167l-45 77Z' stroke='none' fill='%23a5bfd3'/%3E%3Cpath d='M580 156h168m-112-43-45 77m105-77-45 77' stroke='%23e0ebf2' fill='none'/%3E%3Cpath d='M650 190v40m70-40v40' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M695 230V108m0 0-57-43m57 43 67-28m-67 28-9 76' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='695' cy='108' r='10' fill='%23a6c5d8'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr19"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M640 240l45-156 45 156M655 190h60m-51-32h42m-34-32h26M630 120h110M645 145h80M645 120l75 120m0-120-75 120' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='760' cy='120' r='40' fill='%23e1cfab'/%3E%3Cpath d='M772 104h-20q-14 0-14 12t14 12h12q14 0 14 12t-14 12h-20M760 95v60' stroke='%23b9a681' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr20"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='76' fill='%23dce7ee'/%3E%3Cpath d='M624 130h152M700 54q-68 76 0 152m0-152q68 76 0 152M634 94h132M634 166h132' stroke='%23a7c1d2' fill='none'/%3E%3Ccircle cx='765' cy='120' r='40' fill='%23e1cfab'/%3E%3Cpath d='M777 104h-20q-14 0-14 12t14 12h12q14 0 14 12t-14 12h-20M765 95v60' stroke='%23b9a681' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr21"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M700 130q-75-60 20-84 25 60-20 84Z' stroke='none' fill='%23b4cbae'/%3E%3Cpath d='M680 157l45-105' stroke='%2393b397' fill='none'/%3E%3Cpath d='M770 110l-32 62h29l-12 45 52-73h-32l16-34Z' stroke='none' fill='%23e3c594'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr22"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M580 160l96-70 96 70v72H580Z' stroke='none' fill='%23d2dee5'/%3E%3Cpath d='M580 160l96-70 96 70M657 232v-50h38v50' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M730 110l-32 62h29l-12 45 52-73h-32l16-34Z' stroke='none' fill='%23e3c594'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr23"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M535 230v-83l60-34v34l60-34v34l60-34v117Z' stroke='none' fill='%23c6d7df'/%3E%3Crect x='735' y='82' width='28' height='148' rx='3' fill='%23c6dce8'/%3E%3Crect x='565' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='617' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='669' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Cpath d='M642 125l18-60 63-20 38 51-21 42Z' stroke='%23b1b9bf' fill='%23c6c9c8'/%3E%3Cpath d='M660 65l40 57 23-77' stroke='%23e1e5e6' fill='none'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr24"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M535 230v-83l60-34v34l60-34v34l60-34v117Z' stroke='none' fill='%23c6d7df'/%3E%3Crect x='735' y='82' width='28' height='148' rx='3' fill='%23c6dce8'/%3E%3Crect x='565' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='617' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='669' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Cpath d='M720 57q25 30 4 45 24-12 27-31 45 73-31 83-65-7-35-57 2 22 19 17-20-27 16-57Z' stroke='none' fill='%23d7b09b'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr25"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='135' r='12' fill='%23b3b3ce'/%3E%3Cellipse cx='700' cy='135' rx='67' ry='24' transform='rotate(0 700 135)' fill='none' stroke='%23aab7cd'/%3E%3Cellipse cx='700' cy='135' rx='67' ry='24' transform='rotate(60 700 135)' fill='none' stroke='%23aab7cd'/%3E%3Cellipse cx='700' cy='135' rx='67' ry='24' transform='rotate(120 700 135)' fill='none' stroke='%23aab7cd'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr26"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 165h154l40-70h45l-25 145H510Z' stroke='none' fill='%23c8d9e4'/%3E%3Cpath d='M664 165l40-70h45l-25 145' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M490 140q40-18 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr27"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M695 230V108m0 0-57-43m57 43 67-28m-67 28-9 76' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='695' cy='108' r='10' fill='%23a6c5d8'/%3E%3Cpath d='M560 190l45-77h167l-45 77Z' stroke='none' fill='%23a5bfd3'/%3E%3Cpath d='M580 156h168m-112-43-45 77m105-77-45 77' stroke='%23e0ebf2' fill='none'/%3E%3Cpath d='M650 190v40m70-40v40' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr28"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M640 240l45-156 45 156M655 190h60m-51-32h42m-34-32h26M630 120h110M645 145h80M645 120l75 120m0-120-75 120' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M520 215h135m80 0h70' stroke='%23c5afaa' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr29"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='650' cy='100' r='17' fill='%23b4cbd8'/%3E%3Cpath d='M650 118v60m-24-38h48m-24 38-25 42m25-42 25 42' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M760 100l-32 62h29l-12 45 52-73h-32l16-34Z' stroke='none' fill='%23e3c594'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr30"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M535 230v-83l60-34v34l60-34v34l60-34v117Z' stroke='none' fill='%23c6d7df'/%3E%3Crect x='735' y='82' width='28' height='148' rx='3' fill='%23c6dce8'/%3E%3Crect x='565' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='617' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='669' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Cpath d='M760 100l-32 62h29l-12 45 52-73h-32l16-34Z' stroke='none' fill='%23e3c594'/%3E%3Crect x='540' y='211' width='26' height='19' rx='3' fill='%23c6dce8'/%3E%3Crect x='585' y='192' width='26' height='38' rx='3' fill='%23c6dce8'/%3E%3Crect x='630' y='173' width='26' height='57' rx='3' fill='%23c6dce8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr31"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M640 232V80h62v152M625 80h92M625 232h92M640 118h62M640 194h62' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M755 103q-56 70 0 80 56-10 0-80Z' stroke='none' fill='%23a8cce1'/%3E%3Cpath d='M760 62q25 30 4 45 24-12 27-31 45 73-31 83-65-7-35-57 2 22 19 17-20-27 16-57Z' stroke='none' fill='%23d7b09b'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr32"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 185h285l-32 45H560Z' stroke='none' fill='%23b9cfdd'/%3E%3Crect x='640' y='145' width='106' height='40' rx='3' fill='%23c6dce8'/%3E%3Crect x='715' y='115' width='22' height='30' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M490 245q40-18 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M760 75l-32 62h29l-12 45 52-73h-32l16-34Z' stroke='none' fill='%23e3c594'/%3E%3Cpath d='M570 95L680 95M669 88L680 95 669 102' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr33"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M580 160l96-70 96 70v72H580Z' stroke='none' fill='%23d2dee5'/%3E%3Cpath d='M580 160l96-70 96 70M657 232v-50h38v50' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M630 190h110m-95 0v-12h80v12' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M680 102q25 30 4 45 24-12 27-31 45 73-31 83-65-7-35-57 2 22 19 17-20-27 16-57Z' stroke='none' fill='%23d7b09b'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr34"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M695 230V108m0 0-57-43m57 43 67-28m-67 28-9 76' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='695' cy='108' r='10' fill='%23a6c5d8'/%3E%3Ccircle cx='770' cy='72' r='30' fill='%23ead3a2'/%3E%3Cpath d='M770 29v-10m0 96v10m-43-53h-10m96 0h10' stroke='%23d6bc8b' fill='none'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="pwr35"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='620' cy='100' r='17' fill='%23b4cbd8'/%3E%3Cpath d='M620 118v60m-24-38h48m-24 38-25 42m25-42 25 42' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M640 232V80h62v152M625 80h92M625 232h92M640 118h62M640 194h62' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M755 103q-56 70 0 80 56-10 0-80Z' stroke='none' fill='%23a8cce1'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ghg01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M650 130L705 130' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L760 130' stroke='%23a9bac8' fill='none'/%3E%3Ccircle cx='650' cy='130' r='15' fill='%23d4b29f'/%3E%3Ccircle cx='705' cy='130' r='12' fill='%23aebbc4'/%3E%3Ccircle cx='760' cy='130' r='12' fill='%23d4b29f'/%3E%3Cpath d='M510 230h295' stroke='%23b2c4cf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ghg02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M705 130L660 88' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L750 88' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L660 172' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L750 172' stroke='%23a9bac8' fill='none'/%3E%3Ccircle cx='705' cy='130' r='15' fill='%23b9b4cc'/%3E%3Ccircle cx='660' cy='88' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='750' cy='88' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='660' cy='172' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='750' cy='172' r='12' fill='%23c6d8da'/%3E%3Cpath d='M510 230h295' stroke='%23b2c4cf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ghg03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M650 130L705 130' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L760 130' stroke='%23a9bac8' fill='none'/%3E%3Ccircle cx='650' cy='130' r='15' fill='%23b7bfd8'/%3E%3Ccircle cx='705' cy='130' r='12' fill='%23b7bfd8'/%3E%3Ccircle cx='760' cy='130' r='12' fill='%23d4b29f'/%3E%3Cpath d='M510 230h295' stroke='%23b2c4cf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ghg04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M705 130L650 130' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L760 130' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L705 75' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L705 185' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L668 93' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L742 167' stroke='%23a9bac8' fill='none'/%3E%3Ccircle cx='705' cy='130' r='15' fill='%23b9b4cc'/%3E%3Ccircle cx='650' cy='130' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='760' cy='130' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='705' cy='75' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='705' cy='185' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='668' cy='93' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='742' cy='167' r='12' fill='%23c6d8da'/%3E%3Cpath d='M510 230h295' stroke='%23b2c4cf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ghg05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M650 130L705 130' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L760 130' stroke='%23a9bac8' fill='none'/%3E%3Ccircle cx='650' cy='130' r='15' fill='%23d4b29f'/%3E%3Ccircle cx='705' cy='130' r='12' fill='%23aebbc4'/%3E%3Ccircle cx='760' cy='130' r='12' fill='%23d4b29f'/%3E%3Cpath d='M505 215q65-30 105-12t95-45 100-33' stroke='%239bb5ca' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ghg06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M705 130L660 88' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L750 88' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L660 172' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L750 172' stroke='%23a9bac8' fill='none'/%3E%3Ccircle cx='705' cy='130' r='15' fill='%23b9b4cc'/%3E%3Ccircle cx='660' cy='88' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='750' cy='88' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='660' cy='172' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='750' cy='172' r='12' fill='%23c6d8da'/%3E%3Cpath d='M505 215q65-30 105-12t95-45 100-33' stroke='%239bb5ca' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ghg07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M650 130L705 130' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L760 130' stroke='%23a9bac8' fill='none'/%3E%3Ccircle cx='650' cy='130' r='15' fill='%23b7bfd8'/%3E%3Ccircle cx='705' cy='130' r='12' fill='%23b7bfd8'/%3E%3Ccircle cx='760' cy='130' r='12' fill='%23d4b29f'/%3E%3Cpath d='M505 215q65-30 105-12t95-45 100-33' stroke='%239bb5ca' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ghg08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M705 130L650 130' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L760 130' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L705 75' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L705 185' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L668 93' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L742 167' stroke='%23a9bac8' fill='none'/%3E%3Ccircle cx='705' cy='130' r='15' fill='%23b9b4cc'/%3E%3Ccircle cx='650' cy='130' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='760' cy='130' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='705' cy='75' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='705' cy='185' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='668' cy='93' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='742' cy='167' r='12' fill='%23c6d8da'/%3E%3Cpath d='M505 215q65-30 105-12t95-45 100-33' stroke='%239bb5ca' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="agr01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 95l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M570 211v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M645 75l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M645 191v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M720 95l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M720 211v29' stroke='%23aab7a6' fill='none'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="agr02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 235l65-80h180l65 80Z' stroke='none' fill='%23d4dfc3'/%3E%3Cpath d='M575 235l40-80m30 80v-80m60 80-25-80m95 80-55-80' stroke='%23a9bea1' fill='none'/%3E%3Cpath d='M570 95l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M570 211v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M645 75l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M645 191v29' stroke='%23aab7a6' fill='none'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="agr03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 235l65-80h180l65 80Z' stroke='none' fill='%23d4dfc3'/%3E%3Cpath d='M575 235l40-80m30 80v-80m60 80-25-80m95 80-55-80' stroke='%23a9bea1' fill='none'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="agr04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 235l65-80h180l65 80Z' stroke='none' fill='%23d4dfc3'/%3E%3Cpath d='M575 235l40-80m30 80v-80m60 80-25-80m95 80-55-80' stroke='%23a9bea1' fill='none'/%3E%3Cpath d='M710 228v-125m0 40q-35-10-30-30 25 2 30 30m0 28q35-10 30-30-25 2-30 30m0 27q-35-10-30-30 25 2 30 30' stroke='%23afbb92' fill='none'/%3E%3Crect x='540' y='211' width='26' height='19' rx='3' fill='%23c6dce8'/%3E%3Crect x='585' y='192' width='26' height='38' rx='3' fill='%23c6dce8'/%3E%3Crect x='630' y='173' width='26' height='57' rx='3' fill='%23c6dce8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="agr05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 235l65-80h180l65 80Z' stroke='none' fill='%23d4dfc3'/%3E%3Cpath d='M575 235l40-80m30 80v-80m60 80-25-80m95 80-55-80' stroke='%23a9bea1' fill='none'/%3E%3Cpath d='M750 58q-56 70 0 80 56-10 0-80Z' stroke='none' fill='%23a8cce1'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="agr06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 235l65-80h180l65 80Z' stroke='none' fill='%23d4dfc3'/%3E%3Cpath d='M575 235l40-80m30 80v-80m60 80-25-80m95 80-55-80' stroke='%23a9bea1' fill='none'/%3E%3Crect x='665' y='85' width='72' height='75' rx='3' fill='%23d8d7bd'/%3E%3Cpath d='M665 85l36-18 36 18M680 132h42' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="agr07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M630 208v-125m0 40q-35-10-30-30 25 2 30 30m0 28q35-10 30-30-25 2-30 30m0 27q-35-10-30-30 25 2 30 30' stroke='%23afbb92' fill='none'/%3E%3Cpath d='M700 105q55-65 110 0-55 65-110 0Zm0 0-32-27v54Z' stroke='none' fill='%23a9c7d8'/%3E%3Ccircle cx='790' cy='100' r='4' fill='%23879eaf'/%3E%3Crect x='540' y='211' width='26' height='19' rx='3' fill='%23c6dce8'/%3E%3Crect x='585' y='192' width='26' height='38' rx='3' fill='%23c6dce8'/%3E%3Crect x='630' y='173' width='26' height='57' rx='3' fill='%23c6dce8'/%3E%3Crect x='675' y='211' width='26' height='19' rx='3' fill='%23c6dce8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="agr08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 235l65-80h180l65 80Z' stroke='none' fill='%23d4dfc3'/%3E%3Cpath d='M575 235l40-80m30 80v-80m60 80-25-80m95 80-55-80' stroke='%23a9bea1' fill='none'/%3E%3Cpath d='M755 208v-125m0 40q-35-10-30-30 25 2 30 30m0 28q35-10 30-30-25 2-30 30m0 27q-35-10-30-30 25 2 30 30' stroke='%23afbb92' fill='none'/%3E%3Cpath d='M505 215q65-30 105-12t95-45 100-33' stroke='%239bb5ca' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="agr09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M565 135h145l25-28 35 12 18 45-42 10-22 51h-15v-53h-90v53h-15v-54h-39Z' stroke='none' fill='%23c6d4cf'/%3E%3Cpath d='M505 215q65-30 105-12t95-45 100-33' stroke='%239bb5ca' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="agr10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M600 208v-125m0 40q-35-10-30-30 25 2 30 30m0 28q35-10 30-30-25 2-30 30m0 27q-35-10-30-30 25 2 30 30' stroke='%23afbb92' fill='none'/%3E%3Cpath d='M690 198v-125m0 40q-35-10-30-30 25 2 30 30m0 28q35-10 30-30-25 2-30 30m0 27q-35-10-30-30 25 2 30 30' stroke='%23afbb92' fill='none'/%3E%3Cpath d='M780 218v-125m0 40q-35-10-30-30 25 2 30 30m0 28q35-10 30-30-25 2-30 30m0 27q-35-10-30-30 25 2 30 30' stroke='%23afbb92' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="agr11"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 185h285l-32 45H560Z' stroke='none' fill='%23b9cfdd'/%3E%3Crect x='640' y='145' width='106' height='40' rx='3' fill='%23c6dce8'/%3E%3Crect x='715' y='115' width='22' height='30' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M490 245q40-18 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M655 90q55-65 110 0-55 65-110 0Zm0 0-32-27v54Z' stroke='none' fill='%23a9c7d8'/%3E%3Ccircle cx='745' cy='85' r='4' fill='%23879eaf'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="agr12"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M595 145q55-65 110 0-55 65-110 0Zm0 0-32-27v54Z' stroke='none' fill='%23a9c7d8'/%3E%3Ccircle cx='685' cy='140' r='4' fill='%23879eaf'/%3E%3Cpath d='M700 180q55-65 110 0-55 65-110 0Zm0 0-32-27v54Z' stroke='none' fill='%23a9c7d8'/%3E%3Ccircle cx='790' cy='175' r='4' fill='%23879eaf'/%3E%3Cpath d='M560 90h245v146H560Z' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="agr13"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 235l65-80h180l65 80Z' stroke='none' fill='%23d4dfc3'/%3E%3Cpath d='M575 235l40-80m30 80v-80m60 80-25-80m95 80-55-80' stroke='%23a9bea1' fill='none'/%3E%3Cpath d='M510 245h310m-310-8v16m310-16v16' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="agr14"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 95l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M570 211v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M645 75l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M645 191v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M720 95l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M720 211v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M510 235l65-80h180l65 80Z' stroke='none' fill='%23d4dfc3'/%3E%3Cpath d='M575 235l40-80m30 80v-80m60 80-25-80m95 80-55-80' stroke='%23a9bea1' fill='none'/%3E%3Ccircle cx='785' cy='70' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M785 41v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="agr15"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M535 230v-83l60-34v34l60-34v34l60-34v117Z' stroke='none' fill='%23c6d7df'/%3E%3Crect x='735' y='82' width='28' height='148' rx='3' fill='%23c6dce8'/%3E%3Crect x='565' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='617' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='669' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='710' y='90' width='65' height='68' rx='3' fill='%23d7d8bf'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wat01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M525 120h140v72h100v-52h55' stroke='%2391b2c9' fill='none'/%3E%3Crect x='647' y='145' width='35' height='15' rx='3' fill='%23c6dce8'/%3E%3Crect x='744' y='166' width='38' height='15' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M780 153q-56 70 0 80 56-10 0-80Z' stroke='none' fill='%23a8cce1'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wat02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M700 78q-56 70 0 80 56-10 0-80Z' stroke='none' fill='%23a8cce1'/%3E%3Cpath d='M700 60l70 25v65q0 45-70 85-70-40-70-85V85Z' stroke='none' fill='%23c4d9ce'/%3E%3Cpath d='M670 145l22 22 39-47' stroke='%239dbda7' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wat03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M580 160l96-70 96 70v72H580Z' stroke='none' fill='%23d2dee5'/%3E%3Cpath d='M580 160l96-70 96 70M657 232v-50h38v50' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M655 150h70v32h-38v45m-22 0h44' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wat04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M525 120h140v72h100v-52h55' stroke='%2391b2c9' fill='none'/%3E%3Crect x='647' y='145' width='35' height='15' rx='3' fill='%23c6dce8'/%3E%3Crect x='744' y='166' width='38' height='15' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M700 60l70 25v65q0 45-70 85-70-40-70-85V85Z' stroke='none' fill='%23c4d9ce'/%3E%3Cpath d='M670 145l22 22 39-47' stroke='%239dbda7' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wat05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 235l65-80h180l65 80Z' stroke='none' fill='%23d4dfc3'/%3E%3Cpath d='M575 235l40-80m30 80v-80m60 80-25-80m95 80-55-80' stroke='%23a9bea1' fill='none'/%3E%3Cpath d='M760 58q-56 70 0 80 56-10 0-80Z' stroke='none' fill='%23a8cce1'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wat06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M580 160l96-70 96 70v72H580Z' stroke='none' fill='%23d2dee5'/%3E%3Cpath d='M580 160l96-70 96 70M657 232v-50h38v50' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M760 68q-56 70 0 80 56-10 0-80Z' stroke='none' fill='%23a8cce1'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wat07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M535 230v-83l60-34v34l60-34v34l60-34v117Z' stroke='none' fill='%23c6d7df'/%3E%3Crect x='735' y='82' width='28' height='148' rx='3' fill='%23c6dce8'/%3E%3Crect x='565' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='617' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='669' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Cpath d='M760 53q-56 70 0 80 56-10 0-80Z' stroke='none' fill='%23a8cce1'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wat08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M490 200q40-18 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='700' cy='140' r='66' fill='%23dfe9ef'/%3E%3Cpath d='M652 170a56 56 0 1 1 96 0M700 140l32-35' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='700' cy='140' r='7' fill='%23a6c5d8'/%3E%3Cpath d='M780 23q-56 70 0 80 56-10 0-80Z' stroke='none' fill='%23a8cce1'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wat09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M630 68q-56 70 0 80 56-10 0-80Z' stroke='none' fill='%23a8cce1'/%3E%3Ccircle cx='750' cy='145' r='40' fill='%23e1cfab'/%3E%3Cpath d='M762 129h-20q-14 0-14 12t14 12h12q14 0 14 12t-14 12h-20M750 120v60' stroke='%23b9a681' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wat10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='630' cy='95' r='17' fill='%23b4cbd8'/%3E%3Cpath d='M630 113v60m-24-38h48m-24 38-25 42m25-42 25 42' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M760 88q-56 70 0 80 56-10 0-80Z' stroke='none' fill='%23a8cce1'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wat11"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M490 125q40-18 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M490 175q40-18 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M490 225q40-18 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M780 33q-56 70 0 80 56-10 0-80Z' stroke='none' fill='%23a8cce1'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="wat12"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M490 200q40-18 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M525 120h140v72h100v-52h55' stroke='%2391b2c9' fill='none'/%3E%3Crect x='647' y='145' width='35' height='15' rx='3' fill='%23c6dce8'/%3E%3Crect x='744' y='166' width='38' height='15' rx='3' fill='%23c6dce8'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ind01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M535 230v-83l60-34v34l60-34v34l60-34v117Z' stroke='none' fill='%23c6d7df'/%3E%3Crect x='735' y='82' width='28' height='148' rx='3' fill='%23c6dce8'/%3E%3Crect x='565' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='617' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='669' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ind02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M535 230v-83l60-34v34l60-34v34l60-34v117Z' stroke='none' fill='%23c6d7df'/%3E%3Crect x='735' y='82' width='28' height='148' rx='3' fill='%23c6dce8'/%3E%3Crect x='565' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='617' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='669' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Cpath d='M550 120V58h170m-130 0v62m130-62v70' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ind03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M580 160l96-70 96 70v72H580Z' stroke='none' fill='%23d2dee5'/%3E%3Cpath d='M580 160l96-70 96 70M657 232v-50h38v50' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='740' cy='100' r='17' fill='%23b4cbd8'/%3E%3Cpath d='M740 118v60m-24-38h48m-24 38-25 42m25-42 25 42' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ind04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 235l65-80h180l65 80Z' stroke='none' fill='%23d4dfc3'/%3E%3Cpath d='M575 235l40-80m30 80v-80m60 80-25-80m95 80-55-80' stroke='%23a9bea1' fill='none'/%3E%3Cpath d='M695 100q55-65 110 0-55 65-110 0Zm0 0-32-27v54Z' stroke='none' fill='%23a9c7d8'/%3E%3Ccircle cx='785' cy='95' r='4' fill='%23879eaf'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ind05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M535 230v-83l60-34v34l60-34v34l60-34v117Z' stroke='none' fill='%23c6d7df'/%3E%3Crect x='735' y='82' width='28' height='148' rx='3' fill='%23c6dce8'/%3E%3Crect x='565' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='617' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='669' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='700' y='100' width='60' height='60' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M715 115h30v30h-30Z M700 110h-18m18 18h-18m18 18h-18m78-36h18m-18 18h18m-18 18h18' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ind06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M500 145l145-14 65-65 25 5-32 61 84 12 24 20-108-3 32 60-25 5-65-65-145-10Z' stroke='none' fill='%23bacfdd'/%3E%3Ccircle cx='730' cy='90' r='17' fill='%23b4cbd8'/%3E%3Cpath d='M730 108v60m-24-38h48m-24 38-25 42m25-42 25 42' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ind07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M500 145l145-14 65-65 25 5-32 61 84 12 24 20-108-3 32 60-25 5-65-65-145-10Z' stroke='none' fill='%23bacfdd'/%3E%3Crect x='700' y='180' width='70' height='46' rx='3' fill='%23c6dce8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ind08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 185h285l-32 45H560Z' stroke='none' fill='%23b9cfdd'/%3E%3Crect x='640' y='145' width='106' height='40' rx='3' fill='%23c6dce8'/%3E%3Crect x='715' y='115' width='22' height='30' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M490 245q40-18 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Crect x='570' y='145' width='62' height='38' rx='3' fill='%23b8cbd5'/%3E%3Crect x='642' y='145' width='62' height='38' rx='3' fill='%23c7d5ce'/%3E%3Crect x='714' y='145' width='62' height='38' rx='3' fill='%23d8c8b6'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ind09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M550 190v-65q0-15 15-15h210q20 0 20 20v60Z' stroke='none' fill='%23c5d6e2'/%3E%3Crect x='570' y='128' width='35' height='28' rx='3' fill='%23e6eef3'/%3E%3Crect x='622' y='128' width='35' height='28' rx='3' fill='%23e6eef3'/%3E%3Crect x='674' y='128' width='35' height='28' rx='3' fill='%23e6eef3'/%3E%3Crect x='726' y='128' width='35' height='28' rx='3' fill='%23e6eef3'/%3E%3Ccircle cx='600' cy='200' r='13' fill='%23a6c5d8'/%3E%3Ccircle cx='746' cy='200' r='13' fill='%23a6c5d8'/%3E%3Cpath d='M510 224h310m-270 10h240' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M520 242h300' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ind10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M550 190v-65q0-15 15-15h210q20 0 20 20v60Z' stroke='none' fill='%23c5d6e2'/%3E%3Crect x='570' y='128' width='35' height='28' rx='3' fill='%23e6eef3'/%3E%3Crect x='622' y='128' width='35' height='28' rx='3' fill='%23e6eef3'/%3E%3Crect x='674' y='128' width='35' height='28' rx='3' fill='%23e6eef3'/%3E%3Crect x='726' y='128' width='35' height='28' rx='3' fill='%23e6eef3'/%3E%3Ccircle cx='600' cy='200' r='13' fill='%23a6c5d8'/%3E%3Ccircle cx='746' cy='200' r='13' fill='%23a6c5d8'/%3E%3Cpath d='M510 224h310m-270 10h240' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='750' cy='55' r='17' fill='%23b4cbd8'/%3E%3Cpath d='M750 73v60m-24-38h48m-24 38-25 42m25-42 25 42' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ind11"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M550 190v-65q0-15 15-15h210q20 0 20 20v60Z' stroke='none' fill='%23c5d6e2'/%3E%3Crect x='570' y='128' width='35' height='28' rx='3' fill='%23e6eef3'/%3E%3Crect x='622' y='128' width='35' height='28' rx='3' fill='%23e6eef3'/%3E%3Crect x='674' y='128' width='35' height='28' rx='3' fill='%23e6eef3'/%3E%3Crect x='726' y='128' width='35' height='28' rx='3' fill='%23e6eef3'/%3E%3Ccircle cx='600' cy='200' r='13' fill='%23a6c5d8'/%3E%3Ccircle cx='746' cy='200' r='13' fill='%23a6c5d8'/%3E%3Cpath d='M510 224h310m-270 10h240' stroke='%2391b2c9' fill='none'/%3E%3Crect x='720' y='64' width='65' height='40' rx='3' fill='%23c6dce8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ind12"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M500 145l145-14 65-65 25 5-32 61 84 12 24 20-108-3 32 60-25 5-65-65-145-10Z' stroke='none' fill='%23bacfdd'/%3E%3Ccircle cx='765' cy='80' r='26' fill='%23e0eaf0'/%3E%3Cpath d='M765 63v17l12 8' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="env01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='675' cy='100' r='17' fill='%23b4cbd8'/%3E%3Cpath d='M675 118v60m-24-38h48m-24 38-25 42m25-42 25 42' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='555' cy='70' r='5' fill='%23bec5cc'/%3E%3Ccircle cx='592' cy='101' r='5' fill='%23bec5cc'/%3E%3Ccircle cx='629' cy='132' r='5' fill='%23bec5cc'/%3E%3Ccircle cx='666' cy='83' r='5' fill='%23bec5cc'/%3E%3Ccircle cx='703' cy='114' r='5' fill='%23bec5cc'/%3E%3Ccircle cx='740' cy='145' r='5' fill='%23bec5cc'/%3E%3Ccircle cx='777' cy='96' r='5' fill='%23bec5cc'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="env02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 95l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M570 211v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M645 75l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M645 191v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M720 95l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M720 211v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M700 60l70 25v65q0 45-70 85-70-40-70-85V85Z' stroke='none' fill='%23c4d9ce'/%3E%3Cpath d='M670 145l22 22 39-47' stroke='%239dbda7' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="env03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M645 145q55-65 110 0-55 65-110 0Zm0 0-32-27v54Z' stroke='none' fill='%23a9c7d8'/%3E%3Ccircle cx='735' cy='140' r='4' fill='%23879eaf'/%3E%3Cpath d='M700 60l70 25v65q0 45-70 85-70-40-70-85V85Z' stroke='none' fill='%23c4d9ce'/%3E%3Cpath d='M670 145l22 22 39-47' stroke='%239dbda7' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="env04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M650 130L705 130' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L760 130' stroke='%23a9bac8' fill='none'/%3E%3Ccircle cx='650' cy='130' r='15' fill='%23d4b29f'/%3E%3Ccircle cx='705' cy='130' r='12' fill='%23aebbc4'/%3E%3Ccircle cx='760' cy='130' r='12' fill='%23d4b29f'/%3E%3Ccircle cx='590' cy='90' r='17' fill='%23b4cbd8'/%3E%3Cpath d='M590 108v60m-24-38h48m-24 38-25 42m25-42 25 42' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="env05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M705 130L660 88' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L750 88' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L660 172' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L750 172' stroke='%23a9bac8' fill='none'/%3E%3Ccircle cx='705' cy='130' r='15' fill='%23b9b4cc'/%3E%3Ccircle cx='660' cy='88' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='750' cy='88' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='660' cy='172' r='12' fill='%23c6d8da'/%3E%3Ccircle cx='750' cy='172' r='12' fill='%23c6d8da'/%3E%3Cpath d='M535 230v-83l60-34v34l60-34v34l60-34v117Z' stroke='none' fill='%23c6d7df'/%3E%3Crect x='735' y='82' width='28' height='148' rx='3' fill='%23c6dce8'/%3E%3Crect x='565' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='617' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3Crect x='669' y='176' width='22' height='24' rx='3' fill='%23eef3f4'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="env06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M650 130L705 130' stroke='%23a9bac8' fill='none'/%3E%3Cpath d='M705 130L760 130' stroke='%23a9bac8' fill='none'/%3E%3Ccircle cx='650' cy='130' r='15' fill='%23b7bfd8'/%3E%3Ccircle cx='705' cy='130' r='12' fill='%23b7bfd8'/%3E%3Ccircle cx='760' cy='130' r='12' fill='%23d4b29f'/%3E%3Cpath d='M510 235l65-80h180l65 80Z' stroke='none' fill='%23d4dfc3'/%3E%3Cpath d='M575 235l40-80m30 80v-80m60 80-25-80m95 80-55-80' stroke='%23a9bea1' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="env07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M600 145q45-70 100 0 55-70 100 0q-50-35-100 20-50-55-100-20Z' stroke='none' fill='%23a7bdce'/%3E%3Cpath d='M700 60l70 25v65q0 45-70 85-70-40-70-85V85Z' stroke='none' fill='%23c4d9ce'/%3E%3Cpath d='M670 145l22 22 39-47' stroke='%239dbda7' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="env08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M700 60l70 25v65q0 45-70 85-70-40-70-85V85Z' stroke='none' fill='%23c4d9ce'/%3E%3Cpath d='M670 145l22 22 39-47' stroke='%239dbda7' fill='none'/%3E%3Cpath d='M620 164h104l30-27 40 20-30 25h-30l-10 44h-17v-45h-60v45h-17Z' stroke='none' fill='%23bdcbd0'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="env09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M645 145q55-65 110 0-55 65-110 0Zm0 0-32-27v54Z' stroke='none' fill='%23a9c7d8'/%3E%3Ccircle cx='735' cy='140' r='4' fill='%23879eaf'/%3E%3Cpath d='M510 230h295' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="env10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='680' cy='100' r='17' fill='%23b4cbd8'/%3E%3Cpath d='M680 118v60m-24-38h48m-24 38-25 42m25-42 25 42' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='700' cy='140' r='66' fill='%23dfe9ef'/%3E%3Cpath d='M652 170a56 56 0 1 1 96 0M700 140l32-35' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='700' cy='140' r='7' fill='%23a6c5d8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="res01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 95l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M570 211v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M645 75l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M645 191v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M707 180l18-60 63-20 38 51-21 42Z' stroke='%23b1b9bf' fill='%23c6c9c8'/%3E%3Cpath d='M725 120l40 57 23-77' stroke='%23e1e5e6' fill='none'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="res02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M640 232V80h62v152M625 80h92M625 232h92M640 118h62M640 194h62' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M755 103q-56 70 0 80 56-10 0-80Z' stroke='none' fill='%23a8cce1'/%3E%3Ccircle cx='780' cy='115' r='40' fill='%23e1cfab'/%3E%3Cpath d='M792 99h-20q-14 0-14 12t14 12h12q14 0 14 12t-14 12h-20M780 90v60' stroke='%23b9a681' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="res03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M525 120h140v72h100v-52h55' stroke='%2391b2c9' fill='none'/%3E%3Crect x='647' y='145' width='35' height='15' rx='3' fill='%23c6dce8'/%3E%3Crect x='744' y='166' width='38' height='15' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M745 72q25 30 4 45 24-12 27-31 45 73-31 83-65-7-35-57 2 22 19 17-20-27 16-57Z' stroke='none' fill='%23d7b09b'/%3E%3Ccircle cx='610' cy='90' r='40' fill='%23e1cfab'/%3E%3Cpath d='M622 74h-20q-14 0-14 12t14 12h12q14 0 14 12t-14 12h-20M610 65v60' stroke='%23b9a681' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="res04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M642 170l18-60 63-20 38 51-21 42Z' stroke='%23b1b9bf' fill='%23c6c9c8'/%3E%3Cpath d='M660 110l40 57 23-77' stroke='%23e1e5e6' fill='none'/%3E%3Ccircle cx='780' cy='100' r='40' fill='%23e1cfab'/%3E%3Cpath d='M792 84h-20q-14 0-14 12t14 12h12q14 0 14 12t-14 12h-20M780 75v60' stroke='%23b9a681' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="res05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M562 175l18-60 63-20 38 51-21 42Z' stroke='%23b1b9bf' fill='%23c6c9c8'/%3E%3Cpath d='M580 115l40 57 23-77' stroke='%23e1e5e6' fill='none'/%3E%3Cpath d='M692 205l18-60 63-20 38 51-21 42Z' stroke='%23b1b9bf' fill='%23c6c9c8'/%3E%3Cpath d='M710 145l40 57 23-77' stroke='%23e1e5e6' fill='none'/%3E%3Ccircle cx='765' cy='80' r='29' fill='%23d7e3ea'/%3E%3Cpath d='M765 51v29h29' stroke='%23a3b9c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="res06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 95l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M570 211v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M645 75l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M645 191v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M720 95l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M720 211v29' stroke='%23aab7a6' fill='none'/%3E%3Ccircle cx='780' cy='90' r='40' fill='%23e1cfab'/%3E%3Cpath d='M792 74h-20q-14 0-14 12t14 12h12q14 0 14 12t-14 12h-20M780 65v60' stroke='%23b9a681' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="res07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M642 170l18-60 63-20 38 51-21 42Z' stroke='%23b1b9bf' fill='%23c6c9c8'/%3E%3Cpath d='M660 110l40 57 23-77' stroke='%23e1e5e6' fill='none'/%3E%3Cpath d='M510 100l295 125' stroke='%23baaeb2' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="res08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M640 232V80h62v152M625 80h92M625 232h92M640 118h62M640 194h62' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M755 103q-56 70 0 80 56-10 0-80Z' stroke='none' fill='%23a8cce1'/%3E%3Cpath d='M780 85L780 195M787 184L780 195 773 184' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="res09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 95l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M570 211v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M645 75l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M645 191v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M730 205h75m-45 0v-55m-30 55 30-25 30 25' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="res10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='650' cy='100' r='40' fill='%23e1cfab'/%3E%3Cpath d='M662 84h-20q-14 0-14 12t14 12h12q14 0 14 12t-14 12h-20M650 75v60' stroke='%23b9a681' fill='none'/%3E%3Cpath d='M505 215q65-30 105-12t95-45 100-33' stroke='%239bb5ca' fill='none'/%3E%3Ccircle cx='780' cy='100' r='17' fill='%23b4cbd8'/%3E%3Cpath d='M780 118v60m-24-38h48m-24 38-25 42m25-42 25 42' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="bio01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='744' cy='105' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='727' cy='128' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='701' cy='119' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='701' cy='91' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='727' cy='82' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='720' cy='105' r='11' fill='%23e1c99a'/%3E%3Cpath d='M720 138v100' stroke='%23a5bd9f' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="bio02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='639' cy='115' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='622' cy='138' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='596' cy='129' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='596' cy='101' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='622' cy='92' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='615' cy='115' r='11' fill='%23e1c99a'/%3E%3Cpath d='M615 148v100' stroke='%23a5bd9f' fill='none'/%3E%3Ccircle cx='759' cy='85' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='742' cy='108' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='716' cy='99' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='716' cy='71' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='742' cy='62' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='735' cy='85' r='11' fill='%23e1c99a'/%3E%3Cpath d='M735 118v100' stroke='%23a5bd9f' fill='none'/%3E%3Ccircle cx='814' cy='175' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='797' cy='198' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='771' cy='189' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='771' cy='161' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='797' cy='152' r='17' fill='%23dcb4c5'/%3E%3Ccircle cx='790' cy='175' r='11' fill='%23e1c99a'/%3E%3Cpath d='M790 208v100' stroke='%23a5bd9f' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="bio03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M700 150q-75-60 20-84 25 60-20 84Z' stroke='none' fill='%23b4cbae'/%3E%3Cpath d='M680 177l45-105' stroke='%2393b397' fill='none'/%3E%3Cpath d='M570 150q80-100 120 30-50 75-120-30Z' stroke='none' fill='%23d7cc95'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="bio04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M700 70l25 48 45-8-18 39 35 30-60 12-27 46-23-46-60-12 35-30-18-39 45 8Z' stroke='none' fill='%23d6b2a6'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="bio05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M630 95q-75-60 20-84 25 60-20 84Z' stroke='none' fill='%23b4cbae'/%3E%3Cpath d='M610 122l45-105' stroke='%2393b397' fill='none'/%3E%3Cpath d='M750 180q-75-60 20-84 25 60-20 84Z' stroke='none' fill='%23b4cbae'/%3E%3Cpath d='M730 207l45-105' stroke='%2393b397' fill='none'/%3E%3Cpath d='M490 244h330' stroke='%23a6b8ac' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="bio06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 95l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M570 211v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M645 75l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M645 191v29' stroke='%23aab7a6' fill='none'/%3E%3Ccircle cx='710' cy='65' r='5' fill='%23d9c99b'/%3E%3Ccircle cx='728' cy='96' r='5' fill='%23d9c99b'/%3E%3Ccircle cx='746' cy='127' r='5' fill='%23d9c99b'/%3E%3Ccircle cx='764' cy='78' r='5' fill='%23d9c99b'/%3E%3Ccircle cx='782' cy='109' r='5' fill='%23d9c99b'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="bio07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 95l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M570 211v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M645 75l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M645 191v29' stroke='%23aab7a6' fill='none'/%3E%3Cpath d='M720 95l-41 73h25l-42 43h116l-42-43h25Z' stroke='none' fill='%23b4c9b3'/%3E%3Cpath d='M720 211v29' stroke='%23aab7a6' fill='none'/%3E%3Ccircle cx='740' cy='65' r='7' fill='%23d5c4a0'/%3E%3Ccircle cx='757' cy='83' r='7' fill='%23d5c4a0'/%3E%3Ccircle cx='774' cy='101' r='7' fill='%23d5c4a0'/%3E%3Ccircle cx='791' cy='119' r='7' fill='%23d5c4a0'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="bio08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='740' cy='65' r='30' fill='%23ead3a2'/%3E%3Cpath d='M740 22v-10m0 96v10m-43-53h-10m96 0h10' stroke='%23d6bc8b' fill='none'/%3E%3Crect x='540' y='211' width='26' height='19' rx='3' fill='%23c6dce8'/%3E%3Crect x='585' y='192' width='26' height='38' rx='3' fill='%23c6dce8'/%3E%3Crect x='630' y='173' width='26' height='57' rx='3' fill='%23c6dce8'/%3E%3Crect x='675' y='211' width='26' height='19' rx='3' fill='%23c6dce8'/%3E%3Crect x='720' y='192' width='26' height='38' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M505 215q65-30 105-12t95-45 100-33' stroke='%239bb5ca' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="bio09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='740' cy='65' r='30' fill='%23ead3a2'/%3E%3Cpath d='M740 22v-10m0 96v10m-43-53h-10m96 0h10' stroke='%23d6bc8b' fill='none'/%3E%3Cpath d='M650 170q-75-60 20-84 25 60-20 84Z' stroke='none' fill='%23b4cbae'/%3E%3Cpath d='M630 197l45-105' stroke='%2393b397' fill='none'/%3E%3Crect x='540' y='211' width='26' height='19' rx='3' fill='%23c6dce8'/%3E%3Crect x='585' y='192' width='26' height='38' rx='3' fill='%23c6dce8'/%3E%3Crect x='630' y='173' width='26' height='57' rx='3' fill='%23c6dce8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="bio10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M490 244h330' stroke='%23a6b8ac' fill='none'/%3E%3Cpath d='M620 145v80m-35-60 70 40m-70 0 70-40M745 175v50m-22-38 44 26m-44 0 44-26' stroke='%23b5d1e5' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="bio11"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='705' cy='140' r='24' fill='%23b8c4b2'/%3E%3Cpath d='M705 116q-80-70-68 35 38 50 68-11 30 61 68 11 12-105-68-35M705 116V98m-15-10 15 10 15-10' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M780 100q20 20 0 40m10-60q40 40 0 80' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="bio12"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M590 120q45-70 100 0 55-70 100 0q-50-35-100 20-50-55-100-20Z' stroke='none' fill='%23a7bdce'/%3E%3Cpath d='M570 220L775 180M763 175L775 180 766 189' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="bio13"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 120q45-70 100 0 55-70 100 0q-50-35-100 20-50-55-100-20Z' stroke='none' fill='%23a7bdce'/%3E%3Cpath d='M630 185q45-70 100 0 55-70 100 0q-50-35-100 20-50-55-100-20Z' stroke='none' fill='%23a7bdce'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="bio14"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='140' r='20' fill='%23b4c7b2'/%3E%3Cpath d='M700 120q-75-75-70-10 5 60 70 30 65 30 70-30 5-65-70 10M700 120V80m-15-15 15 15 15-15' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="bio15"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='570' y='75' width='210' height='160' rx='3' fill='%23dbe7e7'/%3E%3Cpath d='M595 115h160m-160 30h160m-160 30h100M745 210l50-110' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="glb01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='76' fill='%23dce7ee'/%3E%3Cpath d='M624 130h152M700 54q-68 76 0 152m0-152q68 76 0 152M634 94h132M634 166h132' stroke='%23a7c1d2' fill='none'/%3E%3Ccircle cx='785' cy='55' r='30' fill='%23ead3a2'/%3E%3Cpath d='M785 12v-10m0 96v10m-43-53h-10m96 0h10' stroke='%23d6bc8b' fill='none'/%3E%3Ccircle cx='658' cy='105' r='5' fill='%239fb5c7'/%3E%3Ccircle cx='685' cy='155' r='5' fill='%239fb5c7'/%3E%3Ccircle cx='712' cy='105' r='5' fill='%239fb5c7'/%3E%3Ccircle cx='739' cy='155' r='5' fill='%239fb5c7'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="glb02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='76' fill='%23dce7ee'/%3E%3Cpath d='M624 130h152M700 54q-68 76 0 152m0-152q68 76 0 152M634 94h132M634 166h132' stroke='%23a7c1d2' fill='none'/%3E%3Ccircle cx='785' cy='55' r='25' fill='%23b9cfe4'/%3E%3Ccircle cx='658' cy='105' r='5' fill='%239fb5c7'/%3E%3Ccircle cx='685' cy='155' r='5' fill='%239fb5c7'/%3E%3Ccircle cx='712' cy='105' r='5' fill='%239fb5c7'/%3E%3Ccircle cx='739' cy='155' r='5' fill='%239fb5c7'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="glb03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='76' fill='%23dce7ee'/%3E%3Cpath d='M624 130h152M700 54q-68 76 0 152m0-152q68 76 0 152M634 94h132M634 166h132' stroke='%23a7c1d2' fill='none'/%3E%3Ccircle cx='785' cy='55' r='30' fill='%23ead3a2'/%3E%3Cpath d='M785 12v-10m0 96v10m-43-53h-10m96 0h10' stroke='%23d6bc8b' fill='none'/%3E%3Cpath d='M650 80v100m25-120v140m50-140v140m25-120v100' stroke='%23bfd0dd' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="glb04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='76' fill='%23dce7ee'/%3E%3Cpath d='M624 130h152M700 54q-68 76 0 152m0-152q68 76 0 152M634 94h132M634 166h132' stroke='%23a7c1d2' fill='none'/%3E%3Ccircle cx='785' cy='55' r='25' fill='%23b9cfe4'/%3E%3Cpath d='M650 80v100m25-120v140m50-140v140m25-120v100' stroke='%23bfd0dd' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="glb05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='76' fill='%23dce7ee'/%3E%3Cpath d='M624 130h152M700 54q-68 76 0 152m0-152q68 76 0 152M634 94h132M634 166h132' stroke='%23a7c1d2' fill='none'/%3E%3Cpath d='M510 230h295' stroke='%23b2c4cf' fill='none'/%3E%3Cpath d='M650 80v100m25-120v140m50-140v140m25-120v100' stroke='%23bfd0dd' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="glb06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='76' fill='%23dce7ee'/%3E%3Cpath d='M624 130h152M700 54q-68 76 0 152m0-152q68 76 0 152M634 94h132M634 166h132' stroke='%23a7c1d2' fill='none'/%3E%3Ccircle cx='785' cy='55' r='30' fill='%23ead3a2'/%3E%3Cpath d='M785 12v-10m0 96v10m-43-53h-10m96 0h10' stroke='%23d6bc8b' fill='none'/%3E%3Cpath d='M645 95v60' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="glb07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='76' fill='%23dce7ee'/%3E%3Cpath d='M624 130h152M700 54q-68 76 0 152m0-152q68 76 0 152M634 94h132M634 166h132' stroke='%23a7c1d2' fill='none'/%3E%3Ccircle cx='785' cy='55' r='25' fill='%23b9cfe4'/%3E%3Cpath d='M685 95v60' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="glb08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='76' fill='%23dce7ee'/%3E%3Cpath d='M624 130h152M700 54q-68 76 0 152m0-152q68 76 0 152M634 94h132M634 166h132' stroke='%23a7c1d2' fill='none'/%3E%3Cpath d='M510 230h295' stroke='%23b2c4cf' fill='none'/%3E%3Cpath d='M725 95v60' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="clm01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='76' fill='%23dce7ee'/%3E%3Cpath d='M624 130h152M700 54q-68 76 0 152m0-152q68 76 0 152M634 94h132M634 166h132' stroke='%23a7c1d2' fill='none'/%3E%3Cpath d='M650 75q50-35 100 0m-100 15q50-35 100 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M650 105L750 105M739 98L750 105 739 112' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="clm02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='76' fill='%23dce7ee'/%3E%3Cpath d='M624 130h152M700 54q-68 76 0 152m0-152q68 76 0 152M634 94h132M634 166h132' stroke='%23a7c1d2' fill='none'/%3E%3Cpath d='M650 185q50 35 100 0m-100-15q50 35 100 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M650 160L750 160M739 153L750 160 739 167' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="clm03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='76' fill='%23dce7ee'/%3E%3Cpath d='M624 130h152M700 54q-68 76 0 152m0-152q68 76 0 152M634 94h132M634 166h132' stroke='%23a7c1d2' fill='none'/%3E%3Ccircle cx='680' cy='92' r='18' fill='%23d3b9b1'/%3E%3Ccircle cx='680' cy='165' r='18' fill='%23a8c5d9'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="clm04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='76' fill='%23dce7ee'/%3E%3Cpath d='M624 130h152M700 54q-68 76 0 152m0-152q68 76 0 152M634 94h132M634 166h132' stroke='%23a7c1d2' fill='none'/%3E%3Ccircle cx='650' cy='92' r='13' fill='%23d3b9b1'/%3E%3Ccircle cx='690' cy='135' r='13' fill='%23a8c5d9'/%3E%3Ccircle cx='740' cy='95' r='13' fill='%23d3b9b1'/%3E%3Ccircle cx='770' cy='155' r='13' fill='%23a8c5d9'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin01"]:before,.official-hero[data-background="fin02"]:before,.official-hero[data-background="fin03"]:before,.official-hero[data-background="fin04"]:before,.official-hero[data-background="fin05"]:before,.official-hero[data-background="fin06"]:before,.official-hero[data-background="fin07"]:before,.official-hero[data-background="fin08"]:before,.official-hero[data-background="fin09"]:before,.official-hero[data-background="fin10"]:before,.official-hero[data-background="fin11"]:before,.official-hero[data-background="fin12"]:before,.official-hero[data-background="fin13"]:before,.official-hero[data-background="fin14"]:before,.official-hero[data-background="fin15"]:before,.official-hero[data-background="fin16"]:before,.official-hero[data-background="fin17"]:before,.official-hero[data-background="fin18"]:before,.official-hero[data-background="fin19"]:before,.official-hero[data-background="fin20"]:before,.official-hero[data-background="fin21"]:before,.official-hero[data-background="fin22"]:before,.official-hero[data-background="fin23"]:before,.official-hero[data-background="fin24"]:before,.official-hero[data-background="fin25"]:before,.official-hero[data-background="fin26"]:before,.official-hero[data-background="fin27"]:before,.official-hero[data-background="fin28"]:before,.official-hero[data-background="fin29"]:before,.official-hero[data-background="fin30"]:before,.official-hero[data-background="fin31"]:before,.official-hero[data-background="fin32"]:before,.official-hero[data-background="fin33"]:before,.official-hero[data-background="fin34"]:before,.official-hero[data-background="fin35"]:before,.official-hero[data-background="fin36"]:before,.official-hero[data-background="fin37"]:before,.official-hero[data-background="fin38"]:before,.official-hero[data-background="fin39"]:before,.official-hero[data-background="fin40"]:before,.official-hero[data-background="fin41"]:before,.official-hero[data-background="fin42"]:before,.official-hero[data-background="fin43"]:before,.official-hero[data-background="fin44"]:before,.official-hero[data-background="fin45"]:before,.official-hero[data-background="fin46"]:before,.official-hero[data-background="fin47"]:before,.official-hero[data-background="fin48"]:before,.official-hero[data-background="fin49"]:before,.official-hero[data-background="fin50"]:before,.official-hero[data-background="fin51"]:before,.official-hero[data-background="fin52"]:before,.official-hero[data-background="fin53"]:before,.official-hero[data-background="fin54"]:before,.official-hero[data-background="fin55"]:before,.official-hero[data-background="fin56"]:before,.official-hero[data-background="fin57"]:before,.official-hero[data-background="fin58"]:before,.official-hero[data-background="fin59"]:before,.official-hero[data-background="fin60"]:before,.official-hero[data-background="fin61"]:before,.official-hero[data-background="fin62"]:before,.official-hero[data-background="fin63"]:before,.official-hero[data-background="fin64"]:before,.official-hero[data-background="fin65"]:before,.official-hero[data-background="fin66"]:before,.official-hero[data-background="fin67"]:before,.official-hero[data-background="fin68"]:before,.official-hero[data-background="fin69"]:before,.official-hero[data-background="fin70"]:before,.official-hero[data-background="fin71"]:before,.official-hero[data-background="fin72"]:before,.official-hero[data-background="fin73"]:before,.official-hero[data-background="fin74"]:before,.official-hero[data-background="fin75"]:before,.official-hero[data-background="fin76"]:before,.official-hero[data-background="fin77"]:before,.official-hero[data-background="fin78"]:before,.official-hero[data-background="fin79"]:before,.official-hero[data-background="fin80"]:before,.official-hero[data-background="fin81"]:before,.official-hero[data-background="fin82"]:before,.official-hero[data-background="fin83"]:before,.official-hero[data-background="fin84"]:before,.official-hero[data-background="fin85"]:before,.official-hero[data-background="fin86"]:before,.official-hero[data-background="fin87"]:before,.official-hero[data-background="fin88"]:before,.official-hero[data-background="fin89"]:before,.official-hero[data-background="fin90"]:before,.official-hero[data-background="fin91"]:before,.official-hero[data-background="fin92"]:before,.official-hero[data-background="fin93"]:before,.official-hero[data-background="fin94"]:before,.official-hero[data-background="fin95"]:before,.official-hero[data-background="fin96"]:before,.official-hero[data-background="fin97"]:before,.official-hero[data-background="fin98"]:before,.official-hero[data-background="fin99"]:before,.official-hero[data-background="fin100"]:before,.official-hero[data-background="fin101"]:before,.official-hero[data-background="soc01"]:before,.official-hero[data-background="soc02"]:before,.official-hero[data-background="soc03"]:before,.official-hero[data-background="soc04"]:before,.official-hero[data-background="soc05"]:before,.official-hero[data-background="soc06"]:before,.official-hero[data-background="soc07"]:before,.official-hero[data-background="soc08"]:before,.official-hero[data-background="soc09"]:before,.official-hero[data-background="soc10"]:before,.official-hero[data-background="soc11"]:before,.official-hero[data-background="soc12"]:before,.official-hero[data-background="soc13"]:before,.official-hero[data-background="soc14"]:before,.official-hero[data-background="soc15"]:before,.official-hero[data-background="soc16"]:before,.official-hero[data-background="soc17"]:before,.official-hero[data-background="soc18"]:before,.official-hero[data-background="soc19"]:before,.official-hero[data-background="soc20"]:before,.official-hero[data-background="soc21"]:before,.official-hero[data-background="soc22"]:before,.official-hero[data-background="soc23"]:before,.official-hero[data-background="soc24"]:before,.official-hero[data-background="soc25"]:before,.official-hero[data-background="soc26"]:before,.official-hero[data-background="soc27"]:before,.official-hero[data-background="soc28"]:before,.official-hero[data-background="soc29"]:before,.official-hero[data-background="soc30"]:before,.official-hero[data-background="soc31"]:before,.official-hero[data-background="soc32"]:before,.official-hero[data-background="soc33"]:before,.official-hero[data-background="soc34"]:before,.official-hero[data-background="soc35"]:before,.official-hero[data-background="soc36"]:before,.official-hero[data-background="soc37"]:before,.official-hero[data-background="soc38"]:before,.official-hero[data-background="soc39"]:before,.official-hero[data-background="soc40"]:before,.official-hero[data-background="soc41"]:before,.official-hero[data-background="soc42"]:before,.official-hero[data-background="soc43"]:before,.official-hero[data-background="soc44"]:before,.official-hero[data-background="soc45"]:before,.official-hero[data-background="soc46"]:before,.official-hero[data-background="soc47"]:before,.official-hero[data-background="lab01"]:before,.official-hero[data-background="lab02"]:before,.official-hero[data-background="lab03"]:before,.official-hero[data-background="lab04"]:before,.official-hero[data-background="lab05"]:before,.official-hero[data-background="lab06"]:before,.official-hero[data-background="lab07"]:before,.official-hero[data-background="lab08"]:before,.official-hero[data-background="lab09"]:before,.official-hero[data-background="lab10"]:before,.official-hero[data-background="edu01"]:before,.official-hero[data-background="edu02"]:before,.official-hero[data-background="edu03"]:before,.official-hero[data-background="edu04"]:before,.official-hero[data-background="edu05"]:before,.official-hero[data-background="edu06"]:before,.official-hero[data-background="sci01"]:before,.official-hero[data-background="sci02"]:before,.official-hero[data-background="sci03"]:before,.official-hero[data-background="sci04"]:before,.official-hero[data-background="sci05"]:before,.official-hero[data-background="sci06"]:before,.official-hero[data-background="sci07"]:before,.official-hero[data-background="ict01"]:before,.official-hero[data-background="ict02"]:before,.official-hero[data-background="ict03"]:before,.official-hero[data-background="ict04"]:before,.official-hero[data-background="trd01"]:before,.official-hero[data-background="trd02"]:before,.official-hero[data-background="trd03"]:before,.official-hero[data-background="trd04"]:before,.official-hero[data-background="trd05"]:before,.official-hero[data-background="trd06"]:before,.official-hero[data-background="trd07"]:before,.official-hero[data-background="trd08"]:before,.official-hero[data-background="trd09"]:before,.official-hero[data-background="urb01"]:before,.official-hero[data-background="urb02"]:before,.official-hero[data-background="urb03"]:before,.official-hero[data-background="urb04"]:before{background-position:right top;background-repeat:no-repeat;background-size:100% auto}.official-hero[data-background="fin01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 230h290M530 230V75' stroke='%23b8cbd8' fill='none'/%3E%3Cpath d='M540 203l52-30 44 15 52-60 45 25 58-50' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='695' y='68' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EN225%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 230h290M530 230V75' stroke='%23b8cbd8' fill='none'/%3E%3Cpath d='M540 203l52-30 44 15 52-60 45 25 58-50' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='695' y='68' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3ETOPIX%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 230h290M530 230V75' stroke='%23b8cbd8' fill='none'/%3E%3Cpath d='M540 203l52-30 44 15 52-60 45 25 58-50' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='695' y='68' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EG250%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 230h290M530 230V75' stroke='%23b8cbd8' fill='none'/%3E%3Cpath d='M540 203l52-30 44 15 52-60 45 25 58-50' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='695' y='68' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EDJIA%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 230h290M530 230V75' stroke='%23b8cbd8' fill='none'/%3E%3Cpath d='M540 203l52-30 44 15 52-60 45 25 58-50' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='695' y='68' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3ENASDAQ%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 230h290M530 230V75' stroke='%23b8cbd8' fill='none'/%3E%3Cpath d='M540 203l52-30 44 15 52-60 45 25 58-50' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='695' y='68' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3ES%26amp%3BP 500%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EUSD%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EEUR%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EEUR%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EUSD%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EGBP%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin11"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EBOND%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3EJP 10Y%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin12"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EBOND%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3EUS 10Y%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin13"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 200l36-20 28 39 44-102 35 82 34-120 31 115 42-35 45 15' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='740' y='65' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EVIX%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin14"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='650' y='75' width='86' height='154' rx='3' fill='%23c4ced4'/%3E%3Cpath d='M650 100h86m-86 100h86M693 116q-28 36 0 42 28-6 0-42Z' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='740' y='57' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3EWTI%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin15"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='650' y='75' width='86' height='154' rx='3' fill='%23c4ced4'/%3E%3Cpath d='M650 100h86m-86 100h86M693 116q-28 36 0 42 28-6 0-42Z' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='740' y='57' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3EBRENT%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin16"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M700 68q30 35 0 65 35-12 36-48 53 92-36 125-80-24-43-88 0 30 20 25-22-44 23-79Z' stroke='none' fill='%23dbb5a0'/%3E%3Ctext x='740' y='55' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3EHH%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin17"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='630' y='105' width='150' height='87' rx='3' fill='%23e5d3a5'/%3E%3Ctext x='705' y='156' font-family='sans-serif' text-anchor='middle' font-size='26' fill='%237e9db4' stroke='none'%3EAu%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin18"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='630' y='105' width='150' height='87' rx='3' fill='%23d8e0e5'/%3E%3Ctext x='705' y='156' font-family='sans-serif' text-anchor='middle' font-size='26' fill='%237e9db4' stroke='none'%3EAg%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin19"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='630' y='105' width='150' height='87' rx='3' fill='%23d8b6a6'/%3E%3Ctext x='705' y='156' font-family='sans-serif' text-anchor='middle' font-size='26' fill='%237e9db4' stroke='none'%3ECu%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin20"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='135' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='700' cy='135' r='29' fill='none'/%3E%3Ctext x='700' y='142' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EBTC%3C/text%3E%3Ctext x='780' y='205' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin21"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='135' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='700' cy='135' r='29' fill='none'/%3E%3Ctext x='700' y='142' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EETH%3C/text%3E%3Ctext x='780' y='205' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin22"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 230h290M530 230V75' stroke='%23b8cbd8' fill='none'/%3E%3Cpath d='M540 203l52-30 44 15 52-60 45 25 58-50' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='710' y='66' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3EN225 %CE%94%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin23"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EUSD%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='700' y='210' font-family='sans-serif' text-anchor='middle' font-size='24' fill='%237e9db4' stroke='none'%3E%CE%94%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin24"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3ERELEASE%3C/text%3E%3Ccircle cx='765' cy='75' r='28' fill='%23dce7ed'/%3E%3Cpath d='M765 58v17l13 7' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin25"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3ESTATISTICS%3C/text%3E%3Crect x='545' y='195' width='28' height='30' rx='3' fill='%23c6dce8'/%3E%3Crect x='588' y='173' width='28' height='52' rx='3' fill='%23c6dce8'/%3E%3Crect x='631' y='151' width='28' height='74' rx='3' fill='%23c6dce8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin26"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(590 95) scale(0.8)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Ccircle cx='745' cy='140' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='745' cy='140' r='29' fill='none'/%3E%3Ctext x='745' y='147' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EGDP%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin27"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 230h290M530 230V75' stroke='%23b8cbd8' fill='none'/%3E%3Cpath d='M540 203l52-30 44 15 52-60 45 25 58-50' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='710' y='67' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3EGDP %CE%94%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin28"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='660' y='108' width='112' height='98' rx='3' fill='%23cddbdc'/%3E%3Cpath d='M660 139h112M715 108v31' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='780' cy='90' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='780' cy='90' r='29' fill='none'/%3E%3Ctext x='780' y='97' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3ECPI%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin29"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 230h290M530 230V75' stroke='%23b8cbd8' fill='none'/%3E%3Cpath d='M540 203l52-30 44 15 52-60 45 25 58-50' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='700' y='65' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3EDEFLATOR%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin30"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 235v-90l65-38v38l65-38v38l65-38v128Z' stroke='none' fill='%23c8d9e0'/%3E%3Crect x='748' y='78' width='27' height='157' rx='3' fill='%23c6dce8'/%3E%3Ccircle cx='765' cy='78' r='30' fill='%23dce7ed'/%3E%3Cpath d='M765 48v30h30' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin31"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M550 110l120-65 120 65Z' stroke='none' fill='%23ccdce4'/%3E%3Cpath d='M550 229h240M560 215h220M578 112v103m45-103v103m45-103v103m45-103v103m45-103v103' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='780' cy='86' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='780' cy='86' r='29' fill='none'/%3E%3Ctext x='780' y='93' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3ES%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin32"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 181h285l-36 47H560Z' stroke='none' fill='%23b7cedc'/%3E%3Crect x='620' y='136' width='130' height='45' rx='3' fill='%23c6dce8'/%3E%3Crect x='700' y='102' width='27' height='34' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M500 247q40-14 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M580 85L760 85M749 78L760 85 749 92' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin33"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 181h285l-36 47H560Z' stroke='none' fill='%23b7cedc'/%3E%3Crect x='620' y='136' width='130' height='45' rx='3' fill='%23c6dce8'/%3E%3Crect x='700' y='102' width='27' height='34' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M500 247q40-14 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M760 85L580 85M591 92L580 85 591 78' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin34"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 181h285l-36 47H560Z' stroke='none' fill='%23b7cedc'/%3E%3Crect x='620' y='136' width='130' height='45' rx='3' fill='%23c6dce8'/%3E%3Crect x='700' y='102' width='27' height='34' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M500 247q40-14 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M580 77L760 77M749 70L760 77 749 84' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M760 100L580 100M591 107L580 100 591 93' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin35"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 235v-90l65-38v38l65-38v38l65-38v128Z' stroke='none' fill='%23c8d9e0'/%3E%3Crect x='748' y='78' width='27' height='157' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M550 85L680 85M669 78L680 85 669 92' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin36"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M676 70h46m-35 0v55l-48 83q-7 20 14 20h92q21 0 14-20l-48-83V70' stroke='none' fill='%23d6e6e9'/%3E%3Cpath d='M654 184h90l18 25q4 15-15 15h-94q-19 0-15-15Z' stroke='none' fill='%23b0cfd8'/%3E%3Ccircle cx='690' cy='195' r='5' fill='%23a6c5d8'/%3E%3Ccircle cx='765' cy='78' r='30' fill='%23dce7ed'/%3E%3Cpath d='M765 48v30h30' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin37"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='540' y='140' width='56' height='94' rx='3' fill='%23c6dce8'/%3E%3Crect x='606' y='95' width='62' height='139' rx='3' fill='%23c6dce8'/%3E%3Crect x='678' y='65' width='64' height='169' rx='3' fill='%23c6dce8'/%3E%3Crect x='752' y='125' width='55' height='109' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M550 160h35m-35 22h35m30-67h44m-44 25h44m30-55h45m-45 25h45m-45 25h45m30 10h30m-30 22h30' stroke='%23e7eef2' fill='none'/%3E%3Ctext x='720' y='50' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3EGDP%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin38"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M550 110l120-65 120 65Z' stroke='none' fill='%23ccdce4'/%3E%3Cpath d='M550 229h240M560 215h220M578 112v103m45-103v103m45-103v103m45-103v103m45-103v103' stroke='%2391b2c9' fill='none'/%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EDEBT%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin39"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M550 110l120-65 120 65Z' stroke='none' fill='%23ccdce4'/%3E%3Cpath d='M550 229h240M560 215h220M578 112v103m45-103v103m45-103v103m45-103v103m45-103v103' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='780' cy='85' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='780' cy='85' r='29' fill='none'/%3E%3Ctext x='780' y='92' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EAu%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin40"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 150l105-80 105 80v85H570Z' stroke='none' fill='%23d3e0e7'/%3E%3Cpath d='M570 150l105-80 105 80M655 235v-58h40v58' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='765' cy='90' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='765' cy='90' r='29' fill='none'/%3E%3Ctext x='765' y='97' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EC%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin41"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='540' y='140' width='56' height='94' rx='3' fill='%23c6dce8'/%3E%3Crect x='606' y='95' width='62' height='139' rx='3' fill='%23c6dce8'/%3E%3Crect x='678' y='65' width='64' height='169' rx='3' fill='%23c6dce8'/%3E%3Crect x='752' y='125' width='55' height='109' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M550 160h35m-35 22h35m30-67h44m-44 25h44m30-55h45m-45 25h45m-45 25h45m30 10h30m-30 22h30' stroke='%23e7eef2' fill='none'/%3E%3Ctext x='720' y='50' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3EGNI%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin42"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(590 95) scale(0.8)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Ccircle cx='745' cy='140' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='745' cy='140' r='29' fill='none'/%3E%3Ctext x='745' y='147' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EGNI%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin43"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(590 80) scale(0.7)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cpath d='M510 230h290M530 230V75' stroke='%23b8cbd8' fill='none'/%3E%3Cpath d='M540 203l52-30 44 15 52-60 45 25 58-50' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='730' y='65' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3EGDP / P%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin44"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M550 110l120-65 120 65Z' stroke='none' fill='%23ccdce4'/%3E%3Cpath d='M550 229h240M560 215h220M578 112v103m45-103v103m45-103v103m45-103v103m45-103v103' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='765' cy='78' r='30' fill='%23dce7ed'/%3E%3Cpath d='M765 48v30h30' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin45"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M550 110l120-65 120 65Z' stroke='none' fill='%23ccdce4'/%3E%3Cpath d='M550 229h240M560 215h220M578 112v103m45-103v103m45-103v103m45-103v103m45-103v103' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M560 245L780 245M769 238L780 245 769 252' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin46"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 230h290M530 230V75' stroke='%23b8cbd8' fill='none'/%3E%3Cpath d='M540 203l52-30 44 15 52-60 45 25 58-50' stroke='%2391b2c9' fill='none'/%3E%3Crect x='540' y='140' width='56' height='94' rx='3' fill='%23c6dce8'/%3E%3Crect x='606' y='95' width='62' height='139' rx='3' fill='%23c6dce8'/%3E%3Crect x='678' y='65' width='64' height='169' rx='3' fill='%23c6dce8'/%3E%3Crect x='752' y='125' width='55' height='109' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M550 160h35m-35 22h35m30-67h44m-44 25h44m30-55h45m-45 25h45m-45 25h45m30 10h30m-30 22h30' stroke='%23e7eef2' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin47"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M550 110l120-65 120 65Z' stroke='none' fill='%23ccdce4'/%3E%3Cpath d='M550 229h240M560 215h220M578 112v103m45-103v103m45-103v103m45-103v103m45-103v103' stroke='%2391b2c9' fill='none'/%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3ETAX%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin48"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M550 110l120-65 120 65Z' stroke='none' fill='%23ccdce4'/%3E%3Cpath d='M550 229h240M560 215h220M578 112v103m45-103v103m45-103v103m45-103v103m45-103v103' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='780' cy='85' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='780' cy='85' r='29' fill='none'/%3E%3Ctext x='780' y='92' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EREV%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin49"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 181h285l-36 47H560Z' stroke='none' fill='%23b7cedc'/%3E%3Crect x='620' y='136' width='130' height='45' rx='3' fill='%23c6dce8'/%3E%3Crect x='700' y='102' width='27' height='34' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M500 247q40-14 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M570 100h210m-210-18v36m210-36v36' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='675' y='80' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3EX - M%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin50"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M540 235v-90l65-38v38l65-38v38l65-38v128Z' stroke='none' fill='%23c8d9e0'/%3E%3Crect x='748' y='78' width='27' height='157' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M760 85L630 85M641 92L630 85 641 78' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin51"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EBOND%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E1M%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin52"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EBOND%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E2M%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin53"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EBOND%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E3M%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin54"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EBOND%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E4M%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin55"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EBOND%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E6M%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin56"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EBOND%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E1Y%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin57"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EBOND%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E2Y%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin58"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EBOND%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E3Y%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin59"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EBOND%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E5Y%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin60"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EBOND%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E7Y%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin61"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EBOND%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E20Y%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin62"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EBOND%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E30Y%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin63"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3ETIPS%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E5Y%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin64"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3ETIPS%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E7Y%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin65"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3ETIPS%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E10Y%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin66"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3ETIPS%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E20Y%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin67"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3ETIPS%3C/text%3E%3Ctext x='690' y='86' font-family='sans-serif' text-anchor='middle' font-size='17' fill='%237e9db4' stroke='none'%3E30Y%3C/text%3E%3Cpath d='M550 245h245' stroke='%23a3bdcf' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin68"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='560' y='89' width='110' height='123' rx='3' fill='%23d9e5ed'/%3E%3Crect x='690' y='89' width='110' height='123' rx='3' fill='%23c5d7e5'/%3E%3Ctext x='615' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3E10Y%3C/text%3E%3Ctext x='745' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3E2Y%3C/text%3E%3Cpath d='M665 169h30' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M560 236h240' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin69"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='560' y='89' width='110' height='123' rx='3' fill='%23d9e5ed'/%3E%3Crect x='690' y='89' width='110' height='123' rx='3' fill='%23c5d7e5'/%3E%3Ctext x='615' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3E10Y%3C/text%3E%3Ctext x='745' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3E3M%3C/text%3E%3Cpath d='M665 169h30' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M560 236h240' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin70"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='560' y='89' width='110' height='123' rx='3' fill='%23d9e5ed'/%3E%3Crect x='690' y='89' width='110' height='123' rx='3' fill='%23c5d7e5'/%3E%3Ctext x='615' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3E30Y%3C/text%3E%3Ctext x='745' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3E5Y%3C/text%3E%3Cpath d='M665 169h30' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M560 236h240' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin71"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EAUD%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin72"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3ECAD%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin73"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3ECHF%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin74"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3ECNY%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin75"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EHKD%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin76"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3ESGD%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin77"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EKRW%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin78"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EINR%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin79"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EIDR%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin80"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EMYR%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin81"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3ETHB%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin82"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EPHP%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin83"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3ENZD%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin84"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3ESEK%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin85"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3ENOK%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin86"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EDKK%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin87"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EPLN%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin88"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3ECZK%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin89"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EHUF%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin90"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3ERON%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin91"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EISK%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin92"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EMXN%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin93"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EBRL%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin94"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EZAR%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin95"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3ETRY%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin96"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='610' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='610' cy='116' r='29' fill='none'/%3E%3Ctext x='610' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EILS%3C/text%3E%3Ccircle cx='758' cy='116' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='758' cy='116' r='29' fill='none'/%3E%3Ctext x='758' y='123' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3EJPY%3C/text%3E%3Cpath d='M650 103L715 103M704 96L715 103 704 110' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M715 145L650 145M661 152L650 145 661 138' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin97"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='560' y='89' width='110' height='123' rx='3' fill='%23d9e5ed'/%3E%3Crect x='690' y='89' width='110' height='123' rx='3' fill='%23c5d7e5'/%3E%3Ctext x='615' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3E5Y N%3C/text%3E%3Ctext x='745' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3E5Y R%3C/text%3E%3Cpath d='M665 169h30' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M560 236h240' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='680' y='65' font-family='sans-serif' text-anchor='middle' font-size='16' fill='%237e9db4' stroke='none'%3EN - R%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin98"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='560' y='89' width='110' height='123' rx='3' fill='%23d9e5ed'/%3E%3Crect x='690' y='89' width='110' height='123' rx='3' fill='%23c5d7e5'/%3E%3Ctext x='615' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3E7Y N%3C/text%3E%3Ctext x='745' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3E7Y R%3C/text%3E%3Cpath d='M665 169h30' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M560 236h240' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='680' y='65' font-family='sans-serif' text-anchor='middle' font-size='16' fill='%237e9db4' stroke='none'%3EN - R%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin99"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='560' y='89' width='110' height='123' rx='3' fill='%23d9e5ed'/%3E%3Crect x='690' y='89' width='110' height='123' rx='3' fill='%23c5d7e5'/%3E%3Ctext x='615' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3E10Y N%3C/text%3E%3Ctext x='745' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3E10Y R%3C/text%3E%3Cpath d='M665 169h30' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M560 236h240' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='680' y='65' font-family='sans-serif' text-anchor='middle' font-size='16' fill='%237e9db4' stroke='none'%3EN - R%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin100"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='560' y='89' width='110' height='123' rx='3' fill='%23d9e5ed'/%3E%3Crect x='690' y='89' width='110' height='123' rx='3' fill='%23c5d7e5'/%3E%3Ctext x='615' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3E20Y N%3C/text%3E%3Ctext x='745' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3E20Y R%3C/text%3E%3Cpath d='M665 169h30' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M560 236h240' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='680' y='65' font-family='sans-serif' text-anchor='middle' font-size='16' fill='%237e9db4' stroke='none'%3EN - R%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="fin101"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='560' y='89' width='110' height='123' rx='3' fill='%23d9e5ed'/%3E%3Crect x='690' y='89' width='110' height='123' rx='3' fill='%23c5d7e5'/%3E%3Ctext x='615' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3E30Y N%3C/text%3E%3Ctext x='745' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3E30Y R%3C/text%3E%3Cpath d='M665 169h30' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M560 236h240' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='680' y='65' font-family='sans-serif' text-anchor='middle' font-size='16' fill='%237e9db4' stroke='none'%3EN - R%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='44' fill='%23c2d4d2'/%3E%3Cpath d='M744 130L759 130' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='759' cy='130' r='6' fill='%23b5cac9'/%3E%3Cpath d='M731 161L742 172' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='742' cy='172' r='6' fill='%23b5cac9'/%3E%3Cpath d='M700 174L700 189' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='700' cy='189' r='6' fill='%23b5cac9'/%3E%3Cpath d='M669 161L658 172' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='658' cy='172' r='6' fill='%23b5cac9'/%3E%3Cpath d='M656 130L641 130' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='641' cy='130' r='6' fill='%23b5cac9'/%3E%3Cpath d='M669 99L658 88' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='658' cy='88' r='6' fill='%23b5cac9'/%3E%3Cpath d='M700 86L700 71' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='700' cy='71' r='6' fill='%23b5cac9'/%3E%3Cpath d='M731 99L742 88' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='742' cy='88' r='6' fill='%23b5cac9'/%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EFLU%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='44' fill='%23c2d4d2'/%3E%3Cpath d='M744 130L759 130' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='759' cy='130' r='6' fill='%23b5cac9'/%3E%3Cpath d='M736 156L748 165' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='748' cy='165' r='6' fill='%23b5cac9'/%3E%3Cpath d='M714 172L718 186' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='718' cy='186' r='6' fill='%23b5cac9'/%3E%3Cpath d='M686 172L682 186' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='682' cy='186' r='6' fill='%23b5cac9'/%3E%3Cpath d='M664 156L652 165' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='652' cy='165' r='6' fill='%23b5cac9'/%3E%3Cpath d='M656 130L641 130' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='641' cy='130' r='6' fill='%23b5cac9'/%3E%3Cpath d='M664 104L652 95' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='652' cy='95' r='6' fill='%23b5cac9'/%3E%3Cpath d='M686 88L682 74' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='682' cy='74' r='6' fill='%23b5cac9'/%3E%3Cpath d='M714 88L718 74' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='718' cy='74' r='6' fill='%23b5cac9'/%3E%3Cpath d='M736 104L748 95' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='748' cy='95' r='6' fill='%23b5cac9'/%3E%3Ctext x='700' y='216' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3ECOVID-19%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='44' fill='%23c2d4d2'/%3E%3Cpath d='M744 130L759 130' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='759' cy='130' r='6' fill='%23b5cac9'/%3E%3Cpath d='M722 168L730 181' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='730' cy='181' r='6' fill='%23b5cac9'/%3E%3Cpath d='M678 168L671 181' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='671' cy='181' r='6' fill='%23b5cac9'/%3E%3Cpath d='M656 130L641 130' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='641' cy='130' r='6' fill='%23b5cac9'/%3E%3Cpath d='M678 92L671 79' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='671' cy='79' r='6' fill='%23b5cac9'/%3E%3Cpath d='M722 92L730 79' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='730' cy='79' r='6' fill='%23b5cac9'/%3E%3Cpath d='M665 100q-24 25 0 55t65 35' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(610 95) scale(0.8)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Crect x='690' y='63' width='24' height='125' rx='3' fill='%23e8edef'/%3E%3Cpath d='M702 112v78' stroke='%23d4a69c' fill='none'/%3E%3Ccircle cx='702' cy='196' r='24' fill='%23d4a69c'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M700 235V75m0 47q-40-5-36-34 30 2 36 34m0 32q40-5 36-34-30 2-36 34m0 35q-40-5-36-34 30 2 36 34' stroke='%23aebd98' fill='none'/%3E%3Crect x='660' y='108' width='112' height='98' rx='3' fill='%23cddbdc'/%3E%3Cpath d='M660 139h112M715 108v31' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='700' cy='133' r='55' fill='%23dce7e8'/%3E%3Cpath d='M689 102h22v20h20v22h-20v20h-22v-20h-20v-22h20Z' stroke='none' fill='%239dbbb9'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M555 155l35-53h137l50 53v46H555Z' stroke='none' fill='%23c8dbe4'/%3E%3Ccircle cx='603' cy='201' r='18' fill='%23a6c5d8'/%3E%3Ccircle cx='736' cy='201' r='18' fill='%23a6c5d8'/%3E%3Cpath d='M590 155h145' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M520 240h290' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 150l105-80 105 80v85H570Z' stroke='none' fill='%23d3e0e7'/%3E%3Cpath d='M570 150l105-80 105 80M655 235v-58h40v58' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M700 68q30 35 0 65 35-12 36-48 53 92-36 125-80-24-43-88 0 30 20 25-22-44 23-79Z' stroke='none' fill='%23dbb5a0'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 150l105-80 105 80v85H570Z' stroke='none' fill='%23d3e0e7'/%3E%3Cpath d='M570 150l105-80 105 80M655 235v-58h40v58' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M630 172l32-48-8 42h38l-32 48' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 150l105-80 105 80v85H570Z' stroke='none' fill='%23d3e0e7'/%3E%3Cpath d='M570 150l105-80 105 80M655 235v-58h40v58' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M700 70q-83 105 0 130 83-25 0-130Z' stroke='none' fill='%23b6d4e5'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='550' y='100' width='240' height='104' rx='3' fill='%23c7d9e4'/%3E%3Crect x='570' y='120' width='36' height='30' rx='3' fill='%23e8eff3'/%3E%3Crect x='622' y='120' width='36' height='30' rx='3' fill='%23e8eff3'/%3E%3Crect x='674' y='120' width='36' height='30' rx='3' fill='%23e8eff3'/%3E%3Crect x='726' y='120' width='36' height='30' rx='3' fill='%23e8eff3'/%3E%3Ccircle cx='602' cy='210' r='12' fill='%23a6c5d8'/%3E%3Ccircle cx='740' cy='210' r='12' fill='%23a6c5d8'/%3E%3Cpath d='M530 233h280' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='765' cy='75' r='28' fill='%23dce7ed'/%3E%3Cpath d='M765 58v17l13 7' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc11"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M510 144l140-10 67-62 23 7-31 56 85 13 20 17-106-3 32 58-23 7-67-64-140-9Z' stroke='none' fill='%23bcd1df'/%3E%3Ccircle cx='765' cy='75' r='28' fill='%23dce7ed'/%3E%3Cpath d='M765 58v17l13 7' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc12"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3ENEWS%3C/text%3E%3Ctext x='690' y='60' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3EOSAKA%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc13"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3ENEWS%3C/text%3E%3Ctext x='690' y='60' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3ESUITA%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc14"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3ENEWS%3C/text%3E%3Cpath d='M676 70h46m-35 0v55l-48 83q-7 20 14 20h92q21 0 14-20l-48-83V70' stroke='none' fill='%23d6e6e9'/%3E%3Cpath d='M654 184h90l18 25q4 15-15 15h-94q-19 0-15-15Z' stroke='none' fill='%23b0cfd8'/%3E%3Ccircle cx='690' cy='195' r='5' fill='%23a6c5d8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc15"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3ELAW%3C/text%3E%3Cpath d='M550 110l120-65 120 65Z' stroke='none' fill='%23ccdce4'/%3E%3Cpath d='M550 229h240M560 215h220M578 112v103m45-103v103m45-103v103m45-103v103m45-103v103' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc16"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(570 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(638 120) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(706 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(774 120) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc17"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(570 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(638 120) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(706 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cpath d='M780 170v53q12 0 12-12' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc18"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(620 90) scale(0.8)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(710 132) scale(0.54)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Ccircle cx='710' cy='132' r='13' fill='%23d7c5c4'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc19"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(610 100) scale(0.7)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Ccircle cx='760' cy='115' r='28' fill='%23dce7ed'/%3E%3Cpath d='M760 98v17l13 7' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc20"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='540' y='140' width='56' height='94' rx='3' fill='%23c6dce8'/%3E%3Crect x='606' y='95' width='62' height='139' rx='3' fill='%23c6dce8'/%3E%3Crect x='678' y='65' width='64' height='169' rx='3' fill='%23c6dce8'/%3E%3Crect x='752' y='125' width='55' height='109' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M550 160h35m-35 22h35m30-67h44m-44 25h44m30-55h45m-45 25h45m-45 25h45m30 10h30m-30 22h30' stroke='%23e7eef2' fill='none'/%3E%3Cg transform='translate(570 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(638 120) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(706 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc21"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(710 132) scale(0.54)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Ccircle cx='710' cy='132' r='13' fill='%23d7c5c4'/%3E%3Cpath d='M700 58l63 24v59q0 52-63 88-63-36-63-88V82Z' stroke='none' fill='%23c6dbd5'/%3E%3Cpath d='M674 143l19 20 35-45' stroke='%2391b3aa' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc22"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='620' y='120' width='154' height='93' rx='3' fill='%23cadce4'/%3E%3Cpath d='M669 120V95h56v25m-105 35h154' stroke='%2391b2c9' fill='none'/%3E%3Cg transform='translate(590 90) scale(0.7)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc23"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(640 100) scale(0.8)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Ccircle cx='700' cy='133' r='55' fill='%23dce7e8'/%3E%3Cpath d='M689 102h22v20h20v22h-20v20h-22v-20h-20v-22h20Z' stroke='none' fill='%239dbbb9'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc24"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='560' y='150' width='220' height='53' rx='3' fill='%23d6e4e8'/%3E%3Ccircle cx='592' cy='134' r='17' fill='%23a6c5d8'/%3E%3Cpath d='M550 120v110m240-80v80M550 203h240' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='700' cy='133' r='55' fill='%23dce7e8'/%3E%3Cpath d='M689 102h22v20h20v22h-20v20h-22v-20h-20v-22h20Z' stroke='none' fill='%239dbbb9'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc25"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='133' r='55' fill='%23dce7e8'/%3E%3Cpath d='M689 102h22v20h20v22h-20v20h-22v-20h-20v-22h20Z' stroke='none' fill='%239dbbb9'/%3E%3Ccircle cx='790' cy='200' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='790' cy='200' r='29' fill='none'/%3E%3Ctext x='790' y='207' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3E%24%3C/text%3E%3Ccircle cx='765' cy='78' r='30' fill='%23dce7ed'/%3E%3Cpath d='M765 48v30h30' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc26"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='652' y='65' width='94' height='173' rx='3' fill='%23b9d0de'/%3E%3Crect x='661' y='80' width='76' height='130' rx='3' fill='%23e6edf1'/%3E%3Ccircle cx='699' cy='223' r='6' fill='%23a6c5d8'/%3E%3Cpath d='M585 105l115 38 86-65m-86 65 85 66m-85-66-112 70' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='585' cy='105' r='14' fill='%23a6c5d8'/%3E%3Ccircle cx='700' cy='143' r='14' fill='%23a6c5d8'/%3E%3Ccircle cx='786' cy='78' r='14' fill='%23a6c5d8'/%3E%3Ccircle cx='785' cy='209' r='14' fill='%23a6c5d8'/%3E%3Ccircle cx='588' cy='213' r='14' fill='%23a6c5d8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc27"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(570 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(638 120) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(706 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cpath d='M510 230h290M530 230V75' stroke='%23b8cbd8' fill='none'/%3E%3Cpath d='M540 203l52-30 44 15 52-60 45 25 58-50' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc28"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(710 132) scale(0.54)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Ccircle cx='710' cy='132' r='13' fill='%23d7c5c4'/%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EBIRTH%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc29"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(610 105) scale(0.8)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EMORTALITY%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc30"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(570 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(638 120) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cpath d='M690 110L790 110M779 103L790 110 779 117' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc31"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(630 100) scale(0.85)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(755 110) scale(0.75)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cpath d='M780 170v53q12 0 12-12' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc32"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(650 95) scale(0.9)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(755 145) scale(0.48)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc33"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(620 130) scale(0.55)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(700 130) scale(0.55)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(780 130) scale(0.55)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Ccircle cx='765' cy='78' r='30' fill='%23dce7ed'/%3E%3Cpath d='M765 48v30h30' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc34"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(710 132) scale(0.54)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Ccircle cx='710' cy='132' r='13' fill='%23d7c5c4'/%3E%3Ccircle cx='700' cy='133' r='55' fill='%23dce7e8'/%3E%3Cpath d='M689 102h22v20h20v22h-20v20h-22v-20h-20v-22h20Z' stroke='none' fill='%239dbbb9'/%3E%3Ctext x='720' y='65' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3ENEONATAL%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc35"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(710 132) scale(0.54)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Ccircle cx='710' cy='132' r='13' fill='%23d7c5c4'/%3E%3Ccircle cx='765' cy='76' r='28' fill='%23dce7ed'/%3E%3Cpath d='M765 59v17l13 7' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc36"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M637 170l78-78 27 27-78 78Z' stroke='none' fill='%23c4d9dc'/%3E%3Cpath d='M725 88l20-20m-5-5 20 20M651 195l-30 30' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M700 58l63 24v59q0 52-63 88-63-36-63-88V82Z' stroke='none' fill='%23c6dbd5'/%3E%3Cpath d='M674 143l19 20 35-45' stroke='%2391b3aa' fill='none'/%3E%3Ctext x='700' y='56' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3EDPT%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc37"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M637 170l78-78 27 27-78 78Z' stroke='none' fill='%23c4d9dc'/%3E%3Cpath d='M725 88l20-20m-5-5 20 20M651 195l-30 30' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='700' cy='133' r='55' fill='%23dce7e8'/%3E%3Cpath d='M689 102h22v20h20v22h-20v20h-22v-20h-20v-22h20Z' stroke='none' fill='%239dbbb9'/%3E%3Ctext x='700' y='56' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EMEASLES%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc38"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='133' r='55' fill='%23dce7e8'/%3E%3Cpath d='M689 102h22v20h20v22h-20v20h-22v-20h-20v-22h20Z' stroke='none' fill='%239dbbb9'/%3E%3Ccircle cx='790' cy='200' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='790' cy='200' r='29' fill='none'/%3E%3Ctext x='790' y='207' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3E%24%3C/text%3E%3Cg transform='translate(580 95) scale(0.7)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc39"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='133' r='55' fill='%23dce7e8'/%3E%3Cpath d='M689 102h22v20h20v22h-20v20h-22v-20h-20v-22h20Z' stroke='none' fill='%239dbbb9'/%3E%3Ccircle cx='700' cy='130' r='44' fill='%23c2d4d2'/%3E%3Cpath d='M744 130L759 130' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='759' cy='130' r='6' fill='%23b5cac9'/%3E%3Cpath d='M722 168L730 181' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='730' cy='181' r='6' fill='%23b5cac9'/%3E%3Cpath d='M678 168L671 181' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='671' cy='181' r='6' fill='%23b5cac9'/%3E%3Cpath d='M656 130L641 130' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='641' cy='130' r='6' fill='%23b5cac9'/%3E%3Cpath d='M678 92L671 79' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='671' cy='79' r='6' fill='%23b5cac9'/%3E%3Cpath d='M722 92L730 79' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='730' cy='79' r='6' fill='%23b5cac9'/%3E%3Ctext x='700' y='60' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3ETB%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc40"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(650 95) scale(0.9)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(710 132) scale(0.54)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Ccircle cx='710' cy='132' r='13' fill='%23d7c5c4'/%3E%3Ccircle cx='700' cy='133' r='55' fill='%23dce7e8'/%3E%3Cpath d='M689 102h22v20h20v22h-20v20h-22v-20h-20v-22h20Z' stroke='none' fill='%239dbbb9'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc41"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(610 90) scale(0.85)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(755 90) scale(0.85)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cpath d='M695 110h18v21h21v18h-21v21h-18v-21h-21v-18h21Z' stroke='none' fill='%23a6bfb9'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc42"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='133' r='55' fill='%23dce7e8'/%3E%3Cpath d='M689 102h22v20h20v22h-20v20h-22v-20h-20v-22h20Z' stroke='none' fill='%239dbbb9'/%3E%3Ccircle cx='790' cy='200' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='790' cy='200' r='29' fill='none'/%3E%3Ctext x='790' y='207' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3E%24%3C/text%3E%3Cg transform='translate(590 90) scale(0.7)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Ctext x='700' y='58' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EPER CAPITA%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc43"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='133' r='55' fill='%23dce7e8'/%3E%3Cpath d='M689 102h22v20h20v22h-20v20h-22v-20h-20v-22h20Z' stroke='none' fill='%239dbbb9'/%3E%3Ccircle cx='790' cy='200' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='790' cy='200' r='29' fill='none'/%3E%3Ctext x='790' y='207' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3E%24%3C/text%3E%3Cpath d='M550 110l120-65 120 65Z' stroke='none' fill='%23ccdce4'/%3E%3Cpath d='M550 229h240M560 215h220M578 112v103m45-103v103m45-103v103m45-103v103m45-103v103' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc44"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EL / CAPITA%3C/text%3E%3Ccircle cx='700' cy='133' r='55' fill='%23dce7e8'/%3E%3Cpath d='M689 102h22v20h20v22h-20v20h-22v-20h-20v-22h20Z' stroke='none' fill='%239dbbb9'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc45"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EPREVALENCE%3C/text%3E%3Ccircle cx='700' cy='133' r='55' fill='%23dce7e8'/%3E%3Cpath d='M689 102h22v20h20v22h-20v20h-22v-20h-20v-22h20Z' stroke='none' fill='%239dbbb9'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc46"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M700 58l63 24v59q0 52-63 88-63-36-63-88V82Z' stroke='none' fill='%23c6dbd5'/%3E%3Cpath d='M674 143l19 20 35-45' stroke='%2391b3aa' fill='none'/%3E%3Cg transform='translate(600 95) scale(0.8)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Ctext x='730' y='250' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EPUBLIC HEALTH%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="soc47"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='133' r='55' fill='%23dce7e8'/%3E%3Cpath d='M689 102h22v20h20v22h-20v20h-22v-20h-20v-22h20Z' stroke='none' fill='%239dbbb9'/%3E%3Cpath d='M700 58l63 24v59q0 52-63 88-63-36-63-88V82Z' stroke='none' fill='%23c6dbd5'/%3E%3Cpath d='M674 143l19 20 35-45' stroke='%2391b3aa' fill='none'/%3E%3Ccircle cx='780' cy='75' r='28' fill='%23dce7ed'/%3E%3Cpath d='M780 58v17l13 7' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="lab01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(570 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(638 120) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(706 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Crect x='620' y='120' width='154' height='93' rx='3' fill='%23cadce4'/%3E%3Cpath d='M669 120V95h56v25m-105 35h154' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="lab02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(570 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(638 120) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(706 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Ctext x='700' y='65' font-family='sans-serif' text-anchor='middle' font-size='22' fill='%237e9db4' stroke='none'%3EF%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="lab03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(570 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(638 120) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(706 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Ctext x='700' y='65' font-family='sans-serif' text-anchor='middle' font-size='22' fill='%237e9db4' stroke='none'%3EM%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="lab04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(610 115) scale(0.7)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Crect x='620' y='120' width='154' height='93' rx='3' fill='%23cadce4'/%3E%3Cpath d='M669 120V95h56v25m-105 35h154' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='765' cy='75' r='28' fill='%23dce7ed'/%3E%3Cpath d='M765 58v17l13 7' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="lab05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(620 95) scale(0.8)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cpath d='M700 235V75m0 47q-40-5-36-34 30 2 36 34m0 32q40-5 36-34-30 2-36 34m0 35q-40-5-36-34 30 2 36 34' stroke='%23aebd98' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="lab06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(590 95) scale(0.8)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cpath d='M540 235v-90l65-38v38l65-38v38l65-38v128Z' stroke='none' fill='%23c8d9e0'/%3E%3Crect x='748' y='78' width='27' height='157' rx='3' fill='%23c6dce8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="lab07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(590 95) scale(0.8)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cpath d='M570 150l105-80 105 80v85H570Z' stroke='none' fill='%23d3e0e7'/%3E%3Cpath d='M570 150l105-80 105 80M655 235v-58h40v58' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="lab08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(570 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(638 120) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(706 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(774 120) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Ccircle cx='765' cy='78' r='30' fill='%23dce7ed'/%3E%3Cpath d='M765 48v30h30' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="lab09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(610 105) scale(0.8)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cpath d='M510 230h290M530 230V75' stroke='%23b8cbd8' fill='none'/%3E%3Cpath d='M540 203l52-30 44 15 52-60 45 25 58-50' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="lab10"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(610 105) scale(0.8)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cpath d='M700 58l63 24v59q0 52-63 88-63-36-63-88V82Z' stroke='none' fill='%23c6dbd5'/%3E%3Cpath d='M674 143l19 20 35-45' stroke='%2391b3aa' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="edu01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 150l105-80 105 80v85H570Z' stroke='none' fill='%23d3e0e7'/%3E%3Cpath d='M570 150l105-80 105 80M655 235v-58h40v58' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M675 70v-34h70v24h-70' stroke='%2391b2c9' fill='none'/%3E%3Crect x='565' y='90' width='110' height='128' rx='3' fill='%23c2d5e2'/%3E%3Crect x='682' y='90' width='110' height='128' rx='3' fill='%23d9e6ed'/%3E%3Cpath d='M678 89v132M584 115h72m-72 23h72m-72 23h58M701 115h72m-72 23h72m-72 23h58' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='700' y='56' font-family='sans-serif' text-anchor='middle' font-size='16' fill='%237e9db4' stroke='none'%3EPRIMARY%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="edu02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 150l105-80 105 80v85H570Z' stroke='none' fill='%23d3e0e7'/%3E%3Cpath d='M570 150l105-80 105 80M655 235v-58h40v58' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M675 70v-34h70v24h-70' stroke='%2391b2c9' fill='none'/%3E%3Crect x='565' y='90' width='110' height='128' rx='3' fill='%23c2d5e2'/%3E%3Crect x='682' y='90' width='110' height='128' rx='3' fill='%23d9e6ed'/%3E%3Cpath d='M678 89v132M584 115h72m-72 23h72m-72 23h58M701 115h72m-72 23h72m-72 23h58' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='700' y='56' font-family='sans-serif' text-anchor='middle' font-size='16' fill='%237e9db4' stroke='none'%3ESECONDARY%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="edu03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='565' y='90' width='110' height='128' rx='3' fill='%23c2d5e2'/%3E%3Crect x='682' y='90' width='110' height='128' rx='3' fill='%23d9e6ed'/%3E%3Cpath d='M678 89v132M584 115h72m-72 23h72m-72 23h58M701 115h72m-72 23h72m-72 23h58' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M550 95l150-55 105 55-105 43Z' stroke='none' fill='%23b6cddd'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="edu04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='565' y='90' width='110' height='128' rx='3' fill='%23c2d5e2'/%3E%3Crect x='682' y='90' width='110' height='128' rx='3' fill='%23d9e6ed'/%3E%3Cpath d='M678 89v132M584 115h72m-72 23h72m-72 23h58M701 115h72m-72 23h72m-72 23h58' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='790' cy='85' r='37' fill='%23e1d1b0'/%3E%3Ccircle cx='790' cy='85' r='29' fill='none'/%3E%3Ctext x='790' y='92' font-family='sans-serif' text-anchor='middle' font-size='20' fill='%237e9db4' stroke='none'%3E%24%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="edu05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(615 95) scale(0.8)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Crect x='565' y='90' width='110' height='128' rx='3' fill='%23c2d5e2'/%3E%3Crect x='682' y='90' width='110' height='128' rx='3' fill='%23d9e6ed'/%3E%3Cpath d='M678 89v132M584 115h72m-72 23h72m-72 23h58M701 115h72m-72 23h72m-72 23h58' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="edu06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(575 90) scale(0.9)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(700 145) scale(0.55)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(770 145) scale(0.55)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sci01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(610 90) scale(0.8)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cpath d='M676 70h46m-35 0v55l-48 83q-7 20 14 20h92q21 0 14-20l-48-83V70' stroke='none' fill='%23d6e6e9'/%3E%3Cpath d='M654 184h90l18 25q4 15-15 15h-94q-19 0-15-15Z' stroke='none' fill='%23b0cfd8'/%3E%3Ccircle cx='690' cy='195' r='5' fill='%23a6c5d8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sci02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg transform='translate(610 90) scale(0.8)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Crect x='650' y='95' width='102' height='98' rx='3' fill='%23c4d7de'/%3E%3Crect x='675' y='119' width='52' height='50' rx='3' fill='%23e4eaed'/%3E%3Cpath d='M670 95V75m20 20V75m20 20V75m20 20V75M670 193v20m20-20v20m20-20v20m20-20v20M650 118h-20m20 25h-20m20 25h-20m122-50h20m-20 25h20m-20 25h20' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sci03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EPATENT%3C/text%3E%3Cpath d='M570 150l105-80 105 80v85H570Z' stroke='none' fill='%23d3e0e7'/%3E%3Cpath d='M570 150l105-80 105 80M655 235v-58h40v58' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sci04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EPATENT%3C/text%3E%3Ccircle cx='700' cy='130' r='74' fill='%23dce7ee'/%3E%3Cpath d='M626 130h148M700 56q-60 74 0 148m0-148q60 74 0 148M637 94h126M637 166h126' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sci05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EDESIGN%3C/text%3E%3Cpath d='M655 100l80 44-80 44Z' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sci06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='615' y='65' width='150' height='175' rx='3' fill='%23e1e9ee'/%3E%3Cpath d='M638 104h104m-104 23h104m-104 23h80m-80 23h104' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='690' y='215' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3EDESIGN%3C/text%3E%3Ccircle cx='700' cy='130' r='74' fill='%23dce7ee'/%3E%3Cpath d='M626 130h148M700 56q-60 74 0 148m0-148q60 74 0 148M637 94h126M637 166h126' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="sci07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='565' y='90' width='110' height='128' rx='3' fill='%23c2d5e2'/%3E%3Crect x='682' y='90' width='110' height='128' rx='3' fill='%23d9e6ed'/%3E%3Cpath d='M678 89v132M584 115h72m-72 23h72m-72 23h58M701 115h72m-72 23h72m-72 23h58' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M676 70h46m-35 0v55l-48 83q-7 20 14 20h92q21 0 14-20l-48-83V70' stroke='none' fill='%23d6e6e9'/%3E%3Cpath d='M654 184h90l18 25q4 15-15 15h-94q-19 0-15-15Z' stroke='none' fill='%23b0cfd8'/%3E%3Ccircle cx='690' cy='195' r='5' fill='%23a6c5d8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ict01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='652' y='65' width='94' height='173' rx='3' fill='%23b9d0de'/%3E%3Crect x='661' y='80' width='76' height='130' rx='3' fill='%23e6edf1'/%3E%3Ccircle cx='699' cy='223' r='6' fill='%23a6c5d8'/%3E%3Cpath d='M755 80q40 30 0 60m15-75q60 45 0 90' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ict02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M570 116q35-60 125-60t125 60l-48 25-38-28h-68l-38 28Z' stroke='none' fill='%23b9cfdc'/%3E%3Crect x='610' y='150' width='180' height='70' rx='3' fill='%23c6dce8'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ict03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M585 105l115 38 86-65m-86 65 85 66m-85-66-112 70' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='585' cy='105' r='14' fill='%23a6c5d8'/%3E%3Ccircle cx='700' cy='143' r='14' fill='%23a6c5d8'/%3E%3Ccircle cx='786' cy='78' r='14' fill='%23a6c5d8'/%3E%3Ccircle cx='785' cy='209' r='14' fill='%23a6c5d8'/%3E%3Ccircle cx='588' cy='213' r='14' fill='%23a6c5d8'/%3E%3Cpath d='M560 232h245' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="ict04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M585 105l115 38 86-65m-86 65 85 66m-85-66-112 70' stroke='%2391b2c9' fill='none'/%3E%3Ccircle cx='585' cy='105' r='14' fill='%23a6c5d8'/%3E%3Ccircle cx='700' cy='143' r='14' fill='%23a6c5d8'/%3E%3Ccircle cx='786' cy='78' r='14' fill='%23a6c5d8'/%3E%3Ccircle cx='785' cy='209' r='14' fill='%23a6c5d8'/%3E%3Ccircle cx='588' cy='213' r='14' fill='%23a6c5d8'/%3E%3Cpath d='M700 58l63 24v59q0 52-63 88-63-36-63-88V82Z' stroke='none' fill='%23c6dbd5'/%3E%3Cpath d='M674 143l19 20 35-45' stroke='%2391b3aa' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="trd01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 181h285l-36 47H560Z' stroke='none' fill='%23b7cedc'/%3E%3Crect x='620' y='136' width='130' height='45' rx='3' fill='%23c6dce8'/%3E%3Crect x='700' y='102' width='27' height='34' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M500 247q40-14 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Crect x='660' y='108' width='112' height='98' rx='3' fill='%23cddbdc'/%3E%3Cpath d='M660 139h112M715 108v31' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M570 75L750 75M739 68L750 75 739 82' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="trd02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 181h285l-36 47H560Z' stroke='none' fill='%23b7cedc'/%3E%3Crect x='620' y='136' width='130' height='45' rx='3' fill='%23c6dce8'/%3E%3Crect x='700' y='102' width='27' height='34' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M500 247q40-14 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Crect x='660' y='108' width='112' height='98' rx='3' fill='%23cddbdc'/%3E%3Cpath d='M660 139h112M715 108v31' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M750 75L570 75M581 82L570 75 581 68' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="trd03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='700' cy='130' r='74' fill='%23dce7ee'/%3E%3Cpath d='M626 130h148M700 56q-60 74 0 148m0-148q60 74 0 148M637 94h126M637 166h126' stroke='%2391b2c9' fill='none'/%3E%3Cg transform='translate(600 90) scale(0.7)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cpath d='M580 232L790 232M779 225L790 232 779 239' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="trd04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='560' y='89' width='110' height='123' rx='3' fill='%23d9e5ed'/%3E%3Crect x='690' y='89' width='110' height='123' rx='3' fill='%23c5d7e5'/%3E%3Ctext x='615' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3EEXPORT%3C/text%3E%3Ctext x='745' y='139' font-family='sans-serif' text-anchor='middle' font-size='18' fill='%237e9db4' stroke='none'%3EIMPORT%3C/text%3E%3Cpath d='M665 169h30' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M560 236h240' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='680' y='65' font-family='sans-serif' text-anchor='middle' font-size='16' fill='%237e9db4' stroke='none'%3EPRICE INDEX%3C/text%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="trd05"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 181h285l-36 47H560Z' stroke='none' fill='%23b7cedc'/%3E%3Crect x='620' y='136' width='130' height='45' rx='3' fill='%23c6dce8'/%3E%3Crect x='700' y='102' width='27' height='34' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M500 247q40-14 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M700 235V75m0 47q-40-5-36-34 30 2 36 34m0 32q40-5 36-34-30 2-36 34m0 35q-40-5-36-34 30 2 36 34' stroke='%23aebd98' fill='none'/%3E%3Cpath d='M570 75L720 75M709 68L720 75 709 82' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="trd06"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 181h285l-36 47H560Z' stroke='none' fill='%23b7cedc'/%3E%3Crect x='620' y='136' width='130' height='45' rx='3' fill='%23c6dce8'/%3E%3Crect x='700' y='102' width='27' height='34' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M500 247q40-14 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M700 235V75m0 47q-40-5-36-34 30 2 36 34m0 32q40-5 36-34-30 2-36 34m0 35q-40-5-36-34 30 2 36 34' stroke='%23aebd98' fill='none'/%3E%3Cpath d='M720 75L570 75M581 82L570 75 581 68' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="trd07"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 181h285l-36 47H560Z' stroke='none' fill='%23b7cedc'/%3E%3Crect x='620' y='136' width='130' height='45' rx='3' fill='%23c6dce8'/%3E%3Crect x='700' y='102' width='27' height='34' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M500 247q40-14 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Crect x='650' y='75' width='86' height='154' rx='3' fill='%23c4ced4'/%3E%3Cpath d='M650 100h86m-86 100h86M693 116q-28 36 0 42 28-6 0-42Z' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M570 75L720 75M709 68L720 75 709 82' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="trd08"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 181h285l-36 47H560Z' stroke='none' fill='%23b7cedc'/%3E%3Crect x='620' y='136' width='130' height='45' rx='3' fill='%23c6dce8'/%3E%3Crect x='700' y='102' width='27' height='34' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M500 247q40-14 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Crect x='650' y='75' width='86' height='154' rx='3' fill='%23c4ced4'/%3E%3Cpath d='M650 100h86m-86 100h86M693 116q-28 36 0 42 28-6 0-42Z' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M720 75L570 75M581 82L570 75 581 68' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="trd09"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M520 181h285l-36 47H560Z' stroke='none' fill='%23b7cedc'/%3E%3Crect x='620' y='136' width='130' height='45' rx='3' fill='%23c6dce8'/%3E%3Crect x='700' y='102' width='27' height='34' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M500 247q40-14 80 0t80 0t80 0t80 0' stroke='%2391b2c9' fill='none'/%3E%3Cpath d='M540 235v-90l65-38v38l65-38v38l65-38v128Z' stroke='none' fill='%23c8d9e0'/%3E%3Crect x='748' y='78' width='27' height='157' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M570 75L720 75M709 68L720 75 709 82' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="urb01"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='540' y='140' width='56' height='94' rx='3' fill='%23c6dce8'/%3E%3Crect x='606' y='95' width='62' height='139' rx='3' fill='%23c6dce8'/%3E%3Crect x='678' y='65' width='64' height='169' rx='3' fill='%23c6dce8'/%3E%3Crect x='752' y='125' width='55' height='109' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M550 160h35m-35 22h35m30-67h44m-44 25h44m30-55h45m-45 25h45m-45 25h45m30 10h30m-30 22h30' stroke='%23e7eef2' fill='none'/%3E%3Cg transform='translate(570 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(638 120) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(706 105) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3Cg transform='translate(774 120) scale(0.72)'%3E%3Ccircle cx='0' cy='0' r='16' fill='%23b9d0de'/%3E%3Cpath d='M0 18v57m-24-37h48m-24 37-24 40m24-40 24 40' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="urb02"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='540' y='140' width='56' height='94' rx='3' fill='%23c6dce8'/%3E%3Crect x='606' y='95' width='62' height='139' rx='3' fill='%23c6dce8'/%3E%3Crect x='678' y='65' width='64' height='169' rx='3' fill='%23c6dce8'/%3E%3Crect x='752' y='125' width='55' height='109' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M550 160h35m-35 22h35m30-67h44m-44 25h44m30-55h45m-45 25h45m-45 25h45m30 10h30m-30 22h30' stroke='%23e7eef2' fill='none'/%3E%3Cpath d='M510 230h290M530 230V75' stroke='%23b8cbd8' fill='none'/%3E%3Cpath d='M540 203l52-30 44 15 52-60 45 25 58-50' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="urb03"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='540' y='140' width='56' height='94' rx='3' fill='%23c6dce8'/%3E%3Crect x='606' y='95' width='62' height='139' rx='3' fill='%23c6dce8'/%3E%3Crect x='678' y='65' width='64' height='169' rx='3' fill='%23c6dce8'/%3E%3Crect x='752' y='125' width='55' height='109' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M550 160h35m-35 22h35m30-67h44m-44 25h44m30-55h45m-45 25h45m-45 25h45m30 10h30m-30 22h30' stroke='%23e7eef2' fill='none'/%3E%3Ccircle cx='785' cy='55' r='30' fill='%23dce7ed'/%3E%3Cpath d='M785 25v30h30' stroke='%2391b2c9' fill='none'/%3E%3C/g%3E%3C/svg%3E")}.official-hero[data-background="urb04"]:before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 820 360'%3E%3Cg opacity='.52' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='540' y='140' width='56' height='94' rx='3' fill='%23c6dce8'/%3E%3Crect x='606' y='95' width='62' height='139' rx='3' fill='%23c6dce8'/%3E%3Crect x='678' y='65' width='64' height='169' rx='3' fill='%23c6dce8'/%3E%3Crect x='752' y='125' width='55' height='109' rx='3' fill='%23c6dce8'/%3E%3Cpath d='M550 160h35m-35 22h35m30-67h44m-44 25h44m30-55h45m-45 25h45m-45 25h45m30 10h30m-30 22h30' stroke='%23e7eef2' fill='none'/%3E%3Cpath d='M510 205q40-10 80 0t80 0t80 0t80 0' stroke='%239ebdd3' fill='none'/%3E%3Cpath d='M790 205v-40m-9 0h18' stroke='%2391b2c9' fill='none'/%3E%3Ctext x='775' y='155' font-family='sans-serif' text-anchor='middle' font-size='15' fill='%237e9db4' stroke='none'%3E5 m%3C/text%3E%3C/g%3E%3C/svg%3E")}.world526-dark-ink .official-hero[data-background]:before,.official-hero.dark-preview[data-background]:before{opacity:.22}.official-hero a{color:#175b9b;text-decoration:underline}.official-hero h3{margin:0 0 8px;font-size:clamp(16px,2.4vw,22px);color:inherit}.official-hero .official-meta{font-size:12px;color:#41576d;line-height:1.55;margin:5px 0}.official-hero .official-value-row{display:flex;flex-wrap:wrap;align-items:center;gap:10px;background:#ffffffbb;border:1px solid #9eb6cc55;border-radius:12px;padding:12px;margin:12px 0}.official-hero .official-big{font-size:clamp(24px,5vw,39px);font-weight:800;line-height:1.15;color:#124e89;max-width:100%;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}.official-hero .official-state{border-radius:8px;background:#e4edf5;padding:7px 10px;font-weight:700;font-size:14px;flex:1;min-width:min(100%,160px)}.official-hero .official-zones{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,94px),1fr));gap:5px;align-items:stretch;margin:12px 0}.official-hero .official-zone{position:relative;display:flex;flex-direction:column;gap:6px;min-width:0;min-height:96px;padding:9px 6px;border:1px solid var(--zone);border-radius:10px;color:#172b42;background:color-mix(in srgb,var(--zone) 19%,#fff);text-align:center;justify-content:center}.official-hero .official-zone[aria-current=true]{outline:3px solid var(--zone);outline-offset:-2px;background:color-mix(in srgb,var(--zone) 34%,#fff)}.official-hero .official-zone strong{font-size:13px;line-height:1.45}.official-hero .official-zone small{color:#34495e;font-size:11px;line-height:1.4}.official-hero .official-pointer{display:block;background:#124e89;color:white;border-radius:6px;padding:4px 3px;font-size:11px;font-weight:800;line-height:1.4}.official-hero .official-track{position:relative;height:7px;border-radius:5px;background:var(--zone);margin:5px 3px}.official-hero .official-dot{position:absolute;top:50%;width:13px;height:13px;border:2px solid #124e89;border-radius:50%;background:white;transform:translate(-50%,-50%)}.official-hero .official-reference{border-left:4px solid #4779b7;background:#ffffffbb;border-radius:8px;padding:12px;margin:10px 0;font-size:14px;line-height:1.65}.official-hero .official-flow{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.official-hero .official-flow>span{flex:1;min-width:min(100%,105px);border:1px solid #9eb6cc;padding:8px;border-radius:8px;background:#ffffffbb;text-align:center;font-size:12px;font-weight:700}.world526-dark-ink .official-hero,.official-hero.dark-preview{background:radial-gradient(ellipse at 90% 4%,#24476b,transparent 65%),#152638;color:#e6eef8}.world526-dark-ink .official-hero .official-meta{color:#c6d8ec}.world526-dark-ink .official-hero a{color:#a8d7ff}.world526-dark-ink .official-hero .official-value-row,.world526-dark-ink .official-hero .official-reference,.world526-dark-ink .official-hero .official-flow>span{background:#21374d;color:#e6eef8}.world526-dark-ink .official-hero .official-big{color:#c6e4ff}.world526-dark-ink .official-hero .official-state{background:#30465d;color:#e6eef8}@media(max-width:480px){.official-hero .official-zones{grid-template-columns:repeat(2,minmax(0,1fr))}.official-hero .official-zone{min-height:90px}}`;
    style.textContent += `.official-hero .official-compare{display:grid;gap:12px;background:#ffffffb0;border-radius:12px;padding:12px;margin:10px 0}.official-hero .official-compare-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px;font-size:13px}.official-hero .official-compare-row b{white-space:nowrap;color:#145b8f}.official-hero .official-compare-track{grid-column:1/-1;height:13px;border-radius:8px;background:#c8d8e7;overflow:hidden}.official-hero .official-compare-track span{display:block;height:100%;background:linear-gradient(90deg,#83b9dd,#2779b0);border-radius:8px}.official-hero .official-deviation{padding:12px;border-radius:12px;background:#ffffffb0;margin:10px 0}.official-hero .official-deviation-labels{display:flex;justify-content:space-between;font-size:12px;gap:4px}.official-hero .official-deviation-track{position:relative;height:20px;border-radius:8px;background:linear-gradient(90deg,#77b4e7,#e9f3fa 49%,#53667b 50%,#fff0dc 51%,#e69b66);margin:10px 0}.official-hero .official-deviation-value{display:block;text-align:center;margin:8px 0;color:#145b8f}.world526-dark-ink .official-hero .official-compare,.world526-dark-ink .official-hero .official-deviation{background:#21374d;color:#e6eef8}.world526-dark-ink .official-hero .official-compare-row b,.world526-dark-ink .official-hero .official-deviation-value{color:#c6e4ff}`;
    style.textContent += `.world523-dialog .world528-wiki-intro,.world523-dialog .world528-wiki-difference{border-radius:10px;border:1px solid #859bb833;padding:10px 12px;margin:9px 0;line-height:1.85}.world523-dialog .world528-wiki-intro{border-left:4px solid #3988b7;background:#3988b70a}.world523-dialog .world528-wiki-difference{border-left:4px solid #b78a35;background:#b78a350a}.world523-dialog .world528-wiki h4{margin:0 0 7px;font-size:14px}.world523-dialog .world528-wiki p.world526-editorial{margin:8px 0;overflow-wrap:anywhere}`;
    document.head.append(style);
    dialog = E('dialog', null, 'world523-dialog');
    dialog.setAttribute('aria-labelledby', 'world523-title');
    main = E('div', null, 'world523-main');
    dialog.append(main);
    document.body.append(dialog);
    let backdropPressed = false;
    const outsideDialog = (event) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.target === dialog &&
        (event.clientX < rect.left ||
          event.clientX >= rect.right ||
          event.clientY < rect.top ||
          event.clientY >= rect.bottom)
      );
    };
    dialog.addEventListener('pointerdown', (event) => {
      backdropPressed = event.button === 0 && outsideDialog(event);
    });
    dialog.addEventListener('pointercancel', () => {
      backdropPressed = false;
    });
    dialog.addEventListener('click', (event) => {
      if (backdropPressed && dialog.open && outsideDialog(event)) dialog.close();
      backdropPressed = false;
    });
    dialog.addEventListener('close', () => {
      backdropPressed = false;
      if (dialog.open) return;
      if (context?.depthSelector) rememberDepth(context);
      serial++;
      context = null;
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    });
  }
  function shell(title, trigger) {
    init();
    if (trigger) returnFocus = trigger;
    main.replaceChildren();
    let top = E('div', null, 'world523-top'),
      h = E('h2', title);
    h.id = 'world523-title';
    top.append(
      h,
      button('閉じる', () => dialog.close()),
    );
    main.append(top);
    header = E('div');
    tabbar = E('div', null, 'world523-tabs');
    body = E('section');
    footer = E('footer', null, 'world523-footer');
    main.append(header, tabbar, body, footer);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    return ++serial;
  }
  function related(parent, c) {
    if (!c.entry?.related_metrics?.length) return;
    parent.append(E('h3', '関連観測項目'));
    let bar = E('div', null, 'world523-actions');
    for (let r of c.entry.related_metrics) {
      let m = c.b.metric(r.id);
      if (m)
        bar.append(
          button(m.name + '（' + r.relation + '）', () => open(c.b, m.id, c.day, null, null, null)),
        );
    }
    parent.append(bar);
  }
  function studyFooter(c) {
    if (context !== c) return;
    footer.replaceChildren();
    let s = c.b.study()[c.id] || {};
    footer.append(
      E('h3', '学習状態'),
      E('small', '個人の学習記録・既存の端末保存／認証同期を使用。開いただけでは変更しません。'),
    );
    let actions = E('div', null, 'world523-actions'),
      msg = E('small');
    let busy = false;
    async function save(p) {
      if (busy) return;
      busy = true;
      for (let b of actions.querySelectorAll('button')) b.disabled = true;
      try {
        await c.b.saveStudy(c.id, p);
        if (context === c) {
          studyFooter(c);
          footer.append(
            E('small', '端末保存確認済み。クラウド同期は既存同期表示で確認してください。'),
          );
        }
      } catch (e) {
        msg.textContent = '保存未確認：' + e.message;
      } finally {
        busy = false;
        for (let b of actions.querySelectorAll('button')) b.disabled = false;
      }
    }
    for (let t of states) {
      let b = button(t, () => save({ status: t }));
      b.setAttribute('aria-pressed', String((s.status || '未学習') === t));
      actions.append(b);
    }
    let fav = button(s.favorite ? '★ お気に入り解除' : '☆ お気に入り登録', () =>
      save({ favorite: !s.favorite }),
    );
    fav.setAttribute('aria-pressed', String(!!s.favorite));
    actions.append(fav);
    footer.append(
      actions,
      msg,
      E(
        'small',
        s.updated_at ? '最終学習操作：' + c.b.dateFmt(s.updated_at) : '最終学習操作：未記録',
      ),
    );
    if (c.entry?.references?.length) {
      footer.append(E('h3', '学習解説の出典'));
      for (let r of c.entry.references) {
        let p = E('p');
        p.append(safeLink(r.url, r.title + ' ↗'));
        p.append(
          E(
            'small',
            [r.organization, r.section, '参照確認：' + r.checked_at].filter(Boolean).join(' ｜ '),
          ),
        );
        footer.append(p);
      }
    }
  }
  function showHeader(c) {
    header.replaceChildren();
    let p = c.r?.payload,
      h = E('div', null, 'world523-head');
    let icon = E('div', c.id, 'world523-icon');
    let iconPath = c.b.icon?.(c.id) || c.icon;
    if (iconPath) {
      try {
        let u = new URL(iconPath, document.baseURI);
        if (
          u.origin === new URL(document.baseURI).origin &&
          ['http:', 'https:'].includes(u.protocol)
        ) {
          let img = E('img', null, 'world523-icon');
          img.src = u.href;
          img.alt = '';
          img.onerror = () => img.replaceWith(icon);
          h.append(img);
        } else h.append(icon);
      } catch {
        h.append(icon);
      }
    } else h.append(icon);
    let txt = E('div');
    txt.append(
      E('small', c.id + ' ｜ ' + c.b.groups[c.m.category]),
      E('h2', c.entry?.title_ja || c.m.name),
      E('small', [c.entry?.title_en, c.entry?.abbreviation].filter(Boolean).join(' ｜ ')),
      E('div', c.r ? c.b.value(c.r) : '— 未取得', 'world523-value'),
    );
    h.append(txt);
    header.append(
      h,
      E('small', '選択日：' + c.day + ' ｜ ' + (c.entry?.content_status || '解説準備中')),
    );
    if (fallback524.has('manifest.json') || fallback524.has(c.m.category + '.json'))
      header.append(
        E(
          'small',
          '同梱の初期解説を表示中（公開JSONを読み込めませんでした）。配置を確認してください。',
        ),
      );
    if (c.editorialFallback)
      header.append(E('small', '個別解説の注意：既存の利用可能な解説を表示しています。' + c.error));
    if (c.id === 'WX.04' && p)
      header.append(
        E('small', '上の代表値は有効時刻の平均。時別24値は「数値の評価」で確認できます。'),
      );
    if (c.seriesLoading) {
      header.append(E('p', '全測定局と比較日を読み込み中…'));
      return;
    }
    if (c.seriesError) {
      header.append(
        E('p', '全局読込失敗：' + c.seriesError + '（以下は読込済み系列のみ）'),
        button('全局再読込', () => loadSeries(c, serial)),
      );
    }
    if (c.seriesStates && [...c.seriesStates.values()].includes('error'))
      header.append(
        E('small', '比較日の一部は読込失敗。未保存とは断定しません。'),
        button('比較日再読込', () => loadSeries(c, serial)),
      );
    if (c.b.osakaAirSupports?.(c.id) && typeof c.b.osakaAirHeader === 'function') {
      c.b.osakaAirHeader(c, header, () => {
        showHeader(c);
        draw(c);
      });
      return;
    }
    if (c.id === 'AIR.07' && typeof c.b.air07RegionHeader === 'function') {
      c.b.air07RegionHeader(c, header, () => {
        showHeader(c);
        draw(c);
      });
      return;
    }
    if (c.rows.length > 1) {
      let label = E('label', '表示系列：'),
        sel = E('select');
      for (let [i, r] of c.rows.entries())
        sel.append(
          new Option(
            c.b.source(r) +
              ' ｜ ' +
              c.b.type(r) +
              ' ｜ ' +
              (r.payload.location?.name || r.location_id) +
              ' ｜ ' +
              r.local_date,
            i,
          ),
        );
      sel.value = String(Math.max(0, c.rows.indexOf(c.r)));
      sel.onchange = () => {
        c.r = c.rows[Number(sel.value)];
        c.history = null;
        c.historyError = '';
        c.days = 0;
        c.busy = false;
        c.request++;
        showHeader(c);
        draw(c);
      };
      label.append(sel);
      header.append(label);
    }
    if (p) {
      const periodLabel = c.b.periodic(c.id) ? p.extra?.period_label || c.r.local_date : '';
      const targetDate = c.r.local_date;
      const suffix = periodLabel || targetDate !== c.day ? '（選択日とは別）' : '';
      const dateLabel = c.b.referenceDateLabel
        ? c.b.referenceDateLabel(targetDate, c.day, periodLabel)
        : (periodLabel || targetDate) + suffix;
      header.append(
        E(
          'small',
          (periodLabel ? '対象期間：' : '対象日：') +
            dateLabel +
            ' ｜ ' +
            (p.location?.name || c.r.location_id) +
            ' ｜ ' +
            c.b.type(c.r),
        ),
        E(
          'small',
          '対象区間：' +
            c.b.dateFmt(p.valid_from) +
            ' ～ ' +
            c.b.dateFmt(p.valid_to) +
            '（終端除外）',
        ),
        E('small', '取得：' + c.b.dateFmt(p.fetched_at) + ' ｜ ' + c.b.source(c.r)),
        safeLink(p.source_url, '観測データ原典 ↗'),
      );
      if (c.b.partial(c.r)) header.append(E('small', '不完全な集計：比較対象外'));
    } else {
      header.append(
        E('small', c.b.missing(c.m)),
        E(
          'small',
          '単位：' + (c.entry?.unit || c.m.unit || '未確定') + '（解説上の単位。実データは未取得）',
        ),
      );
      if (c.m.candidate_url) header.append(safeLink(c.m.candidate_url, '観測提供元候補 ↗'));
    }
  }
  function formula(parent, f) {
    let d = E('div', null, 'world523-formula');
    if (f.kind === 'tec') {
      let ns = 'http://www.w3.org/1998/Math/MathML',
        m = (t, v) => {
          let n = document.createElementNS(ns, t);
          if (v) n.textContent = v;
          return n;
        };
      let math = m('math');
      math.setAttribute('display', 'block');
      let sub = m('msub');
      sub.append(m('mi', 'n'), m('mi', 'e'));
      let integral = m('msub');
      integral.append(m('mo', '∫'), m('mi', 'L'));
      math.append(m('mi', 'TEC'), m('mo', '='), integral, sub, m('mi', 'd'), m('mi', 's'));
      d.append(math);
    } else d.append(E('strong', f.expression));
    parent.append(d, E('small', f.note || ''));
  }
  /* @NEXUS_ENC_FIGURES@ */
  function figures(parent, entry) {
    for (let f of entry.figures || []) {
      if (!/^figures\/[A-Z]+\.\d+\/[a-z0-9_-]+\.(svg|png|jpg|jpeg|webp)$/.test(f.path)) continue;
      let fig = E('figure'),
        img = E('img');
      img.src = url(f.path);
      if (f.path === 'figures/SW.20/tec-path.svg')
        img.onerror = () => {
          img.onerror = null;
          img.src =
            'data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20680%20340%22%20role%3D%22img%22%20aria-labelledby%3D%22title%20desc%22%3E%3Ctitle%20id%3D%22title%22%3EVTEC%E3%81%A8STEC%E3%81%AE%E6%A8%A1%E5%BC%8F%E5%9B%B3%3C%2Ftitle%3E%3Cdesc%20id%3D%22desc%22%3E%E5%9C%B0%E4%B8%8A%E5%8F%97%E4%BF%A1%E6%A9%9F%E3%81%8B%E3%82%89%E9%89%9B%E7%9B%B4%E6%96%B9%E5%90%91%E3%81%8A%E3%82%88%E3%81%B3%E6%96%9C%E3%82%81%E3%81%AE%E8%A1%9B%E6%98%9F%E6%96%B9%E5%90%91%E3%81%B8%E3%81%AE%E9%9B%BB%E5%AD%90%E5%AF%86%E5%BA%A6%E7%A9%8D%E5%88%86%E3%82%92%E7%A4%BA%E3%81%99%E3%80%82%E7%B8%AE%E5%B0%BA%E4%B8%8D%E5%90%8C%E3%80%82%3C%2Fdesc%3E%3Crect%20width%3D%22680%22%20height%3D%22340%22%20rx%3D%2216%22%20fill%3D%22%23f1f5f9%22%2F%3E%3Cpath%20d%3D%22M0%20250%20Q340%20170%20680%20250%20L680%20340%20H0Z%22%20fill%3D%22%238dc9a0%22%2F%3E%3Cpath%20d%3D%22M0%20125%20Q340%2045%20680%20125%20L680%20199%20Q340%20119%200%20199Z%22%20fill%3D%22%239fc7f2%22%2F%3E%3Ctext%20x%3D%2240%22%20y%3D%22150%22%20fill%3D%22%23183451%22%20font-size%3D%2218%22%3E%E9%9B%BB%E9%9B%A2%E5%9C%8F%EF%BC%88%E9%9B%BB%E5%AD%90%E5%AF%86%E5%BA%A6%20n%E2%82%91%EF%BC%89%3C%2Ftext%3E%3Cg%20fill%3D%22%23356db0%22%20opacity%3D%22.65%22%3E%3Ccircle%20cx%3D%22110%22%20cy%3D%22172%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22195%22%20cy%3D%22145%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22260%22%20cy%3D%22122%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22320%22%20cy%3D%22140%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22410%22%20cy%3D%22115%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22487%22%20cy%3D%22142%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22566%22%20cy%3D%22161%22%20r%3D%224%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M260%20209%20V50%22%20stroke%3D%22%2317695d%22%20stroke-width%3D%225%22%20stroke-dasharray%3D%228%205%22%2F%3E%3Cpath%20d%3D%22M260%20209%20L570%2032%22%20stroke%3D%22%23b74742%22%20stroke-width%3D%225%22%2F%3E%3Ccircle%20cx%3D%22260%22%20cy%3D%22209%22%20r%3D%228%22%20fill%3D%22%23172e48%22%2F%3E%3Cg%20transform%3D%22translate%28570%2032%29%22%20fill%3D%22%232e4f77%22%3E%3Crect%20x%3D%22-10%22%20y%3D%22-12%22%20width%3D%2220%22%20height%3D%2224%22%20rx%3D%222%22%2F%3E%3Crect%20x%3D%22-44%22%20y%3D%22-6%22%20width%3D%2230%22%20height%3D%2212%22%2F%3E%3Crect%20x%3D%2214%22%20y%3D%22-6%22%20width%3D%2230%22%20height%3D%2212%22%2F%3E%3C%2Fg%3E%3Cg%20font-family%3D%22sans-serif%22%20fill%3D%22%23172e48%22%20font-size%3D%2217%22%3E%3Ctext%20x%3D%22274%22%20y%3D%2275%22%3EVTEC%EF%BC%88%E9%89%9B%E7%9B%B4%EF%BC%89%3C%2Ftext%3E%3Ctext%20x%3D%22425%22%20y%3D%2277%22%3ESTEC%EF%BC%88%E6%96%9C%E3%82%81%EF%BC%89%3C%2Ftext%3E%3Ctext%20x%3D%22205%22%20y%3D%22238%22%3E%E5%9C%B0%E4%B8%8A%E5%8F%97%E4%BF%A1%E6%A9%9F%3C%2Ftext%3E%3Ctext%20x%3D%22530%22%20y%3D%2221%22%3EGNSS%E8%A1%9B%E6%98%9F%3C%2Ftext%3E%3Ctext%20x%3D%2220%22%20y%3D%22310%22%3E%E8%87%AA%E4%BD%9C%E6%A8%A1%E5%BC%8F%E5%9B%B3%E3%83%BB%E7%B8%AE%E5%B0%BA%E4%B8%8D%E5%90%8C%3C%2Ftext%3E%3C%2Fg%3E%3C%2Fsvg%3E%0A';
        };
      if (figures525[f.path])
        img.onerror = () => {
          img.onerror = null;
          img.src = figures525[f.path];
        };
      img.loading = 'lazy';
      img.alt = f.alt;
      fig.append(img, E('figcaption', f.caption + ' ｜ ' + f.source));
      parent.append(fig);
    }
  }
  function latest(c, rows) {
    let map = new Map();
    for (let r of rows) {
      if (!c.r || c.b.key(r) !== c.b.key(c.r) || r.local_date > c.r.local_date) continue;
      let old = map.get(r.local_date);
      if (!old || String(r.payload.fetched_at) >= String(old.payload.fetched_at))
        map.set(r.local_date, r);
    }
    return map;
  }
  function graph(parent, points, end, start) {
    if (!points.length) return;
    let ns = 'http://www.w3.org/2000/svg',
      svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 620 200');
    svg.setAttribute('class', 'world523-chart');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '同一系列の保存値時系列、欠測区間は線を結ばない');
    let put = (tag, a, t) => {
      let e = document.createElementNS(ns, tag);
      for (let [k, v] of Object.entries(a)) e.setAttribute(k, v);
      if (t != null) e.textContent = t;
      svg.append(e);
      return e;
    };
    let vs = points.map((x) => x[1]),
      lo = Math.min(...vs),
      hi = Math.max(...vs),
      span = hi - lo || 1,
      days = (Date.parse(end) - Date.parse(start)) / 864e5 || 1,
      xx = (d) => 55 + ((Date.parse(d) - Date.parse(start)) / 864e5 / days) * 540,
      yy = (v) => 160 - ((v - lo) / span) * 130;
    for (let n = 0; n <= 4; n++) {
      let v = lo + (span * n) / 4;
      put('line', {
        x1: 55,
        x2: 595,
        y1: yy(v),
        y2: yy(v),
        stroke: 'currentColor',
        opacity: '.15',
      });
      put(
        'text',
        { x: 49, y: yy(v) + 4, 'text-anchor': 'end', 'font-size': '10', fill: 'currentColor' },
        fmt(v),
      );
    }
    let prev;
    for (let [d, v] of points) {
      if (prev && Date.parse(d) - Date.parse(prev[0]) === 864e5)
        put('line', {
          x1: xx(prev[0]),
          x2: xx(d),
          y1: yy(prev[1]),
          y2: yy(v),
          stroke: '#239786',
          'stroke-width': 2,
        });
      let p = put('circle', { cx: xx(d), cy: yy(v), r: 3, fill: '#239786' });
      let t = document.createElementNS(ns, 'title');
      t.textContent = d + ' ' + fmt(v);
      p.append(t);
      prev = [d, v];
    }
    put('text', { x: 55, y: 185, 'font-size': '11', fill: 'currentColor' }, start);
    put(
      'text',
      { x: 595, y: 185, 'font-size': '11', fill: 'currentColor', 'text-anchor': 'end' },
      end,
    );
    parent.append(svg);
  }
  function summaryStats(a) {
    let x = [...a].sort((a, b) => a - b),
      mean = x.reduce((s, v) => s + v, 0) / x.length,
      sd = Math.sqrt(x.reduce((s, v) => s + (v - mean) ** 2, 0) / x.length);
    return {
      mean,
      sd,
      min: x[0],
      max: x.at(-1),
      median: (x[Math.floor((x.length - 1) / 2)] + x[Math.floor(x.length / 2)]) / 2,
    };
  }
  function hourly525(c) {
    const p = c.r?.payload,
      e = p?.extra || {},
      v = e.hourly_values;
    body.append(E('h3', '選択系列の時別気温（JST）'));
    if (
      !Array.isArray(v) ||
      v.length !== 24 ||
      e.hourly_start_jst !== c.r.local_date + 'T00:00' ||
      e.variable !== 'temperature_2m' ||
      p.canonical_unit !== '℃' ||
      !v.every((x) => x === null || Number.isFinite(x))
    ) {
      body.append(
        E('p', '時別配列が未取得、または時刻・単位の照合不可。平均値から時別値を復元しません。'),
      );
      return;
    }
    const a = v.filter(Number.isFinite);
    body.append(
      E('small', '有効 ' + a.length + ' / 24時刻。選択レコードの値のみ。欠測時刻は—、補間なし。'),
    );
    if (a.length) {
      let ns = 'http://www.w3.org/2000/svg',
        svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 600 200');
      svg.setAttribute('class', 'world523-chart');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', '選択日の時別気温グラフ');
      const put = (tag, attrs, t) => {
        let n = document.createElementNS(ns, tag);
        for (let [k, z] of Object.entries(attrs)) n.setAttribute(k, z);
        if (t != null) n.textContent = t;
        svg.append(n);
        return n;
      };
      let lo = Math.min(...a),
        hi = Math.max(...a),
        span = hi - lo || 1,
        xx = (i) => 50 + i * 23,
        yy = (x) => 150 - ((x - lo) / span) * 110;
      for (let j = 0; j <= 4; j++) {
        let x = lo + (span * j) / 4;
        put('line', {
          x1: 50,
          y1: yy(x),
          x2: 579,
          y2: yy(x),
          stroke: 'currentColor',
          opacity: '.14',
        });
        put(
          'text',
          { x: 44, y: yy(x) + 4, 'text-anchor': 'end', 'font-size': '11', fill: 'currentColor' },
          fmt(x),
        );
      }
      for (let i = 0; i < 24; i++) {
        if (!Number.isFinite(v[i])) continue;
        if (i > 0 && Number.isFinite(v[i - 1]))
          put('line', {
            x1: xx(i - 1),
            y1: yy(v[i - 1]),
            x2: xx(i),
            y2: yy(v[i]),
            stroke: '#239786',
            'stroke-width': 2,
          });
        put('circle', { cx: xx(i), cy: yy(v[i]), r: 3, fill: '#239786' });
      }
      for (let i of [0, 6, 12, 18, 23])
        put(
          'text',
          { x: xx(i), y: 175, 'text-anchor': 'middle', 'font-size': '11', fill: 'currentColor' },
          i + '時',
        );
      body.append(svg);
    }
    table(
      body,
      v.map((x, i) => [
        String(i).padStart(2, '0') + ':00',
        Number.isFinite(x) ? fmt(x) + ' ℃' : '—',
      ]),
    );
    body.append(E('small', '過去の同時刻比較は未実装。以下に日代表平均の比較を示します。'));
  }
  function evaluate(c) {
    section(
      body,
      '評価方法',
      c.entry?.evaluation_rules?.description ||
        '個別の評価ルールは準備中。保存済みの同一系列の基準日差を表示します。',
    );
    let r = c.r;
    if (!r) {
      body.append(E('p', '判定不可：選択日の有効な数値なし。'));
      return;
    }
    if (c.id === 'WX.04') hourly525(c);
    let rows = [[c.id === 'WX.04' ? '日代表平均' : '現在値', c.b.value(r)]];
    let map = latest(c, [...c.b.known(r), ...(c.seriesPrior || []), ...(c.history || []), r]);
    for (let [label, d] of c.b.compareDates(r)) {
      let prior = map.get(d) || c.b.prior(r, d),
        z = c.b.change(r, prior);
      rows.push(
        [label + '値（' + (d || '—') + '）', prior ? c.b.value(prior) : '—'],
        [label + '差', z.text + ' ｜ ' + z.note],
      );
    }
    table(body, rows);
    if (c.b.periodic(c.id)) {
      body.append(E('small', '期間統計は日次平均・日次Zスコアの対象外。前月／前年比較のみ。'));
      return;
    }
    if (!c.b.numeric(r) || c.b.partial(r) || !c.entry?.evaluation_rules?.scalar) {
      body.append(E('p', '判定不可：数値・完全性・項目別評価ルールのいずれかが不足。'));
      return;
    }
    let actions = E('div', null, 'world523-actions');
    for (let n of [30, 366]) {
      let b = button(n === 30 ? '過去30日を照会' : '過去1年を照会', async () => {
        let req = ++c.request;
        c.busy = true;
        c.historyError = '';
        draw(c);
        try {
          let h = await c.b.history(r, n);
          if (context !== c || c.request !== req) return;
          c.history = h;
          c.days = n;
        } catch (e) {
          if (context === c && c.request === req) c.historyError = e.message;
        } finally {
          if (context === c && c.request === req) {
            c.busy = false;
            if (c.tab === 2) draw(c);
          }
        }
      });
      b.disabled = c.busy;
      actions.append(b);
    }
    body.append(actions);
    if (c.busy) body.append(E('small', '同一系列の保存履歴を照会中…'));
    if (c.entry.evaluation_rules.market && c.history) {
      let prior = [...latest(c, c.history)]
        .filter(([d, x]) => d < r.local_date && c.b.numeric(x) && !c.b.partial(x))
        .sort((a, b) => b[0].localeCompare(a[0]))[0];
      if (prior) {
        let z = c.b.change(r, prior[1]);
        table(body, [
          ['直前の保存営業日（欠測有無は未確認）', prior[0] + ' ｜ ' + c.b.value(prior[1])],
          ['その日との差', z.text],
        ]);
      }
    }
    if (c.historyError) body.append(E('p', '比較履歴の読込失敗：' + c.historyError));
    if (!c.history) {
      body.append(
        E('small', '平均・分布は明示的な履歴照会後に算出します。公式平年値は未登録です。'),
      );
      return;
    }
    map = latest(c, c.history);
    map.set(r.local_date, r);
    let valid = [...map].filter(([d, x]) => c.b.numeric(x) && !c.b.partial(x));
    let prev = valid.filter(([d]) => d < r.local_date),
      unit = r.payload.canonical_unit || '',
      v = r.payload.value_numeric,
      stats = [];
    const market = c.entry.evaluation_rules.market === true;
    for (let n of [7, 30, 365]) {
      if (c.days < n) {
        stats.push([n + '日平均', '—（期間未照会）']);
        continue;
      }
      let start = c.b.shift(r.local_date, -n),
        a = prev.filter(([d]) => d >= start).map(([d, x]) => x.payload.value_numeric),
        min = market ? Math.max(3, Math.ceil(n * 0.45)) : Math.max(3, Math.ceil(n * 0.7));
      stats.push([
        n + '日平均（現在日除外）',
        a.length >= min
          ? fmt(summaryStats(a).mean) +
            ' ' +
            unit +
            ' ｜ ' +
            a.length +
            '/' +
            n +
            '暦日保存（' +
            (n - a.length) +
            '日値なし・' +
            (market ? '休場含む' : '欠測等含む') +
            '）'
          : '比較データ不足（' + a.length + '/' + n + '暦日、必要 ' + min + '）',
      ]);
      if (n === 30 && a.length >= min) {
        let s = summaryStats(a);
        stats.push(
          ['30日標準偏差（母標準偏差）', fmt(s.sd) + ' ' + unit],
          [
            '30日Zスコア（記述統計）',
            s.sd > 0 ? fmt((v - s.mean) / s.sd) : '判定不可（標準偏差0）',
          ],
          [
            '30日パーセンタイル（同値中順位）',
            fmt(
              (100 * (a.filter((x) => x < v).length + 0.5 * a.filter((x) => x === v).length)) /
                a.length,
            ) + '%',
          ],
          [
            '30日最大／最小／中央値',
            fmt(s.max) + ' / ' + fmt(s.min) + ' / ' + fmt(s.median) + ' ' + unit,
          ],
        );
      }
    }
    let yd = new Date(r.local_date + 'T00:00:00Z');
    let mon = yd.getUTCMonth();
    yd.setUTCFullYear(yd.getUTCFullYear() - 1);
    let yr = yd.getUTCMonth() === mon ? map.get(yd.toISOString().slice(0, 10)) : null;
    stats.push(
      [
        '前年同日',
        c.days >= 366 && yr && c.b.numeric(yr) && !c.b.partial(yr) ? c.b.value(yr) : '—',
      ],
      ['公式平年値・平年偏差', '未登録（保存履歴平均とは別）'],
      ['異常度・管理基準判定', '判定不可（公式基準・季節別分布未整備）'],
    );
    table(body, stats);
    body.append(
      E(
        'small',
        '平均・分布は保存済み最新版の記述統計。予報・実測は混ぜず、季節性・発表時点の違いを補正した異常判定ではありません。',
      ),
    );
    let start = c.b.shift(r.local_date, -c.days);
    graph(
      body,
      valid
        .filter(([d]) => d >= start)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([d, x]) => [d, x.payload.value_numeric]),
      r.local_date,
      start,
    );
  }
  /* Structured editorial articles: all content is inserted as text, never HTML. */
  let math526Promise;
  function math526() {
    if (math526Promise) return math526Promise;
    math526Promise = new Promise((resolve, reject) => {
      if (window.MathJax?.tex2svgPromise) {
        reject(Error('既存MathJaxとの競合を回避'));
        return;
      }
      window.MathJax = {
        loader: { load: [] },
        tex: { packages: ['base', 'ams'], maxBuffer: 8192, maxMacros: 1000 },
        svg: { fontCache: 'none' },
        options: { enableAssistiveMml: false, enableMenu: false },
        startup: { typeset: false },
      };
      let s = E('script');
      s.src = url('vendor/mathjax/tex-svg-full.js');
      s.onload = () => {
        let p = window.MathJax?.startup?.promise;
        if (!p) {
          reject(Error('MathJax初期化不可'));
          return;
        }
        p.then(() => resolve(window.MathJax), reject);
      };
      s.onerror = () => {
        s.remove();
        reject(Error('数式ライブラリ未取得'));
      };
      document.head.append(s);
    }).catch((e) => {
      math526Promise = null;
      throw e;
    });
    return math526Promise;
  }
  function mathNode526(parent, latex, note = '', inline = false) {
    const wrap = E(inline ? 'span' : 'div', null, inline ? 'world526-inline' : 'world526-equation');
    const waiting = E('span', '数式を表示中…');
    wrap.append(waiting);
    parent.append(wrap);
    if (note) parent.append(E('p', note, 'world526-note'));
    if (
      typeof latex !== 'string' ||
      latex.length > 8192 ||
      /\\(?:require|href|url|html\w*|class|style|cssId|unicode|includegraphics|input|def|gdef|edef|newcommand|renewcommand|catcode|csname|let)\b/i.test(
        latex,
      )
    ) {
      waiting.textContent = '数式の安全性を確認できません。' + note;
      return;
    }
    math526()
      .then((m) => m.tex2svgPromise(latex, { display: !inline }))
      .then((node) => {
        if (!wrap.isConnected) return;
        if (node.querySelector('[data-mml-node="merror"]')) throw Error('数式構文エラー');
        node.setAttribute('aria-label', note || latex);
        for (const a of node.querySelectorAll('mjx-assistive-mml'))
          a.style.cssText =
            'position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip-path:inset(50%)!important;white-space:nowrap!important';
        wrap.replaceChildren(node);
      })
      .catch(() => {
        if (wrap.isConnected) {
          wrap.replaceChildren(E('span', '数式の描画不可。記号・関係は直後の説明を参照。'));
          let d = E('details');
          d.append(E('summary', '数式原文（代替表示）'), E('code', latex));
          wrap.append(d);
        }
      });
  }
  function prose526(parent, text, cls) {
    for (const piece of text.split(/(\\\[.*?\\\])/gs)) {
      if (!piece) continue;
      if (piece.startsWith('\\[') && piece.endsWith('\\]')) {
        mathNode526(parent, piece.slice(2, -2));
        continue;
      }
      const p = E('p', null, cls);
      let last = 0;
      for (const m of piece.matchAll(/\\\((.*?)\\\)/gs)) {
        p.append(document.createTextNode(piece.slice(last, m.index)));
        mathNode526(p, m[1], '', true);
        last = m.index + m[0].length;
      }
      p.append(document.createTextNode(piece.slice(last)));
      parent.append(p);
    }
  }
  function figure526(parent, entry, id) {
    let f = entry.article.figures?.[id];
    if (!f || !/^figures\/[A-Z]+\.\d+\/[a-z0-9_-]+\.(svg|png|jpg|jpeg|webp)$/.test(f.path)) return;
    let fig = E('figure', null, 'world526-figure'),
      img = E('img');
    img.src = url(f.path);
    img.loading = 'lazy';
    img.alt = f.alt;
    img.onerror = () => {
      img.replaceWith(E('p', '図解ファイル未取得：' + f.alt));
    };
    fig.append(img, E('figcaption', f.caption), E('small', f.source));
    parent.append(fig);
  }
  function sim526(parent, id) {
    const card = E('section', null, 'world526-sim');
    card.append(E('h4', id === 'lag' ? '操作教材｜熱の蓄積と時間遅れ' : '操作教材｜熱収支の配分'));
    let ctl = E('div', null, 'world526-sliders'),
      result = E('div', null, 'world526-result');
    result.setAttribute('aria-live', 'polite');
    card.append(ctl, result);
    function slider(title, min, max, step, value, unit) {
      let l = E('label'),
        n = E('span'),
        i = E('input');
      i.type = 'range';
      i.min = min;
      i.max = max;
      i.step = step;
      i.value = value;
      l.append(n, i);
      ctl.append(l);
      let update = () => {
        n.textContent = title + '：' + i.value + ' ' + unit;
      };
      i.addEventListener('input', () => {
        update();
        draw();
      });
      update();
      return i;
    }
    let a, b, c, d;
    function draw() {
      if (!a || !b) return;
      result.replaceChildren();
      if (id === 'lag') {
        let tau = +a.value,
          F = +b.value,
          w = (2 * Math.PI) / 24,
          phi = Math.atan(w * tau),
          lag = phi / w,
          amp = F / Math.sqrt(1 + (w * tau) ** 2);
        result.append(E('strong', '温度の振幅：' + fmt(amp) + ' K ／ 遅れ：' + fmt(lag) + ' 時間'));
        let ns = 'http://www.w3.org/2000/svg',
          svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 500 200');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', '正弦波強制と温度応答の計算曲線');
        function put(tag, attrs, t) {
          let n = document.createElementNS(ns, tag);
          for (let [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
          if (t) n.textContent = t;
          svg.append(n);
        }
        for (let t of [0, 6, 12, 18, 24]) {
          let x = 34 + 18 * t;
          put('line', { x1: x, x2: x, y1: 12, y2: 164, stroke: 'currentColor', opacity: 0.15 });
          put(
            'text',
            { x, y: 181, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 12 },
            t + 'h',
          );
        }
        for (let [color, fn] of [
          ['#d18b20', (t) => F * Math.cos(w * (t - 12))],
          ['#c84e32', (t) => amp * Math.cos(w * (t - 12) - phi)],
        ]) {
          put('polyline', {
            points: Array.from({ length: 97 }, (_, i) => {
              let t = i / 4;
              return 34 + 18 * t + ',' + (88 - (65 * fn(t)) / Math.max(F, 1));
            }).join(' '),
            fill: 'none',
            stroke: color,
            'stroke-width': 3,
          });
        }
        result.append(
          svg,
          E(
            'small',
            '橙：平衡温度の強制、赤：温度応答。縦軸は強制振幅基準。24時間周期・線形一層モデル。実際の気温予報ではありません。',
          ),
        );
      } else if (c && d) {
        let rn = +a.value,
          h = +b.value,
          le = +c.value,
          g = +d.value,
          storage = rn - h - le - g;
        result.append(
          E('strong', '蓄熱率：' + fmt(storage) + ' W/m²'),
          E(
            'p',
            storage > 0
              ? '対象層にエネルギーが蓄積される条件です。'
              : storage < 0
                ? '対象層からエネルギーが失われる条件です。'
                : '対象層のエネルギー収支は釣り合っています。',
          ),
        );
        let bar = E('div', null, 'world526-bars');
        for (let [name, val, col] of [
          ['正味放射', rn, '#d18b20'],
          ['顕熱', h, '#c84e32'],
          ['潜熱', le, '#178372'],
          ['地中熱', g, '#2367aa'],
        ]) {
          let row = E('div', null, 'world526-barrow'),
            track = E('div', null, 'world526-track'),
            fill = E('i');
          fill.style.width = (Math.abs(val) / Math.max(1, rn, h, le, g)) * 100 + '%';
          fill.style.background = col;
          track.append(fill);
          row.append(E('span', name + ' ' + val + ' W/m²'), track);
          bar.append(row);
        }
        result.append(
          bar,
          E(
            'small',
            '仮想の瞬間収支。人工排熱なし。入力は独立に設定できるため、物理的に実現可能とは限りません。気温への直接換算はしません。',
          ),
        );
      }
    }
    if (id === 'lag') {
      a = slider('時定数 C/k', 0, 12, 0.25, 3, 'h');
      b = slider('F₀/k（平衡温度振幅）', 1, 15, 0.5, 8, 'K');
    } else {
      a = slider('正味放射 Rn', 0, 900, 10, 500, 'W/m²');
      b = slider('顕熱 H', 0, 600, 10, 200, 'W/m²');
      c = slider('潜熱 LE', 0, 600, 10, 220, 'W/m²');
      d = slider('地中熱 G', 0, 200, 10, 50, 'W/m²');
    }
    draw();
    parent.append(card);
  }
  function evalVisual526(c) {
    if (!c.r || !c.b.numeric(c.r) || c.b.partial(c.r)) return;
    let v = c.r.payload.value_numeric;
    if (c.r.payload.canonical_unit !== '℃') return;
    const cls =
      v >= 40
        ? '酷暑日相当（40℃以上）'
        : v >= 35
          ? '猛暑日相当（35℃以上）'
          : v >= 30
            ? '真夏日相当（30℃以上）'
            : v >= 25
              ? '夏日相当（25℃以上）'
              : v < 0
                ? '真冬日相当（0℃未満）'
                : '上記の気温用語区分に該当なし';
    let panel = E('section', null, 'world526-key');
    panel.append(
      E('strong', '日最高気温の用語上の位置：' + cls),
      E(
        'p',
        '選択系列の値 ' +
          fmt(v) +
          ' ℃。モデル・解析値の場合は観測日数の確定ではありません。健康リスクや平年からの異常度ではありません。',
      ),
    );
    body.append(panel);
    if (!c.history || c.days < 30) return;
    let prior = [...latest(c, c.history)]
      .filter(
        ([d, r]) =>
          d >= c.b.shift(c.r.local_date, -30) &&
          d < c.r.local_date &&
          c.b.numeric(r) &&
          !c.b.partial(r),
      )
      .map(([d, r]) => r.payload.value_numeric);
    if (prior.length < 21) return;
    let st = summaryStats(prior),
      lo = Math.min(st.min, v),
      hi = Math.max(st.max, v),
      span = hi - lo || 1;
    let box = E('section', null, 'world526-sim');
    box.append(
      E('h4', '過去30暦日の有効保存値と現在値'),
      E('small', prior.length + '/30暦日。同一系列。現在日を平均から除外。正常範囲ではない。'),
    );
    let ns = 'http://www.w3.org/2000/svg',
      svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 500 150');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '過去保存値の範囲・平均・選択値');
    let x = (n) => 50 + ((n - lo) / span) * 400;
    function put(tag, attrs, t) {
      let n = document.createElementNS(ns, tag);
      for (let [k, z] of Object.entries(attrs)) n.setAttribute(k, z);
      if (t) n.textContent = t;
      svg.append(n);
    }
    put('line', {
      x1: x(st.min),
      x2: x(st.max),
      y1: 48,
      y2: 48,
      stroke: '#94a3b8',
      'stroke-width': 12,
      'stroke-linecap': 'round',
    });
    prior.forEach((n) => put('circle', { cx: x(n), cy: 48, r: 3, fill: '#2367aa', opacity: 0.6 }));
    put('line', {
      x1: x(st.mean),
      x2: x(st.mean),
      y1: 28,
      y2: 76,
      stroke: '#178372',
      'stroke-width': 3,
    });
    put('line', { x1: x(v), x2: x(v), y1: 25, y2: 95, stroke: '#c84e32', 'stroke-width': 3 });
    put(
      'text',
      { x: 50, y: 119, fill: 'currentColor', 'font-size': 12 },
      '最小 ' + fmt(st.min) + '℃　平均 ' + fmt(st.mean) + '℃　最大 ' + fmt(st.max) + '℃',
    );
    put('text', { x: 50, y: 138, fill: '#c84e32', 'font-size': 12 }, '選択値 ' + fmt(v) + '℃');
    box.append(svg);
    body.append(box);
  }
  const depthChoices = [
    ['L1', '30秒で理解', '定義・重要事項・代表図解', '#31946d', 20],
    ['L2', '3分で理解', '観測原理・発生メカニズム', '#4488d2', 40],
    ['L3', '15分で学習', '数式・測定機器・データ分析', '#c79a36', 70],
    ['L4', '専門探究', '全章・図・問題・実務応用', '#9060c5', 100],
  ];
  const depthTabs = ['basic', 'theory', 'evaluation', 'practice'];
  const depthMemory = new Map();
  function rememberDepth(c) {
    if (!c.entry || c.loading) return;
    c.depthPositions[c.depth] = dialog.scrollTop;
    depthMemory.set(c.id, { level: c.depth, tab: c.tab, positions: c.depthPositions });
  }
  function depthReady(c, level) {
    return level === 'L4' || !!c.entry?.learning_depth?.[level];
  }
  function selectDepth(c, level, ref = null) {
    if (context !== c || !depthReady(c, level)) return;
    c.depthPositions ??= {};
    c.depthPositions[c.depth] = dialog.scrollTop;
    c.depth = level;
    if (ref) c.tab = depthTabs.indexOf(ref.tab);
    depthMemory.set(c.id, { level, tab: c.tab, positions: c.depthPositions });
    draw(c);
    if (ref) {
      const h = document.getElementById('world526-chapter-' + ref.index);
      if (h) {
        h.tabIndex = -1;
        h.focus();
        h.scrollIntoView({ block: 'start' });
      }
    } else {
      const h = body.querySelector('h2, h3');
      if (h) {
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
      }
      if (Object.hasOwn(c.depthPositions, level)) dialog.scrollTop = c.depthPositions[level];
      else body.scrollIntoView({ block: 'start' });
    }
  }
  // Reference register: unreviewed does not mean no standard exists.
  const officialIndicatorRules = JSON.parse(
    '{"WX.01":{"org":"気象庁","kind":"予報用語","unit":"℃","period":"日最高気温","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","extra":"https://www.jma.go.jp/jma/press/2604/17a/40degree_name.html","note":"2026年4月17日酷暑日決定。該当する最上位名称を表示。熱中症危険度・警報とは別。","bands":[[null,0,"真冬日"],[0,25,"夏日・真冬日には該当しない"],[25,30,"夏日"],[30,35,"真夏日"],[35,40,"猛暑日"],[40,null,"酷暑日"]]},"WX.02":{"org":"気象庁","kind":"予報用語","unit":"℃","period":"日最低気温","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","note":"熱帯夜は夜間最低気温であり、日最低気温のみで判定しない。","bands":[[null,0,"冬日"],[0,null,"冬日には該当しない"]]},"WX.08":{"org":"気象庁","kind":"予報用語の参考目安","unit":"%","period":"相対湿度（選択集計値）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","note":"概略表現。日平均・日最低・日最高から瞬時の状態は断定しない。室内管理基準・実効湿度とは別。","bands":[[0,50,"乾燥した空気の目安"],[50,80,"中間範囲（独自表示）"],[80,100,"湿潤な空気の目安"]],"maxInclusive":true},"WX.55":{"org":"気象庁","kind":"予報用語の参考目安","unit":"%","period":"相対湿度（選択集計値）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","note":"概略表現。日平均・日最低・日最高から瞬時の状態は断定しない。室内管理基準・実効湿度とは別。","bands":[[0,50,"乾燥した空気の目安"],[50,80,"中間範囲（独自表示）"],[80,100,"湿潤な空気の目安"]],"maxInclusive":true},"WX.56":{"org":"気象庁","kind":"予報用語の参考目安","unit":"%","period":"相対湿度（選択集計値）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","note":"概略表現。日平均・日最低・日最高から瞬時の状態は断定しない。室内管理基準・実効湿度とは別。","bands":[[0,50,"乾燥した空気の目安"],[50,80,"中間範囲（独自表示）"],[80,100,"湿潤な空気の目安"]],"maxInclusive":true},"WX.20":{"org":"気象庁","kind":"予報用語","unit":"mm","period":"最大1時間雨量","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/amehyo.html","note":"日雨量・3時間雨量には適用不可。警報発表の判定ではない。","bands":[[0,10,"強雨区分未満"],[10,20,"やや強い雨"],[20,30,"強い雨"],[30,50,"激しい雨"],[50,80,"非常に激しい雨"],[80,null,"猛烈な雨"]]},"AIR.01":{"org":"環境省","kind":"環境基準（原典参照のみ）","unit":"μg/m³","period":"1日平均・1年平均","source":"https://www.env.go.jp/kijun/taiki4.html","note":"測定法・年間98パーセンタイル等を含む正式な達成評価ではない。モデル値・日最大には適用不可。 WHO 2021年指針（年平均5、24時間平均15 μg/m³）は国内環境基準と別。","reference":"1日平均35 μg/m³以下、かつ1年平均15 μg/m³以下","extra":"https://www.who.int/teams/environment-climate-change-and-health/air-quality-and-health/health-impacts/types-of-pollutants"},"AIR.16":{"org":"環境省","kind":"環境基準（原典参照のみ）","unit":"μg/m³","period":"1日平均・1年平均","source":"https://www.env.go.jp/kijun/taiki4.html","note":"測定法・年間98パーセンタイル等を含む正式な達成評価ではない。モデル値・日最大には適用不可。 WHO 2021年指針（年平均5、24時間平均15 μg/m³）は国内環境基準と別。","reference":"1日平均35 μg/m³以下、かつ1年平均15 μg/m³以下","extra":"https://www.who.int/teams/environment-climate-change-and-health/air-quality-and-health/health-impacts/types-of-pollutants"},"SEA.10":{"org":"気象庁","kind":"波浪表（参考）","unit":"m","period":"有義波高（選択集計値）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/harou.html","note":"日平均・日最大は集計値のみの比較。海域の常時状態や警報を断定しない。","upperBands":[[0.1,"おだやか"],[0.5,"おだやかなほう"],[1.25,"多少波がある"],[2.5,"波がやや高い"],[4,"波が高い"],[6,"しける"],[9,"大しけ"],[null,"猛烈にしける"]]},"SEA.21":{"org":"気象庁","kind":"波浪表（参考）","unit":"m","period":"有義波高（選択集計値）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/harou.html","note":"日平均・日最大は集計値のみの比較。海域の常時状態や警報を断定しない。","upperBands":[[0.1,"おだやか"],[0.5,"おだやかなほう"],[1.25,"多少波がある"],[2.5,"波がやや高い"],[4,"波が高い"],[6,"しける"],[9,"大しけ"],[null,"猛烈にしける"]]},"SEA.49":{"org":"気象庁","kind":"波浪表（参考）","unit":"m","period":"有義波高（選択集計値）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/harou.html","note":"日平均・日最大は集計値のみの比較。海域の常時状態や警報を断定しない。","upperBands":[[0.1,"おだやか"],[0.5,"おだやかなほう"],[1.25,"多少波がある"],[2.5,"波がやや高い"],[4,"波が高い"],[6,"しける"],[9,"大しけ"],[null,"猛烈にしける"]]},"WX.10":{"org":"気象庁","kind":"物理的定義（関連指標）","unit":"℃","period":"露点温度","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","note":"露点単独の危険階級は未確認。同時刻・同地点の気温と比較する。","reference":"気温＝露点温度：相対湿度100%（同一条件）"},"WX.48":{"org":"気象庁","kind":"物理的定義（関連指標）","unit":"℃","period":"露点温度","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","note":"露点単独の危険階級は未確認。同時刻・同地点の気温と比較する。","reference":"気温＝露点温度：相対湿度100%（同一条件）"},"WX.28":{"org":"WHO","kind":"紫外線の指標（参考）","unit":"指数","period":"UVインデックス","source":"https://www.who.int/News-Room/Questions-and-Answers/Item/Radiation-the-Ultraviolet-%28Uv%29-Index","note":"晴天仮定値は実際の紫外線とは異なる。日最大等の集計条件に注意。","reference":"UVインデックス0～2、3～7、8以上で紫外線対策の目安を区分。"},"AIR.26":{"org":"WHO","kind":"紫外線の指標（参考）","unit":"指数","period":"UVインデックス","source":"https://www.who.int/News-Room/Questions-and-Answers/Item/Radiation-the-Ultraviolet-%28Uv%29-Index","note":"晴天仮定値は実際の紫外線とは異なる。日最大等の集計条件に注意。","reference":"UVインデックス0～2、3～7、8以上で紫外線対策の目安を区分。"},"WX.15":{"org":"気象庁","kind":"風の強さ（参考）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kazehyo.html","period":"10分間平均風速","reference":"10～15未満：やや強い風、15～20未満：強い風、20～30未満：非常に強い風、30以上：猛烈な風（m/s）","note":"日平均風速やモデル値の集計条件を確認するまで自動判定しない。","unit":"m/s"},"WX.16":{"org":"気象庁","kind":"風の強さ（参考）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kazehyo.html","period":"10分間平均風速","reference":"10～15未満：やや強い風、15～20未満：強い風、20～30未満：非常に強い風、30以上：猛烈な風（m/s）","note":"日平均風速やモデル値の集計条件を確認するまで自動判定しない。","unit":"m/s"},"WX.17":{"org":"気象庁","kind":"関連指標（適用外）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kazehyo.html","period":"瞬間風速・突風","reference":"風の強さの公式区分は10分間平均風速に基づく。","note":"瞬間風速や突風の平均に直接適用しない。","unit":"m/s"},"WX.62":{"org":"気象庁","kind":"関連指標（適用外）","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kazehyo.html","period":"瞬間風速・突風","reference":"風の強さの公式区分は10分間平均風速に基づく。","note":"瞬間風速や突風の平均に直接適用しない。","unit":"m/s"},"WX.21":{"org":"気象庁","kind":"予報用語","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/yoho.html","period":"指定期間の降水確率","reference":"1 mm以上の降水が生じる確率。30%は同条件の予報100回中約30回に相当する。","note":"降水量や降水時間割合ではない。モデル提供者の確率定義は別途照合。","unit":"%"},"SW.12":{"org":"NOAA","kind":"地磁気嵐Gスケール","source":"https://www.swpc.noaa.gov/noaa-scales-explanation","period":"Kp（3時間）または正式G階級","reference":"G1～G5はKp 5、6、7、8（9-を含む）、9に対応。","note":"Kpの端数符号、日最大集計、既に発表されたG階級を区別し、自動変換はしない。","unit":"Kp"},"SW.13":{"org":"NOAA","kind":"地磁気嵐Gスケール","source":"https://www.swpc.noaa.gov/noaa-scales-explanation","period":"Kp（3時間）または正式G階級","reference":"G1～G5はKp 5、6、7、8（9-を含む）、9に対応。","note":"Kpの端数符号、日最大集計、既に発表されたG階級を区別し、自動変換はしない。","unit":"Kp"},"SW.15":{"org":"NOAA","kind":"地磁気嵐Gスケール","source":"https://www.swpc.noaa.gov/noaa-scales-explanation","period":"Kp（3時間）または正式G階級","reference":"G1～G5はKp 5、6、7、8（9-を含む）、9に対応。","note":"Kpの端数符号、日最大集計、既に発表されたG階級を区別し、自動変換はしない。","unit":"G"},"SW.03":{"org":"NOAA","kind":"電波障害Rスケール","source":"https://www.swpc.noaa.gov/noaa-scales-explanation","period":"ピークX線フラックス・正式R階級","reference":"R1: M1、R2: M5、R3: X1、R4: X10、R5: X20。","note":"波長帯・ピーク値・集計条件の一致が必要。日平均やフレア件数には適用しない。","unit":"W/m²"},"SW.04":{"org":"NOAA","kind":"電波障害Rスケール","source":"https://www.swpc.noaa.gov/noaa-scales-explanation","period":"ピークX線フラックス・正式R階級","reference":"R1: M1、R2: M5、R3: X1、R4: X10、R5: X20。","note":"波長帯・ピーク値・集計条件の一致が必要。日平均やフレア件数には適用しない。","unit":"class"},"SW.17":{"org":"NOAA","kind":"電波障害Rスケール","source":"https://www.swpc.noaa.gov/noaa-scales-explanation","period":"ピークX線フラックス・正式R階級","reference":"R1: M1、R2: M5、R3: X1、R4: X10、R5: X20。","note":"波長帯・ピーク値・集計条件の一致が必要。日平均やフレア件数には適用しない。","unit":"R"},"SW.16":{"org":"NOAA","kind":"太陽放射線嵐Sスケール","source":"https://www.swpc.noaa.gov/noaa-scales-explanation","period":"10 MeV以上の陽子フラックス","reference":"S1～S5の下限：10、100、1000、10000、100000 pfu。","note":"エネルギー閾値、測定系列、正式発表の区別が必要。","unit":"S"},"SW.18":{"org":"NOAA","kind":"太陽放射線嵐Sスケール","source":"https://www.swpc.noaa.gov/noaa-scales-explanation","period":"10 MeV以上の陽子フラックス","reference":"S1～S5の下限：10、100、1000、10000、100000 pfu。","note":"エネルギー閾値、測定系列、正式発表の区別が必要。","unit":"pfu"},"EQ.07":{"org":"気象庁","kind":"震度階級","source":"https://www.jma.go.jp/jma/kishou/know/shindo/index.html","period":"観測地点の揺れ","reference":"0、1、2、3、4、5弱、5強、6弱、6強、7の10階級。","note":"マグニチュードとは異なる。震度の符号化を確認するまで自動変換しない。","unit":"震度"},"EQ.10":{"org":"気象庁","kind":"長周期地震動階級","source":"https://www.jma.go.jp/jma/kishou/know/jishin/ltpgm_explain/about_level.html","period":"長周期地震動","reference":"階級1～4。高層建物の長周期の揺れを評価する指標。","note":"通常の震度とは異なる。","unit":"階級"},"EQ.14":{"org":"気象庁","kind":"噴火警戒レベル","source":"https://www.jma.go.jp/jma/kishou/know/kazan/level_toha/level_toha.htm","period":"火山別の公式発表","reference":"1：活火山であることに留意、2：火口周辺規制、3：入山規制、4：高齢者等避難、5：避難。","note":"火山性地震数等から独自に警戒レベルを決定しない。","unit":"レベル"},"AIR.03":{"org":"環境省","kind":"環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"SPM 1時間値と日平均","reference":"日平均0.10 mg/m³以下、1時間値0.20 mg/m³以下。","note":"PM10とは粒径定義が異なる。測定法と単位を確認するまで適合判定しない。","unit":"未設定"},"AIR.04":{"org":"環境省","kind":"環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"NO₂の1時間値の日平均","reference":"日平均0.04～0.06 ppmのゾーン内またはそれ以下。","note":"日最大値や質量濃度に直接適用しない。","unit":"μg/m³"},"AIR.18":{"org":"環境省","kind":"環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"NO₂の1時間値の日平均","reference":"日平均0.04～0.06 ppmのゾーン内またはそれ以下。","note":"日最大値や質量濃度に直接適用しない。","unit":"μg/m³"},"AIR.07":{"org":"環境省","kind":"環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"SO₂の1時間値と日平均","reference":"日平均0.04 ppm以下、1時間値0.1 ppm以下。","note":"質量濃度への変換条件と測定法を確認するまで適合判定しない。","unit":"μg/m³"},"AIR.19":{"org":"環境省","kind":"環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"SO₂の1時間値と日平均","reference":"日平均0.04 ppm以下、1時間値0.1 ppm以下。","note":"質量濃度への変換条件と測定法を確認するまで適合判定しない。","unit":"μg/m³"},"AIR.08":{"org":"環境省","kind":"環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"COの1時間値の日平均および8時間平均","reference":"日平均10 ppm以下、8時間平均20 ppm以下。","note":"日最大の1時間値や質量濃度に直接適用しない。","unit":"μg/m³"},"AIR.20":{"org":"環境省","kind":"環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"COの1時間値の日平均および8時間平均","reference":"日平均10 ppm以下、8時間平均20 ppm以下。","note":"日最大の1時間値や質量濃度に直接適用しない。","unit":"μg/m³"},"AIR.11":{"org":"環境省","kind":"指針（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"非メタン炭化水素6～9時の3時間平均","reference":"0.20～0.31 ppmC（光化学オキシダント生成防止のための指針）。","note":"日平均や別の測定期間に適用しない。 0.06 ppmは旧光化学オキシダント基準に対応する指針の説明であり、2026年改定後の環境基準と混同しない。","unit":"未設定"},"RIV.01":{"org":"国土交通省 淀川河川事務所","kind":"観測所別水位基準（参考）","source":"https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html","period":"枚方水位観測所","reference":"氾濫注意4.5m、避難判断5.4m、氾濫危険5.5m。","note":"観測所・水位基準面・時刻を照合するまで自動判定しない。避難は公式情報を確認。","unit":"m","extra":"https://www1.river.go.jp/cgi-bin/SiteInfoDetail.exe?ID=306041286606090"},"RIV.15":{"org":"国土交通省 淀川河川事務所","kind":"観測所別水位基準（参考）","source":"https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html","period":"枚方水位観測所","reference":"氾濫注意4.5m、避難判断5.4m、氾濫危険5.5m。","note":"観測所・水位基準面・時刻を照合するまで自動判定しない。避難は公式情報を確認。","unit":"区分","extra":"https://www1.river.go.jp/cgi-bin/SiteInfoDetail.exe?ID=306041286606090"},"RIV.02":{"org":"国土交通省 淀川河川事務所","kind":"関連基準（適用外）","source":"https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html","period":"枚方水位の前日差","reference":"絶対水位の基準は4.5m、5.4m、5.5m。","note":"差分では絶対水位の基準を判定できない。","unit":"m"},"PWR.07":{"org":"資源エネルギー庁","kind":"広域予備率の発令条件（参考）","source":"https://www.enecho.meti.go.jp/category/electricity_and_gas/electricity_measures/2024jyukyu/index.html","period":"追加供給力対策後の広域予備率","reference":"3%未満：ひっ迫警報の条件、前日段階で5%未満：ひっ迫注意報の条件。","note":"関西エリア独自の予備率に直接適用しない。正式発令と区別。","unit":"%"},"PWR.06":{"org":"資源エネルギー庁","kind":"関連基準（適用外）","source":"https://www.enecho.meti.go.jp/category/electricity_and_gas/electricity_measures/2024jyukyu/index.html","period":"電力使用率","reference":"広域予備率5%未満・3%未満に対応する注意報・警報の条件がある。","note":"使用率と予備率は分母が異なり、直接適用しない。","unit":"%"},"FIN.28":{"org":"日本銀行","kind":"金融政策目標","source":"https://www.boj.or.jp/mopo/outline/target.htm","period":"消費者物価の前年比","reference":"物価安定の目標：前年比2%。","note":"年平均CPI上昇率は参考比較。単一観測値の安全・危険や政策達成を判定しない。","unit":"%"},"SEA.31":{"org":"気象庁","kind":"エルニーニョ・ラニーニャの公式定義（参考）","source":"https://www.data.jma.go.jp/cpd/data/elnino/learning/faq/faq2.html","period":"NINO.3海域の基準値差","reference":"5か月移動平均が+0.5℃以上または−0.5℃以下で6か月以上継続。","note":"前年までの30年間の各月平均が基準。単月・絶対水温・別基準の偏差で判定しない。","unit":"℃"},"SEA.32":{"org":"気象庁","kind":"エルニーニョ・ラニーニャの公式定義（参考）","source":"https://www.data.jma.go.jp/cpd/data/elnino/learning/faq/faq2.html","period":"NINO.3海域の基準値差","reference":"5か月移動平均が+0.5℃以上または−0.5℃以下で6か月以上継続。","note":"前年までの30年間の各月平均が基準。単月・絶対水温・別基準の偏差で判定しない。","unit":"℃"},"SEA.29":{"org":"気象庁","kind":"関連定義（異なる監視海域）","source":"https://www.data.jma.go.jp/cpd/data/elnino/learning/faq/faq2.html","period":"NINO.3以外の海域","reference":"気象庁の現象判定はNINO.3の基準値差の5か月移動平均を使用。","note":"当該海域の数値にNINO.3の判定基準を直接適用しない。","unit":"℃"},"SEA.30":{"org":"気象庁","kind":"関連定義（異なる監視海域）","source":"https://www.data.jma.go.jp/cpd/data/elnino/learning/faq/faq2.html","period":"NINO.3以外の海域","reference":"気象庁の現象判定はNINO.3の基準値差の5か月移動平均を使用。","note":"当該海域の数値にNINO.3の判定基準を直接適用しない。","unit":"℃"},"SEA.33":{"org":"気象庁","kind":"関連定義（異なる監視海域）","source":"https://www.data.jma.go.jp/cpd/data/elnino/learning/faq/faq2.html","period":"NINO.3以外の海域","reference":"気象庁の現象判定はNINO.3の基準値差の5か月移動平均を使用。","note":"当該海域の数値にNINO.3の判定基準を直接適用しない。","unit":"℃"},"SEA.34":{"org":"気象庁","kind":"関連定義（異なる監視海域）","source":"https://www.data.jma.go.jp/cpd/data/elnino/learning/faq/faq2.html","period":"NINO.3以外の海域","reference":"気象庁の現象判定はNINO.3の基準値差の5か月移動平均を使用。","note":"当該海域の数値にNINO.3の判定基準を直接適用しない。","unit":"℃"},"SEA.35":{"org":"気象庁","kind":"関連定義（異なる監視海域）","source":"https://www.data.jma.go.jp/cpd/data/elnino/learning/faq/faq2.html","period":"NINO.3以外の海域","reference":"気象庁の現象判定はNINO.3の基準値差の5か月移動平均を使用。","note":"当該海域の数値にNINO.3の判定基準を直接適用しない。","unit":"℃"},"SEA.36":{"org":"気象庁","kind":"関連定義（異なる監視海域）","source":"https://www.data.jma.go.jp/cpd/data/elnino/learning/faq/faq2.html","period":"NINO.3以外の海域","reference":"気象庁の現象判定はNINO.3の基準値差の5か月移動平均を使用。","note":"当該海域の数値にNINO.3の判定基準を直接適用しない。","unit":"℃"},"RIV.13":{"org":"環境省","kind":"河川環境基準（参考）","source":"https://www.env.go.jp/kijun/wt2-1-1.html","period":"水域類型別pH","reference":"河川の類型によりpH基準が設定される。農業用利水点では6.0～7.5。","note":"枚方大橋の指定類型・測定条件を別途照合するまで適合判定しない。","unit":"pH"},"SEA.20":{"org":"環境省","kind":"海域環境基準（参考）","source":"https://www.env.go.jp/kijun/wt2-2.html","period":"海域類型別の溶存酸素","reference":"類型・測定層・水域に応じた溶存酸素基準がある。","note":"類型と採水条件を照合するまで適合判定しない。","unit":"mg/L"},"SOC.21":{"org":"国際連合","kind":"SDG 3.2 政策目標","source":"https://sdgs.un.org/goals/goal3","period":"5歳未満死亡率","reference":"2030年までに出生千人当たり25以下。","note":"国際目標であり日次危険度ではない。","unit":"件/出生千人"},"SOC.34":{"org":"国際連合","kind":"SDG 3.2 政策目標","source":"https://sdgs.un.org/goals/goal3","period":"新生児死亡率","reference":"2030年までに出生千人当たり12以下。","note":"乳児死亡率とは年齢定義が異なる。","unit":"人/千出生"},"SOC.35":{"org":"国際連合","kind":"関連目標（年齢区分相違）","source":"https://sdgs.un.org/goals/goal3","period":"乳児死亡率","reference":"SDG 3.2の数値目標は新生児死亡率と5歳未満死亡率に設定。","note":"乳児死亡率にその閾値を直接適用しない。","unit":"人/千出生"},"SOC.40":{"org":"国際連合","kind":"SDG 3.1 世界全体の政策目標","source":"https://sdgs.un.org/goals/goal3","period":"妊産婦死亡比","reference":"2030年までに世界全体の出生10万当たり70未満。","note":"日本の法的基準や各国個別の義務ではない。","unit":"人/10万出生"},"SOC.47":{"org":"国際連合","kind":"SDG 3.4 政策目標","source":"https://sdgs.un.org/goals/goal3","period":"非感染性疾患の早期死亡","reference":"2030年までに非感染性疾患による早期死亡を3分の1削減する目標。","note":"基準年・対象死因・年齢定義を確認するまで達成判定しない。","unit":"%"},"WAT.01":{"org":"国際連合","kind":"SDG 政策目標（参考）","source":"https://sdgs.un.org/goals/goal6","period":"基礎的飲料水サービス","reference":"2030年までに全員が安全で安価な飲料水を利用できること。","note":"基礎的サービスと安全に管理されたサービスは区別。","unit":"%"},"WAT.02":{"org":"国際連合","kind":"SDG 政策目標（参考）","source":"https://sdgs.un.org/goals/goal6","period":"安全に管理された飲料水サービス","reference":"SDG 6.1：2030年までに普遍的かつ公平なアクセス。","note":"水質の個別検査合格を意味しない。","unit":"%"},"WAT.03":{"org":"国際連合","kind":"SDG 政策目標（参考）","source":"https://sdgs.un.org/goals/goal6","period":"基礎的衛生設備","reference":"SDG 6.2：2030年までに全員が適切で公平な衛生設備を利用。","note":"基礎的サービスと安全に管理されたサービスは別。","unit":"%"},"WAT.04":{"org":"国際連合","kind":"SDG 政策目標（参考）","source":"https://sdgs.un.org/goals/goal6","period":"安全に管理された衛生設備","reference":"SDG 6.2：2030年までに全員が適切で公平な衛生設備を利用。","note":"個別施設の法令適合を意味しない。","unit":"%"},"WAT.08":{"org":"FAO","kind":"SDG 6.4.2 公式指標","source":"https://www.fao.org/sustainable-development-goals-data-portal/data/indicators/642-water-stress/","period":"淡水取水量と利用可能資源","reference":"環境流量を考慮した利用可能淡水資源に対する取水割合。","note":"国内再生可能資源だけを分母とする指標とは区別。","unit":"%"},"WAT.12":{"org":"FAO","kind":"関連指標（分母相違）","source":"https://www.fao.org/sustainable-development-goals-data-portal/data/indicators/642-water-stress/","period":"国内淡水資源に対する取水割合","reference":"SDG 6.4.2では環境流量を考慮した利用可能資源を分母とする。","note":"本系列と同じとは限らない。","unit":"%"},"PWR.22":{"org":"国際連合","kind":"SDG 政策目標（参考）","source":"https://sdgs.un.org/goals/goal7","period":"電力アクセス","reference":"2030年までに全員に近代的なエネルギーサービスへのアクセスを確保。","note":"国際目標と国内の個別数値目標・法令基準を区別する。","unit":"%"},"PWR.33":{"org":"国際連合","kind":"SDG 政策目標（参考）","source":"https://sdgs.un.org/goals/goal7","period":"クリーンな調理用燃料・技術","reference":"SDG 7.1：2030年までに全員に近代的なエネルギーサービスへのアクセスを確保。","note":"国際目標と国内の個別数値目標・法令基準を区別する。","unit":"%"},"PWR.21":{"org":"国際連合","kind":"SDG 政策目標（参考）","source":"https://sdgs.un.org/goals/goal7","period":"最終エネルギー消費の再エネ割合","reference":"SDG 7.2：2030年までに世界のエネルギーミックスで再エネ割合を大幅に増加。","note":"国際目標と国内の個別数値目標・法令基準を区別する。","unit":"%"},"CLM.01":{"org":"NOAA CPC","kind":"公式指数の定義","source":"https://www.cpc.ncep.noaa.gov/products/precip/CWlink/daily_ao_index/ao.shtml","period":"北極振動の日指数","reference":"北緯20度以北の1000hPa高度偏差をAOパターンに射影した指数。","note":"正負は位相を示し、一律の危険階級ではない。","unit":"指数"},"AST.01":{"org":"国立天文台","kind":"暦の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"日の出入り時刻","reference":"太陽上辺が視地平線または水平線に一致する時刻。地平大気差35分8秒。","note":"観測地点、標高、地平線、時刻系を確認。","unit":"JST"},"AST.02":{"org":"国立天文台","kind":"暦の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"日の出入り時刻","reference":"太陽上辺が視地平線または水平線に一致する時刻。地平大気差35分8秒。","note":"観測地点、標高、地平線、時刻系を確認。","unit":"JST"},"AST.03":{"org":"国立天文台","kind":"暦の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"南中時刻","reference":"天体中心が子午線を東から西へ通過する時刻。","note":"現地の時計の正午と一致するとは限らない。","unit":"JST"},"AST.19":{"org":"国立天文台","kind":"暦の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"南中時刻","reference":"天体中心が子午線を東から西へ通過する時刻。","note":"現地の時計の正午と一致するとは限らない。","unit":"JST"},"AST.04":{"org":"国立天文台","kind":"天文座標の定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"南中高度","reference":"地平線から測る南中時の角度。90度が天頂。","note":"地平線下の通過や北側通過を考慮。危険度の基準ではない。","unit":"°"},"AST.20":{"org":"国立天文台","kind":"天文座標の定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"南中高度","reference":"地平線から測る南中時の角度。90度が天頂。","note":"地平線下の通過や北側通過を考慮。危険度の基準ではない。","unit":"°"},"AST.05":{"org":"国立天文台","kind":"方位角の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"出入り方位","reference":"北0度、東90度、南180度、西270度。","note":"方位角は循環量。値が大きいほど危険という意味ではない。","unit":"°"},"AST.06":{"org":"国立天文台","kind":"方位角の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"出入り方位","reference":"北0度、東90度、南180度、西270度。","note":"方位角は循環量。値が大きいほど危険という意味ではない。","unit":"°"},"AST.21":{"org":"国立天文台","kind":"方位角の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"出入り方位","reference":"北0度、東90度、南180度、西270度。","note":"方位角は循環量。値が大きいほど危険という意味ではない。","unit":"°"},"AST.22":{"org":"国立天文台","kind":"方位角の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"出入り方位","reference":"北0度、東90度、南180度、西270度。","note":"方位角は循環量。値が大きいほど危険という意味ではない。","unit":"°"},"AST.09":{"org":"国立天文台","kind":"薄明の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"市民薄明の境界時刻","reference":"太陽中心の伏角6度。","note":"対象値は時刻。角度の閾値を時刻に直接適用しない。天候や光害による明るさの変化は別。","unit":"JST"},"AST.10":{"org":"国立天文台","kind":"薄明の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"市民薄明の境界時刻","reference":"太陽中心の伏角6度。","note":"対象値は時刻。角度の閾値を時刻に直接適用しない。天候や光害による明るさの変化は別。","unit":"JST"},"AST.11":{"org":"国立天文台","kind":"薄明の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"航海薄明の境界時刻","reference":"太陽中心の伏角12度。","note":"対象値は時刻。角度の閾値を時刻に直接適用しない。天候や光害による明るさの変化は別。","unit":"JST"},"AST.12":{"org":"国立天文台","kind":"薄明の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"航海薄明の境界時刻","reference":"太陽中心の伏角12度。","note":"対象値は時刻。角度の閾値を時刻に直接適用しない。天候や光害による明るさの変化は別。","unit":"JST"},"AST.13":{"org":"国立天文台","kind":"薄明の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"天文薄明の境界時刻","reference":"太陽中心の伏角18度。","note":"対象値は時刻。角度の閾値を時刻に直接適用しない。天候や光害による明るさの変化は別。","unit":"JST"},"AST.14":{"org":"国立天文台","kind":"薄明の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"天文薄明の境界時刻","reference":"太陽中心の伏角18度。","note":"対象値は時刻。角度の閾値を時刻に直接適用しない。天候や光害による明るさの変化は別。","unit":"JST"},"AST.15":{"org":"国立天文台","kind":"月齢の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/moon.html","period":"朔からの経過日数","reference":"朔の瞬間が月齢0。朔望月は平均約29.5日。","note":"満月の正確な時刻は月齢14.8に固定されない。","unit":"日"},"AST.17":{"org":"国立天文台","kind":"月の出入りの定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"月出・月入時刻","reference":"月の中心が視地平線または水平線に一致する時刻。","note":"太陽上辺を使う日の出入りと異なる。","unit":"JST"},"AST.18":{"org":"国立天文台","kind":"月の出入りの定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/glossary.html","period":"月出・月入時刻","reference":"月の中心が視地平線または水平線に一致する時刻。","note":"太陽上辺を使う日の出入りと異なる。","unit":"JST"},"AST.25":{"org":"国立天文台","kind":"月相の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/moon.html","period":"朔の時刻","reference":"月と太陽の視黄経の差が0度になる時刻。","note":"月齢の概算で正確な時刻を置換しない。","unit":"JST"},"AST.26":{"org":"国立天文台","kind":"月相の公式定義","source":"https://eco.mtk.nao.ac.jp/koyomi/faq/moon.html","period":"望の時刻","reference":"月と太陽の視黄経の差が180度になる時刻。","note":"月齢の概算で正確な時刻を置換しない。","unit":"JST"},"AST.27":{"org":"国立天文台","kind":"暦要項","source":"https://eco.mtk.nao.ac.jp/koyomi/yoko/2026/rekiyou262.html","period":"二十四節気","reference":"太陽黄経15度ごとの節気。春分0度、夏至90度、秋分180度、冬至270度。","note":"2026年暦要項を参照。年別時刻は該当年の原典で照合する。","unit":"節気"},"BIO.01":{"org":"気象庁","kind":"生物季節の統一観測基準","source":"https://www.jma-net.go.jp/mito/seibutsu/seibutsu.html","period":"標本木の観測日","reference":"標本木の花が5～6輪開いた最初の日。","note":"任意の木や街全体の印象とは区別。観測地点、標本木、平年起日を確認する。","unit":""},"BIO.02":{"org":"気象庁","kind":"生物季節の統一観測基準","source":"https://www.jma-net.go.jp/mito/seibutsu/seibutsu.html","period":"標本木の観測日","reference":"開花し得る花の約80%以上が咲いた最初の日。","note":"任意の木や街全体の印象とは区別。観測地点、標本木、平年起日を確認する。","unit":""},"BIO.03":{"org":"気象庁","kind":"生物季節の統一観測基準","source":"https://www.jma-net.go.jp/mito/seibutsu/seibutsu.html","period":"標本木の観測日","reference":"葉の大部分が黄色となり緑色がほぼ見られなくなった日。","note":"任意の木や街全体の印象とは区別。観測地点、標本木、平年起日を確認する。","unit":""},"BIO.04":{"org":"気象庁","kind":"生物季節の統一観測基準","source":"https://www.jma-net.go.jp/mito/seibutsu/seibutsu.html","period":"標本木の観測日","reference":"葉の大部分が紅色となり緑色がほぼ見られなくなった日。","note":"任意の木や街全体の印象とは区別。観測地点、標本木、平年起日を確認する。","unit":""},"BIO.05":{"org":"気象庁","kind":"生物季節の統一観測基準","source":"https://www.jma-net.go.jp/mito/seibutsu/seibutsu.html","period":"標本木の観測日","reference":"葉のおよそ80%が落ちた日。","note":"任意の木や街全体の印象とは区別。観測地点、標本木、平年起日を確認する。","unit":""},"WX.33":{"org":"気象庁","kind":"視程に関する予報用語","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kori.html","period":"水平視程","reference":"霧：浮遊水滴によって1km未満。濃霧：陸上およそ100m、海上500m以下の霧。","note":"視程だけでは霧・煙霧・降水等の原因を特定できない。地方別注意報や日最低値と区別する。","unit":"m"},"WX.57":{"org":"気象庁","kind":"視程に関する予報用語","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kori.html","period":"水平視程","reference":"霧：浮遊水滴によって1km未満。濃霧：陸上およそ100m、海上500m以下の霧。","note":"視程だけでは霧・煙霧・降水等の原因を特定できない。地方別注意報や日最低値と区別する。","unit":"m"},"WX.24":{"org":"気象庁","kind":"日照時間の公式定義","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kori.html","period":"日照時間","reference":"直達日射120 W/m²以上の時間。","note":"秒・時間の変換と測定方法を確認。全天日射や可照時間と異なる。","unit":"s"},"WX.26":{"org":"気象庁","kind":"関連する日照の境界値","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kori.html","period":"直達日射","reference":"日照時間の定義には120 W/m²以上の直達日射を用いる。","note":"日平均や日最大の単一値から日照時間を求めない。","unit":"W/m²"},"WX.03":{"org":"気象庁","kind":"公式平年値の参照方法","source":"https://www.data.jma.go.jp/stats/data/mdrr/normal/","period":"観測地点・暦日または対象期間","reference":"2020年平年値は1991～2020年の30年間を基準とする。","note":"該当項目・観測所・期間に公表平年値があるか個別照合。モデル格子や別基準の偏差を公式値と扱わない。平年値の数値は未登録。","unit":"℃"},"WX.05":{"org":"気象庁","kind":"公式平年値の参照方法","source":"https://www.data.jma.go.jp/stats/data/mdrr/normal/","period":"観測地点・暦日または対象期間","reference":"2020年平年値は1991～2020年の30年間を基準とする。","note":"該当項目・観測所・期間に公表平年値があるか個別照合。モデル格子や別基準の偏差を公式値と扱わない。平年値の数値は未登録。","unit":"℃"},"WX.06":{"org":"気象庁","kind":"公式平年値の参照方法","source":"https://www.data.jma.go.jp/stats/data/mdrr/normal/","period":"観測地点・暦日または対象期間","reference":"2020年平年値は1991～2020年の30年間を基準とする。","note":"該当項目・観測所・期間に公表平年値があるか個別照合。モデル格子や別基準の偏差を公式値と扱わない。平年値の数値は未登録。","unit":"℃"},"WX.19":{"org":"気象庁","kind":"公式平年値の参照方法","source":"https://www.data.jma.go.jp/stats/data/mdrr/normal/","period":"観測地点・暦日または対象期間","reference":"2020年平年値は1991～2020年の30年間を基準とする。","note":"該当項目・観測所・期間に公表平年値があるか個別照合。モデル格子や別基準の偏差を公式値と扱わない。平年値の数値は未登録。","unit":"mm"},"WX.22":{"org":"気象庁","kind":"公式平年値の参照方法","source":"https://www.data.jma.go.jp/stats/data/mdrr/normal/","period":"観測地点・暦日または対象期間","reference":"2020年平年値は1991～2020年の30年間を基準とする。","note":"該当項目・観測所・期間に公表平年値があるか個別照合。モデル格子や別基準の偏差を公式値と扱わない。平年値の数値は未登録。","unit":"cm"},"WX.23":{"org":"気象庁","kind":"公式平年値の参照方法","source":"https://www.data.jma.go.jp/stats/data/mdrr/normal/","period":"観測地点・暦日または対象期間","reference":"2020年平年値は1991～2020年の30年間を基準とする。","note":"該当項目・観測所・期間に公表平年値があるか個別照合。モデル格子や別基準の偏差を公式値と扱わない。平年値の数値は未登録。","unit":"m"},"WX.29":{"org":"気象庁","kind":"天気区分の関連定義","source":"https://www.jma.go.jp/jma/kishou/know/faq/faq13.html","period":"観測時の全天雲量","reference":"雲量1割以下が快晴、2～8割が晴れ、9割以上が曇りの目安。","note":"観測時の雲量階級に関する定義。連続値の端数や日平均、降水を伴う天気は直接判定しない。","unit":"%"},"WX.60":{"org":"気象庁","kind":"関連定義（時刻数）","source":"https://www.jma.go.jp/jma/kishou/know/faq/faq13.html","period":"全雲量10%以下の時刻数","reference":"快晴の雲量条件は1割以下。","note":"この条件の時刻数だけから快晴日数を判定しない。","unit":"h"},"WX.30":{"org":"気象庁","kind":"関連定義（対象層相違）","source":"https://www.jma.go.jp/jma/kishou/know/faq/faq13.html","period":"個別高度層の雲量","reference":"晴れ・曇りの雲量条件は全天雲量に対するもの。","note":"低・中・上層の単独雲量に全天の分類を適用しない。","unit":"%"},"WX.31":{"org":"気象庁","kind":"関連定義（対象層相違）","source":"https://www.jma.go.jp/jma/kishou/know/faq/faq13.html","period":"個別高度層の雲量","reference":"晴れ・曇りの雲量条件は全天雲量に対するもの。","note":"低・中・上層の単独雲量に全天の分類を適用しない。","unit":"%"},"WX.32":{"org":"気象庁","kind":"関連定義（対象層相違）","source":"https://www.jma.go.jp/jma/kishou/know/faq/faq13.html","period":"個別高度層の雲量","reference":"晴れ・曇りの雲量条件は全天雲量に対するもの。","note":"低・中・上層の単独雲量に全天の分類を適用しない。","unit":"%"},"AIR.09":{"org":"環境省","kind":"2026年改定環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"光化学オキシダント（オゾンとして）","reference":"8時間値0.07 ppm以下、日最高8時間値の年平均0.04 ppm以下。","note":"2026年度以降のデータに新基準を適用。旧1時間値0.06 ppmと区別。オゾン単独のモデル濃度、μg/m³、日最大1時間値、日平均へ直接適用しない。","unit":"μg/m³","extra":"https://www.env.go.jp/air/osen/pc_oxidant/henkou.html"},"AIR.10":{"org":"環境省","kind":"2026年改定環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"光化学オキシダント（オゾンとして）","reference":"8時間値0.07 ppm以下、日最高8時間値の年平均0.04 ppm以下。","note":"2026年度以降のデータに新基準を適用。旧1時間値0.06 ppmと区別。オゾン単独のモデル濃度、μg/m³、日最大1時間値、日平均へ直接適用しない。","unit":"未設定","extra":"https://www.env.go.jp/air/osen/pc_oxidant/henkou.html"},"AIR.21":{"org":"環境省","kind":"2026年改定環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"光化学オキシダント（オゾンとして）","reference":"8時間値0.07 ppm以下、日最高8時間値の年平均0.04 ppm以下。","note":"2026年度以降のデータに新基準を適用。旧1時間値0.06 ppmと区別。オゾン単独のモデル濃度、μg/m³、日最大1時間値、日平均へ直接適用しない。","unit":"μg/m³","extra":"https://www.env.go.jp/air/osen/pc_oxidant/henkou.html"},"AIR.29":{"org":"環境省","kind":"2026年改定環境基準（参考）","source":"https://www.env.go.jp/kijun/taiki.html","period":"光化学オキシダント（オゾンとして）","reference":"8時間値0.07 ppm以下、日最高8時間値の年平均0.04 ppm以下。","note":"2026年度以降のデータに新基準を適用。旧1時間値0.06 ppmと区別。オゾン単独のモデル濃度、μg/m³、日最大1時間値、日平均へ直接適用しない。","unit":"μg/m³","extra":"https://www.env.go.jp/air/osen/pc_oxidant/henkou.html"},"AIR.14":{"org":"米国EPA","kind":"米国AQI公式分類（参考）","source":"https://www.airnow.gov/aqi/aqi-basics/","period":"米国AQI","reference":"0～50 良好、51～100 中程度、101～150 敏感群に不健康、151～200 不健康、201～300 非常に不健康、301以上 危険。","note":"米国AQIの定義・整数化・対象物質・平均時間を確認。日本の環境基準や他国AQIに代用しない。","unit":"US AQI"},"SOIL.05":{"org":"FAO","kind":"土壌水分の物理的評価基準（参考）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分 0–1cm 日平均","reference":"圃場容水量（FC）と永久しおれ点（PWP）の差が利用可能な水分量の基礎。","note":"土質・根域・層厚別のFC/PWPが未取得。体積含水率の一律閾値や農作物の水ストレスを自動判定しない。","unit":"m³/m³"},"SOIL.06":{"org":"FAO","kind":"土壌水分の物理的評価基準（参考）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分 1–3cm 日平均","reference":"圃場容水量（FC）と永久しおれ点（PWP）の差が利用可能な水分量の基礎。","note":"土質・根域・層厚別のFC/PWPが未取得。体積含水率の一律閾値や農作物の水ストレスを自動判定しない。","unit":"m³/m³"},"SOIL.07":{"org":"FAO","kind":"土壌水分の物理的評価基準（参考）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分 3–9cm 日平均","reference":"圃場容水量（FC）と永久しおれ点（PWP）の差が利用可能な水分量の基礎。","note":"土質・根域・層厚別のFC/PWPが未取得。体積含水率の一律閾値や農作物の水ストレスを自動判定しない。","unit":"m³/m³"},"SOIL.08":{"org":"FAO","kind":"土壌水分の物理的評価基準（参考）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分 9–27cm 日平均","reference":"圃場容水量（FC）と永久しおれ点（PWP）の差が利用可能な水分量の基礎。","note":"土質・根域・層厚別のFC/PWPが未取得。体積含水率の一律閾値や農作物の水ストレスを自動判定しない。","unit":"m³/m³"},"SOIL.09":{"org":"FAO","kind":"土壌水分の物理的評価基準（参考）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分 27–81cm 日平均","reference":"圃場容水量（FC）と永久しおれ点（PWP）の差が利用可能な水分量の基礎。","note":"土質・根域・層厚別のFC/PWPが未取得。体積含水率の一律閾値や農作物の水ストレスを自動判定しない。","unit":"m³/m³"},"SOIL.12":{"org":"FAO","kind":"土壌水分の物理的評価基準（参考）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分 0–27cm 層平均","reference":"圃場容水量（FC）と永久しおれ点（PWP）の差が利用可能な水分量の基礎。","note":"土質・根域・層厚別のFC/PWPが未取得。体積含水率の一律閾値や農作物の水ストレスを自動判定しない。","unit":"m³/m³"},"SOIL.13":{"org":"FAO","kind":"土壌水分の物理的評価基準（参考）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分 0–81cm 層平均","reference":"圃場容水量（FC）と永久しおれ点（PWP）の差が利用可能な水分量の基礎。","note":"土質・根域・層厚別のFC/PWPが未取得。体積含水率の一律閾値や農作物の水ストレスを自動判定しない。","unit":"m³/m³"},"SOIL.14":{"org":"FAO","kind":"関連指標（絶対含水率と差分の区別）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分 0–1cm 日較差","reference":"FCとPWPは絶対的な土壌水分状態の参照値。","note":"日較差に絶対含水率の基準を適用しない。水分変化の評価には土質と降雨・蒸発散の履歴が必要。","unit":"m³/m³"},"SOIL.18":{"org":"FAO","kind":"関連指標（絶対含水率と差分の区別）","source":"https://www.fao.org/4/X0490e/x0490e0e.htm","period":"土壌水分27–81cm 日較差","reference":"FCとPWPは絶対的な土壌水分状態の参照値。","note":"日較差に絶対含水率の基準を適用しない。水分変化の評価には土質と降雨・蒸発散の履歴が必要。","unit":"m³/m³"},"WX.38":{"org":"FAO","kind":"蒸発散の科学的定義","source":"https://www.fao.org/4/X0490E/x0490e04.htm","period":"対象期間の蒸発散量","reference":"蒸発と植物の蒸散を合わせた水分損失。","note":"基準蒸発散ET₀とは異なり、作物・土壌・水分供給に依存。固定の危険階級は設定しない。","unit":"mm"},"WX.39":{"org":"FAO","kind":"基準蒸発散の公式手法","source":"https://www.fao.org/4/X0490E/x0490e04.htm","period":"対象期間のET₀","reference":"十分な水分のある基準面の蒸発散。FAO Penman–Monteith法を推奨。","note":"実際の作物蒸発散と区別。モデルの計算法・単位を照合するまで数値評価しない。","unit":"mm"},"WX.46":{"org":"FAO","kind":"関連指標（基準蒸発散）","source":"https://www.fao.org/4/X0490E/x0490e04.htm","period":"同一期間のP−ET₀","reference":"ET₀は水不足のない基準面の蒸発散。P−ET₀は降水との差を示す。","note":"負値は降水が基準蒸発散を下回ることを表すが、土壌貯留や流出を含まないので渇水・農業被害を断定しない。","unit":"mm"},"GHG.01":{"org":"NOAA GML","kind":"全球観測の比較指標","source":"https://www.gml.noaa.gov/ccgg/trends/gl_data.html","period":"CO₂ 全球月平均","reference":"全球海洋境界層等の観測網に基づく月平均と長期傾向。","note":"局地濃度・排出量・放射強制力と区別。月平均は季節変動を含み、単独の安全限界を設定しない。","unit":"ppm"},"GHG.05":{"org":"NOAA GML","kind":"全球年増加量の比較指標","source":"https://gml.noaa.gov/ccgg/trends/gl_gr.html","period":"CO₂ 全球年増加量","reference":"年増加量は季節変動を調整した長期傾向から評価される。","note":"濃度そのものや年間排出量とは異なる。速報値の更新と不確かさ、算出期間を確認。","unit":"ppm/年"},"GHG.02":{"org":"NOAA GML","kind":"全球観測の比較指標","source":"https://gml.noaa.gov/ccgg/trends_ch4/","period":"CH₄ 全球月平均","reference":"全球海洋境界層等の観測網に基づく月平均と長期傾向。","note":"局地濃度・排出量・放射強制力と区別。月平均は季節変動を含み、単独の安全限界を設定しない。","unit":"ppb"},"GHG.06":{"org":"NOAA GML","kind":"全球年増加量の比較指標","source":"https://gml.noaa.gov/ccgg/trends_ch4/","period":"CH₄ 全球年増加量","reference":"年増加量は季節変動を調整した長期傾向から評価される。","note":"濃度そのものや年間排出量とは異なる。速報値の更新と不確かさ、算出期間を確認。","unit":"ppb/年"},"GHG.03":{"org":"NOAA GML","kind":"全球観測の比較指標","source":"https://gml.noaa.gov/ccgg/trends_n2o/","period":"N₂O 全球月平均","reference":"全球海洋境界層等の観測網に基づく月平均と長期傾向。","note":"局地濃度・排出量・放射強制力と区別。月平均は季節変動を含み、単独の安全限界を設定しない。","unit":"ppb"},"GHG.07":{"org":"NOAA GML","kind":"全球年増加量の比較指標","source":"https://gml.noaa.gov/ccgg/trends_n2o/","period":"N₂O 全球年増加量","reference":"年増加量は季節変動を調整した長期傾向から評価される。","note":"濃度そのものや年間排出量とは異なる。速報値の更新と不確かさ、算出期間を確認。","unit":"ppb/年"},"GHG.04":{"org":"NOAA GML","kind":"全球観測の比較指標","source":"https://gml.noaa.gov/ccgg/trends_sf6/","period":"SF₆ 全球月平均","reference":"全球海洋境界層等の観測網に基づく月平均と長期傾向。","note":"局地濃度・排出量・放射強制力と区別。月平均は季節変動を含み、単独の安全限界を設定しない。","unit":"ppt"},"GHG.08":{"org":"NOAA GML","kind":"全球年増加量の比較指標","source":"https://gml.noaa.gov/ccgg/trends_sf6/","period":"SF₆ 全球年増加量","reference":"年増加量は季節変動を調整した長期傾向から評価される。","note":"濃度そのものや年間排出量とは異なる。速報値の更新と不確かさ、算出期間を確認。","unit":"ppt/年"},"AIR.02":{"org":"WHO","kind":"2021年大気質ガイドライン（参考）","source":"https://www.who.int/teams/environment-climate-change-and-health/air-quality-and-health/health-impacts/types-of-pollutants","period":"PM10 年平均・24時間平均","reference":"年平均15 μg/m³、24時間平均45 μg/m³。","note":"WHO推奨値であり日本のSPM環境基準ではない。モデル値・測定条件・長短期を区別。","unit":"μg/m³"},"AIR.17":{"org":"WHO","kind":"関連指針（集計期間相違）","source":"https://www.who.int/teams/environment-climate-change-and-health/air-quality-and-health/health-impacts/types-of-pollutants","period":"PM10 時別モデルの日最大","reference":"年平均15 μg/m³、24時間平均45 μg/m³。","note":"1時間モデル値の日最大を年平均・24時間平均に直接比較しない。","unit":"μg/m³"},"ENV.01":{"org":"WHO","kind":"健康指針（人口加重曝露との区別）","source":"https://www.who.int/teams/environment-climate-change-and-health/air-quality-and-health/health-impacts/types-of-pollutants","period":"人口加重PM2.5年平均曝露","reference":"WHO 2021年指針：年平均5 μg/m³、24時間平均15 μg/m³。","note":"人口加重推計は地点別測定値の適合評価ではない。","unit":"μg/m³"},"ENV.10":{"org":"WHO","kind":"旧指針と改定指針の区別","source":"https://www.who.int/news-room/questions-and-answers/item/who-global-air-quality-guidelines","period":"旧指針を超過する人口割合","reference":"2005年PM2.5年平均指針10 μg/m³、2021年改定値5 μg/m³。","note":"元統計の閾値と年を確認。人口割合を濃度と比較しない。新指針の曝露割合へ読み替えない。","unit":"%"},"EDU.01":{"org":"世界銀行","kind":"統計指標の解釈","source":"https://datahelpdesk.worldbank.org/knowledgebase/articles/1986157-how-can-school-enrollment-and-completion-indicator","period":"日本 初等教育総就学率（年次）","reference":"総就学率は対象教育段階の全就学者数を公式就学年齢人口で割った比率。","note":"年齢外の就学者や留年者を含むため100%を超え得る。純就学率や修了率と区別。","unit":"%"},"EDU.02":{"org":"世界銀行","kind":"統計指標の解釈","source":"https://datahelpdesk.worldbank.org/knowledgebase/articles/1986157-how-can-school-enrollment-and-completion-indicator","period":"日本 中等教育総就学率（年次）","reference":"総就学率は対象教育段階の全就学者数を公式就学年齢人口で割った比率。","note":"年齢外の就学者や留年者を含むため100%を超え得る。純就学率や修了率と区別。","unit":"%"},"EDU.03":{"org":"世界銀行","kind":"統計指標の解釈","source":"https://datahelpdesk.worldbank.org/knowledgebase/articles/1986157-how-can-school-enrollment-and-completion-indicator","period":"日本 高等教育総就学率（年次）","reference":"総就学率は対象教育段階の全就学者数を公式就学年齢人口で割った比率。","note":"年齢外の就学者や留年者を含むため100%を超え得る。純就学率や修了率と区別。","unit":"%"},"FIN.36":{"org":"国際連合","kind":"SDG 9.5 政策指標","source":"https://sdgs.un.org/goals/goal9","period":"研究開発支出の対GDP比","reference":"研究開発支出の拡大を目指す国際目標。対GDP比は進捗指標9.5.1。","note":"すべての国に共通の数値閾値を設定しない。","unit":"%"},"SCI.01":{"org":"国際連合","kind":"SDG 9.5 政策指標","source":"https://sdgs.un.org/goals/goal9","period":"人口百万人当たり研究者数","reference":"研究者数の増加を目指す国際目標。進捗指標9.5.2は人口百万人当たり研究者数（FTE）。","note":"当該統計のFTE定義を確認。技術者や研究者以外の人数と区別。","unit":"人/百万人"},"SCI.02":{"org":"国際連合","kind":"関連政策指標（対象職種相違）","source":"https://sdgs.un.org/goals/goal9","period":"人口百万人当たり研究開発技術者数","reference":"SDG 9.5.2は研究者数（FTE）を対象とする。","note":"技術者数を研究者数の目標・統計に読み替えない。","unit":"人/百万人"},"UP.01":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"℃","period":"925hPa気温（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"925hPa面の気温。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.02":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"℃","period":"850hPa気温（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"850hPa面の気温。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.03":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"℃","period":"700hPa気温（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"700hPa面の気温。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.04":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"℃","period":"500hPa気温（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"500hPa面の気温。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.05":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"℃","period":"300hPa気温（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"300hPa面の気温。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.08":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"%","period":"850hPa湿度（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"850hPa面の相対湿度。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.09":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"%","period":"700hPa湿度（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"700hPa面の相対湿度。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.10":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"%","period":"500hPa湿度（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"500hPa面の相対湿度。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.11":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"m","period":"850hPa高度（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"850hPa面の高度。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.12":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"m","period":"700hPa高度（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"700hPa面の高度。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.13":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"m","period":"500hPa高度（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"500hPa面の高度。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.14":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"m","period":"300hPa高度（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"300hPa面の高度。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.15":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"m/s","period":"850hPa風速（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"850hPa面の風速。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.16":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"°","period":"850hPa風向（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"850hPa面の風向。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.17":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"m/s","period":"700hPa風速（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"700hPa面の風速。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.18":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"m/s","period":"500hPa風速（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"500hPa面の風速。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.19":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"m/s","period":"300hPa風速（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"300hPa面の風速。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"UP.20":{"org":"気象庁","kind":"指定気圧面の観測定義","unit":"°","period":"300hPa風向（観測時刻別）","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"300hPa面の風向。地点と観測回別の資料を参照できる。","note":"定時観測は9時・21時。平年値は1991〜2020年資料に基づくが、日別平年値は気温のみ。保存系列との地点・時刻・集計条件の一致は未監査。"},"WX.04":{"org":"気象庁","kind":"観測定義","unit":"℃","period":"正時","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","reference":"日平均気温は1時から24時の正時観測24回の平均。","note":"時別気温を日最高・最低の区分に直接適用しない。"},"WX.18":{"org":"気象庁","kind":"風向の用語定義","unit":"°","period":"地点・対象期間","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kaze.html","reference":"卓越風向は月または年を通じて最も吹きやすい方向。","note":"日別集計の定義との一致は未監査。方向を大小で危険分類しない。"},"WX.25":{"org":"気象庁","kind":"日射観測の定義","unit":"MJ/m²","period":"積算期間","source":"https://www.data.jma.go.jp/kousou/obs_third_div/rad/rad_sol.html","reference":"全天日射量は水平面の単位面積が受ける太陽放射エネルギー。","note":"積算量と瞬時照度は異なる。期間・単位・地点の一致は未監査。"},"WX.27":{"org":"気象庁","kind":"日射観測の定義","unit":"W/m²","period":"散乱日射照度","source":"https://www.jma.go.jp/jma/kishou/know/env/radiation/term_rad.html","reference":"水平面に入射する散乱日射の単位面積当たりの強さ。","note":"瞬時照度と積算量を区別。保存系列の集計条件は未監査。"},"WX.07":{"org":"気象庁","kind":"公式技術資料・定義（参考）","unit":"℃","period":"日較差","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html","reference":"日較差は日最高気温と日最低気温の差。","note":"同一地点・日界・系列の極値を照合。温度差に一律の危険区分を適用しない。"},"WX.11":{"org":"気象庁 福岡管区気象台","kind":"公式技術資料・定義（参考）","unit":"hPa","period":"水蒸気圧","source":"https://www.data.jma.go.jp/fukuoka/chosa/kaisetsu.html","reference":"気象月表の日平均蒸気圧は毎時24回の平均（hPa）。","note":"保存値が時別値か日平均か未監査。水蒸気圧を相対湿度と区別する。"},"WX.12":{"org":"気象庁 福岡管区気象台","kind":"公式技術資料・定義（参考）","unit":"hPa","period":"現地気圧","source":"https://www.data.jma.go.jp/fukuoka/chosa/kaisetsu.html","reference":"現地気圧は観測地点での気圧。日平均は毎時24回の平均。","note":"海面更正値と区別。標高・時刻・集計条件を照合する。"},"WX.13":{"org":"気象庁 福岡管区気象台","kind":"公式技術資料・定義（参考）","unit":"hPa","period":"海面更正気圧","source":"https://www.data.jma.go.jp/fukuoka/chosa/kaisetsu.html","reference":"海面気圧は東京湾平均海面の高さに換算した気圧。","note":"現地気圧と区別。モデルの平均海面気圧との定義・更正方法の一致は未監査。"},"UP.06":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"K","period":"850hPa相当温位","source":"https://www.weather.gov/mlb/adas_glossary","reference":"相当温位は凝結による潜熱の効果を考慮し、1000 hPaに断熱的に換算した温度。","note":"850 hPaでの算出式・水分・凝結過程の仮定を照合。温位と同一視しない。"},"UP.07":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"K","period":"850hPa温位","source":"https://marine.weather.gov/glossary.php?letter=p","reference":"温位は乾燥断熱過程で1000 hPaに換算した気温。","note":"基準気圧と算出式を確認。指定気圧面と地点・時刻を照合する。"},"UP.34":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"K","period":"700hPa 温位","source":"https://marine.weather.gov/glossary.php?letter=p","reference":"温位は乾燥断熱過程で1000 hPaに換算した気温。","note":"基準気圧と算出式を確認。指定気圧面と地点・時刻を照合する。"},"UP.35":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"K","period":"500hPa 温位","source":"https://marine.weather.gov/glossary.php?letter=p","reference":"温位は乾燥断熱過程で1000 hPaに換算した気温。","note":"基準気圧と算出式を確認。指定気圧面と地点・時刻を照合する。"},"UP.43":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"K","period":"925hPa温位 日平均","source":"https://marine.weather.gov/glossary.php?letter=p","reference":"温位は乾燥断熱過程で1000 hPaに換算した気温。","note":"基準気圧と算出式を確認。日平均は本システムの派生集計であり、原典の定義と日平均の算出方法を区別する。"},"UP.25":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"J/kg","period":"CAPE","source":"https://www.weather.gov/oun/spotterglossary","reference":"CAPEは対流に利用可能な浮力エネルギー（J/kg）。","note":"出発気塊の選択・積分方法・湿潤過程の仮定に依存。単一の値で荒天の発生を断定できない。"},"UP.26":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"J/kg","period":"CIN","source":"https://www.weather.gov/oun/spotterglossary","reference":"CINは対流開始までに越える必要のある負の浮力に対応するエネルギー。","note":"負値の積分と正の絶対量の表記を区別。気塊・積分範囲の一致は未監査。"},"UP.27":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"m","period":"LCL","source":"https://forecast.weather.gov/glossary.php?word=a","reference":"LCLは湿った気塊を乾燥断熱的に持ち上げたとき飽和に達する高度。","note":"気塊の選択、高度の基準面、圧力から高さへの換算を照合する。"},"UP.28":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"m","period":"LFC","source":"https://www.weather.gov/lmk/indices","reference":"LFCは持ち上げた気塊が正の浮力を得て自由対流を開始するレベル。","note":"気塊・高度基準・複数の交差点の扱いを照合。LFCなしを0 mと扱わない。"},"UP.29":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"m","period":"EL","source":"https://marine.weather.gov/glossary.php?word=equilibrium+level","reference":"ELはLFCより上で上昇気塊の温度が環境と再び一致するレベル。","note":"浮力判定の温度定義・高度基準・気塊を照合。ELなしを0 mと扱わない。"},"UP.30":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"mm","period":"可降水量","source":"https://forecast.weather.gov/glossary.php?word=b","reference":"可降水量は気柱中の水蒸気を凝結・降水させた場合の液体水の深さ。","note":"積分上端・下端の定義は資料により異なる。降水予報量と同じではない。"},"UP.31":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"m/s","period":"850–500hPa 鉛直風シア","source":"https://www.weather.gov/oun/spotterglossary","reference":"鉛直風シアは高度に伴う風向・風速の変化。","note":"指定された2気圧面での風ベクトル差の大きさと、風速のみの差や単位高度当たりの勾配を区別。保存系列の算出式は未監査。"},"UP.33":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"m/s","period":"925–850hPa 鉛直風シア","source":"https://www.weather.gov/oun/spotterglossary","reference":"鉛直風シアは高度に伴う風向・風速の変化。","note":"指定された2気圧面での風ベクトル差の大きさと、風速のみの差や単位高度当たりの勾配を区別。保存系列の算出式は未監査。"},"UP.32":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"℃/km","period":"850–500hPa 気温減率","source":"https://www.weather.gov/lmk/indices","reference":"環境気温減率は高度に伴う気温の変化率。","note":"指定2気圧面間の高度差・気温差および符号規約を確認。乾燥・湿潤断熱減率を環境気温減率の普遍的な危険基準として使用しない。"},"UP.44":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"℃/km","period":"700–500hPa気温減率","source":"https://www.weather.gov/lmk/indices","reference":"環境気温減率は高度に伴う気温の変化率。","note":"指定2気圧面間の高度差・気温差および符号規約を確認。乾燥・湿潤断熱減率を環境気温減率の普遍的な危険基準として使用しない。"},"UP.45":{"org":"米国気象局 NOAA/NWS","kind":"公式技術資料・定義（参考）","unit":"℃/km","period":"850–700hPa気温減率","source":"https://www.weather.gov/lmk/indices","reference":"環境気温減率は高度に伴う気温の変化率。","note":"指定2気圧面間の高度差・気温差および符号規約を確認。乾燥・湿潤断熱減率を環境気温減率の普遍的な危険基準として使用しない。"},"FIN.71":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/AUD","period":"豪ドル対円 ECB換算（AUD）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/AUD = (JPY/EUR) ÷ (AUD/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.72":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/CAD","period":"カナダドル対円 ECB換算（CAD）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/CAD = (JPY/EUR) ÷ (CAD/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.73":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/CHF","period":"スイスフラン対円 ECB換算（CHF）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/CHF = (JPY/EUR) ÷ (CHF/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.74":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/CNY","period":"人民元対円 ECB換算（CNY）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/CNY = (JPY/EUR) ÷ (CNY/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.75":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/HKD","period":"香港ドル対円 ECB換算（HKD）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/HKD = (JPY/EUR) ÷ (HKD/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.76":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/SGD","period":"シンガポールドル対円 ECB換算（SGD）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/SGD = (JPY/EUR) ÷ (SGD/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.77":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/KRW","period":"韓国ウォン対円 ECB換算（KRW）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/KRW = (JPY/EUR) ÷ (KRW/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.78":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/INR","period":"インドルピー対円 ECB換算（INR）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/INR = (JPY/EUR) ÷ (INR/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.79":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/IDR","period":"インドネシアルピア対円 ECB換算（IDR）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/IDR = (JPY/EUR) ÷ (IDR/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.80":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/MYR","period":"マレーシアリンギット対円 ECB換算（MYR）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/MYR = (JPY/EUR) ÷ (MYR/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.81":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/THB","period":"タイバーツ対円 ECB換算（THB）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/THB = (JPY/EUR) ÷ (THB/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.82":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/PHP","period":"フィリピンペソ対円 ECB換算（PHP）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/PHP = (JPY/EUR) ÷ (PHP/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.83":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/NZD","period":"NZドル対円 ECB換算（NZD）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/NZD = (JPY/EUR) ÷ (NZD/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.84":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/SEK","period":"スウェーデンクローナ対円 ECB換算（SEK）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/SEK = (JPY/EUR) ÷ (SEK/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.85":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/NOK","period":"ノルウェークローネ対円 ECB換算（NOK）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/NOK = (JPY/EUR) ÷ (NOK/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.86":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/DKK","period":"デンマーククローネ対円 ECB換算（DKK）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/DKK = (JPY/EUR) ÷ (DKK/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.87":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/PLN","period":"ポーランドズロチ対円 ECB換算（PLN）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/PLN = (JPY/EUR) ÷ (PLN/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.88":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/CZK","period":"チェココルナ対円 ECB換算（CZK）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/CZK = (JPY/EUR) ÷ (CZK/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.89":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/HUF","period":"ハンガリーフォリント対円 ECB換算（HUF）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/HUF = (JPY/EUR) ÷ (HUF/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.90":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/RON","period":"ルーマニアレウ対円 ECB換算（RON）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/RON = (JPY/EUR) ÷ (RON/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.91":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/ISK","period":"アイスランドクローナ対円 ECB換算（ISK）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/ISK = (JPY/EUR) ÷ (ISK/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.92":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/MXN","period":"メキシコペソ対円 ECB換算（MXN）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/MXN = (JPY/EUR) ÷ (MXN/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.93":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/BRL","period":"ブラジルレアル対円 ECB換算（BRL）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/BRL = (JPY/EUR) ÷ (BRL/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.94":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/ZAR","period":"南アフリカランド対円 ECB換算（ZAR）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/ZAR = (JPY/EUR) ÷ (ZAR/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.95":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/TRY","period":"トルコリラ対円 ECB換算（TRY）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/TRY = (JPY/EUR) ÷ (TRY/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.96":{"org":"欧州中央銀行（ECB）","kind":"公表参照レートに基づく派生換算","unit":"円/ILS","period":"イスラエルシェケル対円 ECB換算（ILS）（同一原典日）","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"円/ILS = (JPY/EUR) ÷ (ILS/EUR)。ECBのユーロ基準レート2本から算出。","note":"ECBが直接公表する円建てレートではない。両レートは同一公表日・正の有効値に限る。取引約定値・売買レートと区別し、保存系列との一致は未監査。","extra":"https://data.ecb.europa.eu/methodology/exchange-rates"},"FIN.51":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債1か月パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"1か月固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.52":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債2か月パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"2か月固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.53":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債3か月パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"3か月固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.54":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債4か月パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"4か月固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.55":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債6か月パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"6か月固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.56":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債1年パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"1年固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.57":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債2年パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"2年固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.58":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債3年パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"3年固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.59":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債5年パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"5年固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.60":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債7年パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"7年固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.61":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債20年パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"20年固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.62":{"org":"米国財務省","kind":"公式名目パー利回り（CMT）","unit":"%","period":"米国債30年パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"30年固定満期の名目パー利回り。市場の提示買値に基づく日次推計曲線から補間した利回り（%）。","note":"個別銘柄の約定利回りや政策金利とは異なる。現行の名目CMTにはゼロ下限がある。休場日・欠測・米国営業日と保存値の対応は未監査。"},"FIN.63":{"org":"米国財務省","kind":"公式実質パー利回り（R-CMT）","unit":"%","period":"米国債5年実質パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve","reference":"5年固定満期のTIPSに基づく実質パー利回り（%）。実質利回り曲線から補間される。","note":"名目利回りや実績インフレ率との差ではない。実質利回りは負になる場合もある。同一原典日・期間・保存値との対応は未監査。"},"FIN.64":{"org":"米国財務省","kind":"公式実質パー利回り（R-CMT）","unit":"%","period":"米国債7年実質パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve","reference":"7年固定満期のTIPSに基づく実質パー利回り（%）。実質利回り曲線から補間される。","note":"名目利回りや実績インフレ率との差ではない。実質利回りは負になる場合もある。同一原典日・期間・保存値との対応は未監査。"},"FIN.65":{"org":"米国財務省","kind":"公式実質パー利回り（R-CMT）","unit":"%","period":"米国債10年実質パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve","reference":"10年固定満期のTIPSに基づく実質パー利回り（%）。実質利回り曲線から補間される。","note":"名目利回りや実績インフレ率との差ではない。実質利回りは負になる場合もある。同一原典日・期間・保存値との対応は未監査。"},"FIN.66":{"org":"米国財務省","kind":"公式実質パー利回り（R-CMT）","unit":"%","period":"米国債20年実質パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve","reference":"20年固定満期のTIPSに基づく実質パー利回り（%）。実質利回り曲線から補間される。","note":"名目利回りや実績インフレ率との差ではない。実質利回りは負になる場合もある。同一原典日・期間・保存値との対応は未監査。"},"FIN.67":{"org":"米国財務省","kind":"公式実質パー利回り（R-CMT）","unit":"%","period":"米国債30年実質パー利回り（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve","reference":"30年固定満期のTIPSに基づく実質パー利回り（%）。実質利回り曲線から補間される。","note":"名目利回りや実績インフレ率との差ではない。実質利回りは負になる場合もある。同一原典日・期間・保存値との対応は未監査。"},"FIN.68":{"org":"米国財務省","kind":"公式名目利回りに基づく派生差","unit":"pt","period":"米国債10年−2年利回り差（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"10年 CMT − 2年 CMT（パーセントポイント）。","note":"同じ米国営業日の名目利回り2本が必要。正・負は利回り曲線の傾きを表し、単独で景気後退を断定しない。計算・保存系列との一致は未監査。"},"FIN.69":{"org":"米国財務省","kind":"公式名目利回りに基づく派生差","unit":"pt","period":"米国債10年−3か月利回り差（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"10年 CMT − 3か月 CMT（パーセントポイント）。","note":"同じ米国営業日の名目利回り2本が必要。正・負は利回り曲線の傾きを表し、単独で景気後退を断定しない。計算・保存系列との一致は未監査。"},"FIN.70":{"org":"米国財務省","kind":"公式名目利回りに基づく派生差","unit":"pt","period":"米国債30年−5年利回り差（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"30年 CMT − 5年 CMT（パーセントポイント）。","note":"同じ米国営業日の名目利回り2本が必要。正・負は利回り曲線の傾きを表し、単独で景気後退を断定しない。計算・保存系列との一致は未監査。"},"FIN.97":{"org":"米国財務省","kind":"公式名目・実質利回りに基づく派生差","unit":"pt","period":"米国債5年 名目−実質パー利回り差（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"5年名目CMT − 同年限の実質R-CMT（パーセントポイント）。","note":"名目と実質の同一営業日・同一年限の差。インフレ補償の参考指標であり、純粋な期待インフレや実績物価上昇率ではない。流動性・リスクプレミアムの影響があり、保存系列との一致は未監査。","extra":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve"},"FIN.98":{"org":"米国財務省","kind":"公式名目・実質利回りに基づく派生差","unit":"pt","period":"米国債7年 名目−実質パー利回り差（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"7年名目CMT − 同年限の実質R-CMT（パーセントポイント）。","note":"名目と実質の同一営業日・同一年限の差。インフレ補償の参考指標であり、純粋な期待インフレや実績物価上昇率ではない。流動性・リスクプレミアムの影響があり、保存系列との一致は未監査。","extra":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve"},"FIN.99":{"org":"米国財務省","kind":"公式名目・実質利回りに基づく派生差","unit":"pt","period":"米国債10年 名目−実質パー利回り差（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"10年名目CMT − 同年限の実質R-CMT（パーセントポイント）。","note":"名目と実質の同一営業日・同一年限の差。インフレ補償の参考指標であり、純粋な期待インフレや実績物価上昇率ではない。流動性・リスクプレミアムの影響があり、保存系列との一致は未監査。","extra":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve"},"FIN.100":{"org":"米国財務省","kind":"公式名目・実質利回りに基づく派生差","unit":"pt","period":"米国債20年 名目−実質パー利回り差（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"20年名目CMT − 同年限の実質R-CMT（パーセントポイント）。","note":"名目と実質の同一営業日・同一年限の差。インフレ補償の参考指標であり、純粋な期待インフレや実績物価上昇率ではない。流動性・リスクプレミアムの影響があり、保存系列との一致は未監査。","extra":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve"},"FIN.101":{"org":"米国財務省","kind":"公式名目・実質利回りに基づく派生差","unit":"pt","period":"米国債30年 名目−実質パー利回り差（同一原典日）","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"30年名目CMT − 同年限の実質R-CMT（パーセントポイント）。","note":"名目と実質の同一営業日・同一年限の差。インフレ補償の参考指標であり、純粋な期待インフレや実績物価上昇率ではない。流動性・リスクプレミアムの影響があり、保存系列との一致は未監査。","extra":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_real_yield_curve"},"SOC.16":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.POP.TOTL?locations=JP","extra":"https://api.worldbank.org/v2/indicator/SP.POP.TOTL?format=json","reference":"年央の人口推計。法的地位・国籍を問わず居住者を数える。","note":"指標コード SP.POP.TOTL。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"SOC.17":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.POP.65UP.TO.ZS?locations=JP","extra":"https://api.worldbank.org/v2/indicator/SP.POP.65UP.TO.ZS?format=json","reference":"65歳以上の人口が総人口に占める割合。","note":"指標コード SP.POP.65UP.TO.ZS。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"SOC.18":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"人/女性","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.DYN.TFRT.IN?locations=JP","extra":"https://api.worldbank.org/v2/indicator/SP.DYN.TFRT.IN?format=json","reference":"当該年の年齢別出生率が続くと仮定した女性1人当たりの出生児数。","note":"指標コード SP.DYN.TFRT.IN。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"SOC.19":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"年","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.DYN.LE00.IN?locations=JP","extra":"https://api.worldbank.org/v2/indicator/SP.DYN.LE00.IN?format=json","reference":"出生時の年齢別死亡率が生涯続くと仮定した新生児の平均生存年数。","note":"指標コード SP.DYN.LE00.IN。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"SOC.20":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.URB.TOTL.IN.ZS?locations=JP","extra":"https://api.worldbank.org/v2/indicator/SP.URB.TOTL.IN.ZS?format=json","reference":"各国の統計機関が定める都市地域の居住人口が総人口に占める割合。","note":"指標コード SP.URB.TOTL.IN.ZS。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"FIN.26":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"USD/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.PCAP.CD?locations=JP","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.PCAP.CD?format=json","reference":"当年価格の米ドル建て国内総生産を人口で除した値。物価変動の調整なし。","note":"指標コード NY.GDP.PCAP.CD。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"SOC.22":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS?locations=JP","extra":"https://api.worldbank.org/v2/indicator/SL.UEM.TOTL.ZS?format=json","reference":"就業しておらず、就業可能で求職している人が労働力人口に占める割合（ILOモデル推計）。","note":"指標コード SL.UEM.TOTL.ZS。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"AGR.01":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.LND.FRST.ZS?locations=JP","extra":"https://api.worldbank.org/v2/indicator/AG.LND.FRST.ZS?format=json","reference":"自然林・人工林の面積が陸地面積に占める割合。農業生産用樹木や都市公園の樹木を除く。","note":"指標コード AG.LND.FRST.ZS。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"AGR.02":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.LND.AGRI.ZS?locations=JP","extra":"https://api.worldbank.org/v2/indicator/AG.LND.AGRI.ZS?format=json","reference":"耕地・永年作物栽培地・永年牧草地の合計が陸地面積に占める割合。","note":"指標コード AG.LND.AGRI.ZS。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"AGR.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.LND.ARBL.ZS?locations=JP","extra":"https://api.worldbank.org/v2/indicator/AG.LND.ARBL.ZS?format=json","reference":"一時作物の栽培地、一時牧草地、一時休閑地などの陸地面積に対する割合。","note":"指標コード AG.LND.ARBL.ZS。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"AGR.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"kg/ha","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.YLD.CREL.KG?locations=JP","extra":"https://api.worldbank.org/v2/indicator/AG.YLD.CREL.KG?format=json","reference":"乾燥穀粒として収穫した穀物の収穫面積1 ha当たり生産量。","note":"指標コード AG.YLD.CREL.KG。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"AGR.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.LND.IRIG.AG.ZS?locations=JP","extra":"https://api.worldbank.org/v2/indicator/AG.LND.IRIG.AG.ZS?format=json","reference":"農用地に占める灌漑農地面積の割合。","note":"指標コード AG.LND.IRIG.AG.ZS。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"AGR.13":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計定義","unit":"ha","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.LND.CREL.HA","extra":"https://api.worldbank.org/v2/indicator/AG.LND.CREL.HA?format=json","reference":"穀物の収穫面積。国によっては播種・栽培面積による報告。","note":"指標コード AG.LND.CREL.HA。原典の定義を参照。保存値・年・単位変換・改訂版との一致は未監査。数値に一律の危険区分を付けない。"},"UP.24":{"org":"米国気象局 NOAA/NWS","kind":"公式気象用語定義","unit":"m","period":"気温鉛直分布","source":"https://forecast.weather.gov/glossary.php?word=Freezing+Level","reference":"気温が初めて氷点下になる高度。0℃の等温線との交差から求める。","note":"複数交差点、高度基準、補間法、モデル値と観測値の区別は未監査。着氷危険の直接判定ではない。"},"AGR.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"kg/ha","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.CON.FERT.ZS?locations=JP","extra":"https://api.worldbank.org/v2/indicator/AG.CON.FERT.ZS?format=json","reference":"公式指標名：Fertilizer consumption (kilograms per hectare of arable land)（AG.CON.FERT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RIV.16":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"十億m³","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.H2O.FWTL.K3?locations=JP","extra":"https://api.worldbank.org/v2/indicator/ER.H2O.FWTL.K3?format=json","reference":"公式指標名：Annual freshwater withdrawals, total (billion cubic meters)（ER.H2O.FWTL.K3）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。日本全国の年間取水量であり、個別河川の流量ではない。"},"WAT.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.H2O.FWAG.ZS","extra":"https://api.worldbank.org/v2/indicator/ER.H2O.FWAG.ZS?format=json","reference":"公式指標名：Annual freshwater withdrawals, agriculture (% of total freshwater withdrawal)（ER.H2O.FWAG.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"WAT.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.H2O.FWDM.ZS","extra":"https://api.worldbank.org/v2/indicator/ER.H2O.FWDM.ZS?format=json","reference":"公式指標名：Annual freshwater withdrawals, domestic (% of total freshwater withdrawal)（ER.H2O.FWDM.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"WAT.07":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.H2O.FWIN.ZS","extra":"https://api.worldbank.org/v2/indicator/ER.H2O.FWIN.ZS?format=json","reference":"公式指標名：Annual freshwater withdrawals, industry (% of total freshwater withdrawal)（ER.H2O.FWIN.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"WAT.09":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"2015 USD/m³","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.GDP.FWTL.M3.KD","extra":"https://api.worldbank.org/v2/indicator/ER.GDP.FWTL.M3.KD?format=json","reference":"公式指標名：Water productivity, total (constant 2015 US$ GDP per cubic meter of total freshwater withdrawal)（ER.GDP.FWTL.M3.KD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"WAT.10":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"m³/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.H2O.INTR.PC","extra":"https://api.worldbank.org/v2/indicator/ER.H2O.INTR.PC?format=json","reference":"公式指標名：Renewable internal freshwater resources per capita (cubic meters)（ER.H2O.INTR.PC）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.23":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.ELC.COAL.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.ELC.COAL.ZS?format=json","reference":"公式指標名：Electricity production from coal sources (% of total)（EG.ELC.COAL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.24":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.ELC.NGAS.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.ELC.NGAS.ZS?format=json","reference":"公式指標名：Electricity production from natural gas sources (% of total)（EG.ELC.NGAS.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.25":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.ELC.NUCL.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.ELC.NUCL.ZS?format=json","reference":"公式指標名：Electricity production from nuclear sources (% of total)（EG.ELC.NUCL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.26":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.ELC.HYRO.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.ELC.HYRO.ZS?format=json","reference":"公式指標名：Electricity production from hydroelectric sources (% of total)（EG.ELC.HYRO.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.27":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.ELC.RNWX.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.ELC.RNWX.ZS?format=json","reference":"公式指標名：Electricity production from renewable sources, excluding hydroelectric (% of total)（EG.ELC.RNWX.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.28":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.ELC.LOSS.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.ELC.LOSS.ZS?format=json","reference":"公式指標名：Electric power transmission and distribution losses (% of output)（EG.ELC.LOSS.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。分母は原典の electricity output。"},"PWR.29":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"kWh/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.USE.ELEC.KH.PC","extra":"https://api.worldbank.org/v2/indicator/EG.USE.ELEC.KH.PC?format=json","reference":"公式指標名：Electric power consumption (kWh per capita)（EG.USE.ELEC.KH.PC）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.30":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"MJ/2021 PPP USD","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.EGY.PRIM.PP.KD","extra":"https://api.worldbank.org/v2/indicator/EG.EGY.PRIM.PP.KD?format=json","reference":"公式指標名：Energy intensity level of primary energy (MJ/$2021 PPP GDP)（EG.EGY.PRIM.PP.KD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.31":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.USE.COMM.FO.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.USE.COMM.FO.ZS?format=json","reference":"公式指標名：Fossil fuel energy consumption (% of total)（EG.USE.COMM.FO.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.32":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.IMP.CONS.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.IMP.CONS.ZS?format=json","reference":"公式指標名：Energy imports, net (% of energy use)（EG.IMP.CONS.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.27":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.MKTP.KD.ZG?format=json","reference":"公式指標名：GDP growth (annual %)（NY.GDP.MKTP.KD.ZG）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.29":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.DEFL.KD.ZG","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.DEFL.KD.ZG?format=json","reference":"公式指標名：Inflation, GDP deflator (annual %)（NY.GDP.DEFL.KD.ZG）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.30":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NE.GDI.FTOT.ZS","extra":"https://api.worldbank.org/v2/indicator/NE.GDI.FTOT.ZS?format=json","reference":"公式指標名：Gross fixed capital formation (% of GDP)（NE.GDI.FTOT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.31":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDS.TOTL.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.GDS.TOTL.ZS?format=json","reference":"公式指標名：Gross domestic savings (% of GDP)（NY.GDS.TOTL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.32":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NE.EXP.GNFS.ZS","extra":"https://api.worldbank.org/v2/indicator/NE.EXP.GNFS.ZS?format=json","reference":"公式指標名：Exports of goods and services (% of GDP)（NE.EXP.GNFS.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.33":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NE.IMP.GNFS.ZS","extra":"https://api.worldbank.org/v2/indicator/NE.IMP.GNFS.ZS?format=json","reference":"公式指標名：Imports of goods and services (% of GDP)（NE.IMP.GNFS.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.34":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/BN.CAB.XOKA.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/BN.CAB.XOKA.GD.ZS?format=json","reference":"公式指標名：Current account balance (% of GDP)（BN.CAB.XOKA.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.35":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/BX.KLT.DINV.WD.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/BX.KLT.DINV.WD.GD.ZS?format=json","reference":"公式指標名：Foreign direct investment, net inflows (% of GDP)（BX.KLT.DINV.WD.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.01":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NV.IND.MANF.ZS","extra":"https://api.worldbank.org/v2/indicator/NV.IND.MANF.ZS?format=json","reference":"公式指標名：Manufacturing, value added (% of GDP)（NV.IND.MANF.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.02":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NV.IND.TOTL.ZS","extra":"https://api.worldbank.org/v2/indicator/NV.IND.TOTL.ZS?format=json","reference":"公式指標名：Industry (including construction), value added (% of GDP)（NV.IND.TOTL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NV.SRV.TOTL.ZS","extra":"https://api.worldbank.org/v2/indicator/NV.SRV.TOTL.ZS?format=json","reference":"公式指標名：Services, value added (% of GDP)（NV.SRV.TOTL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NV.AGR.TOTL.ZS","extra":"https://api.worldbank.org/v2/indicator/NV.AGR.TOTL.ZS?format=json","reference":"公式指標名：Agriculture, forestry, and fishing, value added (% of GDP)（NV.AGR.TOTL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/TX.VAL.TECH.MF.ZS","extra":"https://api.worldbank.org/v2/indicator/TX.VAL.TECH.MF.ZS?format=json","reference":"公式指標名：High-technology exports (% of manufactured exports)（TX.VAL.TECH.MF.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人","period":"日本・年次","source":"https://data.worldbank.org/indicator/IS.AIR.PSGR","extra":"https://api.worldbank.org/v2/indicator/IS.AIR.PSGR?format=json","reference":"公式指標名：Air transport, passengers carried（IS.AIR.PSGR）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.07":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"百万t·km","period":"日本・年次","source":"https://data.worldbank.org/indicator/IS.AIR.GOOD.MT.K1","extra":"https://api.worldbank.org/v2/indicator/IS.AIR.GOOD.MT.K1?format=json","reference":"公式指標名：Air transport, freight (million ton-km)（IS.AIR.GOOD.MT.K1）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.08":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"TEU","period":"日本・年次","source":"https://data.worldbank.org/indicator/IS.SHP.GOOD.TU","extra":"https://api.worldbank.org/v2/indicator/IS.SHP.GOOD.TU?format=json","reference":"公式指標名：Container port traffic (TEU: 20 foot equivalent units)（IS.SHP.GOOD.TU）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ENV.02":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.LND.PTLD.ZS","extra":"https://api.worldbank.org/v2/indicator/ER.LND.PTLD.ZS?format=json","reference":"公式指標名：Terrestrial protected areas (% of total land area)（ER.LND.PTLD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ENV.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.MRN.PTMR.ZS","extra":"https://api.worldbank.org/v2/indicator/ER.MRN.PTMR.ZS?format=json","reference":"公式指標名：Marine protected areas (% of territorial waters)（ER.MRN.PTMR.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。原典の territorial waters の定義を確認してから適用する。"},"ENV.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"t CO₂e/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/EN.GHG.CO2.PC.CE.AR5","extra":"https://api.worldbank.org/v2/indicator/EN.GHG.CO2.PC.CE.AR5?format=json","reference":"公式指標名：Carbon dioxide (CO2) emissions excluding LULUCF per capita (t CO2e/capita)（EN.GHG.CO2.PC.CE.AR5）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ENV.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"Mt CO₂e","period":"日本・年次","source":"https://data.worldbank.org/indicator/EN.GHG.CH4.MT.CE.AR5","extra":"https://api.worldbank.org/v2/indicator/EN.GHG.CH4.MT.CE.AR5?format=json","reference":"公式指標名：Methane (CH4) emissions (total) excluding LULUCF (Mt CO2e)（EN.GHG.CH4.MT.CE.AR5）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ENV.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"Mt CO₂e","period":"日本・年次","source":"https://data.worldbank.org/indicator/EN.GHG.N2O.MT.CE.AR5","extra":"https://api.worldbank.org/v2/indicator/EN.GHG.N2O.MT.CE.AR5?format=json","reference":"公式指標名：Nitrous oxide (N2O) emissions (total) excluding LULUCF (Mt CO2e)（EN.GHG.N2O.MT.CE.AR5）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.23":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人/千人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.MED.PHYS.ZS","extra":"https://api.worldbank.org/v2/indicator/SH.MED.PHYS.ZS?format=json","reference":"公式指標名：Physicians (per 1,000 people)（SH.MED.PHYS.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.24":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"床/千人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.MED.BEDS.ZS","extra":"https://api.worldbank.org/v2/indicator/SH.MED.BEDS.ZS?format=json","reference":"公式指標名：Hospital beds (per 1,000 people)（SH.MED.BEDS.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.25":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.XPD.CHEX.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/SH.XPD.CHEX.GD.ZS?format=json","reference":"公式指標名：Current health expenditure (% of GDP)（SH.XPD.CHEX.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.26":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/IT.NET.USER.ZS","extra":"https://api.worldbank.org/v2/indicator/IT.NET.USER.ZS?format=json","reference":"公式指標名：Individuals using the Internet (% of population)（IT.NET.USER.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.27":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.POP.GROW","extra":"https://api.worldbank.org/v2/indicator/SP.POP.GROW?format=json","reference":"公式指標名：Population growth (annual %)（SP.POP.GROW）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.28":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人/千人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.DYN.CBRT.IN","extra":"https://api.worldbank.org/v2/indicator/SP.DYN.CBRT.IN?format=json","reference":"公式指標名：Birth rate, crude (per 1,000 people)（SP.DYN.CBRT.IN）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.29":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人/千人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.DYN.CDRT.IN","extra":"https://api.worldbank.org/v2/indicator/SP.DYN.CDRT.IN?format=json","reference":"公式指標名：Death rate, crude (per 1,000 people)（SP.DYN.CDRT.IN）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.30":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SM.POP.NETM","extra":"https://api.worldbank.org/v2/indicator/SM.POP.NETM?format=json","reference":"公式指標名：Net migration（SM.POP.NETM）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.31":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.POP.DPND.OL","extra":"https://api.worldbank.org/v2/indicator/SP.POP.DPND.OL?format=json","reference":"公式指標名：Age dependency ratio, old (% of working-age population)（SP.POP.DPND.OL）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.32":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.POP.DPND.YG","extra":"https://api.worldbank.org/v2/indicator/SP.POP.DPND.YG?format=json","reference":"公式指標名：Age dependency ratio, young (% of working-age population)（SP.POP.DPND.YG）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.33":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.POP.0014.TO.ZS","extra":"https://api.worldbank.org/v2/indicator/SP.POP.0014.TO.ZS?format=json","reference":"公式指標名：Population ages 0-14 (% of total population)（SP.POP.0014.TO.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.01":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.TLF.CACT.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.TLF.CACT.ZS?format=json","reference":"公式指標名：Labor force participation rate, total (% of total population ages 15+) (modeled ILO estimate)（SL.TLF.CACT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.02":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.TLF.CACT.FE.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.TLF.CACT.FE.ZS?format=json","reference":"公式指標名：Labor force participation rate, female (% of female population ages 15+) (modeled ILO estimate)（SL.TLF.CACT.FE.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.TLF.CACT.MA.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.TLF.CACT.MA.ZS?format=json","reference":"公式指標名：Labor force participation rate, male (% of male population ages 15+) (modeled ILO estimate)（SL.TLF.CACT.MA.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.UEM.1524.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.UEM.1524.ZS?format=json","reference":"公式指標名：Unemployment, youth total (% of total labor force ages 15-24) (modeled ILO estimate)（SL.UEM.1524.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.AGR.EMPL.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.AGR.EMPL.ZS?format=json","reference":"公式指標名：Employment in agriculture (% of total employment) (modeled ILO estimate)（SL.AGR.EMPL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.IND.EMPL.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.IND.EMPL.ZS?format=json","reference":"公式指標名：Employment in industry (% of total employment) (modeled ILO estimate)（SL.IND.EMPL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.07":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.SRV.EMPL.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.SRV.EMPL.ZS?format=json","reference":"公式指標名：Employment in services (% of total employment) (modeled ILO estimate)（SL.SRV.EMPL.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.08":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.EMP.TOTL.SP.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.EMP.TOTL.SP.ZS?format=json","reference":"公式指標名：Employment to population ratio, 15+, total (%) (modeled ILO estimate)（SL.EMP.TOTL.SP.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"EDU.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SE.XPD.TOTL.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/SE.XPD.TOTL.GD.ZS?format=json","reference":"公式指標名：Government expenditure on education, total (% of GDP)（SE.XPD.TOTL.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SCI.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"件","period":"日本・年次","source":"https://data.worldbank.org/indicator/IP.PAT.RESD","extra":"https://api.worldbank.org/v2/indicator/IP.PAT.RESD?format=json","reference":"公式指標名：Patent applications, residents（IP.PAT.RESD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SCI.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"件","period":"日本・年次","source":"https://data.worldbank.org/indicator/IP.PAT.NRES","extra":"https://api.worldbank.org/v2/indicator/IP.PAT.NRES?format=json","reference":"公式指標名：Patent applications, nonresidents（IP.PAT.NRES）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SCI.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"意匠数","period":"日本・年次","source":"https://data.worldbank.org/indicator/IP.IDS.RSCT","extra":"https://api.worldbank.org/v2/indicator/IP.IDS.RSCT?format=json","reference":"公式指標名：Industrial design applications, resident, by count（IP.IDS.RSCT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SCI.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"意匠数","period":"日本・年次","source":"https://data.worldbank.org/indicator/IP.IDS.NRCT","extra":"https://api.worldbank.org/v2/indicator/IP.IDS.NRCT?format=json","reference":"公式指標名：Industrial design applications, nonresident, by count（IP.IDS.NRCT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SCI.07":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"件","period":"日本・年次","source":"https://data.worldbank.org/indicator/IP.JRN.ARTC.SC","extra":"https://api.worldbank.org/v2/indicator/IP.JRN.ARTC.SC?format=json","reference":"公式指標名：Scientific and technical journal articles（IP.JRN.ARTC.SC）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ICT.01":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"契約/百人","period":"日本・年次","source":"https://data.worldbank.org/indicator/IT.CEL.SETS.P2","extra":"https://api.worldbank.org/v2/indicator/IT.CEL.SETS.P2?format=json","reference":"公式指標名：Mobile cellular subscriptions (per 100 people)（IT.CEL.SETS.P2）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ICT.02":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"契約/百人","period":"日本・年次","source":"https://data.worldbank.org/indicator/IT.MLT.MAIN.P2","extra":"https://api.worldbank.org/v2/indicator/IT.MLT.MAIN.P2?format=json","reference":"公式指標名：Fixed telephone subscriptions (per 100 people)（IT.MLT.MAIN.P2）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ICT.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"契約/百人","period":"日本・年次","source":"https://data.worldbank.org/indicator/IT.NET.BBND.P2","extra":"https://api.worldbank.org/v2/indicator/IT.NET.BBND.P2?format=json","reference":"公式指標名：Fixed broadband subscriptions (per 100 people)（IT.NET.BBND.P2）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ICT.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"台/百万人","period":"日本・年次","source":"https://data.worldbank.org/indicator/IT.NET.SECR.P6","extra":"https://api.worldbank.org/v2/indicator/IT.NET.SECR.P6?format=json","reference":"公式指標名：Secure Internet servers (per 1 million people)（IT.NET.SECR.P6）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"AGR.07":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"指数","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.PRD.FOOD.XD","extra":"https://api.worldbank.org/v2/indicator/AG.PRD.FOOD.XD?format=json","reference":"公式指標名：Food production index (2014-2016 = 100)（AG.PRD.FOOD.XD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"AGR.08":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"指数","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.PRD.CROP.XD","extra":"https://api.worldbank.org/v2/indicator/AG.PRD.CROP.XD?format=json","reference":"公式指標名：Crop production index (2014-2016 = 100)（AG.PRD.CROP.XD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"AGR.09":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"指数","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.PRD.LVSK.XD","extra":"https://api.worldbank.org/v2/indicator/AG.PRD.LVSK.XD?format=json","reference":"公式指標名：Livestock production index (2014-2016 = 100)（AG.PRD.LVSK.XD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"AGR.10":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"t","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.PRD.CREL.MT","extra":"https://api.worldbank.org/v2/indicator/AG.PRD.CREL.MT?format=json","reference":"公式指標名：Cereal production (metric tons)（AG.PRD.CREL.MT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"AGR.11":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"t","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.FSH.CAPT.MT","extra":"https://api.worldbank.org/v2/indicator/ER.FSH.CAPT.MT?format=json","reference":"公式指標名：Capture fisheries production (metric tons)（ER.FSH.CAPT.MT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"AGR.12":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"t","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.FSH.AQUA.MT","extra":"https://api.worldbank.org/v2/indicator/ER.FSH.AQUA.MT?format=json","reference":"公式指標名：Aquaculture production (metric tons)（ER.FSH.AQUA.MT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"AGR.14":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.LND.CROP.ZS","extra":"https://api.worldbank.org/v2/indicator/AG.LND.CROP.ZS?format=json","reference":"公式指標名：Permanent cropland (% of land area)（AG.LND.CROP.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"AGR.15":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.CON.FERT.PT.ZS","extra":"https://api.worldbank.org/v2/indicator/AG.CON.FERT.PT.ZS?format=json","reference":"公式指標名：Fertilizer consumption (% of fertilizer production)（AG.CON.FERT.PT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.36":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.IMM.IDPT","extra":"https://api.worldbank.org/v2/indicator/SH.IMM.IDPT?format=json","reference":"公式指標名：Immunization, DPT (% of children ages 12-23 months)（SH.IMM.IDPT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.37":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.IMM.MEAS","extra":"https://api.worldbank.org/v2/indicator/SH.IMM.MEAS?format=json","reference":"公式指標名：Immunization, measles (% of children ages 12-23 months)（SH.IMM.MEAS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.38":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.XPD.OOPC.CH.ZS","extra":"https://api.worldbank.org/v2/indicator/SH.XPD.OOPC.CH.ZS?format=json","reference":"公式指標名：Out-of-pocket expenditure (% of current health expenditure)（SH.XPD.OOPC.CH.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.34":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.ELC.RNEW.ZS","extra":"https://api.worldbank.org/v2/indicator/EG.ELC.RNEW.ZS?format=json","reference":"公式指標名：Renewable electricity output (% of total electricity output)（EG.ELC.RNEW.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"PWR.35":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"kg石油換算/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/EG.USE.PCAP.KG.OE","extra":"https://api.worldbank.org/v2/indicator/EG.USE.PCAP.KG.OE?format=json","reference":"公式指標名：Energy use (kg of oil equivalent per capita)（EG.USE.PCAP.KG.OE）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.37":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"USD","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.MKTP.CD","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.MKTP.CD?format=json","reference":"公式指標名：GDP (current US$)（NY.GDP.MKTP.CD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.38":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/GC.DOD.TOTL.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/GC.DOD.TOTL.GD.ZS?format=json","reference":"公式指標名：Central government debt, total (% of GDP)（GC.DOD.TOTL.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.39":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"USD","period":"日本・年次","source":"https://data.worldbank.org/indicator/FI.RES.TOTL.CD","extra":"https://api.worldbank.org/v2/indicator/FI.RES.TOTL.CD?format=json","reference":"公式指標名：Total reserves (includes gold, current US$)（FI.RES.TOTL.CD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.40":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NE.CON.PRVT.ZS","extra":"https://api.worldbank.org/v2/indicator/NE.CON.PRVT.ZS?format=json","reference":"公式指標名：Households and NPISHs final consumption expenditure (% of GDP)（NE.CON.PRVT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.01":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.TOTL.RT.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.TOTL.RT.ZS?format=json","reference":"公式指標名：Total natural resources rents (% of GDP)（NY.GDP.TOTL.RT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.02":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.PETR.RT.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.PETR.RT.ZS?format=json","reference":"公式指標名：Oil rents (% of GDP)（NY.GDP.PETR.RT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.NGAS.RT.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.NGAS.RT.ZS?format=json","reference":"公式指標名：Natural gas rents (% of GDP)（NY.GDP.NGAS.RT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.COAL.RT.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.COAL.RT.ZS?format=json","reference":"公式指標名：Coal rents (% of GDP)（NY.GDP.COAL.RT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.MINR.RT.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.MINR.RT.ZS?format=json","reference":"公式指標名：Mineral rents (% of GDP)（NY.GDP.MINR.RT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.FRST.RT.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.FRST.RT.ZS?format=json","reference":"公式指標名：Forest rents (% of GDP)（NY.GDP.FRST.RT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.41":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"USD","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GNP.MKTP.CD","extra":"https://api.worldbank.org/v2/indicator/NY.GNP.MKTP.CD?format=json","reference":"公式指標名：GNI (current US$)（NY.GNP.MKTP.CD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.42":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"USD/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GNP.PCAP.CD","extra":"https://api.worldbank.org/v2/indicator/NY.GNP.PCAP.CD?format=json","reference":"公式指標名：GNI per capita, Atlas method (current US$)（NY.GNP.PCAP.CD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.43":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.GDP.PCAP.KD.ZG","extra":"https://api.worldbank.org/v2/indicator/NY.GDP.PCAP.KD.ZG?format=json","reference":"公式指標名：GDP per capita growth (annual %)（NY.GDP.PCAP.KD.ZG）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.44":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NE.CON.GOVT.ZS","extra":"https://api.worldbank.org/v2/indicator/NE.CON.GOVT.ZS?format=json","reference":"公式指標名：General government final consumption expenditure (% of GDP)（NE.CON.GOVT.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.45":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/FS.AST.PRVT.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/FS.AST.PRVT.GD.ZS?format=json","reference":"公式指標名：Domestic credit to private sector (% of GDP)（FS.AST.PRVT.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.46":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/CM.MKT.LCAP.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/CM.MKT.LCAP.GD.ZS?format=json","reference":"公式指標名：Market capitalization of listed domestic companies (% of GDP)（CM.MKT.LCAP.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.47":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/GC.TAX.TOTL.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/GC.TAX.TOTL.GD.ZS?format=json","reference":"公式指標名：Tax revenue (% of GDP)（GC.TAX.TOTL.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.48":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/GC.REV.XGRT.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/GC.REV.XGRT.GD.ZS?format=json","reference":"公式指標名：Revenue, excluding grants (% of GDP)（GC.REV.XGRT.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.49":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NE.RSB.GNFS.ZS","extra":"https://api.worldbank.org/v2/indicator/NE.RSB.GNFS.ZS?format=json","reference":"公式指標名：External balance on goods and services (% of GDP)（NE.RSB.GNFS.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"FIN.50":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/BM.KLT.DINV.WD.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/BM.KLT.DINV.WD.GD.ZS?format=json","reference":"公式指標名：Foreign direct investment, net outflows (% of GDP)（BM.KLT.DINV.WD.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"TRD.01":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"USD","period":"日本・年次","source":"https://data.worldbank.org/indicator/TX.VAL.MRCH.CD.WT","extra":"https://api.worldbank.org/v2/indicator/TX.VAL.MRCH.CD.WT?format=json","reference":"公式指標名：Merchandise exports (current US$)（TX.VAL.MRCH.CD.WT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"TRD.02":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"USD","period":"日本・年次","source":"https://data.worldbank.org/indicator/TM.VAL.MRCH.CD.WT","extra":"https://api.worldbank.org/v2/indicator/TM.VAL.MRCH.CD.WT?format=json","reference":"公式指標名：Merchandise imports (current US$)（TM.VAL.MRCH.CD.WT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"TRD.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/BG.GSR.NFSV.GD.ZS","extra":"https://api.worldbank.org/v2/indicator/BG.GSR.NFSV.GD.ZS?format=json","reference":"公式指標名：Trade in services (% of GDP)（BG.GSR.NFSV.GD.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"TRD.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"指数","period":"日本・年次","source":"https://data.worldbank.org/indicator/TT.PRI.MRCH.XD.WD","extra":"https://api.worldbank.org/v2/indicator/TT.PRI.MRCH.XD.WD?format=json","reference":"公式指標名：Net barter terms of trade index (2015 = 100)（TT.PRI.MRCH.XD.WD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。基準年2015年。"},"TRD.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/TX.VAL.FOOD.ZS.UN","extra":"https://api.worldbank.org/v2/indicator/TX.VAL.FOOD.ZS.UN?format=json","reference":"公式指標名：Food exports (% of merchandise exports)（TX.VAL.FOOD.ZS.UN）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"TRD.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/TM.VAL.FOOD.ZS.UN","extra":"https://api.worldbank.org/v2/indicator/TM.VAL.FOOD.ZS.UN?format=json","reference":"公式指標名：Food imports (% of merchandise imports)（TM.VAL.FOOD.ZS.UN）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"TRD.07":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/TX.VAL.FUEL.ZS.UN","extra":"https://api.worldbank.org/v2/indicator/TX.VAL.FUEL.ZS.UN?format=json","reference":"公式指標名：Fuel exports (% of merchandise exports)（TX.VAL.FUEL.ZS.UN）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"TRD.08":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/TM.VAL.FUEL.ZS.UN","extra":"https://api.worldbank.org/v2/indicator/TM.VAL.FUEL.ZS.UN?format=json","reference":"公式指標名：Fuel imports (% of merchandise imports)（TM.VAL.FUEL.ZS.UN）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"TRD.09":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/TX.VAL.MANF.ZS.UN","extra":"https://api.worldbank.org/v2/indicator/TX.VAL.MANF.ZS.UN?format=json","reference":"公式指標名：Manufactures exports (% of merchandise exports)（TX.VAL.MANF.ZS.UN）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"URB.01":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人/km²","period":"日本・年次","source":"https://data.worldbank.org/indicator/EN.POP.DNST","extra":"https://api.worldbank.org/v2/indicator/EN.POP.DNST?format=json","reference":"公式指標名：Population density (people per sq. km of land area)（EN.POP.DNST）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"URB.02":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SP.URB.GROW","extra":"https://api.worldbank.org/v2/indicator/SP.URB.GROW?format=json","reference":"公式指標名：Urban population growth (annual %)（SP.URB.GROW）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"URB.03":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/EN.URB.LCTY.UR.ZS","extra":"https://api.worldbank.org/v2/indicator/EN.URB.LCTY.UR.ZS?format=json","reference":"公式指標名：Population in the largest city (% of urban population)（EN.URB.LCTY.UR.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.09":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"km","period":"日本・年次","source":"https://data.worldbank.org/indicator/IS.RRS.TOTL.KM","extra":"https://api.worldbank.org/v2/indicator/IS.RRS.TOTL.KM?format=json","reference":"公式指標名：Rail lines (total route-km)（IS.RRS.TOTL.KM）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.10":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"百万人km","period":"日本・年次","source":"https://data.worldbank.org/indicator/IS.RRS.PASG.KM","extra":"https://api.worldbank.org/v2/indicator/IS.RRS.PASG.KM?format=json","reference":"公式指標名：Railways, passengers carried (million passenger-km)（IS.RRS.PASG.KM）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.11":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"百万tkm","period":"日本・年次","source":"https://data.worldbank.org/indicator/IS.RRS.GOOD.MT.K6","extra":"https://api.worldbank.org/v2/indicator/IS.RRS.GOOD.MT.K6?format=json","reference":"公式指標名：Railways, goods transported (million ton-km)（IS.RRS.GOOD.MT.K6）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"IND.12":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"便","period":"日本・年次","source":"https://data.worldbank.org/indicator/IS.AIR.DPRT","extra":"https://api.worldbank.org/v2/indicator/IS.AIR.DPRT?format=json","reference":"公式指標名：Air transport, registered carrier departures worldwide（IS.AIR.DPRT）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.39":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人/10万人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.TBS.INCD","extra":"https://api.worldbank.org/v2/indicator/SH.TBS.INCD?format=json","reference":"公式指標名：Incidence of tuberculosis (per 100,000 people)（SH.TBS.INCD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.41":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人/千人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.MED.NUMW.P3","extra":"https://api.worldbank.org/v2/indicator/SH.MED.NUMW.P3?format=json","reference":"公式指標名：Nurses and midwives (per 1,000 people)（SH.MED.NUMW.P3）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.42":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"USD/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.XPD.CHEX.PC.CD","extra":"https://api.worldbank.org/v2/indicator/SH.XPD.CHEX.PC.CD?format=json","reference":"公式指標名：Current health expenditure per capita (current US$)（SH.XPD.CHEX.PC.CD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.43":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.XPD.GHED.CH.ZS","extra":"https://api.worldbank.org/v2/indicator/SH.XPD.GHED.CH.ZS?format=json","reference":"公式指標名：Domestic general government health expenditure (% of current health expenditure)（SH.XPD.GHED.CH.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.44":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"L/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.ALC.PCAP.LI","extra":"https://api.worldbank.org/v2/indicator/SH.ALC.PCAP.LI?format=json","reference":"公式指標名：Total alcohol consumption per capita (liters of pure alcohol, projected estimates, 15+ years of age)（SH.ALC.PCAP.LI）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.45":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.PRV.SMOK","extra":"https://api.worldbank.org/v2/indicator/SH.PRV.SMOK?format=json","reference":"公式指標名：Prevalence of current tobacco use (% of adults)（SH.PRV.SMOK）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"SOC.46":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人/10万人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SH.STA.SUIC.P5","extra":"https://api.worldbank.org/v2/indicator/SH.STA.SUIC.P5?format=json","reference":"公式指標名：Suicide mortality rate (per 100,000 population)（SH.STA.SUIC.P5）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ENV.07":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"種","period":"日本・年次","source":"https://data.worldbank.org/indicator/EN.BIR.THRD.NO","extra":"https://api.worldbank.org/v2/indicator/EN.BIR.THRD.NO?format=json","reference":"公式指標名：Bird species, threatened（EN.BIR.THRD.NO）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ENV.08":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"種","period":"日本・年次","source":"https://data.worldbank.org/indicator/EN.MAM.THRD.NO","extra":"https://api.worldbank.org/v2/indicator/EN.MAM.THRD.NO?format=json","reference":"公式指標名：Mammal species, threatened（EN.MAM.THRD.NO）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"ENV.09":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"種","period":"日本・年次","source":"https://data.worldbank.org/indicator/EN.FSH.THRD.NO","extra":"https://api.worldbank.org/v2/indicator/EN.FSH.THRD.NO?format=json","reference":"公式指標名：Fish species, threatened（EN.FSH.THRD.NO）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"WAT.11":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"十億m³","period":"日本・年次","source":"https://data.worldbank.org/indicator/ER.H2O.INTR.K3","extra":"https://api.worldbank.org/v2/indicator/ER.H2O.INTR.K3?format=json","reference":"公式指標名：Renewable internal freshwater resources, total (billion cubic meters)（ER.H2O.INTR.K3）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"URB.04":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/AG.LND.EL5M.ZS","extra":"https://api.worldbank.org/v2/indicator/AG.LND.EL5M.ZS?format=json","reference":"公式指標名：Land area where elevation is below 5 meters (% of total land area)（AG.LND.EL5M.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.07":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.ADJ.DRES.GN.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.ADJ.DRES.GN.ZS?format=json","reference":"公式指標名：Adjusted savings: natural resources depletion (% of GNI)（NY.ADJ.DRES.GN.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.08":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.ADJ.DNGY.GN.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.ADJ.DNGY.GN.ZS?format=json","reference":"公式指標名：Adjusted savings: energy depletion (% of GNI)（NY.ADJ.DNGY.GN.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.09":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.ADJ.DFOR.GN.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.ADJ.DFOR.GN.ZS?format=json","reference":"公式指標名：Adjusted savings: net forest depletion (% of GNI)（NY.ADJ.DFOR.GN.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"RES.10":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/NY.ADJ.SVNG.GN.ZS","extra":"https://api.worldbank.org/v2/indicator/NY.ADJ.SVNG.GN.ZS?format=json","reference":"公式指標名：Adjusted net savings, including particulate emission damage (% of GNI)（NY.ADJ.SVNG.GN.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"EDU.05":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SE.PRM.TCHR","extra":"https://api.worldbank.org/v2/indicator/SE.PRM.TCHR?format=json","reference":"公式指標名：Primary education, teachers（SE.PRM.TCHR）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"EDU.06":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"人/教員","period":"日本・年次","source":"https://data.worldbank.org/indicator/SE.PRM.ENRL.TC.ZS","extra":"https://api.worldbank.org/v2/indicator/SE.PRM.ENRL.TC.ZS?format=json","reference":"公式指標名：Pupil-teacher ratio, primary（SE.PRM.ENRL.TC.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.09":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"2021国際ドル/人","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.GDP.PCAP.EM.KD","extra":"https://api.worldbank.org/v2/indicator/SL.GDP.PCAP.EM.KD?format=json","reference":"公式指標名：GDP per person employed (constant 2021 PPP $)（SL.GDP.PCAP.EM.KD）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"LAB.10":{"org":"世界銀行 WDI（各原統計機関）","kind":"公式統計指標・原典名称確認","unit":"%","period":"日本・年次","source":"https://data.worldbank.org/indicator/SL.EMP.VULN.ZS","extra":"https://api.worldbank.org/v2/indicator/SL.EMP.VULN.ZS?format=json","reference":"公式指標名：Vulnerable employment, total (% of total employment) (modeled ILO estimate)（SL.EMP.VULN.ZS）。","note":"公式名称・指標コードを取得ログで照合。個別の公式定義は原典リンクを参照。保存値・対象年・単位変換・改訂版・適用条件は未監査。一律の安全・危険判定は行わない。"},"EQ.01":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"世界M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。世界M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.02":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"日本周辺M3以上地震数（定義域固定）","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。日本周辺M3以上地震数（定義域固定）は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.05":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"世界最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。世界最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.08":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"km","period":"最大規模地震の深さ","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。最大規模地震の深さは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.09":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"地名","period":"最大規模地震の震央","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。最大規模地震の震央は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.16":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"全球 M5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。全球 M5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.17":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"全球 M6以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。全球 M6以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.18":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"全球 M7以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。全球 M7以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.19":{"org":"米国地質調査所（USGS）","kind":"震源深さ分類・カタログ参照","unit":"件","period":"全球 M4.5以上 浅発地震数（70km未満）","source":"https://www.usgs.gov/programs/earthquake-hazards/determining-depth-earthquake","reference":"震源深さ70 km未満の区分。","note":"USGSの浅発・中深発・深発の区分を参照。境界70・300 kmの重複を避ける半開区間はNEXUSの集計規約。保存事象・日界・完全性は未監査。","extra":"https://earthquake.usgs.gov/fdsnws/event/1/"},"EQ.20":{"org":"米国地質調査所（USGS）","kind":"震源深さ分類・カタログ参照","unit":"件","period":"全球 M4.5以上 中深発地震数（70–300km未満）","source":"https://www.usgs.gov/programs/earthquake-hazards/determining-depth-earthquake","reference":"震源深さ70 km以上300 km未満の区分。","note":"USGSの浅発・中深発・深発の区分を参照。境界70・300 kmの重複を避ける半開区間はNEXUSの集計規約。保存事象・日界・完全性は未監査。","extra":"https://earthquake.usgs.gov/fdsnws/event/1/"},"EQ.21":{"org":"米国地質調査所（USGS）","kind":"震源深さ分類・カタログ参照","unit":"件","period":"全球 M4.5以上 深発地震数（300km以上）","source":"https://www.usgs.gov/programs/earthquake-hazards/determining-depth-earthquake","reference":"震源深さ300 km以上の区分。","note":"USGSの浅発・中深発・深発の区分を参照。境界70・300 kmの重複を避ける半開区間はNEXUSの集計規約。保存事象・日界・完全性は未監査。","extra":"https://earthquake.usgs.gov/fdsnws/event/1/"},"EQ.22":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"km","period":"全球 M4.5以上 地震深さ中央値","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。全球 M4.5以上 地震深さ中央値は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.23":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"日本周辺固定矩形 M4以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。日本周辺固定矩形 M4以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.24":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"日本周辺固定矩形 M5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。日本周辺固定矩形 M5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.25":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"日本周辺固定矩形 最大マグニチュード（M3以上）","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。日本周辺固定矩形 最大マグニチュード（M3以上）は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.26":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"アラスカ周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。アラスカ周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.27":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"アラスカ周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。アラスカ周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.28":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"カリフォルニア周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。カリフォルニア周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.29":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"カリフォルニア周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。カリフォルニア周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.30":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"中米周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。中米周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.31":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"中米周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。中米周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.32":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"アンデス西岸周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。アンデス西岸周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.33":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"アンデス西岸周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。アンデス西岸周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.34":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"アイスランド周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。アイスランド周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.35":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"アイスランド周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。アイスランド周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.36":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"地中海周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。地中海周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.37":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"地中海周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。地中海周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.38":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"ヒマラヤ周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。ヒマラヤ周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.39":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"ヒマラヤ周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。ヒマラヤ周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.40":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"台湾周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。台湾周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.41":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"台湾周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。台湾周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.42":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"インドネシア周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。インドネシア周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.43":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"インドネシア周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。インドネシア周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.44":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"フィリピン周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。フィリピン周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.45":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"フィリピン周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。フィリピン周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.46":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"ニュージーランド周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。ニュージーランド周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.47":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"ニュージーランド周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。ニュージーランド周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.48":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"件","period":"トンガ・フィジー東方周辺 固定矩形 M4.5以上地震数","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。トンガ・フィジー東方周辺 固定矩形 M4.5以上地震数は選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"EQ.49":{"org":"米国地質調査所（USGS）","kind":"公式カタログに基づく集計定義","unit":"M","period":"トンガ・フィジー東方周辺 固定矩形 M4.5以上最大M","source":"https://earthquake.usgs.gov/fdsnws/event/1/","reference":"USGS地震カタログは期間・緯度経度・規模・深さで事象を検索できる。トンガ・フィジー東方周辺 固定矩形 M4.5以上最大Mは選択された事象集合の集計・抽出値。","note":"地域の固定矩形、下限規模、集計時間帯、重複排除・欠測・規模種別はNEXUSの条件。USGS公式の地域別公表集計値とは限らない。実データと取得元の一致は未監査。"},"SEA.01":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"JST","period":"満潮時刻（複数）","source":"https://www.data.jma.go.jp/kaiyou/db/tide/suisan/explanation.html","reference":"満潮となる時刻。潮位表には満潮・干潮の時刻と高さを掲載。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SEA.02":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"cm","period":"満潮潮位（複数）","source":"https://www.data.jma.go.jp/kaiyou/db/tide/suisan/explanation.html","reference":"満潮時の海面の高さ。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SEA.03":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"JST","period":"干潮時刻（複数）","source":"https://www.data.jma.go.jp/kaiyou/db/tide/suisan/explanation.html","reference":"干潮となる時刻。潮位表の時刻を参照。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SEA.04":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"cm","period":"干潮潮位（複数）","source":"https://www.data.jma.go.jp/kaiyou/db/tide/suisan/explanation.html","reference":"干潮時の海面の高さ。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SEA.05":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"cm","period":"日内潮位差","source":"https://www.data.jma.go.jp/kaiyou/db/tide/suisan/explanation.html","reference":"日内の潮位の最大値と最小値との差として扱う。大潮・小潮では干満差が変化する。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SEA.06":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"","period":"潮回り","source":"https://www.data.jma.go.jp/kaiyou/db/tide/suisan/explanation.html","reference":"新月・満月前後は大潮、上弦・下弦前後は小潮となる。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SEA.07":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"cm","period":"推算潮位（時別）","source":"https://www.data.jma.go.jp/kaiyou/db/tide/suisan/explanation.html","reference":"天文潮位は天体の周期的な影響に基づく予測潮位。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SEA.08":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"cm","period":"実測潮位（時別）","source":"https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/explanation.html","reference":"検潮所の観測資料に掲載される毎時潮位。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SEA.09":{"org":"気象庁","kind":"公式潮汐・潮位資料","unit":"cm","period":"潮位偏差","source":"https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/explanation.html","reference":"実測潮位から同一基準面の天文潮位を差し引いた偏差。","note":"地点、JST日界、潮位基準面、速報・確定、実測と推算の区別を照合する。潮位表基準面と観測基準面は異なる場合がある。保存系列の適用条件は未監査。"},"SW.06":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"km/s","period":"太陽風速度","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。太陽風速度に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.07":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"個/cm³","period":"太陽風密度","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。太陽風密度に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.08":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"K","period":"太陽風温度","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。太陽風温度に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.09":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"nT","period":"惑星間磁場強度","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。惑星間磁場強度に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.10":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"nT","period":"磁場Bz","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。磁場Bzに対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.21":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"km/s","period":"太陽風速度 早朝平均","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。太陽風速度 早朝平均に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.22":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"km/s","period":"太陽風速度 早朝最大","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。太陽風速度 早朝最大に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.23":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"個/cm³","period":"太陽風陽子密度 早朝平均","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。太陽風陽子密度 早朝平均に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.24":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"個/cm³","period":"太陽風陽子密度 早朝最大","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。太陽風陽子密度 早朝最大に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.25":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"K","period":"太陽風陽子温度 早朝平均","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。太陽風陽子温度 早朝平均に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.27":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"nT","period":"惑星間磁場Bt 早朝平均","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。惑星間磁場Bt 早朝平均に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.28":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"nT","period":"惑星間磁場Bt 早朝最大","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。惑星間磁場Bt 早朝最大に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.29":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"nT","period":"惑星間磁場Bz GSM 早朝平均","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。惑星間磁場Bz GSM 早朝平均に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.30":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"nT","period":"惑星間磁場Bz GSM 早朝最小","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。惑星間磁場Bz GSM 早朝最小に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.31":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"nT","period":"惑星間磁場By GSM 早朝平均","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。惑星間磁場By GSM 早朝平均に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.32":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式太陽風観測資料・派生集計参照","unit":"%","period":"南向き磁場Bz 早朝時間割合","source":"https://www.spaceweather.gov/products/solar-wind","reference":"地球上流の宇宙機が観測する太陽風プラズマ（速度・密度・温度）と惑星間磁場（GSM座標）の資料。南向き磁場Bz 早朝時間割合に対応する観測成分または集計。","note":"宇宙機・観測時刻・GSM座標・品質・早朝集計窓・有効標本率を照合。平均・最大・割合はNEXUSの派生集計。単独の値から磁気嵐を断定しない。保存系列は未監査。"},"SW.05":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式軟X線フレア分類","unit":"件","period":"M級以上フレア数","source":"https://www.spaceweather.gov/phenomena/solar-flares-radio-blackouts","reference":"M級以上は軟X線ピーク10⁻⁵ W/m²以上の事象。","note":"GOESの0.1–0.8 nm帯のピーク放射照度による分類。件数はNEXUSの対象期間・事象単位の集計。放射照度の閾値を件数の危険度に流用しない。イベント定義・欠測・保存値は未監査。"},"SW.35":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式軟X線フレア分類","unit":"件","period":"C級X線フレア数","source":"https://www.spaceweather.gov/phenomena/solar-flares-radio-blackouts","reference":"C級は軟X線ピーク10⁻⁶以上10⁻⁵ W/m²未満。","note":"GOESの0.1–0.8 nm帯のピーク放射照度による分類。件数はNEXUSの対象期間・事象単位の集計。放射照度の閾値を件数の危険度に流用しない。イベント定義・欠測・保存値は未監査。"},"SW.36":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式軟X線フレア分類","unit":"件","period":"M級X線フレア数","source":"https://www.spaceweather.gov/phenomena/solar-flares-radio-blackouts","reference":"M級は軟X線ピーク10⁻⁵以上10⁻⁴ W/m²未満。","note":"GOESの0.1–0.8 nm帯のピーク放射照度による分類。件数はNEXUSの対象期間・事象単位の集計。放射照度の閾値を件数の危険度に流用しない。イベント定義・欠測・保存値は未監査。"},"SW.37":{"org":"NOAA/NWS 宇宙天気予報センター","kind":"公式軟X線フレア分類","unit":"件","period":"X級X線フレア数","source":"https://www.spaceweather.gov/phenomena/solar-flares-radio-blackouts","reference":"X級は軟X線ピーク10⁻⁴ W/m²以上。","note":"GOESの0.1–0.8 nm帯のピーク放射照度による分類。件数はNEXUSの対象期間・事象単位の集計。放射照度の閾値を件数の危険度に流用しない。イベント定義・欠測・保存値は未監査。"},"CLM.02":{"org":"NOAA/NWS 気候予測センター","kind":"公式日別気候指数","unit":"指数","period":"南極振動 AAO 日指数","source":"https://www.cpc.ncep.noaa.gov/products/precip/CWlink/daily_ao_index/aao_index.html","reference":"AAOの日指数は1979～2000年を基準として標準化される。","note":"指数の正負は循環パターンの位相であり、単純な安全・危険の分類ではない。基準期間・観測解析と予報の区別・保存値の一致は未監査。"},"CLM.03":{"org":"NOAA/NWS 気候予測センター","kind":"公式日別気候指数","unit":"指数","period":"北大西洋振動 NAO 日指数","source":"https://www.cpc.ncep.noaa.gov/products/precip/CWlink/pna/nao_index.html","reference":"NAOの日指数は1950～2000年を基準として標準化される。","note":"指数の正負は循環パターンの位相であり、単純な安全・危険の分類ではない。基準期間・観測解析と予報の区別・保存値の一致は未監査。"},"CLM.04":{"org":"NOAA/NWS 気候予測センター","kind":"公式日別気候指数","unit":"指数","period":"太平洋・北米パターン PNA 日指数","source":"https://www.cpc.ncep.noaa.gov/products/precip/CWlink/pna/new.pna_body.html","reference":"PNAの日指数は1950～2000年を基準として標準化される。","note":"指数の正負は循環パターンの位相であり、単純な安全・危険の分類ではない。基準期間・観測解析と予報の区別・保存値の一致は未監査。"},"PWR.01":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"関西電力需要","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"関西エリア需要の公表値。30分値はkWの30分平均を基にする。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.02":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"関西最大需要","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"同一日・同一系列の需要の最大値として参照する。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.03":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MWh","period":"関西日電力量","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"需要電力の時間積分。30分平均MW値の場合は各値に0.5hを掛けて合計する。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.04":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"需要予測","source":"https://www.kansai-td.co.jp/denkiyoho/explanation/notice.html","reference":"でんき予報で公表する使用電力の見通し。実績値ではない。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.05":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"供給力","source":"https://www.kansai-td.co.jp/denkiyoho/explanation/notice.html","reference":"需要予測に対応する時間帯の供給力。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.08":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"太陽光発電出力","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"太陽光発電実績。推計を含み自家消費分を含まない。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.09":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"風力発電出力","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"風力発電実績。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.10":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"水力発電出力","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"水力発電実績。揚水発電は含まない。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.11":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"火力発電出力","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"LNG・石炭・石油・その他の火力発電区分。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.12":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"原子力発電出力","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"原子力発電実績。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.13":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"バイオマス発電出力","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"バイオマス発電実績。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.14":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"揚水発電出力","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"揚水発電の発電側の値。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.15":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"揚水動力","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"揚水に用いる動力。発電と区別する。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.16":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"蓄電池充放電","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"蓄電池の放電を正、充電を負として合算する。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.17":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"MW","period":"連系線潮流","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"連系線は受電を正とする公表区分。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.18":{"org":"関西電力送配電（公式公表資料）","kind":"公表値・集計定義の参照","unit":"%","period":"再エネ比率","source":"https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html","reference":"公表される電源別発電実績を利用する派生比率。分母・再エネの範囲はNEXUS側の集計規約を確認する。","note":"公表資料は速報・推計を含む。対象エリア、時刻、kW/MW変換、日集計、符号、欠測処理、保存系列との一致は未監査。","extra":"https://www.kansai-td.co.jp/denkiyoho/area-performance/past.html"},"PWR.19":{"org":"日本卸電力取引所（JEPX）","kind":"公式スポット市場結果","unit":"未設定","period":"JEPX関西エリア価格","source":"https://www.jepx.jp/electricpower/market-data/spot/","reference":"関西エリアプライス。","note":"受渡日・時間帯・価格単位・日平均の計算方法・保存系列の一致は未監査。小売電気料金とは異なる。"},"PWR.20":{"org":"日本卸電力取引所（JEPX）","kind":"公式スポット市場結果","unit":"未設定","period":"JEPXシステム価格","source":"https://www.jepx.jp/electricpower/market-data/spot/","reference":"システムプライス。","note":"受渡日・時間帯・価格単位・日平均の計算方法・保存系列の一致は未監査。小売電気料金とは異なる。"},"UP.38":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"%","period":"925hPa相対湿度 日平均","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"925hPa相対湿度 日平均は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.39":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"%","period":"300hPa相対湿度 日平均","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"300hPa相対湿度 日平均は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.40":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m","period":"925hPaジオポテンシャル高度 日平均","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"925hPaジオポテンシャル高度 日平均は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=226496719"},"UP.41":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"°","period":"700hPa風向 円平均","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"700hPa風向 円平均は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.42":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"°","period":"500hPa風向 円平均","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"500hPa風向 円平均は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.46":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m/s","period":"925hPa風速 日最大","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"925hPa風速 日最大は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.47":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m/s","period":"850hPa風速 日最大","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"850hPa風速 日最大は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.48":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m/s","period":"700hPa風速 日最大","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"700hPa風速 日最大は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.49":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m/s","period":"500hPa風速 日最大","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"500hPa風速 日最大は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.50":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m/s","period":"300hPa風速 日最大","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"300hPa風速 日最大は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.51":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"℃","period":"925hPa気温 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"925hPa気温 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.52":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"℃","period":"850hPa気温 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"850hPa気温 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.53":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"℃","period":"700hPa気温 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"700hPa気温 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.54":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"℃","period":"500hPa気温 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"500hPa気温 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.55":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"℃","period":"300hPa気温 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"300hPa気温 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"UP.56":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m","period":"850hPaジオポテンシャル高度 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"850hPaジオポテンシャル高度 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=226496719"},"UP.57":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m","period":"700hPaジオポテンシャル高度 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"700hPaジオポテンシャル高度 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=226496719"},"UP.58":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m","period":"500hPaジオポテンシャル高度 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"500hPaジオポテンシャル高度 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=226496719"},"UP.59":{"org":"気象庁・ECMWF","kind":"公式観測項目・モデル変数の参照","unit":"m","period":"300hPaジオポテンシャル高度 日較差","source":"https://www.data.jma.go.jp/stats/data/mdrr/man/data_u.html","reference":"300hPaジオポテンシャル高度 日較差は指定気圧面の観測・モデル変数からの派生集計。気象庁資料は指定気圧面の高度・気温・湿度・風向・風速を掲載する。","note":"NEXUSの日平均・日最大・日較差・円平均は公式の定時観測統計と同一とは限らない。日界、標本数、気圧面、観測とモデルの区別、円平均の定義を照合する。保存系列は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=226496719"},"UP.23":{"org":"ECMWF","kind":"ジオポテンシャル高度の定義・派生量参照","unit":"m","period":"1000–500hPa層厚","source":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=226496719","reference":"1000–500hPaの層厚は500hPa面と1000hPa面のジオポテンシャル高度差。","note":"同一時刻・地点・モデルの高度差を用いる。地表下気圧面、欠測、単位換算、保存値は未監査。","extra":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=185081924"},"SEA.11":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"s","period":"平均波周期","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の周期は波の繰り返しに要する時間。平均周期とピーク周期は統計量が異なる。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.12":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"°","period":"波向","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の方向は角度で表される。円平均では角度の周期性を考慮する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.13":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m","period":"うねり波高","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"風浪は局地の風による波、うねりは遠方から伝わる波。波高の定義と統計量を区別する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.14":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"s","period":"うねり周期","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の周期は波の繰り返しに要する時間。平均周期とピーク周期は統計量が異なる。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.22":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m","period":"風浪波高 日平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"風浪は局地の風による波、うねりは遠方から伝わる波。波高の定義と統計量を区別する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.23":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m","period":"風浪波高 日最大","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"風浪は局地の風による波、うねりは遠方から伝わる波。波高の定義と統計量を区別する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.24":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"s","period":"風浪平均周期 日平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の周期は波の繰り返しに要する時間。平均周期とピーク周期は統計量が異なる。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.25":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"s","period":"全波平均周期 日最大","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の周期は波の繰り返しに要する時間。平均周期とピーク周期は統計量が異なる。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.26":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"s","period":"風浪ピーク周期 日平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の周期は波の繰り返しに要する時間。平均周期とピーク周期は統計量が異なる。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.27":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"s","period":"うねりピーク周期 日平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の周期は波の繰り返しに要する時間。平均周期とピーク周期は統計量が異なる。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.28":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m","period":"うねり波高 日最大","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"風浪は局地の風による波、うねりは遠方から伝わる波。波高の定義と統計量を区別する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.42":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"°","period":"大阪湾モデル 風浪波向 円平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の方向は角度で表される。円平均では角度の周期性を考慮する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.43":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"°","period":"大阪湾モデル うねり波向 円平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の方向は角度で表される。円平均では角度の周期性を考慮する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.50":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"s","period":"紀伊水道沖モデル 全波平均周期 日平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の周期は波の繰り返しに要する時間。平均周期とピーク周期は統計量が異なる。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.51":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"°","period":"紀伊水道沖モデル 波向 円平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の方向は角度で表される。円平均では角度の周期性を考慮する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.52":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m","period":"紀伊水道沖モデル うねり波高 日平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"風浪は局地の風による波、うねりは遠方から伝わる波。波高の定義と統計量を区別する。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.53":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"s","period":"紀伊水道沖モデル うねり周期 日平均","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/nami.html","reference":"波浪の周期は波の繰り返しに要する時間。平均周期とピーク周期は統計量が異なる。","note":"気象庁の用語定義と配信モデルの変数定義を参照。日平均・日最大はNEXUSの派生集計。平均とピーク周期、波向の方位規約、有義波高と個々の最大波高、地点・日界・欠測の区別を確認する。保存値との一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.15":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"℃","period":"海面水温","source":"https://www.data.jma.go.jp/kaiyou/data/db/climate/knowledge/glb/glb_sst.html","reference":"海面水温は海面付近の水の温度。気象庁の観測・解析資料を参照する。","note":"海面水温の深さ・空間格子・観測/解析/予報・日集計・平年値の定義は系列ごとに異なる。保存値の基準期間・地点・取得元は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.16":{"org":"気象庁（関連公式定義）","kind":"関連公式定義・集計条件参照","unit":"℃","period":"海水温平年差","source":"https://www.data.jma.go.jp/kaiyou/data/db/climate/knowledge/glb/glb_sst.html","reference":"気象庁の海面水温平年差は1991〜2020年の平均を基準とする資料がある。","note":"海面水温の深さ・空間格子・観測/解析/予報・日集計・平年値の定義は系列ごとに異なる。保存値の基準期間・地点・取得元は未監査。"},"SEA.37":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"℃","period":"大阪湾モデル 海面水温 日最低","source":"https://www.data.jma.go.jp/kaiyou/data/db/climate/knowledge/glb/glb_sst.html","reference":"海面水温は海面付近の水の温度。気象庁の観測・解析資料を参照する。","note":"海面水温の深さ・空間格子・観測/解析/予報・日集計・平年値の定義は系列ごとに異なる。保存値の基準期間・地点・取得元は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.38":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"℃","period":"大阪湾モデル 海面水温 日最高","source":"https://www.data.jma.go.jp/kaiyou/data/db/climate/knowledge/glb/glb_sst.html","reference":"海面水温は海面付近の水の温度。気象庁の観測・解析資料を参照する。","note":"海面水温の深さ・空間格子・観測/解析/予報・日集計・平年値の定義は系列ごとに異なる。保存値の基準期間・地点・取得元は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.54":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"℃","period":"紀伊水道沖モデル 海面水温 日平均","source":"https://www.data.jma.go.jp/kaiyou/data/db/climate/knowledge/glb/glb_sst.html","reference":"海面水温は海面付近の水の温度。気象庁の観測・解析資料を参照する。","note":"海面水温の深さ・空間格子・観測/解析/予報・日集計・平年値の定義は系列ごとに異なる。保存値の基準期間・地点・取得元は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.17":{"org":"気象庁（関連公式定義）","kind":"関連公式定義・集計条件参照","unit":"無次元","period":"塩分","source":"https://www.data.jma.go.jp/kaiyou/db/vessel_obs/description/obs_expr.html","reference":"海水の塩分は蒸発・降水・海水の移動等で変化する。","note":"実用塩分・絶対塩分の定義、観測深度、単位、保存系列の一致は未監査。"},"SEA.18":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m/s","period":"海流速度","source":"https://www.data.jma.go.jp/suishin/cgi-bin/catalogue/make_product_page.cgi?id=SuiKai","reference":"気象庁の海洋情報には水平流速・海流図等がある。配信モデルでは海流速度と流れの向きを区別する。","note":"速度、東西・南北成分、方向、速度加重円平均は異なる量。向きの規約・深さ・空間格子・時間集計・実測とモデルの区別・保存値の一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.19":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"°","period":"海流方向","source":"https://www.data.jma.go.jp/suishin/cgi-bin/catalogue/make_product_page.cgi?id=SuiKai","reference":"気象庁の海洋情報には水平流速・海流図等がある。配信モデルでは海流速度と流れの向きを区別する。","note":"速度、東西・南北成分、方向、速度加重円平均は異なる量。向きの規約・深さ・空間格子・時間集計・実測とモデルの区別・保存値の一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.39":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m/s","period":"大阪湾モデル 海流速度 日最大","source":"https://www.data.jma.go.jp/suishin/cgi-bin/catalogue/make_product_page.cgi?id=SuiKai","reference":"気象庁の海洋情報には水平流速・海流図等がある。配信モデルでは海流速度と流れの向きを区別する。","note":"速度、東西・南北成分、方向、速度加重円平均は異なる量。向きの規約・深さ・空間格子・時間集計・実測とモデルの区別・保存値の一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.40":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m/s","period":"大阪湾モデル 海流東向き成分 日平均","source":"https://www.data.jma.go.jp/suishin/cgi-bin/catalogue/make_product_page.cgi?id=SuiKai","reference":"気象庁の海洋情報には水平流速・海流図等がある。配信モデルでは海流速度と流れの向きを区別する。","note":"速度、東西・南北成分、方向、速度加重円平均は異なる量。向きの規約・深さ・空間格子・時間集計・実測とモデルの区別・保存値の一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.41":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m/s","period":"大阪湾モデル 海流北向き成分 日平均","source":"https://www.data.jma.go.jp/suishin/cgi-bin/catalogue/make_product_page.cgi?id=SuiKai","reference":"気象庁の海洋情報には水平流速・海流図等がある。配信モデルでは海流速度と流れの向きを区別する。","note":"速度、東西・南北成分、方向、速度加重円平均は異なる量。向きの規約・深さ・空間格子・時間集計・実測とモデルの区別・保存値の一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.55":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"m/s","period":"紀伊水道沖モデル 海流速度 日平均","source":"https://www.data.jma.go.jp/suishin/cgi-bin/catalogue/make_product_page.cgi?id=SuiKai","reference":"気象庁の海洋情報には水平流速・海流図等がある。配信モデルでは海流速度と流れの向きを区別する。","note":"速度、東西・南北成分、方向、速度加重円平均は異なる量。向きの規約・深さ・空間格子・時間集計・実測とモデルの区別・保存値の一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"SEA.56":{"org":"気象庁（関連公式定義）・Open-Meteo（モデル配信仕様）","kind":"関連公式定義・集計条件参照","unit":"°","period":"紀伊水道沖モデル 海流方向 速度加重円平均","source":"https://www.data.jma.go.jp/suishin/cgi-bin/catalogue/make_product_page.cgi?id=SuiKai","reference":"気象庁の海洋情報には水平流速・海流図等がある。配信モデルでは海流速度と流れの向きを区別する。","note":"速度、東西・南北成分、方向、速度加重円平均は異なる量。向きの規約・深さ・空間格子・時間集計・実測とモデルの区別・保存値の一致は未監査。","extra":"https://open-meteo.com/en/docs/marine-weather-api"},"WX.34":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"体感温度","source":"https://open-meteo.com/en/docs","reference":"体感温度は気温・風・湿度・日射の影響を含む推定量。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"WX.53":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"体感温度 日最低","source":"https://open-meteo.com/en/docs","reference":"体感温度は気温・風・湿度・日射の影響を含む推定量。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"WX.54":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"体感温度 日最高","source":"https://open-meteo.com/en/docs","reference":"体感温度は気温・風・湿度・日射の影響を含む推定量。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"WX.35":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"WMO","period":"天気コード","source":"https://open-meteo.com/en/docs","reference":"天気コードはWMOコードに基づくモデル由来の天気分類。","note":"観測された天気現象と同一とは限らない。 保存値との一致・適用条件は未監査。"},"WX.36":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"kPa","period":"水蒸気圧不足量 VPD 日平均","source":"https://open-meteo.com/en/docs","reference":"VPDは飽和水蒸気圧と実際の水蒸気圧の差。単位kPa。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"WX.37":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"kPa","period":"水蒸気圧不足量 VPD 日最大","source":"https://open-meteo.com/en/docs","reference":"VPDは飽和水蒸気圧と実際の水蒸気圧の差。単位kPa。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"WX.41":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"湿球温度 日平均","source":"https://open-meteo.com/en/docs","reference":"湿球温度は蒸発冷却を考慮した温度。WBGTとは異なる。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"WX.42":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"湿球温度 日最大","source":"https://open-meteo.com/en/docs","reference":"湿球温度は蒸発冷却を考慮した温度。WBGTとは異なる。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.01":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地温 0cm 日平均","source":"https://open-meteo.com/en/docs","reference":"深さ0 cmは陸面の表面温度を表すモデル変数。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.10":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地表面最低温度","source":"https://open-meteo.com/en/docs","reference":"深さ0 cmは陸面の表面温度を表すモデル変数。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.11":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地表面最高温度","source":"https://open-meteo.com/en/docs","reference":"深さ0 cmは陸面の表面温度を表すモデル変数。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.02":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地温 6cm 日平均","source":"https://open-meteo.com/en/docs","reference":"深さ6 cmの地温。日較差は同じ系列の最大と最小の差。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.15":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地温 6cm 日較差","source":"https://open-meteo.com/en/docs","reference":"深さ6 cmの地温。日較差は同じ系列の最大と最小の差。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.03":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地温 18cm 日平均","source":"https://open-meteo.com/en/docs","reference":"深さ18 cmの地温。日較差は同じ系列の最大と最小の差。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.16":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地温 18cm 日較差","source":"https://open-meteo.com/en/docs","reference":"深さ18 cmの地温。日較差は同じ系列の最大と最小の差。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.04":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地温 54cm 日平均","source":"https://open-meteo.com/en/docs","reference":"深さ54 cmの地温。日較差は同じ系列の最大と最小の差。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"SOIL.17":{"org":"Open-Meteo（配信仕様）","kind":"公式・配信元定義の参考","unit":"℃","period":"地温54cm 日較差","source":"https://open-meteo.com/en/docs","reference":"深さ54 cmの地温。日較差は同じ系列の最大と最小の差。","note":"実測値とモデル値の区別、日界・欠測・時間集計を確認する。 保存値との一致・適用条件は未監査。"},"FIN.01":{"org":"日本経済新聞社","kind":"公式・配信元定義の参考","unit":"未設定","period":"日経平均","source":"https://indexes.nikkei.co.jp/nkave/index/profile","reference":"日経平均は選定225銘柄の株価平均型指数。前営業日比はNEXUSの派生量。","note":"指数値と円建て株価を区別し、配信時刻・差分の単位・利用条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.22":{"org":"日本経済新聞社","kind":"公式・配信元定義の参考","unit":"未設定","period":"日経平均前営業日比","source":"https://indexes.nikkei.co.jp/nkave/index/profile","reference":"日経平均は選定225銘柄の株価平均型指数。前営業日比はNEXUSの派生量。","note":"指数値と円建て株価を区別し、配信時刻・差分の単位・利用条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.02":{"org":"JPX","kind":"公式・配信元定義の参考","unit":"未設定","period":"TOPIX","source":"https://www.jpx.co.jp/markets/indices/topix/index.html","reference":"TOPIXは日本株式市場を広く対象とする市場ベンチマーク。","note":"配信時刻・指数系列・利用条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.03":{"org":"JPX","kind":"公式・配信元定義の参考","unit":"未設定","period":"東証グロース250指数","source":"https://www.jpx.co.jp/markets/indices/realvalues/index.html","reference":"東証グロース市場250指数の公式公表系列。","note":"指数の採用銘柄・配信時刻・利用条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.08":{"org":"ECB","kind":"公式・配信元定義の参考","unit":"円/EUR","period":"ユーロ円","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"ユーロを基準通貨とする公式参考為替レート。","note":"取引レートではない。時刻・通貨の向き・系列を確認する。 保存値との一致・適用条件は未監査。"},"FIN.09":{"org":"ECB","kind":"公式・配信元定義の参考","unit":"USD/EUR","period":"ユーロドル","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"ユーロを基準通貨とする公式参考為替レート。","note":"取引レートではない。時刻・通貨の向き・系列を確認する。 保存値との一致・適用条件は未監査。"},"FIN.12":{"org":"米国財務省","kind":"公式・配信元定義の参考","unit":"%","period":"米国10年国債利回り","source":"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve","reference":"米国債10年のパーイールド曲線に基づく参考利回り。","note":"特定債券の取引利回りと区別する。 保存値との一致・適用条件は未監査。"},"FIN.13":{"org":"Cboe","kind":"公式・配信元定義の参考","unit":"未設定","period":"VIX","source":"https://www.cboe.com/tradable-products/vix","reference":"VIXは株式市場の予想変動性を示す指数。","note":"指数本体と先物・取引商品を区別する。 保存値との一致・適用条件は未監査。"},"FIN.14":{"org":"EIA","kind":"公式・配信元定義の参考","unit":"USD/bbl","period":"WTI原油","source":"https://www.eia.gov/dnav/pet/tbldefs/pet_pri_spt_tbldef2.asp","reference":"WTIは米国クッシングの原油価格指標。","note":"現物価格と先物限月・終値を区別する。 保存値との一致・適用条件は未監査。"},"FIN.15":{"org":"EIA","kind":"公式・配信元定義の参考","unit":"USD/bbl","period":"ブレント原油","source":"https://www.eia.gov/dnav/pet/tbldefs/pet_pri_spt_tbldef2.asp","reference":"ブレントは北海原油の価格指標。","note":"現物価格と先物限月・終値を区別する。 保存値との一致・適用条件は未監査。"},"FIN.16":{"org":"EIA","kind":"公式・配信元定義の参考","unit":"USD/MMBtu","period":"天然ガス","source":"https://www.eia.gov/dnav/ng/TblDefs/ng_pri_fut_tbldef2.asp","reference":"Henry Hubは米国ルイジアナの天然ガス受渡地点。","note":"現物・先物、受渡地点、USD/MMBtuを確認する。 保存値との一致・適用条件は未監査。"},"WND.01":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m/s","period":"地上80m風速 日平均","source":"https://open-meteo.com/en/docs","reference":"地上80mのモデル風速。","note":"地上高と標高を区別し、日最大は瞬間突風ではない。NEXUSの日集計。時刻・地点・欠測・モデルと観測の区別を確認する。 保存値との一致・適用条件は未監査。"},"WND.07":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m/s","period":"地上80m風速 日最大","source":"https://open-meteo.com/en/docs","reference":"地上80mのモデル風速。","note":"地上高と標高を区別し、日最大は瞬間突風ではない。NEXUSの日集計。時刻・地点・欠測・モデルと観測の区別を確認する。 保存値との一致・適用条件は未監査。"},"WND.02":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m/s","period":"地上120m風速 日平均","source":"https://open-meteo.com/en/docs","reference":"地上120mのモデル風速。","note":"地上高と標高を区別し、日最大は瞬間突風ではない。NEXUSの日集計。時刻・地点・欠測・モデルと観測の区別を確認する。 保存値との一致・適用条件は未監査。"},"WND.08":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m/s","period":"地上120m風速 日最大","source":"https://open-meteo.com/en/docs","reference":"地上120mのモデル風速。","note":"地上高と標高を区別し、日最大は瞬間突風ではない。NEXUSの日集計。時刻・地点・欠測・モデルと観測の区別を確認する。 保存値との一致・適用条件は未監査。"},"WND.03":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m/s","period":"地上180m風速 日平均","source":"https://open-meteo.com/en/docs","reference":"地上180mのモデル風速。","note":"地上高と標高を区別し、日最大は瞬間突風ではない。NEXUSの日集計。時刻・地点・欠測・モデルと観測の区別を確認する。 保存値との一致・適用条件は未監査。"},"WND.09":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m/s","period":"地上180m風速 日最大","source":"https://open-meteo.com/en/docs","reference":"地上180mのモデル風速。","note":"地上高と標高を区別し、日最大は瞬間突風ではない。NEXUSの日集計。時刻・地点・欠測・モデルと観測の区別を確認する。 保存値との一致・適用条件は未監査。"},"WND.04":{"org":"米国エネルギー省（関連物理式）","kind":"公式・配信元定義の参考","unit":"W/m²","period":"地上80m 理論風力密度（標準密度）","source":"https://www.energy.gov/cmei/systems/windexchange/small-wind-guidebook","reference":"理論風力密度は0.5ρv³（W/m²）。","note":"固定空気密度の仮定を確認。実発電量とは異なり、平均風速の3乗と風速3乗の平均も異なる。 保存値との一致・適用条件は未監査。"},"WND.05":{"org":"米国エネルギー省（関連物理式）","kind":"公式・配信元定義の参考","unit":"W/m²","period":"地上120m 理論風力密度（標準密度）","source":"https://www.energy.gov/cmei/systems/windexchange/small-wind-guidebook","reference":"理論風力密度は0.5ρv³（W/m²）。","note":"固定空気密度の仮定を確認。実発電量とは異なり、平均風速の3乗と風速3乗の平均も異なる。 保存値との一致・適用条件は未監査。"},"WND.06":{"org":"米国エネルギー省（関連物理式）","kind":"公式・配信元定義の参考","unit":"W/m²","period":"地上180m 理論風力密度（標準密度）","source":"https://www.energy.gov/cmei/systems/windexchange/small-wind-guidebook","reference":"理論風力密度は0.5ρv³（W/m²）。","note":"固定空気密度の仮定を確認。実発電量とは異なり、平均風速の3乗と風速3乗の平均も異なる。 保存値との一致・適用条件は未監査。"},"SOL.01":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"kWh/m²","period":"直達法線日射 日積算","source":"https://open-meteo.com/en/docs","reference":"直達法線日射は太陽光線に垂直な面の直達放射。","note":"時間平均W/m²から積算kWh/m²への換算を確認する。 保存値との一致・適用条件は未監査。"},"SOL.02":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"kWh/m²","period":"南向き30°傾斜面日射 日積算","source":"https://open-meteo.com/en/docs","reference":"傾斜面全天日射は指定傾斜角・方位の面に入射する総放射。","note":"南向き30度設定を確認。時間平均最大W/m²と積算kWh/m²を区別する。 保存値との一致・適用条件は未監査。"},"SOL.06":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"W/m²","period":"南向き30°傾斜面日射 1時間平均最大","source":"https://open-meteo.com/en/docs","reference":"傾斜面全天日射は指定傾斜角・方位の面に入射する総放射。","note":"南向き30度設定を確認。時間平均最大W/m²と積算kWh/m²を区別する。 保存値との一致・適用条件は未監査。"},"SOL.03":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"kWh/m²","period":"大気上端水平面日射 日積算","source":"https://open-meteo.com/en/docs","reference":"大気上端の日射は太陽位置から計算される放射で、雲やエアロゾルの影響を含まない。","note":"水平面の日積算の換算を確認する。 保存値との一致・適用条件は未監査。"},"SOL.04":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"%","period":"散乱日射割合","source":"https://open-meteo.com/en/docs","reference":"散乱日射と全天日射は別の放射成分。散乱割合は両者の比に基づく派生指標。","note":"日積算比と時別比平均を区別し、分母ゼロを欠測扱いとする。 保存値との一致・適用条件は未監査。"},"SOL.05":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"W/m²","period":"全天日射 1時間平均最大","source":"https://open-meteo.com/en/docs","reference":"水平面全天日射の直前1時間平均値。","note":"時間平均最大であり瞬時最大ではない。NEXUSの日集計。時刻・地点・欠測・モデルと観測の区別を確認する。 保存値との一致・適用条件は未監査。"},"RIV.17":{"org":"Copernicus GloFAS／Open-Meteo","kind":"公式・配信元定義の参考","unit":"m³/s","period":"淀川下流流量予報（中央値）","source":"https://open-meteo.com/en/docs/flood-api","reference":"流量予報のアンサンブル中央値（m³/s）。","note":"対象河川の格子対応を検証する。実測流量や確定値ではない。 保存値との一致・適用条件は未監査。"},"RIV.19":{"org":"Copernicus GloFAS／Open-Meteo","kind":"公式・配信元定義の参考","unit":"m³/s","period":"木津川流量予報（中央値）","source":"https://open-meteo.com/en/docs/flood-api","reference":"流量予報のアンサンブル中央値（m³/s）。","note":"対象河川の格子対応を検証する。実測流量や確定値ではない。 保存値との一致・適用条件は未監査。"},"RIV.21":{"org":"Copernicus GloFAS／Open-Meteo","kind":"公式・配信元定義の参考","unit":"m³/s","period":"桂川流量予報（中央値）","source":"https://open-meteo.com/en/docs/flood-api","reference":"流量予報のアンサンブル中央値（m³/s）。","note":"対象河川の格子対応を検証する。実測流量や確定値ではない。 保存値との一致・適用条件は未監査。"},"RIV.23":{"org":"Copernicus GloFAS／Open-Meteo","kind":"公式・配信元定義の参考","unit":"m³/s","period":"宇治川流量予報（中央値）","source":"https://open-meteo.com/en/docs/flood-api","reference":"流量予報のアンサンブル中央値（m³/s）。","note":"対象河川の格子対応を検証する。実測流量や確定値ではない。 保存値との一致・適用条件は未監査。"},"RIV.18":{"org":"Copernicus GloFAS／Open-Meteo","kind":"公式・配信元定義の参考","unit":"m³/s","period":"淀川下流流量予報（四分位範囲）","source":"https://open-meteo.com/en/docs/flood-api","reference":"四分位範囲はアンサンブル75パーセンタイルと25パーセンタイルの差。","note":"予報のばらつきの指標。対象河川の格子対応・計算式を確認する。 保存値との一致・適用条件は未監査。"},"RIV.20":{"org":"Copernicus GloFAS／Open-Meteo","kind":"公式・配信元定義の参考","unit":"m³/s","period":"木津川流量予報（四分位範囲）","source":"https://open-meteo.com/en/docs/flood-api","reference":"四分位範囲はアンサンブル75パーセンタイルと25パーセンタイルの差。","note":"予報のばらつきの指標。対象河川の格子対応・計算式を確認する。 保存値との一致・適用条件は未監査。"},"RIV.22":{"org":"Copernicus GloFAS／Open-Meteo","kind":"公式・配信元定義の参考","unit":"m³/s","period":"桂川流量予報（四分位範囲）","source":"https://open-meteo.com/en/docs/flood-api","reference":"四分位範囲はアンサンブル75パーセンタイルと25パーセンタイルの差。","note":"予報のばらつきの指標。対象河川の格子対応・計算式を確認する。 保存値との一致・適用条件は未監査。"},"RIV.24":{"org":"Copernicus GloFAS／Open-Meteo","kind":"公式・配信元定義の参考","unit":"m³/s","period":"宇治川流量予報（四分位範囲）","source":"https://open-meteo.com/en/docs/flood-api","reference":"四分位範囲はアンサンブル75パーセンタイルと25パーセンタイルの差。","note":"予報のばらつきの指標。対象河川の格子対応・計算式を確認する。 保存値との一致・適用条件は未監査。"},"AIR.05":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"未設定","period":"NO","source":"https://open-meteo.com/en/docs/air-quality-api","reference":"一酸化窒素NOの濃度は二酸化窒素NO₂と区別される。","note":"モデル濃度と測定局実測、単位を確認する。 保存値との一致・適用条件は未監査。"},"AIR.13":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"1","period":"エアロゾル光学的厚さ","source":"https://open-meteo.com/en/docs/air-quality-api","reference":"エアロゾル光学的厚さは550nmの大気全層に対する無次元量。","note":"地表質量濃度や視程とは異なる。日最大の集計を確認する。 保存値との一致・適用条件は未監査。"},"AIR.22":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"1","period":"エアロゾル光学的厚さ 日最大","source":"https://open-meteo.com/en/docs/air-quality-api","reference":"エアロゾル光学的厚さは550nmの大気全層に対する無次元量。","note":"地表質量濃度や視程とは異なる。日最大の集計を確認する。 保存値との一致・適用条件は未監査。"},"AIR.27":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"μg/m³","period":"ダストモデル濃度 日最大","source":"https://open-meteo.com/en/docs/air-quality-api","reference":"ダストのモデル質量濃度。","note":"黄砂の観測濃度と同一とは限らない。 保存値との一致・適用条件は未監査。"},"AIR.23":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"%","period":"PM2.5／PM10 日平均濃度比","source":"https://open-meteo.com/en/docs/air-quality-api","reference":"PM2.5とPM10の質量濃度から計算する粒径別濃度比。","note":"同一時間・場所・単位の系列を使用し、分母ゼロを除く。日平均の比と比の平均を区別する。 保存値との一致・適用条件は未監査。"},"AIR.28":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"h","period":"UV指数6以上の時刻数","source":"https://open-meteo.com/en/docs/air-quality-api","reference":"UV指数は紫外線の強度を表す指標。6以上の時刻数はNEXUS独自集計。","note":"時刻数を連続曝露時間と断定しない。晴天仮定と全天を区別する。 保存値との一致・適用条件は未監査。"},"EQ.03":{"org":"気象庁","kind":"公式・配信元定義の参考","unit":"件","period":"国内有感地震数","source":"https://www.data.jma.go.jp/eqev/data/","reference":"震度1以上を観測した地震の公表情報。","note":"近畿の対象地域・震源域と観測地点の区別、イベント重複排除、日界を確認する。 保存値との一致・適用条件は未監査。"},"EQ.04":{"org":"気象庁","kind":"公式・配信元定義の参考","unit":"件","period":"近畿有感地震数","source":"https://www.data.jma.go.jp/eqev/data/","reference":"震度1以上を観測した地震の公表情報。","note":"近畿の対象地域・震源域と観測地点の区別、イベント重複排除、日界を確認する。 保存値との一致・適用条件は未監査。"},"EQ.06":{"org":"気象庁","kind":"公式・配信元定義の参考","unit":"M","period":"国内最大M","source":"https://www.jma.go.jp/jma/kishou/know/faq/faq27.html?vm=r","reference":"マグニチュードは地震規模の指標で、震度とは異なる。","note":"国内の地理範囲、対象カタログ、マグニチュード種別、最大値の集計を確認する。 保存値との一致・適用条件は未監査。"},"EQ.11":{"org":"気象庁","kind":"公式・配信元定義の参考","unit":"","period":"津波情報","source":"https://www.jma.go.jp/jma/menu/bunyaeq.html","reference":"津波警報・注意報・観測情報等の公式発表。","note":"発表種別・更新・解除を区別する。 保存値との一致・適用条件は未監査。"},"EQ.12":{"org":"気象庁","kind":"公式・配信元定義の参考","unit":"","period":"噴火情報","source":"https://www.jma.go.jp/jma/menu/report.html","reference":"噴火に関する火山観測報などの公式情報。","note":"発表と実際の噴火件数を混同しない。 保存値との一致・適用条件は未監査。"},"EQ.13":{"org":"気象庁","kind":"公式・配信元定義の参考","unit":"件","period":"代表火山火山性地震数","source":"https://www.jma.go.jp/jma/kishou/know/kazan/kazanyougo/shindou.html","reference":"火山活動に関係する地震の観測回数。","note":"火山・観測点・地震型・振幅・検出基準を確認する。回数のみで噴火警戒レベルを判定しない。 保存値との一致・適用条件は未監査。"},"EQ.15":{"org":"IERS","kind":"公式・配信元定義の参考","unit":"ms","period":"地球自転LOD","source":"https://www.iers.org/iers/en/service/glossary/functions/glossary/L","reference":"LODは地球の自転に関する一日の長さ。","note":"ミリ秒表示は86400秒からの偏差かどうかを確認する。 保存値との一致・適用条件は未監査。"},"WX.49":{"org":"ECMWF","kind":"公式・配信元定義の参考","unit":"mm","period":"非対流性雨量（モデル区分）","source":"https://codes.ecmwf.int/grib/param-db/142","reference":"大規模降水はモデルの雲過程による降水成分。","note":"モデル変数の降水相・積算期間を確認。観測から区分した値ではない。 保存値との一致・適用条件は未監査。"},"WX.50":{"org":"ECMWF","kind":"公式・配信元定義の参考","unit":"mm","period":"対流性雨量（モデル区分）","source":"https://codes.ecmwf.int/grib/param-db/143","reference":"対流性降水はモデルの対流過程で生成される降水成分。","note":"モデル変数の降水相・積算期間を確認する。 保存値との一致・適用条件は未監査。"},"WX.51":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"mm","period":"日内最大3時間降水量","source":"https://open-meteo.com/en/docs","reference":"時間別降水量から求める3時間または6時間の積算最大値。","note":"移動窓と固定時間帯、日界をまたぐ窓、欠測処理を区別する。 保存値との一致・適用条件は未監査。"},"WX.52":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"mm","period":"日内最大6時間降水量","source":"https://open-meteo.com/en/docs","reference":"時間別降水量から求める3時間または6時間の積算最大値。","note":"移動窓と固定時間帯、日界をまたぐ窓、欠測処理を区別する。 保存値との一致・適用条件は未監査。"},"WX.40":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"h","period":"降水時間数（0.1mm以上）","source":"https://open-meteo.com/en/docs","reference":"降水時間数は降水を伴う時間の数。","note":"0.1mm以上という閾値はNEXUSの集計条件として扱い、APIの標準定義と同一とは断定しない。 保存値との一致・適用条件は未監査。"},"WX.43":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"h","period":"氷点下気温 時間数","source":"https://open-meteo.com/en/docs","reference":"時別気温・相対湿度・風速から指定閾値を満たす時刻数を求める派生指標。","note":"閾値はNEXUS独自条件。時刻数と実際の継続時間を区別する。 保存値との一致・適用条件は未監査。"},"WX.47":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"h","period":"高湿度 時間数（90%以上）","source":"https://open-meteo.com/en/docs","reference":"時別気温・相対湿度・風速から指定閾値を満たす時刻数を求める派生指標。","note":"閾値はNEXUS独自条件。時刻数と実際の継続時間を区別する。 保存値との一致・適用条件は未監査。"},"WX.61":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"h","period":"弱風時刻数（0.5m/s未満）","source":"https://open-meteo.com/en/docs","reference":"時別気温・相対湿度・風速から指定閾値を満たす時刻数を求める派生指標。","note":"閾値はNEXUS独自条件。時刻数と実際の継続時間を区別する。 保存値との一致・適用条件は未監査。"},"WX.58":{"org":"気象庁（関連定義）","kind":"公式・配信元定義の参考","unit":"hPa","period":"海面更正気圧 日最低","source":"https://www.jma.go.jp/jma/kishou/know/faq/faq5.html","reference":"海面気圧は海面高度に換算した気圧。","note":"現地気圧とは異なる。日最低・最高は同一系列から計算する。 保存値との一致・適用条件は未監査。"},"WX.59":{"org":"気象庁（関連定義）","kind":"公式・配信元定義の参考","unit":"hPa","period":"海面更正気圧 日最高","source":"https://www.jma.go.jp/jma/kishou/know/faq/faq5.html","reference":"海面気圧は海面高度に換算した気圧。","note":"現地気圧とは異なる。日最低・最高は同一系列から計算する。 保存値との一致・適用条件は未監査。"},"AST.07":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"s","period":"可照時間","source":"https://open-meteo.com/en/docs","reference":"可照時間は昼間の長さを秒で表す。前日差は派生集計。","note":"日照時間（実際に日が照った時間）と区別する。 保存値との一致・適用条件は未監査。"},"AST.08":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"s","period":"可照時間前日差","source":"https://open-meteo.com/en/docs","reference":"可照時間は昼間の長さを秒で表す。前日差は派生集計。","note":"日照時間（実際に日が照った時間）と区別する。 保存値との一致・適用条件は未監査。"},"SW.01":{"org":"NOAA SWPC","kind":"公式・配信元定義の参考","unit":"個","period":"太陽黒点数","source":"https://prod-01-alb-www-swpc.woc.noaa.gov/products/solar-cycle-progression","reference":"太陽黒点数と10.7cm太陽電波フラックスは太陽活動の指標。","note":"日値、月平均、平滑値と予測を区別する。 保存値との一致・適用条件は未監査。"},"SW.02":{"org":"NOAA SWPC","kind":"公式・配信元定義の参考","unit":"sfu","period":"F10.7太陽電波フラックス","source":"https://prod-01-alb-www-swpc.woc.noaa.gov/products/solar-cycle-progression","reference":"太陽黒点数と10.7cm太陽電波フラックスは太陽活動の指標。","note":"日値、月平均、平滑値と予測を区別する。 保存値との一致・適用条件は未監査。"},"SW.14":{"org":"京都大学地磁気世界資料解析センター","kind":"公式・配信元定義の参考","unit":"nT","period":"Dst指数","source":"https://wdc.kugi.kyoto-u.ac.jp/dstdir/","reference":"Dst指数は赤道付近の地磁気擾乱を表す指数。","note":"速報・暫定・確定の系列を区別し、利用条件と引用要件を確認する。 保存値との一致・適用条件は未監査。"},"SW.19":{"org":"NOAA SWPC","kind":"公式・配信元定義の参考","unit":"particles/(cm² s sr)","period":"電子フラックス","source":"https://prod-01-alb-www-swpc.woc.noaa.gov/products/goes-electron-flux","reference":"GOES電子フラックスはエネルギーチャンネル別に提供される。","note":"積分と微分フラックス、エネルギー閾値、衛星、集計を確認する。 保存値との一致・適用条件は未監査。"},"SW.20":{"org":"NOAA NCEI","kind":"公式・配信元定義の参考","unit":"TECU","period":"電離圏TEC","source":"https://www.ncei.noaa.gov/products/space-weather/ionospheric-program/total-electron-content","reference":"TECは電波伝搬経路に沿った電子密度の積分量。","note":"鉛直TECと斜めTECを区別する。1 TECUは10^16電子/m²。 保存値との一致・適用条件は未監査。"},"SEA.44":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m","period":"大阪湾モデル 全球平均海面基準 海面高度 日最低","source":"https://open-meteo.com/en/docs/marine-weather-api","reference":"全球平均海面基準のモデル海面高度。","note":"潮位基準面・格子・日界を確認。日較差は同一系列の最大と最小の差で、実測潮位ではない。 保存値との一致・適用条件は未監査。"},"SEA.45":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m","period":"大阪湾モデル 全球平均海面基準 海面高度 日最高","source":"https://open-meteo.com/en/docs/marine-weather-api","reference":"全球平均海面基準のモデル海面高度。","note":"潮位基準面・格子・日界を確認。日較差は同一系列の最大と最小の差で、実測潮位ではない。 保存値との一致・適用条件は未監査。"},"SEA.46":{"org":"Open-Meteo（配信元仕様）","kind":"公式・配信元定義の参考","unit":"m","period":"大阪湾モデル 全球平均海面基準 海面高度 日較差","source":"https://open-meteo.com/en/docs/marine-weather-api","reference":"全球平均海面基準のモデル海面高度。","note":"潮位基準面・格子・日界を確認。日較差は同一系列の最大と最小の差で、実測潮位ではない。 保存値との一致・適用条件は未監査。"},"UP.21":{"org":"ECMWF","kind":"公式・関連定義の参考","unit":"m/s","period":"700hPa鉛直流","source":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=321005572","reference":"ERA5の気圧面鉛直速度はPa/sで提供される。","note":"NEXUSのm/sとは単位が異なる。密度・重力・符号を含む変換を確認する。 保存値との一致・適用条件は未監査。"},"UP.22":{"org":"ECMWF","kind":"公式・関連定義の参考","unit":"s⁻¹","period":"500hPa渦度","source":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=321005572","reference":"気圧面の相対渦度はs⁻¹で表現される。","note":"絶対渦度・ポテンシャル渦度と区別し、500hPa面を確認する。 保存値との一致・適用条件は未監査。"},"UP.36":{"org":"ECMWF（関連物理量）","kind":"公式・関連定義の参考","unit":"g/kg","period":"850hPa 水蒸気混合比（水面基準近似）","source":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=321005572","reference":"比湿qは湿潤空気質量に対する水蒸気質量の比。混合比r=q/(1−q)。","note":"水面飽和水蒸気圧から推定した混合比は別の計算経路。気圧面・温度・湿度・g/kg換算を確認する。 保存値との一致・適用条件は未監査。"},"UP.37":{"org":"ECMWF（関連物理量）","kind":"公式・関連定義の参考","unit":"g/kg","period":"700hPa 水蒸気混合比（水面基準近似）","source":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=321005572","reference":"比湿qは湿潤空気質量に対する水蒸気質量の比。混合比r=q/(1−q)。","note":"水面飽和水蒸気圧から推定した混合比は別の計算経路。気圧面・温度・湿度・g/kg換算を確認する。 保存値との一致・適用条件は未監査。"},"GLB.03":{"org":"ECMWF（関連モデル仕様）","kind":"公式・関連定義の参考","unit":"℃","period":"全球日最高気温（モデル/解析）","source":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=321005572","reference":"再解析は格子化された大気状態を提供する。全球の日極値・平均はそこから計算する派生統計。","note":"全球平均の面積加重、日界、格子解像度、対象気温の高さを確認する。観測網の極値とは別。 保存値との一致・適用条件は未監査。"},"GLB.04":{"org":"ECMWF（関連モデル仕様）","kind":"公式・関連定義の参考","unit":"℃","period":"全球日最低気温（モデル/解析）","source":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=321005572","reference":"再解析は格子化された大気状態を提供する。全球の日極値・平均はそこから計算する派生統計。","note":"全球平均の面積加重、日界、格子解像度、対象気温の高さを確認する。観測網の極値とは別。 保存値との一致・適用条件は未監査。"},"GLB.05":{"org":"ECMWF（関連モデル仕様）","kind":"公式・関連定義の参考","unit":"℃","period":"全球平均気温（モデル/解析）","source":"https://confluence.ecmwf.int/pages/viewpage.action?pageId=321005572","reference":"再解析は格子化された大気状態を提供する。全球の日極値・平均はそこから計算する派生統計。","note":"全球平均の面積加重、日界、格子解像度、対象気温の高さを確認する。観測網の極値とは別。 保存値との一致・適用条件は未監査。"},"GLB.01":{"org":"NOAA NCEI","kind":"公式・関連定義の参考","unit":"℃","period":"全球日最高気温（観測網）","source":"https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily","reference":"世界の地上観測所の日別気候資料を集約したデータベース。観測網の極値は利用可能な地点の最大・最小。","note":"地球全体の真の極値と断定しない。観測網の範囲、欠測、日界を確認する。 保存値との一致・適用条件は未監査。"},"GLB.02":{"org":"NOAA NCEI","kind":"公式・関連定義の参考","unit":"℃","period":"全球日最低気温（観測網）","source":"https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily","reference":"世界の地上観測所の日別気候資料を集約したデータベース。観測網の極値は利用可能な地点の最大・最小。","note":"地球全体の真の極値と断定しない。観測網の範囲、欠測、日界を確認する。 保存値との一致・適用条件は未監査。"},"GLB.06":{"org":"NOAA NCEI（関連観測定義）","kind":"公式・関連定義の参考","unit":"℃","period":"世界主要地点の日最高気温","source":"https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily","reference":"観測所の日最高・最低・平均気温は別の統計量。","note":"対象地点、観測所ID、平均値の算出法、日界を確認する。モデル値の場合は別系列として扱う。 保存値との一致・適用条件は未監査。"},"GLB.07":{"org":"NOAA NCEI（関連観測定義）","kind":"公式・関連定義の参考","unit":"℃","period":"世界主要地点の日最低気温","source":"https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily","reference":"観測所の日最高・最低・平均気温は別の統計量。","note":"対象地点、観測所ID、平均値の算出法、日界を確認する。モデル値の場合は別系列として扱う。 保存値との一致・適用条件は未監査。"},"GLB.08":{"org":"NOAA NCEI（関連観測定義）","kind":"公式・関連定義の参考","unit":"℃","period":"世界主要地点の日平均気温","source":"https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily","reference":"観測所の日最高・最低・平均気温は別の統計量。","note":"対象地点、観測所ID、平均値の算出法、日界を確認する。モデル値の場合は別系列として扱う。 保存値との一致・適用条件は未監査。"},"AST.16":{"org":"米国海軍天文台","kind":"公式・関連定義の参考","unit":"%","period":"月照明率","source":"https://aa.usno.navy.mil/data/MoonFraction","reference":"地球から見える月面のうち太陽光で照らされた割合。","note":"0〜1の比率と百分率を区別し、基準日時を確認する。 保存値との一致・適用条件は未監査。"},"AST.23":{"org":"NASA JPL","kind":"公式・関連定義の参考","unit":"km","period":"地球月距離","source":"https://ssd.jpl.nasa.gov/horizons/manual.html","reference":"天体暦から観測者と対象天体の距離を計算できる。","note":"地心・地表観測者、光行時間補正、kmとAUを区別する。 保存値との一致・適用条件は未監査。"},"AST.24":{"org":"NASA JPL","kind":"公式・関連定義の参考","unit":"AU","period":"地球太陽距離","source":"https://ssd.jpl.nasa.gov/horizons/manual.html","reference":"天体暦から観測者と対象天体の距離を計算できる。","note":"地心・地表観測者、光行時間補正、kmとAUを区別する。 保存値との一致・適用条件は未監査。"},"AST.29":{"org":"NASA JPL","kind":"公式・関連定義の参考","unit":"","period":"惑星可視情報","source":"https://ssd.jpl.nasa.gov/horizons/manual.html","reference":"観測者位置と時刻に応じた天体の位置・観測可能性に関する天体暦。","note":"高度・太陽離角などの条件と、天候や地平線の遮蔽を区別する。 保存値との一致・適用条件は未監査。"},"SW.11":{"org":"NOAA SWPC","kind":"公式・関連定義の参考","unit":"nPa","period":"太陽風動圧","source":"https://www.spaceweather.gov/products/solar-wind","reference":"太陽風の速度と粒子密度から動圧を求める関連観測系列。","note":"陽子のみか全質量密度かを区別し、早朝平均の時間帯・欠測を確認する。 保存値との一致・適用条件は未監査。"},"SW.26":{"org":"NOAA SWPC","kind":"公式・関連定義の参考","unit":"nPa","period":"太陽風陽子動圧 早朝平均","source":"https://www.spaceweather.gov/products/solar-wind","reference":"太陽風の速度と粒子密度から動圧を求める関連観測系列。","note":"陽子のみか全質量密度かを区別し、早朝平均の時間帯・欠測を確認する。 保存値との一致・適用条件は未監査。"},"SW.33":{"org":"NOAA SWPC","kind":"公式・関連定義の参考","unit":"百万分の太陽半球","period":"黒点総面積","source":"https://www.spaceweather.gov/products/solar-region-summary","reference":"太陽活動領域の毎日の観測報告。黒点面積と領域番号等を扱う。","note":"面積の補正、領域の重複、初出判定、UTC日界を確認する。 保存値との一致・適用条件は未監査。"},"SW.34":{"org":"NOAA SWPC","kind":"公式・関連定義の参考","unit":"件","period":"新活動領域数","source":"https://www.spaceweather.gov/products/solar-region-summary","reference":"太陽活動領域の毎日の観測報告。黒点面積と領域番号等を扱う。","note":"面積の補正、領域の重複、初出判定、UTC日界を確認する。 保存値との一致・適用条件は未監査。"},"SW.38":{"org":"NOAA SWPC","kind":"公式・関連定義の参考","unit":"件","period":"光学フレア S級件数","source":"https://www.spaceweather.gov/products/solar-and-geophysical-event-reports","reference":"光学Hαフレアの重要度分類に基づくイベント報告。","note":"S（subflare）、1、2、3は光学分類でX線のC/M/X分類とは異なる。重複報告を除き、光学観測の欠測を区別する。 保存値との一致・適用条件は未監査。"},"SW.39":{"org":"NOAA SWPC","kind":"公式・関連定義の参考","unit":"件","period":"光学フレア 1級件数","source":"https://www.spaceweather.gov/products/solar-and-geophysical-event-reports","reference":"光学Hαフレアの重要度分類に基づくイベント報告。","note":"S（subflare）、1、2、3は光学分類でX線のC/M/X分類とは異なる。重複報告を除き、光学観測の欠測を区別する。 保存値との一致・適用条件は未監査。"},"SW.40":{"org":"NOAA SWPC","kind":"公式・関連定義の参考","unit":"件","period":"光学フレア 2級件数","source":"https://www.spaceweather.gov/products/solar-and-geophysical-event-reports","reference":"光学Hαフレアの重要度分類に基づくイベント報告。","note":"S（subflare）、1、2、3は光学分類でX線のC/M/X分類とは異なる。重複報告を除き、光学観測の欠測を区別する。 保存値との一致・適用条件は未監査。"},"SW.41":{"org":"NOAA SWPC","kind":"公式・関連定義の参考","unit":"件","period":"光学フレア 3級件数","source":"https://www.spaceweather.gov/products/solar-and-geophysical-event-reports","reference":"光学Hαフレアの重要度分類に基づくイベント報告。","note":"S（subflare）、1、2、3は光学分類でX線のC/M/X分類とは異なる。重複報告を除き、光学観測の欠測を区別する。 保存値との一致・適用条件は未監査。"},"SOC.01":{"org":"国立健康危機管理研究機構","kind":"公式・関連定義の参考","unit":"未設定","period":"インフルエンザ定点報告","source":"https://id-info.jihs.go.jp/surveillance/idwr/","reference":"感染症発生動向調査の週単位の定点報告。","note":"定点あたり報告数と報告総数を区別し、全患者数・日別発生数に読み替えない。定点変更と速報訂正を確認する。 保存値との一致・適用条件は未監査。"},"SOC.02":{"org":"国立健康危機管理研究機構","kind":"公式・関連定義の参考","unit":"未設定","period":"新型コロナ定点報告","source":"https://id-info.jihs.go.jp/surveillance/idwr/","reference":"感染症発生動向調査の週単位の定点報告。","note":"定点あたり報告数と報告総数を区別し、全患者数・日別発生数に読み替えない。定点変更と速報訂正を確認する。 保存値との一致・適用条件は未監査。"},"SOC.03":{"org":"国立健康危機管理研究機構","kind":"公式・関連定義の参考","unit":"未設定","period":"感染性胃腸炎定点報告","source":"https://id-info.jihs.go.jp/surveillance/idwr/","reference":"感染症発生動向調査の週単位の定点報告。","note":"定点あたり報告数と報告総数を区別し、全患者数・日別発生数に読み替えない。定点変更と速報訂正を確認する。 保存値との一致・適用条件は未監査。"},"SOC.04":{"org":"消防庁","kind":"公式・関連定義の参考","unit":"未設定","period":"熱中症搬送数","source":"https://www.fdma.go.jp/disaster/heatstroke/post3.html","reference":"熱中症による救急搬送人員の調査。","note":"搬送人員と発症者全数を区別する。集計対象期間・地域・速報訂正を確認する。 保存値との一致・適用条件は未監査。"},"SOC.05":{"org":"厚生労働省","kind":"公式・関連定義の参考","unit":"未設定","period":"食中毒発表","source":"https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/shokuhin/syokuchu/04.html","reference":"食中毒事件・患者等の統計。","note":"発表件数、事件数、患者数は別。発生日・公表日・訂正を区別する。 保存値との一致・適用条件は未監査。"},"SOC.06":{"org":"警察庁","kind":"公式・関連定義の参考","unit":"未設定","period":"交通事故公表件数","source":"https://www.npa.go.jp/publications/statistics/koutsuu/index_jiko.html","reference":"死傷者を伴う道路交通事故に関する公的統計。","note":"発生件数と公表件数を区別し、地域・期間・物損事故の扱いを確認する。 保存値との一致・適用条件は未監査。"},"SOC.07":{"org":"消防庁","kind":"公式・関連定義の参考","unit":"未設定","period":"火災公表件数","source":"https://www.fdma.go.jp/pressrelease/statistics/","reference":"火災に関する公的統計。","note":"公表件数と実際の出火件数、速報と確定値を区別する。 保存値との一致・適用条件は未監査。"},"FIN.04":{"org":"S&P Dow Jones Indices","kind":"公式・関連定義の参考","unit":"未設定","period":"NYダウ","source":"https://www.spglobal.com/spdji/en/indices/equity/dow-jones-industrial-average/","reference":"米国の代表的30銘柄による株価加重型指数。","note":"指数値の単位・価格系列・配信条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.05":{"org":"Nasdaq","kind":"公式・関連定義の参考","unit":"未設定","period":"NASDAQ総合","source":"https://indexes.nasdaqomx.com/Index/Overview/COMP","reference":"NASDAQ CompositeはNASDAQ上場株式を対象とする総合指数。","note":"NASDAQ100や配当込み指数と区別する。 保存値との一致・適用条件は未監査。"},"FIN.06":{"org":"S&P Dow Jones Indices","kind":"公式・関連定義の参考","unit":"未設定","period":"S&P500","source":"https://www.spglobal.com/spdji/jp/indices/equity/sp-500/","reference":"米国大型株を代表するS&P 500指数。","note":"価格指数と配当込み指数・通貨を区別する。 保存値との一致・適用条件は未監査。"},"FIN.07":{"org":"日本銀行","kind":"公式・関連定義の参考","unit":"円/USD","period":"ドル円","source":"https://www.boj.or.jp/statistics/market/forex/fxdaily/index.htm","reference":"日次外国為替市況のドル円レート。前日差はNEXUSの派生値。","note":"同じ時刻・同じ系列の前営業日差かを確認する。 保存値との一致・適用条件は未監査。"},"FIN.23":{"org":"日本銀行","kind":"公式・関連定義の参考","unit":"円","period":"ドル円前日比","source":"https://www.boj.or.jp/statistics/market/forex/fxdaily/index.htm","reference":"日次外国為替市況のドル円レート。前日差はNEXUSの派生値。","note":"同じ時刻・同じ系列の前営業日差かを確認する。 保存値との一致・適用条件は未監査。"},"FIN.11":{"org":"財務省","kind":"公式・関連定義の参考","unit":"%","period":"日本10年国債利回り","source":"https://www.mof.go.jp/jgbs/reference/interest_rate/index.htm","reference":"国債の残存期間別金利情報。","note":"10年参考金利と特定銘柄の取引利回り、入札利回りを区別する。 保存値との一致・適用条件は未監査。"},"RIV.06":{"org":"国土交通省 琵琶湖河川事務所","kind":"公式・関連定義の参考","unit":"m","period":"琵琶湖水位（6時）","source":"https://www.kkr.mlit.go.jp/biwako/","reference":"午前6時の琵琶湖水位。前日差は同じ基準・時刻の値の差。","note":"基準面、測定時刻、欠測を確認する。 保存値との一致・適用条件は未監査。"},"RIV.07":{"org":"国土交通省 琵琶湖河川事務所","kind":"公式・関連定義の参考","unit":"m","period":"琵琶湖水位前日差（6時）","source":"https://www.kkr.mlit.go.jp/biwako/","reference":"午前6時の琵琶湖水位。前日差は同じ基準・時刻の値の差。","note":"基準面、測定時刻、欠測を確認する。 保存値との一致・適用条件は未監査。"},"SEA.47":{"org":"Open-Meteo（配信元仕様）","kind":"公式・関連定義の参考","unit":"m","period":"大阪湾モデル 気圧による海面高度変化 日平均","source":"https://open-meteo.com/en/docs/marine-weather-api","reference":"海面高度の成分には気圧に対する逆気圧効果が含まれる。","note":"全海面高度と逆気圧効果の成分を区別する。実測潮位への適用は未確認。 保存値との一致・適用条件は未監査。"},"WX.09":{"org":"NASA","kind":"公式・関連定義の参考","unit":"g/m³","period":"絶対湿度","source":"https://www.grc.nasa.gov/www/k-12/TRC/laefs/laefs_a.html","reference":"絶対湿度は単位体積の湿潤空気に含まれる水蒸気の質量（g/m³）。","note":"相対湿度、比湿と区別する。 保存値との一致・適用条件は未監査。"},"WX.44":{"org":"米国EIA（関連算式）","kind":"公式・関連定義の参考","unit":"℃・日","period":"暖房度日 基準18℃","source":"https://www.eia.gov/energyexplained/units-and-calculators/degree-days.php","reference":"暖房度日は日平均気温が基準温度を下回る差の正部分。NEXUS基準18℃。","note":"EIAの標準基準65°Fとは異なる。平均気温の算出法も確認する。 保存値との一致・適用条件は未監査。"},"WX.45":{"org":"米国EIA（関連算式）","kind":"公式・関連定義の参考","unit":"℃・日","period":"冷房度日 基準24℃","source":"https://www.eia.gov/energyexplained/units-and-calculators/degree-days.php","reference":"冷房度日は日平均気温が基準温度を上回る差の正部分。NEXUS基準24℃。","note":"EIAの標準基準65°Fとは異なる。平均気温の算出法も確認する。 保存値との一致・適用条件は未監査。"},"AST.30":{"org":"国立天文台","kind":"公式・関連定義の参考","unit":"","period":"流星群活動予定","source":"https://www.nao.ac.jp/astro/basic/major-meteor-shower.html","reference":"主な流星群の活動時期、極大時期および観察条件に関する解説。","note":"年別の極大予測、地域、時刻系、実際の観測件数を区別する。 保存値との一致・適用条件は未監査。"},"AIR.06":{"org":"環境省","kind":"公式・関連定義の参考","unit":"未設定","period":"NOx","source":"https://www.env.go.jp/hourei/04/000073.html","reference":"窒素酸化物等の大気汚染常時監視に関する処理基準。","note":"NOxをNO₂単独の環境基準と比較しない。NOとNO₂の合算方法、単位、測定法を確認する。 保存値との一致・適用条件は未監査。"},"AIR.12":{"org":"気象庁","kind":"公式・関連定義の参考","unit":"μg/m³","period":"黄砂濃度","source":"https://www.jma.go.jp/jma/kishou/know/env/kosahp/4-5kosa.html","reference":"地表付近の黄砂濃度の解析予測図。","note":"ライダーの消散係数は質量濃度そのものではない。観測・モデル・濃度単位を確認する。 保存値との一致・適用条件は未監査。"},"AIR.15":{"org":"原子力規制委員会","kind":"公式・関連定義の参考","unit":"未設定","period":"空間放射線量率","source":"https://radioactivity.nra.go.jp/ja","reference":"環境放射線モニタリングの空間線量率。","note":"測定局、高さ、時間平均、μSv/hと吸収線量率を区別する。 保存値との一致・適用条件は未監査。"},"RIV.04":{"org":"水資源機構","kind":"公式・関連定義の参考","unit":"mm","period":"日吉ダム流域平均日雨量","source":"https://www.water.go.jp/kansai/hiyoshi/html/damdata/damdata.html","reference":"日吉ダム諸量の流域平均雨量（mm）。","note":"流域平均と単一雨量局の値を区別し、日集計を確認する。 保存値との一致・適用条件は未監査。"},"RIV.08":{"org":"水資源機構","kind":"公式・関連定義の参考","unit":"m³","period":"日吉ダム貯水量","source":"https://www.water.go.jp/kansai/hiyoshi/html/damdata/damdata.html","reference":"日吉ダム諸量の貯水量。","note":"時刻と原表の体積単位を確認する。 保存値との一致・適用条件は未監査。"},"RIV.09":{"org":"水資源機構","kind":"公式・関連定義の参考","unit":"%","period":"日吉ダム貯水率","source":"https://www.water.go.jp/kansai/hiyoshi/html/damdata/damdata.html","reference":"日吉ダム諸量の貯水率。","note":"洪水期制限水位等で貯水率の基準が変わるため、季節別の分母を確認する。 保存値との一致・適用条件は未監査。"},"RIV.10":{"org":"水資源機構","kind":"公式・関連定義の参考","unit":"m³/s","period":"日吉ダム放流量","source":"https://www.water.go.jp/kansai/hiyoshi/html/damdata/damdata.html","reference":"日吉ダム諸量の平均放流量（m³/s）。","note":"瞬時放流量や流入量と区別する。 保存値との一致・適用条件は未監査。"},"RIV.12":{"org":"国土交通省","kind":"公式・関連定義の参考","unit":"度","period":"桂川濁度（渡月橋）","source":"https://www1.river.go.jp/cgi-bin/SiteInfoDetail.exe?ID=406041286606200","reference":"渡月橋の採水水質観測項目に濁度が含まれる。","note":"測定方式、採水時刻、単位、観測頻度を確認し、欠測をゼロにしない。 保存値との一致・適用条件は未監査。"},"RIV.14":{"org":"国土交通省","kind":"公式・関連定義の参考","unit":"mS/m","period":"桂川電気伝導率（渡月橋）","source":"https://www1.river.go.jp/cgi-bin/SiteInfoDetail.exe?ID=406041286606200","reference":"渡月橋の採水水質観測項目に導電率が含まれる。","note":"温度補償、単位換算、採水時刻と観測頻度を確認する。 保存値との一致・適用条件は未監査。"},"FIN.10":{"org":"ECB（関連為替系列）","kind":"公式・関連定義の参考","unit":"円/GBP","period":"ポンド円","source":"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html","reference":"ユーロ基準のJPYとGBPの参考レートから円/ポンドのクロスレートを算出可能。","note":"直接取引レートと区別。算出に用いた同一時刻・系列・通貨方向を確認する。 保存値との一致・適用条件は未監査。"},"FIN.17":{"org":"LBMA（関連ベンチマーク）","kind":"公式・関連定義の参考","unit":"未設定","period":"金","source":"https://www.lbma.org.uk/prices-and-data/lbma-precious-metal-prices","reference":"ロンドンの金・銀の国際的な価格ベンチマーク。","note":"通貨、トロイオンス、金の午前午後別値、先物と現物、利用条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.18":{"org":"LBMA（関連ベンチマーク）","kind":"公式・関連定義の参考","unit":"未設定","period":"銀","source":"https://www.lbma.org.uk/prices-and-data/lbma-precious-metal-prices","reference":"ロンドンの金・銀の国際的な価格ベンチマーク。","note":"通貨、トロイオンス、金の午前午後別値、先物と現物、利用条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.19":{"org":"LME（関連ベンチマーク）","kind":"公式・関連定義の参考","unit":"未設定","period":"銅","source":"https://www.lme.com/Market-data/Reports-and-data/LME-Official-Prices","reference":"LMEの現物受渡し等に関する公式金属価格。","note":"銅の現金価格と先物、通貨・重量単位・利用条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.24":{"org":"e-Stat（関連公表予定）","kind":"公式・関連定義の参考","unit":"未設定","period":"経済指標発表予定","source":"https://www.e-stat.go.jp/release-calendar","reference":"政府統計の公表予定一覧。","note":"経済指標全体や民間予測を網羅するものではない。公表予定変更と時刻を確認する。 保存値との一致・適用条件は未監査。"},"FIN.25":{"org":"日本銀行（関連統計）","kind":"公式・関連定義の参考","unit":"未設定","period":"経済指標発表値","source":"https://www.boj.or.jp/statistics/","reference":"金融経済に関する公表統計。","note":"対象指標ごとの原表・改定・季節調整・単位の確認が必要。 保存値との一致・適用条件は未監査。"},"BIO.06":{"org":"環境省","kind":"公式・関連定義の参考","unit":"未設定","period":"スギ花粉","source":"https://www.env.go.jp/chemi/anzen/kafun/","reference":"スギ・ヒノキの花粉飛散に関する調査・情報。","note":"合計と樹種別、観測方式、観測地点、個/cm²等の単位を区別する。 保存値との一致・適用条件は未監査。"},"BIO.07":{"org":"環境省","kind":"公式・関連定義の参考","unit":"未設定","period":"ヒノキ花粉","source":"https://www.env.go.jp/chemi/anzen/kafun/","reference":"スギ・ヒノキの花粉飛散に関する調査・情報。","note":"合計と樹種別、観測方式、観測地点、個/cm²等の単位を区別する。 保存値との一致・適用条件は未監査。"},"BIO.10":{"org":"気象庁","kind":"公式・関連定義の参考","unit":"未設定","period":"霜観測","source":"https://www.jma.go.jp/jma/kishou/know/yougo_hp/kori.html","reference":"霜に関する気象用語。","note":"霜の実観測と氷点下気温を区別し、観測の有無を確認する。 保存値との一致・適用条件は未監査。"},"BIO.11":{"org":"大阪管区気象台（関連・過去資料）","kind":"公式・関連定義の参考","unit":"未設定","period":"セミ初鳴","source":"https://www.data.jma.go.jp/osaka/kansoku/seibutsukisetsu.html","reference":"生物季節観測の目的と過去の観測結果。","note":"セミの初鳴は観測種・観測地点を指定する。現行の気象庁の継続観測を保証しない。 保存値との一致・適用条件は未監査。"},"BIO.12":{"org":"環境省（関連観測事業）","kind":"公式・関連定義の参考","unit":"未設定","period":"渡り鳥観察","source":"https://www.env.go.jp/press/files/jp/3382.html","reference":"モニタリングサイト1000の鳥類・昆虫等に関する長期定点観測の事業説明。","note":"観測努力量、調査範囲、対象種、季節、調査頻度を確認。NEXUSの日別観測データの提供を保証しない。 保存値との一致・適用条件は未監査。"},"BIO.13":{"org":"環境省（関連観測事業）","kind":"公式・関連定義の参考","unit":"未設定","period":"野鳥種数","source":"https://www.env.go.jp/press/files/jp/3382.html","reference":"モニタリングサイト1000の鳥類・昆虫等に関する長期定点観測の事業説明。","note":"観測努力量、調査範囲、対象種、季節、調査頻度を確認。NEXUSの日別観測データの提供を保証しない。 保存値との一致・適用条件は未監査。"},"BIO.14":{"org":"環境省（関連観測事業）","kind":"公式・関連定義の参考","unit":"未設定","period":"昆虫観察","source":"https://www.env.go.jp/press/files/jp/3382.html","reference":"モニタリングサイト1000の鳥類・昆虫等に関する長期定点観測の事業説明。","note":"観測努力量、調査範囲、対象種、季節、調査頻度を確認。NEXUSの日別観測データの提供を保証しない。 保存値との一致・適用条件は未監査。"},"SOC.08":{"org":"関西電力送配電","kind":"公式・関連定義の参考","unit":"未設定","period":"停電情報","source":"https://www.kansai-td.co.jp/teiden-info/index.php","reference":"関西電力送配電が把握する停電情報。","note":"全停電の件数や戸数の完全把握を保証しない。復旧・更新・対象範囲を確認する。 保存値との一致・適用条件は未監査。"},"SOC.09":{"org":"大阪市水道局","kind":"公式・関連定義の参考","unit":"未設定","period":"断水情報","source":"https://www.city.osaka.lg.jp/suido/page/0000548794.html","reference":"配水管布設等に伴う計画断水・にごり情報（掲載条件あり）。","note":"突発断水をすべて含むものではない。緊急発表との区別・対象地域・件数を確認する。 保存値との一致・適用条件は未監査。"},"SOC.10":{"org":"JR西日本（関連運行情報）","kind":"公式・関連定義の参考","unit":"未設定","period":"鉄道運行障害","source":"https://trafficinfo.westjr.co.jp/","reference":"JR西日本の列車運行情報。","note":"他社線・全遅延を含まない。発表条件、地域、更新重複を確認する。 保存値との一致・適用条件は未監査。"},"SOC.12":{"org":"大阪市","kind":"公式・関連定義の参考","unit":"件","period":"大阪市行政発表","source":"https://www.city.osaka.lg.jp/hodoshiryo/0-Curr.html","reference":"大阪市の報道発表資料一覧。","note":"同一資料の更新と新規発表を区別する。ページ切替・日付・対象部局を確認する。 保存値との一致・適用条件は未監査。"},"SOC.13":{"org":"吹田市","kind":"公式・関連定義の参考","unit":"件","period":"吹田市行政発表","source":"https://www.city.suita.osaka.jp/shisei/1018880/1018886/1043885/index.html","reference":"令和8年度の報道機関向け情報提供資料。","note":"年度別URLの切替、公表日とイベント日、更新重複を確認する。 保存値との一致・適用条件は未監査。"},"SOC.15":{"org":"官報","kind":"公式・関連定義の参考","unit":"未設定","period":"法令公布・施行情報","source":"https://www.kanpo.go.jp/index.html","reference":"法令等の公布を含む官報情報。","note":"公布日と施行日は異なる。施行日・経過措置は個別法令を確認する。 保存値との一致・適用条件は未監査。"},"AIR.24":{"org":"ECMWF（関連モデル）","kind":"公式・関連定義の参考","unit":"ppm","period":"地表付近CO₂モデル濃度 日平均","source":"https://www.ecmwf.int/en/forecasts/datasets/cams-global-greenhouse-gas-forecasts","reference":"CAMS全球温室効果ガス予報はCO₂とCH₄のモデル濃度を扱う。","note":"地表付近のモデル層、混合比・質量濃度の換算、気圧・温度・分子量、日平均を確認する。 保存値との一致・適用条件は未監査。"},"AIR.25":{"org":"ECMWF（関連モデル）","kind":"公式・関連定義の参考","unit":"μg/m³","period":"地表付近メタンモデル濃度 日平均","source":"https://www.ecmwf.int/en/forecasts/datasets/cams-global-greenhouse-gas-forecasts","reference":"CAMS全球温室効果ガス予報はCO₂とCH₄のモデル濃度を扱う。","note":"地表付近のモデル層、混合比・質量濃度の換算、気圧・温度・分子量、日平均を確認する。 保存値との一致・適用条件は未監査。"},"SEA.48":{"org":"NOAA NDBC（関連定義）","kind":"公式・関連定義の参考","unit":"無次元","period":"大阪湾モデル 深海波近似 波形勾配 日平均","source":"https://www.ndbc.noaa.gov/faq/wavecalc.shtml","reference":"波形勾配は波高と波長の比に関連する指標。","note":"深海近似L=gT²/(2π)の適用水深と代表周期、日平均の算出順序を確認する。公式の海況判定とは区別する。 保存値との一致・適用条件は未監査。"},"WX.14":{"org":"気象庁（基礎観測系列）","kind":"公式・関連定義の参考","unit":"hPa","period":"気圧前日差","source":"https://ds.data.jma.go.jp/risk/obsdl/","reference":"現地気圧・海面気圧の観測統計から求める前日差。","note":"同一地点、同じ種類・時間集計の気圧を比較する。日平均同士か同時刻差かを確認し、前日差はNEXUSの派生量として扱う。 保存値との一致・適用条件は未監査。"},"AST.28":{"org":"国立天文台暦計算室","kind":"公式・関連定義の参考","unit":"","period":"七十二候","source":"https://eco.mtk.nao.ac.jp/koyomi/wiki/B5A8C0E12FBCB7BDBDC6F3B8F5.html","reference":"七十二候は伝統暦における季節区分。","note":"歴史的な候名の違い、採用する暦の版、切替日を確認する。実際の生物季節観測とは別。 保存値との一致・適用条件は未監査。"},"RIV.03":{"org":"国土交通省淀川河川事務所","kind":"公式・関連定義の参考","unit":"m³/s","period":"淀川流量（高浜）","source":"https://www1.river.go.jp/cgi-bin/SiteInfoDetail.exe?ID=306041286606080","reference":"淀川の高浜水位流量観測所（記号306041286606080）。","note":"日平均と瞬時流量、水位からの換算、観測品質を確認する。 保存値との一致・適用条件は未監査。"},"RIV.05":{"org":"京都市（関連観測局）","kind":"公式・関連定義の参考","unit":"mm","period":"桂川上流日降水量（京北）","source":"https://www.bousai.city.kyoto.lg.jp/weather/rainfall/172","reference":"京都市管理の京北出張所雨量観測局。","note":"気象庁アメダス京北とは別の観測局。NEXUSが採用する観測局の同定が必要。累加雨量と暦日雨量は別。 保存値との一致・適用条件は未監査。"},"RIV.11":{"org":"国土交通省（関連観測所）","kind":"公式・関連定義の参考","unit":"℃","period":"淀川水温（枚方大橋）","source":"https://www1.river.go.jp/cgi-bin/SiteInfoDetail.exe?ID=406041286606070","reference":"枚方大橋中央の採水水質観測項目に水温を含む。","note":"右岸など別観測点との区別、採水時刻・頻度を確認する。日々の観測を保証しない。 保存値との一致・適用条件は未監査。"},"FIN.20":{"org":"bitFlyer（関連取引所仕様）","kind":"公式・関連定義の参考","unit":"円","period":"ビットコイン円","source":"https://api.bitflyer.com/docs/api","reference":"BTC_JPY・ETH_JPYの取引所ティッカー仕様。","note":"現物とCFDを区別する。取引所固有の最終約定値、時刻、日終値、利用条件を確認する。 保存値との一致・適用条件は未監査。"},"FIN.21":{"org":"bitFlyer（関連取引所仕様）","kind":"公式・関連定義の参考","unit":"円","period":"イーサリアム円","source":"https://api.bitflyer.com/docs/api","reference":"BTC_JPY・ETH_JPYの取引所ティッカー仕様。","note":"現物とCFDを区別する。取引所固有の最終約定値、時刻、日終値、利用条件を確認する。 保存値との一致・適用条件は未監査。"},"BIO.08":{"org":"気象庁（基礎気温系列）","kind":"公式・関連定義の参考","unit":"℃・日","period":"積算気温","source":"https://ds.data.jma.go.jp/risk/obsdl/","reference":"日平均気温を積算する派生指標。","note":"起算日・基準温度の有無・欠測・負温度の扱いをNEXUS仕様で確認する。気象庁の公表する積算値とは断定しない。 保存値との一致・適用条件は未監査。"},"BIO.09":{"org":"農研機構","kind":"公式・関連定義の参考","unit":"℃・日","period":"有効積算温度","source":"https://www.naro.go.jp/project/results/4th_laboratory/iam/2019/19_020.html","reference":"発育零点を差し引いた有効温度の積算を昆虫世代予測に利用する。","note":"対象種、発育段階、零点、上限、積算法、起算日を確認する。種に共通の閾値とはしない。 保存値との一致・適用条件は未監査。"},"SOC.11":{"org":"関西国際空港（関連運航情報）","kind":"公式・関連定義の参考","unit":"未設定","period":"航空運航障害","source":"https://www.kansai-airport.or.jp/faq/401","reference":"遅延・欠航・時刻変更等の運航情報の案内。","note":"航空会社の最新情報を優先し、空港・便・対象時刻・重複・掲載範囲を確認する。 保存値との一致・適用条件は未監査。"},"SOC.14":{"org":"科学技術振興機構","kind":"公式・関連定義の参考","unit":"未設定","period":"科学技術ニュース","source":"https://scienceportal.jst.go.jp/newsflash/","reference":"JSTの科学技術ニュース一覧。","note":"記事公表日と研究発表日を区別し、記事数を科学研究成果の総数とみなさない。 保存値との一致・適用条件は未監査。"}}',
  );
  function indicatorZoneData(rule) {
    if (rule.bands) {
      return rule.bands.map(([lo, hi, name]) => ({
        lo,
        hi,
        name,
        lowerClosed: true,
        upperClosed: Boolean(rule.maxInclusive && hi === 100),
      }));
    }
    if (rule.upperBands) {
      return rule.upperBands.map(([hi, name], i) => ({
        lo: i ? rule.upperBands[i - 1][0] : 0,
        hi,
        name,
        lowerClosed: i === 0,
        upperClosed: true,
      }));
    }
    return [];
  }
  function indicatorZoneIndex(zones, v) {
    if (!Number.isFinite(v)) return -1;
    return zones.findIndex(
      (z) =>
        (z.lo === null || (z.lowerClosed ? v >= z.lo : v > z.lo)) &&
        (z.hi === null || (z.upperClosed ? v <= z.hi : v < z.hi)),
    );
  }
  function indicatorRange(z, unit) {
    const lo = z.lo === null ? '' : z.lo + (z.lowerClosed ? '以上' : '超');
    const hi = z.hi === null ? '' : z.hi + (z.upperClosed ? '以下' : '未満');
    return lo + (lo && hi ? '～' : '') + hi + ' ' + unit;
  }
  function indicatorPeriodMatch(c) {
    const expected = c.m?.period_type;
    const extra = c.r?.payload?.extra;
    const actual = extra?.period_type;
    if (['year', 'month'].includes(expected) && actual !== expected) return false;
    if (!['year', 'month'].includes(actual)) return true;
    const label = extra?.period_label;
    return (
      typeof label === 'string' &&
      (actual === 'year' ? /^\d{4}$/.test(label) : /^\d{4}-(0[1-9]|1[0-2])$/.test(label))
    );
  }
  function indicatorRecord(c, rule) {
    const r = c.r;
    const p = r?.payload;
    const numeric =
      r &&
      p &&
      r.metric_id === c.id &&
      c.b.numeric(r) &&
      Number.isFinite(p.value_numeric) &&
      !/欠測|INVALID|MISSING|REJECTED/i.test(String(p.quality_flag || ''));
    const unitMatch = Boolean(numeric && rule && p.canonical_unit === rule.unit);
    const partial = Boolean(numeric && c.b.partial(r));
    const periodMatch = indicatorPeriodMatch(c);
    const requiresObservation = ['WX.01', 'WX.02', 'WX.20'].includes(c.id);
    const observationTypeMatch = !requiresObservation || r?.data_type === 'OBS';
    const isProvisionalMax = partial && requiresObservation && observationTypeMatch;
    return {
      numeric: Boolean(numeric),
      unitMatch,
      partial,
      observationTypeMatch,
      periodMatch,
      comparable:
        unitMatch && periodMatch && observationTypeMatch && (!partial || isProvisionalMax),
      value: numeric ? p.value_numeric : null,
    };
  }
  // Structured display values transcribed from the existing reference register.
  // These diagrams do not certify applicability of the selected observation.
  const indicatorComparisons = {
    'WX.15': {
      unit: 'm/s',
      rows: [
        ['やや強い風', 10],
        ['強い風', 15],
        ['非常に強い風', 20],
        ['猛烈な風', 30],
      ],
    },
    'WX.16': {
      unit: 'm/s',
      rows: [
        ['やや強い風', 10],
        ['強い風', 15],
        ['非常に強い風', 20],
        ['猛烈な風', 30],
      ],
    },
    'WX.33': {
      unit: 'm',
      rows: [
        ['陸上濃霧の目安', 100],
        ['海上濃霧の目安', 500],
        ['霧の視程境界（未満）', 1000],
      ],
    },
    'WX.57': {
      unit: 'm',
      rows: [
        ['陸上濃霧の目安', 100],
        ['海上濃霧の目安', 500],
        ['霧の視程境界（未満）', 1000],
      ],
    },
    'WX.28': {
      unit: 'UV指数',
      rows: [
        ['紫外線対策の目安', 3],
        ['強い対策の目安', 8],
      ],
    },
    'AIR.26': {
      unit: 'UV指数',
      rows: [
        ['紫外線対策の目安', 3],
        ['強い対策の目安', 8],
      ],
    },
    'AIR.14': {
      unit: 'AQI',
      rows: [
        ['良好・上限', 50],
        ['中程度・上限', 100],
        ['敏感群に不健康・上限', 150],
        ['不健康・上限', 200],
        ['非常に不健康・上限', 300],
      ],
    },
    'RIV.13': {
      unit: 'pH',
      rows: [
        ['農業用利水点・下限', 6],
        ['農業用利水点・上限', 7.5],
      ],
    },
    'RIV.15': {
      unit: 'm',
      rows: [
        ['氾濫注意水位', 4.5],
        ['避難判断水位', 5.4],
        ['氾濫危険水位', 5.5],
      ],
    },
    'WX.44': { unit: '℃', rows: [['NEXUS暖房度日・基準気温', 18]] },
    'WX.45': { unit: '℃', rows: [['NEXUS冷房度日・基準気温', 24]] },
    'AST.09': { unit: '°', rows: [['常用薄明・太陽伏角', 6]] },
    'AST.10': { unit: '°', rows: [['常用薄明・太陽伏角', 6]] },
    'AST.11': { unit: '°', rows: [['航海薄明・太陽伏角', 12]] },
    'AST.12': { unit: '°', rows: [['航海薄明・太陽伏角', 12]] },
    'AST.13': { unit: '°', rows: [['天文薄明・太陽伏角', 18]] },
    'AST.14': { unit: '°', rows: [['天文薄明・太陽伏角', 18]] },
    'AST.15': { unit: '日', rows: [['朔望月の平均（概数）', 29.5]] },
    'AIR.03': {
      unit: 'mg/m³',
      rows: [
        ['日平均・上限', 0.1],
        ['1時間値・上限', 0.2],
      ],
    },
    'AIR.04': {
      unit: 'ppm',
      rows: [
        ['日平均・ゾーン下端', 0.04],
        ['日平均・ゾーン上端', 0.06],
      ],
    },
    'AIR.18': {
      unit: 'ppm',
      rows: [
        ['日平均・ゾーン下端', 0.04],
        ['日平均・ゾーン上端', 0.06],
      ],
    },
    'AIR.07': {
      unit: 'ppm',
      rows: [
        ['日平均・上限', 0.04],
        ['1時間値・上限', 0.1],
      ],
    },
    'AIR.19': {
      unit: 'ppm',
      rows: [
        ['日平均・上限', 0.04],
        ['1時間値・上限', 0.1],
      ],
    },
    'AIR.08': {
      unit: 'ppm',
      rows: [
        ['日平均・上限', 10],
        ['8時間平均・上限', 20],
      ],
    },
    'AIR.20': {
      unit: 'ppm',
      rows: [
        ['日平均・上限', 10],
        ['8時間平均・上限', 20],
      ],
    },
    'SW.12': {
      unit: 'Kp',
      rows: [
        ['G1', 5],
        ['G2', 6],
        ['G3', 7],
        ['G4（9-を含む）', 8],
        ['G5', 9],
      ],
    },
    'SW.13': {
      unit: 'Kp',
      rows: [
        ['G1', 5],
        ['G2', 6],
        ['G3', 7],
        ['G4（9-を含む）', 8],
        ['G5', 9],
      ],
    },
    'SW.15': {
      unit: 'Kp',
      rows: [
        ['G1', 5],
        ['G2', 6],
        ['G3', 7],
        ['G4（9-を含む）', 8],
        ['G5', 9],
      ],
    },
    'SW.16': {
      unit: 'pfu',
      rows: [
        ['S1', 10],
        ['S2', 100],
        ['S3', 1000],
        ['S4', 10000],
        ['S5', 100000],
      ],
    },
    'SW.18': {
      unit: 'pfu',
      rows: [
        ['S1', 10],
        ['S2', 100],
        ['S3', 1000],
        ['S4', 10000],
        ['S5', 100000],
      ],
    },
    'SW.03': {
      unit: 'μW/m²',
      rows: [
        ['R1（M1）', 10],
        ['R2（M5）', 50],
        ['R3（X1）', 100],
        ['R4（X10）', 1000],
        ['R5（X20）', 2000],
      ],
    },
    'SW.04': {
      unit: 'μW/m²',
      rows: [
        ['R1（M1）', 10],
        ['R2（M5）', 50],
        ['R3（X1）', 100],
        ['R4（X10）', 1000],
        ['R5（X20）', 2000],
      ],
    },
    'SW.17': {
      unit: 'μW/m²',
      rows: [
        ['R1（M1）', 10],
        ['R2（M5）', 50],
        ['R3（X1）', 100],
        ['R4（X10）', 1000],
        ['R5（X20）', 2000],
      ],
    },
    'WX.29': {
      unit: '%',
      rows: [
        ['快晴・上限', 10],
        ['晴れ・下限', 20],
        ['晴れ・上限', 80],
        ['曇り・下限', 90],
      ],
    },
    'AIR.01': {
      unit: 'μg/m³',
      rows: [
        ['日本・日平均', 35],
        ['日本・年平均', 15],
        ['WHO・24時間平均', 15],
        ['WHO・年平均', 5],
      ],
    },
    'AIR.16': {
      unit: 'μg/m³',
      rows: [
        ['日本・日平均', 35],
        ['日本・年平均', 15],
        ['WHO・24時間平均', 15],
        ['WHO・年平均', 5],
      ],
    },
    'AIR.02': {
      unit: 'μg/m³',
      rows: [
        ['WHO・24時間平均', 45],
        ['WHO・年平均', 15],
      ],
    },
    'AIR.17': {
      unit: 'μg/m³',
      rows: [
        ['WHO・24時間平均', 45],
        ['WHO・年平均', 15],
      ],
    },
    'AIR.09': {
      unit: 'ppm',
      rows: [
        ['8時間値', 0.07],
        ['日最高8時間値の年平均', 0.04],
      ],
    },
    'AIR.10': {
      unit: 'ppm',
      rows: [
        ['8時間値', 0.07],
        ['日最高8時間値の年平均', 0.04],
      ],
    },
    'AIR.21': {
      unit: 'ppm',
      rows: [
        ['8時間値', 0.07],
        ['日最高8時間値の年平均', 0.04],
      ],
    },
    'AIR.29': {
      unit: 'ppm',
      rows: [
        ['8時間値', 0.07],
        ['日最高8時間値の年平均', 0.04],
      ],
    },
    'RIV.01': {
      unit: 'm',
      rows: [
        ['氾濫注意水位', 4.5],
        ['避難判断水位', 5.4],
        ['氾濫危険水位', 5.5],
      ],
    },
    'PWR.07': {
      unit: '%',
      rows: [
        ['広域予備率・警報の数値条件（未満）', 3],
        ['広域予備率・前日注意報の数値条件（未満）', 5],
      ],
    },
    'ENV.01': {
      unit: 'μg/m³',
      rows: [
        ['WHO・24時間平均', 15],
        ['WHO・年平均', 5],
      ],
    },
    'FIN.28': { unit: '%', rows: [['日銀・物価安定の目標', 2]], policy: true },
    'SOC.21': { unit: '件/出生千人', rows: [['2030年目標（以下）', 25]], policy: true },
    'SOC.34': { unit: '人/千出生', rows: [['2030年目標（以下）', 12]], policy: true },
  };
  const indicatorAnomalyIds = ['WX.05', 'WX.06', 'SEA.32'];
  const indicatorSignedIds = [
    'FIN.27',
    'FIN.29',
    'FIN.43',
    'SOC.27',
    'SOC.30',
    'URB.02',
    'CLM.01',
    'CLM.02',
    'CLM.03',
    'CLM.04',
    'SW.10',
    'SW.29',
    'SW.30',
    'SW.31',
    'SW.14',
    'WX.14',
    'RIV.02',
    'FIN.68',
    'FIN.69',
    'FIN.70',
    'FIN.97',
    'FIN.98',
    'FIN.99',
    'FIN.100',
    'FIN.101',
    'AST.08',
    'RIV.07',
    'FIN.23',
    'SEA.09',
    'SEA.16',
    'SEA.40',
    'SEA.41',
    'PWR.16',
    'PWR.17',
    'WX.46',
    'GHG.05',
    'GHG.06',
    'GHG.07',
    'GHG.08',
    'SEA.31',
    'SEA.29',
    'SEA.30',
    'SEA.33',
    'SEA.34',
    'SEA.35',
    'SEA.36',
  ];
  const indicatorAngleIds = ['AST.04', 'AST.20', 'AST.05', 'AST.06', 'AST.21', 'AST.22'];
  function renderIndicatorAngle(panel, c) {
    panel.dataset.displayType = 'angular_reference';
    const altitude = ['AST.04', 'AST.20'].includes(c.id);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 280 180');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '180');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', altitude ? '高度の基準図' : '方位の基準図');
    const add = (tag, attrs, label) => {
      const el = document.createElementNS(ns, tag);
      for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
      if (label) el.textContent = label;
      svg.append(el);
    };
    const line = (x1, y1, x2, y2) =>
      add('line', { x1, y1, x2, y2, stroke: 'currentColor', 'stroke-width': 1.5 });
    const label = (x, y, value) => {
      const attrs = { x, y, fill: 'currentColor', 'text-anchor': 'middle', 'font-size': 12 };
      add('text', attrs, value);
    };
    if (altitude) {
      add('path', {
        d: 'M 70 145 A 100 100 0 0 1 170 45',
        fill: 'none',
        stroke: '#638ebb',
        'stroke-width': 3,
      });
      line(170, 45, 170, 145);
      line(70, 145, 220, 145);
      label(170, 32, '天頂 90°');
      label(65, 163, '水平 0°');
    } else {
      add('circle', {
        cx: 140,
        cy: 90,
        r: 56,
        fill: 'none',
        stroke: '#638ebb',
        'stroke-width': 3,
      });
      line(140, 34, 140, 146);
      line(84, 90, 196, 90);
      label(140, 22, '北 0°');
      label(225, 94, '東 90°');
      label(140, 166, '南 180°');
      label(52, 94, '西 270°');
    }
    panel.append(svg);
    const note = '角度の定義図。観測地点・時刻・角度規約の照合前は現在位置を表示しません。';
    panel.append(E('small', note, 'official-meta'));
  }
  const indicatorLayerRefs = {
    'SOIL.01': ['soil', 0, 0],
    'SOIL.10': ['soil', 0, 0],
    'SOIL.11': ['soil', 0, 0],
    'SOIL.02': ['soil', 6, 6],
    'SOIL.15': ['soil', 6, 6],
    'SOIL.03': ['soil', 18, 18],
    'SOIL.16': ['soil', 18, 18],
    'SOIL.04': ['soil', 54, 54],
    'SOIL.17': ['soil', 54, 54],
    'SOIL.05': ['soil', 0, 1],
    'SOIL.14': ['soil', 0, 1],
    'SOIL.06': ['soil', 1, 3],
    'SOIL.07': ['soil', 3, 9],
    'SOIL.08': ['soil', 9, 27],
    'SOIL.09': ['soil', 27, 81],
    'SOIL.18': ['soil', 27, 81],
    'SOIL.12': ['soil', 0, 27],
    'SOIL.13': ['soil', 0, 81],
    'WND.01': ['wind', 80, 80],
    'WND.07': ['wind', 80, 80],
    'WND.02': ['wind', 120, 120],
    'WND.08': ['wind', 120, 120],
    'WND.03': ['wind', 180, 180],
    'WND.09': ['wind', 180, 180],
    'EQ.19': ['quake', 0, 70],
    'EQ.20': ['quake', 70, 300],
    'EQ.21': ['quake', 300, 700],
  };
  const indicatorPowerIds = ['WND.04', 'WND.05', 'WND.06'];
  const indicatorFractionIds = ['AST.16', 'AST.07'];
  function indicatorReferencePosition(kind, value) {
    const max = kind === 'wind' ? 180 : kind === 'quake' ? 700 : 81;
    if (!Number.isFinite(value) || value < 0 || value > max) return null;
    return kind === 'wind' ? 1 - value / max : value / max;
  }
  function renderIndicatorLayer(panel, definition) {
    panel.dataset.displayType = 'layer_reference';
    const [kind, lo, hi] = definition;
    const unit = kind === 'wind' ? 'm' : kind === 'quake' ? 'km' : 'cm';
    const titles = { wind: '地上高', quake: '震源深さの分類', soil: '地表からの深さ' };
    const title = titles[kind];
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 280 220');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '220');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', title);
    const add = (tag, attrs, label) => {
      const node = document.createElementNS(ns, tag);
      for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
      if (label) node.textContent = label;
      svg.append(node);
    };
    const y = (v) => 20 + indicatorReferencePosition(kind, v) * 180;
    const ground = kind === 'wind' ? 200 : 20;
    add('rect', {
      x: 75,
      y: 20,
      width: 105,
      height: 180,
      fill: kind === 'wind' ? '#83b9dd' : '#b7926b',
      opacity: 0.18,
    });
    add('line', {
      x1: 55,
      x2: 200,
      y1: ground,
      y2: ground,
      stroke: 'currentColor',
      'stroke-width': 2,
    });
    const ticksByKind = {
      wind: [0, 80, 120, 180],
      quake: [0, 70, 300, 700],
      soil: [0, 27, 54, 81],
    };
    const ticks = ticksByKind[kind];
    for (const tick of ticks) {
      add('line', {
        x1: 70,
        x2: 180,
        y1: y(tick),
        y2: y(tick),
        stroke: 'currentColor',
        opacity: 0.3,
      });
      add(
        'text',
        { x: 65, y: y(tick) + 4, fill: 'currentColor', 'text-anchor': 'end', 'font-size': 11 },
        tick + ' ' + unit,
      );
    }
    const top = Math.min(y(lo), y(hi));
    if (lo === hi) {
      add('line', { x1: 75, x2: 180, y1: top, y2: top, stroke: '#2876a9', 'stroke-width': 4 });
    } else {
      add('rect', {
        x: 75,
        y: top,
        width: 105,
        height: Math.abs(y(hi) - y(lo)),
        fill: '#2876a9',
        opacity: 0.65,
      });
    }
    let range = lo === hi ? String(lo) : lo + '–' + hi;
    if (kind === 'quake') range = lo === 300 ? '300以上' : lo + '以上 ' + hi + '未満';
    svg.setAttribute('aria-label', title + '：' + range + ' ' + unit);
    panel.append(E('strong', title + '：' + range + ' ' + unit), svg);
    const note = '観測・モデルの対象位置を示す定義図。現在値の適否を示すものではありません。';
    panel.append(E('small', note, 'official-meta'));
  }
  function renderIndicatorPower(panel) {
    panel.dataset.displayType = 'physical_relation';
    const graph = E('div', null, 'official-compare');
    for (const speed of [1, 2, 3]) {
      const factor = speed ** 3;
      const row = E('div', null, 'official-compare-row');
      row.append(E('strong', '風速 ' + speed + '倍'), E('b', '風力密度 ' + factor + '倍'));
      const track = E('div', null, 'official-compare-track');
      const fill = E('span');
      fill.style.width = (factor / 27) * 100 + '%';
      track.append(fill);
      row.append(track);
      graph.append(row);
    }
    panel.append(graph);
    const formula = 'P/A = ½ρv³（密度一定の理論値。実発電量ではない）';
    panel.append(E('p', formula, 'official-reference'));
  }
  function renderIndicatorFraction(panel, c, rec) {
    panel.dataset.displayType = 'bounded_quantity';
    const moon = c.id === 'AST.16';
    const max = moon ? 100 : 86400;
    const unit = moon ? '%' : 's';
    const graph = E('div', null, 'official-deviation');
    const labels = E('div', null, 'official-deviation-labels');
    for (const tick of [0, max / 2, max]) labels.append(E('span', tick + ' ' + unit));
    const track = E('div', null, 'official-compare-track');
    const valid = indicatorBoundedValue(rec, max);
    if (valid) {
      const fill = E('span');
      fill.style.width = (rec.value / max) * 100 + '%';
      track.append(fill);
    }
    graph.append(labels, track);
    panel.append(graph);
    panel.append(
      E(
        'small',
        moon
          ? '照明率0～100%。月の満ち欠けの方向は判定しない。'
          : '昼間の長さ0～86400秒。実際の日照時間とは別。',
        'official-meta',
      ),
    );
    if (!valid) panel.append(E('small', '選択値未確認：マーカーなし', 'official-meta'));
  }
  const indicatorMaturityRefs = {
    'FIN.51': ['nominal', 1],
    'FIN.52': ['nominal', 2],
    'FIN.53': ['nominal', 3],
    'FIN.54': ['nominal', 4],
    'FIN.55': ['nominal', 6],
    'FIN.56': ['nominal', 12],
    'FIN.57': ['nominal', 24],
    'FIN.58': ['nominal', 36],
    'FIN.59': ['nominal', 60],
    'FIN.60': ['nominal', 84],
    'FIN.12': ['nominal', 120],
    'FIN.61': ['nominal', 240],
    'FIN.62': ['nominal', 360],
    'FIN.63': ['real', 60],
    'FIN.64': ['real', 84],
    'FIN.65': ['real', 120],
    'FIN.66': ['real', 240],
    'FIN.67': ['real', 360],
  };
  function renderIndicatorMaturity(panel, definition) {
    panel.dataset.displayType = 'maturity_reference';
    const [kind, months] = definition;
    const unit = months < 12 ? 'か月' : '年';
    const duration = months < 12 ? months : months / 12;
    const name = kind === 'real' ? '実質パー利回り' : '名目パー利回り';
    const graph = E('div', null, 'official-deviation');
    graph.append(E('strong', name + '：固定満期 ' + duration + unit));
    const labels = E('div', null, 'official-deviation-labels');
    for (const tick of [0, 15, 30]) labels.append(E('span', tick + '年'));
    const track = E('div', null, 'official-compare-track');
    const fill = E('span');
    fill.style.width = (months / 360) * 100 + '%';
    track.append(fill);
    graph.append(labels, track);
    panel.append(graph);
    const note = '満期の位置図。利回りの大小や投資成果を示すものではありません。';
    panel.append(E('small', note, 'official-meta'));
  }
  const indicatorCrossRates = {
    'FIN.71': 'AUD',
    'FIN.72': 'CAD',
    'FIN.73': 'CHF',
    'FIN.74': 'CNY',
    'FIN.75': 'HKD',
    'FIN.76': 'SGD',
    'FIN.77': 'KRW',
    'FIN.78': 'INR',
    'FIN.79': 'IDR',
    'FIN.80': 'MYR',
    'FIN.81': 'THB',
    'FIN.82': 'PHP',
    'FIN.83': 'NZD',
    'FIN.84': 'SEK',
    'FIN.85': 'NOK',
    'FIN.86': 'DKK',
    'FIN.87': 'PLN',
    'FIN.88': 'CZK',
    'FIN.89': 'HUF',
    'FIN.90': 'RON',
    'FIN.91': 'ISK',
    'FIN.92': 'MXN',
    'FIN.93': 'BRL',
    'FIN.94': 'ZAR',
    'FIN.95': 'TRY',
    'FIN.96': 'ILS',
  };
  const indicatorMagnitudeFilters = {
    'EQ.25': 3,
    'EQ.26': 4.5,
    'EQ.27': 4.5,
    'EQ.28': 4.5,
    'EQ.29': 4.5,
    'EQ.30': 4.5,
    'EQ.31': 4.5,
    'EQ.32': 4.5,
    'EQ.33': 4.5,
    'EQ.34': 4.5,
    'EQ.35': 4.5,
    'EQ.36': 4.5,
    'EQ.37': 4.5,
    'EQ.38': 4.5,
    'EQ.39': 4.5,
    'EQ.40': 4.5,
    'EQ.41': 4.5,
    'EQ.42': 4.5,
    'EQ.43': 4.5,
    'EQ.44': 4.5,
    'EQ.45': 4.5,
    'EQ.46': 4.5,
    'EQ.47': 4.5,
    'EQ.48': 4.5,
    'EQ.49': 4.5,
    'EQ.01': 4.5,
    'EQ.02': 3,
    'EQ.16': 5,
    'EQ.17': 6,
    'EQ.18': 7,
    'EQ.23': 4,
    'EQ.24': 5,
  };
  function indicatorConversion(value, amount) {
    if (!Number.isFinite(value) || value <= 0 || !Number.isFinite(amount) || amount < 0)
      return null;
    const result = value * amount;
    return Number.isFinite(result) ? result : null;
  }
  function renderIndicatorCrossRate(panel, rec, currency) {
    panel.dataset.displayType = 'cross_rate_reference';
    const flow = E('div', null, 'official-flow');
    flow.append(
      E('span', 'JPY/EUR'),
      E('span', '÷ ' + currency + '/EUR'),
      E('span', '= JPY/' + currency),
    );
    panel.append(flow);
    const graph = E('div', null, 'official-compare');
    const valid = rec.unitMatch && rec.periodMatch && !rec.partial;
    for (const amount of [1, 10, 100]) {
      const row = E('div', null, 'official-compare-row');
      const value = valid ? indicatorConversion(rec.value, amount) : null;
      row.append(
        E('strong', amount + ' ' + currency),
        E('b', value === null ? '未確認' : fmt(value) + ' 円'),
      );
      const track = E('div', null, 'official-compare-track');
      if (value !== null) {
        const fill = E('span');
        fill.style.width = amount + '%';
        track.append(fill);
      }
      row.append(track);
      graph.append(row);
    }
    panel.append(graph);
    const note = '同一原典日の参考換算。取引価格・手数料・実際の受取額ではありません。';
    panel.append(E('small', note, 'official-meta'));
  }
  function renderIndicatorMagnitudeFilter(panel, threshold) {
    panel.dataset.displayType = 'magnitude_filter';
    const graph = E('div', null, 'official-deviation');
    graph.append(E('strong', '抽出対象：M ' + threshold + ' 以上'));
    const labels = E('div', null, 'official-deviation-labels');
    labels.append(E('span', 'M 0'), E('span', 'M 8'));
    const track = E('div', null, 'official-compare-track');
    const fill = E('span');
    fill.style.marginLeft = (threshold / 8) * 100 + '%';
    fill.style.width = ((8 - threshold) / 8) * 100 + '%';
    track.append(fill);
    graph.append(labels, track);
    panel.append(graph);
    const note = '抽出条件の模式図。0～8は図示範囲であり、地震規模の限界ではありません。';
    panel.append(E('small', note, 'official-meta'));
  }
  const indicatorPressureRefs = {
    'UP.01': [925, 925],
    'UP.02': [850, 850],
    'UP.03': [700, 700],
    'UP.04': [500, 500],
    'UP.05': [300, 300],
    'UP.08': [850, 850],
    'UP.09': [700, 700],
    'UP.10': [500, 500],
    'UP.11': [850, 850],
    'UP.12': [700, 700],
    'UP.13': [500, 500],
    'UP.14': [300, 300],
    'UP.15': [850, 850],
    'UP.16': [850, 850],
    'UP.17': [700, 700],
    'UP.18': [500, 500],
    'UP.19': [300, 300],
    'UP.20': [300, 300],
    'UP.06': [850, 850],
    'UP.07': [850, 850],
    'UP.34': [700, 700],
    'UP.35': [500, 500],
    'UP.43': [925, 925],
    'UP.31': [850, 500],
    'UP.33': [925, 850],
    'UP.32': [850, 500],
    'UP.44': [700, 500],
    'UP.45': [850, 700],
    'UP.38': [925, 925],
    'UP.39': [300, 300],
    'UP.40': [925, 925],
    'UP.41': [700, 700],
    'UP.42': [500, 500],
    'UP.46': [925, 925],
    'UP.47': [850, 850],
    'UP.48': [700, 700],
    'UP.49': [500, 500],
    'UP.50': [300, 300],
    'UP.51': [925, 925],
    'UP.52': [850, 850],
    'UP.53': [700, 700],
    'UP.54': [500, 500],
    'UP.55': [300, 300],
    'UP.56': [850, 850],
    'UP.57': [700, 700],
    'UP.58': [500, 500],
    'UP.59': [300, 300],
    'UP.23': [1000, 500],
    'UP.21': [700, 700],
    'UP.22': [500, 500],
    'UP.36': [850, 850],
    'UP.37': [700, 700],
  };
  function indicatorPressurePosition(value) {
    if (!Number.isFinite(value) || value < 300 || value > 1000) return null;
    return 20 + ((value - 300) / 700) * 210;
  }
  function renderIndicatorPressure(panel, definition) {
    panel.dataset.displayType = 'pressure_reference';
    const [first, second] = definition;
    const label = first === second ? first + ' hPa面' : first + '–' + second + ' hPa層';
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 280 250');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '250');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label + 'の気圧座標');
    const add = (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, String(val));
      if (value) node.textContent = value;
      svg.append(node);
    };
    add('rect', { x: 95, y: 20, width: 140, height: 210, fill: '#83b9dd', opacity: 0.15 });
    const y = indicatorPressurePosition;
    const top = Math.min(y(first), y(second));
    const height = Math.abs(y(first) - y(second));
    if (height > 0) {
      add('rect', { x: 95, y: top, width: 140, height, fill: '#2876a9', opacity: 0.35 });
    }
    for (const tick of [300, 500, 700, 850, 925, 1000]) {
      const selected = tick === first || tick === second;
      const color = selected ? '#2876a9' : 'currentColor';
      add('line', {
        x1: 95,
        x2: 235,
        y1: y(tick),
        y2: y(tick),
        stroke: color,
        'stroke-width': selected ? 4 : 1,
        opacity: selected ? 1 : 0.35,
      });
      const attrs = { x: 85, y: y(tick) + 4, fill: 'currentColor', 'text-anchor': 'end' };
      add('text', { ...attrs, 'font-size': 12 }, tick + ' hPa');
    }
    panel.append(E('strong', label), svg);
    const note = '気圧座標の定義図。実際の高度は気温・気圧分布で変化します。';
    panel.append(E('small', note, 'official-meta'));
    const caution = '地表より下になる気圧面もあります。現在値の適否は判定しません。';
    panel.append(E('small', caution, 'official-meta'));
  }
  const indicatorWaveRefs = {
    'SEA.11': 'period',
    'SEA.13': 'height',
    'SEA.14': 'period',
    'SEA.22': 'height',
    'SEA.23': 'height',
    'SEA.24': 'period',
    'SEA.25': 'period',
    'SEA.26': 'period',
    'SEA.27': 'period',
    'SEA.28': 'height',
    'SEA.50': 'period',
    'SEA.52': 'height',
    'SEA.53': 'period',
  };
  const indicatorTideRefs = {
    'SEA.01': 'high',
    'SEA.02': 'high',
    'SEA.03': 'low',
    'SEA.04': 'low',
    'SEA.05': 'range',
    'SEA.07': 'predicted',
    'SEA.08': 'observed',
  };
  const indicatorQuantileRefs = {
    'RIV.17': 'median',
    'RIV.18': 'iqr',
    'RIV.19': 'median',
    'RIV.20': 'iqr',
    'RIV.21': 'median',
    'RIV.22': 'iqr',
    'RIV.23': 'median',
    'RIV.24': 'iqr',
  };
  function indicatorConceptSvg(panel, label) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 280 150');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '150');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
    panel.append(svg);
    return (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, String(val));
      if (value) node.textContent = value;
      svg.append(node);
    };
  }
  function renderIndicatorWave(panel, kind) {
    panel.dataset.displayType = 'wave_reference';
    const height = kind === 'height';
    const label = height ? '波高 H（m）' : '周期 T（s）';
    const add = indicatorConceptSvg(panel, label);
    add('path', {
      d: 'M 15 80 Q 45 10 75 80 T 135 80 T 195 80 T 255 80',
      stroke: '#2876a9',
      fill: 'none',
      'stroke-width': 3,
    });
    const line = height
      ? { x1: 105, x2: 105, y1: 45, y2: 115 }
      : { x1: 45, x2: 165, y1: 128, y2: 128 };
    add('line', { ...line, stroke: 'currentColor', 'stroke-width': 2 });
    const attrs = { x: height ? 110 : 90, y: height ? 80 : 145, fill: 'currentColor' };
    add('text', { ...attrs, 'font-size': 12 }, height ? 'H' : 'T');
    const note = height
      ? '模式図：山と谷の高さの差。波高統計量は個別の波高と区別します。'
      : '模式図：固定地点での繰り返し時間。平均周期とピーク周期は異なります。';
    panel.append(E('strong', label), E('small', note, 'official-meta'));
  }
  function renderIndicatorTide(panel, kind) {
    panel.dataset.displayType = 'tide_reference';
    const labels = {
      high: '満潮',
      low: '干潮',
      range: '日内潮位差',
      predicted: '推算潮位',
      observed: '実測潮位',
    };
    const add = indicatorConceptSvg(panel, labels[kind] + 'の模式図');
    add('path', {
      d: 'M 15 80 Q 45 10 75 80 T 135 80 T 195 80 T 255 80',
      stroke: '#2876a9',
      fill: 'none',
      'stroke-width': 3,
      'stroke-dasharray': kind === 'predicted' ? '6 4' : 'none',
    });
    const point = kind === 'high' ? [45, 45] : kind === 'low' ? [105, 115] : null;
    if (point) add('circle', { cx: point[0], cy: point[1], r: 6, fill: '#2876a9' });
    if (kind === 'range') {
      add('line', { x1: 265, x2: 265, y1: 45, y2: 115, stroke: 'currentColor' });
    }
    add('text', { x: 18, y: 143, fill: 'currentColor', 'font-size': 12 }, '時刻 →');
    panel.append(E('strong', labels[kind]));
    const note = '模式図（実測・予報値ではない）。実際の時刻・潮位・基準面は原典で確認。';
    panel.append(E('small', note, 'official-meta'));
  }
  function renderIndicatorQuantile(panel, kind) {
    panel.dataset.displayType = 'quantile_reference';
    const graph = E('div', null, 'official-deviation');
    const labels = E('div', null, 'official-deviation-labels');
    for (const p of [0, 25, 50, 75, 100]) labels.append(E('span', p + '%'));
    const track = E('div', null, 'official-compare-track');
    const fill = E('span');
    fill.style.marginLeft = kind === 'median' ? '49.5%' : '25%';
    fill.style.width = kind === 'median' ? '1%' : '50%';
    track.append(fill);
    graph.append(labels, track);
    const title = kind === 'median' ? '中央値 Q50' : '四分位範囲 Q75 − Q25';
    panel.append(E('strong', title), graph);
    const note = '順位の模式図。流量軸ではなく、予報の確率・実測値・信頼区間でもない。';
    panel.append(E('small', note, 'official-meta'));
  }
  const indicatorShareRefs = {
    'WAT.01': ['基礎的飲料水サービス利用人口', '全人口'],
    'WAT.02': ['安全に管理された飲料水サービス利用人口', '全人口'],
    'WAT.03': ['基礎的衛生設備利用人口', '全人口'],
    'WAT.04': ['安全に管理された衛生設備利用人口', '全人口'],
    'WAT.05': ['農業用淡水取水量', '総淡水取水量'],
    'WAT.06': ['生活用淡水取水量', '総淡水取水量'],
    'WAT.07': ['工業用淡水取水量', '総淡水取水量'],
    'SOC.17': ['65歳以上人口', '全人口'],
    'SOC.20': ['都市人口', '全人口'],
    'SOC.22': ['失業者', '労働力人口'],
    'SOC.26': ['インターネット利用者', '全人口'],
    'SOC.33': ['0～14歳人口', '全人口'],
    'SOC.36': ['DPT接種済み対象児', '12～23か月児'],
    'SOC.37': ['麻疹ワクチン接種済み対象児', '12～23か月児'],
    'SOC.38': ['家計自己負担医療支出', '経常医療支出'],
    'SOC.43': ['国内一般政府医療支出', '経常医療支出'],
    'SOC.45': ['現在たばこを使用する成人', '対象成人'],
    'URB.03': ['最大都市人口', '全都市人口'],
    'URB.04': ['標高5m未満の陸地面積', '総陸地面積'],
    'IND.05': ['ハイテク製品輸出額', '製造品輸出額'],
    'PWR.21': ['再エネ最終消費', '最終エネルギー消費'],
    'PWR.22': ['電力利用可能人口', '全人口'],
    'PWR.23': ['石炭発電量', '総発電量'],
    'PWR.24': ['天然ガス発電量', '総発電量'],
    'PWR.25': ['原子力発電量', '総発電量'],
    'PWR.26': ['水力発電量', '総発電量'],
    'PWR.27': ['水力を除く再エネ発電量', '総発電量'],
    'PWR.31': ['化石燃料エネルギー消費', '総エネルギー消費'],
    'PWR.33': ['クリーン調理燃料・技術利用人口', '全人口'],
    'PWR.34': ['再エネ発電量', '総発電量'],
    'AGR.01': ['森林面積', '陸地面積'],
    'AGR.02': ['農用地面積', '陸地面積'],
    'AGR.03': ['耕地面積', '陸地面積'],
    'AGR.05': ['灌漑農地面積', '農用地面積'],
    'AGR.14': ['永年作物栽培地面積', '陸地面積'],
    'ENV.02': ['陸域保護区面積', '総陸地面積'],
    'ENV.03': ['海洋保護区面積', '領海面積'],
    'ENV.10': ['旧指針超過曝露人口', '全人口'],
    'LAB.01': ['労働力人口', '15歳以上人口'],
    'LAB.02': ['女性労働力人口', '15歳以上女性人口'],
    'LAB.03': ['男性労働力人口', '15歳以上男性人口'],
    'LAB.04': ['15～24歳失業者', '15～24歳労働力人口'],
    'LAB.05': ['農業就業者', '全就業者'],
    'LAB.06': ['工業就業者', '全就業者'],
    'LAB.07': ['サービス業就業者', '全就業者'],
    'LAB.08': ['15歳以上就業者', '15歳以上人口'],
    'LAB.10': ['脆弱な就業形態の就業者', '全就業者'],
    'TRD.05': ['食料輸出額', '商品輸出額'],
    'TRD.06': ['食料輸入額', '商品輸入額'],
    'TRD.07': ['燃料輸出額', '商品輸出額'],
    'TRD.08': ['燃料輸入額', '商品輸入額'],
    'TRD.09': ['工業製品輸出額', '商品輸出額'],
    'WX.21': ['1mm以上の降水が生じる確率', '確率の全体'],
    'WX.30': ['対象高度層の雲量', '対象領域'],
    'WX.31': ['対象高度層の雲量', '対象領域'],
    'WX.32': ['対象高度層の雲量', '対象領域'],
  };
  const indicatorRatioRefs = {
    'WAT.08': ['淡水取水量', '環境流量を除いた利用可能淡水資源', '%'],
    'WAT.12': ['淡水取水量', '国内再生可能淡水資源', '%'],
    'WAT.09': ['実質GDP（2015年米ドル）', '総淡水取水量', '2015 USD/m³'],
    'WAT.10': ['国内再生可能淡水資源量', '人口', 'm³/人'],
    'FIN.26': ['名目GDP（米ドル）', '人口', 'USD/人'],
    'FIN.30': ['総固定資本形成', 'GDP', '%'],
    'FIN.31': ['国内総貯蓄', 'GDP', '%'],
    'FIN.32': ['財・サービス輸出額', 'GDP', '%'],
    'FIN.33': ['財・サービス輸入額', 'GDP', '%'],
    'FIN.34': ['経常収支', 'GDP', '%'],
    'FIN.35': ['直接投資純流入額', 'GDP', '%'],
    'FIN.36': ['研究開発支出', 'GDP', '%'],
    'FIN.38': ['中央政府債務残高', 'GDP', '%'],
    'FIN.40': ['家計・対家計民間非営利団体最終消費支出', 'GDP', '%'],
    'FIN.42': ['GNI（アトラス方式）', '人口', 'USD/人'],
    'FIN.44': ['一般政府最終消費支出', 'GDP', '%'],
    'FIN.45': ['民間部門向け国内信用', 'GDP', '%'],
    'FIN.46': ['国内上場企業時価総額', 'GDP', '%'],
    'FIN.47': ['税収', 'GDP', '%'],
    'FIN.48': ['贈与を除く歳入', 'GDP', '%'],
    'FIN.49': ['財・サービス輸出額－輸入額', 'GDP', '%'],
    'FIN.50': ['直接投資純流出額', 'GDP', '%'],
    'IND.01': ['製造業付加価値', 'GDP', '%'],
    'IND.02': ['工業（建設含む）付加価値', 'GDP', '%'],
    'IND.03': ['サービス業付加価値', 'GDP', '%'],
    'IND.04': ['農林水産業付加価値', 'GDP', '%'],
    'SOC.25': ['経常医療支出', 'GDP', '%'],
    'SOC.31': ['65歳以上人口', '15～64歳人口', '%'],
    'SOC.32': ['0～14歳人口', '15～64歳人口', '%'],
    'SOC.42': ['経常医療支出（米ドル）', '人口', 'USD/人'],
    'RES.01': ['天然資源総レント', 'GDP', '%'],
    'RES.02': ['石油レント', 'GDP', '%'],
    'RES.03': ['天然ガスレント', 'GDP', '%'],
    'RES.04': ['石炭レント', 'GDP', '%'],
    'RES.05': ['鉱物レント', 'GDP', '%'],
    'RES.06': ['森林レント', 'GDP', '%'],
    'RES.07': ['天然資源減耗額', 'GNI', '%'],
    'RES.08': ['エネルギー資源減耗額', 'GNI', '%'],
    'RES.09': ['森林純減耗額', 'GNI', '%'],
    'RES.10': ['調整後純貯蓄（粒子状物質排出被害含む）', 'GNI', '%'],
    'URB.01': ['人口', '陸地面積', '人/km²'],
    'PWR.28': ['送配電損失量', '電力出力量', '%'],
    'PWR.32': ['純エネルギー輸入量', 'エネルギー使用量', '%'],
    'SOL.04': ['散乱日射量', '全天日射量', '%'],
    'AIR.23': ['PM2.5質量濃度', 'PM10質量濃度', '%'],
    'SOC.23': ['医師数 × 1,000', '人口', '人/千人'],
    'SOC.24': ['病床数 × 1,000', '人口', '床/千人'],
    'SOC.28': ['出生数 × 1,000', '年央人口', '人/千人'],
    'SOC.29': ['死亡数 × 1,000', '年央人口', '人/千人'],
    'SOC.41': ['看護師・助産師数 × 1,000', '人口', '人/千人'],
    'SOC.35': ['乳児死亡の確率 × 1,000', '1（確率の全体）', '人/千出生'],
    'SOC.40': ['妊産婦死亡数 × 100,000', '出生数', '人/10万出生'],
    'ICT.01': ['携帯電話契約数 × 100', '人口', '契約/百人'],
    'ICT.02': ['固定電話契約数 × 100', '人口', '契約/百人'],
    'ICT.03': ['固定ブロードバンド契約数 × 100', '人口', '契約/百人'],
    'ICT.04': ['安全なインターネットサーバー数 × 1,000,000', '人口', '台/百万人'],
    'SCI.01': ['研究者数（FTE） × 1,000,000', '人口', '人/百万人'],
    'SCI.02': ['研究開発技術者数 × 1,000,000', '人口', '人/百万人'],
    'EDU.01': ['初等教育全就学者', '公式初等就学年齢人口', '%'],
    'EDU.02': ['中等教育全就学者', '公式中等就学年齢人口', '%'],
    'EDU.03': ['高等教育全就学者', '公式高等就学年齢人口', '%'],
    'EDU.04': ['政府教育支出', 'GDP', '%'],
    'PWR.29': ['電力消費量', '人口', 'kWh/人'],
    'PWR.30': ['一次エネルギー消費', '2021年PPP GDP', 'MJ/2021 PPP USD'],
    'PWR.35': ['エネルギー消費（石油換算）', '人口', 'kg石油換算/人'],
    'AGR.04': ['穀物収穫量', '穀物収穫面積', 'kg/ha'],
    'AGR.06': ['肥料消費量', '耕地面積', 'kg/ha'],
    'AGR.15': ['肥料消費量', '肥料生産量', '%'],
    'EDU.06': ['初等教育児童数', '初等教育教員数', '人/教員'],
    'LAB.09': ['GDP（2021年PPP）', '就業者数', '2021国際ドル/人'],
    'ENV.04': ['CO₂排出量（LULUCF除外）', '人口', 't CO₂e/人'],
    'TRD.03': ['サービス貿易額', 'GDP', '%'],
  };
  const indicatorBaseRefs = {
    'AGR.07': ['2014～2016年', 100],
    'AGR.08': ['2014～2016年', 100],
    'AGR.09': ['2014～2016年', 100],
    'TRD.04': ['2015年', 100],
  };
  const indicatorGasRefs = {
    'GHG.01': ['CO₂', 'ppm', 6],
    'GHG.02': ['CH₄', 'ppb', 9],
    'GHG.03': ['N₂O', 'ppb', 9],
    'GHG.04': ['SF₆', 'ppt', 12],
  };
  const indicatorDurationRefs = {
    'WX.40': ['降水量 0.1mm以上', 24],
    'WX.43': ['気温 0℃未満', 24],
    'WX.47': ['相対湿度 90%以上', 24],
    'WX.60': ['全雲量 10%以下', 24],
    'WX.61': ['風速 0.5m/s未満', 24],
  };
  const indicatorSolarRefs = {
    'SOL.01': 'normal',
    'SOL.02': 'tilted',
    'SOL.03': 'top',
    'SOL.05': 'horizontal',
    'SOL.06': 'tilted',
    'WX.25': 'horizontal',
    'WX.26': 'normal',
    'WX.27': 'diffuse',
  };
  function indicatorBoundedValue(rec, max) {
    return (
      rec.unitMatch &&
      rec.periodMatch !== false &&
      !rec.partial &&
      Number.isFinite(rec.value) &&
      rec.value >= 0 &&
      rec.value <= max
    );
  }
  function renderIndicatorShare(panel, rec, definition) {
    panel.dataset.displayType = 'share_reference';
    const [part, total] = definition;
    const flow = E('div', null, 'official-flow');
    flow.append(E('span', part), E('span', '÷ ' + total), E('span', '× 100'));
    panel.append(flow);
    const valid = indicatorBoundedValue(rec, 100);
    const track = E('div', null, 'official-compare-track');
    if (valid) {
      const fill = E('span');
      fill.style.width = rec.value + '%';
      track.append(fill);
    }
    const labels = E('div', null, 'official-deviation-labels');
    labels.append(E('span', '0%'), E('span', '50%'), E('span', '100%'));
    panel.append(track, labels);
    const note = valid
      ? '選択値の割合表示。原典の対象範囲・分母の一致は未監査。'
      : '単位・品質・範囲を確認できないため値の位置表示なし。';
    panel.append(E('small', note, 'official-meta'));
  }
  function renderIndicatorRatio(panel, definition) {
    panel.dataset.displayType = 'ratio_reference';
    const [numerator, denominator, unit] = definition;
    const flow = E('div', null, 'official-flow');
    flow.append(E('span', numerator), E('span', '÷ ' + denominator));
    if (unit === '%') flow.append(E('span', '× 100'));
    panel.append(flow, E('strong', '単位：' + unit));
    const note = '算出構造の図。分母ゼロ・対象期間・単位換算を確認。上限100%とは限りません。';
    panel.append(E('small', note, 'official-meta'));
  }
  function renderIndicatorBase(panel, definition) {
    panel.dataset.displayType = 'index_reference';
    const [period, base] = definition;
    const flow = E('div', null, 'official-flow');
    flow.append(
      E('span', '基準期間：' + period),
      E('span', '基準指数：' + base),
      E('span', '選択期間の指数'),
    );
    panel.append(flow);
    const note = '基準100の定義図。実額・実数量や増減率と同一ではありません。';
    panel.append(E('small', note, 'official-meta'));
  }
  function renderIndicatorGas(panel, definition) {
    panel.dataset.displayType = 'concentration_reference';
    const [gas, unit, exponent] = definition;
    const flow = E('div', null, 'official-flow');
    flow.append(
      E('span', gas + 'の混合比'),
      E('span', '1 ' + unit),
      E('span', '1 / 10^' + exponent),
    );
    panel.append(flow);
    const note = 'モル分率の単位の関係。質量濃度や排出量とは異なります。';
    panel.append(E('small', note, 'official-meta'));
  }
  function renderIndicatorDuration(panel, rec, definition) {
    panel.dataset.displayType = 'duration_reference';
    const [condition, max] = definition;
    panel.append(E('strong', '抽出条件：' + condition));
    const labels = E('div', null, 'official-deviation-labels');
    labels.append(E('span', '0 h'), E('span', '12 h'), E('span', '24 h'));
    const track = E('div', null, 'official-compare-track');
    if (indicatorBoundedValue(rec, max)) {
      const fill = E('span');
      fill.style.width = (rec.value / max) * 100 + '%';
      track.append(fill);
    }
    panel.append(track, labels);
    const note = '対象時刻数の参照尺度。実際の連続継続時間とは区別します。';
    panel.append(E('small', note, 'official-meta'));
  }
  function renderIndicatorSolar(panel, kind) {
    panel.dataset.displayType = 'solar_geometry';
    const labels = {
      normal: '直達法線方向',
      tilted: '南向き30°傾斜面',
      top: '大気上端水平面',
      horizontal: '地表水平面',
      diffuse: '散乱日射',
    };
    const add = indicatorConceptSvg(panel, labels[kind]);
    add('circle', { cx: 45, cy: 25, r: 12, fill: '#d9a343' });
    const surface = kind === 'tilted' ? 'M 100 125 L 220 55' : 'M 85 125 H 245';
    add('path', { d: surface, fill: 'none', stroke: 'currentColor', 'stroke-width': 3 });
    if (kind === 'top') {
      add('path', { d: 'M 85 135 H 245', stroke: '#638ebb', 'stroke-dasharray': '4 4' });
    }
    if (kind === 'normal') {
      add('path', { d: 'M 120 110 L 165 50', stroke: '#638ebb', 'stroke-width': 4 });
    }
    const rays =
      kind === 'diffuse'
        ? ['M 45 45 L 105 75 L 130 125', 'M 65 50 L 190 125']
        : ['M 55 38 L 150 109.25', 'M 75 32 L 170 103.25'];
    for (const d of rays) {
      add('path', { d, fill: 'none', stroke: '#d9a343', 'stroke-width': 2 });
    }
    panel.append(E('strong', labels[kind]));
    const note = '入射面・放射成分の模式図。日射量と日射照度は区別します。';
    panel.append(E('small', note, 'official-meta'));
  }
  const indicatorDirectionRefs = {
    'WX.18': '風向（吹いてくる方向）',
    'SEA.12': '波向（原典の方位規約を確認）',
    'SEA.42': '風浪波向（円平均）',
    'SEA.43': 'うねり波向（円平均）',
    'SEA.51': '波向（円平均）',
    'SEA.19': '海流方向（流れる方向）',
    'SEA.56': '海流方向（速度加重円平均）',
  };
  const indicatorGridPowerRefs = {
    'PWR.01': ['需要電力', 'MW'],
    'PWR.02': ['日最大需要', 'MW'],
    'PWR.03': ['日電力量', 'MWh'],
    'PWR.04': ['需要予測', 'MW'],
    'PWR.05': ['供給力', 'MW'],
    'PWR.08': ['太陽光発電出力', 'MW'],
    'PWR.09': ['風力発電出力', 'MW'],
    'PWR.10': ['一般水力発電出力', 'MW'],
    'PWR.11': ['火力発電出力', 'MW'],
    'PWR.12': ['原子力発電出力', 'MW'],
    'PWR.13': ['バイオマス発電出力', 'MW'],
    'PWR.14': ['揚水発電出力', 'MW'],
    'PWR.15': ['揚水動力（消費側）', 'MW'],
  };
  function renderIndicatorDirection(panel, label) {
    panel.dataset.displayType = 'direction_reference';
    const add = indicatorConceptSvg(panel, label + '・方位の模式図');
    add('circle', { cx: 140, cy: 75, r: 48, fill: 'none', stroke: 'currentColor' });
    add('path', { d: 'M 140 27 V 123 M 92 75 H 188', stroke: 'currentColor' });
    for (const [x, y, name] of [
      [140, 18, '北 0°'],
      [220, 79, '東 90°'],
      [140, 145, '南 180°'],
      [53, 79, '西 270°'],
    ]) {
      add('text', { x, y, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 11 }, name);
    }
    panel.append(E('strong', label));
    panel.append(
      E(
        'small',
        '方位の参照図。0°と360°は同方向。原典の向き・座標・集計規約が未監査のため現在方向は描画しない。',
        'official-meta',
      ),
    );
  }
  function renderIndicatorGridPower(panel, definition) {
    panel.dataset.displayType = 'grid_power_reference';
    const [label, unit] = definition;
    const add = indicatorConceptSvg(panel, label + '・電力時間関係の模式図');
    add('path', { d: 'M 30 15 V 125 H 255', fill: 'none', stroke: 'currentColor' });
    if (unit === 'MWh') {
      add('path', {
        d: 'M 30 125 V 95 L 90 65 L 150 82 L 210 40 L 250 65 V 125 Z',
        fill: '#638ebb',
        opacity: 0.35,
      });
    }
    add('path', {
      d: 'M 30 95 L 90 65 L 150 82 L 210 40 L 250 65',
      fill: 'none',
      stroke: '#638ebb',
      'stroke-width': 3,
    });
    add('text', { x: 4, y: 12, fill: 'currentColor', 'font-size': 10 }, 'MW');
    add('text', { x: 230, y: 142, fill: 'currentColor', 'font-size': 10 }, '時間');
    panel.append(E('strong', label + '（' + unit + '）'));
    const note =
      unit === 'MWh' ? '電力量は電力の時間積分（面積）。' : '電力は単位時間当たりのエネルギー。';
    panel.append(E('small', note + ' 曲線は説明用で実測・予測の値ではない。', 'official-meta'));
  }
  const indicatorScienceRefs = {
    'WX.10': 'dew',
    'WX.48': 'dew',
    'WX.36': 'vpd',
    'WX.37': 'vpd',
    'WX.41': 'wet',
    'WX.42': 'wet',
    'WX.07': 'range',
    'WX.12': 'station',
    'WX.13': 'seaPressure',
    'WX.58': 'seaPressure',
    'WX.59': 'seaPressure',
    'WX.51': 'rain3',
    'WX.52': 'rain6',
    'WX.24': 'sunshine',
    'AIR.28': 'uv',
    'AST.01': 'sunHorizon',
    'AST.02': 'sunHorizon',
    'AST.17': 'moonHorizon',
    'AST.18': 'moonHorizon',
    'AST.03': 'transit',
    'AST.19': 'transit',
    'AST.25': 'newMoon',
    'AST.26': 'fullMoon',
    'AST.27': 'season',
    'AST.23': 'moonDistance',
    'AST.24': 'sunDistance',
    'SEA.44': 'seaLow',
    'SEA.45': 'seaHigh',
    'SEA.46': 'seaRange',
    'SEA.47': 'inversePressure',
    'SEA.48': 'steepness',
    'RIV.03': 'flow',
    'RIV.10': 'flow',
    'RIV.08': 'storage',
    'RIV.09': 'storageRate',
    'RIV.06': 'lakeLevel',
    'SW.05': 'flareMplus',
    'SW.35': 'flareC',
    'SW.36': 'flareM',
    'SW.37': 'flareX',
    'SW.11': 'dynamic',
    'SW.26': 'dynamic',
    'SW.20': 'tec',
    'GLB.01': 'stationMax',
    'GLB.02': 'stationMin',
    'GLB.03': 'gridMax',
    'GLB.04': 'gridMin',
    'GLB.05': 'gridMean',
    'GLB.06': 'pointMax',
    'GLB.07': 'pointMin',
    'GLB.08': 'pointMean',
  };
  const indicatorScienceDefinitions = {
    dew: [
      '露点：冷却して飽和に達する温度',
      '気温と露点が一致する飽和状態',
      '実際の冷却過程・日集計値の一致は未監査。',
    ],
    vpd: ['飽和水蒸気圧', '実際の水蒸気圧', 'VPD = 飽和水蒸気圧 − 実際の水蒸気圧（kPa）'],
    wet: ['乾球温度', '湿球温度', '蒸発冷却による温度差。WBGTとは異なる。'],
    range: ['日最高気温', '日最低気温', '日較差 = 最高 − 最低（同じ地点・日界）'],
    station: ['観測地点の高度', '現地気圧', '測定地点の気圧。海面への更正値ではない。'],
    seaPressure: [
      '観測地点の高度',
      '海面更正気圧',
      '海面高度への換算。更正方法・標高・気温を確認。',
    ],
    rain3: ['3時間の積算窓', '窓ごとの積算量の最大', '固定窓か移動窓か、日界・欠測を確認。'],
    rain6: ['6時間の積算窓', '窓ごとの積算量の最大', '固定窓か移動窓か、日界・欠測を確認。'],
    sunshine: [
      '直達日射強度 120 W/m²以上',
      '該当する時間の合計',
      '日照時間は可照時間や全天日射量と異なる。',
    ],
    uv: ['UV指数 6以上', '該当する観測・モデル時刻数', '連続曝露時間とは限らない。'],
    sunHorizon: ['太陽上辺', '視地平線・水平線', '地平大気差・標高・観測地点・時刻系を確認。'],
    moonHorizon: ['月の中心', '視地平線・水平線', '月出入の暦定義。太陽上辺の定義とは異なる。'],
    transit: ['天体中心', '観測地点の子午線', '時計の正午と必ずしも一致しない。'],
    newMoon: [
      '朔：視黄経差 0°',
      '太陽と月は同じ黄経方向',
      '黄経差の模式図。食の発生を意味しない。',
    ],
    fullMoon: [
      '望：視黄経差 180°',
      '太陽と月は反対の黄経方向',
      '黄経差の模式図。食の発生を意味しない。',
    ],
    season: [
      '太陽視黄経を15°ずつ区分',
      '春分0°・夏至90°・秋分180°・冬至270°',
      '年別時刻は該当年の暦で確認。',
    ],
    moonDistance: ['地球と月', '距離（km）', '地心・観測者基準、光行時間補正を区別。'],
    sunDistance: ['地球と太陽', '距離（AU）', '模式図は実際の距離・大きさの比ではない。'],
    seaLow: ['海面高度の日最低値', '全球平均海面基準', 'モデル値。潮位表・観測基準面と区別。'],
    seaHigh: ['海面高度の日最高値', '全球平均海面基準', 'モデル値。潮位表・観測基準面と区別。'],
    seaRange: ['海面高度の日最高値', '海面高度の日最低値', '日較差 = 同一系列の最高 − 最低。'],
    inversePressure: [
      '気圧上昇・低下',
      '逆気圧効果による海面変化',
      '全海面高度の変化と区別。平衡状態の模式図。',
    ],
    steepness: ['波高 H', '波長 L', '波形勾配 H/L。深海近似と周期の条件を確認。'],
    flow: ['河川・放流断面', '断面を通過する水量 / 時間', 'Q = 断面積 × 断面平均流速（m³/s）'],
    storage: ['ダム貯水量 V', '水面下の体積（m³）', '水位からの体積換算はダム固有。'],
    storageRate: [
      'ダム貯水量',
      '対象期の基準貯水容量',
      '貯水率 = 貯水量 ÷ 基準容量 × 100。分母は要確認。',
    ],
    lakeLevel: ['湖の水面', '基準面からの高さ（m）', '6時の水位。貯水量とは異なる。'],
    flareMplus: ['M級以上', 'ピーク ≥ 10⁻⁵ W/m²', '件数の集計対象。放射照度の値・危険度とは別。'],
    flareC: ['C級', '10⁻⁶ ≤ ピーク < 10⁻⁵ W/m²', '件数の集計対象。GOES軟X線0.1–0.8 nm。'],
    flareM: ['M級', '10⁻⁵ ≤ ピーク < 10⁻⁴ W/m²', '件数の集計対象。GOES軟X線0.1–0.8 nm。'],
    flareX: ['X級', 'ピーク ≥ 10⁻⁴ W/m²', '件数の集計対象。GOES軟X線0.1–0.8 nm。'],
    dynamic: ['質量密度 ρ', '流速 v', '太陽風動圧 P = ρv²。陽子のみか全質量かを確認。'],
    tec: ['電波経路', '経路上の電子密度の積分', '1 TECU = 10¹⁶ 電子/m²。鉛直・斜めTECを区別。'],
    stationMax: [
      '利用可能な観測所',
      '日最高値の最大',
      '観測網の極値であって地球の真の極値とは限らない。',
    ],
    stationMin: [
      '利用可能な観測所',
      '日最低値の最小',
      '観測網の極値であって地球の真の極値とは限らない。',
    ],
    gridMax: ['モデル・解析格子', '日最高値の最大', '格子解像度・日界・欠測条件を確認。'],
    gridMin: ['モデル・解析格子', '日最低値の最小', '格子解像度・日界・欠測条件を確認。'],
    gridMean: [
      'モデル・解析格子',
      '面積加重平均',
      '単純な格子平均とは区別。面積重みと日界を確認。',
    ],
    pointMax: ['指定地点の日内値', '日最高気温', '観測所・日界・測定条件を確認。'],
    pointMin: ['指定地点の日内値', '日最低気温', '観測所・日界・測定条件を確認。'],
    pointMean: ['指定地点の日内値', '日平均気温', '平均の定義・時間間隔・日界を確認。'],
  };
  function renderIndicatorScience(panel, kind) {
    panel.dataset.displayType = 'science_reference';
    const [first, second, note] = indicatorScienceDefinitions[kind];
    const add = indicatorConceptSvg(panel, first + '・' + second + 'の模式図');
    const blue = '#638ebb';
    const gold = '#d9a343';
    const line = (d, color = 'currentColor') =>
      add('path', { d, stroke: color, fill: 'none', 'stroke-width': 2 });
    const dot = (cx, cy, r, fill) => add('circle', { cx, cy, r, fill });
    const label = (x, y, value) =>
      add('text', { x, y, fill: 'currentColor', 'font-size': 11, 'text-anchor': 'middle' }, value);
    if (['dew', 'vpd', 'wet', 'range', 'seaRange'].includes(kind)) {
      line('M 45 120 H 235');
      line('M 75 105 V 80 H 205 V 105', blue);
      dot(75, 105, 5, blue);
      dot(205, 105, 5, gold);
      label(140, 69, '差・比較');
      if (kind === 'dew') label(140, 35, '冷却 → 飽和');
      if (kind === 'vpd') label(140, 35, '水蒸気圧の差');
      if (kind === 'wet') label(140, 35, '蒸発冷却');
    } else if (['station', 'seaPressure', 'seaLow', 'seaHigh', 'lakeLevel'].includes(kind)) {
      line('M 20 122 H 260', blue);
      line('M 20 110 L 85 65 L 150 110 L 260 110');
      const level = kind === 'seaLow' ? 105 : kind === 'seaHigh' ? 50 : 70;
      line('M 185 122 V ' + level, gold);
      line('M 165 ' + level + ' H 205', gold);
      label(230, 138, '基準面');
      if (kind === 'station' || kind === 'seaPressure') label(80, 53, '観測点');
    } else if (['rain3', 'rain6', 'sunshine', 'uv'].includes(kind)) {
      const hours = kind === 'rain3' ? 3 : kind === 'rain6' ? 6 : 4;
      for (let i = 0; i < 12; i += 1) {
        const selected = i >= 3 && i < 3 + hours;
        add('rect', {
          x: 20 + i * 20,
          y: 65,
          width: 17,
          height: 35,
          fill: selected ? blue : '#a7afb8',
        });
      }
      label(140, 45, kind === 'rain3' ? '3時間窓' : kind === 'rain6' ? '6時間窓' : '条件該当枠');
      label(140, 127, '時系列の模式図（実際の時刻数ではない）');
    } else if (['sunHorizon', 'moonHorizon', 'transit'].includes(kind)) {
      line('M 20 110 H 260', blue);
      line('M 35 110 Q 140 -15 245 110');
      line('M 140 35 V 125', gold);
      if (kind === 'transit') dot(140, 48, 12, gold);
      else dot(55, kind === 'sunHorizon' ? 122 : 110, 12, gold);
      label(140, 140, kind === 'transit' ? '子午線' : '視地平線');
    } else if (['newMoon', 'fullMoon', 'moonDistance', 'sunDistance'].includes(kind)) {
      dot(140, 75, 15, blue);
      label(140, 105, '地球');
      const isFull = kind === 'fullMoon';
      if (kind !== 'moonDistance') {
        dot(35, 75, 22, gold);
        label(35, 115, '太陽');
      }
      if (kind !== 'sunDistance') {
        const moonX = isFull || kind === 'moonDistance' ? 230 : 88;
        dot(moonX, 75, 9, '#9ca3af');
        label(moonX, 115, '月');
      }
      line(kind === 'moonDistance' ? 'M 158 75 H 218' : 'M 60 75 H 122', blue);
    } else if (kind === 'season') {
      add('circle', { cx: 140, cy: 75, r: 50, fill: 'none', stroke: 'currentColor' });
      for (let i = 0; i < 24; i += 1) {
        const theta = (i * Math.PI) / 12;
        dot(140 + 50 * Math.cos(theta), 75 - 50 * Math.sin(theta), i % 6 === 0 ? 4 : 2, gold);
      }
      label(220, 79, '0°');
      label(140, 15, '90°');
      label(60, 79, '180°');
      label(140, 143, '270°');
    } else if (kind === 'steepness') {
      line('M 20 75 Q 50 15 80 75 T 140 75 T 200 75 T 260 75', blue);
      line('M 50 30 H 170 M 50 25 V 35 M 170 25 V 35', gold);
      label(110, 20, 'L');
      line('M 170 45 H 245 M 230 105 H 245 M 245 45 V 105', gold);
      label(258, 78, 'H');
    } else if (kind === 'inversePressure') {
      line('M 20 90 H 260', blue);
      line('M 20 70 Q 75 65 140 95 T 260 70', blue);
      line('M 140 20 V 60 L 135 53 M 140 60 L 145 53', gold);
      label(140, 15, '気圧');
    } else if (['flow', 'storage', 'storageRate'].includes(kind)) {
      add('path', { d: 'M 25 65 H 170 V 120 H 25 Z', fill: blue, opacity: 0.25 });
      line('M 25 65 H 170 V 120 H 25');
      line('M 25 120 H 255');
      if (kind === 'flow') {
        line('M 55 85 H 225 L 215 78 M 225 85 L 215 92', blue);
        label(140, 50, '流れ・断面');
      } else {
        line('M 170 35 V 120', gold);
        label(95, 95, '貯水体積');
      }
    } else if (kind.startsWith('flare')) {
      const classes = ['C', 'M', 'X'];
      for (const [i, name] of classes.entries()) {
        const selected = kind === 'flareMplus' ? i >= 1 : kind === 'flare' + name;
        add('rect', {
          x: 30 + i * 73,
          y: 63,
          width: 70,
          height: 32,
          fill: selected ? gold : '#a7afb8',
        });
        label(65 + i * 73, 83, name);
      }
      label(30, 113, '10⁻⁶');
      label(103, 113, '10⁻⁵');
      label(176, 113, '10⁻⁴');
      label(140, 140, 'ピーク放射照度 W/m²（対数区分）');
    } else if (kind === 'dynamic' || kind === 'tec') {
      for (let i = 0; i < 8; i += 1) {
        dot(35 + (i % 4) * 60, 45 + Math.floor(i / 4) * 45, 4, blue);
      }
      line('M 20 72 H 260 L 250 65 M 260 72 L 250 79', gold);
      label(140, 130, kind === 'tec' ? '電子密度の経路積分' : '粒子密度と流速');
    } else if (kind.startsWith('grid') || kind.startsWith('station')) {
      for (let i = 0; i < 12; i += 1) {
        const x = 48 + (i % 4) * 60;
        const y = 42 + Math.floor(i / 4) * 34;
        const chosen = kind.endsWith('Max') ? i === 5 : kind.endsWith('Min') ? i === 9 : true;
        if (kind.startsWith('grid')) {
          add('rect', {
            x: x - 21,
            y: y - 12,
            width: 42,
            height: 24,
            fill: chosen ? blue : '#a7afb8',
            opacity: 0.8,
          });
        } else {
          dot(x, y, chosen ? 8 : 4, chosen ? gold : blue);
        }
      }
      label(140, 145, kind.endsWith('Mean') ? '面積加重' : '選択集合の極値');
    } else {
      line('M 20 120 H 260 M 20 15 V 120');
      line('M 20 95 L 80 45 L 140 65 L 200 105 L 260 80', blue);
      if (kind.endsWith('Max')) dot(80, 45, 5, gold);
      else if (kind.endsWith('Min')) dot(200, 105, 5, gold);
      else line('M 20 76 H 260', gold);
      label(140, 140, '同一地点の時間系列（模式）');
    }
    const flow = E('div', null, 'official-flow');
    flow.append(E('span', first), E('span', second));
    panel.append(flow, E('small', note + ' 図は説明用で、実測・予測値ではない。', 'official-meta'));
  }
  const indicatorProcessRefs = {
    'WX.03': ['normal', '気温', '対応する日・月の平年値'],
    'WX.19': ['normal', '降水量', '対応期間の平年値'],
    'WX.22': ['normal', '降雪量', '対応期間の平年値'],
    'WX.23': ['normal', '積雪深', '対応期間の平年値'],
    'WX.17': ['gust', '瞬間風速・突風', '10分平均風速とは別'],
    'WX.62': ['gust', '瞬間風速の集計値', '10分平均風速とは別'],
    'WX.38': ['evapo', '地表からの蒸発＋植物の蒸散', '実際の水分供給に依存'],
    'WX.39': ['evapo', '基準面の蒸発散 ET₀', '十分な水分のある基準面'],
    'WX.04': ['mean', '時別気温', '正時の観測値・日平均との区別'],
    'WX.11': ['gas', '水蒸気圧 e', '水蒸気の分圧（hPa）'],
    'WX.09': ['gas', '絶対湿度', '水蒸気質量 / 空気体積（g/m³）'],
    'WX.49': ['rain', '大規模降水成分', 'モデルの雲過程'],
    'WX.50': ['rain', '対流性降水成分', 'モデルの対流過程'],
    'UP.24': ['freeze', '0℃高度', '気温鉛直分布との交点'],
    'UP.25': ['cape', 'CAPE', '正の浮力の鉛直積分（J/kg）'],
    'UP.26': ['cin', 'CIN', '負の浮力の積分・絶対量の規約'],
    'UP.27': ['lcl', 'LCL', '持ち上げた気塊が飽和する高さ'],
    'UP.28': ['lfc', 'LFC', '気塊が自由対流を開始する高さ'],
    'UP.29': ['el', 'EL', '正浮力層の上端の平衡高度'],
    'UP.30': ['column', '可降水量', '気柱水蒸気を液体水に換算した深さ'],
    'PWR.06': ['ratio', '需要電力 ÷ 供給力 × 100', '使用率と予備率は別'],
    'PWR.18': ['ratio', '対象再エネ出力 ÷ 対象総出力 × 100', '分母・電源範囲は要照合'],
    'SW.32': ['ratio', '南向きBzの該当時間 ÷ 対象時間 × 100', '有効標本・集計窓の定義は要照合'],
    'SEA.15': ['surface', '海面水温', '海面付近の温度'],
    'SEA.37': ['surface', '海面水温の日最低', 'モデル格子の日内最低'],
    'SEA.38': ['surface', '海面水温の日最高', 'モデル格子の日内最高'],
    'SEA.54': ['surface', '海面水温の日平均', 'モデル格子の日内平均'],
    'SEA.17': ['gas', '海水塩分', '実用塩分と絶対塩分の区別'],
    'SEA.18': ['vector', '海流速度', '水平速度の大きさ'],
    'SEA.39': ['vector', '海流速度の日最大', '速度の最大と最大成分は異なる'],
    'SEA.55': ['vector', '海流速度の日平均', '速度の平均と平均ベクトルは異なる'],
    'SEA.06': ['tidePhase', '潮回り', '新月・満月前後と上弦・下弦前後'],
    'EQ.05': ['eventsMax', '世界最大マグニチュード', '対象イベント集合の最大M'],
    'EQ.06': ['eventsMax', '国内最大マグニチュード', '国内の対象イベント集合の最大M'],
    'EQ.08': ['quakeDepth', '最大規模イベントの深さ', '震源から地表までの鉛直距離'],
    'EQ.09': ['quakeEpicenter', '最大規模イベントの震央', '震源の地表投影'],
    'EQ.22': ['median', '震源深さの中央値', 'M4.5以上の対象集合を深さ順に並べる'],
    'EQ.03': ['events', '国内有感地震数', '震度1以上の観測がある対象地震'],
    'EQ.04': ['events', '近畿有感地震数', '地域条件と震度1以上を照合'],
    'EQ.07': ['intensity', '震度', '0・1・2・3・4・5弱・5強・6弱・6強・7'],
    'EQ.10': ['longPeriod', '長周期地震動階級', '1・2・3・4（通常震度とは別）'],
    'SW.06': ['speed', '太陽風速度', '距離 / 時間（km/s）'],
    'SW.07': ['density', '太陽風密度', '単位体積当たり粒子数'],
    'SW.08': ['thermal', '太陽風温度', '粒子の熱運動に対応する温度'],
    'SW.09': ['vector', '惑星間磁場強度', '磁場ベクトルの大きさ'],
    'SW.21': ['speed', '太陽風速度 早朝平均', '対象窓の速度の平均'],
    'SW.22': ['speed', '太陽風速度 早朝最大', '対象窓の速度の最大'],
    'SW.23': ['density', '陽子密度 早朝平均', '対象窓の粒子数密度の平均'],
    'SW.24': ['density', '陽子密度 早朝最大', '対象窓の粒子数密度の最大'],
    'SW.25': ['thermal', '陽子温度 早朝平均', '対象窓の温度の平均'],
    'SW.27': ['vector', '磁場Bt 早朝平均', '磁場の大きさの平均'],
    'SW.28': ['vector', '磁場Bt 早朝最大', '磁場の大きさの最大'],
    'SW.01': ['sunspot', '太陽黒点数', '黒点・群を用いる指数の定義を確認'],
    'SW.02': ['radio', 'F10.7太陽電波フラックス', '波長10.7cmの電波フラックス'],
    'SW.33': ['sunspot', '黒点総面積', '太陽半球の百万分の一単位'],
    'SW.34': ['sunspot', '新活動領域数', '新規領域の同定・重複排除'],
    'SW.19': ['flux', '電子フラックス', '面積・時間・立体角とエネルギー条件'],
    'AIR.13': ['optical', 'エアロゾル光学的厚さ', '550nm・大気全層の光学量'],
    'AIR.22': ['optical', '光学的厚さの日最大', '同一系列の日内最大'],
    'AIR.24': ['gas', 'CO₂モデル混合比', 'ppm：百万分率'],
    'AIR.25': ['gas', 'CH₄モデル質量濃度', 'μg/m³：単位体積当たり質量'],
    'FIN.07': ['fx', '1 USD', 'JPY（円/USD）'],
    'FIN.08': ['fx', '1 EUR', 'JPY（円/EUR）'],
    'FIN.09': ['fx', '1 EUR', 'USD（USD/EUR）'],
    'FIN.10': ['fx', '1 GBP', 'JPY（円/GBP）'],
    'FIN.11': ['bond', '残存期間10年', '年率利回り（%）'],
    'FIN.14': ['commodity', 'WTI原油', 'USD / バレル'],
    'FIN.15': ['commodity', 'ブレント原油', 'USD / バレル'],
    'FIN.16': ['commodity', 'Henry Hub天然ガス', 'USD / MMBtu'],
    'IND.07': ['transport', '航空貨物重量 × 輸送距離', '百万トンkm'],
    'IND.08': ['container', '20フィートコンテナ相当', '1 TEU、40フィート相当は2 TEU'],
    'IND.09': ['rail', '鉄道路線延長', '複線の線路総延長とは別'],
    'IND.10': ['transport', '鉄道旅客人数 × 輸送距離', '百万人km'],
    'IND.11': ['transport', '鉄道貨物重量 × 輸送距離', '百万トンkm'],
    'SOC.39': ['ratio', '結核の推定新規・再発症例 ÷ 人口 × 100,000', '人口10万人当たり'],
    'SOC.44': ['ratio', '純アルコール消費量 ÷ 15歳以上人口', 'L/人・推計定義を確認'],
    'SOC.46': ['ratio', '自殺死亡の推計率', '人口10万人当たり・年齢標準化の定義を確認'],
    'ENV.05': ['co2e', 'CH₄排出量 × GWP', 'Mt CO₂e、AR5・LULUCF除外'],
    'ENV.06': ['co2e', 'N₂O排出量 × GWP', 'Mt CO₂e、AR5・LULUCF除外'],
    'WAT.11': ['water', '国内再生可能淡水資源量', '年間の十億m³'],
    'RIV.16': ['water', '全国年間淡水取水量', '年間の十億m³、個別河川流量ではない'],
    'RIV.04': ['basin', '日吉ダム流域平均日雨量', '流域の面積平均'],
    'RIV.05': ['basin', '桂川上流・京北の日降水量', '観測局の地点雨量'],
    'RIV.11': ['surface', '淀川水温（枚方大橋）', '採水地点・時刻の水温'],
  };
  function renderIndicatorProcess(panel, definition) {
    panel.dataset.displayType = 'process_reference';
    const [kind, name, detail] = definition;
    const add = indicatorConceptSvg(panel, name + '・' + detail + 'の模式図');
    const blue = '#638ebb';
    const gold = '#d9a343';
    const line = (d, color = 'currentColor') =>
      add('path', { d, stroke: color, fill: 'none', 'stroke-width': 2 });
    const dot = (cx, cy, r, fill) => add('circle', { cx, cy, r, fill });
    const label = (x, y, value) =>
      add('text', { x, y, fill: 'currentColor', 'font-size': 11, 'text-anchor': 'middle' }, value);
    const rect = (x, y, width, height, fill) =>
      add('rect', { x, y, width, height, fill, opacity: 0.7 });
    if (kind === 'normal') {
      for (let i = 0; i < 30; i += 1) {
        rect(14 + i * 8.4, 58, 6, 22, blue);
      }
      label(30, 45, '1991');
      label(249, 45, '2020');
      line('M 14 94 H 264');
      label(140, 112, '30年間の基準期間');
    } else if (kind === 'gust' || kind === 'mean') {
      line('M 25 15 V 125 H 260');
      line('M 25 94 L 60 80 L 95 92 L 130 38 L 165 83 L 200 75 L 260 93', blue);
      line('M 25 80 H 260', gold);
      label(215, 68, '平均の例');
      label(130, 25, '時系列値の例');
      label(236, 140, '時間');
    } else if (kind === 'evapo') {
      rect(25, 99, 230, 20, '#8b765e');
      line('M 140 99 V 42 M 140 73 L 108 54 M 140 65 L 170 45', '#559969');
      line('M 62 95 V 40 L 56 49 M 62 40 L 68 49', blue);
      line('M 190 68 V 20 L 184 29 M 190 20 L 196 29', blue);
      label(62, 27, '蒸発');
      label(206, 15, '蒸散');
    } else if (kind === 'rain') {
      line('M 25 112 H 255');
      add('ellipse', { cx: 140, cy: 42, rx: 85, ry: 22, fill: '#a7afb8' });
      for (let i = 0; i < 7; i += 1) {
        line('M ' + (65 + i * 25) + ' 70 l -7 30', blue);
      }
      if (name.includes('対流')) line('M 140 110 V 35 L 135 44 M 140 35 L 145 44', gold);
      label(140, 140, 'モデル降水成分');
    } else if (kind === 'freeze') {
      line('M 140 12 V 126 M 35 126 H 255');
      line('M 210 126 L 140 74 L 75 15', blue);
      dot(140, 74, 5, gold);
      label(140, 140, '0℃');
      label(199, 68, '交差高度');
    } else if (kind === 'cape' || kind === 'cin' || kind === 'lfc' || kind === 'el') {
      line('M 140 15 V 128 M 30 128 H 250');
      const buoyancy = 'M 112 125 Q 90 104 140 86 Q 220 60 140 24';
      if (kind === 'cape') {
        add('path', { d: 'M 140 86 Q 220 60 140 24 Z', fill: gold, opacity: 0.35 });
      }
      if (kind === 'cin') {
        add('path', { d: 'M 140 125 H 112 Q 90 104 140 86 Z', fill: blue, opacity: 0.35 });
      }
      line(buoyancy, blue);
      dot(140, kind === 'el' ? 24 : 86, 4, gold);
      label(175, 23, 'EL');
      label(175, 90, 'LFC');
      label(30, 20, '高度 z');
      label(56, 140, '負浮力 B');
      label(214, 140, '正浮力 B');
    } else if (kind === 'lcl') {
      line('M 90 120 L 140 40 L 205 40');
      line('M 140 40 H 250', blue);
      dot(140, 40, 6, gold);
      label(177, 28, '飽和');
      label(90, 138, '持ち上げ');
    } else if (kind === 'column' || kind === 'optical') {
      rect(100, 20, 80, 105, '#c4dbe8');
      for (let i = 0; i < 9; i += 1) {
        dot(115 + (i % 3) * 25, 35 + Math.floor(i / 3) * 30, 4, blue);
      }
      line('M 140 15 V 132', gold);
      label(140, 145, kind === 'column' ? '気柱の積分' : '光路の積分');
    } else if (kind === 'surface' || kind === 'water' || kind === 'basin') {
      rect(20, 72, 240, 48, blue);
      line('M 20 72 H 260', blue);
      if (kind === 'surface') {
        dot(140, 77, 6, gold);
        label(140, 58, '対象水面・採水点');
      } else if (kind === 'basin') {
        line('M 20 72 L 80 27 L 140 72 L 200 27 L 260 72');
        label(140, 18, '地点・流域の区別');
      } else {
        label(140, 100, '対象期間の水量');
      }
    } else if (kind === 'vector' || kind === 'speed') {
      line('M 42 118 H 245 M 42 118 V 20');
      line('M 42 118 L 212 42 L 198 42 M 212 42 L 202 55', blue);
      line('M 212 42 V 118 H 42', gold);
      label(145, 65, '大きさ');
      label(140, 139, '成分と大きさを区別');
    } else if (kind === 'tidePhase') {
      dot(25, 75, 17, gold);
      dot(140, 75, 12, blue);
      for (const [x, y] of [
        [95, 75],
        [185, 75],
        [140, 30],
        [140, 120],
      ]) {
        dot(x, y, 7, '#a7afb8');
      }
      label(140, 145, '朔・望と上弦・下弦の方向');
    } else if (kind === 'quakeDepth' || kind === 'quakeEpicenter') {
      line('M 15 40 H 265');
      line('M 140 40 V 112', blue);
      dot(140, 40, 5, gold);
      dot(140, 112, 6, blue);
      label(185, 32, '震央');
      label(185, 115, '震源');
      label(100, 78, '深さ');
    } else if (kind === 'intensity' || kind === 'longPeriod') {
      const levels =
        kind === 'intensity'
          ? ['0', '1', '2', '3', '4', '5弱', '5強', '6弱', '6強', '7']
          : ['1', '2', '3', '4'];
      const width = 240 / levels.length;
      for (const [i, level] of levels.entries()) {
        rect(20 + i * width, 58, width - 2, 34, blue);
        label(20 + (i + 0.5) * width, 109, level);
      }
      label(140, 39, '公式の順序尺度・自動判定なし');
    } else if (kind === 'events' || kind === 'eventsMax' || kind === 'median') {
      for (let i = 0; i < 7; i += 1) {
        const selected = kind === 'eventsMax' ? i === 6 : kind === 'median' ? i === 3 : true;
        dot(25 + i * 38, 75, selected ? 8 : 5, selected ? gold : blue);
      }
      label(
        140,
        45,
        kind === 'median' ? '順序の中央' : kind === 'eventsMax' ? '最大' : '対象事象を数える',
      );
      const order = kind === 'events' ? '対象事象の集合' : '値の昇順（模式図）';
      label(140, 115, order);
    } else if (kind === 'sunspot' || kind === 'radio') {
      dot(125, 75, 53, gold);
      if (kind === 'sunspot') {
        dot(103, 55, 6, '#5f5143');
        dot(148, 91, 8, '#5f5143');
        dot(157, 66, 4, '#5f5143');
      } else {
        line('M 180 75 Q 198 45 216 75 T 252 75', blue);
      }
      label(140, 145, kind === 'radio' ? '電波観測' : '太陽面の模式図');
    } else if (kind === 'density' || kind === 'thermal' || kind === 'gas' || kind === 'flux') {
      line('M 45 30 H 235 V 120 H 45 Z');
      for (let i = 0; i < 12; i += 1) {
        const x = 65 + (i % 4) * 48;
        const y = 45 + Math.floor(i / 4) * 29;
        dot(x, y, 4, blue);
        if (kind === 'thermal') line('M ' + x + ' ' + y + ' l 11 -7', gold);
      }
      if (kind === 'flux') line('M 15 75 H 260 L 250 69 M 260 75 L 250 81', gold);
      label(140, 140, kind === 'thermal' ? '熱運動' : '対象粒子・体積');
    } else if (kind === 'rail' || kind === 'transport' || kind === 'container') {
      if (kind === 'container') {
        rect(25, 45, 70, 36, blue);
        rect(120, 45, 140, 36, gold);
        label(60, 104, '1 TEU');
        label(190, 104, '2 TEU');
      } else {
        line('M 30 90 H 250', blue);
        dot(30, 90, 6, gold);
        dot(250, 90, 6, gold);
        label(140, 73, '輸送・路線距離');
        label(140, 112, kind === 'rail' ? '路線延長' : '人数・重量 × 距離');
      }
    } else if (kind === 'bond') {
      line('M 30 76 H 250', blue);
      dot(30, 76, 5, gold);
      dot(250, 76, 5, gold);
      label(30, 100, '現在');
      label(250, 100, '10年');
      label(140, 55, '残存期間');
    } else if (kind === 'fx' || kind === 'commodity' || kind === 'co2e' || kind === 'ratio') {
      const left =
        kind === 'fx'
          ? '基準通貨'
          : kind === 'co2e'
            ? '排出質量'
            : kind === 'ratio'
              ? '分子'
              : '商品単位';
      const right =
        kind === 'fx'
          ? '相手通貨'
          : kind === 'co2e'
            ? 'CO₂換算量'
            : kind === 'ratio'
              ? '分母'
              : '価格';
      rect(20, 50, 95, 40, blue);
      rect(165, 50, 95, 40, gold);
      label(67, 74, left);
      label(212, 74, right);
      line('M 119 70 H 160 L 153 64 M 160 70 L 153 76');
    }
    const flow = E('div', null, 'official-flow');
    flow.append(E('span', name), E('span', detail));
    panel.append(flow, E('small', '定義・集計の模式図。実測・予測値ではない。', 'official-meta'));
  }
  const indicatorFinalRefs = {
    'EQ.14': [
      'alert',
      '噴火警戒レベル',
      '1・2・3・4・5',
      '火山ごとの公式発表。レベルを観測値から推定しない。',
    ],
    'AIR.11': [
      'sample',
      '非メタン炭化水素',
      '6時→9時',
      '3時間平均の指針。ppmCと他の濃度単位を区別。',
    ],
    'SEA.20': [
      'waterTest',
      '溶存酸素 DO',
      '水中の酸素濃度 mg/L',
      '水域類型・測定層により基準が異なる。',
    ],
    'SOC.47': [
      'target',
      '非感染性疾患の早期死亡',
      '基準年→2030年',
      '3分の1削減目標。対象年齢・死因・基準年を確認。',
    ],
    'BIO.01': ['tree', '開花', '5～6輪の開花', '標本木の初該当日。'],
    'BIO.02': ['tree', '満開', '約80%以上の花が開花', '標本木の初該当日。'],
    'BIO.03': ['tree', '黄葉', '葉の大部分が黄色', '標本木の観測日。'],
    'BIO.04': ['tree', '紅葉', '葉の大部分が紅色', '標本木の観測日。'],
    'BIO.05': ['tree', '落葉', '約80%の葉が落葉', '標本木の観測日。'],
    'SOC.16': ['people', '人口', '年央人口', '対象地域の居住者の推計。'],
    'SOC.18': [
      'life',
      '合計特殊出生率',
      '年齢別出生率の合計',
      '当該年の出生率が継続する仮定の指標。',
    ],
    'SOC.19': ['life', '平均寿命', '出生時→生涯', '当該年の年齢別死亡率を仮定する生命表指標。'],
    'AGR.13': ['field', '穀物収穫面積', 'ha', '収穫面積と耕地面積は異なる。'],
    'IND.06': ['travel', '航空旅客数', '輸送した旅客数', '路線距離との積ではない。'],
    'SCI.03': ['document', '居住者特許出願', '出願件数', '登録件数とは異なる。'],
    'SCI.04': ['document', '非居住者特許出願', '出願件数', '登録件数とは異なる。'],
    'SCI.05': ['document', '居住者意匠出願', '意匠数', '出願書類数と意匠数は異なり得る。'],
    'SCI.06': ['document', '非居住者意匠出願', '意匠数', '出願書類数と意匠数は異なり得る。'],
    'SCI.07': ['document', '科学技術論文', '対象誌の掲載記事数', '収録範囲・年を確認。'],
    'AGR.10': ['field', '穀物生産量', '収穫重量 t', '面積・単収とは別の量。'],
    'AGR.11': ['fish', '漁獲生産', '捕獲による生産量 t', '養殖生産とは区別。'],
    'AGR.12': ['fish', '養殖生産', '養殖による生産量 t', '漁獲生産とは区別。'],
    'FIN.37': ['economy', '名目GDP', '国内の付加価値', '当年価格・米ドル。実質GDPではない。'],
    'FIN.39': ['economy', '外貨準備等', '金を含む準備資産', '残高と期間中の増減を区別。'],
    'FIN.41': ['economy', 'GNI', 'GDP＋海外との純第一次所得', '当年価格・米ドル。'],
    'TRD.01': ['trade', '商品輸出', '国内→海外', 'サービス輸出を含むとは限らない。'],
    'TRD.02': ['trade', '商品輸入', '海外→国内', 'サービス輸入を含むとは限らない。'],
    'IND.12': ['travel', '航空便出発数', '登録航空会社の出発回数', '旅客人数ではない。'],
    'ENV.07': ['species', '絶滅危惧鳥類', '対象種数', '個体数と区別。'],
    'ENV.08': ['species', '絶滅危惧哺乳類', '対象種数', '個体数と区別。'],
    'ENV.09': ['species', '絶滅危惧魚類', '対象種数', '個体数と区別。'],
    'EDU.05': ['people', '初等教育教員数', '教員人数', '児童数・教員当たり児童数とは異なる。'],
    'PWR.19': [
      'market',
      'JEPX関西エリア価格',
      '関西エリアの約定価格',
      '対象コマ・単位・日集計方法を確認。',
    ],
    'PWR.20': ['market', 'JEPXシステム価格', 'システムプライス', 'エリア価格と区別。'],
    'WX.34': ['comfort', '体感温度', '気温・湿度・風・日射', 'モデルの推定値。実測気温と異なる。'],
    'WX.53': ['comfort', '体感温度 日最低', '日内の推定値の最低', '集計期間・モデル式を確認。'],
    'WX.54': ['comfort', '体感温度 日最高', '日内の推定値の最高', '集計期間・モデル式を確認。'],
    'WX.35': ['weather', 'WMO天気コード', '天気分類', '順序尺度や危険度として扱わない。'],
    'FIN.01': ['index', '日経平均', '選定225銘柄の株価平均型指数', '算出方法・除数を確認。'],
    'FIN.22': [
      'indexChange',
      '日経平均前営業日比',
      '当日と前営業日の差',
      'ポイント差と変化率を区別。',
    ],
    'FIN.02': ['index', 'TOPIX', '市場ベンチマーク', '対象銘柄・算出法を確認。'],
    'FIN.03': ['index', '東証グロース250指数', '対象銘柄の指数', '基準時点・算出法を確認。'],
    'FIN.13': ['index', 'VIX', '予想変動性の指数', '方向の予測・実現変動率とは異なる。'],
    'AIR.05': ['particle', '一酸化窒素 NO', 'NOの濃度', 'NO₂・NOxと区別。'],
    'AIR.27': ['particle', 'ダストモデル濃度', '日最大の質量濃度', '粒径・高度・モデルを確認。'],
    'EQ.11': [
      'alert',
      '津波情報',
      '警報・注意報・観測情報',
      '発表区分と実測値を区別。公式情報を優先。',
    ],
    'EQ.12': ['alert', '噴火情報', '火山観測報など', '公式発表の内容と時刻を確認。'],
    'EQ.13': ['volcano', '火山性地震数', '対象火山の観測事象数', '件数のみで噴火を予測しない。'],
    'EQ.15': ['rotation', '地球自転 LOD', '一日の長さ・基準との差', 'ms表示の参照値・符号を確認。'],
    'AST.29': ['sky', '惑星可視情報', '観測地点・時刻・地平線', '明るさ・離角・天候などにも依存。'],
    'SW.38': ['flareArea', '光学フレア S級', 'Hα重要度の面積区分', 'X線C/M/X級とは別。'],
    'SW.39': ['flareArea', '光学フレア 1級', 'Hα重要度の面積区分', 'X線C/M/X級とは別。'],
    'SW.40': ['flareArea', '光学フレア 2級', 'Hα重要度の面積区分', 'X線C/M/X級とは別。'],
    'SW.41': ['flareArea', '光学フレア 3級', 'Hα重要度の面積区分', 'X線C/M/X級とは別。'],
    'SOC.01': ['sentinel', 'インフルエンザ', '週単位の定点報告', '全数把握ではない。'],
    'SOC.02': ['sentinel', '新型コロナ', '週単位の定点報告', '全数把握ではない。'],
    'SOC.03': ['sentinel', '感染性胃腸炎', '週単位の定点報告', '全数把握ではない。'],
    'SOC.04': ['event', '熱中症救急搬送', '搬送人員', '発症者全体の人数ではない。'],
    'SOC.05': ['event', '食中毒発表', '事件・患者の統計', '件数と患者数を区別。'],
    'SOC.06': ['event', '交通事故公表', '死傷を伴う道路交通事故', '公表条件と事象重複を確認。'],
    'SOC.07': ['event', '火災公表', '火災の公表統計', '件数と被害規模は別。'],
    'FIN.04': ['index', 'NYダウ', '代表的30銘柄の株価加重指数', '時価総額加重指数とは別。'],
    'FIN.05': ['index', 'NASDAQ総合', 'NASDAQ上場株式の総合指数', '対象銘柄と算出法を確認。'],
    'FIN.06': ['index', 'S&P500', '米国大型株の代表指数', '対象銘柄と算出法を確認。'],
    'AST.30': ['sky', '流星群活動予定', '活動期間・極大時期', '観測地・月明かり・天候を確認。'],
    'AIR.06': [
      'particle',
      '窒素酸化物 NOx',
      'NO・NO₂などの対象成分',
      '原典の合算方法・単位を確認。',
    ],
    'AIR.12': ['particle', '黄砂濃度', '地表付近の解析・予測濃度', 'ライダー消散係数とは別。'],
    'AIR.15': [
      'radiation',
      '空間放射線量率',
      '測定器・時間当たりの線量',
      '測定高さ・単位・平均条件を確認。',
    ],
    'RIV.12': ['waterTest', '濁度', '水中粒子による光学的濁り', '測定法と単位を確認。'],
    'RIV.14': [
      'conductivity',
      '電気伝導率',
      '電極間の電気伝導',
      '温度補償・セル定数・単位を確認。',
    ],
    'FIN.17': ['metal', '金価格', '国際ベンチマーク', '通貨・重量単位・現物/先物を確認。'],
    'FIN.18': ['metal', '銀価格', '国際ベンチマーク', '通貨・重量単位・現物/先物を確認。'],
    'FIN.19': ['metal', '銅価格', '金属価格ベンチマーク', '現金価格・先物・重量単位を確認。'],
    'FIN.24': ['calendar', '経済指標発表予定', '予定日時', '実際の発表・対象期間と区別。'],
    'FIN.25': ['calendar', '経済指標発表値', '発表日時・対象期間', '改定値・速報値を区別。'],
    'BIO.06': ['pollen', 'スギ花粉', '対象樹種の花粉', '捕集法・単位・地点を確認。'],
    'BIO.07': ['pollen', 'ヒノキ花粉', '対象樹種の花粉', '捕集法・単位・地点を確認。'],
    'BIO.10': ['frost', '霜観測', '表面の氷晶', '気温が氷点下であることと区別。'],
    'BIO.11': ['species', 'セミ初鳴', '対象種の初鳴日', '観測地・継続観測の有無を確認。'],
    'BIO.12': ['species', '渡り鳥観察', '対象種・観察日時', '調査努力量・観察条件を確認。'],
    'BIO.13': ['species', '野鳥種数', '確認された異なる種の数', '個体数と区別。'],
    'BIO.14': ['species', '昆虫観察', '対象種・観察日時', '調査範囲・同定を確認。'],
    'SOC.08': ['network', '停電情報', '配電設備・供給先', '公表範囲と復旧・更新を確認。'],
    'SOC.09': ['network', '断水情報', '配水設備・供給先', '計画断水と突発断水を区別。'],
    'SOC.10': ['network', '鉄道運行障害', '路線・運行情報', '対象事業者と公表条件を確認。'],
    'SOC.12': ['document', '大阪市行政発表', '公表資料件数', '更新と新規発表を区別。'],
    'SOC.13': ['document', '吹田市行政発表', '公表資料件数', '更新と新規発表を区別。'],
    'SOC.15': ['calendar', '法令公布・施行', '公布日→施行日', '同日とは限らない。個別法令を確認。'],
    'AST.28': ['calendar', '七十二候', '伝統暦の季節区分', '実際の生物季節観測とは別。'],
    'FIN.20': [
      'market',
      'ビットコイン円',
      'BTC/JPYの取引所価格',
      '現物・CFD・時刻・取引所を確認。',
    ],
    'FIN.21': [
      'market',
      'イーサリアム円',
      'ETH/JPYの取引所価格',
      '現物・CFD・時刻・取引所を確認。',
    ],
    'BIO.08': [
      'degreeDays',
      '積算気温',
      '対象日の日平均気温の積算',
      '起算日・負温度の扱いを確認。',
    ],
    'BIO.09': [
      'degreeDays',
      '有効積算温度',
      '発育零点を差し引く積算',
      '種・発育段階・上限・積算規約を確認。',
    ],
    'SOC.11': ['travel', '航空運航障害', '対象便の遅延・欠航等', '航空会社の情報・時刻を確認。'],
    'SOC.14': ['document', '科学技術ニュース', '対象媒体の記事', '研究成果全体の件数ではない。'],
    'BIO.15': [
      'memo',
      '季節観察メモ',
      '日時・場所・対象・内容・記録者',
      '本人の一次記録。未記録は欠測。公式統計ではない。',
    ],
  };
  function renderIndicatorFinal(panel, definition) {
    const [kind, name, subject, note] = definition;
    panel.dataset.displayType = kind === 'memo' ? 'personal_observation' : 'specific_reference';
    const add = indicatorConceptSvg(panel, name + 'の定義模式図');
    const blue = '#638ebb';
    const gold = '#d9a343';
    const green = '#659d75';
    const line = (d, color = 'currentColor') =>
      add('path', { d, stroke: color, fill: 'none', 'stroke-width': 2 });
    const dot = (cx, cy, r, fill) => add('circle', { cx, cy, r, fill });
    const label = (x, y, value) =>
      add('text', { x, y, fill: 'currentColor', 'font-size': 11, 'text-anchor': 'middle' }, value);
    const rect = (x, y, width, height, fill) =>
      add('rect', { x, y, width, height, fill, opacity: 0.7 });
    const arrow = (x, y) => line('M ' + x + ' ' + y + ' h 40 l -7 -6 m 7 6 l -7 6', blue);
    if (kind === 'tree' || kind === 'pollen' || kind === 'field') {
      line('M 140 125 V 40 M 140 85 L 75 50 M 140 80 L 205 45', green);
      const fall = name === '落葉';
      const bloom = name === '開花' || name === '満開';
      const color =
        name === '紅葉' ? '#c97862' : name === '黄葉' ? gold : bloom ? '#d59ab4' : green;
      for (let i = 0; i < 10; i += 1) {
        const x = 70 + (i % 5) * 35;
        const y = fall && i < 8 ? 118 - (i % 2) * 12 : 40 + Math.floor(i / 5) * 25;
        const fill = name === '開花' && i >= 5 ? green : color;
        dot(x, y, 8, fill);
      }
      if (bloom || fall) label(140, 15, '状態の模式図・個数判定不可');
      if (kind === 'pollen') {
        for (let i = 0; i < 7; i += 1) dot(35 + i * 35, 110, 2, gold);
      }
      label(140, 144, '対象植物・観察条件');
    } else if (kind === 'species' && /鳥類|渡り鳥|野鳥/.test(name)) {
      for (const x of [65, 140, 215]) {
        line('M ' + (x - 26) + ' 64 Q ' + (x - 14) + ' 43 ' + x + ' 69', blue);
        line('M ' + x + ' 69 Q ' + (x + 14) + ' 43 ' + (x + 26) + ' 64', blue);
        dot(x, 69, 3, gold);
      }
      label(140, 115, '鳥類・観察対象種');
    } else if (kind === 'species' && name.includes('哺乳類')) {
      for (const x of [65, 140, 215]) {
        add('ellipse', { cx: x, cy: 72, rx: 20, ry: 11, fill: green });
        dot(x + 21, 65, 8, green);
        line('M ' + (x - 12) + ' 81 v 18 m 24 -18 v 18', green);
      }
      label(140, 115, '哺乳類・対象種');
    } else if (kind === 'species' && /セミ|昆虫/.test(name)) {
      add('ellipse', { cx: 140, cy: 77, rx: 10, ry: 31, fill: green });
      add('ellipse', { cx: 115, cy: 78, rx: 22, ry: 10, fill: blue, opacity: 0.5 });
      add('ellipse', { cx: 165, cy: 78, rx: 22, ry: 10, fill: blue, opacity: 0.5 });
      dot(140, 40, 8, green);
      line('M 136 34 l -9 -12 m 17 12 l 9 -12', green);
      for (const y of [63, 77, 91]) {
        line('M 130 ' + y + ' l -17 12 m 37 -12 l 17 12', green);
      }
      label(140, 135, '昆虫・観察対象');
    } else if (kind === 'fish' || kind === 'species') {
      for (let i = 0; i < 3; i += 1) {
        const x = 45 + i * 95;
        add('ellipse', { cx: x, cy: 70, rx: 22, ry: 12, fill: blue });
        line('M ' + (x + 20) + ' 70 l 13 -11 v 22 z', blue);
      }
      label(140, 115, kind === 'fish' ? '生産対象・重量' : '種と個体数を区別');
    } else if (kind === 'people' || kind === 'sentinel' || kind === 'life') {
      for (let i = 0; i < 5; i += 1) {
        const x = 40 + i * 50;
        dot(x, 48, 7, blue);
        line('M ' + x + ' 56 v 28 m -10 -18 h 20 m -10 18 l -8 15 m 8 -15 l 8 15');
      }
      if (kind === 'sentinel') {
        line('M 15 20 H 115 V 108 H 15 Z', gold);
        label(140, 132, '対象定点・週集計');
      } else {
        label(140, 132, kind === 'life' ? '年齢別率に基づく推計' : '対象集団');
      }
    } else if (kind === 'alert' || kind === 'event' || kind === 'document' || kind === 'memo') {
      for (let i = 0; i < 3; i += 1) {
        const x = 25 + i * 90;
        line('M ' + x + ' 28 h 50 v 80 h -50 z');
        line('M ' + (x + 8) + ' 48 h 34 m -34 13 h 34 m -34 13 h 25', blue);
      }
      if (name === '噴火警戒レベル') {
        label(140, 126, '1 → 2 → 3 → 4 → 5（公式発表）');
      } else if (kind === 'memo') {
        label(140, 126, '日時・場所 → 観察対象 → 記録');
      } else {
        label(140, 126, '対象資料・事象・公表条件');
      }
    } else if (kind === 'sample' || kind === 'calendar') {
      line('M 25 70 H 255');
      for (let i = 0; i < 4; i += 1) dot(35 + i * 70, 70, 5, blue);
      if (kind === 'sample') {
        line('M 35 47 H 245', gold);
        label(35, 99, '6時');
        label(245, 99, '9時');
        label(140, 36, '3時間平均');
      } else {
        label(35, 99, '対象期間');
        label(245, 99, '公表・予定等');
        label(140, 36, '時刻の定義を区別');
      }
    } else if (kind === 'waterTest' || kind === 'conductivity' || kind === 'particle') {
      line('M 55 30 V 120 H 225 V 30');
      if (kind !== 'particle') rect(56, 65, 168, 54, blue);
      for (let i = 0; i < 8; i += 1) {
        dot(75 + (i % 4) * 42, 76 + Math.floor(i / 4) * 24, 3, gold);
      }
      if (kind === 'conductivity') {
        line('M 95 20 V 95 M 185 20 V 95', green);
        line('M 95 20 H 185', green);
      }
      label(140, 141, '測定対象・単位');
    } else if (kind === 'target') {
      rect(35, 28, 65, 90, blue);
      rect(180, 58, 65, 60, green);
      label(67, 21, '基準');
      label(212, 50, '目標');
      label(140, 140, '3分の1削減の模式比（実績値ではない）');
    } else if (kind === 'economy' || kind === 'trade' || kind === 'market' || kind === 'metal') {
      rect(25, 42, 95, 58, blue);
      rect(165, 42, 90, 58, gold);
      if (name === '商品輸入') line('M 160 72 H 125 l 7 -6 m -7 6 l 7 6', blue);
      else arrow(122, 72);
      label(72, 76, kind === 'trade' ? '国内' : '対象');
      label(210, 76, kind === 'trade' ? '海外' : '金額');
      label(140, 128, '対象範囲・価格単位');
    } else if (kind === 'index' || kind === 'indexChange') {
      line('M 28 20 V 120 H 255');
      line('M 28 95 L 80 65 L 130 84 L 185 43 L 255 56', blue);
      if (kind === 'indexChange') {
        dot(185, 43, 5, gold);
        dot(255, 56, 5, gold);
        line('M 185 43 H 265 V 56', gold);
      }
      label(140, 140, '指数の模式系列（実際の値ではない）');
    } else if (kind === 'comfort' || kind === 'weather') {
      dot(55, 38, 16, gold);
      add('ellipse', { cx: 145, cy: 62, rx: 45, ry: 20, fill: '#a7afb8' });
      line('M 30 96 H 105 M 30 108 H 85', blue);
      line('M 195 85 v 30 m 15 -30 v 30 m 15 -30 v 30', blue);
      label(140, 140, kind === 'comfort' ? '気象要素による体感推定' : '天気の分類例');
    } else if (kind === 'volcano') {
      line('M 25 120 L 115 35 L 165 35 L 255 120');
      line('M 140 110 V 50', gold);
      dot(140, 110, 6, blue);
      label(140, 140, '観測事象の集計');
    } else if (kind === 'rotation' || kind === 'sky' || kind === 'flareArea') {
      dot(140, 67, 48, kind === 'flareArea' ? gold : blue);
      if (kind === 'flareArea') {
        const size = name.includes('S級')
          ? 3
          : name.includes('1級')
            ? 6
            : name.includes('2級')
              ? 10
              : 15;
        dot(155, 75, size, '#c67559');
        label(140, 137, 'Hαの発光領域（縮尺・判定不可）');
      } else if (kind === 'rotation') {
        line('M 65 67 Q 140 20 215 67 Q 140 115 65 67', gold);
        label(140, 137, '自転周期と基準');
      } else {
        line('M 20 115 H 260');
        dot(222, 28, 5, gold);
        label(140, 137, '観測地点・時刻・地平線');
      }
    } else if (kind === 'radiation') {
      dot(55, 70, 12, gold);
      rect(205, 48, 48, 45, blue);
      for (let i = 0; i < 3; i += 1) arrow(85 + i * 39, 70);
      label(140, 128, '線量率測定の模式図');
    } else if (kind === 'frost') {
      line('M 20 112 H 260', blue);
      for (let i = 0; i < 5; i += 1) {
        const x = 45 + i * 45;
        line('M ' + x + ' 105 v -25 m -12 6 l 24 13 m -24 0 l 24 -13', blue);
      }
      label(140, 140, '表面の氷晶');
    } else if (kind === 'degreeDays') {
      line('M 20 25 V 120 H 260');
      line('M 20 95 H 260', gold);
      for (let i = 0; i < 6; i += 1) {
        rect(28 + i * 38, 58 - (i % 3) * 10, 25, 37 + (i % 3) * 10, blue);
      }
      label(140, 140, '日ごとの積算対象（基準は要確認）');
    } else if (kind === 'travel' || kind === 'network') {
      line('M 30 70 H 250 M 140 70 V 112', blue);
      for (const x of [30, 140, 250]) dot(x, 70, 9, gold);
      dot(140, 112, 7, blue);
      label(140, 40, kind === 'travel' ? '対象便・輸送区間' : '供給・運行の対象範囲');
    }
    const flow = E('div', null, 'official-flow');
    flow.append(E('span', name), E('span', subject));
    panel.append(flow, E('small', note + ' 図は説明用で実測値ではない。', 'official-meta'));
  }
  function indicatorDeviationPosition(value) {
    if (!Number.isFinite(value)) return null;
    const span = Math.max(1, Math.abs(value));
    return { span, position: 50 + (value / span) * 50 };
  }
  function renderIndicatorComparison(panel, c, rec, definition) {
    panel.dataset.displayType = definition.policy ? 'policy_target' : 'threshold_comparison';
    const graph = E('div', null, 'official-compare');
    const largest = Math.max(...definition.rows.map((row) => row[1]));
    for (const [label, value] of definition.rows) {
      const row = E('div', null, 'official-compare-row');
      row.append(E('strong', label), E('b', value + ' ' + definition.unit));
      const track = E('div', null, 'official-compare-track');
      const fill = E('span');
      fill.style.width = (value / largest) * 100 + '%';
      track.append(fill);
      row.append(track);
      graph.append(row);
    }
    panel.append(graph);
    panel.append(
      E(
        'p',
        '基準値の比較図。選択値との適用条件は未監査のため、現在値のマーカー・適合判定は保留。',
        'official-meta',
      ),
    );
    if (definition.policy && rec.numeric && rec.unitMatch && rec.periodMatch && !rec.partial) {
      const pair = E('div', null, 'official-flow');
      pair.append(
        E('span', '選択値：' + rec.value + ' ' + definition.unit),
        E('span', '政策目標：' + definition.rows[0][1] + ' ' + definition.unit),
      );
      panel.append(pair);
      panel.append(E('small', '参考並列表示。政策達成率ではありません。', 'official-meta'));
    }
  }
  function renderIndicatorAnomaly(panel, c, rec, rule) {
    const signed = indicatorSignedIds.includes(c.id);
    panel.dataset.displayType = signed ? 'signed_difference' : 'anomaly';
    const valid = rec.unitMatch && rec.periodMatch && !rec.partial;
    const position = valid ? indicatorDeviationPosition(rec.value) : null;
    const diagram = E('div', null, 'official-deviation');
    const labels = E('div', null, 'official-deviation-labels');
    labels.append(
      E('span', signed ? '負の値' : '負の偏差'),
      E('strong', '基準 0'),
      E('span', signed ? '正の値' : '正の偏差'),
    );
    diagram.append(labels);
    const track = E('div', null, 'official-deviation-track');
    if (position) {
      const dot = E('span', null, 'official-dot');
      dot.style.left = position.position + '%';
      track.append(dot);
      diagram.append(
        E('strong', '選択値：' + rec.value + ' ' + rule.unit, 'official-deviation-value'),
      );
    }
    diagram.append(track);
    if (position) {
      const ticks = E('div', null, 'official-deviation-labels');
      ticks.append(E('span', '−' + position.span), E('span', '0'), E('span', '+' + position.span));
      diagram.append(ticks);
    }
    panel.append(diagram);
    panel.append(
      E(
        'small',
        signed
          ? '選択系列の符号を表示。比較対象・期間・算出条件の一致は未監査。'
          : '選択系列の符号と偏差量を表示。公式平年値との基準期間・地点の一致は未監査。',
        'official-meta',
      ),
    );
  }

  function indicatorPeriodLabel(c) {
    const expected = c.m?.period_type;
    const extra = c.r?.payload?.extra;
    const actual = extra?.period_type;
    const periodic = ['year', 'month'].includes(expected) || ['year', 'month'].includes(actual);
    if (!periodic) return c.r?.local_date ? '対象日：' + c.r.local_date : '';
    if (['year', 'month'].includes(expected) && actual !== expected)
      return '対象期間：未確認（登録周期と記録の不一致・欠落）';
    const label = extra?.period_label;
    const valid =
      typeof label === 'string' &&
      (actual === 'year' ? /^\d{4}$/.test(label) : /^\d{4}-(0[1-9]|1[0-2])$/.test(label));
    if (!valid) return '対象期間：未確認（期間ラベル欠落・不正）';
    return '対象期間：' + label + (actual === 'year' ? '（年次）' : '（月次）');
  }

  function indicatorScopeNote(c) {
    const r = c.r;
    const extra = r?.payload?.extra;
    if (c.id === 'UP.25')
      return 'モデルCAPEの日最大系列と個別気塊の計算値を区別。気塊・モデル・積分条件は未照合。';
    if (c.id === 'UP.26')
      return 'モデルCINの絶対値の日最大系列。CAPEと同時刻・同一気塊とは限らない。';
    if (c.id === 'UP.28' || c.id === 'UP.29')
      return 'IGRA観測由来系列は地表基準（AGL）の個別ゾンデ解析。モデル系列と混同しない。';
    if (c.id !== 'EQ.14') return '';
    if (!r) return '桜島の公式発表記録は未取得。';
    const level = r.payload?.value_numeric;
    const valid =
      r.metric_id === c.id &&
      r.source_id === 'jma_volcano_level509' &&
      r.data_type === 'DERIVED' &&
      r.payload?.canonical_unit === 'レベル' &&
      Number.isInteger(level) &&
      level >= 1 &&
      level <= 5 &&
      extra?.volcano_id === '506' &&
      extra?.not_historical_backfill === true &&
      typeof extra?.status_as_of === 'string' &&
      Number.isFinite(Date.parse(extra.status_as_of));
    return valid
      ? '桜島の取得時点記録：' + extra.status_as_of + '（現時点の警報は原典を確認）'
      : '桜島の公式発表由来・取得時点を未確認。現在の警報として扱わない。';
  }

  function renderOfficialIndicator(c) {
    const panel = E('section', null, 'official-hero');
    const theme = {
      WX: '#9cd3fa',
      UP: '#a4c6f2',
      AIR: '#c0d5d8',
      SEA: '#71cedb',
      RIV: '#83d7cf',
      AST: '#aaa4e5',
      SW: '#b39edb',
      SOIL: '#d2b89c',
      BIO: '#b6d49f',
      PWR: '#f1d18c',
      FIN: '#b0c6e0',
      GHG: '#a9c9bb',
    };
    panel.style.setProperty('--indicator-glow', theme[c.id.split('.')[0]] || '#b6d2e6');
    if (c.id === 'WX.01') panel.dataset.background = 'wx01';
    if (c.id === 'WX.02') panel.dataset.background = 'wx02';
    if (c.id === 'WX.03') panel.dataset.background = 'wx03';
    if (c.id === 'WX.04') panel.dataset.background = 'wx04';
    if (c.id === 'WX.05') panel.dataset.background = 'wx05';
    if (c.id === 'WX.06') panel.dataset.background = 'wx06';
    if (c.id === 'WX.07') panel.dataset.background = 'wx07';
    if (c.id === 'WX.08') panel.dataset.background = 'wx08';
    if (c.id === 'WX.09') panel.dataset.background = 'wx09';
    if (c.id === 'WX.10') panel.dataset.background = 'wx10';
    if (c.id === 'WX.11') panel.dataset.background = 'wx11';
    if (c.id === 'WX.12') panel.dataset.background = 'wx12';
    if (c.id === 'WX.13') panel.dataset.background = 'wx13';
    if (c.id === 'WX.14') panel.dataset.background = 'wx14';
    if (c.id === 'WX.15') panel.dataset.background = 'wx15';
    if (c.id === 'WX.16') panel.dataset.background = 'wx16';
    if (c.id === 'WX.17') panel.dataset.background = 'wx17';
    if (c.id === 'WX.18') panel.dataset.background = 'wx18';
    if (c.id === 'WX.19') panel.dataset.background = 'wx19';
    if (c.id === 'WX.20') panel.dataset.background = 'wx20';
    if (c.id === 'WX.21') panel.dataset.background = 'wx21';
    if (c.id === 'WX.22') panel.dataset.background = 'wx22';
    if (c.id === 'WX.23') panel.dataset.background = 'wx23';
    if (c.id === 'WX.24') panel.dataset.background = 'wx24';
    if (c.id === 'WX.25') panel.dataset.background = 'wx25';
    if (c.id === 'WX.26') panel.dataset.background = 'wx26';
    if (c.id === 'WX.27') panel.dataset.background = 'wx27';
    if (c.id === 'WX.28') panel.dataset.background = 'wx28';
    if (c.id === 'WX.29') panel.dataset.background = 'wx29';
    if (c.id === 'WX.30') panel.dataset.background = 'wx30';
    if (c.id === 'WX.31') panel.dataset.background = 'wx31';
    if (c.id === 'WX.32') panel.dataset.background = 'wx32';
    if (c.id === 'WX.33') panel.dataset.background = 'wx33';
    if (c.id === 'WX.34') panel.dataset.background = 'wx34';
    if (c.id === 'WX.35') panel.dataset.background = 'wx35';
    if (c.id === 'WX.36') panel.dataset.background = 'wx36';
    if (c.id === 'WX.37') panel.dataset.background = 'wx37';
    if (c.id === 'WX.38') panel.dataset.background = 'wx38';
    if (c.id === 'WX.39') panel.dataset.background = 'wx39';
    if (c.id === 'WX.40') panel.dataset.background = 'wx40';
    if (c.id === 'WX.41') panel.dataset.background = 'wx41';
    if (c.id === 'WX.42') panel.dataset.background = 'wx42';
    if (c.id === 'WX.43') panel.dataset.background = 'wx43';
    if (c.id === 'WX.44') panel.dataset.background = 'wx44';
    if (c.id === 'WX.45') panel.dataset.background = 'wx45';
    if (c.id === 'WX.46') panel.dataset.background = 'wx46';
    if (c.id === 'WX.47') panel.dataset.background = 'wx47';
    if (c.id === 'WX.48') panel.dataset.background = 'wx48';
    if (c.id === 'WX.49') panel.dataset.background = 'wx49';
    if (c.id === 'WX.50') panel.dataset.background = 'wx50';
    if (c.id === 'WX.51') panel.dataset.background = 'wx51';
    if (c.id === 'WX.52') panel.dataset.background = 'wx52';
    if (c.id === 'WX.53') panel.dataset.background = 'wx53';
    if (c.id === 'WX.54') panel.dataset.background = 'wx54';
    if (c.id === 'WX.55') panel.dataset.background = 'wx55';
    if (c.id === 'WX.56') panel.dataset.background = 'wx56';
    if (c.id === 'WX.57') panel.dataset.background = 'wx57';
    if (c.id === 'WX.58') panel.dataset.background = 'wx58';
    if (c.id === 'WX.59') panel.dataset.background = 'wx59';
    if (c.id === 'WX.60') panel.dataset.background = 'wx60';
    if (c.id === 'WX.61') panel.dataset.background = 'wx61';
    if (c.id === 'WX.62') panel.dataset.background = 'wx62';
    if (c.id === 'SOIL.04') panel.dataset.background = 'soil04';
    if (c.id === 'SOIL.01') panel.dataset.background = 'soil01';
    if (c.id === 'SOIL.02') panel.dataset.background = 'soil02';
    if (c.id === 'SOIL.03') panel.dataset.background = 'soil03';
    if (c.id === 'SOIL.05') panel.dataset.background = 'soil05';
    if (c.id === 'SOIL.06') panel.dataset.background = 'soil06';
    if (c.id === 'SOIL.07') panel.dataset.background = 'soil07';
    if (c.id === 'SOIL.08') panel.dataset.background = 'soil08';
    if (c.id === 'SOIL.09') panel.dataset.background = 'soil09';
    if (c.id === 'SOIL.10') panel.dataset.background = 'soil10';
    if (c.id === 'SOIL.11') panel.dataset.background = 'soil11';
    if (c.id === 'SOIL.12') panel.dataset.background = 'soil12';
    if (c.id === 'SOIL.13') panel.dataset.background = 'soil13';
    if (c.id === 'SOIL.14') panel.dataset.background = 'soil14';
    if (c.id === 'SOIL.15') panel.dataset.background = 'soil15';
    if (c.id === 'SOIL.16') panel.dataset.background = 'soil16';
    if (c.id === 'SOIL.17') panel.dataset.background = 'soil17';
    if (c.id === 'SOIL.18') panel.dataset.background = 'soil18';
    if (c.id === 'WND.01') panel.dataset.background = 'wnd01';
    if (c.id === 'WND.02') panel.dataset.background = 'wnd02';
    if (c.id === 'WND.03') panel.dataset.background = 'wnd03';
    if (c.id === 'WND.04') panel.dataset.background = 'wnd04';
    if (c.id === 'WND.05') panel.dataset.background = 'wnd05';
    if (c.id === 'WND.06') panel.dataset.background = 'wnd06';
    if (c.id === 'WND.07') panel.dataset.background = 'wnd07';
    if (c.id === 'WND.08') panel.dataset.background = 'wnd08';
    if (c.id === 'WND.09') panel.dataset.background = 'wnd09';
    if (c.id === 'AIR.01') panel.dataset.background = 'air01';
    if (c.id === 'AIR.02') panel.dataset.background = 'air02';
    if (c.id === 'AIR.03') panel.dataset.background = 'air03';
    if (c.id === 'AIR.04') panel.dataset.background = 'air04';
    if (c.id === 'AIR.05') panel.dataset.background = 'air05';
    if (c.id === 'AIR.06') panel.dataset.background = 'air06';
    if (c.id === 'AIR.07') panel.dataset.background = 'air07';
    if (c.id === 'AIR.08') panel.dataset.background = 'air08';
    if (c.id === 'AIR.09') panel.dataset.background = 'air09';
    if (c.id === 'AIR.10') panel.dataset.background = 'air10';
    if (c.id === 'AIR.11') panel.dataset.background = 'air11';
    if (c.id === 'AIR.12') panel.dataset.background = 'air12';
    if (c.id === 'AIR.13') panel.dataset.background = 'air13';
    if (c.id === 'AIR.14') panel.dataset.background = 'air14';
    if (c.id === 'AIR.15') panel.dataset.background = 'air15';
    if (c.id === 'AIR.16') panel.dataset.background = 'air16';
    if (c.id === 'AIR.17') panel.dataset.background = 'air17';
    if (c.id === 'AIR.18') panel.dataset.background = 'air18';
    if (c.id === 'AIR.19') panel.dataset.background = 'air19';
    if (c.id === 'AIR.20') panel.dataset.background = 'air20';
    if (c.id === 'AIR.21') panel.dataset.background = 'air21';
    if (c.id === 'AIR.22') panel.dataset.background = 'air22';
    if (c.id === 'AIR.23') panel.dataset.background = 'air23';
    if (c.id === 'AIR.24') panel.dataset.background = 'air24';
    if (c.id === 'AIR.25') panel.dataset.background = 'air25';
    if (c.id === 'AIR.26') panel.dataset.background = 'air26';
    if (c.id === 'AIR.27') panel.dataset.background = 'air27';
    if (c.id === 'AIR.28') panel.dataset.background = 'air28';
    if (c.id === 'AIR.29') panel.dataset.background = 'air29';
    if (c.id === 'UP.01') panel.dataset.background = 'up01';
    if (c.id === 'UP.02') panel.dataset.background = 'up02';
    if (c.id === 'UP.03') panel.dataset.background = 'up03';
    if (c.id === 'UP.04') panel.dataset.background = 'up04';
    if (c.id === 'UP.05') panel.dataset.background = 'up05';
    if (c.id === 'UP.06') panel.dataset.background = 'up06';
    if (c.id === 'UP.07') panel.dataset.background = 'up07';
    if (c.id === 'UP.08') panel.dataset.background = 'up08';
    if (c.id === 'UP.09') panel.dataset.background = 'up09';
    if (c.id === 'UP.10') panel.dataset.background = 'up10';
    if (c.id === 'UP.11') panel.dataset.background = 'up11';
    if (c.id === 'UP.12') panel.dataset.background = 'up12';
    if (c.id === 'UP.13') panel.dataset.background = 'up13';
    if (c.id === 'UP.14') panel.dataset.background = 'up14';
    if (c.id === 'UP.15') panel.dataset.background = 'up15';
    if (c.id === 'UP.16') panel.dataset.background = 'up16';
    if (c.id === 'UP.17') panel.dataset.background = 'up17';
    if (c.id === 'UP.18') panel.dataset.background = 'up18';
    if (c.id === 'UP.19') panel.dataset.background = 'up19';
    if (c.id === 'UP.20') panel.dataset.background = 'up20';
    if (c.id === 'UP.21') panel.dataset.background = 'up21';
    if (c.id === 'UP.22') panel.dataset.background = 'up22';
    if (c.id === 'UP.23') panel.dataset.background = 'up23';
    if (c.id === 'UP.24') panel.dataset.background = 'up24';
    if (c.id === 'UP.25') panel.dataset.background = 'up25';
    if (c.id === 'UP.26') panel.dataset.background = 'up26';
    if (c.id === 'UP.27') panel.dataset.background = 'up27';
    if (c.id === 'UP.28') panel.dataset.background = 'up28';
    if (c.id === 'UP.29') panel.dataset.background = 'up29';
    if (c.id === 'UP.30') panel.dataset.background = 'up30';
    if (c.id === 'UP.31') panel.dataset.background = 'up31';
    if (c.id === 'UP.32') panel.dataset.background = 'up32';
    if (c.id === 'UP.33') panel.dataset.background = 'up33';
    if (c.id === 'UP.34') panel.dataset.background = 'up34';
    if (c.id === 'UP.35') panel.dataset.background = 'up35';
    if (c.id === 'UP.36') panel.dataset.background = 'up36';
    if (c.id === 'UP.37') panel.dataset.background = 'up37';
    if (c.id === 'UP.38') panel.dataset.background = 'up38';
    if (c.id === 'UP.39') panel.dataset.background = 'up39';
    if (c.id === 'UP.40') panel.dataset.background = 'up40';
    if (c.id === 'UP.41') panel.dataset.background = 'up41';
    if (c.id === 'UP.42') panel.dataset.background = 'up42';
    if (c.id === 'UP.43') panel.dataset.background = 'up43';
    if (c.id === 'UP.44') panel.dataset.background = 'up44';
    if (c.id === 'UP.45') panel.dataset.background = 'up45';
    if (c.id === 'UP.46') panel.dataset.background = 'up46';
    if (c.id === 'UP.47') panel.dataset.background = 'up47';
    if (c.id === 'UP.48') panel.dataset.background = 'up48';
    if (c.id === 'UP.49') panel.dataset.background = 'up49';
    if (c.id === 'UP.50') panel.dataset.background = 'up50';
    if (c.id === 'UP.51') panel.dataset.background = 'up51';
    if (c.id === 'UP.52') panel.dataset.background = 'up52';
    if (c.id === 'UP.53') panel.dataset.background = 'up53';
    if (c.id === 'UP.54') panel.dataset.background = 'up54';
    if (c.id === 'UP.55') panel.dataset.background = 'up55';
    if (c.id === 'UP.56') panel.dataset.background = 'up56';
    if (c.id === 'UP.57') panel.dataset.background = 'up57';
    if (c.id === 'UP.58') panel.dataset.background = 'up58';
    if (c.id === 'UP.59') panel.dataset.background = 'up59';
    if (c.id === 'AST.01') panel.dataset.background = 'ast01';
    if (c.id === 'AST.02') panel.dataset.background = 'ast02';
    if (c.id === 'AST.03') panel.dataset.background = 'ast03';
    if (c.id === 'AST.04') panel.dataset.background = 'ast04';
    if (c.id === 'AST.05') panel.dataset.background = 'ast05';
    if (c.id === 'AST.06') panel.dataset.background = 'ast06';
    if (c.id === 'AST.07') panel.dataset.background = 'ast07';
    if (c.id === 'AST.08') panel.dataset.background = 'ast08';
    if (c.id === 'AST.09') panel.dataset.background = 'ast09';
    if (c.id === 'AST.10') panel.dataset.background = 'ast10';
    if (c.id === 'AST.11') panel.dataset.background = 'ast11';
    if (c.id === 'AST.12') panel.dataset.background = 'ast12';
    if (c.id === 'AST.13') panel.dataset.background = 'ast13';
    if (c.id === 'AST.14') panel.dataset.background = 'ast14';
    if (c.id === 'AST.15') panel.dataset.background = 'ast15';
    if (c.id === 'AST.16') panel.dataset.background = 'ast16';
    if (c.id === 'AST.17') panel.dataset.background = 'ast17';
    if (c.id === 'AST.18') panel.dataset.background = 'ast18';
    if (c.id === 'AST.19') panel.dataset.background = 'ast19';
    if (c.id === 'AST.20') panel.dataset.background = 'ast20';
    if (c.id === 'AST.21') panel.dataset.background = 'ast21';
    if (c.id === 'AST.22') panel.dataset.background = 'ast22';
    if (c.id === 'AST.23') panel.dataset.background = 'ast23';
    if (c.id === 'AST.24') panel.dataset.background = 'ast24';
    if (c.id === 'AST.25') panel.dataset.background = 'ast25';
    if (c.id === 'AST.26') panel.dataset.background = 'ast26';
    if (c.id === 'AST.27') panel.dataset.background = 'ast27';
    if (c.id === 'AST.28') panel.dataset.background = 'ast28';
    if (c.id === 'AST.29') panel.dataset.background = 'ast29';
    if (c.id === 'AST.30') panel.dataset.background = 'ast30';
    if (c.id === 'SOL.01') panel.dataset.background = 'sol01';
    if (c.id === 'SOL.02') panel.dataset.background = 'sol02';
    if (c.id === 'SOL.03') panel.dataset.background = 'sol03';
    if (c.id === 'SOL.04') panel.dataset.background = 'sol04';
    if (c.id === 'SOL.05') panel.dataset.background = 'sol05';
    if (c.id === 'SOL.06') panel.dataset.background = 'sol06';
    if (c.id === 'SEA.01') panel.dataset.background = 'sea01';
    if (c.id === 'SEA.02') panel.dataset.background = 'sea02';
    if (c.id === 'SEA.03') panel.dataset.background = 'sea03';
    if (c.id === 'SEA.04') panel.dataset.background = 'sea04';
    if (c.id === 'SEA.05') panel.dataset.background = 'sea05';
    if (c.id === 'SEA.06') panel.dataset.background = 'sea06';
    if (c.id === 'SEA.07') panel.dataset.background = 'sea07';
    if (c.id === 'SEA.08') panel.dataset.background = 'sea08';
    if (c.id === 'SEA.09') panel.dataset.background = 'sea09';
    if (c.id === 'SEA.10') panel.dataset.background = 'sea10';
    if (c.id === 'SEA.11') panel.dataset.background = 'sea11';
    if (c.id === 'SEA.12') panel.dataset.background = 'sea12';
    if (c.id === 'SEA.13') panel.dataset.background = 'sea13';
    if (c.id === 'SEA.14') panel.dataset.background = 'sea14';
    if (c.id === 'SEA.15') panel.dataset.background = 'sea15';
    if (c.id === 'SEA.16') panel.dataset.background = 'sea16';
    if (c.id === 'SEA.17') panel.dataset.background = 'sea17';
    if (c.id === 'SEA.18') panel.dataset.background = 'sea18';
    if (c.id === 'SEA.19') panel.dataset.background = 'sea19';
    if (c.id === 'SEA.20') panel.dataset.background = 'sea20';
    if (c.id === 'SEA.21') panel.dataset.background = 'sea21';
    if (c.id === 'SEA.22') panel.dataset.background = 'sea22';
    if (c.id === 'SEA.23') panel.dataset.background = 'sea23';
    if (c.id === 'SEA.24') panel.dataset.background = 'sea24';
    if (c.id === 'SEA.25') panel.dataset.background = 'sea25';
    if (c.id === 'SEA.26') panel.dataset.background = 'sea26';
    if (c.id === 'SEA.27') panel.dataset.background = 'sea27';
    if (c.id === 'SEA.28') panel.dataset.background = 'sea28';
    if (c.id === 'SEA.29') panel.dataset.background = 'sea29';
    if (c.id === 'SEA.30') panel.dataset.background = 'sea30';
    if (c.id === 'SEA.31') panel.dataset.background = 'sea31';
    if (c.id === 'SEA.32') panel.dataset.background = 'sea32';
    if (c.id === 'SEA.33') panel.dataset.background = 'sea33';
    if (c.id === 'SEA.34') panel.dataset.background = 'sea34';
    if (c.id === 'SEA.35') panel.dataset.background = 'sea35';
    if (c.id === 'SEA.36') panel.dataset.background = 'sea36';
    if (c.id === 'SEA.37') panel.dataset.background = 'sea37';
    if (c.id === 'SEA.38') panel.dataset.background = 'sea38';
    if (c.id === 'SEA.39') panel.dataset.background = 'sea39';
    if (c.id === 'SEA.40') panel.dataset.background = 'sea40';
    if (c.id === 'SEA.41') panel.dataset.background = 'sea41';
    if (c.id === 'SEA.42') panel.dataset.background = 'sea42';
    if (c.id === 'SEA.43') panel.dataset.background = 'sea43';
    if (c.id === 'SEA.44') panel.dataset.background = 'sea44';
    if (c.id === 'SEA.45') panel.dataset.background = 'sea45';
    if (c.id === 'SEA.46') panel.dataset.background = 'sea46';
    if (c.id === 'SEA.47') panel.dataset.background = 'sea47';
    if (c.id === 'SEA.48') panel.dataset.background = 'sea48';
    if (c.id === 'SEA.49') panel.dataset.background = 'sea49';
    if (c.id === 'SEA.50') panel.dataset.background = 'sea50';
    if (c.id === 'SEA.51') panel.dataset.background = 'sea51';
    if (c.id === 'SEA.52') panel.dataset.background = 'sea52';
    if (c.id === 'SEA.53') panel.dataset.background = 'sea53';
    if (c.id === 'SEA.54') panel.dataset.background = 'sea54';
    if (c.id === 'SEA.55') panel.dataset.background = 'sea55';
    if (c.id === 'SEA.56') panel.dataset.background = 'sea56';
    if (c.id === 'RIV.01') panel.dataset.background = 'riv01';
    if (c.id === 'RIV.02') panel.dataset.background = 'riv02';
    if (c.id === 'RIV.03') panel.dataset.background = 'riv03';
    if (c.id === 'RIV.04') panel.dataset.background = 'riv04';
    if (c.id === 'RIV.05') panel.dataset.background = 'riv05';
    if (c.id === 'RIV.06') panel.dataset.background = 'riv06';
    if (c.id === 'RIV.07') panel.dataset.background = 'riv07';
    if (c.id === 'RIV.08') panel.dataset.background = 'riv08';
    if (c.id === 'RIV.09') panel.dataset.background = 'riv09';
    if (c.id === 'RIV.10') panel.dataset.background = 'riv10';
    if (c.id === 'RIV.11') panel.dataset.background = 'riv11';
    if (c.id === 'RIV.12') panel.dataset.background = 'riv12';
    if (c.id === 'RIV.13') panel.dataset.background = 'riv13';
    if (c.id === 'RIV.14') panel.dataset.background = 'riv14';
    if (c.id === 'RIV.15') panel.dataset.background = 'riv15';
    if (c.id === 'RIV.16') panel.dataset.background = 'riv16';
    if (c.id === 'RIV.17') panel.dataset.background = 'riv17';
    if (c.id === 'RIV.18') panel.dataset.background = 'riv18';
    if (c.id === 'RIV.19') panel.dataset.background = 'riv19';
    if (c.id === 'RIV.20') panel.dataset.background = 'riv20';
    if (c.id === 'RIV.21') panel.dataset.background = 'riv21';
    if (c.id === 'RIV.22') panel.dataset.background = 'riv22';
    if (c.id === 'RIV.23') panel.dataset.background = 'riv23';
    if (c.id === 'RIV.24') panel.dataset.background = 'riv24';
    if (c.id === 'EQ.01') panel.dataset.background = 'eq01';
    if (c.id === 'EQ.02') panel.dataset.background = 'eq02';
    if (c.id === 'EQ.03') panel.dataset.background = 'eq03';
    if (c.id === 'EQ.04') panel.dataset.background = 'eq04';
    if (c.id === 'EQ.05') panel.dataset.background = 'eq05';
    if (c.id === 'EQ.06') panel.dataset.background = 'eq06';
    if (c.id === 'EQ.07') panel.dataset.background = 'eq07';
    if (c.id === 'EQ.08') panel.dataset.background = 'eq08';
    if (c.id === 'EQ.09') panel.dataset.background = 'eq09';
    if (c.id === 'EQ.10') panel.dataset.background = 'eq10';
    if (c.id === 'EQ.11') panel.dataset.background = 'eq11';
    if (c.id === 'EQ.12') panel.dataset.background = 'eq12';
    if (c.id === 'EQ.13') panel.dataset.background = 'eq13';
    if (c.id === 'EQ.14') panel.dataset.background = 'eq14';
    if (c.id === 'EQ.15') panel.dataset.background = 'eq15';
    if (c.id === 'EQ.16') panel.dataset.background = 'eq16';
    if (c.id === 'EQ.17') panel.dataset.background = 'eq17';
    if (c.id === 'EQ.18') panel.dataset.background = 'eq18';
    if (c.id === 'EQ.19') panel.dataset.background = 'eq19';
    if (c.id === 'EQ.20') panel.dataset.background = 'eq20';
    if (c.id === 'EQ.21') panel.dataset.background = 'eq21';
    if (c.id === 'EQ.22') panel.dataset.background = 'eq22';
    if (c.id === 'EQ.23') panel.dataset.background = 'eq23';
    if (c.id === 'EQ.24') panel.dataset.background = 'eq24';
    if (c.id === 'EQ.25') panel.dataset.background = 'eq25';
    if (c.id === 'EQ.26') panel.dataset.background = 'eq26';
    if (c.id === 'EQ.27') panel.dataset.background = 'eq27';
    if (c.id === 'EQ.28') panel.dataset.background = 'eq28';
    if (c.id === 'EQ.29') panel.dataset.background = 'eq29';
    if (c.id === 'EQ.30') panel.dataset.background = 'eq30';
    if (c.id === 'EQ.31') panel.dataset.background = 'eq31';
    if (c.id === 'EQ.32') panel.dataset.background = 'eq32';
    if (c.id === 'EQ.33') panel.dataset.background = 'eq33';
    if (c.id === 'EQ.34') panel.dataset.background = 'eq34';
    if (c.id === 'EQ.35') panel.dataset.background = 'eq35';
    if (c.id === 'EQ.36') panel.dataset.background = 'eq36';
    if (c.id === 'EQ.37') panel.dataset.background = 'eq37';
    if (c.id === 'EQ.38') panel.dataset.background = 'eq38';
    if (c.id === 'EQ.39') panel.dataset.background = 'eq39';
    if (c.id === 'EQ.40') panel.dataset.background = 'eq40';
    if (c.id === 'EQ.41') panel.dataset.background = 'eq41';
    if (c.id === 'EQ.42') panel.dataset.background = 'eq42';
    if (c.id === 'EQ.43') panel.dataset.background = 'eq43';
    if (c.id === 'EQ.44') panel.dataset.background = 'eq44';
    if (c.id === 'EQ.45') panel.dataset.background = 'eq45';
    if (c.id === 'EQ.46') panel.dataset.background = 'eq46';
    if (c.id === 'EQ.47') panel.dataset.background = 'eq47';
    if (c.id === 'EQ.48') panel.dataset.background = 'eq48';
    if (c.id === 'EQ.49') panel.dataset.background = 'eq49';
    if (c.id === 'SW.01') panel.dataset.background = 'sw01';
    if (c.id === 'SW.02') panel.dataset.background = 'sw02';
    if (c.id === 'SW.03') panel.dataset.background = 'sw03';
    if (c.id === 'SW.04') panel.dataset.background = 'sw04';
    if (c.id === 'SW.05') panel.dataset.background = 'sw05';
    if (c.id === 'SW.06') panel.dataset.background = 'sw06';
    if (c.id === 'SW.07') panel.dataset.background = 'sw07';
    if (c.id === 'SW.08') panel.dataset.background = 'sw08';
    if (c.id === 'SW.09') panel.dataset.background = 'sw09';
    if (c.id === 'SW.10') panel.dataset.background = 'sw10';
    if (c.id === 'SW.11') panel.dataset.background = 'sw11';
    if (c.id === 'SW.12') panel.dataset.background = 'sw12';
    if (c.id === 'SW.13') panel.dataset.background = 'sw13';
    if (c.id === 'SW.14') panel.dataset.background = 'sw14';
    if (c.id === 'SW.15') panel.dataset.background = 'sw15';
    if (c.id === 'SW.16') panel.dataset.background = 'sw16';
    if (c.id === 'SW.17') panel.dataset.background = 'sw17';
    if (c.id === 'SW.18') panel.dataset.background = 'sw18';
    if (c.id === 'SW.19') panel.dataset.background = 'sw19';
    if (c.id === 'SW.20') panel.dataset.background = 'sw20';
    if (c.id === 'SW.21') panel.dataset.background = 'sw21';
    if (c.id === 'SW.22') panel.dataset.background = 'sw22';
    if (c.id === 'SW.23') panel.dataset.background = 'sw23';
    if (c.id === 'SW.24') panel.dataset.background = 'sw24';
    if (c.id === 'SW.25') panel.dataset.background = 'sw25';
    if (c.id === 'SW.26') panel.dataset.background = 'sw26';
    if (c.id === 'SW.27') panel.dataset.background = 'sw27';
    if (c.id === 'SW.28') panel.dataset.background = 'sw28';
    if (c.id === 'SW.29') panel.dataset.background = 'sw29';
    if (c.id === 'SW.30') panel.dataset.background = 'sw30';
    if (c.id === 'SW.31') panel.dataset.background = 'sw31';
    if (c.id === 'SW.32') panel.dataset.background = 'sw32';
    if (c.id === 'SW.33') panel.dataset.background = 'sw33';
    if (c.id === 'SW.34') panel.dataset.background = 'sw34';
    if (c.id === 'SW.35') panel.dataset.background = 'sw35';
    if (c.id === 'SW.36') panel.dataset.background = 'sw36';
    if (c.id === 'SW.37') panel.dataset.background = 'sw37';
    if (c.id === 'SW.38') panel.dataset.background = 'sw38';
    if (c.id === 'SW.39') panel.dataset.background = 'sw39';
    if (c.id === 'SW.40') panel.dataset.background = 'sw40';
    if (c.id === 'SW.41') panel.dataset.background = 'sw41';
    if (c.id === 'PWR.01') panel.dataset.background = 'pwr01';
    if (c.id === 'PWR.02') panel.dataset.background = 'pwr02';
    if (c.id === 'PWR.03') panel.dataset.background = 'pwr03';
    if (c.id === 'PWR.04') panel.dataset.background = 'pwr04';
    if (c.id === 'PWR.05') panel.dataset.background = 'pwr05';
    if (c.id === 'PWR.06') panel.dataset.background = 'pwr06';
    if (c.id === 'PWR.07') panel.dataset.background = 'pwr07';
    if (c.id === 'PWR.08') panel.dataset.background = 'pwr08';
    if (c.id === 'PWR.09') panel.dataset.background = 'pwr09';
    if (c.id === 'PWR.10') panel.dataset.background = 'pwr10';
    if (c.id === 'PWR.11') panel.dataset.background = 'pwr11';
    if (c.id === 'PWR.12') panel.dataset.background = 'pwr12';
    if (c.id === 'PWR.13') panel.dataset.background = 'pwr13';
    if (c.id === 'PWR.14') panel.dataset.background = 'pwr14';
    if (c.id === 'PWR.15') panel.dataset.background = 'pwr15';
    if (c.id === 'PWR.16') panel.dataset.background = 'pwr16';
    if (c.id === 'PWR.17') panel.dataset.background = 'pwr17';
    if (c.id === 'PWR.18') panel.dataset.background = 'pwr18';
    if (c.id === 'PWR.19') panel.dataset.background = 'pwr19';
    if (c.id === 'PWR.20') panel.dataset.background = 'pwr20';
    if (c.id === 'PWR.21') panel.dataset.background = 'pwr21';
    if (c.id === 'PWR.22') panel.dataset.background = 'pwr22';
    if (c.id === 'PWR.23') panel.dataset.background = 'pwr23';
    if (c.id === 'PWR.24') panel.dataset.background = 'pwr24';
    if (c.id === 'PWR.25') panel.dataset.background = 'pwr25';
    if (c.id === 'PWR.26') panel.dataset.background = 'pwr26';
    if (c.id === 'PWR.27') panel.dataset.background = 'pwr27';
    if (c.id === 'PWR.28') panel.dataset.background = 'pwr28';
    if (c.id === 'PWR.29') panel.dataset.background = 'pwr29';
    if (c.id === 'PWR.30') panel.dataset.background = 'pwr30';
    if (c.id === 'PWR.31') panel.dataset.background = 'pwr31';
    if (c.id === 'PWR.32') panel.dataset.background = 'pwr32';
    if (c.id === 'PWR.33') panel.dataset.background = 'pwr33';
    if (c.id === 'PWR.34') panel.dataset.background = 'pwr34';
    if (c.id === 'PWR.35') panel.dataset.background = 'pwr35';
    if (c.id === 'GHG.01') panel.dataset.background = 'ghg01';
    if (c.id === 'GHG.02') panel.dataset.background = 'ghg02';
    if (c.id === 'GHG.03') panel.dataset.background = 'ghg03';
    if (c.id === 'GHG.04') panel.dataset.background = 'ghg04';
    if (c.id === 'GHG.05') panel.dataset.background = 'ghg05';
    if (c.id === 'GHG.06') panel.dataset.background = 'ghg06';
    if (c.id === 'GHG.07') panel.dataset.background = 'ghg07';
    if (c.id === 'GHG.08') panel.dataset.background = 'ghg08';
    if (c.id === 'AGR.01') panel.dataset.background = 'agr01';
    if (c.id === 'AGR.02') panel.dataset.background = 'agr02';
    if (c.id === 'AGR.03') panel.dataset.background = 'agr03';
    if (c.id === 'AGR.04') panel.dataset.background = 'agr04';
    if (c.id === 'AGR.05') panel.dataset.background = 'agr05';
    if (c.id === 'AGR.06') panel.dataset.background = 'agr06';
    if (c.id === 'AGR.07') panel.dataset.background = 'agr07';
    if (c.id === 'AGR.08') panel.dataset.background = 'agr08';
    if (c.id === 'AGR.09') panel.dataset.background = 'agr09';
    if (c.id === 'AGR.10') panel.dataset.background = 'agr10';
    if (c.id === 'AGR.11') panel.dataset.background = 'agr11';
    if (c.id === 'AGR.12') panel.dataset.background = 'agr12';
    if (c.id === 'AGR.13') panel.dataset.background = 'agr13';
    if (c.id === 'AGR.14') panel.dataset.background = 'agr14';
    if (c.id === 'AGR.15') panel.dataset.background = 'agr15';
    if (c.id === 'WAT.01') panel.dataset.background = 'wat01';
    if (c.id === 'WAT.02') panel.dataset.background = 'wat02';
    if (c.id === 'WAT.03') panel.dataset.background = 'wat03';
    if (c.id === 'WAT.04') panel.dataset.background = 'wat04';
    if (c.id === 'WAT.05') panel.dataset.background = 'wat05';
    if (c.id === 'WAT.06') panel.dataset.background = 'wat06';
    if (c.id === 'WAT.07') panel.dataset.background = 'wat07';
    if (c.id === 'WAT.08') panel.dataset.background = 'wat08';
    if (c.id === 'WAT.09') panel.dataset.background = 'wat09';
    if (c.id === 'WAT.10') panel.dataset.background = 'wat10';
    if (c.id === 'WAT.11') panel.dataset.background = 'wat11';
    if (c.id === 'WAT.12') panel.dataset.background = 'wat12';
    if (c.id === 'IND.01') panel.dataset.background = 'ind01';
    if (c.id === 'IND.02') panel.dataset.background = 'ind02';
    if (c.id === 'IND.03') panel.dataset.background = 'ind03';
    if (c.id === 'IND.04') panel.dataset.background = 'ind04';
    if (c.id === 'IND.05') panel.dataset.background = 'ind05';
    if (c.id === 'IND.06') panel.dataset.background = 'ind06';
    if (c.id === 'IND.07') panel.dataset.background = 'ind07';
    if (c.id === 'IND.08') panel.dataset.background = 'ind08';
    if (c.id === 'IND.09') panel.dataset.background = 'ind09';
    if (c.id === 'IND.10') panel.dataset.background = 'ind10';
    if (c.id === 'IND.11') panel.dataset.background = 'ind11';
    if (c.id === 'IND.12') panel.dataset.background = 'ind12';
    if (c.id === 'ENV.01') panel.dataset.background = 'env01';
    if (c.id === 'ENV.02') panel.dataset.background = 'env02';
    if (c.id === 'ENV.03') panel.dataset.background = 'env03';
    if (c.id === 'ENV.04') panel.dataset.background = 'env04';
    if (c.id === 'ENV.05') panel.dataset.background = 'env05';
    if (c.id === 'ENV.06') panel.dataset.background = 'env06';
    if (c.id === 'ENV.07') panel.dataset.background = 'env07';
    if (c.id === 'ENV.08') panel.dataset.background = 'env08';
    if (c.id === 'ENV.09') panel.dataset.background = 'env09';
    if (c.id === 'ENV.10') panel.dataset.background = 'env10';
    if (c.id === 'RES.01') panel.dataset.background = 'res01';
    if (c.id === 'RES.02') panel.dataset.background = 'res02';
    if (c.id === 'RES.03') panel.dataset.background = 'res03';
    if (c.id === 'RES.04') panel.dataset.background = 'res04';
    if (c.id === 'RES.05') panel.dataset.background = 'res05';
    if (c.id === 'RES.06') panel.dataset.background = 'res06';
    if (c.id === 'RES.07') panel.dataset.background = 'res07';
    if (c.id === 'RES.08') panel.dataset.background = 'res08';
    if (c.id === 'RES.09') panel.dataset.background = 'res09';
    if (c.id === 'RES.10') panel.dataset.background = 'res10';
    if (c.id === 'BIO.01') panel.dataset.background = 'bio01';
    if (c.id === 'BIO.02') panel.dataset.background = 'bio02';
    if (c.id === 'BIO.03') panel.dataset.background = 'bio03';
    if (c.id === 'BIO.04') panel.dataset.background = 'bio04';
    if (c.id === 'BIO.05') panel.dataset.background = 'bio05';
    if (c.id === 'BIO.06') panel.dataset.background = 'bio06';
    if (c.id === 'BIO.07') panel.dataset.background = 'bio07';
    if (c.id === 'BIO.08') panel.dataset.background = 'bio08';
    if (c.id === 'BIO.09') panel.dataset.background = 'bio09';
    if (c.id === 'BIO.10') panel.dataset.background = 'bio10';
    if (c.id === 'BIO.11') panel.dataset.background = 'bio11';
    if (c.id === 'BIO.12') panel.dataset.background = 'bio12';
    if (c.id === 'BIO.13') panel.dataset.background = 'bio13';
    if (c.id === 'BIO.14') panel.dataset.background = 'bio14';
    if (c.id === 'BIO.15') panel.dataset.background = 'bio15';
    if (c.id === 'GLB.01') panel.dataset.background = 'glb01';
    if (c.id === 'GLB.02') panel.dataset.background = 'glb02';
    if (c.id === 'GLB.03') panel.dataset.background = 'glb03';
    if (c.id === 'GLB.04') panel.dataset.background = 'glb04';
    if (c.id === 'GLB.05') panel.dataset.background = 'glb05';
    if (c.id === 'GLB.06') panel.dataset.background = 'glb06';
    if (c.id === 'GLB.07') panel.dataset.background = 'glb07';
    if (c.id === 'GLB.08') panel.dataset.background = 'glb08';
    if (c.id === 'CLM.01') panel.dataset.background = 'clm01';
    if (c.id === 'CLM.02') panel.dataset.background = 'clm02';
    if (c.id === 'CLM.03') panel.dataset.background = 'clm03';
    if (c.id === 'CLM.04') panel.dataset.background = 'clm04';
    if (c.id === 'FIN.01') panel.dataset.background = 'fin01';
    if (c.id === 'FIN.02') panel.dataset.background = 'fin02';
    if (c.id === 'FIN.03') panel.dataset.background = 'fin03';
    if (c.id === 'FIN.04') panel.dataset.background = 'fin04';
    if (c.id === 'FIN.05') panel.dataset.background = 'fin05';
    if (c.id === 'FIN.06') panel.dataset.background = 'fin06';
    if (c.id === 'FIN.07') panel.dataset.background = 'fin07';
    if (c.id === 'FIN.08') panel.dataset.background = 'fin08';
    if (c.id === 'FIN.09') panel.dataset.background = 'fin09';
    if (c.id === 'FIN.10') panel.dataset.background = 'fin10';
    if (c.id === 'FIN.11') panel.dataset.background = 'fin11';
    if (c.id === 'FIN.12') panel.dataset.background = 'fin12';
    if (c.id === 'FIN.13') panel.dataset.background = 'fin13';
    if (c.id === 'FIN.14') panel.dataset.background = 'fin14';
    if (c.id === 'FIN.15') panel.dataset.background = 'fin15';
    if (c.id === 'FIN.16') panel.dataset.background = 'fin16';
    if (c.id === 'FIN.17') panel.dataset.background = 'fin17';
    if (c.id === 'FIN.18') panel.dataset.background = 'fin18';
    if (c.id === 'FIN.19') panel.dataset.background = 'fin19';
    if (c.id === 'FIN.20') panel.dataset.background = 'fin20';
    if (c.id === 'FIN.21') panel.dataset.background = 'fin21';
    if (c.id === 'FIN.22') panel.dataset.background = 'fin22';
    if (c.id === 'FIN.23') panel.dataset.background = 'fin23';
    if (c.id === 'FIN.24') panel.dataset.background = 'fin24';
    if (c.id === 'FIN.25') panel.dataset.background = 'fin25';
    if (c.id === 'FIN.26') panel.dataset.background = 'fin26';
    if (c.id === 'FIN.27') panel.dataset.background = 'fin27';
    if (c.id === 'FIN.28') panel.dataset.background = 'fin28';
    if (c.id === 'FIN.29') panel.dataset.background = 'fin29';
    if (c.id === 'FIN.30') panel.dataset.background = 'fin30';
    if (c.id === 'FIN.31') panel.dataset.background = 'fin31';
    if (c.id === 'FIN.32') panel.dataset.background = 'fin32';
    if (c.id === 'FIN.33') panel.dataset.background = 'fin33';
    if (c.id === 'FIN.34') panel.dataset.background = 'fin34';
    if (c.id === 'FIN.35') panel.dataset.background = 'fin35';
    if (c.id === 'FIN.36') panel.dataset.background = 'fin36';
    if (c.id === 'FIN.37') panel.dataset.background = 'fin37';
    if (c.id === 'FIN.38') panel.dataset.background = 'fin38';
    if (c.id === 'FIN.39') panel.dataset.background = 'fin39';
    if (c.id === 'FIN.40') panel.dataset.background = 'fin40';
    if (c.id === 'FIN.41') panel.dataset.background = 'fin41';
    if (c.id === 'FIN.42') panel.dataset.background = 'fin42';
    if (c.id === 'FIN.43') panel.dataset.background = 'fin43';
    if (c.id === 'FIN.44') panel.dataset.background = 'fin44';
    if (c.id === 'FIN.45') panel.dataset.background = 'fin45';
    if (c.id === 'FIN.46') panel.dataset.background = 'fin46';
    if (c.id === 'FIN.47') panel.dataset.background = 'fin47';
    if (c.id === 'FIN.48') panel.dataset.background = 'fin48';
    if (c.id === 'FIN.49') panel.dataset.background = 'fin49';
    if (c.id === 'FIN.50') panel.dataset.background = 'fin50';
    if (c.id === 'FIN.51') panel.dataset.background = 'fin51';
    if (c.id === 'FIN.52') panel.dataset.background = 'fin52';
    if (c.id === 'FIN.53') panel.dataset.background = 'fin53';
    if (c.id === 'FIN.54') panel.dataset.background = 'fin54';
    if (c.id === 'FIN.55') panel.dataset.background = 'fin55';
    if (c.id === 'FIN.56') panel.dataset.background = 'fin56';
    if (c.id === 'FIN.57') panel.dataset.background = 'fin57';
    if (c.id === 'FIN.58') panel.dataset.background = 'fin58';
    if (c.id === 'FIN.59') panel.dataset.background = 'fin59';
    if (c.id === 'FIN.60') panel.dataset.background = 'fin60';
    if (c.id === 'FIN.61') panel.dataset.background = 'fin61';
    if (c.id === 'FIN.62') panel.dataset.background = 'fin62';
    if (c.id === 'FIN.63') panel.dataset.background = 'fin63';
    if (c.id === 'FIN.64') panel.dataset.background = 'fin64';
    if (c.id === 'FIN.65') panel.dataset.background = 'fin65';
    if (c.id === 'FIN.66') panel.dataset.background = 'fin66';
    if (c.id === 'FIN.67') panel.dataset.background = 'fin67';
    if (c.id === 'FIN.68') panel.dataset.background = 'fin68';
    if (c.id === 'FIN.69') panel.dataset.background = 'fin69';
    if (c.id === 'FIN.70') panel.dataset.background = 'fin70';
    if (c.id === 'FIN.71') panel.dataset.background = 'fin71';
    if (c.id === 'FIN.72') panel.dataset.background = 'fin72';
    if (c.id === 'FIN.73') panel.dataset.background = 'fin73';
    if (c.id === 'FIN.74') panel.dataset.background = 'fin74';
    if (c.id === 'FIN.75') panel.dataset.background = 'fin75';
    if (c.id === 'FIN.76') panel.dataset.background = 'fin76';
    if (c.id === 'FIN.77') panel.dataset.background = 'fin77';
    if (c.id === 'FIN.78') panel.dataset.background = 'fin78';
    if (c.id === 'FIN.79') panel.dataset.background = 'fin79';
    if (c.id === 'FIN.80') panel.dataset.background = 'fin80';
    if (c.id === 'FIN.81') panel.dataset.background = 'fin81';
    if (c.id === 'FIN.82') panel.dataset.background = 'fin82';
    if (c.id === 'FIN.83') panel.dataset.background = 'fin83';
    if (c.id === 'FIN.84') panel.dataset.background = 'fin84';
    if (c.id === 'FIN.85') panel.dataset.background = 'fin85';
    if (c.id === 'FIN.86') panel.dataset.background = 'fin86';
    if (c.id === 'FIN.87') panel.dataset.background = 'fin87';
    if (c.id === 'FIN.88') panel.dataset.background = 'fin88';
    if (c.id === 'FIN.89') panel.dataset.background = 'fin89';
    if (c.id === 'FIN.90') panel.dataset.background = 'fin90';
    if (c.id === 'FIN.91') panel.dataset.background = 'fin91';
    if (c.id === 'FIN.92') panel.dataset.background = 'fin92';
    if (c.id === 'FIN.93') panel.dataset.background = 'fin93';
    if (c.id === 'FIN.94') panel.dataset.background = 'fin94';
    if (c.id === 'FIN.95') panel.dataset.background = 'fin95';
    if (c.id === 'FIN.96') panel.dataset.background = 'fin96';
    if (c.id === 'FIN.97') panel.dataset.background = 'fin97';
    if (c.id === 'FIN.98') panel.dataset.background = 'fin98';
    if (c.id === 'FIN.99') panel.dataset.background = 'fin99';
    if (c.id === 'FIN.100') panel.dataset.background = 'fin100';
    if (c.id === 'FIN.101') panel.dataset.background = 'fin101';
    if (c.id === 'SOC.01') panel.dataset.background = 'soc01';
    if (c.id === 'SOC.02') panel.dataset.background = 'soc02';
    if (c.id === 'SOC.03') panel.dataset.background = 'soc03';
    if (c.id === 'SOC.04') panel.dataset.background = 'soc04';
    if (c.id === 'SOC.05') panel.dataset.background = 'soc05';
    if (c.id === 'SOC.06') panel.dataset.background = 'soc06';
    if (c.id === 'SOC.07') panel.dataset.background = 'soc07';
    if (c.id === 'SOC.08') panel.dataset.background = 'soc08';
    if (c.id === 'SOC.09') panel.dataset.background = 'soc09';
    if (c.id === 'SOC.10') panel.dataset.background = 'soc10';
    if (c.id === 'SOC.11') panel.dataset.background = 'soc11';
    if (c.id === 'SOC.12') panel.dataset.background = 'soc12';
    if (c.id === 'SOC.13') panel.dataset.background = 'soc13';
    if (c.id === 'SOC.14') panel.dataset.background = 'soc14';
    if (c.id === 'SOC.15') panel.dataset.background = 'soc15';
    if (c.id === 'SOC.16') panel.dataset.background = 'soc16';
    if (c.id === 'SOC.17') panel.dataset.background = 'soc17';
    if (c.id === 'SOC.18') panel.dataset.background = 'soc18';
    if (c.id === 'SOC.19') panel.dataset.background = 'soc19';
    if (c.id === 'SOC.20') panel.dataset.background = 'soc20';
    if (c.id === 'SOC.21') panel.dataset.background = 'soc21';
    if (c.id === 'SOC.22') panel.dataset.background = 'soc22';
    if (c.id === 'SOC.23') panel.dataset.background = 'soc23';
    if (c.id === 'SOC.24') panel.dataset.background = 'soc24';
    if (c.id === 'SOC.25') panel.dataset.background = 'soc25';
    if (c.id === 'SOC.26') panel.dataset.background = 'soc26';
    if (c.id === 'SOC.27') panel.dataset.background = 'soc27';
    if (c.id === 'SOC.28') panel.dataset.background = 'soc28';
    if (c.id === 'SOC.29') panel.dataset.background = 'soc29';
    if (c.id === 'SOC.30') panel.dataset.background = 'soc30';
    if (c.id === 'SOC.31') panel.dataset.background = 'soc31';
    if (c.id === 'SOC.32') panel.dataset.background = 'soc32';
    if (c.id === 'SOC.33') panel.dataset.background = 'soc33';
    if (c.id === 'SOC.34') panel.dataset.background = 'soc34';
    if (c.id === 'SOC.35') panel.dataset.background = 'soc35';
    if (c.id === 'SOC.36') panel.dataset.background = 'soc36';
    if (c.id === 'SOC.37') panel.dataset.background = 'soc37';
    if (c.id === 'SOC.38') panel.dataset.background = 'soc38';
    if (c.id === 'SOC.39') panel.dataset.background = 'soc39';
    if (c.id === 'SOC.40') panel.dataset.background = 'soc40';
    if (c.id === 'SOC.41') panel.dataset.background = 'soc41';
    if (c.id === 'SOC.42') panel.dataset.background = 'soc42';
    if (c.id === 'SOC.43') panel.dataset.background = 'soc43';
    if (c.id === 'SOC.44') panel.dataset.background = 'soc44';
    if (c.id === 'SOC.45') panel.dataset.background = 'soc45';
    if (c.id === 'SOC.46') panel.dataset.background = 'soc46';
    if (c.id === 'SOC.47') panel.dataset.background = 'soc47';
    if (c.id === 'LAB.01') panel.dataset.background = 'lab01';
    if (c.id === 'LAB.02') panel.dataset.background = 'lab02';
    if (c.id === 'LAB.03') panel.dataset.background = 'lab03';
    if (c.id === 'LAB.04') panel.dataset.background = 'lab04';
    if (c.id === 'LAB.05') panel.dataset.background = 'lab05';
    if (c.id === 'LAB.06') panel.dataset.background = 'lab06';
    if (c.id === 'LAB.07') panel.dataset.background = 'lab07';
    if (c.id === 'LAB.08') panel.dataset.background = 'lab08';
    if (c.id === 'LAB.09') panel.dataset.background = 'lab09';
    if (c.id === 'LAB.10') panel.dataset.background = 'lab10';
    if (c.id === 'EDU.01') panel.dataset.background = 'edu01';
    if (c.id === 'EDU.02') panel.dataset.background = 'edu02';
    if (c.id === 'EDU.03') panel.dataset.background = 'edu03';
    if (c.id === 'EDU.04') panel.dataset.background = 'edu04';
    if (c.id === 'EDU.05') panel.dataset.background = 'edu05';
    if (c.id === 'EDU.06') panel.dataset.background = 'edu06';
    if (c.id === 'SCI.01') panel.dataset.background = 'sci01';
    if (c.id === 'SCI.02') panel.dataset.background = 'sci02';
    if (c.id === 'SCI.03') panel.dataset.background = 'sci03';
    if (c.id === 'SCI.04') panel.dataset.background = 'sci04';
    if (c.id === 'SCI.05') panel.dataset.background = 'sci05';
    if (c.id === 'SCI.06') panel.dataset.background = 'sci06';
    if (c.id === 'SCI.07') panel.dataset.background = 'sci07';
    if (c.id === 'ICT.01') panel.dataset.background = 'ict01';
    if (c.id === 'ICT.02') panel.dataset.background = 'ict02';
    if (c.id === 'ICT.03') panel.dataset.background = 'ict03';
    if (c.id === 'ICT.04') panel.dataset.background = 'ict04';
    if (c.id === 'TRD.01') panel.dataset.background = 'trd01';
    if (c.id === 'TRD.02') panel.dataset.background = 'trd02';
    if (c.id === 'TRD.03') panel.dataset.background = 'trd03';
    if (c.id === 'TRD.04') panel.dataset.background = 'trd04';
    if (c.id === 'TRD.05') panel.dataset.background = 'trd05';
    if (c.id === 'TRD.06') panel.dataset.background = 'trd06';
    if (c.id === 'TRD.07') panel.dataset.background = 'trd07';
    if (c.id === 'TRD.08') panel.dataset.background = 'trd08';
    if (c.id === 'TRD.09') panel.dataset.background = 'trd09';
    if (c.id === 'URB.01') panel.dataset.background = 'urb01';
    if (c.id === 'URB.02') panel.dataset.background = 'urb02';
    if (c.id === 'URB.03') panel.dataset.background = 'urb03';
    if (c.id === 'URB.04') panel.dataset.background = 'urb04';
    const isPersonalMemo = c.id === 'BIO.15';
    panel.append(
      E('h3', (c.m?.name || c.id) + (isPersonalMemo ? '｜個人観察記録' : '｜公式指標と現在の状態')),
    );
    const rule = Object.prototype.hasOwnProperty.call(officialIndicatorRules, c.id)
      ? officialIndicatorRules[c.id]
      : null;
    if (rule) {
      panel.append(E('p', rule.org + ' ｜ ' + rule.kind + ' ｜ ' + rule.period, 'official-meta'));
      const citation = E('p', null, 'official-meta');
      citation.append(
        document.createTextNode('出典：'),
        safeLink(rule.source, rule.org + '・公式原典'),
      );
      if (rule.extra)
        citation.append(document.createTextNode(' ｜ '), safeLink(rule.extra, '追加公式資料'));
      panel.append(citation);
    }
    const rec = indicatorRecord(c, rule);
    const zones = rule ? indicatorZoneData(rule) : [];
    const index = rec.comparable ? indicatorZoneIndex(zones, rec.value) : -1;
    const summary = E('div', null, 'official-value-row');
    const number = E('div');
    number.append(
      E('small', '選択中の記録値', 'official-meta'),
      E('div', c.r ? c.b.value(c.r) : isPersonalMemo ? '— 未記録' : '— 未取得', 'official-big'),
    );
    if (c.r)
      number.append(
        E(
          'div',
          [indicatorPeriodLabel(c), c.b.type(c.r), c.b.source(c.r)].filter(Boolean).join(' ｜ '),
          'official-meta',
        ),
      );
    let status = isPersonalMemo ? '個人観察記録：公式統計ではない' : '原典未照合：評価保留';
    if (rule) {
      status = '公式基準・定義の参照';
      if (index >= 0) status = '参考分類：' + zones[index].name;
      else if (zones.length)
        status = !rec.numeric
          ? '値未確認：位置表示なし'
          : !rec.unitMatch
            ? '単位不一致：位置表示なし'
            : !rec.observationTypeMatch
              ? '観測種別不一致・未確認：位置表示なし'
              : rec.partial
                ? '暫定・不完全な集計：位置表示なし'
                : '基準範囲外：位置表示なし';
      if (index >= 0 && rec.partial) status = '暫定値の' + status;
    }
    if (!rec.periodMatch && c.r) status = '対象期間未確認：数値図の評価・位置表示なし';
    summary.append(number, E('div', status, 'official-state'));
    panel.append(summary);
    const scopeNote = indicatorScopeNote(c);
    if (scopeNote) panel.append(E('p', scopeNote, 'official-meta'));
    if (zones.length) {
      panel.dataset.displayType = 'band_scale';
      const scale = E('div', null, 'official-zones');
      scale.setAttribute('role', 'list');
      scale.setAttribute('aria-label', '公式指標の区分。' + status);
      const colors = ['#528ec8', '#4a9a78', '#c7a335', '#d58a3b', '#ca6554', '#b6456b'];
      for (const [i, z] of zones.entries()) {
        const cell = E('div', null, 'official-zone');
        cell.setAttribute('role', 'listitem');
        cell.style.setProperty('--zone', colors[Math.min(i, colors.length - 1)]);
        if (i === index) {
          cell.setAttribute('aria-current', 'true');
          cell.append(
            E(
              'span',
              '▼ ' + (rec.partial ? '暫定値 ' : '現在値 ') + rec.value + ' ' + rule.unit,
              'official-pointer',
            ),
          );
        }
        cell.append(E('strong', z.name), E('small', indicatorRange(z, rule.unit)));
        const track = E('div', null, 'official-track');
        if (i === index) {
          const dot = E('span', null, 'official-dot');
          const pos =
            z.lo !== null && z.hi !== null && z.hi > z.lo
              ? Math.max(0, Math.min(100, ((rec.value - z.lo) / (z.hi - z.lo)) * 100))
              : 50;
          dot.style.left = pos + '%';
          track.append(dot);
        }
        cell.append(track);
        scale.append(cell);
      }
      panel.append(scale);
      panel.append(
        E(
          'small',
          '区分図（各区分の幅は数値間隔に比例しません。開放区間のマーカーは区分内の目印です。）',
          'official-meta',
        ),
      );
    } else if (rule && indicatorComparisons[c.id]) {
      renderIndicatorComparison(panel, c, rec, indicatorComparisons[c.id]);
    } else if (rule && (indicatorAnomalyIds.includes(c.id) || indicatorSignedIds.includes(c.id))) {
      renderIndicatorAnomaly(panel, c, rec, rule);
    } else if (rule && indicatorAngleIds.includes(c.id)) {
      renderIndicatorAngle(panel, c);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorLayerRefs, c.id)) {
      renderIndicatorLayer(panel, indicatorLayerRefs[c.id]);
    } else if (rule && indicatorPowerIds.includes(c.id)) {
      renderIndicatorPower(panel);
    } else if (rule && indicatorFractionIds.includes(c.id)) {
      renderIndicatorFraction(panel, c, rec);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorMaturityRefs, c.id)) {
      renderIndicatorMaturity(panel, indicatorMaturityRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorCrossRates, c.id)) {
      renderIndicatorCrossRate(panel, rec, indicatorCrossRates[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorMagnitudeFilters, c.id)) {
      renderIndicatorMagnitudeFilter(panel, indicatorMagnitudeFilters[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorPressureRefs, c.id)) {
      renderIndicatorPressure(panel, indicatorPressureRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorWaveRefs, c.id)) {
      renderIndicatorWave(panel, indicatorWaveRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorTideRefs, c.id)) {
      renderIndicatorTide(panel, indicatorTideRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorQuantileRefs, c.id)) {
      renderIndicatorQuantile(panel, indicatorQuantileRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorShareRefs, c.id)) {
      renderIndicatorShare(panel, rec, indicatorShareRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorRatioRefs, c.id)) {
      renderIndicatorRatio(panel, indicatorRatioRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorBaseRefs, c.id)) {
      renderIndicatorBase(panel, indicatorBaseRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorGasRefs, c.id)) {
      renderIndicatorGas(panel, indicatorGasRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorDurationRefs, c.id)) {
      renderIndicatorDuration(panel, rec, indicatorDurationRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorSolarRefs, c.id)) {
      renderIndicatorSolar(panel, indicatorSolarRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorDirectionRefs, c.id)) {
      renderIndicatorDirection(panel, indicatorDirectionRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorGridPowerRefs, c.id)) {
      renderIndicatorGridPower(panel, indicatorGridPowerRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorScienceRefs, c.id)) {
      renderIndicatorScience(panel, indicatorScienceRefs[c.id]);
    } else if (rule && Object.prototype.hasOwnProperty.call(indicatorProcessRefs, c.id)) {
      renderIndicatorProcess(panel, indicatorProcessRefs[c.id]);
    } else if (
      Object.prototype.hasOwnProperty.call(indicatorFinalRefs, c.id) &&
      (rule || isPersonalMemo)
    ) {
      renderIndicatorFinal(panel, indicatorFinalRefs[c.id]);
    } else if (isPersonalMemo) {
      panel.dataset.displayType = 'personal_observation';
      panel.append(E('span', '観察記録の定義を確認中'));
    } else {
      panel.dataset.displayType = rule ? 'reference_definition' : 'pending';
      const flow = E('div', null, 'official-flow');
      flow.append(
        E('span', '① 選択値'),
        E('span', '② ' + (rule ? '公式定義・条件' : '原典照合中')),
        E('span', '③ ' + (rule ? '適用条件の確認' : '評価保留')),
      );
      panel.append(flow);
    }
    if (isPersonalMemo) {
      panel.append(
        E(
          'p',
          '原典は本人の観察記録。未記録は欠測であり、公式統計・数値評価の対象外。',
          'official-reference',
        ),
      );
    } else if (!rule) {
      panel.append(
        E(
          'p',
          '個別原典の照合未完了（基準なしとは限りません）。架空の境界値は設定しません。',
          'official-reference',
        ),
      );
    } else {
      if (rule.reference) panel.append(E('p', rule.reference, 'official-reference'));
      panel.append(
        E(
          'p',
          rule.note + ' 選択系列の参考比較であり、公式の警報・適合判定ではありません。',
          'official-meta',
        ),
      );
      panel.append(
        E('small', '試験公開版：原典・適用条件の最終監査は継続中です。', 'official-meta'),
      );
    }
    c.depthSelector.append(panel);
  }

  function renderDepthSelector(c) {
    const root = c.depthSelector;
    if (!root) return;
    const active = root.querySelector(':focus');
    const activeLevel = active?.dataset.level;
    root.replaceChildren();
    renderOfficialIndicator(c);
    root.append(
      E('h3', '理解したい深さを選択'),
      E('small', '時間・バーは学習量の目安です（達成率ではありません）。'),
    );
    const grid = E('div', null, 'world-depth-grid');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', '理解したい深さを選択');
    for (const [level, title, subtitle, color, amount] of depthChoices) {
      const available = depthReady(c, level);
      const card = button('', () => selectDepth(c, level));
      card.className = 'world-depth-card';
      card.dataset.level = level;
      card.style.setProperty('--depth-color', color);
      card.setAttribute('aria-pressed', String(c.depth === level));
      card.disabled = !available;
      const label = E('strong', title + (c.depth === level ? '　✓ 選択中' : ''));
      const note = E('span', available ? subtitle : '準備中');
      const track = E('span', null, 'world-depth-track');
      const fill = E('span');
      fill.style.width = amount + '%';
      track.setAttribute('aria-hidden', 'true');
      track.append(fill);
      card.append(label, note, track);
      grid.append(card);
    }
    root.append(grid);
    if (activeLevel) root.querySelector('[data-level="' + activeLevel + '"]')?.focus();
  }
  function renderDepth(c) {
    const data = c.entry.learning_depth[c.depth];
    const wrap = E('article', null, 'world526-article');
    const choice = depthChoices.find((item) => item[0] === c.depth);
    wrap.append(E('h2', choice[1] + ' ｜ ' + c.entry.title_ja, 'world526-title'));
    if (c.depth === 'L3') {
      for (const ref of data.chapters) {
        const chapter = c.entry.article.sections[ref.tab][ref.index];
        const node = E('section', null, 'world526-chapter');
        node.append(E('h3', chapter.title));
        for (const block of ref.blocks) renderDepthBlock(node, c, chapter.blocks[block.index]);
        const sources = E('p', null, 'world526-note');
        for (const id of chapter.refs) {
          const source = c.entry.references.find((item) => item.id === id);
          sources.append(safeLink(source.url, source.organization + ' ' + id), E('span', '　'));
        }
        if (chapter.refs.length) node.append(sources);
        node.append(button('専門探究で章全体を読む', () => selectDepth(c, 'L4', ref)));
        wrap.append(node);
      }
    } else {
      for (const paragraph of data.paragraphs) prose526(wrap, paragraph);
      for (const id of data.figures) figure526(wrap, c.entry, id);
      wrap.append(E('h3', '関連する章'));
      for (const ref of data.chapters)
        wrap.append(button(ref.title, () => selectDepth(c, 'L4', ref)));
      wrap.append(E('h3', 'この解説の出典'));
      for (const id of data.refs) {
        const ref = c.entry.references.find((item) => item.id === id);
        const line = E('p');
        line.append(safeLink(ref.url, ref.organization + ' ｜ ' + ref.title));
        wrap.append(line);
      }
    }
    const actions = E('div', null, 'world523-actions');
    const next = 'L' + (Number(c.depth.slice(1)) + 1);
    if (next !== 'L4' && depthReady(c, next))
      actions.append(button('次の深さへ', () => selectDepth(c, next)));
    actions.append(
      button('専門探究を開く', () => selectDepth(c, 'L4')),
      button('出典を見る', () => footer.scrollIntoView({ block: 'start' })),
    );
    wrap.append(actions);
    body.append(wrap);
    related(body, c);
  }
  function renderDepthBlock(node, c, block) {
    if (block.type === 'text') prose526(node, block.text);
    else if (block.type === 'key') prose526(node, block.text, 'world526-key');
    else if (block.type === 'math') mathNode526(node, block.latex, block.note);
    else if (block.type === 'figure') figure526(node, c.entry, block.id);
    else if (block.type === 'simulation') sim526(node, block.id);
    else if (block.type === 'quiz') {
      const details = E('details', null, 'world526-quiz');
      details.append(E('summary', '理解度チェック｜' + block.question), E('p', block.answer));
      node.append(details);
    }
  }

  function rich526(c) {
    const a = c.entry.article,
      tab = ['basic', 'theory', 'evaluation', 'practice'][c.tab],
      sections = a.sections?.[tab] || [];
    let wrap = E('article', null, 'world526-article');
    body.append(wrap);
    if (c.tab === 0) {
      wrap.append(
        E('p', 'WORLD OBSERVATION ENCYCLOPEDIA / ' + c.id, 'world526-kicker'),
        E('h2', a.title || c.entry.title_ja, 'world526-title'),
        E('p', a.lead, 'world526-lead'),
      );
    } else
      wrap.append(
        E(
          'p',
          c.entry.title_ja + ' ｜ ' + ['基本解説', '原理・数式', '数値の評価', '実務・資格'][c.tab],
          'world526-kicker',
        ),
      );
    let toc = E('nav', null, 'world526-toc');
    toc.setAttribute('aria-label', '章内目次');
    toc.append(E('strong', 'このタブの目次'));
    wrap.append(toc);
    sections.forEach((s, i) => {
      let node = E('section', null, 'world526-chapter');
      let h = E('h3', s.title);
      h.id = 'world526-chapter-' + i;
      node.append(E('small', s.depth, 'world526-depth'), h);
      let btn = button(s.title, () => h.scrollIntoView({ block: 'start', behavior: 'smooth' }));
      toc.append(btn);
      for (let b of s.blocks) {
        if (b.type === 'text') prose526(node, b.text);
        else if (b.type === 'key') prose526(node, b.text, 'world526-key');
        else if (b.type === 'math') mathNode526(node, b.latex, b.note);
        else if (b.type === 'figure') figure526(node, c.entry, b.id);
        else if (b.type === 'simulation') sim526(node, b.id);
        else if (b.type === 'quiz') {
          let d = E('details', null, 'world526-quiz');
          d.append(E('summary', '理解度チェック｜' + b.question), E('p', b.answer));
          node.append(d);
        }
      }
      if (s.refs?.length) {
        let notes = E('p', null, 'world526-note');
        notes.append(document.createTextNode('章の参考資料：'));
        for (let ref of s.refs) {
          let r = c.entry.references?.find((x) => x.id === ref);
          if (r) {
            notes.append(
              safeLink(r.url, r.organization + ' ' + ref),
              document.createTextNode('　'),
            );
          }
        }
        node.append(notes);
      }
      wrap.append(node);
    });
    if (c.tab === 0) related(body, c);
    if (c.tab === 2) {
      /* existing data comparison remains authoritative */
    }
    if (c.tab === 3) {
      body.append(E('h3', '関連資格（学習上の目安）'));
      let qs = c.b.qualifications();
      for (let q of c.entry.qualifications || []) {
        let m = qs.find((x) => x.id === q.id);
        body.append(
          E(
            'p',
            (m?.name || q.name) +
              ' ｜ ' +
              '★'.repeat(q.stars) +
              '☆'.repeat(5 - q.stars) +
              ' ｜ ' +
              q.theme,
          ),
        );
      }
      body.append(E('small', '関連過去問：個別問題の照合済み登録なし。'));
      related(body, c);
    }
  }

  function draw(c) {
    if (context !== c) return;
    drawContent526(c);
    if (!c.entry) return;
    const rgb = getComputedStyle(dialog).backgroundColor.match(/\d+(?:\.\d+)?/g);
    if (rgb && rgb.length >= 3) {
      const [r, g, b] = rgb.map(Number);
      dialog.classList.toggle('world526-dark-ink', r * 0.2126 + g * 0.7152 + b * 0.0722 < 128);
    }
    applyEditorial526(body, c.entry);
    if (body.querySelector('.world526-emphasis')) {
      const article = body.querySelector('.world526-article');
      (article || body).prepend(editorialLegend526());
    }
    studyTools526(body, c.entry);
  }
  function drawContent526(c) {
    if (context !== c) return;
    body.replaceChildren();
    if (c.depthSelector) {
      renderDepthSelector(c);
      tabbar.hidden = c.depth !== 'L4';
      tabbar.style.display = tabbar.hidden ? 'none' : '';
      if (c.depth !== 'L4' && depthReady(c, c.depth)) {
        body.setAttribute('role', 'region');
        body.removeAttribute('aria-labelledby');
        body.setAttribute('aria-label', '段階別学習内容');
        renderDepth(c);
        return;
      }
      body.setAttribute('role', 'tabpanel');
      body.removeAttribute('aria-label');
    }
    body.setAttribute('aria-labelledby', 'world523-tab-' + c.tab);
    for (let [i, b] of [...tabbar.children].entries()) {
      b.setAttribute('aria-selected', String(i === c.tab));
      b.tabIndex = i === c.tab ? 0 : -1;
    }
    let e = c.entry;
    if (c.tab === 2) {
      if (e?.article) {
        if (c.id === 'WX.01') evalVisual526(c);
        evaluate(c);
        rich526(c);
      } else evaluate(c);
      return;
    }
    if (e?.article) {
      rich526(c);
      return;
    }
    if (!e) {
      body.append(
        E(
          'p',
          c.error
            ? '解説の読み込み失敗：' + c.error
            : c.loading
              ? '解説を読み込み中…'
              : '解説準備中。未作成の内容や数値を生成して表示しません。',
        ),
      );
      return;
    }
    if (c.tab === 0) {
      for (let [k, v] of [
        ['一言でいうと', e.summary],
        ['正式な定義', e.definition],
        ['観測目的', e.purpose],
        ['単位の意味', e.unit_explanation],
        ['主な変動要因', e.factors],
        ['上昇時の意味', e.high_meaning],
        ['低下時の意味', e.low_meaning],
        ['身近な具体例', e.example],
      ])
        section(body, k, v, true);
      related(body, c);
    } else if (c.tab === 1) {
      for (let [k, v] of [
        ['基本原理', e.principle],
        ['発生メカニズム', e.mechanism],
        ['観測・算出方法', e.measurement],
        ['観測機器', e.instruments],
        ['測定・計算上の注意', e.cautions],
        ['関連分野', e.disciplines],
      ])
        section(body, k, v, true);
      if (e.formulas?.length) {
        body.append(E('h3', '数式・記号'));
        for (let f of e.formulas) formula(body, f);
      }
      figures(body, e);
    } else {
      for (let [k, v] of [
        ['関連技術・産業・社会での利用', e.applications],
        ['自治体技術職との関連', e.municipal_relevance],
        ['電気設備との関連', e.electrical_relevance],
      ])
        section(body, k, v, true);
      body.append(E('h3', '関連資格（学習上の目安）'));
      let qs = c.b.qualifications();
      for (let q of e.qualifications || []) {
        let m = qs.find((x) => x.id === q.id);
        if (m)
          body.append(
            E(
              'p',
              m.name + ' ｜ ' + '★'.repeat(q.stars) + '☆'.repeat(5 - q.stars) + ' ｜ ' + q.theme,
            ),
          );
        else body.append(E('small', q.name + '：資格マスタ未照合'));
      }
      body.append(E('small', '関連過去問：個別問題の照合済み登録なし。推測リンクは表示しません。'));
      related(body, c);
    }
  }
  async function loadSeries(c, ticket) {
    if (!c.b.ensureMetric || !c.b.osakaAirSupports?.(c.id)) return;
    c.seriesLoading = true;
    c.seriesError = '';
    showHeader(c);
    try {
      const result = await c.b.ensureMetric(c.id, c.day);
      if (context !== c || ticket !== serial || !dialog.open) return;
      const selected = c.r?.record_id;
      c.rows = result.rows;
      c.r = c.rows.find((r) => r.record_id === selected) || c.rows[0] || null;
      c.seriesPrior = result.prior;
      c.seriesIndex = result.index;
      c.seriesStates = result.states;
    } catch (err) {
      if (context === c && ticket === serial) c.seriesError = err.message;
    } finally {
      if (context === c && ticket === serial && dialog.open) {
        c.seriesLoading = false;
        showHeader(c);
        draw(c);
      }
    }
  }
  function open(b, id, day, r = null, icon = null, trigger = null) {
    let m = b.metric(id);
    if (!m) return;
    if (context?.depthSelector) rememberDepth(context);
    let ticket = shell('観測項目詳細解説', trigger),
      rows = b.records(id, day);
    if (r && !rows.includes(r)) rows = [r, ...rows];
    let c = {
      b,
      id,
      m,
      day,
      r: r || rows[0] || null,
      rows,
      icon,
      tab: depthMemory.get(id)?.tab ?? 0,
      depth: 'L4',
      depthPositions: depthMemory.get(id)?.positions || {},
      loading: true,
      entry: null,
      history: null,
      days: 0,
      request: 0,
      busy: false,
    };
    context = c;
    tabbar.setAttribute('role', 'tablist');
    body.setAttribute('role', 'tabpanel');
    body.id = 'world523-panel';
    for (let [i, t] of ['基本解説', '原理・数式', '数値の評価', '実務・資格'].entries()) {
      let bt = button(t, () => {
        c.positions ??= {};
        c.positions[c.tab] = dialog.scrollTop;
        c.tab = i;
        draw(c);
        dialog.scrollTop = c.positions[i] ?? 0;
      });
      bt.setAttribute('role', 'tab');
      bt.setAttribute('aria-controls', 'world523-panel');
      bt.id = 'world523-tab-' + i;
      bt.onkeydown = (e) => {
        if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
          e.preventDefault();
          c.tab =
            e.key === 'Home' ? 0 : e.key === 'End' ? 3 : (i + (e.key === 'ArrowRight' ? 1 : 3)) % 4;
          draw(c);
          tabbar.children[c.tab].focus();
        }
      };
      tabbar.append(bt);
    }
    header.before(button('百科事典一覧へ戻る', () => index(b, day, null)));
    showHeader(c);
    let intro = E('div');
    tabbar.before(intro);
    intro.append(wikipedia528(c), E('h3', 'Study Portal 専門百科事典'));
    c.depthSelector = E('section');
    tabbar.before(c.depthSelector);
    studyFooter(c);
    draw(c);
    void loadSeries(c, ticket);
    (async () => {
      try {
        let result = await resolve528(c);
        c.entry = result.entry;
        c.error = result.error;
        if (c.entry && c.error) c.editorialFallback = true;
      } catch (e) {
        c.error = e.message;
      } finally {
        c.loading = false;
        if (context === c && ticket === serial) {
          showHeader(c);
          intro.replaceChildren(wikipedia528(c), E('h3', 'Study Portal 専門百科事典'));
          const savedDepth = depthMemory.get(id)?.level;
          c.depth =
            savedDepth && depthReady(c, savedDepth)
              ? savedDepth
              : c.entry?.learning_depth
                ? 'L1'
                : 'L4';
          studyFooter(c);
          draw(c);
          if (savedDepth && Object.hasOwn(c.depthPositions, c.depth)) {
            dialog.scrollTop = c.depthPositions[c.depth];
          }
        }
      }
    })();
  }

  function index(b, day, trigger) {
    if (context?.depthSelector) rememberDepth(context);
    let ticket = shell('世界観測百科事典・整備率', trigger);
    context = null;
    body.append(E('p', '整備状況を読み込み中…'));
    (async () => {
      try {
        const mf = await json('manifest.json');
        if (ticket !== serial) return;
        body.replaceChildren();
        const merged = { ...mf.items };
        await loadMeta528(b.catalog);
        if (ticket !== serial) return;
        for (const m of b.catalog) {
          const v = meta528.get(m.id)?.value;
          if (v && v.revision > (mf.items[m.id]?.revision || (mf.items[m.id]?.file ? 1 : 0)))
            merged[m.id] = {
              status: v.status,
              revision: v.revision,
              file: 'items/' + m.id + '.json',
            };
        }
        if (fallback524.has('manifest.json'))
          body.append(E('small', '公開マニフェスト未取得：同梱台帳を基準に表示中。'));
        const progress = E('p', null, 'world528-progress');
        progress.setAttribute('role', 'status');
        const summary = E('div'),
          search = E('input'),
          filter = E('select'),
          list = E('div');
        search.type = 'search';
        search.placeholder = 'ID・名称・分類を検索';
        for (let [v, t] of [
          ['all', '全項目'],
          ['ready', '解説あり'],
          ['missing', '未作成'],
          ['favorite', 'お気に入り'],
          ['review', '要復習'],
        ])
          filter.append(new Option(t, v));
        body.append(progress, summary, search, filter, list);
        let st = b.study(),
          done = 0,
          failed = 0,
          next = 0;
        const total = b.catalog.length;
        const current = () => ticket === serial && dialog.open;
        function status(id) {
          return merged[id]?.status || '未作成';
        }
        function counts() {
          summary.replaceChildren();
          let count = Object.fromEntries(STATUS528.map((s) => [s, 0]));
          for (let m of b.catalog) count[status(m.id)] = (count[status(m.id)] || 0) + 1;
          table(summary, [
            ['全観測項目', String(total)],
            ...Object.entries(count),
            [
              '理解済み',
              b.catalog.filter((m) => st[m.id]?.status === '理解済み').length + ' / ' + total,
            ],
            ['お気に入り', String(b.catalog.filter((m) => st[m.id]?.favorite).length)],
          ]);
          progress.textContent =
            '個別整備情報：' +
            done +
            '/' +
            total +
            ' 確認' +
            (failed ? ' ｜ ' + failed + '件未確認（既存台帳・保存済み整備情報を使用）' : '') +
            (done < total ? ' ｜ 集計更新中' : ' ｜ 確認終了。本文は開いた項目だけ取得します。');
        }
        function render() {
          let expanded = new Map(
            [...list.querySelectorAll('details')].map((d) => [d.dataset.group, d.open]),
          );
          list.replaceChildren();
          let q = search.value.trim().toLowerCase(),
            f = filter.value;
          for (let [code, name] of Object.entries(b.groups)) {
            let ms = b.catalog.filter((m) => m.category === code),
              items = ms.filter(
                (m) =>
                  (!q || (m.id + ' ' + m.name + ' ' + name).toLowerCase().includes(q)) &&
                  (f === 'all' ||
                    (f === 'ready' && status(m.id) !== '未作成') ||
                    (f === 'missing' && status(m.id) === '未作成') ||
                    (f === 'favorite' && st[m.id]?.favorite) ||
                    (f === 'review' && st[m.id]?.status === '要復習')),
              );
            if (!items.length) continue;
            let d = E('details');
            d.dataset.group = code;
            d.open = !!q || f !== 'all' || expanded.get(code) === true;
            d.append(
              E(
                'summary',
                name +
                  ' ｜ 解説あり ' +
                  ms.filter((m) => status(m.id) !== '未作成').length +
                  '/' +
                  ms.length +
                  ' ｜ 理解済み ' +
                  ms.filter((m) => st[m.id]?.status === '理解済み').length +
                  '/' +
                  ms.length,
              ),
            );
            for (let m of items) {
              let p = E('p');
              p.append(
                button(m.id + ' ' + m.name, () => open(b, m.id, day, null, null, null)),
                E('small', status(m.id) + ' ｜ ' + (st[m.id]?.status || '未学習')),
              );
              d.append(p);
            }
            list.append(d);
          }
        }
        search.oninput = render;
        filter.onchange = render;
        counts();
        render();
        let dirty = false,
          lastPaint = 0;
        async function worker() {
          while (current() && next < total && !(done >= 24 && failed === done)) {
            const m = b.catalog[next++];
            try {
              let result = await status528(m);
              if (!result.confirmed) failed++;
              let v = result.value;
              if (
                v &&
                v.revision > (mf.items[m.id]?.revision || (mf.items[m.id]?.file ? 1 : 0)) &&
                v.revision >= (merged[m.id]?.revision || 0)
              ) {
                merged[m.id] = {
                  status: v.status,
                  revision: v.revision,
                  file: 'items/' + m.id + '.json',
                };
                dirty = true;
              }
            } catch (e) {
              failed++;
            }
            done++;
            if (!current()) return;
            if (Date.now() - lastPaint > 250) {
              counts();
              if (dirty) {
                render();
                dirty = false;
              }
              lastPaint = Date.now();
            }
          }
        }
        await Promise.all(Array.from({ length: Math.min(12, total) }, worker));
        await saveMeta528();
        if (current()) {
          counts();
          if (done < total)
            progress.append(
              document.createTextNode(' ｜ 通信不良のため残り未確認。再度一覧を開いて再試行。'),
            );
          if (dirty) render();
        }
      } catch (e) {
        if (ticket === serial) body.replaceChildren(E('p', '整備台帳読込失敗：' + e.message));
      }
    })();
  }

  window.WorldEncyclopedia = { open, index, summaryStats };
})();
