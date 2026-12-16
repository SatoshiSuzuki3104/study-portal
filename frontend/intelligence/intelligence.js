/* Read-only World Intelligence workspace. Public snapshots carry no user data. */
(() => {
  const PUBLIC_ROOT =
    'https://raw.githubusercontent.com/SatoshiSuzuki3104/study-portal/world-intelligence-data/';
  const DAILY_FIELDS_KEY = 'nexus:intelligence:daily-news-fields-disabled:v1';
  const SNAPSHOT_DB = 'nexus-world-intelligence-public-v1';
  const DATE = /^\d{4}-\d{2}-\d{2}$/;
  const ID = /^[a-z0-9-]{1,60}$/;
  const forElement = (id) => document.getElementById(id);
  const home = forElement('worldIntelligenceDigest');
  const pane = forElement('worldIntelligencePane');
  const sections = forElement('worldIntelligenceSections');
  const content = forElement('worldIntelligenceContent');
  const dateFormat = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const jstCalendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' });
  const countFormat = new Intl.NumberFormat('ja-JP');
  const stateLabels = {
    ok: '取得済み',
    waiting: '収集待ち',
    failed: '取得失敗',
    partial: '一部取得',
  };
  const sectionTitles = {
    daily: '本日のニュース',
    government: '行政・法令',
    professional: '専門情報',
    trends: 'キーワード観測',
    chronos: '振り返り',
    knowledge: '関連教材',
  };
  const dateLabels = { published: '公開', updated: '更新', promulgated: '公布' };
  let section = 'daily';
  let catalogPromise;
  let snapshotDb;
  let dailyPromise;
  let renderTicket = 0;
  let keywordId = '';
  const qualifications = new Map(
    typeof data === 'undefined'
      ? []
      : data.filter((qualification) => qualification.id !== 'patent').map(({ id, n }) => [id, n]),
  );

  function el(tag, text = '', className = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function button(text, action) {
    const node = el('button', text, 'small');
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }

  function link(text, destination, hosts) {
    try {
      const url = new URL(destination);
      if (
        url.protocol !== 'https:' ||
        url.username ||
        url.password ||
        url.port ||
        (hosts && !hosts.includes(url.hostname))
      )
        return el('span', text);
      const anchor = el('a', text);
      anchor.href = url.href;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      return anchor;
    } catch (_) {
      return el('span', text);
    }
  }

  function isNews(value) {
    return (
      value &&
      DATE.test(value.day) &&
      typeof value.source === 'string' &&
      typeof value.title === 'string' &&
      value.title.length <= 240 &&
      typeof value.url === 'string' &&
      Array.isArray(value.keywords)
    );
  }

  function isSnapshot(value) {
    return (
      value?.schema === 1 &&
      DATE.test(value.day) &&
      Number.isFinite(Date.parse(value.generatedAt)) &&
      Array.isArray(value.items) &&
      value.items.length <= 500 &&
      value.items.every(isNews)
    );
  }

  async function boundedJson(response, maxBytes) {
    if (!response.body) throw Error('empty response');
    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let size = 0;
    let text = '';
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) return JSON.parse(text + decoder.decode());
        size += value.byteLength;
        if (size > maxBytes) throw Error('snapshot exceeds byte budget');
        text += decoder.decode(value, { stream: true });
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
  }

  function openSnapshotDb() {
    snapshotDb ??= new Promise((resolve) => {
      if (!globalThis.indexedDB) return resolve(null);
      const request = indexedDB.open(SNAPSHOT_DB, 1);
      request.onupgradeneeded = () => request.result.createObjectStore('snapshots');
      request.onsuccess = () => {
        request.result.onversionchange = () => {
          request.result.close();
          snapshotDb = null;
        };
        resolve(request.result);
      };
      request.onerror = request.onblocked = () => resolve(null);
    }).catch(() => null);
    return snapshotDb;
  }

  async function localSnapshot(file, value) {
    const db = await openSnapshotDb();
    if (!db) return null;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('snapshots', value ? 'readwrite' : 'readonly');
      const store = transaction.objectStore('snapshots');
      const request = value ? store.put(value, file) : store.get(file);
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error || request.error);
    }).catch(() => null);
  }

  async function publicData(file, limit, valid) {
    const url = PUBLIC_ROOT + file;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    let state = 'failed';
    try {
      const response = await fetch(url, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        redirect: 'error',
        signal: controller.signal,
      });
      if (response.status === 404) state = 'waiting';
      if (response.ok) {
        const value = await boundedJson(response, limit);
        if (!valid(value)) throw Error('invalid snapshot');
        await localSnapshot(file, value);
        return { state: 'ok', value };
      }
    } catch (_) {
      // Provider/storage failure is shown separately from a successful empty collection.
    } finally {
      clearTimeout(timeout);
    }
    const value = await localSnapshot(file);
    if (valid(value)) return { state, value, cached: true };
    return { state };
  }

  async function localCatalog() {
    const names = ['sources', 'keywords'];
    const results = await Promise.all(
      names.map(async (name) => {
        const response = await fetch(`frontend/intelligence/${name}.json?v=1`);
        if (!response.ok) throw Error('catalog unavailable');
        return boundedJson(response, 32000);
      }),
    );
    return results.map((items) => new Map(items.map((row) => [row.id, row])));
  }

  function catalog() {
    catalogPromise ??= localCatalog().catch((error) => {
      catalogPromise = null;
      throw error;
    });
    return catalogPromise;
  }

  function daily() {
    dailyPromise ??= publicData(
      'daily.json',
      480000,
      (value) => isSnapshot(value) && value.status && Array.isArray(value.recaps),
    );
    return dailyPromise;
  }

  function panel(title) {
    const container = el('section', '', 'card');
    container.append(el('h2', title));
    return container;
  }

  function status(container, text) {
    const message = el('p', text, 'muted');
    message.setAttribute('role', 'status');
    container.append(message);
  }

  function emptyState(results, filtered) {
    const complete = results.length && results.every((result) => result === 'ok');
    if (complete) return filtered ? '関連情報なし' : '本日の新着なし';
    if (results.some((result) => result === 'failed' || result === 'partial'))
      return '取得失敗・一部取得の発表元があります。';
    if (results.some((result) => result === 'waiting') || !results.length) return '収集待ち';
    return '収集待ち';
  }

  function snapshotNotice(result, showPrevious = false) {
    if (!result.value) return stateLabels[result.state];
    const published = dateFormat.format(new Date(result.value.generatedAt));
    if (showPrevious) {
      const label = result.cached ? '端末に保存した前回配信分' : '前回配信分';
      const state = result.cached ? stateLabels[result.state] : '本日分は収集待ち';
      return `${state}。${label}を表示しています（${published} JST）`;
    }
    if (result.cached) return `${stateLabels[result.state]}。端末の保存分（${published} JST）`;
    if (result.value.day !== jstCalendar.format(new Date()))
      return `本日分は収集待ち。前回配信 ${published} JST`;
    return `最終収集 ${published} JST`;
  }

  function renderScience(snapshot) {
    if (!snapshot.science) return;
    const groups = [
      ['news', '科学ニュース（直近24時間）', '発表元の公開抜粋'],
      ['papers', '最新論文（arXivプレプリント・直近7日）', 'プレプリントの抄録抜粋'],
    ];
    for (const [kind, title, basis] of groups) {
      home.append(el('h3', title));
      const rows = snapshot.science[kind];
      if (!Array.isArray(rows) || !rows.length) {
        status(home, '表示できる資料がありません。');
        continue;
      }
      const list = el('ul', '', 'digest-cards');
      for (const row of rows.slice(0, 3).filter(isNews)) {
        const item = el('li');
        item.append(link(row.title, row.url));
        const published = Date.parse(row.published);
        const when = Number.isFinite(published) ? `${dateFormat.format(published)} JST` : row.day;
        item.append(
          el(
            'div',
            [row.publisher, row.author, `${dateLabels[row.dateKind] || '公開'} ${when}`]
              .filter(Boolean)
              .join(' · '),
            'muted',
          ),
        );
        const summary = snapshot.aiSummary?.entries?.[row.id];
        if (
          typeof summary?.text === 'string' &&
          summary.text.length <= 140 &&
          typeof summary.evidence === 'string' &&
          summary.evidence.length >= 12 &&
          row.summary?.includes(summary.evidence) &&
          Number.isFinite(Date.parse(summary.generatedAt))
        ) {
          item.append(
            el('p', `AI要約 · ${summary.text}`),
            el(
              'small',
              `生成日時 ${dateFormat.format(new Date(summary.generatedAt))} JST`,
              'muted',
            ),
            el('p', `根拠（${basis}）「${summary.evidence}」`),
          );
        } else if (row.summary) {
          const excerpt = el('p', row.summary, 'muted');
          if (row.summary.length > 140) {
            const details = el('details');
            details.append(el('summary', basis + 'を読む'), excerpt);
            item.append(details);
          } else {
            excerpt.prepend(basis + ' · ');
            item.append(excerpt);
          }
        }
        if (kind === 'papers') {
          const review = el('small', '査読状況は未確認', 'muted');
          if (row.license)
            review.append(' · ', link('抄録のライセンス', row.license, ['creativecommons.org']));
          item.append(review);
        }
        list.append(item);
      }
      home.append(list);
    }
  }

  async function renderHome() {
    const result = await publicData(
      'home.json',
      48000,
      (value) => isSnapshot(value) && value.items.length <= 10 && value.counts,
    );
    const today = jstCalendar.format(new Date());
    home.parentElement.dataset.sky = ['dawn', 'blue', 'dusk'][Number(today.slice(-2)) % 3];
    home.replaceChildren();
    status(home, snapshotNotice(result));
    const summary = result.value?.aiSummary;
    if (
      typeof summary?.text === 'string' &&
      summary.text.trim() &&
      Array.from(summary.text).length <= 480 &&
      typeof summary.generatedAt === 'string' &&
      Number.isFinite(Date.parse(summary.generatedAt))
    ) {
      const time = dateFormat.format(new Date(summary.generatedAt));
      home.append(
        el('h3', '一般ニュースのAI要約'),
        el('p', summary.text),
        el('small', `要約の作成日時 ${time} JST`, 'muted'),
      );
      if (Array.isArray(summary.sources) && summary.sources.length) {
        const details = el('details');
        const sources = el('ul');
        for (const source of summary.sources.slice(0, 13)) {
          if (typeof source?.title !== 'string') continue;
          const item = el('li');
          item.append(link(`${source.publisher} · ${source.title}`, source.url));
          sources.append(item);
        }
        details.append(el('summary', '根拠資料（見出し・公開抜粋）'), sources);
        home.append(details);
      }
    }
    if (result.value) renderScience(result.value);
    if (!result.value || result.value.day !== today) return;
    const { items, counts } = result.value;
    if (!items.length) {
      const states = Object.entries(counts)
        .filter(([, count]) => count > 0)
        .map(([key]) => key);
      status(home, emptyState(states, false));
      return;
    }
    const list = el('ul');
    for (const item of items) {
      // HOME keeps the tiny summary request independent of the full source catalog.
      const row = el('li');
      row.append(link(`${item.publisher} · ${item.title}`, item.url));
      list.append(row);
    }
    home.append(el('h3', '一般ニュース'), list);
  }

  function selectField(label, entries) {
    const wrapper = el('label', label);
    const select = el('select');
    for (const [id, name] of entries) {
      const option = el('option', name);
      option.value = id;
      select.append(option);
    }
    wrapper.append(select);
    return { wrapper, select };
  }

  function article(item, source, keywords, trigger) {
    const node = el('article');
    const title = el('h3');
    title.append(link(item.title, item.url, source.hosts));
    const when = Date.parse(item.published);
    const date = Number.isFinite(when) ? `${dateFormat.format(when)} JST` : item.day;
    const kind = source.kind === 'law' ? '法令' : source.section === 'daily' ? '報道' : '公式発表';
    node.append(
      el(
        'small',
        `${source.name} · ${source.field} · ${kind} · ${dateLabels[item.dateKind] || '公開'} ${date}`,
        'muted',
      ),
      title,
    );
    if (item.summary) node.append(el('p', item.summary));
    const tags = el('div', '', 'row');
    const ids = new Set();
    for (const id of item.keywords) {
      const keyword = keywords.get(id);
      if (!keyword) continue;
      keyword.qualifications.forEach((qualification) => ids.add(qualification));
      tags.append(button(keyword.ja, () => trigger(id)));
    }
    const exams = [...ids].map((id) => qualifications.get(id)).filter(Boolean);
    if (exams.length) node.append(el('small', `関連資格 ${exams.join('、')}`, 'muted'));
    if (tags.childElementCount) node.append(tags);
    return node;
  }

  function sourceStatus(result, sources) {
    const details = el('details');
    details.append(el('summary', '発表元ごとの収集状況'));
    const list = el('ul');
    for (const source of sources) {
      const provider = result.value?.status?.[source.id];
      const state = provider?.state || result.state;
      const item = el('li');
      item.append(
        link(source.name, source.url, source.hosts),
        ` · ${source.field} · ${stateLabels[state] || '収集待ち'}`,
      );
      list.append(item);
    }
    details.append(list);
    return details;
  }

  function renderNews(result, sources, keywords) {
    const root = panel(sectionTitles[section]);
    const today = jstCalendar.format(new Date());
    const previousEdition = section === 'daily' && result.value?.day < today;
    if (section === 'daily')
      root.append(
        el('p', '国内外の報道と公式発表。見出しと概要は発表元の記載に基づきます。', 'muted'),
      );
    status(root, snapshotNotice(result, previousEdition));
    const relevantSources = [...sources.values()].filter(
      (source) =>
        section === 'daily' ||
        source.section === section ||
        (section === 'professional' && source.section === 'government'),
    );
    const sourceFilter = selectField('発表元', [
      ['', 'すべて'],
      ...new Map(relevantSources.map((source) => [source.name, source.name])),
    ]);
    const fields = [...new Set(relevantSources.map((source) => source.field))].sort();
    const disabledDailyFields = new Set(['スポーツ']);
    if (section === 'daily') {
      try {
        const saved = JSON.parse(localStorage.getItem(DAILY_FIELDS_KEY) || 'null');
        if (Array.isArray(saved)) {
          disabledDailyFields.clear();
          for (const field of saved) {
            if (typeof field === 'string') {
              disabledDailyFields.add(field);
            }
          }
        }
      } catch (_) {
        // Keep the default selection when browser storage is unavailable or invalid.
      }
    }
    const area =
      section === 'daily'
        ? null
        : selectField('分野', [['', 'すべて'], ...fields.map((field) => [field, field])]);
    const exam = selectField('資格', [['', 'すべて'], ...qualifications]);
    const controls = el('div', '', 'row');
    controls.append(sourceFilter.wrapper);
    if (area) controls.append(area.wrapper);
    controls.append(exam.wrapper);

    let fieldSelector = null;
    if (section === 'daily') {
      fieldSelector = el('fieldset', '', 'row');
      fieldSelector.append(el('legend', '表示する分野'));
      for (const field of fields) {
        const label = el('label', '', 'news-field-option');
        const checkbox = el('input');
        checkbox.type = 'checkbox';
        checkbox.value = field;
        checkbox.checked = !disabledDailyFields.has(field);
        checkbox.addEventListener('change', () => {
          if (checkbox.checked) {
            disabledDailyFields.delete(field);
          } else {
            disabledDailyFields.add(field);
          }
          try {
            localStorage.setItem(DAILY_FIELDS_KEY, JSON.stringify([...disabledDailyFields]));
          } catch (_) {
            // Filtering remains available for this visit when storage is unavailable.
          }
          shown = 20;
          showArticles();
        });
        label.append(checkbox, document.createTextNode(field));
        fieldSelector.append(label);
      }
    }

    const list = el('div');
    const paging = el('div', '', 'row');
    let shown = 20;
    function showArticles() {
      list.replaceChildren();
      paging.replaceChildren();
      if (
        section === 'daily' &&
        fields.length &&
        fields.every((field) => disabledDailyFields.has(field))
      ) {
        status(list, '表示する分野を1つ以上選択してください。');
        return;
      }
      const selected = relevantSources.filter(
        (source) =>
          (!sourceFilter.select.value || sourceFilter.select.value === source.name) &&
          (section === 'daily'
            ? !disabledDailyFields.has(source.field)
            : !area.select.value || area.select.value === source.field),
      );
      const ids = new Set(selected.map((source) => source.id));
      if (!result.value || (result.value.day !== today && !previousEdition)) return;
      const rows = result.value.items.filter(
        (item) =>
          ids.has(item.source) &&
          (section !== 'professional' ||
            sources.get(item.source).section === 'professional' ||
            item.keywords.some((id) => keywords.get(id)?.qualifications.length) ||
            /事故|重大インシデント|再発防止/.test(item.title)) &&
          (!exam.select.value ||
            item.keywords.some((id) =>
              keywords.get(id)?.qualifications.includes(exam.select.value),
            )),
      );
      for (const item of rows.slice(0, shown))
        list.append(article(item, sources.get(item.source), keywords, (id) => openTopic(id)));
      if (!rows.length) {
        status(
          list,
          previousEdition
            ? '前回配信分に表示条件に合う記事はありません。'
            : emptyState(
                selected.map((source) => result.value.status[source.id]?.state || 'waiting'),
                Boolean(exam.select.value || area?.select.value || sourceFilter.select.value),
              ),
        );
      }
      if (rows.length > shown) {
        const more = button(`さらに表示（残り ${rows.length - shown} 件）`, () => {
          const index = shown;
          shown += 20;
          showArticles();
          list.querySelectorAll('article h3 a')[index]?.focus();
        });
        paging.append(more);
      }
    }
    controls.addEventListener('change', () => {
      shown = 20;
      showArticles();
    });
    showArticles();
    root.append(controls);
    if (fieldSelector) root.append(fieldSelector);
    root.append(list, paging, sourceStatus(result, relevantSources));
    root.append(
      button('収集状況を再確認', () => {
        dailyPromise = null;
        enter();
      }),
    );
    return root;
  }

  function renderChronos(result, sources, keywords) {
    const root = panel(sectionTitles.chronos);
    status(root, snapshotNotice(result));
    const recaps = result.value?.recaps;
    if (!recaps) return root;
    for (const [index, title] of ['前日', '直近7日', '直近30日'].entries()) {
      const recap = recaps[index];
      if (!recap) continue;
      const block = el('section');
      block.append(el('h3', `${title} · ${recap.from}〜${recap.to} JST`));
      const summary = recap.count
        ? `保存した発表と報道は ${countFormat.format(recap.count)} 件。主な見出しを掲載します。`
        : recap.days
          ? '対象期間に保存した発表・報道はありません。'
          : '収集待ち';
      block.append(el('p', `${summary} 収集実施 ${recap.days} 日。`, 'muted'));
      const list = el('ul');
      for (const item of recap.headlines || []) {
        const source = sources.get(item.source);
        if (!source) continue;
        const row = el('li');
        row.append(link(item.title, item.url, source.hosts), ` · ${source.name}`);
        list.append(row);
      }
      block.append(list);
      root.append(block);
    }
    const lawHistory = el('div');
    root.append(lawHistory, topicPicker(keywords, 'chronos'));
    renderLawHistory(lawHistory);
    return root;
  }

  async function renderLawHistory(container) {
    const result = await publicData(
      'law-history.json',
      110000,
      (value) => value?.schema === 1 && Array.isArray(value.laws) && value.laws.length <= 10,
    );
    container.append(el('h3', '法令の変遷 · 電験二種法規'));
    if (!result.value || result.cached) status(container, stateLabels[result.state]);
    for (const law of result.value?.laws || []) {
      const details = el('details');
      details.append(el('summary', law.title));
      details.append(link('e-Gov法令原典', law.url, ['laws.e-gov.go.jp']));
      if (law.state !== 'ok') status(details, stateLabels[law.state] || '収集待ち');
      const rows = el('ul');
      for (const revision of law.revisions || []) {
        const item = el('li');
        item.append(
          link(revision.title, revision.url, ['laws.e-gov.go.jp']),
          ` · 公布 ${revision.published}${revision.effective ? ` · 施行 ${revision.effective}` : ''}`,
        );
        rows.append(item);
      }
      details.append(rows);
      container.append(details);
    }
  }

  function openTopic(id) {
    keywordId = id;
    setSection('trends');
  }

  function topicPicker(keywords, purpose) {
    const field = selectField('関連キーワード', [
      ['', '選択してください'],
      ...[...keywords.values()].map((keyword) => [keyword.id, `${keyword.ja} · ${keyword.field}`]),
    ]);
    const output = el('div');
    const group = el('div');
    field.select.value = keywords.has(keywordId) ? keywordId : '';
    let ticket = 0;
    async function showTopic() {
      const current = ++ticket;
      const keyword = keywords.get(field.select.value);
      keywordId = keyword?.id || '';
      output.replaceChildren();
      if (!keyword) return;
      if (purpose === 'knowledge') {
        output.append(topicLinks(keyword, purpose));
        return;
      }
      status(output, '読み込み中…');
      const result = await publicData(
        `observations/${keyword.id}.json`,
        24000,
        (value) => value?.schema === 1 && value.keyword === keyword.id && value.series,
      );
      if (current !== ticket) return;
      output.replaceChildren();
      if (result.state !== 'ok')
        status(output, `${stateLabels[result.state]}${result.cached ? ' · 端末の保存分' : ''}`);
      if (purpose === 'trends') output.append(trends(result, keyword));
      output.append(topicLinks(keyword, purpose));
    }
    field.select.addEventListener('change', showTopic);
    group.append(field.wrapper, output);
    showTopic();
    return group;
  }

  function observationChart(points, label) {
    const namespace = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(namespace, 'svg');
    svg.setAttribute('viewBox', '0 0 440 145');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
    svg.classList.add('intelligence-chart');
    function put(tag, attributes) {
      const shape = document.createElementNS(namespace, tag);
      for (const [key, value] of Object.entries(attributes)) shape.setAttribute(key, value);
      svg.append(shape);
      return shape;
    }
    const month = (period) => Number(period.slice(0, 4)) * 12 + Number(period.slice(5));
    const minimum = month(points[0][0]);
    const interval = Math.max(1, month(points.at(-1)[0]) - minimum);
    const max = Math.max(1, ...points.map((point) => point[1]));
    const projected = points.map(([period, value]) => {
      const step = month(period);
      return { x: 18 + ((step - minimum) * 404) / interval, y: 125 - (value * 107) / max, step };
    });
    let path = '';
    for (const [index, point] of projected.entries()) {
      const adjacent = point.step === projected[index - 1]?.step + 1;
      path += `${adjacent ? 'L' : 'M'}${point.x} ${point.y}`;
      put('circle', { cx: point.x, cy: point.y, r: 2, fill: 'currentColor' });
    }
    put('path', { d: path, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 });
    globalThis.nexusChartLayers?.(put, [{ points: projected, canBridge: () => true }]);
    const values = el('details');
    values.append(el('summary', '月別の値（回）'));
    const rows = el('ul');
    for (const [period, value] of [...points].reverse())
      rows.append(el('li', `${period} · ${countFormat.format(value)} 回`));
    values.append(rows);
    const chart = el('div');
    chart.append(svg, values);
    return chart;
  }

  function trends(result, keyword) {
    const group = el('div');
    group.append(el('h3', keyword.ja));
    const metadata = result.value?.metadata;
    if (/^Q[1-9]\d*$/.test(metadata?.id || '')) {
      group.append(link(`Wikidata ${metadata.id}`, `https://www.wikidata.org/wiki/${metadata.id}`));
      const names = [metadata.labels.ja, metadata.labels.en, ...(metadata.aliases.ja || [])];
      group.append(el('p', [...new Set(names.filter(Boolean))].join('・'), 'muted'));
    }
    for (const [key, title] of [
      ['wikipedia_ja', 'Wikipedia 日本語版 · 月間閲覧数'],
      ['wikipedia_en', 'Wikipedia 英語版 · 月間閲覧数'],
    ]) {
      const series = result.value?.series?.[key];
      const points = Array.isArray(series?.points)
        ? series.points
            .filter(
              (row) =>
                /^\d{4}-(0[1-9]|1[0-2])$/.test(row?.[0]) &&
                Number.isSafeInteger(row[1]) &&
                row[1] >= 0,
            )
            .slice(-36)
        : [];
      group.append(el('h4', title));
      if (!points.length)
        status(
          group,
          series?.state === 'ok' ? '関連情報なし' : stateLabels[series?.state] || '収集待ち',
        );
      else {
        if (series.state !== 'ok') status(group, `${stateLabels[series.state]} · 前回取得分`);
        group.append(
          observationChart(points, title),
          link('原典の集計データ', series.url, ['wikimedia.org']),
        );
      }
    }
    group.append(
      el('p', '報道出現割合（GDELT） · 取得失敗。実応答を確認できるまで収集保留。', 'muted'),
      el('p', '年別論文数（OpenAlex） · 取得制限。無料条件を確認できるまで収集保留。', 'muted'),
      el('p', 'Google Trends · 安定した無料の公式取得手段を確認できるまで保留。', 'muted'),
    );
    return group;
  }

  function topicLinks(keyword, purpose) {
    const group = el('section');
    const actions = el('div', '', 'row');
    group.append(el('h3', purpose === 'chronos' ? `${keyword.ja}の変遷` : '関連教材と分析'));
    if (purpose === 'chronos')
      group.append(
        link(
          '関連する法令・改正を調べる',
          `https://laws.e-gov.go.jp/search?keyword=${encodeURIComponent(keyword.ja)}`,
        ),
        el('p', '法令の公布日・施行日・改正履歴は、原典の各法令ページで確認できます。', 'muted'),
      );
    if (keyword.metric) {
      const lesson = button('百科事典・教材（30秒／3分／15分）', async () => {
        lesson.disabled = true;
        try {
          await window.nexusWorldEncyclopedia(keyword.metric, lesson);
        } catch (_) {
          status(group, '百科事典の取得失敗');
        } finally {
          lesson.disabled = false;
        }
      });
      actions.append(lesson);
    }
    actions.append(
      button('世界観測・百科事典', () => forElement('modeWorld').click()),
      button('世界解析', () => forElement('modeWorldStats').click()),
      button('DISCOVERY', () => forElement('nx-discovery-open').click()),
    );
    for (const id of keyword.qualifications) {
      if (qualifications.has(id))
        actions.append(
          button(qualifications.get(id), () => {
            forElement('modeQual').click();
            resumeQualification(id);
          }),
        );
    }
    group.append(actions);
    if (purpose === 'trends') group.append(button('歴史・法令の変遷', () => setSection('chronos')));
    const question = el('input');
    question.type = 'text';
    question.maxLength = 400;
    const label = el('label', 'AIへの自由質問');
    label.append(question);
    const copyStatus = el('small');
    copyStatus.setAttribute('role', 'status');
    group.append(
      label,
      button('質問をコピー', async () => {
        const prompt = `「${keyword.ja}」について質問します。一次資料を示し、確認できる事実・推測・意見を区別してください。\n${question.value.trim()}`;
        try {
          await navigator.clipboard.writeText(prompt);
          copyStatus.textContent = 'コピー済み。既存のAIチャットへ貼り付けてください。';
        } catch (_) {
          question.select();
          copyStatus.textContent = '質問欄から手動でコピーできます。';
        }
      }),
      ' ',
      link('ChatGPTを開く', 'https://chatgpt.com/'),
      copyStatus,
    );
    return group;
  }

  function setSection(next) {
    if (!Object.hasOwn(sectionTitles, next)) return;
    section = next;
    for (const tab of sections.querySelectorAll('button')) {
      const active = tab.dataset.section === section;
      tab.classList.toggle('primary', active);
      tab.setAttribute('aria-pressed', String(active));
    }
    enter();
  }

  async function enter() {
    const ticket = ++renderTicket;
    content.replaceChildren();
    status(content, '読み込み中…');
    try {
      const [sources, keywords] = await catalog();
      if (ticket !== renderTicket) return;
      let root;
      if (section === 'trends' || section === 'knowledge') {
        root = panel(sectionTitles[section]);
        root.append(topicPicker(keywords, section));
      } else {
        const result = await daily();
        if (ticket !== renderTicket) return;
        root =
          section === 'chronos'
            ? renderChronos(result, sources, keywords)
            : renderNews(result, sources, keywords);
      }
      content.replaceChildren(root);
    } catch (_) {
      if (ticket !== renderTicket) return;
      content.replaceChildren();
      status(content, '台帳の取得失敗');
      content.append(button('再試行', enter));
    }
  }

  sections.addEventListener('click', (event) => {
    const tab = event.target.closest('button[data-section]');
    if (tab) setSection(tab.dataset.section);
  });
  forElement('worldIntelligenceOpen').onclick = () => forElement('modeIntelligence').click();
  window.nexusIntelligenceEnter = enter;
  if (!pane.hidden) enter();

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      renderHome();
    });
    observer.observe(forElement('homePane') || home);
  } else {
    renderHome();
  }
})();
