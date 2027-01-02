// Daily totals are explicitly supplied by the user; never estimate missing steps.
export const MALE_AVERAGES = { adult: 7763, thirties: 8880, workingAge: 8564 };
const SOURCE = 'https://www.mhlw.go.jp/content/001742495.pdf#page=52';
const MAX_DAYS = 3660;
const CLOUD_WINDOW = 124;
const DAY = 86400000;

export function jstDate(now = Date.now(), offset = 0) {
  return new Date(now + 9 * 3600000 + offset * DAY).toISOString().slice(0, 10);
}

export function validDay(date) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date
  );
}

function validSteps(steps) {
  return Number.isSafeInteger(steps) && steps >= 0 && steps <= 1000000;
}

export function parseStepsCsv(csv, today = jstDate()) {
  const lines = csv
    .replace(/^\uFEFF/, '')
    .trim()
    .split(/\r?\n/);
  if (
    lines.shift()?.trim().toLowerCase() !== 'date,steps' ||
    !lines.length ||
    lines.length > MAX_DAYS
  )
    throw Error('CSVの先頭行は date,steps とし、日別集計値を入力してください。');
  const values = {};
  for (const line of lines) {
    const [date, value, ...extra] = line.trim().split(',');
    const steps = Number(value);
    if (
      extra.length ||
      !validDay(date) ||
      date > today ||
      !/^\d+$/.test(value || '') ||
      !validSteps(steps)
    )
      throw Error('CSVに不正な日付または歩数があります。');
    if (Object.hasOwn(values, date) && values[date] !== steps)
      throw Error('CSV内に同日の異なる歩数があります。');
    values[date] = steps;
  }
  return values;
}

export function addTotals(existing, totals, now = new Date().toISOString()) {
  const next = { ...existing };
  for (const [date, steps] of Object.entries(totals)) {
    if (Object.hasOwn(next, date) && next[date].steps !== steps)
      throw Error(date + ' の記録が異なります。手動で修正してから取り込んでください。');
    if (!Object.hasOwn(next, date)) next[date] = { steps, source: 'CSV', updated: now };
  }
  if (Object.keys(next).length > MAX_DAYS) throw Error('記録の保存上限に達しました。');
  return next;
}

// The previous app version accepts the unchanged source enum and ignores method.
export function parsePhoneFragment(hash, today = jstDate()) {
  const match = /^#nx-steps-v1=([a-f0-9]{32})\/(\d{4}-\d{2}-\d{2})\/(\d{1,7})$/.exec(hash);
  if (!match || !validDay(match[2]) || match[2] > today || !validSteps(Number(match[3])))
    throw Error('スマホ連携データが無効です。');
  return { token: match[1], date: match[2], steps: Number(match[3]) };
}

export function acceptPhoneTotal(existing, payload, token, now = new Date().toISOString()) {
  if (!token || payload.token !== token) throw Error('この保存先のスマホ連携が無効です。');
  if (
    !validDay(payload.date) ||
    payload.date > jstDate(Date.parse(now)) ||
    !validSteps(payload.steps)
  )
    throw Error('スマホ連携データが無効です。');
  const old = existing[payload.date];
  if (old?.steps === payload.steps) return existing;
  if (old && (old.method !== 'phone-v1' || old.steps > payload.steps))
    throw Error('既存の歩数と競合しました。手動で確認してください。');
  return {
    ...existing,
    [payload.date]: { steps: payload.steps, source: '手入力', method: 'phone-v1', updated: now },
  };
}

// Automatic cloud storage is a bounded, reproducible display cache, not the archive.
function cloudRows(totals, first, last) {
  if (!Array.isArray(totals) || totals.length > CLOUD_WINDOW)
    throw Error('クラウド歩数が無効です。');
  const next = {};
  for (const row of totals) {
    if (
      !row ||
      !validDay(row.date) ||
      row.date < first ||
      row.date > last ||
      !validSteps(row.steps) ||
      !Number.isFinite(Date.parse(row.updated)) ||
      Object.hasOwn(next, row.date)
    )
      throw Error('クラウド歩数が無効です。');
    const parts = row.periods;
    if (
      parts != null &&
      (!Array.isArray(parts) ||
        parts.length !== 3 ||
        !parts.every(validSteps) ||
        parts[0] + parts[1] + parts[2] !== row.steps)
    )
      throw Error('時間帯別の歩数が無効です。');
    next[row.date] = {
      ...(parts ? { periods: parts } : {}),
      steps: row.steps,
      source: '手入力',
      method: 'phone-cloud-v1',
      updated: row.updated,
    };
  }
  return next;
}

