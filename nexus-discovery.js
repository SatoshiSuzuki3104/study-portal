/* NEXUS Discovery: optional daily science reading, lazy attributed external images. */
(function (doc) {
  'use strict';
  const button = doc.getElementById('nx-discovery-open');
  if (!button) return;
  const key = 'nexus.discovery.v1';
  const recordKey = 'nexus.discovery.records.v1';
  const dialogueKey = 'nexus.discovery.dialogue.v1';
  const imageKinds = {
    observation: '実観測画像',
    photograph: '実写真',
    schematic: '模式図',
    illustration: '想像図',
    unknown: '掲載画像の種別未確認',
  };
  const dialogueHistory = new Map();
  let dialoguePanel;
  let selectedCard;
  let closeDialogue;
  const types = ['V', 'T', 'P'];
  const labels = {
    V: '今日の科学の絶景',
    T: '今日の技術探訪',
    P: '珍しい自然現象',
  };
  const dateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  function dayNumber(date) {
    const parts = Object.fromEntries(
      dateFormatter.formatToParts(date).map((p) => [p.type, p.value]),
    );
    return Math.floor(
      Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / 86400000,
    );
  }
  function daily(list, day, offset) {
    const index = (((day + offset) % list.length) + list.length) % list.length;
    return list[index];
  }
  function indexCatalog(value) {
    if (!Array.isArray(value) || value.length < 3 || value.length > 930) return null;
    const ids = new Set();
    const byType = Object.fromEntries(types.map((type) => [type, []]));
    for (const item of value) {
      if (!item || typeof item.id !== 'string' || !/^[VTP][0-9]{2,3}$/.test(item.id)) return null;
      if (ids.has(item.id)) return null;
      if (
        item.summary !== undefined &&
        (typeof item.summary !== 'string' || !item.summary.trim() || item.summary.length > 500)
      )
        return null;
      ids.add(item.id);
      if (
        !['title', 'category', 'body', 'credit', 'url'].every(
          (k) => typeof item[k] === 'string' && item[k].length > 0 && item[k].length < 2000,
        )
      )
        return null;
      try {
        const url = new URL(item.url);
        if (url.protocol !== 'https:' || url.username || url.password) return null;
      } catch (_) {
        return null;
      }
      byType[item.id[0]].push(item);
    }
    return types.every((type) => byType[type].length) ? { ids, byType } : null;
  }
  // ID, title, threshold metric, minimum, optional icon and condition wording.
  const equipment = [
    ['desk', '研究机', 'always', 1, '▤', 'いつでも使える場所'],
    ['globe', '地球儀', 'seen', 1, '◎', '自然現象を1件発見'],
    ['telescope', '望遠鏡', 'seen', 5, '◉', '自然現象を5件発見'],
    ['library', '専門書棚', 'completed', 1, '▥', '学習完了を1問記録'],
    ['meter', '計測器', 'completed', 10, '▧', '学習完了を10問記録'],
    ['microscope', '顕微鏡', 'completed', 30, '✧', '学習完了を30問記録'],
    ['map', '技術探訪地図', 'saved', 1, '◇', '訪ねたい施設を1件保存'],
    ['monitor', '観測モニター', 'compared', 1, '▣', '観測CSVから比較可能な変動を確認'],
    ['oscilloscope', 'オシロスコープ', 'completed', 50, '∿'],
    ['transformer', '変圧器模型', 'completed', 75, '▧'],
    ['circuit', '回路実験ボード', 'completed', 100, '▥'],
    ['rainGauge', '雨量計模型', 'seen', 7, '☂'],
    ['weatherShelter', '百葉箱模型', 'seen', 10, '▤'],
    ['spectroscope', '分光器模型', 'seen', 15, '✧'],
    ['radioDish', '電波望遠鏡模型', 'seen', 20, '◉'],
    ['bridgeModel', '橋梁模型', 'saved', 3, '⌒'],
    ['waterTank', '水理実験水槽', 'saved', 5, '≈'],
    ['seismograph', '地震計模型', 'completed', 150, '∿'],
    ['rockCase', '岩石標本棚', 'saved', 8],
    ['serverRack', '計算機ラック', 'completed', 200, '▣'],
    ['motor', '電動機模型', 'completed', 250],
    ['generator', '発電機模型', 'completed', 300],
    ['solarPanel', '太陽電池パネル', 'completed', 350],
    ['windTurbine', '風力発電機模型', 'completed', 400],
    ['batteryCell', '蓄電池模型', 'completed', 450],
    ['switchgear', '受配電盤模型', 'completed', 500],
    ['relay', '保護継電器模型', 'completed', 550],
    ['inverter', 'インバータ模型', 'completed', 600],
    ['powerMeter', '電力量計模型', 'completed', 650],
    ['fuelCell', '燃料電池模型', 'completed', 700],
    ['barometer', '気圧計模型', 'completed', 750],
    ['anemometer', '風速計模型', 'completed', 800],
    ['radiosonde', 'ラジオゾンデ模型', 'completed', 850],
    ['weatherRadar', '気象レーダー模型', 'completed', 900],
    ['satelliteModel', '人工衛星模型', 'completed', 950],
    ['magnetometer', '磁力計模型', 'completed', 1000],
    ['lunarGlobe', '月球儀', 'completed', 1050],
    ['oceanBuoy', '海洋観測ブイ模型', 'completed', 1100],
    ['tideGauge', '潮位計模型', 'completed', 1150],
    ['solarSystem', '太陽系模型', 'completed', 1200],
    ['damModel', 'ダム模型', 'saved', 9],
    ['pumpModel', '遠心ポンプ模型', 'saved', 10],
    ['filterModel', 'ろ過装置模型', 'saved', 11],
    ['treatmentTank', '沈殿池模型', 'saved', 12],
    ['tunnelModel', 'トンネル断面模型', 'saved', 13],
    ['buildingFrame', '建築構造模型', 'saved', 14],
    ['craneModel', 'クレーン模型', 'saved', 15],
    ['centrifuge', '遠心分離機模型', 'completed', 1250],
    ['tensileTester', '材料引張試験機模型', 'completed', 1300],
    ['robotArm', '産業用ロボット模型', 'completed', 1350],
    ['prism', '光学プリズム', 'completed', 35],
    ['laserBench', '光学実験台', 'completed', 45],
    ['interferometer', '干渉計模型', 'completed', 55],
    ['polarizer', '偏光観察器', 'completed', 65],
    ['diffraction', '回折格子模型', 'completed', 85],
    ['crystalModel', '結晶格子模型', 'completed', 95],
    ['hardnessTester', '硬さ試験機模型', 'completed', 115],
    ['thermalCamera', '熱画像カメラ模型', 'completed', 125],
    ['metallograph', '金属組織標本', 'completed', 140],
    ['vacuumChamber', '真空チャンバー模型', 'completed', 160],
    ['gearTrain', '歯車機構模型', 'completed', 175],
    ['bearing', '軸受模型', 'completed', 190],
    ['hydraulicJack', '油圧シリンダ模型', 'completed', 210],
    ['venturi', 'ベンチュリ管模型', 'completed', 225],
    ['flowMeter', '流量計模型', 'completed', 240],
    ['windTunnel', '風洞模型', 'completed', 260],
    ['turbineRunner', '水車ランナ模型', 'completed', 280],
    ['heatExchanger', '熱交換器模型', 'completed', 320],
    ['refrigeration', '冷凍サイクル模型', 'completed', 340],
    ['vibrationRig', '振動実験装置模型', 'completed', 360],
    ['testTubes', '試験管ラック', 'completed', 12],
    ['phMeter', 'pH計模型', 'completed', 22],
    ['pipette', 'マイクロピペット模型', 'completed', 32],
    ['petriDish', '培養皿標本', 'completed', 42],
    ['dnaModel', 'DNA模型', 'completed', 52],
    ['cellModel', '細胞模型', 'completed', 62],
    ['chromatograph', 'クロマトグラフ模型', 'completed', 72],
    ['spectrometer', '吸光光度計模型', 'completed', 82],
    ['bioreactor', 'バイオリアクター模型', 'completed', 92],
    ['moleculeModel', '分子構造模型', 'completed', 102],
    ['logicGate', '論理回路模型', 'completed', 380],
    ['microcontroller', 'マイコンボード', 'completed', 420],
    ['networkSwitch', 'ネットワークスイッチ模型', 'completed', 460],
    ['fiberLink', '光ファイバー模型', 'completed', 480],
    ['antennaArray', 'アンテナアレイ模型', 'completed', 520],
    ['spectrumAnalyzer', 'スペクトラムアナライザ模型', 'completed', 560],
    ['gpuBoard', 'GPU基板模型', 'completed', 580],
    ['storageArray', 'ストレージ装置模型', 'completed', 620],
    ['sensorNode', 'IoTセンサーノード模型', 'completed', 640],
    ['dataTerminal', 'データ解析端末模型', 'completed', 680],
    ['digitalCaliper', 'ノギス模型', 'completed', 710],
    ['micrometer', 'マイクロメータ模型', 'completed', 730],
    ['precisionBalance', '精密天びん模型', 'completed', 770],
    ['thermalProbe', '熱電対模型', 'completed', 810],
    ['soundMeter', '騒音計模型', 'completed', 830],
    ['lightMeter', '照度計模型', 'completed', 870],
    ['particleCounter', '粒子計数器模型', 'completed', 910],
    ['waterProbe', '水質計測プローブ模型', 'completed', 930],
    ['radiationMeter', '放射線測定器模型', 'completed', 970],
    ['calibrationBench', '校正実験台模型', 'completed', 990],
  ];
  const equipmentIds = new Set(equipment.map(([id]) => id));
  const thresholdLabels = {
    completed: (minimum) => `学習完了${minimum}問`,
    saved: (minimum) => `施設を${minimum}件保存`,
    seen: (minimum) => `現象を${minimum}件発見`,
  };
  function cleanState(value) {
    const clean = (list, type) =>
      Array.isArray(list)
        ? [
            ...new Set(
              list.filter(
                (id) => typeof id === 'string' && id.startsWith(type) && catalog.ids.has(id),
              ),
            ),
          ]
        : [];
    const unlocked = Array.isArray(value?.unlocked)
      ? [...new Set(value.unlocked.filter((id) => equipmentIds.has(id)))]
      : [];
    return { saved: clean(value?.saved, 'T'), seen: clean(value?.seen, 'P'), unlocked };
  }
  function cleanRecords(value, seen) {
    const records = Object.create(null);
    if (value && typeof value === 'object') {
      for (const [id, entry] of Object.entries(value)) {
        const planetId = /^planet:[^\x00-\x1f]{1,1000}$/.test(id);
        const earthId = /^earth:[a-f0-9]{64}$/.test(id);
        const laboratoryId = id.startsWith('lab:') && equipmentIds.has(id.slice(4));
        if (!catalog.ids.has(id) && !planetId && !earthId && !laboratoryId) continue;
        const record = cleanRecord(entry);
        if (record.count || record.found) records[id] = record;
      }
    }
    // Old discoveries remain discoveries; unknown historical views are never invented.
    for (const id of seen) {
      if (!records[id]) records[id] = { count: 0, last: '', today: 0, found: true };
      else records[id].found = true;
    }
    return records;
  }
  function cleanRecord(entry) {
    const count = Number.isSafeInteger(entry?.count) && entry.count >= 0 ? entry.count : 0;
    const last = validDay(entry?.last) ? entry.last : '';
    const today =
      last && Number.isSafeInteger(entry?.today) && entry.today >= 0 && entry.today <= count
        ? entry.today
        : 0;
    return { count, last, today, found: entry?.found === true };
  }
  let catalog;
  let pending;
  let dialog;
  let style;
  let state = { saved: [], seen: [], unlocked: [], records: Object.create(null) };
  let comparison = null;
  let comparisonStatus = '';
  let comparisonDay = '';
  let activeScope = null;
  const pendingWrites = new Map();
  function currentContext() {
    try {
      const context = doc.defaultView.portalDiscoveryContext?.();
      return context && typeof context.scope === 'string' && context.scope.length > 0
        ? context
        : null;
    } catch (_) {
      return null;
    }
  }
  function completedStudyCount() {
    const context = currentContext();
    return context?.scope === activeScope && Number.isInteger(context.completed)
      ? context.completed
      : null;
  }
  function storageKey(scope, namespace = key) {
    return scope === 'guest' ? namespace : namespace + '.account.' + encodeURIComponent(scope);
  }
  function scopeMatches() {
    return activeScope !== null && currentContext()?.scope === activeScope;
  }
  function loadState(scope) {
    activeScope = scope;
    persistent = true;
    const progress = cleanState(readStored(storageKey(scope)));
    const records = cleanRecords(readStored(storageKey(scope, recordKey)), progress.seen);
    progress.seen = [
      ...new Set([
        ...progress.seen,
        ...Object.keys(records).filter(
          (id) => id.startsWith('P') && catalog.ids.has(id) && records[id].found,
        ),
      ]),
    ];
    state = { ...progress, records };
  }
  function readSnapshot(storageId) {
    const raw = doc.defaultView.localStorage.getItem(storageId);
    const snapshot = raw === null ? {} : JSON.parse(raw);
    if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot))
      throw new Error('Invalid saved Discovery data');
    return snapshot;
  }
  function readStored(storageId) {
    let snapshot = {};
    try {
      snapshot = readSnapshot(storageId);
    } catch (_) {
      persistent = false;
    }
    const updates = pendingWrites.get(storageId) || [];
    if (updates.length) persistent = false;
    for (const update of updates) update(snapshot);
    return snapshot;
  }
  function updateList(snapshot, field, ids, include = true) {
    const list = Array.isArray(snapshot[field]) ? snapshot[field] : [];
    snapshot[field] = include
      ? [...list, ...ids.filter((id) => !list.includes(id))]
      : list.filter((id) => !ids.includes(id));
  }
  function unlockEquipment() {
    if (!scopeMatches()) return;
    const stats = {
      saved: state.saved.length,
      seen: state.seen.length,
      completed: completedStudyCount() ?? 0,
      always: 1,
      compared: Number(Boolean(comparison?.changes.length)),
    };
    const next = equipment
      .filter(([, , metric, minimum]) => stats[metric] >= minimum)
      .map(([id]) => id);
    const unlocked = next.filter((id) => !state.unlocked.includes(id));
    if (unlocked.length) {
      state.unlocked.push(...unlocked);
      persist({ progress: (snapshot) => updateList(snapshot, 'unlocked', unlocked) });
    }
  }
  function readCsv(text) {
    // The existing NEXUS export quotes every cell. Reject malformed input.
    const rows = [];
    let row = [];
    let value = '';
    let quoted = false;
    let afterQuote = false;
    const src = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (quoted) {
        if (ch === '"' && src[i + 1] === '"') {
          value += '"';
          i++;
        } else if (ch === '"') {
          quoted = false;
          afterQuote = true;
        } else value += ch;
      } else if (ch === '"' && !value && !afterQuote) {
        quoted = true;
      } else if (ch === ',' || ch === '\r' || ch === '\n') {
        row.push(value);
        value = '';
        afterQuote = false;
        if (ch !== ',') {
          if (ch === '\r' && src[i + 1] === '\n') i++;
          if (row.some((cell) => cell !== '')) rows.push(row);
          row = [];
        }
      } else {
        if (afterQuote || ch === '"') throw Error('CSV引用形式が不正です');
        value += ch;
      }
    }
    if (quoted) throw Error('CSV引用形式が閉じていません');
    if (value || row.length || afterQuote) {
      row.push(value);
      if (row.some((cell) => cell !== '')) rows.push(row);
    }
    if (rows.length > 30001) throw Error('CSV行数上限30,000');
    return rows;
  }
  function validDay(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }
  function analyzeExports(texts, today) {
    if (
      !validDay(today) ||
      today > new Date(dayNumber(new Date()) * 86400000).toISOString().slice(0, 10)
    )
      throw Error('比較日が不正です');
    const groups = new Map();
    let accepted = 0;
    let excluded = 0;
    for (const text of texts) {
      const rows = readCsv(text);
      const header = rows.shift() || [];
      const fields = [
        'metric_id',
        'local_date',
        'location_id',
        'source_id',
        'data_type',
        'value_numeric',
        'canonical_unit',
        'valid_from',
        'valid_to',
        'status',
        'quality_flag',
        'source_url',
      ];
      if (new Set(header).size !== header.length || fields.some((k) => !header.includes(k)))
        throw Error('NEXUS観測CSVの列を確認してください');
      const positions = Object.fromEntries(fields.map((k) => [k, header.indexOf(k)]));
      for (const row of rows) {
        if (row.length !== header.length) throw Error('CSV列数不一致');
        const r = Object.fromEntries(fields.map((k) => [k, row[positions[k]]]));
        const v = r.value_numeric.trim();
        const flag = r.status + ' ' + r.quality_flag;
        if (
          !/^[A-Z]+\.\d{2,3}$/.test(r.metric_id) ||
          !validDay(r.local_date) ||
          r.local_date > today ||
          !r.source_id ||
          !r.location_id ||
          !r.canonical_unit ||
          !r.source_url ||
          r.data_type !== 'OBS' ||
          /^(wb_|gml_)/.test(r.source_id) ||
          !v ||
          !Number.isFinite(Number(v)) ||
          !/^(OK|VALID|SUCCESS|OBSERVED|AVAILABLE)$/i.test(r.status.trim()) ||
          /欠測|暫定|推計|予報|INVALID|MISSING|REJECTED|PARTIAL|PROVISIONAL|ESTIMATE|FORECAST|MODEL/i.test(
            flag,
          ) ||
          !r.valid_from ||
          !r.valid_to
        ) {
          excluded++;
          continue;
        }
        const from = Date.parse(r.valid_from);
        const to = Date.parse(r.valid_to);
        if (
          !Number.isFinite(from) ||
          !Number.isFinite(to) ||
          to <= from ||
          to - from !== 86400000 ||
          to > Date.now()
        ) {
          excluded++;
          continue;
        }
        const fromClock = new Date(from).toISOString().slice(11, 19);
        const toClock = new Date(to).toISOString().slice(11, 19);
        const key = JSON.stringify([
          r.metric_id,
          r.location_id,
          r.source_id,
          r.data_type,
          r.canonical_unit,
          r.source_url,
          fromClock,
          toClock,
        ]);
        if (!groups.has(key)) groups.set(key, new Map());
        const days = groups.get(key);
        const old = days.get(r.local_date);
        const next = { ...r, value: Number(v) };
        if (old === null || (old && old.value !== next.value)) days.set(r.local_date, null);
        else days.set(r.local_date, next);
        accepted++;
      }
    }
    const changes = [];
    for (const [series, days] of groups) {
      const latest = days.get(today);
      if (!latest) continue;
      const before = [...days.values()].filter(
        (r) =>
          r &&
          r.local_date < today &&
          Date.parse(today) - Date.parse(r.local_date) <= 30 * 86400000,
      );
      if (before.length < 7) continue;
      const values = before.map((r) => r.value).sort((a, b) => a - b);
      const min = values[0];
      const max = values[values.length - 1];
      if (latest.value <= max && latest.value >= min) continue;
      changes.push({
        series,
        metric: latest.metric_id,
        location: latest.location_id,
        source: latest.source_id,
        unit: latest.canonical_unit,
        value: latest.value,
        min,
        max,
        count: values.length,
        start: before.map((r) => r.local_date).sort()[0],
        end: before
          .map((r) => r.local_date)
          .sort()
          .at(-1),
        direction: latest.value > max ? '比較期間の最高値を上回る' : '比較期間の最低値を下回る',
        fetched: latest.valid_to,
      });
    }
    return { today, changes: changes.slice(0, 30), total: changes.length, accepted, excluded };
  }
  async function sha256Hex(text) {
    const bytes = new TextEncoder().encode(text);
    const digest = await doc.defaultView.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('');
  }
  let importRevision = 0;
  async function importObservations(files) {
    const activeDialog = dialog;
    const selectedDay = comparisonDay;
    const revision = ++importRevision;
    const isCurrent = () =>
      dialog === activeDialog &&
      selectedDay === comparisonDay &&
      revision === importRevision &&
      scopeMatches();
    try {
      if (!files.length || files.length > 31 || files.reduce((n, f) => n + f.size, 0) > 8000000)
        throw Error('CSVを1〜31件、合計8MB以内で選択してください');
      const texts = await Promise.all(files.map((f) => f.text()));
      if (!isCurrent()) return;
      const result = analyzeExports(texts, selectedDay);
      if (doc.defaultView.crypto?.subtle) {
        await Promise.allSettled(
          result.changes.map(async (change) => {
            const identity = JSON.stringify([selectedDay, change.series]);
            change.recordId = 'earth:' + (await sha256Hex(identity));
          }),
        );
      }
      if (!isCurrent()) return;
      comparison = result;
      comparisonStatus = 'CSVを読み取りました。観測の真正性は出力元に依存します。';
      unlockEquipment();
    } catch (e) {
      if (!isCurrent()) return;
      comparison = null;
      comparisonStatus = e.message || 'CSV読取失敗';
    }
    if (tab === 'earth') render();
  }
  // Static, dependency-free vector room. All markup is authored locally; only known equipment IDs select layers.
  let labView = 'room';
  let labModule;
  let labPending;
  function loadLaboratory() {
    if (!labPending) {
      labPending = import('./nexus-discovery-lab.mjs?v=1')
        .then((module) => {
          labModule = module;
          return module;
        })
        .catch((error) => {
          labPending = null;
          throw error;
        });
    }
    return labPending;
  }
  function renderLab(list) {
    if (!labModule) {
      const activeDialog = dialog;
      const loading = node('p', '', '研究室を読み込んでいます…');
      loading.setAttribute('role', 'status');
      content.append(loading);
      loadLaboratory()
        .then(() => {
          if (dialog === activeDialog && tab === 'lab' && scopeMatches()) {
            render();
            nav.querySelector('[data-active="true"]')?.focus();
          }
        })
        .catch(() => {
          if (dialog === activeDialog && tab === 'lab' && scopeMatches()) {
            loading.textContent = '研究室を読み込めませんでした。';
            loading.after(action('再試行', render));
          }
        });
      return;
    }
    const { labRoom, labShelf, specialistRooms } = labModule;
    unlockEquipment();
    const count = completedStudyCount();
    const rooms = node('div', 'nx-discovery-lab-nav');
    for (const [id, label] of [
      ['room', '基本研究室'],
      ['shelf', '専門設備展示室'],
      ...Object.entries(specialistRooms).map(([id, room]) => [id, room.title]),
    ]) {
      const control = action(label, () => {
        labView = id;
        render();
        content.querySelector('.nx-discovery-lab-nav button[aria-pressed="true"]')?.focus();
      });
      control.setAttribute('aria-pressed', String(labView === id));
      rooms.append(control);
    }
    const scene = node('div', 'nx-discovery-room');
    scene.innerHTML =
      labView === 'room' ? labRoom(state.unlocked) : labShelf(state.unlocked, labView);
    content.append(rooms, scene);
    content.append(
      node(
        'p',
        'nx-discovery-sub',
        '獲得済み ' + state.unlocked.length + ' / ' + equipment.length + '｜休んでも失われません。',
      ),
    );
    content.append(
      node(
        'p',
        '',
        count === null
          ? '学習完了記録は保存準備が整ってから確認します。'
          : '保存済み資格学習完了：' + count + '問。',
      ),
    );
    showRecordSummary(equipment.map(([id]) => 'lab:' + id));
    const visibleEquipment =
      labView === 'room'
        ? equipment.slice(0, 8)
        : labView === 'shelf'
          ? equipment.slice(8, 20)
          : equipment.filter(([id]) => Object.hasOwn(specialistRooms[labView].layers, id));
    for (const [id, title, metric, minimum, icon = '◇', condition] of visibleEquipment) {
      const owned = state.unlocked.includes(id);
      const item = node('article', 'nx-discovery-card');
      const art = node('div', 'nx-discovery-art', owned ? icon : '·');
      art.setAttribute('aria-hidden', 'true');
      item.append(
        art,
        node('h3', '', title),
        node(
          'p',
          '',
          owned
            ? '研究室に設置済み'
            : '解放条件：' + (condition ?? thresholdLabels[metric](minimum)),
        ),
      );
      addRecordControls(item, 'lab:' + id);
      addDialogueTarget(item, {
        id: 'lab:' + id,
        title,
        category: '研究設備',
        description: '図鑑の研究室に掲載されている設備。',
        source: '',
        imageKind: 'schematic',
      });
      list.append(item);
    }
  }
  function renderEarth(list) {
    content.append(
      node(
        'p',
        '',
        '世界観測ログから出力した観測CSVを複数選択します。指定日と直前30日以内の同一地点・同一原典・同一単位・同じ24時間観測枠を比較し、7日以上の過去値の範囲外だけを紹介します。終了済み観測のみ対象。平年差や統計的な異常判定ではありません。',
      ),
    );
    const day = node('input');
    day.type = 'date';
    day.max = new Date(dayNumber(new Date()) * 86400000).toISOString().slice(0, 10);
    day.value = comparisonDay || day.max;
    comparisonDay = day.value;
    day.setAttribute('aria-label', '比較対象日');
    day.addEventListener('change', () => {
      comparisonDay = day.value;
      comparison = null;
      comparisonStatus = '比較日を変更しました。CSVを選び直してください。';
      render();
    });
    content.append(node('p', '', '比較対象日'), day);
    const input = node('input');
    input.type = 'file';
    input.accept = '.csv,text/csv';
    input.multiple = true;
    input.setAttribute('aria-label', 'NEXUS観測CSVを選択');
    input.addEventListener('change', () => importObservations(Array.from(input.files || [])));
    content.append(
      input,
      node('p', 'nx-discovery-sub', comparisonStatus || '未読込：発見を作りません。追加通信なし。'),
    );
    if (!comparison) return;
    showRecordSummary(comparison.changes.map((change) => change.recordId).filter(Boolean));
    content.append(
      node(
        'p',
        '',
        comparison.today +
          ' JST｜候補 ' +
          comparison.total +
          '件、読取対象 ' +
          comparison.accepted +
          '行、除外 ' +
          comparison.excluded +
          '行',
      ),
    );
    if (!comparison.changes.length)
      list.append(
        node(
          'p',
          '',
          '条件を満たす範囲外の観測値はありません。比較可能な過去値が不足している場合も含みます。',
        ),
      );
    for (const change of comparison.changes) {
      const item = node('article', 'nx-discovery-card');
      item.append(
        node('h3', '', change.metric + ' ｜ ' + change.direction),
        node(
          'p',
          '',
          '対象日 ' +
            change.value +
            ' ' +
            change.unit +
            ' ／ 過去範囲 ' +
            change.min +
            '〜' +
            change.max +
            ' ' +
            change.unit,
        ),
        node(
          'small',
          '',
          '比較 ' + change.count + '日（' + change.start + '〜' + change.end + '）',
        ),
        node(
          'small',
          '',
          '地点 ' +
            change.location +
            ' ｜ 原典 ' +
            change.source +
            ' ｜ OBS ｜ 観測終了 ' +
            change.fetched,
        ),
      );
      if (change.recordId) addRecordControls(item, change.recordId);
      list.append(item);
    }
  }
  let persistent = true;
  let tab = 'today';
  let content;
  let nav;
  let notice;
  function node(tag, cls, message) {
    const el = doc.createElement(tag);
    if (cls) el.className = cls;
    if (message !== undefined) el.textContent = message;
    return el;
  }
  function disclosure(label, ...children) {
    const details = node('details');
    details.append(node('summary', '', label), ...children);
    return details;
  }
  function externalLink(label, href) {
    const link = node('a', '', label);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }
  function action(label, fn) {
    const el = node('button', '', label);
    el.type = 'button';
    el.addEventListener('click', () => {
      if (!scopeMatches()) {
        if (dialog?.open) dialog.close();
        return;
      }
      fn();
    });
    return el;
  }
  function markDialogueCard(card, selected) {
    card.toggleAttribute('data-dialogue-selected', selected);
    card.querySelector('.nx-discovery-topic').setAttribute('aria-pressed', String(selected));
  }
  function addDialogueTarget(article, item) {
    article.dataset.dialogueItem = item.id;
    const topic = action(item.title, () => {
      const keyboardFocus = topic.matches(':focus-visible');
      selectDialogue(article, item);
      dialoguePanel.dock.open = true;
      if (keyboardFocus) dialoguePanel.summary.focus();
    });
    topic.className = 'nx-discovery-topic';
    topic.setAttribute('aria-controls', 'nx-discovery-ai-body');
    topic.setAttribute('aria-pressed', 'false');
    article.querySelector('h3').replaceChildren(topic);
    article.addEventListener('click', (event) => {
      if (!scopeMatches() || event.target.closest('a,button,details,input,label,select,textarea'))
        return;
      if (doc.defaultView.getSelection()?.toString()) return;
      selectDialogue(article, item);
    });
    if (dialoguePanel.body.dataset.itemId === item.id) {
      selectedCard = article;
      markDialogueCard(article, true);
    }
  }
  function buildDialoguePanel() {
    const dock = node('details', 'nx-discovery-ai');
    const summary = node('summary', '', 'AI科学対話');
    const target = node('span', 'nx-discovery-ai-target', 'カードを選択');
    target.setAttribute('aria-live', 'polite');
    summary.append(target);
    const body = node('div', 'nx-discovery-ai-body');
    body.id = 'nx-discovery-ai-body';
    body.append(node('p', '', 'カードを選ぶと、ここから質問できます。'));
    dock.append(summary, body);
    dock.open = doc.defaultView.matchMedia('(min-width: 900px)').matches;
    return { dock, summary, target, body };
  }
  function reconcileDialogueSelection() {
    if (!selectedCard || selectedCard.isConnected) return;
    closeDialogue();
    selectedCard = null;
    delete dialoguePanel.body.dataset.itemId;
    dialoguePanel.target.textContent = 'カードを選択';
    dialoguePanel.body.replaceChildren(node('p', '', 'カードを選ぶと、ここから質問できます。'));
  }
  function selectDialogue(article, item) {
    if (article === selectedCard) return;
    if (selectedCard) markDialogueCard(selectedCard, false);
    closeDialogue?.();
    selectedCard = article;
    markDialogueCard(article, true);

    const scope = activeScope;
    const storageId = storageKey(scope, dialogueKey) + ':' + encodeURIComponent(item.id);
    const view = doc.defaultView;
    const panel = dialoguePanel.body;
    dialoguePanel.target.textContent = item.title;
    panel.dataset.itemId = item.id;
    panel.scrollTop = 0;
    const status = node('p', '', '');
    status.setAttribute('role', 'status');
    const transcript = node('div', 'nx-discovery-ai-transcript');
    const form = node('form');
    const question = node('textarea');
    question.rows = 3;
    question.maxLength = 500;
    question.required = true;
    question.setAttribute('aria-label', '質問');
    const depth = node('select');
    depth.setAttribute('aria-label', '回答の詳しさ');
    for (const [value, label] of [
      ['concise', '簡潔に'],
      ['detailed', '詳しく'],
    ]) {
      const option = node('option', '', label);
      option.value = value;
      depth.append(option);
    }
    const save = node('input');
    save.type = 'checkbox';
    const saveLabel = node('label', 'nx-discovery-ai-save');
    saveLabel.append(save, doc.createTextNode('この端末に対話履歴を保存'));
    const isAnswer = (answer) =>
      typeof answer?.general === 'string' &&
      !!answer.general.trim() &&
      typeof answer.inference === 'string' &&
      answer.general.length + answer.inference.length <= 1200;
    let turns = dialogueHistory.get(item.id) ?? [];
    try {
      const saved = JSON.parse(view.localStorage.getItem(storageId) || 'null');
      if (Array.isArray(saved)) {
        save.checked = true;
        turns = saved
          .slice(-3)
          .filter(
            (turn) =>
              typeof turn?.question === 'string' &&
              turn.question.length <= 500 &&
              isAnswer(turn.answer),
          );
      }
    } catch {
      status.textContent = '端末の対話履歴を読み込めません。';
    }
    let pending;
    let failed;
    const send = node('button', '', '送信');
    send.type = 'submit';
    const cancel = action('取消', () => pending?.abort('cancel'));
    cancel.disabled = true;
    const retry = action('再試行', () => failed && submit(failed));
    retry.hidden = true;
    const clear = action('履歴クリア', () => {
      pending?.abort('clear');
      turns = [];
      failed = null;
      retry.hidden = true;
      renderTurns();
      status.textContent = 'この項目の対話履歴を消去しました。';
      saveTurns();
    });
    function saveTurns() {
      if (!scopeMatches()) return;
      dialogueHistory.delete(item.id);
      if (turns.length) dialogueHistory.set(item.id, turns);
      if (dialogueHistory.size > 20) dialogueHistory.delete(dialogueHistory.keys().next().value);
      try {
        if (save.checked) view.localStorage.setItem(storageId, JSON.stringify(turns));
        else view.localStorage.removeItem(storageId);
      } catch {
        status.textContent = '端末の対話履歴を更新できませんでした。';
      }
    }
    function renderTurns() {
      transcript.replaceChildren();
      for (const { question: asked, answer } of turns) {
        transcript.append(
          node('h3', '', '質問'),
          node('p', '', asked),
          node('h3', '', '一般科学知識'),
          node('p', '', answer.general),
        );
        if (answer.inference)
          transcript.append(node('h3', '', '推論・不確実性'), node('p', '', answer.inference));
      }
    }
    const isActive = () => closeDialogue === dispose && dialog?.open && scopeMatches();
    async function submit(draft) {
      if (pending || !isActive() || !draft.question) return;
      failed = draft;
      retry.hidden = true;
      if (view.navigator.onLine === false) {
        status.textContent = 'オフラインです。接続後に再試行してください。';
        retry.hidden = false;
        return;
      }
      if (typeof view.portalAskDiscovery !== 'function') {
        status.textContent = 'AI対話は未設定です。';
        retry.hidden = false;
        return;
      }
      const controller = new AbortController();
      pending = controller;
      send.disabled = true;
      cancel.disabled = false;
      status.textContent = '回答を待っています…';
      const timer = view.setTimeout(() => controller.abort('timeout'), 55000);
      try {
        const data = await view.portalAskDiscovery(
          scope,
          {
            profile: 'discovery_dialogue',
            item,
            ...draft,
            turns: turns.map((turn) => ({
              question: turn.question,
              answer: [
                '一般知識：' + turn.answer.general,
                turn.answer.inference && '推論：' + turn.answer.inference,
              ]
                .filter(Boolean)
                .join('\n')
                .slice(0, 800),
            })),
          },
          controller.signal,
        );
        if (controller.signal.aborted) throw Error('AI request aborted');
        if (!isActive()) return;
        if (
          data?.profile !== 'discovery_dialogue' ||
          data.itemId !== item.id ||
          !isAnswer(data.answer)
        )
          throw Error('Invalid dialogue response');
        const { general, inference } = data.answer;
        turns = [...turns, { question: draft.question, answer: { general, inference } }].slice(-3);
        if (question.value.trim() === draft.question) question.value = '';
        failed = null;
        status.textContent = '回答を受信しました。';
        renderTurns();
        saveTurns();
      } catch (error) {
        if (!isActive() || controller.signal.reason === 'clear') return;
        status.textContent =
          controller.signal.reason === 'timeout' || error?.status === 504
            ? '応答がタイムアウトしました。'
            : controller.signal.aborted
              ? '送信を取り消しました。'
              : {
                  401: 'クラウド同期にログインしてから送信してください。',
                  403: 'このアカウントにはAI対話の利用権限がありません。',
                  429:
                    error?.code === 'application_quota_exhausted'
                      ? 'アプリの利用上限に達しました。'
                      : error?.code === 'free_quota_exhausted'
                        ? 'Geminiの無料枠の利用上限に達しました。時間をおいて再試行してください。'
                        : 'AI無料枠または利用上限に達しました。時間をおいて再試行してください。',
                  503:
                    error?.code === 'DISCOVERY_UNCONFIGURED'
                      ? 'この端末の接続が未設定です。質問は送信されていません。図鑑を閉じ、クラウド同期の「設定・ログイン」で接続とログインを済ませてください。'
                      : 'AI対話を現在利用できません。時間をおいて再試行してください。',
                }[error?.status] || 'AIの回答を取得できませんでした。';
        retry.hidden = false;
      } finally {
        view.clearTimeout(timer);
        pending = null;
        send.disabled = false;
        cancel.disabled = true;
      }
    }
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submit({ question: question.value.trim(), depth: depth.value });
    });
    save.addEventListener('change', saveTurns);
    const suggestions = node('div', 'nx-discovery-ai-controls');
    for (const prompt of [
      'どんな原理ですか？',
      '発生条件は何ですか？',
      '安全な観測方法は？',
      '類似現象との違いは？',
      '数式で説明できますか？',
      '関連する百科事典の項目は？',
    ]) {
      suggestions.append(
        action(prompt, () => {
          question.value = prompt;
          question.focus();
        }),
      );
    }
    const controls = node('div', 'nx-discovery-ai-controls');
    controls.append(
      depth,
      send,
      cancel,
      retry,
      clear,
      action('カードに戻る', () => {
        dialoguePanel.dock.open = false;
        selectedCard?.querySelector('.nx-discovery-topic')?.focus();
      }),
    );
    form.append(question, controls, saveLabel);
    const source = disclosure('図鑑の記載', node('p', '', item.description));
    if (item.source) source.append(externalLink('カードの原典を開く', item.source));
    panel.replaceChildren(
      node(
        'p',
        '',
        item.category +
          ' ｜ ' +
          (item.imageKind === 'unknown' && item.id.startsWith('nature:')
            ? '写真情報はカード参照'
            : imageKinds[item.imageKind]),
      ),
      node(
        'p',
        'nx-discovery-sub',
        '原典・画像はAI未確認。カードの概要、質問、直近3往復をGeminiに送信します。無料枠の残回数は確認できません。再試行も利用枠を消費する場合があります。',
      ),
      form,
      status,
      transcript,
      disclosure('質問例', suggestions),
      source,
    );
    function dispose() {
      pending?.abort('selection');
      closeDialogue = null;
    }
    closeDialogue = dispose;
    renderTurns();
  }
  async function persist({ progress, records }) {
    if (!scopeMatches()) return false;
    const scope = activeScope;
    const progressId = storageKey(scope);
    const historyId = storageKey(scope, recordKey);
    const view = doc.defaultView;
    const commit = () => {
      if (currentContext()?.scope !== scope) return false;
      // Older versions replace the progress key. Keep their compatible shape and the separate history key.
      const seen = records ? new Set(cleanState(readStored(progressId)).seen) : null;
      writeStored(historyId, records && ((snapshot) => records(snapshot, seen)));
      writeStored(progressId, progress);
      if (!scopeMatches() || activeScope !== scope) return false;
      loadState(scope);
      updateNotice();
      return true;
    };
    try {
      // Serialize the read/modify/write across browser tabs sharing this account's keys.
      return view.navigator.locks
        ? await view.navigator.locks.request(progressId, commit)
        : commit();
    } catch (_) {
      if (activeScope === scope) {
        persistent = false;
        updateNotice();
      }
      return false;
    }
  }
  function writeStored(storageId, update) {
    const updates = pendingWrites.get(storageId) || [];
    if (update) updates.push(update);
    if (!updates.length) return;
    try {
      const snapshot = readSnapshot(storageId);
      for (const apply of updates) apply(snapshot);
      doc.defaultView.localStorage.setItem(storageId, JSON.stringify(snapshot));
      pendingWrites.delete(storageId);
    } catch (_) {
      // Keep unsaved changes available for retry. Never replace unreadable stored data.
      pendingWrites.set(storageId, updates);
    }
  }
  function updateNotice() {
    if (!notice) return;
    notice.textContent = persistent
      ? '発見・閲覧履歴はこの端末内のみ。閲覧は各項目につき画面を開くたびに1回まで。発見は実際の観測ではありません。'
      : '端末への保存が完了していません。この画面では閲覧できますが、未保存の変更は再起動時に失われることがあります。';
  }
  // One account-scoped record per stable item ID, regardless of the originating tab.
  // A title entering the dialog viewport counts once per dialog opening.
  const viewedThisOpening = new Set();
  let viewObserver;
  let recordSummary;
  let totalSummary;
  let summaryIds = [];
  function todayKey() {
    return new Date(dayNumber(new Date()) * 86400000).toISOString().slice(0, 10);
  }
  function summarizeRecords(ids, today) {
    let found = 0;
    let viewed = 0;
    let count = 0;
    let dailyCount = 0;
    for (const id of ids) {
      const entry = state.records[id];
      if (!entry) continue;
      found += Number(entry.found);
      viewed += Number(entry.count > 0);
      count += entry.count;
      if (entry.last === today) dailyCount += entry.today;
    }
    return { found, viewed, count, dailyCount };
  }
  function updateRecordSummary() {
    if (!totalSummary) return;
    const today = todayKey();
    const current = summarizeRecords(summaryIds, today);
    const overall = summarizeRecords(Object.keys(state.records), today);
    if (recordSummary) {
      recordSummary.textContent = [
        `発見済み ${current.found} / ${summaryIds.length}`,
        `閲覧済み ${current.viewed} / ${summaryIds.length}`,
        `累積閲覧 ${current.count}回`,
        `本日 ${current.dailyCount}回`,
        'いつでも自由に閲覧できます',
      ].join('｜');
    }
    totalSummary.textContent = [
      `全体：発見 ${overall.found}件`,
      `閲覧済み ${overall.viewed}件`,
      `累積閲覧 ${overall.count}回`,
      `本日 ${overall.dailyCount}回`,
    ].join('｜');
  }
  function showRecordSummary(ids) {
    summaryIds = [...new Set(ids)];
    if (!recordSummary) {
      recordSummary = node('p', 'nx-discovery-sub nx-discovery-record-summary');
      content.append(recordSummary);
    }
    updateRecordSummary();
  }
  function markViewed(id) {
    if (viewedThisOpening.has(id)) return false;
    viewedThisOpening.add(id);
    return true;
  }
  function updateRecords(snapshot, seen, views, day, found) {
    const ids = new Set(views);
    if (found) ids.add(found);
    for (const id of ids) {
      const entry = cleanRecord(snapshot[id]);
      if (views.has(id) && entry.count < Number.MAX_SAFE_INTEGER) {
        entry.count += 1;
        if (day > entry.last) {
          entry.last = day;
          entry.today = 0;
        }
        if (day === entry.last) entry.today += 1;
      }
      entry.found ||= id === found || seen.has(id);
      snapshot[id] = { ...snapshot[id], ...entry };
    }
  }
  function updateCardRecord(label, id) {
    const entry = state.records[id];
    const last = entry?.last ? '｜最終閲覧 ' + entry.last : '';
    label.textContent = '累積閲覧 ' + (entry?.count || 0) + '回' + last;
  }
  function clearViewObserver() {
    viewObserver?.disconnect();
    viewObserver = null;
  }
  function addRecordControls(article, id) {
    const label = node('small', 'nx-discovery-view-count');
    const discover = action(state.records[id]?.found ? '発見済み' : '発見として記録', async () => {
      const viewed = markViewed(id);
      if (state.records[id]?.found && !viewed) return;
      const views = new Set(viewed ? [id] : []);
      const day = todayKey();
      // Research-room rewards continue to depend only on natural-phenomenon discoveries.
      const progress = id.startsWith('P') ? (snapshot) => updateList(snapshot, 'seen', [id]) : null;
      if (
        !(await persist({
          progress,
          records: (snapshot, seen) => updateRecords(snapshot, seen, views, day, id),
        }))
      )
        return;
      updateCardRecord(label, id);
      updateRecordSummary();
      discover.textContent = '発見済み';
      discover.setAttribute('aria-pressed', 'true');
    });
    discover.setAttribute('aria-pressed', String(Boolean(state.records[id]?.found)));
    article.append(label, discover);
    updateCardRecord(label, id);
    const title = article.querySelector('h3');
    if (!title || !doc.defaultView.IntersectionObserver) return;
    if (!viewObserver) {
      viewObserver = new doc.defaultView.IntersectionObserver(
        async (entries, observer) => {
          if (observer !== viewObserver || !dialog?.open || !scopeMatches() || doc.hidden) return;
          const views = new Set();
          const labels = [];
          for (const entry of entries) {
            if (!entry.isIntersecting || entry.intersectionRatio < 0.5) continue;
            if (!entry.target.isConnected) continue;
            const card = entry.target.closest('article');
            const itemId = card?.dataset.recordId;
            const countLabel = card?.querySelector('.nx-discovery-view-count');
            if (!itemId || !countLabel) continue;
            if (markViewed(itemId)) views.add(itemId);
            labels.push([countLabel, itemId]);
            observer.unobserve(entry.target);
          }
          const day = todayKey();
          if (
            views.size &&
            !(await persist({
              records: (snapshot, seen) => updateRecords(snapshot, seen, views, day),
            }))
          )
            return;
          for (const [label, id] of labels) updateCardRecord(label, id);
          updateRecordSummary();
        },
        { root: dialog, threshold: 0.5 },
      );
    }
    article.dataset.recordId = id;
    viewObserver.observe(title);
  }
  function schematic(viewBox, label) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = doc.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', viewBox);
    if (label) {
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', label);
    } else svg.setAttribute('aria-hidden', 'true');
    function shape(tag, attrs, text) {
      const element = doc.createElementNS(ns, tag);
      for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
      if (text) element.textContent = text;
      svg.append(element);
    }
    return { svg, shape };
  }
  // Original schematic thumbnails, not photographs or measured data.
  function thumbnail(item) {
    const subject = item.title + ' ' + item.category;
    const type = item.id[0];
    const art = node('div', 'nx-discovery-art');
    const { svg, shape } = schematic('0 0 320 160');
    const path = (d, fill, stroke = 'none') =>
      shape('path', { d, fill, stroke, 'stroke-width': 3, 'stroke-linecap': 'round' });
    const circle = (cx, cy, r, fill) => shape('circle', { cx, cy, r, fill });
    const rect = (x, y, width, height, fill) => shape('rect', { x, y, width, height, rx: 3, fill });
    const sky = () => {
      for (let i = 0; i < 26; i++)
        circle((i * 73 + 11) % 320, (i * 41 + 9) % 150, i % 5 === 0 ? 2 : 1, '#d4ebfa');
    };
    if (/ダム|堰|水路|浄水|配水|下水|調整池|疏水|水力|頭首工/.test(subject)) {
      path('M0 100 L70 34 130 98 206 28 320 104 V160 H0Z', '#446c68');
      path('M0 112 Q100 88 160 112 T320 105 V160 H0Z', '#2389a4');
      path('M105 60 H220 L244 145 H80Z', '#b2bfc3');
      for (let i = 0; i < 4; i++) rect(113 + i * 27, 74, 13, 54, '#3e5969');
      path('M0 135 Q75 124 150 142 T320 130', 'none', '#a5e5e6');
    } else if (type === 'T' && /望遠鏡|天文|観測所/.test(subject)) {
      sky();
      path('M0 145 Q95 107 160 126 T320 130 V160 H0Z', '#466b6d');
      path('M105 35 Q149 96 225 39 Q205 111 157 109 Q118 97 105 35Z', '#b9d4dd');
      path('M158 99 L143 145 H178Z', '#7ea1ae');
      path('M161 80 L210 21', 'none', '#d5eaf3');
    } else if (type === 'T') {
      rect(36, 64, 248, 88, '#597b88');
      path('M27 67 L92 24 160 67 224 24 293 67Z', '#adcbd0');
      for (let i = 0; i < 5; i++) rect(52 + i * 45, 83, 25, 42, '#16394c');
      rect(145, 105, 30, 47, '#b0c7c7');
    } else if (/銀河|星団|星雲|宇宙|天文|恒星/.test(subject)) {
      sky();
      if (/銀河|星団/.test(subject)) {
        shape('ellipse', {
          cx: 160,
          cy: 80,
          rx: 105,
          ry: 38,
          fill: '#7d699e',
          transform: 'rotate(-22 160 80)',
        });
        shape('ellipse', {
          cx: 160,
          cy: 80,
          rx: 77,
          ry: 23,
          fill: '#d5a27d',
          transform: 'rotate(-22 160 80)',
        });
        path('M61 103 C91 29 251 29 248 76 S112 139 112 84 S214 56 194 87', 'none', '#dbe9f7');
        circle(160, 80, 13, '#fff0b8');
      } else {
        const cloudEdge =
          'M0 160 L0 105 Q43 80 75 98 L111 49 134 91 175 35 203 102 244 55 320 95 V160Z';
        path(cloudEdge, '#87668d');
        path('M0 160 V125 L71 110 110 66 137 115 176 56 207 120 248 84 320 117 V160Z', '#bf8e73');
      }
    } else if (/火山|溶岩|噴火|地熱|間欠泉|噴気/.test(subject)) {
      path('M0 160 L110 70 144 55 169 62 205 88 320 160Z', '#765e61');
      path('M144 55 L153 97 180 110 193 160 H144 L166 119 140 85Z', '#f59b60');
      circle(155, 41, 14, '#8c8997');
      circle(174, 22, 19, '#8c8997');
      circle(143, 17, 11, '#9a97a4');
    } else if (/雪|氷|フィヨルド|カール|モレーン|ヌナタク|ドラムリン|エスカー/.test(subject)) {
      path('M0 120 L70 19 132 102 219 13 320 128 V160 H0Z', '#8eafc4');
      path('M34 68 L70 19 104 68 76 53 63 66Z M180 65 L219 13 260 67 221 53 205 67Z', '#e7f5fa');
      path('M0 130 Q103 101 177 130 T320 121 V160 H0Z', '#71bfd1');
      path('M20 147 Q112 123 175 145 T301 135', 'none', '#d1eff7');
    } else if (/海|波|潮|サンゴ|水|河川|デルタ|流体/.test(subject)) {
      path('M0 70 Q40 40 80 70 T160 70 T240 70 T320 70 V160 H0Z', '#267d9e');
      path('M0 100 Q40 66 80 100 T160 100 T240 100 T320 100 V160 H0Z', '#329cae');
      path('M0 124 Q40 94 80 124 T160 124 T240 124 T320 124', 'none', '#c8f0ea');
      path(
        'M160 22 C208 25 221 62 193 81 C169 97 126 77 144 49 C155 33 182 35 185 52',
        'none',
        '#9cdae1',
      );
    } else if (/気象|大気|雲|霧|雷|光|風|オーロラ/.test(subject)) {
      circle(249, 38, 22, '#f7d9a1');
      circle(107, 68, 25, '#c8d9e4');
      circle(145, 52, 32, '#c8d9e4');
      circle(182, 71, 22, '#c8d9e4');
      rect(75, 69, 130, 24, '#c8d9e4');
      path('M27 112 Q100 90 160 112 T293 112 M50 132 Q110 118 190 132 T295 132', 'none', '#a8d8dc');
    } else {
      path('M0 145 L60 66 118 113 184 34 320 135 V160 H0Z', '#6b918e');
      path('M0 145 L90 105 160 131 230 88 320 142 V160 H0Z', '#99ac94');
      path('M10 151 Q92 132 160 151 T310 140', 'none', '#bcd6bf');
    }
    art.append(svg, node('span', 'nx-discovery-art-label', '模式図・イメージ'));
    return art;
  }
  const pendingPhotos = new Map();
  let photoObserver;
  let reviewedPhotos, reviewedNasaSources, hubbleImages;
  function clearPhotoObserver() {
    photoObserver?.disconnect();
    photoObserver = null;
    pendingPhotos.clear();
  }
  function observePhoto(art, load) {
    // Observe only visible artwork; do not download the entire catalog on entry.
    if (typeof IntersectionObserver !== 'function') return false;
    photoObserver ??= new IntersectionObserver(
      (entries, observer) => {
        if (observer !== photoObserver) return;
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          observer.unobserve(target);
          pendingPhotos.get(target)?.();
          pendingPhotos.delete(target);
        }
      },
      { root: dialog },
    );
    pendingPhotos.set(art, load);
    photoObserver.observe(art);
    return true;
  }
  function addPhoto(article, art, item) {
    const photo = item.photo;
    // Allow only verified image providers and individually reviewed supplementary photos.
    if (!photo || typeof photo.credit !== 'string' || !photo.credit) return;
    reviewedPhotos ??= {
      P18: [
        'https://esawebb.org/images/pillarsofcreation_composite/',
        'https://assets.science.nasa.gov/dynamicimage/assets/science/missions/webb/outreach/migrated/2022/STScI-01GK2KMYS6HADS6ND8NRHG53RP.png?fit=clip&h=300&w=320',
        'CC BY 4.0',
        'ESA/Webb',
      ],
      P09: [
        'https://commons.wikimedia.org/wiki/File:Perseid_Meteor_Shower_(201508130003HQ).jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Perseid_Meteor_Shower_%28201508130003HQ%29.jpg/960px-Perseid_Meteor_Shower_%28201508130003HQ%29.jpg',
        'Public Domain',
      ],
      P100: [
        'https://commons.wikimedia.org/wiki/File:Ice_on_a_branch_in_Bois-de-Coulonge.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/86/Ice_on_a_branch_in_Bois-de-Coulonge.jpg/330px-Ice_on_a_branch_in_Bois-de-Coulonge.jpg',
        'CC0 1.0',
      ],
      P19: [
        'https://commons.wikimedia.org/wiki/File:Great_red_spot_juno_20170712.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b3/Great_red_spot_juno_20170712.jpg/330px-Great_red_spot_juno_20170712.jpg',
        'Public Domain',
      ],
      P29: [
        'https://commons.wikimedia.org/wiki/File:Severn_Bore_looking_W_from_Garden_Cliff.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/Severn_Bore_looking_W_from_Garden_Cliff.jpg/330px-Severn_Bore_looking_W_from_Garden_Cliff.jpg',
        'CC BY-SA 4.0',
      ],
      P32: [
        'https://commons.wikimedia.org/wiki/File:Sea_foam_at_beach.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3f/Sea_foam_at_beach.jpg/330px-Sea_foam_at_beach.jpg',
        'CC BY 4.0',
      ],
      P38: [
        'https://commons.wikimedia.org/wiki/File:CoralBleaching.jpg',
        'https://upload.wikimedia.org/wikipedia/commons/6/6a/CoralBleaching.jpg',
        'Public Domain',
      ],
      P42: [
        'https://commons.wikimedia.org/wiki/File:YellowstoneMudpit.jpg',
        'https://upload.wikimedia.org/wikipedia/commons/0/09/YellowstoneMudpit.jpg',
        'CC BY-SA 3.0',
      ],
      P43: [
        'https://commons.wikimedia.org/wiki/File:Yellowstone_Fumarole.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7d/Yellowstone_Fumarole.jpg/330px-Yellowstone_Fumarole.jpg',
        'Public Domain',
      ],
      P44: [
        'https://commons.wikimedia.org/wiki/File:Mammoth_Terraces.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b4/Mammoth_Terraces.jpg/330px-Mammoth_Terraces.jpg',
        'CC BY-SA 4.0',
      ],
      P46: [
        'https://commons.wikimedia.org/wiki/File:Thurston_Lava_Tube.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9d/Thurston_Lava_Tube.jpg/330px-Thurston_Lava_Tube.jpg',
        'Public Domain',
      ],
      P49: [
        'https://commons.wikimedia.org/wiki/File:%E2%80%98A%E2%80%98a_Lava.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/%E2%80%98A%E2%80%98a_Lava.jpg/330px-%E2%80%98A%E2%80%98a_Lava.jpg',
        'Public Domain',
      ],
      P50: [
        'https://commons.wikimedia.org/wiki/File:Tarumae_Lava_Dome_and_Fumaroles.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ed/Tarumae_Lava_Dome_and_Fumaroles.jpg/330px-Tarumae_Lava_Dome_and_Fumaroles.jpg',
        'CC BY-SA 4.0',
      ],
      P51: [
        'https://commons.wikimedia.org/wiki/File:A_lahar_on_the_east_side_of_Pinatubo_volcano.jpg',
        'https://upload.wikimedia.org/wikipedia/commons/6/6a/A_lahar_on_the_east_side_of_Pinatubo_volcano.jpg',
        'Public Domain',
      ],
      P52: [
        'https://commons.wikimedia.org/wiki/File:Mayon_pyroclastic_flow.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d8/Mayon_pyroclastic_flow.jpg/330px-Mayon_pyroclastic_flow.jpg',
        'Public Domain',
      ],
      P54: [
        'https://commons.wikimedia.org/wiki/File:Pinatubo92pinatubo_caldera_crater_lake.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Pinatubo92pinatubo_caldera_crater_lake.jpg/330px-Pinatubo92pinatubo_caldera_crater_lake.jpg',
        'Public Domain',
      ],
      P58: [
        'https://commons.wikimedia.org/wiki/File:Haboob_(dust_storm)_in_suburbs_of_Phoenix_Arizona.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/Haboob_%28dust_storm%29_in_suburbs_of_Phoenix_Arizona.jpg/330px-Haboob_%28dust_storm%29_in_suburbs_of_Phoenix_Arizona.jpg',
        'CC BY-SA 4.0',
      ],
      P61: [
        'https://commons.wikimedia.org/wiki/File:Snow_Roller.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2b/Snow_Roller.jpg/330px-Snow_Roller.jpg',
        'CC BY-SA 4.0',
      ],
      P63: [
        'https://commons.wikimedia.org/wiki/File:Penitentes_Agua_Negra.JPG',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/Penitentes_Agua_Negra.JPG/330px-Penitentes_Agua_Negra.JPG',
        'CC BY-SA 4.0',
      ],
      P64: [
        'https://commons.wikimedia.org/wiki/File:Gloria_around_plane_shadow.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/Gloria_around_plane_shadow.jpg/330px-Gloria_around_plane_shadow.jpg',
        'CC BY-SA 3.0',
      ],
      P65: [
        'https://commons.wikimedia.org/wiki/File:Cloud_and_crepuscular_rays.jpg',
        'https://upload.wikimedia.org/wikipedia/commons/thumb/0/01/Cloud_and_crepuscular_rays.jpg/250px-Cloud_and_crepuscular_rays.jpg',
        'CC BY-SA 4.0',
      ],
      P66: [
        'https://commons.wikimedia.org/wiki/File:Glacier_Landforms_Lateral_Moraine,_Root_Glacier_(32239101190).jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6b/Glacier_Landforms_Lateral_Moraine%2C_Root_Glacier_%2832239101190%29.jpg/330px-Glacier_Landforms_Lateral_Moraine%2C_Root_Glacier_%2832239101190%29.jpg',
        'Public Domain',
      ],
      P67: [
        'https://commons.wikimedia.org/wiki/File:Kettle_Lake_GLSP.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/72/Kettle_Lake_GLSP.jpg/330px-Kettle_Lake_GLSP.jpg',
        'CC BY-SA 4.0',
      ],
      P68: [
        'https://commons.wikimedia.org/wiki/File:Drumlin_landscape_-_geograph.org.uk_-_1327989.jpg',
        'https://upload.wikimedia.org/wikipedia/commons/3/37/Drumlin_landscape_-_geograph.org.uk_-_1327989.jpg',
        'CC BY-SA 2.0',
      ],
      P69: [
        'https://commons.wikimedia.org/wiki/File:HarjuOsEsker.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/HarjuOsEsker.jpg/330px-HarjuOsEsker.jpg',
        'CC BY-SA 4.0',
      ],
      P70: [
        'https://commons.wikimedia.org/wiki/File:Barrier_Lake.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b7/Barrier_Lake.jpg/330px-Barrier_Lake.jpg',
        'CC BY-SA 2.0',
      ],
      P71: [
        'https://commons.wikimedia.org/wiki/File:U-Shaped_valley,_Glen_Clova_-_geograph.org.uk_-_477230.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/U-Shaped_valley%2C_Glen_Clova_-_geograph.org.uk_-_477230.jpg/330px-U-Shaped_valley%2C_Glen_Clova_-_geograph.org.uk_-_477230.jpg',
        'CC BY-SA 2.0',
      ],
      P72: [
        'https://commons.wikimedia.org/wiki/File:Norwegian_Fjord.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/Norwegian_Fjord.jpg/330px-Norwegian_Fjord.jpg',
        'CC BY-SA 2.5',
      ],
      P73: [
        'https://commons.wikimedia.org/wiki/File:Hanging_valley_-_geograph.org.uk_-_2701802.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/Hanging_valley_-_geograph.org.uk_-_2701802.jpg/330px-Hanging_valley_-_geograph.org.uk_-_2701802.jpg',
        'CC BY-SA 2.0',
      ],
      P74: [
        'https://commons.wikimedia.org/wiki/File:Glacial_Cirque_Rocky_Mountain_National_Park_2024.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/73/Glacial_Cirque_Rocky_Mountain_National_Park_2024.jpg/330px-Glacial_Cirque_Rocky_Mountain_National_Park_2024.jpg',
        'CC BY 4.0',
      ],
      P75: [
        'https://commons.wikimedia.org/wiki/File:Auriga_Nunataks_from_TO.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/Auriga_Nunataks_from_TO.jpg/330px-Auriga_Nunataks_from_TO.jpg',
        'CC BY-SA 2.0',
      ],
      P76: [
        'https://commons.wikimedia.org/wiki/File:Glacier_Landforms_Ar%C3%AAte,_Garden_Wall_(32238845140).jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cc/Glacier_Landforms_Ar%C3%AAte%2C_Garden_Wall_%2832238845140%29.jpg/330px-Glacier_Landforms_Ar%C3%AAte%2C_Garden_Wall_%2832238845140%29.jpg',
        'Public Domain',
      ],
      P77: [
        'https://commons.wikimedia.org/wiki/File:Matterhorn,_Zermatt.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4b/Matterhorn%2C_Zermatt.jpg/330px-Matterhorn%2C_Zermatt.jpg',
        'CC BY-SA 4.0',
      ],
      P78: [
        'https://commons.wikimedia.org/wiki/File:Erratic.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1c/Erratic.jpg/330px-Erratic.jpg',
        'CC BY-SA 4.0',
      ],
      P79: [
        'https://commons.wikimedia.org/wiki/File:Glacial_striations.JPG',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cb/Glacial_striations.JPG/330px-Glacial_striations.JPG',
        'Public Domain',
      ],
      P81: [
        'https://commons.wikimedia.org/wiki/File:Seacaving.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/Seacaving.jpg/330px-Seacaving.jpg',
        'CC BY-SA 2.5',
      ],
      P82: [
        'https://commons.wikimedia.org/wiki/File:High_Stacks_Flamborough_Head.jpg',
        'https://upload.wikimedia.org/wikipedia/commons/3/38/High_Stacks_Flamborough_Head.jpg',
        'CC BY-SA 2.0',
      ],
      P83: [
        'https://commons.wikimedia.org/wiki/File:Bako_Sea_stack.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d3/Bako_Sea_stack.jpg/250px-Bako_Sea_stack.jpg',
        'CC BY-SA 4.0',
      ],
      P84: [
        'https://commons.wikimedia.org/wiki/File:Chalk_sea_cliff,_west_of_Handfast_Point_-_geograph.org.uk_-_767179.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Chalk_sea_cliff%2C_west_of_Handfast_Point_-_geograph.org.uk_-_767179.jpg/250px-Chalk_sea_cliff%2C_west_of_Handfast_Point_-_geograph.org.uk_-_767179.jpg',
        'CC BY-SA 2.0',
      ],
      P85: [
        'https://commons.wikimedia.org/wiki/File:The_sand_spit,_Ringabella,_at_high_tide_-_geograph.org.uk_-_6301131.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/The_sand_spit%2C_Ringabella%2C_at_high_tide_-_geograph.org.uk_-_6301131.jpg/330px-The_sand_spit%2C_Ringabella%2C_at_high_tide_-_geograph.org.uk_-_6301131.jpg',
        'CC BY-SA 2.0',
      ],
      P86: [
        'https://commons.wikimedia.org/wiki/File:St_Ninian%27s_Isle_Tombolo_(2).jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/St_Ninian%27s_Isle_Tombolo_%282%29.jpg/330px-St_Ninian%27s_Isle_Tombolo_%282%29.jpg',
        'CC BY-SA 2.0',
      ],
      P87: [
        'https://commons.wikimedia.org/wiki/File:Assateague_Island_aerial_view.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1f/Assateague_Island_aerial_view.jpg/330px-Assateague_Island_aerial_view.jpg',
        'Public Domain',
      ],
      P88: [
        'https://commons.wikimedia.org/wiki/File:Coastal_Dunes_(26763585902).jpg',
        'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Coastal_Dunes_%2826763585902%29.jpg/330px-Coastal_Dunes_%2826763585902%29.jpg',
        'Public Domain',
      ],
      P92: [
        'https://commons.wikimedia.org/wiki/File:Seenebel_auf_Spiekeroog.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Seenebel_auf_Spiekeroog.jpg/960px-Seenebel_auf_Spiekeroog.jpg',
        'CC BY 4.0',
      ],
      P93: [
        'https://commons.wikimedia.org/wiki/File:Steamfog.JPG',
        'https://upload.wikimedia.org/wikipedia/commons/0/08/Steamfog.JPG',
        'CC BY-SA 3.0',
      ],
      P97: [
        'https://commons.wikimedia.org/wiki/File:Wall_cloud12_-_NOAA.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Wall_cloud12_-_NOAA.jpg/330px-Wall_cloud12_-_NOAA.jpg',
        'Public Domain',
      ],
      P99: [
        'https://commons.wikimedia.org/wiki/File:Graupel.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/Graupel.jpg/330px-Graupel.jpg',
        'CC BY-SA 4.0',
      ],
      P34: [
        'https://commons.wikimedia.org/wiki/File:Main_Endeavour_black_smoker.jpg',
        'https://upload.wikimedia.org/wikipedia/commons/6/63/Main_Endeavour_black_smoker.jpg',
        'Public Domain',
      ],
      P30: [
        'https://oceanservice.noaa.gov/facts/old-sow.html',
        'https://oceanservice.noaa.gov/facts/oldsow.jpg',
        'Public Domain',
        'NOAA',
        'photograph',
      ],
      P36: [
        'https://www.flickr.com/photos/noaa_glerl/8740815269/',
        'https://live.staticflickr.com/7284/8740815269_8ea778a722_z.jpg',
        'CC BY-SA 2.0',
        'NOAA GLERL',
        'photograph',
      ],
      P40: [
        'https://commons.wikimedia.org/wiki/File:Frostflowers2.png',
        'https://upload.wikimedia.org/wikipedia/commons/archive/e/ef/20130922145732%21Frostflowers2.png',
        'Public Domain',
        'Wikimedia Commons',
        'photograph',
      ],
      P59: [
        'https://www.flickr.com/photos/esa_events/49272973253/',
        'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Squall_line_%2849272973253%29.jpg/500px-Squall_line_%2849272973253%29.jpg',
        'CC BY-SA 2.0',
        'ESA',
        'photograph',
      ],
      P89: [
        'https://commons.wikimedia.org/wiki/File:Ice_Fog_in_Fairbanks_Alaska.webp',
        'https://upload.wikimedia.org/wikipedia/commons/e/e8/Ice_Fog_in_Fairbanks_Alaska.webp',
        'CC0 1.0',
        'Wikimedia Commons',
        'photograph',
      ],
      P91: [
        'https://www.flickr.com/photos/nicholas_t/14925943820/',
        'https://live.staticflickr.com/3863/14925943820_43a1b1a5b2_b.jpg',
        'CC BY 2.0',
        'Nicholas_T',
        'photograph',
      ],
      P94: [
        'https://www.flickr.com/photos/noaaphotolib/19590678498/',
        'https://live.staticflickr.com/332/19590678498_22a65209ee_b.jpg',
        'CC BY 2.0',
        'NOAA Photo Library',
        'photograph',
      ],
      P95: [
        'https://www.weather.gov/spotterguide/downbursts',
        'https://www.weather.gov/images/spotterguide/down_wetburst1.jpg',
        'Public Domain',
        'NOAA / NWS',
        'photograph',
      ],
      P96: [
        'https://www.weather.gov/spotterguide/downbursts',
        'https://www.weather.gov/images/spotterguide/down_burst1.jpg',
        'Public Domain',
        'NOAA / NWS',
        'photograph',
      ],
      P35: [
        'https://commons.wikimedia.org/wiki/File:Anta0071_-_Flickr_-_NOAA_Photo_Library.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/14/Anta0071_-_Flickr_-_NOAA_Photo_Library.jpg/330px-Anta0071_-_Flickr_-_NOAA_Photo_Library.jpg',
        'CC BY 2.0',
      ],
      P04: [
        'https://commons.wikimedia.org/wiki/File:050207diamond_dust1_Tsukuba_Japan.png',
        'https://upload.wikimedia.org/wikipedia/commons/8/8c/050207diamond_dust1_Tsukuba_Japan.png',
        'CC BY-SA 3.0',
      ],
      P22: [
        'https://commons.wikimedia.org/wiki/File:Red_sprite_lightning_seen_from_ISS_(ISS031-E-010712).jpg',
        'https://upload.wikimedia.org/wikipedia/commons/f/f7/Red_sprite_lightning_seen_from_ISS_(ISS031-E-010712).jpg',
        'Public Domain',
      ],
      P41: [
        'https://commons.wikimedia.org/wiki/File:OldFaithfulPhilKonstantin.jpg',
        'https://upload.wikimedia.org/wikipedia/commons/9/91/OldFaithfulPhilKonstantin.jpg',
        'Public Domain',
      ],
      P45: [
        'https://commons.wikimedia.org/wiki/File:Columnar_basalt_King_George_Island.JPG',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6c/Columnar_basalt_King_George_Island.JPG/330px-Columnar_basalt_King_George_Island.JPG',
        'CC BY-SA 3.0',
      ],
      P47: [
        'https://commons.wikimedia.org/wiki/File:Pillow_lava.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/Pillow_lava.jpg/330px-Pillow_lava.jpg',
        'CC BY 4.0',
      ],
      P48: [
        'https://commons.wikimedia.org/wiki/File:PahoehoeLava.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/76/PahoehoeLava.jpg/250px-PahoehoeLava.jpg',
        'Public Domain',
      ],
      P39: [
        'https://commons.wikimedia.org/wiki/File:Pancake_ice.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/98/Pancake_ice.jpg/330px-Pancake_ice.jpg',
        'CC BY-SA 4.0',
      ],
      P25: [
        'https://commons.wikimedia.org/wiki/File:Roll-cloud.JPG',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Roll-cloud.JPG/330px-Roll-cloud.JPG',
        'CC BY-SA 3.0',
      ],
      P08: [
        'https://commons.wikimedia.org/wiki/File:Copy_of_zodiacal_light.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/Copy_of_zodiacal_light.jpg/330px-Copy_of_zodiacal_light.jpg',
        'CC BY 3.0',
      ],
      P62: [
        'https://commons.wikimedia.org/wiki/File:Cheveux_de_glace,_Hair_ice.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Cheveux_de_glace%2C_Hair_ice.jpg/330px-Cheveux_de_glace%2C_Hair_ice.jpg',
        'CC BY-SA 4.0',
      ],
      P31: [
        'https://commons.wikimedia.org/wiki/File:Waterspout_S_Florida.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/Waterspout_S_Florida.jpg/250px-Waterspout_S_Florida.jpg',
        'CC BY 4.0',
      ],
      P26: [
        'https://commons.wikimedia.org/wiki/File:Shelf_cloud_1.jpg',
        'https://upload.wikimedia.org/wikipedia/commons/b/bf/Shelf_cloud_1.jpg',
        'CC BY 2.5',
      ],
      P12: [
        'https://commons.wikimedia.org/wiki/File:Lenticular.cloud.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/Lenticular.cloud.jpg/250px-Lenticular.cloud.jpg',
        'CC BY-SA 4.0',
      ],
      P23: [
        'https://commons.wikimedia.org/wiki/File:Mammatus_clouds.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Mammatus_clouds.jpg/330px-Mammatus_clouds.jpg',
        'CC BY-SA 3.0',
      ],
      P21: [
        'https://commons.wikimedia.org/wiki/File:SunPillar-Osaka-20080706.jpg',
        'https://upload.wikimedia.org/wikipedia/commons/0/01/SunPillar-Osaka-20080706.jpg',
        'CC BY-SA 3.0',
      ],
      P24: [
        'https://commons.wikimedia.org/wiki/File:Cb_virga_1.JPG',
        'https://upload.wikimedia.org/wikipedia/commons/c/c6/Cb_virga_1.JPG',
        'CC BY-SA 3.0',
      ],
      T42: [
        'https://commons.wikimedia.org/wiki/File:Yomikaki_power_station.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/Yomikaki_power_station.jpg/330px-Yomikaki_power_station.jpg',
        'CC BY-SA 3.0',
      ],
      T36: [
        'https://commons.wikimedia.org/wiki/File:Building_of_the_headquarters_of_Japan_Agency_for_Marine-Earth_Science_and_Technology(JAMSTEC)_(Yokosuka,_Japan).JPG',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/Building_of_the_headquarters_of_Japan_Agency_for_Marine-Earth_Science_and_Technology%28JAMSTEC%29_%28Yokosuka%2C_Japan%29.JPG/330px-Building_of_the_headquarters_of_Japan_Agency_for_Marine-Earth_Science_and_Technology%28JAMSTEC%29_%28Yokosuka%2C_Japan%29.JPG',
        'CC0 1.0',
      ],
      T37: [
        'https://commons.wikimedia.org/wiki/File:Earth_Simulator_3_PB111946.jpg',
        'https://upload.wikimedia.org/wikipedia/commons/thumb/8/85/Earth_Simulator_3_PB111946.jpg/330px-Earth_Simulator_3_PB111946.jpg',
        'CC BY-SA 4.0',
      ],
      T94: [
        'https://commons.wikimedia.org/wiki/File:Shingu-2267-r1.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/Shingu-2267-r1.jpg/330px-Shingu-2267-r1.jpg',
        'Public Domain',
      ],
      T41: [
        'https://commons.wikimedia.org/wiki/File:Okutataragi_power_station_substation.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/46/Okutataragi_power_station_substation.jpg/330px-Okutataragi_power_station_substation.jpg',
        'CC BY-SA 3.0',
      ],
      T67: [
        'https://commons.wikimedia.org/wiki/File:Water_diversion_facility_of_Tone_weir.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Water_diversion_facility_of_Tone_weir.jpg/330px-Water_diversion_facility_of_Tone_weir.jpg',
        'CC BY-SA 4.0',
      ],
      T70: [
        'https://commons.wikimedia.org/wiki/File:Tone_River_Estuary_Weir_05.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Tone_River_Estuary_Weir_05.jpg/330px-Tone_River_Estuary_Weir_05.jpg',
        'CC BY 3.0',
      ],
      T85: [
        'https://commons.wikimedia.org/wiki/File:Nagaragawa_Mouth_of_River_Floodgate-1.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/aa/Nagaragawa_Mouth_of_River_Floodgate-1.jpg/330px-Nagaragawa_Mouth_of_River_Floodgate-1.jpg',
        'CC BY 3.0',
      ],
      T09: [
        'https://commons.wikimedia.org/wiki/File:Kurobe_Dam_intake.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/04/Kurobe_Dam_intake.jpg/330px-Kurobe_Dam_intake.jpg',
        'CC BY-SA 3.0',
      ],
      T22: [
        'https://commons.wikimedia.org/wiki/File:NAOJ_Mizusawa_Campus_3.3m_Parabolic_Antenna.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/00/NAOJ_Mizusawa_Campus_3.3m_Parabolic_Antenna.jpg/330px-NAOJ_Mizusawa_Campus_3.3m_Parabolic_Antenna.jpg',
        'CC BY 4.0',
      ],
      T32: [
        'https://commons.wikimedia.org/wiki/File:Kawakami_dam_in_Iga_city.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/00/Kawakami_dam_in_Iga_city.jpg/330px-Kawakami_dam_in_Iga_city.jpg',
        'CC BY 4.0',
      ],
      T35: [
        'https://commons.wikimedia.org/wiki/File:Sarutani_Dam_left_view.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3f/Sarutani_Dam_left_view.jpg/250px-Sarutani_Dam_left_view.jpg',
        'CC BY-SA 3.0',
      ],
      T25: [
        'https://commons.wikimedia.org/wiki/File:14_antennas_at_the_ALMA_AOS_(alma-14-ants-aos-3).jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/14_antennas_at_the_ALMA_AOS_%28alma-14-ants-aos-3%29.jpg/330px-14_antennas_at_the_ALMA_AOS_%28alma-14-ants-aos-3%29.jpg',
        'CC BY 4.0',
      ],
      T98: [
        'https://commons.wikimedia.org/wiki/File:Egawa-2424-r1.JPG',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/Egawa-2424-r1.JPG/330px-Egawa-2424-r1.JPG',
        'Public Domain',
      ],
      T48: [
        'https://commons.wikimedia.org/wiki/File:The_Lake_Biwa_Canal_Ebisugawa_Lock_Gate.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2a/The_Lake_Biwa_Canal_Ebisugawa_Lock_Gate.jpg/330px-The_Lake_Biwa_Canal_Ebisugawa_Lock_Gate.jpg',
        'CC0 1.0',
      ],
      T86: [
        'https://commons.wikimedia.org/wiki/File:%E5%91%B3%E5%99%8C%E5%B7%9D%E3%83%80%E3%83%A0IMG_20220918_154857_HDR_01.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/85/%E5%91%B3%E5%99%8C%E5%B7%9D%E3%83%80%E3%83%A0IMG_20220918_154857_HDR_01.jpg/250px-%E5%91%B3%E5%99%8C%E5%B7%9D%E3%83%80%E3%83%A0IMG_20220918_154857_HDR_01.jpg',
        'CC BY-SA 4.0',
      ],
      T24: [
        'https://commons.wikimedia.org/wiki/File:Subaru_mk_summit_light.jpg',
        'https://upload.wikimedia.org/wikipedia/commons/7/74/Subaru_mk_summit_light.jpg',
        'CC BY-SA 3.0',
      ],
      T17: [
        'https://commons.wikimedia.org/wiki/File:UchinouraSpaceCenterFromHoshigaoka.JPG',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/UchinouraSpaceCenterFromHoshigaoka.JPG/330px-UchinouraSpaceCenterFromHoshigaoka.JPG',
        'CC BY 3.0',
      ],
      T69: [
        'https://commons.wikimedia.org/wiki/File:Shimokubo_Dam.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f7/Shimokubo_Dam.jpg/250px-Shimokubo_Dam.jpg',
        'CC BY-SA 3.0',
      ],
      T72: [
        'https://commons.wikimedia.org/wiki/File:Naramata-623-r1-2.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Naramata-623-r1-2.jpg/330px-Naramata-623-r1-2.jpg',
        'Public Domain',
      ],
      T88: [
        'https://commons.wikimedia.org/wiki/File:Ure_Dam.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/Ure_Dam.jpg/330px-Ure_Dam.jpg',
        'CC BY-SA 4.0',
      ],
      T92: [
        'https://commons.wikimedia.org/wiki/File:Ikeda_Dam.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/84/Ikeda_Dam.jpg/330px-Ikeda_Dam.jpg',
        'CC BY-SA 4.0',
      ],
      T99: [
        'https://commons.wikimedia.org/wiki/File:Terauchi-2430-r1.JPG',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d9/Terauchi-2430-r1.JPG/330px-Terauchi-2430-r1.JPG',
        'Public Domain',
      ],
      T50: [
        'https://commons.wikimedia.org/wiki/File:Lake_biwa_Canal_Museum.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Lake_biwa_Canal_Museum.jpg/330px-Lake_biwa_Canal_Museum.jpg',
        'CC BY-SA 4.0',
      ],
      T49: [
        'https://commons.wikimedia.org/wiki/File:Keage_Incline_20161116.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5b/Keage_Incline_20161116.jpg/330px-Keage_Incline_20161116.jpg',
        'CC BY-SA 4.0',
      ],
      T66: [
        'https://commons.wikimedia.org/wiki/File:Yagisawa-1.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d3/Yagisawa-1.jpg/330px-Yagisawa-1.jpg',
        'Public Domain',
      ],
      T71: [
        'https://commons.wikimedia.org/wiki/File:Kusaki_Dam_spillway.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Kusaki_Dam_spillway.jpg/330px-Kusaki_Dam_spillway.jpg',
        'CC BY-SA 3.0',
      ],
      T13: [
        'https://commons.wikimedia.org/wiki/File:Tanegashima_Space_Center_H2ALP1.jpg',
        'https://upload.wikimedia.org/wikipedia/commons/d/d8/Tanegashima_Space_Center_H2ALP1.jpg',
        'CC BY-SA 3.0',
      ],
      T29: [
        'https://commons.wikimedia.org/wiki/File:Nunome-1580-r1.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/89/Nunome-1580-r1.jpg/330px-Nunome-1580-r1.jpg',
        'Public Domain',
      ],
      T34: [
        'https://commons.wikimedia.org/wiki/File:Otaki_Dam.JPG',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2a/Otaki_Dam.JPG/330px-Otaki_Dam.JPG',
        'CC BY-SA 3.0',
      ],
      T26: [
        'https://commons.wikimedia.org/wiki/File:Takayama-1405-r1.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/Takayama-1405-r1.jpg/330px-Takayama-1405-r1.jpg',
        'Public Domain',
      ],
      T31: [
        'https://commons.wikimedia.org/wiki/File:Hitokura-1511-r1.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a2/Hitokura-1511-r1.jpg/330px-Hitokura-1511-r1.jpg',
        'CC BY-SA 3.0',
      ],
      T33: [
        'https://commons.wikimedia.org/wiki/File:Amagase_Dam.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/Amagase_Dam.jpg/330px-Amagase_Dam.jpg',
        'CC BY-SA 3.0',
      ],
      T87: [
        'https://commons.wikimedia.org/wiki/File:Tokuyama_Dam.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/61/Tokuyama_Dam.jpg/250px-Tokuyama_Dam.jpg',
        'CC BY-SA 3.0',
      ],
      T91: [
        'https://commons.wikimedia.org/wiki/File:Sameura_Dam.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/69/Sameura_Dam.jpg/330px-Sameura_Dam.jpg',
        'CC BY-SA 3.0',
      ],
      T06: [
        'https://commons.wikimedia.org/wiki/File:%E6%9F%B4%E5%B3%B6%E6%B5%84%E6%B0%B4%E5%A0%B4_%E9%80%9A%E7%94%A8%E9%96%80_Kunijima_water_purification_plant_-_panoramio.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2d/%E6%9F%B4%E5%B3%B6%E6%B5%84%E6%B0%B4%E5%A0%B4_%E9%80%9A%E7%94%A8%E9%96%80_Kunijima_water_purification_plant_-_panoramio.jpg/330px-%E6%9F%B4%E5%B3%B6%E6%B5%84%E6%B0%B4%E5%A0%B4_%E9%80%9A%E7%94%A8%E9%96%80_Kunijima_water_purification_plant_-_panoramio.jpg',
        'CC BY 3.0',
      ],
      T10: [
        'https://commons.wikimedia.org/wiki/File:The_20-cm_Telescope_Dome_in_NAOJ_Mitaka_Campus-1.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e6/The_20-cm_Telescope_Dome_in_NAOJ_Mitaka_Campus-1.jpg/330px-The_20-cm_Telescope_Dome_in_NAOJ_Mitaka_Campus-1.jpg',
        'CC0 1.0',
      ],
      T12: [
        'https://commons.wikimedia.org/wiki/File:Tsukuba_Space_Center_01.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/Tsukuba_Space_Center_01.jpg/330px-Tsukuba_Space_Center_01.jpg',
        'CC BY 4.0',
      ],
      T14: [
        'https://commons.wikimedia.org/wiki/File:The_64_m_antenna_at_Usuda_Deep_Space_Center.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3b/The_64_m_antenna_at_Usuda_Deep_Space_Center.jpg/330px-The_64_m_antenna_at_Usuda_Deep_Space_Center.jpg',
        'CC BY-SA 2.0',
      ],
      T15: [
        'https://commons.wikimedia.org/wiki/File:SPring-8.JPG',
        'https://upload.wikimedia.org/wikipedia/commons/5/51/SPring-8.JPG',
        'CC BY 3.0',
      ],
      T43: [
        'https://commons.wikimedia.org/wiki/File:Keage_Power_Station_-_IMG_5702.JPG',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/23/Keage_Power_Station_-_IMG_5702.JPG/330px-Keage_Power_Station_-_IMG_5702.JPG',
        'Public Domain',
      ],
      T73: [
        'https://commons.wikimedia.org/wiki/File:Urayama_Dam.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Urayama_Dam.jpg/330px-Urayama_Dam.jpg',
        'CC BY-SA 3.0',
      ],
      T74: [
        'https://commons.wikimedia.org/wiki/File:Nagara_Dam_(Chiba_Pref.).jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/Nagara_Dam_(Chiba_Pref.).jpg/330px-Nagara_Dam_(Chiba_Pref.).jpg',
        'CC BY-SA 3.0',
      ],
      T76: [
        'https://commons.wikimedia.org/wiki/File:Takizawa_Dam_01.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/Takizawa_Dam_01.jpg/330px-Takizawa_Dam_01.jpg',
        'CC BY 3.0',
      ],
      T77: [
        'https://commons.wikimedia.org/wiki/File:Makio_Dam.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Makio_Dam.jpg/330px-Makio_Dam.jpg',
        'CC BY-SA 3.0',
      ],
      T78: [
        'https://commons.wikimedia.org/wiki/File:Aichi-ike.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2a/Aichi-ike.jpg/330px-Aichi-ike.jpg',
        'CC BY-SA 2.5',
      ],
      T79: [
        'https://commons.wikimedia.org/wiki/File:Iwaya_Dam.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Iwaya_Dam.jpg/330px-Iwaya_Dam.jpg',
        'CC BY-SA 3.0',
      ],
      T80: [
        'https://commons.wikimedia.org/wiki/File:Agigawa_ko-and-agigawa_damu.jpg',
        'https://upload.wikimedia.org/wikipedia/commons/0/0e/Agigawa_ko-and-agigawa_damu.jpg',
        'CC BY-SA 3.0',
      ],
      T81: [
        'https://commons.wikimedia.org/wiki/File:Nakazato_Dam_and_Yoro_Mountains.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/23/Nakazato_Dam_and_Yoro_Mountains.jpg/330px-Nakazato_Dam_and_Yoro_Mountains.jpg',
        'CC BY-SA 3.0',
      ],
      T46: [
        'https://maps.gsi.go.jp/development/ichiran.html#nendo',
        './assets/discovery/T46.webp',
        'PDL 1.0',
        '国土地理院',
      ],
      T47: [
        'https://commons.wikimedia.org/wiki/File:%E9%BB%92%E9%83%A8%E5%B3%A1%E8%B0%B7%E9%89%84%E9%81%9320221103-IMG_4452.jpg',
        './assets/discovery/T47.webp',
        'CC BY 4.0',
        'Wikimedia Commons',
      ],
      T90: [
        'https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E5%B3%B6%E3%83%80%E3%83%A0%E3%83%BC%E4%B8%8A%E6%B5%81%E3%81%8B%E3%82%89%E3%81%AE%E5%86%99%E7%9C%9F.jpg',
        './assets/discovery/T90.webp',
        'CC BY-SA 4.0',
        'Wikimedia Commons',
      ],
      T100: [
        'https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_52SFC_20250604_0_L2A',
        './assets/discovery/T100.webp',
        'Copernicus Sentinel Data Legal Notice',
        'Copernicus',
      ],
      T01: [
        'https://commons.wikimedia.org/wiki/File:Hiyoshi_Dam_(Nantan,_Kyoto),_zenkei-1.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/68/Hiyoshi_Dam_(Nantan,_Kyoto),_zenkei-1.jpg/330px-Hiyoshi_Dam_(Nantan,_Kyoto),_zenkei-1.jpg',
        'CC0 1.0',
      ],
      T08: [
        'https://commons.wikimedia.org/wiki/File:Metropolitan_Area_Outer_Underground_Discharge_Channel.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/da/Metropolitan_Area_Outer_Underground_Discharge_Channel.jpg/330px-Metropolitan_Area_Outer_Underground_Discharge_Channel.jpg',
        'CC0 1.0',
      ],
      T11: [
        'https://commons.wikimedia.org/wiki/File:Nobeyama_45m_radiotelescope.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ac/Nobeyama_45m_radiotelescope.jpg/330px-Nobeyama_45m_radiotelescope.jpg',
        'CC BY 4.0',
      ],
      P01: [
        'https://www.fws.gov/media/arctic-tundra-sundog',
        'https://www.fws.gov/sites/default/files/styles/max_650x650/public/2021-07/A-1_n5hJgatryZK8nwZW8MolDA.jpeg?itok=oyHc6X9a',
        'Public Domain',
      ],
      P02: [
        'https://commons.wikimedia.org/wiki/File:Cloud_iridescence_or_irisation.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/Cloud_iridescence_or_irisation.jpg/250px-Cloud_iridescence_or_irisation.jpg',
        'CC BY 4.0',
      ],
      P03: [
        'https://commons.wikimedia.org/wiki/File:Halo_and_sun_dog_-_NOAA.jpg',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d0/Halo_and_sun_dog_-_NOAA.jpg/330px-Halo_and_sun_dog_-_NOAA.jpg',
        'Public Domain',
      ],
    };
    const aerial = /^T(?:02|07|39|44|5[1-9]|6[0-5]|82|84|89|93|96)$/.test(item.id);
    const reviewed = aerial
      ? [
          'https://service.gsi.go.jp/map-photos/',
          `./assets/discovery/${item.id}.webp`,
          'PDL 1.0',
          '国土地理院',
        ]
      : Object.hasOwn(reviewedPhotos, item.id)
        ? reviewedPhotos[item.id]
        : null;
    const supplemental =
      reviewed &&
      photo.source === reviewed[0] &&
      photo.url === reviewed[1] &&
      photo.license === reviewed[2];
    const sourcePattern = /^https:\/\/(esawebb|esahubble)\.org\/images\/([a-z0-9-]+)\/$/;
    const match = typeof photo.source === 'string' && photo.source.match(sourcePattern);
    const nasaSource = /^https:\/\/science\.nasa\.gov\/earth\/earth-observatory\/[a-z0-9-]+\/$/;
    const nasaRoot = 'https://assets.science.nasa.gov/dynamicimage/assets/science/esd/eo/images/';
    const nasaPath = /^(iotd|imagerecords)\/[a-zA-Z0-9_/-]+\.jpg\?fit=clip&h=150&w=150$/;
    reviewedNasaSources ??= {
      P10: 'https://science.nasa.gov/earth/earth-observatory/hunting-milky-seas-by-satellite-149017/',
      P27: 'https://science.nasa.gov/earth/earth-observatory/cold-water-upwelling-in-the-gulf-of-tehuantepec-5147/',
      P28: 'https://science.nasa.gov/earth/earth-observatory/internal-waves-in-the-indian-ocean-44567/',
      P90: 'https://science.nasa.gov/earth/earth-observatory/its-valley-fog-season-144150/',
      P06: 'https://science.nasa.gov/earth/earth-observatory/noctilucent-clouds-8366/',
      P07: 'https://science.nasa.gov/earth/earth-observatory/purple-haze-aurora/',
      P11: 'https://science.nasa.gov/earth/earth-observatory/a-sea-of-spinning-clouds/',
      P14: 'https://science.nasa.gov/earth/earth-observatory/phytoplankton-bloom-near-japan-5473/',
      P53: 'https://science.nasa.gov/earth/earth-observatory/lava-lake-discovered-on-mount-michael-145328/',
    };
    const nasa =
      (photo.source === item.url ||
        (Object.hasOwn(reviewedNasaSources, item.id) &&
          photo.source === reviewedNasaSources[item.id])) &&
      nasaSource.test(photo.source) &&
      typeof photo.url === 'string' &&
      photo.url.startsWith(nasaRoot) &&
      nasaPath.test(photo.url.slice(nasaRoot.length)) &&
      photo.license === 'NASA Earth Science reuse policy';
    const esa =
      match &&
      photo.url === `https://cdn.${match[1]}.org/archives/images/screen/${match[2]}.jpg` &&
      photo.license === 'CC BY 4.0';
    const piaSource = /^https:\/\/science\.nasa\.gov\/photojournal\/[a-z0-9-]+\/$/;
    const piaRoot =
      'https://assets.science.nasa.gov/dynamicimage/assets/science/psd/photojournal/pia/';
    const pia = typeof photo.asset === 'string' && /^PIA[0-9]{5}$/.test(photo.asset);
    const number = pia ? photo.asset.slice(3) : '';
    const piaPath = `pia${number.slice(0, 2)}/pia${number}/${photo.asset}.jpg?fit=clip&h=150&w=150`;
    const planet =
      pia &&
      photo.source === item.url &&
      piaSource.test(photo.source) &&
      photo.url === piaRoot + piaPath &&
      photo.license === 'NASA media usage guidelines';
    const esoSource = /^https:\/\/www\.eso\.org\/public\/images\/([a-z0-9-]+)\/$/;
    const esoMatch = typeof photo.source === 'string' && photo.source.match(esoSource);
    const eso =
      esoMatch &&
      photo.url === `https://cdn.eso.org/images/screen/${esoMatch[1]}.jpg` &&
      photo.license === 'CC BY 4.0';
    const usgs =
      item.id === 'V47' &&
      photo.source === 'https://www.usgs.gov/media/images/grand-prismatic-spring-0' &&
      photo.source === item.url &&
      photo.url ===
        'https://d9-wret.s3.us-west-2.amazonaws.com/assets/palladium/production/s3fs-public/styles/thumbnail/public/media/images/IMG_6320.jpg?itok=FkGaDi0U' &&
      photo.license === 'Public Domain';
    hubbleImages ??= {
      V95: [
        'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-48/',
        'https://science.nasa.gov/wp-content/uploads/2024/08/hubble-m48-1-flat-final-2.jpg',
      ],
      V79: [
        'https://science.nasa.gov/image-detail/hubble_m19_wfc3_str_gapfilled_flat_cont_final/',
        'https://science.nasa.gov/wp-content/uploads/2023/04/hubble_m19_wfc3_str_gapfilled_flat_cont_final-jpg.webp',
      ],
      V92: [
        'https://science.nasa.gov/image-detail/m44-wfc3-ok-flat-final/',
        'https://science.nasa.gov/wp-content/uploads/2024/02/m44-wfc3-ok-flat-final.jpg',
      ],
    };
    const hubbleEntry = Object.hasOwn(hubbleImages, item.id) ? hubbleImages[item.id] : null;
    const hubble =
      hubbleEntry &&
      photo.source === hubbleEntry[0] &&
      photo.url === hubbleEntry[1] &&
      photo.license === 'NASA media usage guidelines';
    const junoNC =
      item.id === 'V14' &&
      photo.source === item.url &&
      photo.source === 'https://science.nasa.gov/photojournal/clouds-up-close/' &&
      photo.url ===
        'https://assets.science.nasa.gov/dynamicimage/assets/science/psd/photojournal/pia/pia23/pia23442/PIA23442.jpg?fit=clip&h=150&w=150' &&
      photo.license === 'CC NC SA (version unspecified)';
    if (!nasa && !esa && !planet && !eso && !usgs && !hubble && !junoNC && !supplemental) return;
    let provider = 'NASA Photojournal';
    if (supplemental) provider = reviewed[3] ?? (item.id === 'P01' ? 'USFWS' : 'Wikimedia Commons');
    else if (nasa) provider = 'NASA Earth Observatory';
    else if (esa) provider = match[1] === 'esawebb' ? 'ESA/Webb' : 'ESA/Hubble';
    else if (eso) provider = 'ESO';
    else if (usgs) provider = 'USGS';
    else if (hubble) provider = 'NASA/Hubble';
    const photograph = item.id.startsWith('T') || (supplemental && reviewed[4] === 'photograph');
    const caption = node('div', 'nx-discovery-photo-credit');
    const source = externalLink(
      aerial ? '地図・空中写真閲覧サービス' : '画像原典・クレジット',
      photo.source,
    );
    let licenseUrl = 'https://creativecommons.org/licenses/by/4.0/';
    if (supplemental) {
      const cc = /^CC (BY(?:-SA)?) (2\.[05]|[34]\.0)$/.exec(photo.license);
      if (cc) licenseUrl = `https://creativecommons.org/licenses/${cc[1].toLowerCase()}/${cc[2]}/`;
      else if (photo.license === 'CC0 1.0')
        licenseUrl = 'https://creativecommons.org/publicdomain/zero/1.0/';
      else if (photo.license === 'Public Domain') licenseUrl = photo.source;
      else if (photo.license === 'PDL 1.0')
        licenseUrl = aerial
          ? 'https://service.gsi.go.jp/map-photos/app/help#terms_of_use'
          : 'https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html';
      else if (item.id === 'T100')
        licenseUrl =
          'https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice';
    }
    if (nasa) licenseUrl = 'https://science.nasa.gov/earth/faq/';
    if (usgs || junoNC) licenseUrl = photo.source;
    if (planet || hubble) licenseUrl = 'https://www.nasa.gov/nasa-brand-center/images-and-media/';
    const license = externalLink(photo.license, licenseUrl);
    const credit = node('span', '', photo.credit + ' ／ ');
    const separator = node('span', '', ' ／ ');
    caption.append(credit, source, separator, license);
    const show = action('画像取得失敗・再試行', loadPhoto);
    show.hidden = true;
    let loading = false;
    function loadPhoto() {
      if (loading || !art.isConnected) return;
      loading = true;
      show.hidden = true;
      const image = discoveryPhoto(
        item.title +
          (item.id === 'T100'
            ? ' の衛星画像'
            : aerial || item.id === 'T46'
              ? ' の空中写真'
              : photograph
                ? ' の実写真'
                : ' の観測画像'),
        {
          referrerPolicy: 'no-referrer',
        },
      );
      image.addEventListener(
        'load',
        () => {
          if (!art.isConnected) return;
          if (supplemental && photograph && photo.source.startsWith('https://www.flickr.com/')) {
            const origin = externalLink('', photo.source);
            origin.append(image);
            art.replaceChildren(origin);
          } else art.replaceChildren(image);
          caption.hidden = false;
          show.remove();
        },
        { once: true },
      );
      image.addEventListener(
        'error',
        () => {
          loading = false;
          if (!art.isConnected) return;
          show.textContent = '画像取得失敗・再試行';
          show.hidden = false;
        },
        { once: true },
      );
      image.src = photo.url;
    }
    if (!observePhoto(art, loadPhoto)) {
      show.hidden = false;
      show.textContent = '観測画像を表示';
    }
    const summarySource = externalLink(
      (supplemental ? '写真の原典（' : '原典の解説（') + provider + '）',
      photo.source,
    );
    caption.hidden = true;
    article.append(summarySource, show, caption);
    if (item.id === 'T100') return 'observation';
    if (photograph) return 'photograph';
    if (item.id.startsWith('P')) return 'observation';
    return 'unknown';
  }
  function card(item) {
    const type = item.id[0];
    const article = node('article', 'nx-discovery-card');
    article.dataset.kind = type;
    const art = thumbnail(item);
    article.append(
      art,
      node('small', 'nx-discovery-category', item.category),
      node('h3', '', item.title),
      node('small', 'nx-discovery-summary-label', item.summary ? '原典の要約' : '紹介・見どころ'),
      node('p', 'nx-discovery-summary', item.summary || item.body),
    );
    if (item.summary) article.append(disclosure('従来の紹介文', node('p', '', item.body)));
    const imageKind = addPhoto(article, art, item) || 'schematic';
    const link = externalLink(
      type === 'V' ? '公式の観測画像・解説を見る' : '公式資料・画像を見る',
      item.url,
    );
    article.append(link, node('small', '', '出典：' + item.credit));
    if (type === 'V')
      article.append(
        node('small', '', '過去の観測資料から日替わり紹介。今日撮影された画像ではありません。'),
      );
    if (type === 'T') {
      article.append(node('small', '', '訪問・見学の可否は公式案内を確認してください。'));
      const save = action(
        state.saved.includes(item.id) ? '保存済み・解除' : '行きたいリストに保存',
        async () => {
          const include = save.getAttribute('aria-pressed') !== 'true';
          if (
            !(await persist({
              progress: (snapshot) => updateList(snapshot, 'saved', [item.id], include),
            }))
          )
            return;
          if (!save.isConnected) return;
          if (tab === 'saved') {
            render();
            nav.querySelector('[data-active="true"]')?.focus();
          } else {
            save.textContent = state.saved.includes(item.id)
              ? '保存済み・解除'
              : '行きたいリストに保存';
            save.setAttribute('aria-pressed', String(state.saved.includes(item.id)));
          }
        },
      );
      save.setAttribute('aria-pressed', String(state.saved.includes(item.id)));
      article.append(save);
    }
    addRecordControls(article, item.id);
    addDialogueTarget(article, {
      id: item.id,
      title: item.title,
      category: item.category,
      description: item.summary || item.body,
      source: item.url,
      imageKind,
    });
    return article;
  }
  // Confirmed-planets starter snapshot; no simulated physical measurements.
  const planetSeed = [
    {
      pl_name: 'TRAPPIST-1 b',
      hostname: 'TRAPPIST-1',
      disc_year: 2016,
      discoverymethod: 'Transit',
      pl_orbper: 1.51,
      pl_rade: 1.12,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1',
    },
    {
      pl_name: 'TRAPPIST-1 c',
      hostname: 'TRAPPIST-1',
      disc_year: 2016,
      discoverymethod: 'Transit',
      pl_orbper: 2.42,
      pl_rade: 1.1,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1',
    },
    {
      pl_name: 'TRAPPIST-1 d',
      hostname: 'TRAPPIST-1',
      disc_year: 2016,
      discoverymethod: 'Transit',
      pl_orbper: 4.05,
      pl_rade: 0.79,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1',
    },
    {
      pl_name: 'TRAPPIST-1 e',
      hostname: 'TRAPPIST-1',
      disc_year: 2017,
      discoverymethod: 'Transit',
      pl_orbper: 6.1,
      pl_rade: 0.92,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1',
    },
    {
      pl_name: 'TRAPPIST-1 f',
      hostname: 'TRAPPIST-1',
      disc_year: 2017,
      discoverymethod: 'Transit',
      pl_orbper: 9.21,
      pl_rade: 1.05,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1',
    },
    {
      pl_name: 'TRAPPIST-1 g',
      hostname: 'TRAPPIST-1',
      disc_year: 2017,
      discoverymethod: 'Transit',
      pl_orbper: 12.35,
      pl_rade: 1.13,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1',
    },
    {
      pl_name: 'TRAPPIST-1 h',
      hostname: 'TRAPPIST-1',
      disc_year: 2017,
      discoverymethod: 'Transit',
      pl_orbper: 18.77,
      pl_rade: 0.76,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1',
    },
    {
      pl_name: 'KOI-351 b',
      hostname: 'KOI-351',
      disc_year: 2013,
      discoverymethod: 'Transit',
      pl_orbper: 7.01,
      pl_rade: 1.31,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-90',
    },
    {
      pl_name: 'KOI-351 c',
      hostname: 'KOI-351',
      disc_year: 2013,
      discoverymethod: 'Transit',
      pl_orbper: 8.72,
      pl_rade: 1.19,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-90',
    },
    {
      pl_name: 'Kepler-90 i',
      hostname: 'KOI-351',
      disc_year: 2017,
      discoverymethod: 'Transit',
      pl_orbper: 14.45,
      pl_rade: 1.32,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-90',
    },
    {
      pl_name: 'KOI-351 d',
      hostname: 'KOI-351',
      disc_year: 2013,
      discoverymethod: 'Transit',
      pl_orbper: 59.74,
      pl_rade: 2.87,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-90',
    },
    {
      pl_name: 'KOI-351 e',
      hostname: 'KOI-351',
      disc_year: 2013,
      discoverymethod: 'Transit',
      pl_orbper: 91.94,
      pl_rade: 2.66,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-90',
    },
    {
      pl_name: 'KOI-351 f',
      hostname: 'KOI-351',
      disc_year: 2013,
      discoverymethod: 'Transit',
      pl_orbper: 124.91,
      pl_rade: 2.88,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-90',
    },
    {
      pl_name: 'KOI-351 g',
      hostname: 'KOI-351',
      disc_year: 2013,
      discoverymethod: 'Transit',
      pl_orbper: 210.74,
      pl_rade: null,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-90',
    },
    {
      pl_name: 'KOI-351 h',
      hostname: 'KOI-351',
      disc_year: 2013,
      discoverymethod: 'Transit',
      pl_orbper: 331.6,
      pl_rade: null,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-90',
    },
    {
      pl_name: 'Kepler-11 b',
      hostname: 'Kepler-11',
      disc_year: 2010,
      discoverymethod: 'Transit',
      pl_orbper: 10.3,
      pl_rade: 1.8,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-11',
    },
    {
      pl_name: 'Kepler-11 c',
      hostname: 'Kepler-11',
      disc_year: 2010,
      discoverymethod: 'Transit',
      pl_orbper: 13.02,
      pl_rade: 2.87,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-11',
    },
    {
      pl_name: 'Kepler-11 d',
      hostname: 'Kepler-11',
      disc_year: 2010,
      discoverymethod: 'Transit',
      pl_orbper: 22.68,
      pl_rade: 3.12,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-11',
    },
    {
      pl_name: 'Kepler-11 e',
      hostname: 'Kepler-11',
      disc_year: 2010,
      discoverymethod: 'Transit',
      pl_orbper: 32,
      pl_rade: 4.19,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-11',
    },
    {
      pl_name: 'Kepler-11 f',
      hostname: 'Kepler-11',
      disc_year: 2010,
      discoverymethod: 'Transit',
      pl_orbper: 46.69,
      pl_rade: 2.49,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-11',
    },
    {
      pl_name: 'Kepler-11 g',
      hostname: 'Kepler-11',
      disc_year: 2010,
      discoverymethod: 'Transit',
      pl_orbper: 118.38,
      pl_rade: 3.33,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-11',
    },
    {
      pl_name: 'Kepler-20 b',
      hostname: 'Kepler-20',
      disc_year: 2011,
      discoverymethod: 'Transit',
      pl_orbper: 3.7,
      pl_rade: 1.77,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-20',
    },
    {
      pl_name: 'Kepler-20 e',
      hostname: 'Kepler-20',
      disc_year: 2011,
      discoverymethod: 'Transit',
      pl_orbper: 6.1,
      pl_rade: 0.82,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-20',
    },
    {
      pl_name: 'Kepler-20 c',
      hostname: 'Kepler-20',
      disc_year: 2011,
      discoverymethod: 'Transit',
      pl_orbper: 10.85,
      pl_rade: 2.89,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-20',
    },
    {
      pl_name: 'Kepler-20 f',
      hostname: 'Kepler-20',
      disc_year: 2011,
      discoverymethod: 'Transit',
      pl_orbper: 19.58,
      pl_rade: 0.95,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-20',
    },
    {
      pl_name: 'Kepler-20 g',
      hostname: 'Kepler-20',
      disc_year: 2016,
      discoverymethod: 'Radial Velocity',
      pl_orbper: 34.94,
      pl_rade: null,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-20',
    },
    {
      pl_name: 'Kepler-20 d',
      hostname: 'Kepler-20',
      disc_year: 2011,
      discoverymethod: 'Transit',
      pl_orbper: 77.61,
      pl_rade: 2.61,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-20',
    },
    {
      pl_name: 'TOI-178 b',
      hostname: 'TOI-178',
      disc_year: 2021,
      discoverymethod: 'Transit',
      pl_orbper: 1.91,
      pl_rade: 1.2,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/TOI-178',
    },
    {
      pl_name: 'TOI-178 c',
      hostname: 'TOI-178',
      disc_year: 2021,
      discoverymethod: 'Transit',
      pl_orbper: 3.24,
      pl_rade: 1.75,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/TOI-178',
    },
    {
      pl_name: 'TOI-178 d',
      hostname: 'TOI-178',
      disc_year: 2021,
      discoverymethod: 'Transit',
      pl_orbper: 6.56,
      pl_rade: 2.7,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/TOI-178',
    },
    {
      pl_name: 'TOI-178 e',
      hostname: 'TOI-178',
      disc_year: 2021,
      discoverymethod: 'Transit',
      pl_orbper: 9.96,
      pl_rade: 2.3,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/TOI-178',
    },
    {
      pl_name: 'TOI-178 f',
      hostname: 'TOI-178',
      disc_year: 2021,
      discoverymethod: 'Transit',
      pl_orbper: 15.23,
      pl_rade: 2.42,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/TOI-178',
    },
    {
      pl_name: 'TOI-178 g',
      hostname: 'TOI-178',
      disc_year: 2021,
      discoverymethod: 'Transit',
      pl_orbper: 20.72,
      pl_rade: 2.94,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/TOI-178',
    },
    {
      pl_name: 'HD 10180 c',
      hostname: 'HD 10180',
      disc_year: 2010,
      discoverymethod: 'Radial Velocity',
      pl_orbper: 5.76,
      pl_rade: null,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/HD-10180',
    },
    {
      pl_name: 'HD 10180 d',
      hostname: 'HD 10180',
      disc_year: 2010,
      discoverymethod: 'Radial Velocity',
      pl_orbper: 16.36,
      pl_rade: null,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/HD-10180',
    },
    {
      pl_name: 'HD 10180 e',
      hostname: 'HD 10180',
      disc_year: 2010,
      discoverymethod: 'Radial Velocity',
      pl_orbper: 49.75,
      pl_rade: null,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/HD-10180',
    },
    {
      pl_name: 'HD 10180 f',
      hostname: 'HD 10180',
      disc_year: 2010,
      discoverymethod: 'Radial Velocity',
      pl_orbper: 122.74,
      pl_rade: null,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/HD-10180',
    },
    {
      pl_name: 'HD 10180 g',
      hostname: 'HD 10180',
      disc_year: 2010,
      discoverymethod: 'Radial Velocity',
      pl_orbper: 604.67,
      pl_rade: null,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/HD-10180',
    },
    {
      pl_name: 'HD 10180 h',
      hostname: 'HD 10180',
      disc_year: 2010,
      discoverymethod: 'Radial Velocity',
      pl_orbper: 2205,
      pl_rade: null,
      source: 'https://exoplanetarchive.ipac.caltech.edu/overview/HD-10180',
    },
    {
      pl_name: 'HD 112987 b',
      disc_year: 2026,
      sy_dist: 222.328,
      source: 'https://science.nasa.gov/exoplanets/exoplanet-catalog/',
    },
    {
      pl_name: 'HIP 88962 b',
      disc_year: 2026,
      sy_dist: 27.2796,
      source: 'https://science.nasa.gov/exoplanets/exoplanet-catalog/',
    },
    {
      pl_name: 'TOI-6981 b',
      disc_year: 2026,
      sy_dist: 25.4675,
      source: 'https://science.nasa.gov/exoplanets/exoplanet-catalog/',
    },
    {
      pl_name: 'OGLE-2015-BLG-1395L b',
      disc_year: 2026,
      sy_dist: 2500,
      source: 'https://science.nasa.gov/exoplanets/exoplanet-catalog/',
    },
    {
      pl_name: 'RX J0534.0-0221 b',
      disc_year: 2026,
      sy_dist: 34.3535,
      source: 'https://science.nasa.gov/exoplanets/exoplanet-catalog/',
    },
    {
      pl_name: 'TOI-2535 b',
      disc_year: 2026,
      sy_dist: 343.587,
      source: 'https://science.nasa.gov/exoplanets/exoplanet-catalog/',
    },
    {
      pl_name: 'OGLE-2013-BLG-1125L b',
      disc_year: 2026,
      sy_dist: 1000,
      source: 'https://science.nasa.gov/exoplanets/exoplanet-catalog/',
    },
    {
      pl_name: 'TYC 4998-437-1 b',
      disc_year: 2026,
      sy_dist: 134.019,
      source: 'https://science.nasa.gov/exoplanets/exoplanet-catalog/',
    },
    {
      pl_name: 'HIP 105707 b',
      disc_year: 2026,
      sy_dist: 49.8418,
      source: 'https://science.nasa.gov/exoplanets/exoplanet-catalog/',
    },
    {
      pl_name: 'KMT-2026-BLG-0083L c',
      disc_year: 2026,
      sy_dist: 6770,
      source: 'https://science.nasa.gov/exoplanets/exoplanet-catalog/',
    },
    {
      pl_name: 'KMT-2026-BLG-0083L b',
      disc_year: 2026,
      sy_dist: 6770,
      source: 'https://science.nasa.gov/exoplanets/exoplanet-catalog/',
    },
    {
      pl_name: 'TIC 220432308 b',
      disc_year: 2026,
      sy_dist: 349.883,
      source: 'https://science.nasa.gov/exoplanets/exoplanet-catalog/',
    },
    {
      pl_name: 'TOI-4596 b',
      disc_year: 2026,
      sy_dist: 93.4913,
      source: 'https://science.nasa.gov/exoplanets/exoplanet-catalog/',
    },
    {
      pl_name: 'TOI-5217 A b',
      disc_year: 2026,
      sy_dist: 517.506,
      source: 'https://science.nasa.gov/exoplanets/exoplanet-catalog/',
    },
    {
      pl_name: 'TOI-7176 b',
      disc_year: 2026,
      sy_dist: 69.3535,
      source: 'https://science.nasa.gov/exoplanets/exoplanet-catalog/',
    },
  ];
  const planetQuery =
    'select pl_name,hostname,disc_year,discoverymethod,pl_rade,pl_orbper,sy_dist,pl_bmasse,pl_bmassprov,pl_eqt from pscomppars order by pl_name';
  const planetURL =
    'https://exoplanetarchive.ipac.caltech.edu/TAP/sync?format=json&query=' +
    encodeURIComponent(planetQuery);
  const planetCountURL =
    'https://exoplanetarchive.ipac.caltech.edu/TAP/sync?format=json&query=' +
    encodeURIComponent('select count(pl_name) as planet_count from pscomppars');
  const snapshotPath = './assets/exoplanets/nasa-20261209.json';
  const snapshotHash = '534bccefc8d7b1eff4df9497ae64df155af55585619a0ed86b08c4c0582fa9a9';
  let snapshotPending;
  let snapshotRows;
  let snapshotFailed = false;
  let planetRows = planetSeed;
  function loadPlanetSnapshot() {
    if (snapshotRows) return Promise.resolve(snapshotRows);
    if (!snapshotPending) {
      snapshotPending = (async () => {
        const response = await fetch(snapshotPath, { credentials: 'same-origin' });
        if (!response.ok) throw new Error('snapshot unavailable');
        const packet = await response.json();
        const columns = [
          'pl_name',
          'hostname',
          'disc_year',
          'discoverymethod',
          'pl_rade',
          'pl_orbper',
          'sy_dist',
          'pl_bmasse',
          'pl_bmassprov',
          'pl_eqt',
        ];
        if (
          packet.count !== 6476 ||
          packet.sha256 !== snapshotHash ||
          JSON.stringify(packet.columns) !== JSON.stringify(columns) ||
          !Array.isArray(packet.rows) ||
          packet.rows.length !== packet.count ||
          packet.rows.some((row) => !Array.isArray(row) || row.length !== columns.length)
        )
          throw new Error('invalid snapshot');
        const raw = packet.rows.map((row) =>
          Object.fromEntries(columns.map((key, i) => [key, row[i]])),
        );
        const hex = await sha256Hex(JSON.stringify(raw) + '\n');
        if (hex !== snapshotHash) throw new Error('snapshot checksum mismatch');
        snapshotRows = normalizePlanets(raw);
        return snapshotRows;
      })().catch((error) => {
        snapshotPending = null;
        throw error;
      });
    }
    return snapshotPending;
  }
  let planetStatus = '初期収録（暫定値・原典で要確認）';
  const planetDefaults = { search: '', method: '', radius: '', sort: 'gallery', page: 0 };
  const planetView = { ...planetDefaults };
  const radiusBands = [
    ['small', '半径：地球以下', 0, 1],
    ['earth2', '半径：地球の1倍超～2倍', 1, 2],
    ['earth4', '半径：地球の2倍超～4倍', 2, 4],
    ['earth10', '半径：地球の4倍超～10倍', 4, 10],
    ['giant', '半径：地球の10倍超', 10, Infinity],
  ];
  function radiusBand(planet) {
    const radius = planet.pl_rade;
    if (!Number.isFinite(radius) || radius <= 0) return 'unknown';
    return radiusBands.find(([, , lower, upper]) => radius > lower && radius <= upper)[0];
  }
  const planetImages = new Map();
  for (const [name, file, kind, credit] of [
    ['PDS 70 b', 'eso1821a', '観測画像', 'ESO/A. Müller et al.'],
    ['AB Pic b', 'eso0515d', '観測画像', 'ESO'],
    ['2MASS J12073346-3932539 b', 'eso0515a', '観測画像', 'ESO'],
    ['bet Pic b', 'eso1024c', '観測画像', 'ESO/A.-M. Lagrange'],
  ]) {
    planetImages.set(name, {
      file,
      kind,
      credit,
      source: 'https://www.eso.org/public/images/' + file + '/',
      license: 'https://creativecommons.org/licenses/by/4.0/',
    });
  }
  function directPlanetImage(planet) {
    const image = planetImages.get(planet.pl_name);
    return image?.kind === '観測画像' ? image : undefined;
  }
  function galleryRank(planet) {
    return directPlanetImage(planet) ? 0 : 3;
  }
  function discoveryPhoto(alt, attributes) {
    return Object.assign(node('img', 'nx-discovery-photo'), { alt }, attributes, {
      decoding: 'async',
    });
  }
  function planetImageCard(planet, image) {
    const art = node('div', 'nx-discovery-art');
    const photo = discoveryPhoto(planet.pl_name + '：' + image.kind, { loading: 'lazy' });
    photo.addEventListener(
      'error',
      () => {
        art.replaceChildren(
          node('span', '', '画像を読み込めませんでした'),
          ...planetSizeDiagram(planet).childNodes,
        );
      },
      { once: true },
    );
    photo.src = './assets/exoplanets/gallery/' + image.file + '.webp';
    art.append(photo);
    return art;
  }
  function selectPlanets(data, keyword, method, radius, sort) {
    const result = data.filter(
      (p) =>
        [p.pl_name, p.hostname, p.discoverymethod].some((v) =>
          String(v || '')
            .toLowerCase()
            .includes(keyword),
        ) &&
        (!method || (method === 'unknown' ? !p.discoverymethod : p.discoverymethod === method)) &&
        (!radius || radiusBand(p) === radius),
    );
    if (sort === 'gallery') return result.sort((a, b) => galleryRank(a) - galleryRank(b));
    if (!sort) return result;
    const [field, direction] = sort.split(':');
    return result.sort((a, b) => {
      const x = a[field];
      const y = b[field];
      if (!Number.isFinite(x) && !Number.isFinite(y)) return 0;
      if (!Number.isFinite(x)) return 1;
      if (!Number.isFinite(y)) return -1;
      return direction === 'asc' ? x - y : y - x;
    });
  }
  function normalizePlanets(data) {
    if (!Array.isArray(data) || !data.length || data.length > 20000)
      throw new Error('invalid catalog');
    const names = new Set();
    const numbers = ['disc_year', 'pl_rade', 'pl_orbper', 'sy_dist', 'pl_bmasse', 'pl_eqt'];
    return data.map((row) => {
      if (
        !row ||
        typeof row.pl_name !== 'string' ||
        !row.pl_name.trim() ||
        row.pl_name.length > 160 ||
        names.has(row.pl_name) ||
        /^(Mercury|Venus|Earth|Mars|Jupiter|Saturn|Uranus|Neptune)$/i.test(row.pl_name.trim())
      )
        throw new Error('invalid planet');
      names.add(row.pl_name);
      const value = { pl_name: row.pl_name };
      for (const field of ['hostname', 'discoverymethod', 'pl_bmassprov']) {
        if (typeof row[field] === 'string' && row[field].length <= 200) value[field] = row[field];
      }
      for (const field of numbers) {
        value[field] =
          typeof row[field] === 'number' && Number.isFinite(row[field]) && row[field] > 0
            ? row[field]
            : null;
      }
      return value;
    });
  }
  function radiusScale(radius) {
    if (!Number.isFinite(radius) || radius <= 0) return null;
    const factor = 44 / Math.max(1, radius);
    return [factor, factor * radius];
  }
  // Same linear radius scale within each pair; colours are schematic only.
  function planetSizeDiagram(p) {
    const radii = radiusScale(p.pl_rade);
    const art = node('div', 'nx-discovery-art');
    if (!radii) {
      art.append(node('span', '', '半径不明・比較図なし'));
      return art;
    }
    const { svg, shape } = schematic('0 0 280 144', '地球と対象惑星の同一縮尺半径比較');
    for (const [i, cx, fill, label] of [
      [0, 72, '#74b9e8', '地球 1 R⊕'],
      [1, 208, '#e4bc81', p.pl_rade.toPrecision(3) + ' R⊕'],
    ]) {
      shape('circle', { cx, cy: 57, r: radii[i], fill });
      shape(
        'text',
        { x: cx, y: 116, 'text-anchor': 'middle', fill: '#fff', 'font-size': 12 },
        label,
      );
    }
    art.append(svg, node('span', 'nx-discovery-art-label', '半径比較模式図・外観非再現'));
    return art;
  }
  function planetPhysics(p) {
    const m = p.pl_bmasse;
    const r = p.pl_rade;
    if (p.pl_bmassprov !== 'Mass' || !Number.isFinite(m) || m <= 0 || !Number.isFinite(r) || r <= 0)
      return null;
    const density = (5.514 * m) / r ** 3;
    const gravity = m / r ** 2;
    const escape = 11.186 * Math.sqrt(m / r);
    return [density, gravity, escape].every(Number.isFinite) ? { density, gravity, escape } : null;
  }
  function physicsDetails(p) {
    const details = disclosure('物理量の計算・専門解説');
    const values = planetPhysics(p);
    if (values) {
      details.append(
        node('p', '', '平均密度（計算値）：' + values.density.toPrecision(3) + ' g/cm³'),
        node('p', '', '重力加速度（計算値）：地球の' + values.gravity.toPrecision(3) + '倍'),
        node('p', '', '脱出速度（計算値）：' + values.escape.toPrecision(3) + ' km/s'),
        node(
          'small',
          '',
          '球形・非回転近似。巨大惑星では公表半径位置での値。質量・半径は別文献や推定値の場合があり、誤差は未伝播。',
        ),
      );
    } else {
      details.append(
        node(
          'p',
          '',
          '質量由来がMassでない、または必要値が欠測のため、密度・重力・脱出速度の計算は保留。',
        ),
      );
    }
    details.append(
      node('small', '', 'M：地球質量比、R：地球半径比。'),
      node('small', '', '平均密度：ρ = 5.514 × M / R³ [g/cm³]'),
      node('small', '', '重力加速度：g / g⊕ = M / R²'),
      node('small', '', '脱出速度：v = 11.186 × √(M / R) [km/s]'),
      node(
        'small',
        '',
        '半径や平均密度だけでは大気・内部組成・液体の海・生命の有無は確定できません。',
      ),
      externalLink(
        'NASA公式データの計算方法',
        'https://exoplanetarchive.ipac.caltech.edu/docs/pscp_calc.html',
      ),
    );
    return details;
  }
  function renderPlanets(list) {
    if (planetRows === planetSeed && snapshotRows) {
      planetRows = snapshotRows;
      planetStatus = 'NASA公式収録・2026/12/10 JST・SHA-256検証済み';
    } else if (planetRows === planetSeed && !snapshotFailed) {
      const active = dialog;
      loadPlanetSnapshot()
        .then(() => {
          if (dialog === active && tab === 'planets' && scopeMatches() && planetRows === planetSeed)
            render();
        })
        .catch(() => {
          if (dialog !== active || !scopeMatches() || planetRows !== planetSeed) return;
          snapshotFailed = true;
          planetStatus = '公式収録を読み込めません。暫定データを表示しています。';
          if (tab === 'planets') render();
        });
    }
    const summary = node('p', 'nx-discovery-sub');
    summary.setAttribute('role', 'status');
    content.append(
      node('p', '', '太陽系外の確認済み惑星を探索。太陽系の8惑星は対象外です。'),
      node(
        'p',
        'nx-discovery-notice',
        '半径・質量・周期・距離は公開値。欠測は未収録と表示します。平衡温度は表面温度ではなく、質量には最小質量・推定値を含みます。図鑑の閲覧に学習完了は不要です。',
      ),
      summary,
    );
    const controls = node('div', 'nx-discovery-lab-nav');
    const search = node('input');
    search.type = 'search';
    search.placeholder = '惑星名・恒星名・発見方法';
    search.setAttribute('aria-label', '太陽系外惑星を検索');
    search.value = planetView.search;
    function setOptions(select, options) {
      select.replaceChildren(
        ...options.map(([value, title]) => {
          const option = node('option', '', title);
          option.value = value;
          return option;
        }),
      );
    }
    function makeSelect(label, options, field) {
      const select = node('select');
      select.setAttribute('aria-label', label);
      setOptions(select, options);
      select.value = planetView[field];
      select.addEventListener('change', () => {
        planetView[field] = select.value;
        planetView.page = 0;
        draw();
      });
      return select;
    }
    const method = makeSelect('発見方法で絞り込む', [], 'method');
    const radius = makeSelect(
      '半径で絞り込む',
      [
        ['', '半径：すべて'],
        ...radiusBands.map(([id, label]) => [id, label]),
        ['unknown', '半径不明'],
      ],
      'radius',
    );
    const sort = makeSelect(
      '惑星を並べ替える',
      [
        ['gallery', '画像のある惑星から'],
        ['', '収録順'],
        ['sy_dist:asc', '地球に近い順'],
        ['pl_rade:asc', '半径が小さい順'],
        ['pl_rade:desc', '半径が大きい順'],
        ['pl_orbper:asc', '公転周期が短い順'],
        ['pl_orbper:desc', '公転周期が長い順'],
        ['pl_eqt:asc', '平衡温度が低い順'],
        ['pl_eqt:desc', '平衡温度が高い順'],
        ['pl_bmasse:desc', '質量が大きい順（推定含む）'],
        ['disc_year:desc', '発見年が新しい順'],
      ],
      'sort',
    );
    const reset = action('絞り込みを解除', () => {
      Object.assign(planetView, planetDefaults);
      render();
      content.querySelector('input[type=search]')?.focus();
    });
    const prev = action('前のページ', () => {
      planetView.page--;
      draw();
    });
    const next = action('次のページ', () => {
      planetView.page++;
      draw();
    });
    const refresh = action('NASA全件データを取得', async () => {
      const active = dialog;
      const scope = activeScope;
      refresh.disabled = true;
      planetStatus = 'NASAへ問い合わせ中…';
      draw();
      try {
        const options = {
          credentials: 'omit',
          cache: 'no-store',
          signal: AbortSignal.timeout(60000),
        };
        async function fetchCount() {
          const response = await fetch(planetCountURL, options);
          if (!response.ok) throw new Error('count unavailable');
          const data = await response.json();
          const count = data?.[0]?.planet_count;
          if (!Number.isInteger(count) || count < 1000 || count > 20000)
            throw new Error('invalid count');
          return count;
        }
        const before = await fetchCount();
        const response = await fetch(planetURL, options);
        if (!response.ok) throw new Error('archive unavailable');
        const rows = normalizePlanets(await response.json());
        const after = await fetchCount();
        if (rows.length !== before || before !== after) throw new Error('incomplete archive');
        if (dialog !== active || activeScope !== scope || !scopeMatches()) return;
        planetRows = rows;
        planetView.page = 0;
        planetStatus = 'NASA PSCompPars取得日 ' + dateFormatter.format(new Date());
      } catch (_) {
        if (dialog !== active || activeScope !== scope || !scopeMatches()) return;
        planetStatus =
          '取得できませんでした。現在の収録を維持します。公式JSONを開いて保存し、下から取り込めます。';
      } finally {
        if (dialog === active && activeScope === scope && scopeMatches() && tab === 'planets') {
          refresh.disabled = false;
          draw();
        }
      }
    });
    controls.append(search, method, radius, sort, reset, refresh, prev, next);
    if (snapshotFailed && planetRows === planetSeed) {
      controls.append(
        action('公式収録を再読み込み', () => {
          snapshotFailed = false;
          render();
        }),
      );
    }
    const importLabel = node('label', '', '公式JSONを取り込む（端末内・未保存）');
    const file = node('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    importLabel.append(file);
    file.addEventListener('change', async () => {
      const active = dialog;
      const scope = activeScope;
      try {
        const selected = file.files?.[0];
        if (!selected || selected.size > 20000000) throw new Error('invalid file');
        const rows = normalizePlanets(JSON.parse(await selected.text()));
        if (dialog !== active || activeScope !== scope || !scopeMatches()) return;
        planetRows = rows;
        planetView.page = 0;
        planetStatus = '端末から読み込んだデータ（真正性は利用者が原典で確認）';
      } catch (_) {
        if (dialog !== active || activeScope !== scope || !scopeMatches()) return;
        planetStatus = 'JSONを読み込めませんでした。現在の収録を維持します。';
      }
      if (tab === 'planets') draw();
    });
    content.append(
      controls,
      importLabel,
      externalLink('NASA公式JSONを開く', planetURL),
      externalLink(
        '全件JSON生成・検査結果（GitHub Actions）',
        'https://github.com/SatoshiSuzuki3104/study-portal/actions/workflows/exoplanet-snapshot.yml',
      ),
      externalLink('NASA Exoplanet Archive', 'https://exoplanetarchive.ipac.caltech.edu/'),
      externalLink(
        'NASA 惑星3Dカタログ（想像図）',
        'https://science.nasa.gov/exoplanets/exoplanet-catalog/',
      ),
    );
    search.addEventListener('input', () => {
      planetView.search = search.value;
      planetView.page = 0;
      draw();
    });
    const fields = [
      ['発見年', 'disc_year', '年'],
      ['地球からの距離', 'sy_dist', ' pc'],
      ['公転周期', 'pl_orbper', ' 日'],
      ['半径（地球比）', 'pl_rade', ' R⊕'],
      ['質量（地球比・推定含む）', 'pl_bmasse', ' M⊕'],
      ['平衡温度', 'pl_eqt', ' K'],
    ];
    let methodSource;
    let planetRecordIds;
    let planetImageCount;
    function draw() {
      const keyword = planetView.search.trim().toLowerCase();
      if (methodSource !== planetRows) {
        methodSource = planetRows;
        planetRecordIds = planetRows.map((p) => 'planet:' + p.pl_name);
        planetImageCount = planetRows.filter(directPlanetImage).length;
        const methods = [
          ...new Set(planetRows.map((p) => p.discoverymethod).filter(Boolean)),
        ].sort();
        setOptions(method, [
          ['', '発見方法：すべて'],
          ...methods.map((value) => [value, value]),
          ['unknown', '発見方法不明'],
        ]);
        if (
          planetView.method &&
          planetView.method !== 'unknown' &&
          !methods.includes(planetView.method)
        )
          planetView.method = '';
        method.value = planetView.method;
      }
      const rows = selectPlanets(
        planetRows,
        keyword,
        planetView.method,
        planetView.radius,
        planetView.sort,
      );
      const pages = Math.max(1, Math.ceil(rows.length / 24));
      planetView.page = Math.max(0, Math.min(planetView.page, pages - 1));
      summary.textContent =
        planetStatus +
        '｜既存収録惑星' +
        planetRows.length.toLocaleString('ja-JP') +
        '天体｜該当' +
        rows.length.toLocaleString('ja-JP') +
        '天体｜直接撮像掲載' +
        planetImageCount.toLocaleString('ja-JP') +
        '天体・未収録' +
        (planetRows.length - planetImageCount).toLocaleString('ja-JP') +
        '天体｜' +
        (planetView.page + 1) +
        ' / ' +
        pages +
        ' ページ';
      prev.disabled = planetView.page === 0;
      next.disabled = planetView.page >= pages - 1;
      clearViewObserver();
      showRecordSummary(planetRecordIds);
      list.replaceChildren();
      for (const p of rows.slice(planetView.page * 24, (planetView.page + 1) * 24)) {
        const article = node('article', 'nx-discovery-card');
        const image = directPlanetImage(p);
        article.append(image ? planetImageCard(p, image) : planetSizeDiagram(p));
        if (image) {
          article.append(
            externalLink(image.kind + '・' + image.credit + '（原典）', image.source),
            externalLink('CC BY 4.0', image.license),
            externalLink('画像を拡大', './assets/exoplanets/gallery/' + image.file + '.webp'),
            node('small', '', '掲載用WebP変換画像'),
            node('small', '', '直接撮像による観測画像。惑星表面の写真ではありません。'),
          );
          if (image.file === 'eso1024c')
            article.append(
              node('small', '', 'ESOが注記した合成画像。惑星の信号は2003年と2009年のNACO観測。'),
            );
        } else {
          article.append(node('small', '', '直接撮像画像未収録・大きさ比較は模式図'));
        }
        article.append(
          node('small', 'nx-discovery-category', '太陽系外惑星'),
          node('h3', '', p.pl_name),
          node('p', 'nx-discovery-summary', '恒星：' + (p.hostname || '未収録')),
          node('small', '', '発見方法：' + (p.discoverymethod || '未収録')),
        );
        for (const [label, field, unit] of fields) {
          const value = p[field];
          article.append(
            node(
              'small',
              '',
              label + '：' + (value == null ? '未収録' : value.toLocaleString('ja-JP') + unit),
            ),
          );
        }
        const band = radiusBands.find(([id]) => id === radiusBand(p));
        article.append(node('small', '', band ? band[1] + '（大きさ区分）' : '半径区分：不明'));
        if (Number.isFinite(p.sy_dist))
          article.append(
            node('small', '', '距離：約' + (p.sy_dist * 3.26156).toFixed(2) + ' 光年'),
          );
        if (p.pl_bmassprov) article.append(node('small', '', '質量の由来：' + p.pl_bmassprov));
        if (image) article.append(disclosure('地球との大きさ比較', planetSizeDiagram(p)));
        article.append(physicsDetails(p));
        const archiveUrl =
          'https://exoplanetarchive.ipac.caltech.edu/overview/' + encodeURIComponent(p.pl_name);
        article.append(externalLink('公式原典・詳細を見る', p.source || archiveUrl));
        const id = 'planet:' + p.pl_name;
        addRecordControls(article, id);
        if (planetRows === planetSeed || planetRows === snapshotRows)
          addDialogueTarget(article, {
            id,
            title: p.pl_name,
            category: '太陽系外惑星',
            description:
              '恒星：' +
              (p.hostname || '未収録') +
              '。発見方法：' +
              (p.discoverymethod || '未収録'),
            source: archiveUrl,
            imageKind: image ? 'observation' : 'schematic',
          });
        list.append(article);
      }
      if (!rows.length) list.append(node('p', '', '一致する惑星はありません。'));
      if (list.isConnected) reconcileDialogueSelection();
    }
    draw();
  }
  // Independent photo-backed nature pilot; no account state or storage writes.
  const natureItems = [
    {
      id: 'M001',
      kind: 'mountains',
      name: '富士山',
      reading: 'ふじさん',
      region: '山梨県・静岡県',
      stats: '標高 3,776 m（剣ヶ峯）',
      summary: '日本最高峰。山頂から山麓へ広がる火山地形と、周囲の湖沼から見た山容を観察できる。',
      study: '標高・気温の鉛直変化、火山地形、降水と地下水涵養を関連付けて学ぶ。',
      source: 'https://maps.gsi.go.jp/3d/mountain/mountain.html',
      image:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/Mount_Fuji_from_Lake_Kawaguchi_s2.jpg/330px-Mount_Fuji_from_Lake_Kawaguchi_s2.jpg',
      photoSource: 'https://commons.wikimedia.org/wiki/File:Mount_Fuji_from_Lake_Kawaguchi_s2.jpg',
      author: 'Alpsdake',
      license: '4.0',
      date: '2018-03-13',
      caption: '河口湖から望む富士山',
    },
    {
      id: 'M002',
      kind: 'mountains',
      name: '槍ヶ岳',
      reading: 'やりがたけ',
      region: '北アルプス',
      stats: '標高 3,180 m',
      summary: '飛騨山脈南部の鋭い岩峰。雪の残る槍沢からの山容を写真で確認できる。',
      study: '高山の積雪・風・地形と、登山時の気象変化を学ぶ。',
      source: 'https://maps.gsi.go.jp/3d/mountain/mountain.html',
      image:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/24/Mount_Yari_from_Yarisawa.jpg/330px-Mount_Yari_from_Yarisawa.jpg',
      photoSource: 'https://commons.wikimedia.org/wiki/File:Mount_Yari_from_Yarisawa.jpg',
      author: 'Alpsdake',
      license: '3.0',
      date: '1995-05-05',
      caption: '槍沢上部から望む槍ヶ岳',
    },
    {
      id: 'R001',
      kind: 'rivers',
      name: '淀川',
      reading: 'よどがわ',
      region: '近畿地方・淀川水系',
      stats: '幹川流路延長 75.1 km｜水系全体の流域面積 8,240 km²',
      summary: '琵琶湖から瀬田川・宇治川を経て桂川・木津川と合流し、大阪湾へ注ぐ。',
      study: '水位観測、洪水時の流量、堰・水門の遠隔監視、上水道の取水を学ぶ。',
      source:
        'https://www.mlit.go.jp/river/toukei_chousa/kasen/jiten/nihon_kawa/0616_yodogawa/0616_yodogawa_00.html',
      image:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/06/%E6%B7%80%E5%B7%9D%E6%B2%B3%E5%B7%9D%E5%85%AC%E5%9C%92%E3%81%8B%E3%82%89%E8%A6%8B%E3%81%9F%E5%AF%BE%E5%B2%B8.jpg/330px-%E6%B7%80%E5%B7%9D%E6%B2%B3%E5%B7%9D%E5%85%AC%E5%9C%92%E3%81%8B%E3%82%89%E8%A6%8B%E3%81%9F%E5%AF%BE%E5%B2%B8.jpg',
      photoSource: 'https://commons.wikimedia.org/wiki/File:淀川河川公園から見た対岸.jpg',
      author: 'jz5',
      license: '4.0',
      date: '2025-01-12',
      caption: '淀川河川公園から見た対岸',
    },
    {
      id: 'R002',
      kind: 'rivers',
      name: '信濃川',
      reading: 'しなのがわ',
      region: '長野県・新潟県など｜信濃川水系',
      stats: '幹川流路延長 367 km｜水系全体の流域面積 11,900 km²',
      summary: '長野県では千曲川と呼ばれ、新潟県で信濃川となり日本海へ注ぐ。日本で最も長い河川。',
      study: '流域面積と流量の違い、分水路、洪水対策と発電設備を学ぶ。',
      source:
        'https://www.mlit.go.jp/river/toukei_chousa/kasen/jiten/nihon_kawa/0405_shinano/0405_shinano_00.html',
      image:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Shinano_river.JPG/330px-Shinano_river.JPG',
      photoSource: 'https://commons.wikimedia.org/wiki/File:Shinano_river.JPG',
      author: 'Sengoku40',
      license: '3.0',
      date: '2012-03-27',
      caption: '信濃川河口付近',
    },
    {
      id: 'V001',
      kind: 'volcanoes',
      name: '桜島',
      reading: 'さくらじま',
      region: '鹿児島県',
      stats: '安山岩～デイサイトの成層火山',
      summary: '姶良カルデラの南縁に位置し、北岳・中岳・南岳を持つ。1914年の噴火で地形が変化した。',
      study: '噴煙・降灰・火山性地震・地殻変動と観測計器、砂防を関連付けて学ぶ。',
      source: 'https://www.data.jma.go.jp/vois/data/fukuoka/506_Sakurajima/506_index.html',
      image: 'https://www.jma-net.go.jp/kagoshima/vol/photogallery/photos/p1_22.jpg',
      photoSource: 'https://www.jma-net.go.jp/kagoshima/vol/photogallery/index.html',
      author: '鹿児島地方気象台',
      license: 'P-DATA-1.0',
      date: '2012-09-24',
      caption: '桜島・昭和火口の噴火（黒神河原から撮影。過去の記録写真・現在の状況ではない）',
    },
  ];
  // Classification is separate from identity: Fuji belongs to both catalogues.
  const natureTopics = {
    M001: ['地形', '火山', '気象', '水循環', '防災'],
    M002: ['地形', '気象', '水循環', '防災'],
    R001: ['水循環', '生態系', '橋梁', '交通', '防災', '電気設備'],
    R002: ['水循環', '生態系', '橋梁', '交通', '防災', '電気設備'],
    V001: ['地形', '火山', '気象', '防災', '電気設備'],
  };
  const natureExtras = {
    M001: [
      [
        '活火山としての富士山',
        '地震計・傾斜計・空振計・GNSS・監視カメラで火山活動を観測。',
        'https://www.data.jma.go.jp/vois/data/tokyo/314_Fujisan/314_index.html',
      ],
      [
        '噴火履歴',
        '火山活動史は気象庁の資料を参照。現在の警戒情報と区別する。',
        'https://ds.data.jma.go.jp/svd/vois/data/tokyo/314_Fujisan/314_history.html',
      ],
    ],
    V001: [
      [
        '地形の変化',
        '1914年の噴火の溶岩で大隅半島と陸続きになった。',
        'https://www.data.jma.go.jp/vois/data/fukuoka/506_Sakurajima/506_index.html',
      ],
      [
        '観測技術',
        '地震計・傾斜計・空振計・GNSS・監視カメラ。',
        'https://www.data.jma.go.jp/vois/data/fukuoka/506_Sakurajima/506_index.html',
      ],
    ],
    R001: [
      [
        '河川の深さ',
        '地点別の水深情報図あり。水位と水深は別であり、基準面・測量時期・河床の変化を考慮する。単一の水深値は未登録。',
        'https://www.kkr.mlit.go.jp/yodogawa/use/ship/index.html',
      ],
      [
        '河川幅',
        '測線と水位によって異なる。水面幅・低水路幅・堤防間幅を区別する。地点別実測値は未確認。',
        'https://maps.gsi.go.jp/',
      ],
      [
        '釣りの記録',
        '淀川下流右岸（姫島～十三）で2026年9月27日にハゼ釣り大会が開催された。釣果の保証ではない。',
        'https://oftca.or.jp/archives/3105',
      ],
      [
        '生態系・保護',
        '淀川水系はイタセンパラ等の重要な生息地。生息確認は捕獲可能という意味ではない。遊漁規則・保護指定を別途確認する。',
        'https://www.env.go.jp/nature/important_wetland/wetland/w317.html',
      ],
      [
        '橋梁：淀川大橋',
        '国道2号。1926年8月架設。2016年の工事報告資料では橋長724.516 m、全幅員20.828 m、中央径間は鋼ワーレントラス。',
        'https://www.kkr.mlit.go.jp/gijyutu/sougouhyouka/kouji/qgl8vl0000006i0c-att/160418kishahaihu.pdf#page=2',
      ],
      [
        '橋梁の利用状況',
        '同じ2016年報告資料に34,797台/24h、23,998台/12hと記載。調査年は資料の表では未確認。現在値・通行人数ではない。歩行者・自転車の通行人数は未確認。',
        'https://www.kkr.mlit.go.jp/gijyutu/sougouhyouka/kouji/qgl8vl0000006i0c-att/160418kishahaihu.pdf#page=2',
      ],
      [
        '交通量の調べ方',
        '道路交通センサスの調査区間・年・観測時間を照合。車両数と人数を区別。',
        'https://www.pref.osaka.lg.jp/o130060/doroseibi/census/index.html',
      ],
    ],
    R002: [
      [
        '河川の深さ・幅',
        '地点・観測時点・測定方法に対応した原典値を今後登録する。未確認の数値は表示しない。',
        'https://maps.gsi.go.jp/',
      ],
      [
        '河川観測',
        '水位・雨量の観測情報は川の防災情報を参照。水位と水深を区別する。',
        'https://www.river.go.jp/',
      ],
    ],
  };
  const natureLabels = {
    mountains: '日本百名山',
    rivers: '一級水系・代表本川',
    volcanoes: '活火山',
  };
  function natureKind(item) {
    return item.kind;
  }
  function natureMatches(item, kind) {
    return item.kind === kind || (item.id === 'M001' && kind === 'volcanoes');
  }
  function natureRelated(item) {
    const own = natureTopics[item.id] || [];
    return natureItems
      .filter((other) => other.id !== item.id)
      .map((other) => ({
        item: other,
        topics: own.filter((topic) => (natureTopics[other.id] || []).includes(topic)),
      }))
      .filter((other) => other.topics.length)
      .sort((a, b) => b.topics.length - a.topics.length);
  }
  function appendNaturePhoto(article, item) {
    const jma = item.license === 'P-DATA-1.0';
    const license = /^[234]\.0$/.test(item.license) ? 'CC BY-SA ' + item.license : item.license;
    const terms = {
      'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/',
      'PD-self': item.photoSource,
      'P-DATA-1.0': 'https://www.jma.go.jp/jma/kishou/info/coment.html',
    };
    const art = node('div', 'nx-discovery-art');
    let loading = false;
    const show = action('実写真を表示', loadNaturePhoto);
    function loadNaturePhoto() {
      if (loading || !art.isConnected) return;
      loading = true;
      show.disabled = true;
      show.textContent = '画像取得中';
      const img = node('img', 'nx-discovery-photo');
      img.alt = item.caption;
      img.referrerPolicy = 'no-referrer';
      img.decoding = 'async';
      img.addEventListener(
        'load',
        () => {
          if (art.isConnected) art.replaceChildren(img);
        },
        { once: true },
      );
      img.addEventListener(
        'error',
        () => {
          loading = false;
          if (!art.isConnected) return;
          show.disabled = false;
          show.textContent = '取得できませんでした・再試行';
        },
        { once: true },
      );
      img.src = item.image;
    }
    art.append(show);
    observePhoto(art, loadNaturePhoto);
    article.append(
      art,
      node('small', '', item.caption + '｜撮影 ' + item.date),
      node('small', '', '撮影・提供: ' + item.author),
      externalLink('写真原典', item.photoSource),
      ...(jma ? [externalLink('画像を拡大', item.image)] : []),
      externalLink(
        jma
          ? '気象庁利用条件（公共データ利用規約）'
          : license === 'PD-self'
            ? '著作者によるパブリックドメイン宣言'
            : license,
        terms[license] ||
          'https://creativecommons.org/licenses/' +
            license.slice(3).toLowerCase().replace(' ', '/') +
            '/',
      ),
    );
  }

  function riverProfileUrl(code, section = '00') {
    return (
      'https://www.mlit.go.jp/river/toukei_chousa/kasen/jiten/nihon_kawa/' +
      code +
      '/' +
      code +
      '_' +
      section +
      '.html'
    );
  }
  function appendRiverProfile(article, row) {
    article.append(
      node('p', '', '国交省「日本の川」掲載河川：' + row.river + '。' + row.reference),
      externalLink('河川概要・流域図', riverProfileUrl(row.profile)),
      externalLink('川の歴史', riverProfileUrl(row.profile, '01')),
      externalLink('自然環境', riverProfileUrl(row.profile, '04')),
      externalLink('主な災害（過去の記録）', riverProfileUrl(row.profile, '02')),
    );
    if (row.fish)
      article.append(
        node(
          'p',
          '',
          '自然環境資料に登場する魚類：' +
            row.fish.join('・') +
            '。現在の生息確認・釣果・遊漁許可は別途確認が必要です。',
        ),
      );
    for (const related of row.related || [])
      article.append(
        externalLink('関連河川・区間：' + related.river, riverProfileUrl(related.profile)),
      );
  }

  function natureIndex(kind, target, list) {
    const details = node('details');
    const summary = node('summary', '', '対象一覧を検索（' + target + '件）');
    const status = node('p', 'nx-discovery-sub');
    status.setAttribute('role', 'status');
    details.append(summary, status);
    const rivers = 'https://www.mlit.go.jp/river/basic_info/jigyo_keikaku/gaiyou/seibi/';
    const mountains = kind === 'mountains';
    const volcanoes = kind === 'volcanoes';
    const file = volcanoes ? 'volcanoes-catalog' : kind + '-index';
    const cards = mountains
      ? { JM052: 'M001', JM063: 'M002' }
      : volcanoes
        ? { 'JMA-056': 'M001', 'JMA-091': 'V001' }
        : { 'yodo_index.html': 'R001', 'shinanogawa_index.html': 'R002' };
    let loading = false;
    async function load() {
      if (!details.open || loading) return;
      loading = true;
      status.textContent = '読込中…';
      try {
        const [response, photos] = await Promise.all([
          fetch('./nexus-' + file + '.json?v=' + (kind === 'rivers' ? 'final03' : '694')),
          fetch('./nexus-nature-photos.json?v=final03-photos3')
            .then((res) => (res.ok ? res.json() : null))
            .catch(() => null),
        ]);
        if (!response.ok) throw Error();
        const data = await response.json();
        const rows = volcanoes ? data.items : data;
        if (!Array.isArray(rows) || rows.length !== target) throw Error();
        if (!details.isConnected) return;
        const search = node('input');
        search.type = 'search';
        search.placeholder =
          mountains || volcanoes ? '名称・番号で検索' : '水系・地域・支川・魚名・番号で検索';
        search.setAttribute('aria-label', natureLabels[kind] + 'の検索');
        const results = node('ul');
        const preview = node('div');
        const gsi = 'https://www.gsi.go.jp/KOKUJYOHO/MOUNTAIN/1003zan20260331.csv';
        function clearPreview() {
          const art = preview.querySelector('.nx-discovery-art');
          if (art) {
            photoObserver?.unobserve(art);
            pendingPhotos.delete(art);
          }
          preview.replaceChildren();
          reconcileDialogueSelection();
        }
        const photoOnly = node('input');
        photoOnly.type = 'checkbox';
        const photoLabel = node('label');
        photoLabel.append(
          photoOnly,
          mountains || volcanoes ? ' 写真ありのみ' : ' 本川写真ありのみ',
        );
        const photoFor = (row) => photos?.[row.path || row.name];
        const hasPhoto = (row) => {
          const photo = photoFor(row);
          if (!photo?.author || !photo.date) return false;
          if (photo.license === 'P-DATA-1.0') {
            const match =
              /^https:\/\/www\.data\.jma\.go\.jp\/vois\/data\/[a-z]+\/(\d{3})_[\w-]+\/\1_picture1\.jpg$/.exec(
                photo.image,
              );
            return Boolean(
              match &&
              photo.author === '気象庁' &&
              (!volcanoes || match[1] === row.gallery) &&
              photo.photoSource === photo.image.replace('_picture1.jpg', '_index.html'),
            );
          }
          return Boolean(
            /^https:\/\/thumb\.wikimedia\.org\/wikipedia\/commons\/thumb\//.test(photo.image) &&
            /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(photo.photoSource) &&
            /^(?:CC BY(?:-SA)? [234]\.0|CC0 1\.0|PD-self)$/.test(photo.license),
          );
        };
        const cardFor = (row) => cards[row.id || row.path];
        const hasDirectPhoto = (row) => Boolean(cardFor(row) || hasPhoto(row));
        function showEntry(row, label) {
          // Preserve the pilot IDs. Index entries use the fixed first edition numbers from 101.
          const number = mountains ? Number(row.id.slice(2)) : row.number;
          const id = (mountains ? 'M' : volcanoes ? 'V' : 'R') + (100 + number);
          const source = mountains ? gsi : volcanoes ? row.references[0] : rivers + row.path;
          const note = mountains
            ? '百名山の選定候補。原著未照合。国土地理院の参考地点（連番' +
              row.serial +
              '）の北緯' +
              row.lat +
              '度、東経' +
              row.lon +
              '度。'
            : volcanoes
              ? '気象庁の活火山表。活火山の分類だけでは現在の噴火の有無や警戒レベルは分かりません。'
              : '整備基本方針の流域図で、本川と支川の合流点や分水界を探しましょう。水位は地点ごとの基準面からの高さで、水深とは異なります。';
          clearPreview();
          const article = node('article', 'nx-discovery-card');
          const photo = photoFor(row);
          const facility =
            row.facility && catalog.byType.T.find((item) => item.id === row.facility.id);
          let imageKind = 'unknown';
          let caption = photos ? '写真未収録。' : '写真台帳を取得できません。';
          if (hasPhoto(row)) {
            appendNaturePhoto(article, photo);
            imageKind = 'photograph';
            caption =
              photo.license === 'P-DATA-1.0'
                ? '気象庁ホームページより。撮影時の記録で、現在の火山活動を示すものではありません。'
                : 'Wikimedia Commons 縮小画像。「写真原典」で拡大できます。' + photo.caption + '。';
          } else if (facility) {
            const art = node('div', 'nx-discovery-art');
            article.append(art);
            if (addPhoto(article, art, facility)) {
              imageKind = 'photograph';
              caption = facility.title + '（' + row.facility.date + '撮影）。水系内の施設です。';
            }
          }
          article.append(
            node('h3', '', row.name),
            node('p', '', label),
            node('p', '', note),
            node('small', '', caption + '名称を選ぶとAIに質問できます。'),
            externalLink(
              mountains
                ? '国土地理院の標高一覧（CSV）'
                : volcanoes
                  ? '気象庁の活火山表'
                  : '河川整備基本方針',
              source,
            ),
          );
          if (volcanoes)
            article.append(
              externalLink(
                '気象庁の写真集（撮影者は各写真を参照）',
                'https://www.data.jma.go.jp/vois/data/filing/kazanbosai/volpictures.html#' +
                  row.gallery,
              ),
              externalLink('火山活動の履歴', row.references[1]),
              externalLink(
                '現在の火山情報',
                'https://www.data.jma.go.jp/vois/data/report/activity_info/index.html',
              ),
            );
          if (!mountains && !volcanoes) {
            appendRiverProfile(article, row);
            article.append(externalLink('川の防災情報', 'https://www.river.go.jp/'));
          }
          preview.append(article);
          addDialogueTarget(article, {
            id: 'nature:' + id,
            title: row.name,
            category: natureLabels[kind],
            description:
              label +
              '。' +
              note +
              caption +
              (row.reference ? row.river + '。' + row.reference : ''),
            source: row.profile ? riverProfileUrl(row.profile) : source,
            imageKind,
          });
          article.querySelector('.nx-discovery-topic').focus();
        }
        const normalize = (value) => value.normalize('NFKC').toLowerCase();
        function filter() {
          const terms = normalize(search.value.trim()).split(/\s+/);
          clearPreview();
          results.replaceChildren();
          for (const row of rows) {
            if (photoOnly.checked && !hasDirectPhoto(row)) continue;
            const label = mountains
              ? row.id +
                ' ' +
                row.name +
                ' ｜ ' +
                row.point +
                ' ' +
                row.height +
                ' m（' +
                row.prefecture +
                '）'
              : volcanoes
                ? row.id + ' ' + row.name + ' ' + row.roman + '（' + row.region + '）'
                : row.number + ' ' + row.name + (row.region ? '（' + row.region + '）' : '');
            const searchable = normalize(
              [
                label,
                row.river,
                ...(row.fish || []),
                ...(row.related || []).map((item) => item.river),
              ].join(' '),
            );
            if (!terms.every((term) => searchable.includes(term))) continue;
            const entry = node('li');
            if (mountains) {
              entry.append(
                externalLink(label, 'https://maps.gsi.go.jp/#14/' + row.lat + '/' + row.lon + '/'),
              );
            } else if (volcanoes) {
              entry.textContent = label;
            } else {
              if (!/^[a-z0-9_]+\.html$/.test(row.path)) throw Error();
              entry.append(externalLink(label, rivers + row.path));
            }
            const card = cardFor(row);
            if (hasDirectPhoto(row)) entry.append(node('small', '', ' ｜ 写真あり '));
            else if (row.facility)
              entry.append(
                node(
                  'small',
                  '',
                  photos
                    ? ' ｜ 本川写真未収録・関連施設の写真あり '
                    : ' ｜ 本川写真登録不明・関連施設の写真あり ',
                ),
              );
            else entry.append(node('small', '', photos ? ' ｜ 写真未収録 ' : ' ｜ 写真登録不明 '));
            if (row.profile && card) {
              const profile = node('details');
              profile.append(node('summary', '', '水系資料'));
              appendRiverProfile(profile, row);
              entry.append(profile);
            }
            if (card)
              entry.append(
                action('収録カードへ', () => {
                  details.open = false;
                  list
                    .querySelector('[data-nature-id="' + card + '"] .nx-discovery-topic')
                    ?.focus();
                }),
              );
            else entry.append(action('詳細を見る', () => showEntry(row, label)));
            results.append(entry);
          }
          status.textContent = results.childElementCount + '件該当';
        }
        filter();
        search.addEventListener('input', filter);
        photoOnly.addEventListener('change', filter);
        details.append(
          node(
            'p',
            '',
            mountains
              ? '選定候補（深田久弥の原著との照合は未完了）。右側は国土地理院の参考地点。山群の全体や著者の登頂点とは限りません。'
              : volcanoes
                ? '気象庁の火山名一覧。現在の活動状況や警戒レベルは示しません。'
                : '国交省の一覧番号と水系名。水系は本川と支川などのまとまりです。各リンクから整備基本方針を確認できます。',
          ),
          externalLink(
            mountains
              ? '国土地理院 2026年3月31日版（CSV）'
              : volcanoes
                ? '気象庁 活火山表'
                : '国交省 一級水系一覧',
            mountains ? gsi : volcanoes ? data.sourceUrl : rivers + 'index.html',
          ),
          search,
          node(
            'p',
            'nx-discovery-sub',
            '対象写真登録 ' +
              rows.filter(hasDirectPhoto).length +
              ' / ' +
              target +
              '（画像の取得成功とは別）' +
              (!photos ? '｜追加写真台帳の取得失敗' : ''),
          ),
          photoLabel,
          preview,
          results,
        );
        details.removeEventListener('toggle', load);
      } catch {
        loading = false;
        status.textContent = '一覧を取得できません。開き直して再試行できます。';
      }
    }
    details.addEventListener('toggle', load);
    return details;
  }
  function renderNature(list, kind) {
    const items = natureItems.filter((item) => natureMatches(item, kind));
    const target = { mountains: 100, rivers: 109, volcanoes: 111 }[kind];
    content.append(
      node(
        'p',
        'nx-discovery-sub',
        'ピックアップ ' + items.length + '件｜一覧から全' + target + '件の詳細・原典を検索',
      ),
      natureIndex(kind, target, list),
    );
    for (const item of items) {
      const article = node('article', 'nx-discovery-card');
      article.dataset.natureId = item.id;
      appendNaturePhoto(article, item);
      article.append(
        node('small', 'nx-discovery-category', natureLabels[kind]),
        node('h3', '', item.name),
        node('small', '', item.reading + '｜' + item.region),
        node('p', 'nx-discovery-summary-label', item.stats),
        node('p', 'nx-discovery-summary', item.summary),
        node('p', 'nx-discovery-summary-label', '科学・技術の視点'),
        node('p', '', item.study),
        externalLink('公的資料・原典', item.source),
        node('small', '', '共通テーマ：' + (natureTopics[item.id] || []).join('・')),
      );
      addDialogueTarget(article, {
        id: 'nature:' + item.id,
        title: item.name,
        category: natureLabels[kind],
        description: item.stats + '。' + item.summary + item.study,
        source: item.source,
        imageKind: 'photograph',
      });
      if (item.id === 'M001') {
        const otherKind = kind === 'volcanoes' ? 'mountains' : 'volcanoes';
        article.append(
          action('富士山を' + natureLabels[otherKind] + 'で見る', () => {
            tab = otherKind;
            render();
          }),
        );
      }
      if (kind === 'volcanoes') {
        article.append(
          externalLink(
            '最新の火山情報（気象庁）',
            'https://www.data.jma.go.jp/vois/data/report/activity_info/index.html',
          ),
        );
      }
      const details = node('details');
      details.append(node('summary', '', '関連情報・調査資料'));
      for (const [label, description, url] of natureExtras[item.id] || []) {
        const section = node('section', 'nx-discovery-section');
        section.append(
          node('h3', '', label),
          node('p', '', description),
          externalLink('出典', url),
        );
        details.append(section);
      }
      article.append(details, node('p', 'nx-discovery-summary-label', '共通テーマでつながる図鑑'));
      for (const related of natureRelated(item)) {
        article.append(
          action(related.item.name + '｜' + related.topics.join('・'), () => {
            tab = natureKind(related.item);
            render();
            content
              .querySelector('[data-nature-id="' + related.item.id + '"]')
              ?.scrollIntoView({ block: 'start' });
          }),
        );
      }
      list.append(article);
    }
  }
  function buildNavigation() {
    const navigation = node('nav');
    navigation.setAttribute('aria-label', '発見のカテゴリ');
    for (const [id, title] of [
      ['today', '今日の3つ'],
      ['V', '絶景一覧'],
      ['T', '技術探訪'],
      ['P', '現象図鑑'],
      ['planets', '太陽系外惑星図鑑'],
      ['saved', '行きたいリスト'],
      ['lab', '自分だけの研究室'],
      ['earth', '地球の変化'],
      ['mountains', '日本百名山'],
      ['rivers', '一級河川図鑑'],
      ['volcanoes', '活火山図鑑'],
    ]) {
      const control = action(title, () => {
        tab = id;
        render();
        control.focus();
      });
      control.value = id;
      navigation.append(control);
    }
    navigation.append(externalLink('COSMOS 宇宙科学図鑑', './cosmos/index.html'));
    return navigation;
  }
  function render() {
    if (!dialog) return;
    clearPhotoObserver();
    clearViewObserver();
    recordSummary = null;
    summaryIds = [];
    for (const control of nav.querySelectorAll('button')) {
      const active = String(tab === control.value);
      if (control.dataset.active === active) continue;
      control.dataset.active = active;
      control.setAttribute('aria-pressed', active);
    }
    content.replaceChildren();
    totalSummary = node('p', 'nx-discovery-sub nx-discovery-total-summary');
    content.append(totalSummary);
    updateRecordSummary();
    const list = node('div', 'nx-discovery-grid');
    if (tab === 'today') {
      const now = new Date();
      content.append(
        node('p', 'nx-discovery-sub', dateFormatter.format(now) + ' JST｜毎日3つの出会い'),
      );
      const dailyItems = types.map((type, index) =>
        daily(catalog.byType[type], dayNumber(now), index * 7),
      );
      showRecordSummary(dailyItems.map((item) => item.id));
      dailyItems.forEach((item, index) => {
        const type = types[index];
        const section = node('section', 'nx-discovery-section');
        section.append(node('h2', '', labels[type]), card(item));
        list.append(section);
      });
    } else if (tab === 'mountains' || tab === 'rivers' || tab === 'volcanoes') {
      renderNature(list, tab);
    } else if (tab === 'planets') {
      renderPlanets(list);
    } else if (tab === 'lab') {
      renderLab(list);
    } else if (tab === 'earth') {
      renderEarth(list);
    } else {
      const items =
        tab === 'saved'
          ? catalog.byType.T.filter((item) => state.saved.includes(item.id))
          : catalog.byType[tab];
      showRecordSummary(items.map((item) => item.id));
      items.forEach((item) => list.append(card(item)));
      if (!items.length)
        list.append(node('p', '', '気になる施設を見つけたら、ここに保存できます。'));
    }
    content.append(list);
    reconcileDialogueSelection();
    updateNotice();
  }
  function close() {
    clearPhotoObserver();
    clearViewObserver();
    viewedThisOpening.clear();
    recordSummary = null;
    totalSummary = null;
    summaryIds = [];
    const current = dialog;
    dialog = null;
    closeDialogue?.();
    selectedCard = null;
    dialoguePanel = null;
    dialogueHistory.clear();
    comparison = null;
    comparisonStatus = '';
    comparisonDay = '';
    labView = 'room';
    planetRows = planetSeed;
    snapshotFailed = false;
    Object.assign(planetView, planetDefaults);
    planetStatus = '初期収録（暫定値・原典で要確認）';
    activeScope = null;
    state = { saved: [], seen: [], unlocked: [], records: Object.create(null) };
    if (current) current.remove();
    if (style) style.remove();
    style = null;
    button.focus();
  }
  async function load() {
    if (catalog) return;
    if (!pending) {
      pending = (async () => {
        const response = await fetch('./nexus-discovery-catalog.json?v=28', {
          credentials: 'same-origin',
        });
        if (!response.ok) throw new Error('catalog unavailable');
        const indexed = indexCatalog(await response.json());
        if (!indexed) throw new Error('invalid catalog');
        catalog = indexed;
      })();
    }
    try {
      await pending;
    } finally {
      pending = null;
    }
  }
  async function open() {
    if (dialog || button.disabled) return;
    const context = currentContext();
    if (!context) {
      button.textContent = '日々の発見（保存準備後に再試行）';
      return;
    }
    button.disabled = true;
    button.textContent = '発見を準備中…';
    try {
      await load();
    } catch (_) {
      button.textContent = '日々の発見（再試行）';
      button.disabled = false;
      return;
    }
    button.disabled = false;
    button.textContent = '日々の発見';
    if (currentContext()?.scope !== context.scope) return;
    loadState(context.scope);
    style = node('style');
    style.textContent = `
#nx-discovery{box-sizing:border-box;width:min(1040px,calc(100% - 20px));max-height:calc(100% - 20px);padding:clamp(12px,3vw,28px);border:1px solid var(--line, #416672);border-radius:18px;background:var(--bg, #10232c);color:var(--txt, #eef7f7);color-scheme:inherit;overflow:auto;overscroll-behavior:contain;text-align:left}
#nx-discovery::backdrop{background:color-mix(in srgb,var(--bg, #10232c) 55%,#000 45%);opacity:.78}
#nx-discovery .nx-discovery-head{display:flex;gap:12px;align-items:center;justify-content:space-between}
#nx-discovery .nx-discovery-head h1{font-size:clamp(20px,4vw,30px);margin:0;color:var(--txt, #fff)}
#nx-discovery p{font-size:14px;line-height:1.7;color:var(--txt, #e0eeee);margin:8px 0}
#nx-discovery nav{display:flex;flex-wrap:wrap;gap:6px;margin:16px 0}
#nx-discovery button{border:1px solid var(--line, #557e87);border-radius:8px;padding:8px 10px;white-space:normal;cursor:pointer;background:var(--field, #1d3944);color:var(--txt, #fff)}
#nx-discovery nav a{border:1px solid var(--line,#557e87);border-radius:8px;padding:8px 10px}
#nx-discovery button:hover{border-color:var(--accent, #9ed8bf)}
#nx-discovery .nx-discovery-content{min-width:0}
#nx-discovery .nx-discovery-ai{position:sticky;top:0;z-index:2;min-width:0;border:1px solid var(--line,#557e87);border-radius:12px;background:var(--bg,#10232c);color:inherit;overflow-wrap:anywhere}
#nx-discovery .nx-discovery-ai>summary{cursor:pointer;padding:12px;line-height:1.4;font-weight:700}
#nx-discovery .nx-discovery-ai-target{color:var(--mut,#c5dce0);margin-inline-start:8px;font-weight:400}
#nx-discovery .nx-discovery-ai-body{padding:0 12px 12px;max-height:48vh;max-height:48dvh;overflow:auto;overscroll-behavior:contain}
@media(min-width:900px){
  #nx-discovery .nx-discovery-workspace{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,32%);gap:16px;align-items:start}
  #nx-discovery .nx-discovery-ai{grid-area:1/2}
  #nx-discovery .nx-discovery-content{grid-area:1/1}
  #nx-discovery .nx-discovery-ai-body{max-height:68vh;max-height:68dvh}
}
#nx-discovery .nx-discovery-ai-transcript p{white-space:pre-wrap}
#nx-discovery .nx-discovery-ai-controls{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
#nx-discovery .nx-discovery-ai textarea{box-sizing:border-box;width:100%;resize:vertical;min-height:4rem;background:var(--field,#1d3944);color:inherit;font:inherit}
#nx-discovery .nx-discovery-ai select{max-width:100%;background:var(--field,#1d3944);color:inherit;border:1px solid var(--line,#557e87);border-radius:8px;font:inherit}
#nx-discovery .nx-discovery-ai-save{display:flex;align-items:center;gap:6px}
#nx-discovery button[aria-pressed=true]{background:var(--active-bg, #286758);border-color:var(--active-border, #9ed8bf);color:var(--done-ink, #fff)}
#nx-discovery button:focus-visible,#nx-discovery a:focus-visible,#nx-discovery summary:focus-visible{outline:2px solid var(--blue, #cde9ab);outline-offset:3px}
#nx-discovery .nx-discovery-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px;align-items:start}
#nx-discovery .nx-discovery-section h2{font-size:15px;color:var(--mut, #c4e5df);margin:6px 0 9px}
#nx-discovery .nx-discovery-card{display:flex;flex-direction:column;gap:8px;border:1px solid var(--line, #3c5a64);border-radius:14px;background:var(--panel, #1b3540);padding:12px;min-width:0;overflow-wrap:anywhere}
#nx-discovery .nx-discovery-card[data-dialogue-item]{cursor:pointer}
#nx-discovery .nx-discovery-card[data-dialogue-selected]{border-color:#c59945}
#nx-discovery .nx-discovery-card button.nx-discovery-topic{padding:4px 0;min-height:32px;border:0;background:none;font:inherit;color:inherit;text-align:start;overflow-wrap:anywhere}
#nx-discovery .nx-discovery-card button.nx-discovery-topic:hover{text-decoration:underline}
@media(pointer:coarse){
  #nx-discovery .nx-discovery-card button.nx-discovery-topic{min-height:44px}
}
#nx-discovery .nx-discovery-card h3{font-size:18px;color:var(--txt, #fff);margin:0}
#nx-discovery .nx-discovery-card p{margin:0}
#nx-discovery a{color:var(--blue, #b5efd9);text-decoration:underline}
#nx-discovery .nx-discovery-card small{display:block;color:var(--mut, #bcd8dd);font-size:12px;line-height:1.5;margin:0;overflow-wrap:anywhere}\n#nx-discovery .nx-discovery-card .nx-discovery-category{align-self:flex-start;background:var(--tag-bg, #0e2933);color:var(--txt, #d3f0e9);border:1px solid var(--line, #527783);border-radius:999px;padding:3px 9px}\n#nx-discovery .nx-discovery-card .nx-discovery-summary-label{color:var(--accent, #94cfc7);font-weight:700}\n#nx-discovery .nx-discovery-card .nx-discovery-summary{color:var(--txt, #f0f7f7);font-size:14px;line-height:1.75;white-space:normal}\n#nx-discovery .nx-discovery-sub{color:var(--mut, #c5dce0)}\n#nx-discovery .nx-discovery-room{width:100%;max-width:660px;margin:12px auto;background:var(--inset, #0d2028);border-radius:14px;overflow:hidden}\n#nx-discovery .nx-discovery-room svg{display:block;width:100%;height:auto;max-height:430px}\n#nx-discovery .nx-discovery-notice{color:var(--mut, #bfd5d7);font-size:12px;line-height:1.6}
#nx-discovery .nx-discovery-art{position:relative;aspect-ratio:2/1;display:grid;place-items:center;overflow:hidden;border-radius:10px;background:radial-gradient(ellipse at 65% 25%,#456f82,#10212f 75%)}\n#nx-discovery .nx-discovery-art svg,#nx-discovery .nx-discovery-photo{display:block;width:100%;height:100%;object-fit:contain;max-height:220px}\n#nx-discovery .nx-discovery-art-label{position:absolute;right:6px;bottom:6px;background:#10212fe8;color:#fff;border-radius:5px;padding:3px 6px;font-size:10px}\n#nx-discovery .nx-discovery-photo-credit{font-size:12px;line-height:1.5;color:var(--mut, #d3e8e8)}
#nx-discovery [data-kind=T] .nx-discovery-art{background:linear-gradient(135deg,#1d5660,#102732);color:#a9e7dc}
#nx-discovery [data-kind=P] .nx-discovery-art{background:radial-gradient(ellipse,#655782,#15243a 75%);color:#e3d1fc}
#nx-discovery .nx-discovery-notice{margin-top:18px}
#nx-discovery .nx-discovery-future{border-top:1px solid var(--line, #416672);padding-top:12px;margin-top:18px}
`;
    doc.head.append(style);
    dialog = node('dialog');
    dialog.id = 'nx-discovery';
    dialog.setAttribute('aria-labelledby', 'nx-discovery-title');
    const header = node('div', 'nx-discovery-head');
    const heading = node('h1', '', 'NEXUS / 日々の発見');
    heading.id = 'nx-discovery-title';
    const dismiss = action('閉じる', () => dialog.close());
    header.append(heading, dismiss);
    nav = buildNavigation();
    content = node('div', 'nx-discovery-content');
    dialoguePanel = buildDialoguePanel();
    const workspace = node('div', 'nx-discovery-workspace');
    workspace.append(dialoguePanel.dock, content);
    notice = node('p', 'nx-discovery-notice');
    dialog.append(
      header,
      node('p', '', '今日は何に出会えるかな。学習を完了しなくても、自由に楽しめます。'),
      nav,
      workspace,
      notice,
    );
    dialog.append(
      node(
        'p',
        'nx-discovery-future',
        '科学を自由に楽しむ場所。記録は端末内のみ。観測CSVの数値・比較結果は保存せず、項目識別子と閲覧・発見記録だけを保存します。',
      ),
    );
    dialog.addEventListener('close', close, { once: true });
    doc.body.append(dialog);
    tab = 'today';
    render();
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
      dismiss.focus();
    } else {
      close();
      button.textContent = '日々の発見（対応ブラウザで開く）';
    }
  }
  doc.defaultView.addEventListener('nexus-discovery-context', () => {
    if (dialog?.open && !scopeMatches()) dialog.close();
  });
  doc.defaultView.NexusDiscovery = { analyzeExports };
  button.addEventListener('click', open);
})(document);
