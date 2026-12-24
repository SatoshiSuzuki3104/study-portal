/* Staged loader: retain the existing diary, observation and analysis contracts. */
(() => {
  const byId = (id) => document.getElementById(id);
  const panes = {
    diary: byId('diary418Pane'),
    log: byId('world527LogPane'),
    stats: byId('world527StatsPane'),
  };
  if (Object.values(panes).some((pane) => !pane)) return;
  const targets = [
    byId('world527DateNav'),
    byId('world502DiarySummary')?.closest('section'),
    byId('world500LogContent'),
    byId('world500StatsContent'),
  ].filter((node) => node && !node.inert);
  for (const node of targets) node.inert = true;
  const statuses = Object.values(panes).map((pane) => {
    const root = document.createElement('div');
    root.className = 'muted';
    root.setAttribute('role', 'status');
    root.hidden = true;
    const message = document.createElement('span');
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'small';
    retry.textContent = '再試行';
    retry.hidden = true;
    retry.onclick = () => {
      loading = load();
    };
    root.append(message, retry);
    pane.prepend(root);
    return { root, message, retry };
  });

  let state = 'idle';
  let catalogLoading;
  let selectedDate = '';
  let loading;
  function show(message, canRetry = false) {
    for (const status of statuses) {
      status.root.hidden = !message;
      status.message.textContent = message;
      status.retry.hidden = !canRetry;
    }
  }
  function script(url) {
    return new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.charset = 'utf-8';
      tag.src = url;
      tag.onload = resolve;
      tag.onerror = () => {
        tag.remove();
        reject(Error('読み込み失敗'));
      };
      document.head.append(tag);
    });
  }
  function loadCatalog() {
    catalogLoading ??= script('world500-catalog.js?v=6.0').catch((error) => {
      catalogLoading = undefined;
      throw error;
    });
    return catalogLoading;
  }
  window.world500ResolveLegacyMetricName = async (name) => {
    await loadCatalog();
    const matches = WORLD500_CATALOG.filter((metric) => metric.name === name);
    return matches.length === 1 ? matches[0].id : null;
  };
  function visibleTab() {
    return Object.keys(panes).find((key) => !panes[key].hidden);
  }
  function rememberDate(date) {
    const input = byId('diary418Date');
    if (input) {
      input.value = date;
      if (input.value) {
        selectedDate = input.value;
        byId('world500Date').value = selectedDate;
      }
    }
  }
  const enter = (tab) => {
    if (Object.hasOwn(panes, tab) && !panes[tab].hidden && state === 'idle') loading = load();
  };
  function open(tab, date) {
    rememberDate(date);
    if (typeof setMode40 === 'function' && panes[tab].hidden)
      setMode40(tab === 'log' ? 'world' : 'diary');
    enter(tab);
  }
  const openLog = (date) => {
    open('log', date);
    window.scrollTo(0, 0);
  };
  const openDiary = (date) => open('diary', date);
  window.nexusExpansionWorldReady = () => loading;
  window.world527Enter = enter;
  window.world500OpenLog = openLog;
  window.world500OpenDiary = openDiary;
  const openEncyclopedia = async (id) => {
    if (panes.log.hidden) setMode40('world');
    if (state === 'idle' || state === 'failed') loading = load();
    await loading;
    if (window.nexusWorldEncyclopedia === openEncyclopedia) throw Error('百科事典の読み込み失敗');
    if (!panes.log.hidden) await window.nexusWorldEncyclopedia(id, byId('modeWorld'));
  };
  window.nexusWorldEncyclopedia = openEncyclopedia;

  async function load() {
    if (state !== 'idle' && state !== 'failed') return;
    if (!visibleTab()) return;
    state = 'loading';
    selectedDate = selectedDate || byId('diary418Date')?.value || '';
    show('世界観測・解析を読み込み中…');
    try {
      await loadCatalog();
      if (typeof WORLD500_CATALOG === 'undefined') {
        state = 'broken';
        show('観測台帳の初期化に失敗しました。ページを再読み込みしてください。');
        return;
      }
      await script(
        'world500.js?v=6.0-regression-8-clock-axis-10-mobile-layout-audit-analysis-chart-datum-gaps-audit-collapse-finite-event-ledger-chart-details-egress485-analytics-layers-observation-cards-backdrop566-observation-quality-intelligence-home-legacy-snapshot-observation-list-science-area-all1-chart-preview1-forecast-history1-precision529-wx-area1',
      );
    } catch (_) {
      state = 'failed';
      show('世界観測を読み込めませんでした。通信を確認してください。', true);
      return;
    }
    if (
      window.world527Enter === enter ||
      window.world500OpenLog === openLog ||
      window.world500OpenDiary === openDiary ||
      typeof window.world500SetDate !== 'function'
    ) {
      state = 'broken';
      show('世界観測の初期化に失敗しました。ページを再読み込みしてください。');
      return;
    }
    state = 'ready';
    if (selectedDate) window.world500SetDate(selectedDate, false);
    for (const node of targets) node.inert = false;
    show('');
    const tab = visibleTab();
    if (tab) window.world527Enter(tab);
  }

  if (visibleTab()) loading = load();
})();