export function applyCloudDelta(cache, response, today = jstDate()) {
  const revision = response?.revision;
  if (!Number.isSafeInteger(revision) || revision < 0 || typeof response.linked !== 'boolean')
    throw Error('クラウド応答が無効です。');
  const first = jstDate(Date.parse(today), 1 - CLOUD_WINDOW);
  const incoming = cloudRows(response.totals, first, today);
  if (cache && revision < cache.revision) return cache;
  const records = Object.fromEntries(
    Object.entries(cache?.records || {}).filter(([day]) => day >= first && day <= today),
  );
  for (const [day, row] of Object.entries(incoming)) {
    if (records[day]?.steps > row.steps) throw Error('クラウド歩数が減少しました。');
    records[day] = row;
  }
  return { revision, records, linked: response.linked };
}

// Local records are authoritative for conflicts. This combined view is never written to
// the legacy 3660-entry key, so full manual/CSV/legacy histories remain intact.
export function mergeCloudTotals(existing, totals, today = jstDate()) {
  const incoming = cloudRows(totals, jstDate(Date.parse(today), 1 - CLOUD_WINDOW), today);
  return combineCloudRecords(existing, incoming);
}

function combineCloudRecords(existing, incoming) {
  const next = { ...existing };
  let conflicts = 0;
  let changed = false;
  for (const [date, row] of Object.entries(incoming)) {
    const old = next[date];
    if (old?.steps === row.steps) {
      if (row.periods) {
        next[date] = { ...old, periods: row.periods };
        changed = true;
      }
      continue;
    }
    if (old && (old.method !== 'phone-cloud-v1' || old.steps > row.steps)) {
      conflicts++;
      continue;
    }
    next[date] = row;
    changed = true;
  }
  return { records: changed ? next : existing, conflicts };
}

export function archiveCsv(totals, month, today = jstDate()) {
  const first = month + '-01';
  if (!validDay(first) || first > today) throw Error('対象月が無効です。');
  const last = month === today.slice(0, 7) ? today : month + '-31';
  const rows = cloudRows(totals, first, last);
  return ['date,steps', ...Object.entries(rows).map(([date, row]) => date + ',' + row.steps)].join(
    '\n',
  );
}

export function graphSeries(records, mode, now = Date.now()) {
  if (mode === 'day') {
    return Array.from({ length: 7 }, (_, index) => {
      const date = jstDate(now, index - 6);
      return {
        label: date.slice(5),
        ...(records[date]?.periods ? { periods: records[date].periods } : {}),
        value: records[date]?.steps ?? null,
        count: records[date] ? 1 : 0,
        total: 1,
      };
    });
  }
  const [year, month, day] = jstDate(now).split('-').map(Number);
  return Array.from({ length: 4 }, (_, index) => {
    const monthly = mode === 'month';
    const endMonth = month + index - 3;
    const total = monthly
      ? index === 3
        ? day
        : new Date(Date.UTC(year, endMonth, 0)).getUTCDate()
      : 7;
    const start = monthly ? Date.UTC(year, endMonth - 1, 1) : now + ((index - 3) * 7 - 6) * DAY;
    const dates = Array.from({ length: total }, (_, offset) => jstDate(start, offset));
    const known = dates.flatMap((date) => (records[date] ? [records[date].steps] : []));
    return {
      label: monthly ? dates[0].slice(0, 7) : dates[0].slice(5) + '〜' + dates[6].slice(5),
      value: known.length
        ? Math.round(known.reduce((sum, steps) => sum + steps, 0) / known.length)
        : null,
      count: known.length,
      total,
    };
  });
}

function element(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

const key = (scope) => 'nexus.home.steps.v1:' + encodeURIComponent(scope);
export function readSteps(target) {
  const raw = localStorage.getItem(key(target));
  if (raw === null) return {};
  const parsed = JSON.parse(raw);
  if (
    !parsed ||
    Array.isArray(parsed) ||
    typeof parsed !== 'object' ||
    Object.keys(parsed).length > MAX_DAYS ||
    Object.entries(parsed).some(
      ([day, row]) =>
        !validDay(day) ||
        !validSteps(row?.steps) ||
        !['CSV', '手入力'].includes(row.source) ||
        !Number.isFinite(Date.parse(row.updated)),
    )
  )
    throw Error('保存データを読み取れません。上書きせず停止しました。');
  return parsed;
}

function start() {
  const station = document.querySelector('#homePane .home-station');
  if (!station || document.getElementById('homePedometer')) return;
  const root = element('section', '', 'card nx-steps');
  root.id = 'homePedometer';
  root.setAttribute('aria-labelledby', 'homePedometerTitle');
  root.innerHTML = `<h2 id="homePedometerTitle">万歩計</h2>
    <div data-guest hidden>
      <p class="muted">ゲストの歩数は同じブラウザを使う人も閲覧できます。表示設定はタブ間で共有されます。非表示中も連携は続き、誰でも再表示できます。</p>
      <button type="button" class="small" data-visibility aria-controls="homeStepsContent"></button>
      <span data-warning role="status"></span>
    </div>
    <div id="homeStepsContent" data-content hidden>
    <div class="nx-steps-summary"><strong data-today>未取得</strong><span data-source></span></div>
    <div class="nx-steps-controls">
      <label>表示<select data-mode><option value="day">直近7日</option><option value="week">直近4週・1日平均</option><option value="month">直近4か月・1日平均</option></select></label>
      <label>比較対象<select data-average><option value="adult">男性（20歳以上）</option><option value="thirties">男性（30代）</option><option value="workingAge">男性（20〜64歳）</option></select></label>
    </div>
    <div class="nx-steps-chart" data-chart></div>
    <p class="muted nx-steps-caption"><a href="${SOURCE}" target="_blank" rel="noopener noreferrer">厚生労働省 令和6年国民健康・栄養調査（図12）</a> ／ 集団平均、目標値ではありません。</p>
    <details><summary>歩数を登録・取り込む</summary>
      <form data-form class="nx-steps-controls">
        <label>日付<input data-date type="date" required></label>
        <label>歩数<input data-value type="number" min="0" max="1000000" step="1" required inputmode="numeric"></label>
        <button type="submit" class="small">登録</button>
      </form>
      <label>日別集計済みCSV（date,steps）<input data-import type="file" accept=".csv,text/csv"></label>
      <p class="muted">スマホのヘルスケア等で確認した歩数を手入力、または日別集計CSVを取り込めます。記録はこの端末内のみ、ログインアカウント別（ゲストは端末内）です。</p>
    </details>
    <details><summary>スマホの歩数自動取り込み（設定）</summary>
      <p class="muted">iPhoneのショートカットなどが取得したJST日別歩数を、同じブラウザ・アカウントへ取り込む機能です。OSヘルスケアの直接読み取りやバックグラウンド計測ではありません。</p>
      <button type="button" data-connect class="small">連携URLを発行</button>
      <button type="button" data-disconnect class="small">連携を解除</button>
      <label>連携URL（端末内で秘密に保管）<input data-link type="text" readonly autocomplete="off" hidden></label>
      <p data-phone-status class="muted" role="status"></p>
      <p class="muted">ショートカットで重複のない単一ソースの日別合計を求め、URL内の DATE と STEPS を日付（yyyy-MM-dd）と整数に置き換えて開きます。未取得時は送らないでください。別ブラウザ・ロック中・PWA間の動作はOSに依存します。</p>
    </details>
    <details data-cloud-panel hidden><summary>iPhone クラウド歩数連携</summary>
      <p class="muted">同じNEXUSアカウントの端末に日別合計だけを同期します。iPhoneのショートカットからHTTPSで送信します。学習記録は送信しません。</p>
      <p data-cloud-status role="status">未確認</p>
      <button type="button" data-cloud-pair class="small">クラウド連携を発行</button>
      <button type="button" data-cloud-revoke class="small">クラウド連携を解除</button>
      <button type="button" data-cloud-pull class="small">今すぐ歩数同期</button>
      <label>過去のクラウド歩数（月別CSV）<input type="month" data-cloud-month></label>
      <button type="button" data-cloud-archive class="small">対象月のCSVを取得</button>
      <p class="muted">通常同期は直近124日の変更分のみ。古い日別歩数はサーバーに保持し、月別CSVで取得できます。</p>
      <div data-cloud-secret hidden>
        <label>送信URL<input data-cloud-url readonly autocomplete="off"></label>
        <label>apikey（公開キー）<input data-cloud-key readonly autocomplete="off"></label>
        <label>専用送信トークン（他人に共有しない）<input data-cloud-token readonly autocomplete="off"></label>
        <button type="button" data-cloud-test class="small">接続テスト（歩数を保存しない）</button>
      </div>
      <p>時間帯別：同じURL・apikeyで、JSONの p_token と p_date に加え、p_morning（0–12時）、p_afternoon（12–18時）、p_night（18–24時）を各区間の整数で送信。日本時間。p_steps と p_test は省略。合計は自動計算します。</p>
      <p class="muted">合計のみ：ショートカットの「URLの内容を取得」: POST、JSON本文 p_token（専用トークン）、p_test（false）、p_date（JST yyyy-MM-dd）、p_steps（日別整数）。ヘッダー apikey を設定。テスト時は p_test=true と p_token のみ。未取得時は送信しないでください。発行し直すと古いトークンは無効です。</p>
    </details>
    <p data-status role="status" class="muted"></p>
    </div>`;
  station.append(root);
  const find = (name) => root.querySelector('[data-' + name + ']');
  const currentScope = () => window.portalDiscoveryContext?.()?.scope || null;
  const dateInput = find('date');
  const valueInput = find('value');
  let scope = null;
  let records = {};
  let available = false;
  let pendingPhone = null;
  let renderedDay = null;
  let cloudGeneration = 0;
  let cloudBusy = false;
  let cloudToken = '';
  let cloudNextPoll = 0;
  let cloudCache = null;
  const cacheKey = (target) => 'nexus.home.steps.cloud.v1:' + encodeURIComponent(target);
  const cloudMonth = find('cloud-month');
  const cloudReady = () =>
    available && scope && scope !== 'guest' && typeof window.portalStepsCloud === 'function';

  function clearCloudSecret() {
    cloudToken = '';
    for (const field of ['url', 'key', 'token']) find('cloud-' + field).value = '';
    find('cloud-secret').hidden = true;
  }

  function readCloudCache(target) {
    try {
      const raw = JSON.parse(localStorage.getItem(cacheKey(target)) || 'null');
      if (
        !raw ||
        !Number.isSafeInteger(raw.revision) ||
        raw.revision < 0 ||
        typeof raw.linked !== 'boolean' ||
        !raw.records ||
        Array.isArray(raw.records) ||
        Object.keys(raw.records).length > CLOUD_WINDOW
      )
        return null;
      const today = jstDate();
      const first = jstDate(Date.now(), 1 - CLOUD_WINDOW);
      const totals = Object.entries(raw.records)
        .filter(([day]) => day >= first && day <= today)
        .map(([date, row]) => ({
          date,
          steps: row.steps,
          updated: row.updated,
          periods: row.periods,
        }));
      return {
        revision: raw.revision,
        linked: raw.linked,
        records: cloudRows(totals, first, today),
      };
    } catch {
      // This cache is reconstructible from the owner's server archive.
      return null;
    }
  }

  function displayRecords(local) {
    return combineCloudRecords(local, cloudCache?.records || {}).records;
  }

  function saveCloudCache(target, next) {
    // The revision advances only together with its cache; a failed save retries safely.
    const encoded = JSON.stringify(next);
    if (localStorage.getItem(cacheKey(target)) !== encoded)
      localStorage.setItem(cacheKey(target), encoded);
    cloudCache = next;
    const local = readSteps(target);
    records = displayRecords(local);
    render();
    return combineCloudRecords(local, next.records).conflicts;
  }

  async function cloudAction(action) {
    if (!cloudReady() || cloudBusy) return;
    const target = scope;
    const generation = cloudGeneration;
    cloudBusy = true;
    const check = () => {
      if (
        generation !== cloudGeneration ||
        target !== scope ||
        target !== currentScope() ||
        !available
      )
        throw Error('アカウントが切り替わりました。');
    };
    try {
      if (action === 'pair') {
        if (
          !window.confirm(
            '日別歩数のクラウド送信を許可しますか？ 古い送信トークンは無効になります。',
          )
        )
          return;
        clearCloudSecret();
        const secret = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
          byte.toString(16).padStart(2, '0'),
        ).join('');
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
        check();
        const hash = Array.from(new Uint8Array(digest), (byte) =>
          byte.toString(16).padStart(2, '0'),
        ).join('');
        const result = await window.portalStepsCloud(target, 'pair', { p_token_hash: hash });
        check();
        cloudToken = secret;
        find('cloud-url').value = result.url;
        find('cloud-key').value = result.key;
        find('cloud-token').value = secret;
        find('cloud-secret').hidden = false;
      } else if (action === 'revoke') {
        if (!window.confirm('クラウド歩数の送信を停止しますか？ 過去の歩数は保持されます。'))
          return;
        await window.portalStepsCloud(target, 'revoke');
        check();
        clearCloudSecret();
      } else if (action === 'archive') {
        const month = cloudMonth.value;
        if (!validDay(month + '-01') || month > jstDate().slice(0, 7))
          throw Error('対象月を選択してください。');
        const result = await window.portalStepsCloud(target, 'read', { p_month: month + '-01' });
        check();
        const csv = archiveCsv(result.totals, month);
        const link = element('a');
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        link.href = url;
        link.download = 'nexus-steps-' + month + '.csv';
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        find('cloud-status').textContent = month + ' のクラウド記録を出力しました。';
        return;
      } else if (action === 'test') {
        if (!cloudToken) return;
        const result = await window.portalStepsCloud(target, 'test', {
          p_token: cloudToken,
          p_test: true,
        });
        check();
        if (result?.ok !== true || result.test !== true) throw Error('接続応答が無効です。');
        find('cloud-status').textContent = '接続テスト成功（歩数は保存していません）。';
        return;
      }
      const cached = readCloudCache(target);
      const result = await window.portalStepsCloud(
        target,
        'read',
        cached ? { p_after: cached.revision } : {},
      );
      check();
      // A concurrent tab may have committed a newer revision while this request was in flight.
      const latest = readCloudCache(target);
      const merged = applyCloudDelta(latest || cached, result);
      const conflicts = saveCloudCache(target, merged);
      find('cloud-status').textContent =
        (merged.linked ? '連携中' : '未連携') +
        ' ／ 最終受信：' +
        (result.lastReceived
          ? new Date(result.lastReceived).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' })
          : '未受信') +
        (conflicts ? ' ／ 既存記録との競合 ' + conflicts + '日（上書きせず保持）' : '');
    } catch {
      if (generation === cloudGeneration && target === scope && target === currentScope())
        find('cloud-status').textContent =
          'クラウド歩数の操作に失敗しました。接続・ログイン・API設定を確認してください。既存記録は保持します。';
    } finally {
      if (generation === cloudGeneration) {
        cloudBusy = false;
        cloudNextPoll = Date.now() + 5 * 60000;
      }
    }
  }

  for (const action of ['pair', 'revoke', 'pull', 'test', 'archive'])
    find('cloud-' + action).addEventListener('click', () =>
      cloudAction(action === 'pull' ? 'read' : action),
    );

  const tokenKey = (target) => 'nexus.home.steps.phone.v1:' + encodeURIComponent(target);
  const hiddenKey = 'nexus.home.steps.hidden:guest';
  const toggle = find('visibility');
  const content = find('content');

  function updateVisibility() {
    const guest = scope === 'guest';
    find('guest').hidden = !guest;
    find('warning').textContent = '';
    let hidden = false;
    if (guest) {
      try {
        hidden = localStorage.getItem(hiddenKey) === '1';
      } catch {
        hidden = true;
        find('warning').textContent = '表示設定を読み込めません。';
      }
    }
    content.hidden = hidden;
    toggle.textContent = hidden ? '歩数を表示' : '歩数を非表示';
    toggle.setAttribute('aria-expanded', String(!hidden));
    if (hidden) {
      find('link').value = '';
      find('link').hidden = true;
      for (const panel of content.querySelectorAll('details')) panel.open = false;
    }
  }

  toggle.addEventListener('click', () => {
    if (scope !== 'guest' || currentScope() !== scope) return;
    try {
      if (content.hidden) localStorage.removeItem(hiddenKey);
      else localStorage.setItem(hiddenKey, '1');
      updateVisibility();
    } catch {
      find('warning').textContent = '表示設定を変更できませんでした。';
    }
  });

  function collectPhone() {
    if (!location.hash.startsWith('#nx-steps-v1=')) return;
    const hash = location.hash;
    // Clear the sensitive fragment before other user interactions; it is never sent to the server.
    history.replaceState(history.state, '', location.pathname + location.search);
    try {
      pendingPhone = parsePhoneFragment(hash);
    } catch (error) {
      find('phone-status').textContent = error.message;
    }
  }
  collectPhone();

  function importPhone() {
    if (!pendingPhone || !scope || !available) return;
    const payload = pendingPhone;
    pendingPhone = null;
    try {
      const previous = readSteps(scope);
      const visible = displayRecords(previous)[payload.date];
      if (!previous[payload.date] && visible && visible.steps !== payload.steps)
        throw Error('クラウド歩数と競合しました。手動で確認してください。');
      const next = acceptPhoneTotal(previous, payload, localStorage.getItem(tokenKey(scope)));
      if (next !== previous) save(scope, next);
      find('phone-status').textContent = 'スマホから歩数を取り込みました。';
    } catch (error) {
      find('phone-status').textContent = error.message;
    }
  }

  function render() {
    const today = jstDate();
    if (
      renderedDay &&
      renderedDay !== today &&
      dateInput.value === renderedDay &&
      !valueInput.value
    )
      dateInput.value = today;
    renderedDay = today;
    dateInput.max = today;
    const row = records[today];
    find('today').textContent = row ? row.steps.toLocaleString('ja-JP') + ' 歩' : '未取得';
    find('source').textContent = row
      ? (row.method === 'phone-cloud-v1'
          ? 'iPhoneクラウド連携'
          : row.method === 'phone-v1'
            ? 'スマホ連携'
            : row.source) +
        '・登録 ' +
        new Date(row.updated).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' })
      : '本日の記録なし';
    const average = MALE_AVERAGES[find('average').value] ?? MALE_AVERAGES.adult;
    const series = graphSeries(records, find('mode').value);
    const max = Math.max(average * 1.2, ...series.map((item) => item.value ?? 0));
    const chart = find('chart');
    const plot = element('div', '', 'nx-steps-plot');
    plot.style.gridTemplateColumns = 'repeat(' + series.length + ', minmax(0, 1fr))';
    const line = element('div', '', 'nx-steps-average');
    line.style.bottom = (average / max) * 100 + '%';
    line.setAttribute('aria-hidden', 'true');
    plot.append(line);
    const labels = element('div', '', 'nx-steps-labels');
    labels.style.gridTemplateColumns = plot.style.gridTemplateColumns;
    const daily = find('mode').value === 'day';
    const periods = ['朝', '昼', '夜'];
    const breakdown = element('p', '', 'nx-steps-breakdown');
    breakdown.setAttribute('aria-live', 'polite');
    const describe = (item) =>
      item.label +
      '　' +
      (item.value === null
        ? '未取得'
        : item.value.toLocaleString('ja-JP') +
          '歩' +
          (item.periods
            ? '　' +
              item.periods
                .map((v, i) => periods[i] + ' ' + v.toLocaleString('ja-JP') + '歩')
                .join('　')
            : '（内訳なし）'));
    const show = (item) => {
      breakdown.textContent = describe(item);
    };
    for (const item of series) {
      const column = element('div', '', 'nx-steps-column');
      const bar = element('div', '', 'nx-steps-bar');
      if (item.value !== null) bar.style.height = (item.value / max) * 100 + '%';
      else column.classList.add('nx-steps-missing');
      const value = element('span', item.value === null ? '—' : item.value.toLocaleString('ja-JP'));
      column.append(bar, value);
      if (daily) {
        bar.classList.add('nx-steps-daily');
        if (item.periods) {
          item.periods.forEach((steps, i) => {
            const part = element('i', '', 'nx-steps-part-' + i);
            part.style.height = (item.value ? (100 * steps) / item.value : 0) + '%';
            bar.append(part);
          });
        }
        column.tabIndex = 0;
        column.setAttribute('role', 'button');
        column.setAttribute('aria-label', describe(item));
        column.addEventListener('click', () => show(item));
        column.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            show(item);
          }
        });
      } else column.setAttribute('aria-hidden', 'true');
      plot.append(column);
      labels.append(
        element(
          'span',
          item.label +
            (find('mode').value !== 'day' ? ' (' + item.count + '/' + item.total + '日)' : ''),
        ),
      );
    }
    const legend = element('p', '┄ 男性平均 ' + average.toLocaleString('ja-JP') + ' 歩/日');
    const accessible = element(
      'p',
      series
        .map((item) => item.label + ' ' + (item.value === null ? '未取得' : item.value + '歩'))
        .join('、'),
      'nx-steps-sr',
    );
    if (daily) {
      const key = element('p', '', 'nx-steps-key');
      ['朝 0–12時', '昼 12–18時', '夜 18–24時', '合計のみ'].forEach((name, i) => {
        const entry = element('span', name);
        entry.prepend(element('i', '', 'nx-steps-part-' + i));
        key.append(entry);
      });
      show(series.at(-1));
      chart.replaceChildren(key, plot, labels, breakdown, legend);
    } else chart.replaceChildren(legend, plot, labels, accessible);
    for (const control of content.querySelectorAll('input, button')) control.disabled = !available;
  }

  function refresh() {
    const target = currentScope();
    if (target === scope && available) {
      importPhone();
      return;
    }
    const changedScope = scope !== target;
    scope = target;
    if (changedScope) {
      cloudGeneration++;
      cloudBusy = false;
      clearCloudSecret();
      cloudNextPoll = 0;
      cloudCache = null;
      cloudMonth.value = jstDate().slice(0, 7);
      cloudMonth.max = cloudMonth.value;
      find('cloud-status').textContent = '未確認';
    }
    updateVisibility();
    records = {};
    available = false;
    dateInput.value = jstDate();
    valueInput.value = '';
    find('import').value = '';
    find('status').textContent = '';
    find('phone-status').textContent = '';
    find('link').value = '';
    find('link').hidden = true;
    try {
      if (scope) {
        cloudCache = scope === 'guest' ? null : readCloudCache(scope);
        records = displayRecords(readSteps(scope));
        available = true;
      } else find('status').textContent = '保存先を確認しています。';
    } catch (error) {
      find('status').textContent = error.message;
    }
    render();
    importPhone();
    find('cloud-panel').hidden = !cloudReady();
    if (changedScope && cloudReady()) cloudAction('read');
  }

  function save(target, next) {
    if (!available || target !== scope || target !== currentScope())
      throw Error('アカウントが切り替わりました。再度操作してください。');
    if (Object.keys(next).length > MAX_DAYS) throw Error('記録の保存上限に達しました。');
    localStorage.setItem(key(target), JSON.stringify(next));
    records = displayRecords(next);
    window.dispatchEvent(new Event('nexus-award-check'));
    render();
  }

  find('form').addEventListener('submit', (event) => {
    event.preventDefault();
    const target = scope;
    const day = dateInput.value;
    const steps = Number(valueInput.value);
    try {
      if (
        !target ||
        !available ||
        !validDay(day) ||
        day > jstDate() ||
        !valueInput.value ||
        !validSteps(steps)
      )
        throw Error('日付と歩数を確認してください。');
      const previous = readSteps(target);
      const displayed = displayRecords(previous);
      if (
        displayed[day] &&
        displayed[day].steps !== steps &&
        !window.confirm(day + ' の歩数を修正しますか？')
      )
        return;
      save(target, {
        ...previous,
        [day]: { steps, source: '手入力', updated: new Date().toISOString() },
      });
      find('status').textContent = '歩数を端末に登録しました。';
    } catch (error) {
      find('status').textContent = error.message;
    }
  });
  find('import').addEventListener('change', async (event) => {
    const target = scope;
    const file = event.target.files?.[0];
    try {
      if (!file || !target || !available) return;
      if (file.size > 300000) throw Error('CSVファイルが大きすぎます。');
      const totals = parseStepsCsv(await file.text());
      if (target !== currentScope()) throw Error('アカウントが切り替わりました。');
      const previous = readSteps(target);
      const displayed = displayRecords(previous);
      for (const [day, steps] of Object.entries(totals)) {
        const existing = displayed[day];
        if (existing && existing.steps !== steps)
          throw Error(day + ' の記録が異なります。手動で修正してから取り込んでください。');
      }
      save(target, addTotals(previous, totals));
      find('status').textContent = 'CSVを取り込みました（同一日の同一値は重複保存しません）。';
    } catch (error) {
      find('status').textContent = error.message;
    } finally {
      event.target.value = '';
    }
  });
  find('connect').addEventListener('click', () => {
    try {
      if (!available || scope !== currentScope()) throw Error('保存先を確認してください。');
      if (
        !window.confirm(
          'このブラウザへの自動取り込みを許可しますか？ 発行したURLは他人に共有しないでください。',
        )
      )
        return;
      const token = crypto.randomUUID().replaceAll('-', '');
      localStorage.setItem(tokenKey(scope), token);
      const address = location.origin + location.pathname;
      const link = find('link');
      link.value = address + '#nx-steps-v1=' + token + '/DATE/STEPS';
      link.hidden = false;
      link.select();
      find('phone-status').textContent =
        '連携URLをコピーしてスマホのショートカットに設定してください。以前のURLは無効になりました。';
    } catch (error) {
      find('phone-status').textContent = error.message;
    }
  });
  find('disconnect').addEventListener('click', () => {
    try {
      if (!available || scope !== currentScope()) throw Error('保存先を確認してください。');
      localStorage.removeItem(tokenKey(scope));
      find('link').hidden = true;
      find('link').value = '';
      find('phone-status').textContent = '連携を解除しました。歩数記録は保持しています。';
    } catch (error) {
      find('phone-status').textContent = error.message;
    }
  });
  window.addEventListener('hashchange', () => {
    collectPhone();
    importPhone();
  });
  for (const name of ['mode', 'average']) find(name).addEventListener('change', render);
  window.addEventListener('nexus-discovery-context', refresh);
  window.addEventListener('storage', (event) => {
    if (event.key === hiddenKey && scope === 'guest') updateVisibility();
    if (scope && (event.key === key(scope) || event.key === cacheKey(scope))) {
      available = false;
      refresh();
    }
  });
  window.addEventListener('pageshow', () => {
    updateVisibility();
    if (renderedDay !== jstDate()) render();
  });
  // Like the daily calendar, refresh local dates while HOME remains open across JST midnight.
  window.setInterval(() => {
    if (!document.hidden && renderedDay !== jstDate()) render();
    if (
      !document.hidden &&
      !station.closest('#homePane')?.hidden &&
      cloudReady() &&
      (cloudCache === null || cloudCache.linked) &&
      Date.now() >= cloudNextPoll
    )
      cloudAction('read');
  }, 60000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      refresh();
      updateVisibility();
      render();
      if (cloudReady() && (cloudCache === null || cloudCache.linked) && Date.now() >= cloudNextPoll)
        cloudAction('read');
    }
  });
  refresh();
}

if (typeof document !== 'undefined') start();
