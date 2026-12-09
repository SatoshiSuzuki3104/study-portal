/* NEXUS Discovery: optional daily science reading, no tracking or external fetch. */
(function (doc) {
  'use strict';
  const button = doc.getElementById('nx-discovery-open');
  if (!button) return;
  const key = 'nexus.discovery.v1';
  const types = ['V', 'T', 'P'];
  const labels = {
    V: '今日の科学の絶景',
    T: '今日の技術探訪',
    P: '珍しい自然現象',
  };
  const icons = { V: '✧', T: '◇', P: '◉' };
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
  function validCatalog(value) {
    if (!Array.isArray(value) || value.length < 3 || value.length > 500) return false;
    const ids = new Set();
    for (const item of value) {
      if (!item || typeof item.id !== 'string' || !/^[VTP][0-9]{2,3}$/.test(item.id)) return false;
      if (ids.has(item.id)) return false;
      ids.add(item.id);
      if (
        !['title', 'category', 'body', 'credit', 'url'].every(
          (k) => typeof item[k] === 'string' && item[k].length > 0 && item[k].length < 2000,
        )
      )
        return false;
      try {
        const url = new URL(item.url);
        if (url.protocol !== 'https:' || url.username || url.password) return false;
      } catch (_) {
        return false;
      }
    }
    return types.every((type) => value.some((item) => item.id.startsWith(type)));
  }
  const equipment = [
    ['desk', '研究机', '▤', 'いつでも使える場所', () => true],
    ['globe', '地球儀', '◎', '自然現象を1件発見', (x) => x.seen >= 1],
    ['telescope', '望遠鏡', '◉', '自然現象を5件発見', (x) => x.seen >= 5],
    ['library', '専門書棚', '▥', '学習完了を1問記録', (x) => x.completed >= 1],
    ['meter', '計測器', '▧', '学習完了を10問記録', (x) => x.completed >= 10],
    ['microscope', '顕微鏡', '✧', '学習完了を30問記録', (x) => x.completed >= 30],
    ['map', '技術探訪地図', '◇', '訪ねたい施設を1件保存', (x) => x.saved >= 1],
    ['monitor', '観測モニター', '▣', '観測CSVから比較可能な変動を確認', (x) => x.compared],
    ['oscilloscope', 'オシロスコープ', '∿', '学習完了50問', (x) => x.completed >= 50],
    ['transformer', '変圧器模型', '▧', '学習完了75問', (x) => x.completed >= 75],
    ['circuit', '回路実験ボード', '▥', '学習完了100問', (x) => x.completed >= 100],
    ['rainGauge', '雨量計模型', '☂', '現象を7件発見', (x) => x.seen >= 7],
    ['weatherShelter', '百葉箱模型', '▤', '現象を10件発見', (x) => x.seen >= 10],
    ['spectroscope', '分光器模型', '✧', '現象を15件発見', (x) => x.seen >= 15],
    ['radioDish', '電波望遠鏡模型', '◉', '現象を20件発見', (x) => x.seen >= 20],
    ['bridgeModel', '橋梁模型', '⌒', '施設を3件保存', (x) => x.saved >= 3],
    ['waterTank', '水理実験水槽', '≈', '施設を5件保存', (x) => x.saved >= 5],
    ['seismograph', '地震計模型', '∿', '学習完了150問', (x) => x.completed >= 150],
    ['rockCase', '岩石標本棚', '◇', '施設を8件保存', (x) => x.saved >= 8],
    ['serverRack', '計算機ラック', '▣', '学習完了200問', (x) => x.completed >= 200],
    ['motor', '電動機模型', '◇', '学習完了250問', (x) => x.completed >= 250],
    ['generator', '発電機模型', '◇', '学習完了300問', (x) => x.completed >= 300],
    ['solarPanel', '太陽電池パネル', '◇', '学習完了350問', (x) => x.completed >= 350],
    ['windTurbine', '風力発電機模型', '◇', '学習完了400問', (x) => x.completed >= 400],
    ['batteryCell', '蓄電池模型', '◇', '学習完了450問', (x) => x.completed >= 450],
    ['switchgear', '受配電盤模型', '◇', '学習完了500問', (x) => x.completed >= 500],
    ['relay', '保護継電器模型', '◇', '学習完了550問', (x) => x.completed >= 550],
    ['inverter', 'インバータ模型', '◇', '学習完了600問', (x) => x.completed >= 600],
    ['powerMeter', '電力量計模型', '◇', '学習完了650問', (x) => x.completed >= 650],
    ['fuelCell', '燃料電池模型', '◇', '学習完了700問', (x) => x.completed >= 700],
    ['barometer', '気圧計模型', '◇', '学習完了750問', (x) => x.completed >= 750],
    ['anemometer', '風速計模型', '◇', '学習完了800問', (x) => x.completed >= 800],
    ['radiosonde', 'ラジオゾンデ模型', '◇', '学習完了850問', (x) => x.completed >= 850],
    ['weatherRadar', '気象レーダー模型', '◇', '学習完了900問', (x) => x.completed >= 900],
    ['satelliteModel', '人工衛星模型', '◇', '学習完了950問', (x) => x.completed >= 950],
    ['magnetometer', '磁力計模型', '◇', '学習完了1000問', (x) => x.completed >= 1000],
    ['lunarGlobe', '月球儀', '◇', '学習完了1050問', (x) => x.completed >= 1050],
    ['oceanBuoy', '海洋観測ブイ模型', '◇', '学習完了1100問', (x) => x.completed >= 1100],
    ['tideGauge', '潮位計模型', '◇', '学習完了1150問', (x) => x.completed >= 1150],
    ['solarSystem', '太陽系模型', '◇', '学習完了1200問', (x) => x.completed >= 1200],
    ['damModel', 'ダム模型', '◇', '施設を9件保存', (x) => x.saved >= 9],
    ['pumpModel', '遠心ポンプ模型', '◇', '施設を10件保存', (x) => x.saved >= 10],
    ['filterModel', 'ろ過装置模型', '◇', '施設を11件保存', (x) => x.saved >= 11],
    ['treatmentTank', '沈殿池模型', '◇', '施設を12件保存', (x) => x.saved >= 12],
    ['tunnelModel', 'トンネル断面模型', '◇', '施設を13件保存', (x) => x.saved >= 13],
    ['buildingFrame', '建築構造模型', '◇', '施設を14件保存', (x) => x.saved >= 14],
    ['craneModel', 'クレーン模型', '◇', '施設を15件保存', (x) => x.saved >= 15],
    ['centrifuge', '遠心分離機模型', '◇', '学習完了1250問', (x) => x.completed >= 1250],
    ['tensileTester', '材料引張試験機模型', '◇', '学習完了1300問', (x) => x.completed >= 1300],
    ['robotArm', '産業用ロボット模型', '◇', '学習完了1350問', (x) => x.completed >= 1350],
  ];
  function cleanState(value, ids) {
    const clean = (list, type) =>
      Array.isArray(list)
        ? [
            ...new Set(
              list.filter((id) => typeof id === 'string' && id.startsWith(type) && ids.has(id)),
            ),
          ]
        : [];
    const allowed = new Set(equipment.map((item) => item[0]));
    const unlocked = Array.isArray(value?.unlocked)
      ? [...new Set(value.unlocked.filter((id) => allowed.has(id)))]
      : [];
    return { saved: clean(value?.saved, 'T'), seen: clean(value?.seen, 'P'), unlocked };
  }
  let catalog;
  let pending;
  let dialog;
  let style;
  let state = { saved: [], seen: [], unlocked: [] };
  let comparison = null;
  let comparisonStatus = '';
  let comparisonDay = '';
  let activeScope = null;
  const memoryStates = new Map();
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
  function storageKey(scope) {
    return scope === 'guest' ? key : key + '.account.' + encodeURIComponent(scope);
  }
  function scopeMatches() {
    return activeScope !== null && currentContext()?.scope === activeScope;
  }
  function loadState(scope) {
    const ids = new Set(catalog.map((item) => item.id));
    activeScope = scope;
    persistent = true;
    try {
      const raw = doc.defaultView.localStorage.getItem(storageKey(scope));
      state = cleanState(raw === null ? memoryStates.get(scope) : JSON.parse(raw), ids);
    } catch (_) {
      persistent = false;
      state = cleanState(memoryStates.get(scope), ids);
    }
  }
  function unlockEquipment() {
    if (!scopeMatches()) return;
    const stats = {
      saved: state.saved.length,
      seen: state.seen.length,
      completed: completedStudyCount() ?? 0,
      compared: Boolean(comparison?.changes.length),
    };
    const next = equipment.filter((e) => e[4](stats)).map((e) => e[0]);
    const unlocked = [...new Set([...state.unlocked, ...next])];
    if (unlocked.length !== state.unlocked.length) {
      state.unlocked = unlocked;
      persist();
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
    for (const days of groups.values()) {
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
  async function importObservations(files) {
    const activeDialog = dialog;
    const scope = activeScope;
    try {
      if (!files.length || files.length > 31 || files.reduce((n, f) => n + f.size, 0) > 8000000)
        throw Error('CSVを1〜31件、合計8MB以内で選択してください');
      const selectedDay = comparisonDay;
      const texts = await Promise.all(files.map((f) => f.text()));
      if (
        dialog !== activeDialog ||
        !dialog ||
        selectedDay !== comparisonDay ||
        scope !== activeScope ||
        !scopeMatches()
      )
        return;
      comparison = analyzeExports(texts, selectedDay);
      comparisonStatus = 'CSVを読み取りました。観測の真正性は出力元に依存します。';
      unlockEquipment();
    } catch (e) {
      if (dialog !== activeDialog || !dialog || scope !== activeScope || !scopeMatches()) return;
      comparison = null;
      comparisonStatus = e.message || 'CSV読取失敗';
    }
    if (dialog && tab === 'earth') render();
  }
  // Static, dependency-free vector room. All markup is authored locally; only known equipment IDs select layers.
  function labRoom(owned) {
    const layers = {
      desk: '<g><path d="M190 119L266 91L310 115L234 145Z" fill="#b58a60" stroke="#654d37"/><path d="M190 119V126L234 152V145Z" fill="#78583d"/><path d="M234 145L310 115V122L234 152Z" fill="#926b48"/><path d="M195 128V162M234 152V188M305 125V163" stroke="#674d3c" stroke-width="5"/><path d="M248 173L268 165L286 176L265 186Z" fill="#365a61"/><path d="M248 173V156L265 166V186L248 177Z" fill="#557b7d"/><path d="M265 186V202M253 180V195M281 180V193" stroke="#474e50" stroke-width="3"/></g>',
      globe:
        '<g transform="translate(155 180)"><ellipse cy="20" rx="17" ry="7" fill="#805d43"/><path d="M0 18V11" stroke="#8b6849" stroke-width="4"/><circle cy="-5" r="17" fill="#4e879f"/><path d="M-12 -15L-2 -20L4 -14L0 -7L-7 -5L-9 2L-16 -3ZM4 -1L14 -6L15 1L9 13L4 9Z" fill="#8eb59a"/><ellipse cy="-5" rx="20" ry="18" fill="none" stroke="#c0a076" stroke-width="2" transform="rotate(-20)"/></g>',
      telescope:
        '<g><path d="M68 157L52 194M68 157L84 198M68 157L99 183" stroke="#485961" stroke-width="3"/><path d="M49 142L94 116" stroke="#d8dbd3" stroke-width="13" stroke-linecap="round"/><path d="M87 120L98 114" stroke="#526e7b" stroke-width="14" stroke-linecap="round"/><path d="M42 147L49 142" stroke="#263e48" stroke-width="8"/></g>',
      library:
        '<g><path d="M122 49L166 34L178 41L134 57Z" fill="#bf956b"/><path d="M122 49V133L134 140V57Z" fill="#6b4935"/><path d="M134 57L178 41V123L134 140Z" fill="#463b34"/><g fill="#c9a278"><path d="M134 81L178 65V69L134 85ZM134 106L178 90V94L134 110ZM134 131L178 115V119L134 135Z"/></g><g stroke-width="5"><path d="M142 58V76M142 83V101M142 108V126" stroke="#bb855c"/><path d="M150 55V73M150 80V98M150 105V123" stroke="#86a7a0"/><path d="M158 52V70M158 77V95M158 102V120" stroke="#d4b975"/><path d="M166 49V67M166 74V92M166 99V117" stroke="#9b9bb0"/><path d="M173 47V65M173 72V90M173 97V115" stroke="#a36b66"/></g></g>',
      meter:
        '<g><path d="M210 110L228 104L242 112L224 119Z" fill="#4b6871"/><path d="M210 110V122L224 131V119Z" fill="#263e48"/><path d="M224 119L242 112V125L224 131Z" fill="#637c80"/><path d="M228 120L238 116V121L228 125Z" fill="#9bddb2"/></g>',
      microscope:
        '<g transform="translate(248 116)"><ellipse cy="11" rx="11" ry="4" fill="#273f46"/><path d="M0 10Q11 1 5 -9" stroke="#b9c6c4" stroke-width="5" fill="none"/><path d="M-4 -13L6 -9" stroke="#344f5b" stroke-width="6"/><path d="M-3 2H5" stroke="#172e38" stroke-width="3"/></g>',
      map: '<g><path d="M193 30L247 47V92L193 73Z" fill="#cfbc90" stroke="#a18257" stroke-width="3"/><path d="M201 39L217 45L218 54L207 61L201 53ZM225 48L240 53L240 70L231 67L225 59ZM213 63L219 68L217 78L210 73Z" fill="#638c80"/><circle cx="229" cy="58" r="3" fill="#b75c4f"/></g>',
      monitor:
        '<g><path d="M262 91L294 103V126L262 114Z" fill="#16242d" stroke="#7d979a" stroke-width="2"/><path d="M267 108L272 102L277 109L282 106L288 116" stroke="#80d6b8" stroke-width="1.5" fill="none"/><path d="M278 120V126" stroke="#15242e" stroke-width="3"/><path d="M270 127L283 132L290 129L277 124Z" fill="#354c54"/></g>',
    };
    const order = [
      'library',
      'map',
      'desk',
      'monitor',
      'meter',
      'microscope',
      'telescope',
      'globe',
    ];
    const selected = new Set(owned);
    const room = node('div', 'nx-discovery-room');
    room.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 290" role="img" aria-label="獲得設備を配置した研究室の模式図"><path d="M18 175L179 87L342 175L180 269Z" fill="#b7a28b"/><path d="M18 175V62L179 8V87Z" fill="#41565b"/><path d="M179 8L342 62V175L179 87Z" fill="#304b55"/><path d="M18 175L180 269L342 175V182L180 277L18 182Z" fill="#655449"/><path d="M40 72L104 49V118L40 148Z" fill="#a18c71" stroke="#273d43" stroke-width="3"/><path d="M44 75L100 55V115L44 141Z" fill="#8cbcc4"/><circle cx="61" cy="84" r="6" fill="#fae8be"/><path d="M44 130L64 107L76 120L93 94L100 107V115L44 141Z" fill="#3a6475"/><path d="M72 65V129M44 108L100 85" stroke="#acb6b3" stroke-width="3"/>' +
      order
        .filter((id) => selected.has(id))
        .map((id) => '<g data-equipment="' + id + '">' + layers[id] + '</g>')
        .join('') +
      '<g transform="translate(311 166)"><path d="M-10 0L-7 15L7 15L10 0Z" fill="#956e51"/><path d="M0 0Q-22 -9 -12 -23Q0 -16 0 0M0 0Q17 -22 13 -31Q-2 -29 0 0M0 0Q23 -8 20 -17Q3 -19 0 0" fill="#649b82"/></g></svg>';
    return room;
  }
  let labView = 'room';
  const specialistRooms = {
    energy: {
      title: '電気・エネルギー',
      layers: {
        motor:
          '<rect x="10" y="15" width="38" height="27" rx="7" fill="#688f95"/><path d="M14 19H44M14 25H44M14 31H44M14 37H44" stroke="#a8c3bd" stroke-width="2"/><path d="M48 28H60M20 42V48H44" stroke="#b9c7c7" stroke-width="5"/>',
        generator:
          '<circle cx="29" cy="27" r="20" fill="#68878c"/><circle cx="29" cy="27" r="12" fill="#c4a871"/><path d="M18 27Q23 14 29 27T40 27" stroke="#29494d" stroke-width="2" fill="none"/><path d="M49 27H60" stroke="#becbd0" stroke-width="5"/>',
        solarPanel:
          '<path d="M13 9H52L60 37H5Z" fill="#527ca0" stroke="#b1c5d3"/><path d="M9 23H56M25 9L22 37M39 9L43 37" stroke="#99c0d5"/><path d="M32 37V48M16 48H48" stroke="#aabdb9" stroke-width="3"/>',
        windTurbine:
          '<path d="M30 25L27 48H37L34 25Z" fill="#a6bec0"/><path d="M32 23L30 3L36 8L34 21L54 32L47 35L34 26L14 39L13 32L29 24Z" fill="#d1ded9"/><circle cx="32" cy="24" r="4" fill="#688e96"/>',
        batteryCell:
          '<rect x="11" y="13" width="42" height="33" rx="4" fill="#688f75"/><path d="M21 13V8H28V13M37 13V8H44V13" stroke="#c9b88e" stroke-width="4"/><path d="M35 17L24 31H32L28 42L42 26H34Z" fill="#dce9b4"/>',
        switchgear:
          '<rect x="13" y="6" width="38" height="44" rx="2" fill="#a5b5b3"/><path d="M32 7V49" stroke="#4d696d"/><rect x="18" y="12" width="9" height="9" fill="#345760"/><rect x="37" y="12" width="9" height="9" fill="#345760"/><path d="M19 30H26M38 30H45" stroke="#c99762" stroke-width="3"/>',
        relay:
          '<rect x="12" y="8" width="40" height="42" rx="3" fill="#607b85"/><rect x="18" y="14" width="28" height="14" fill="#183d40"/><path d="M21 22H28L31 17L35 25L39 22H43" fill="none" stroke="#a1d5b3"/><circle cx="22" cy="37" r="4" fill="#ddb77a"/><circle cx="42" cy="37" r="4" fill="#a2d0a8"/>',
        inverter:
          '<rect x="8" y="10" width="48" height="38" rx="4" fill="#67848e"/><path d="M13 18H26M13 23H26M13 28H26M13 33H26M13 38H26" stroke="#a7bec0" stroke-width="2"/><rect x="31" y="16" width="20" height="18" fill="#294b54"/><path d="M33 25Q37 18 41 25T49 25" stroke="#a6dfb2" fill="none"/>',
        powerMeter:
          '<rect x="14" y="7" width="36" height="43" rx="5" fill="#a9b8bb"/><rect x="19" y="13" width="26" height="13" fill="#38565b"/><path d="M22 19H42" stroke="#b5dfa8" stroke-width="2" stroke-dasharray="3 2"/><circle cx="32" cy="36" r="6" fill="#e0bd86"/>',
        fuelCell:
          '<g fill="#a0b9b7" stroke="#516c73"><rect x="12" y="11" width="8" height="34"/><rect x="21" y="11" width="8" height="34"/><rect x="30" y="11" width="8" height="34"/><rect x="39" y="11" width="8" height="34"/></g><path d="M6 18H12M47 38H58" stroke="#d1af78" stroke-width="4"/>',
      },
    },
    earthSky: {
      title: '地球・宇宙観測',
      layers: {
        barometer:
          '<circle cx="32" cy="27" r="21" fill="#b89b73"/><circle cx="32" cy="27" r="16" fill="#e4e2cc"/><path d="M32 12V16M18 27H22M42 27H46M32 39V42M32 27L40 17" stroke="#4c6570" stroke-width="2"/><circle cx="32" cy="27" r="3" fill="#4c6570"/>',
        anemometer:
          '<path d="M32 24V49M17 49H47M32 20L11 10M32 20L53 10M32 20V37" stroke="#b6c9c9" stroke-width="3"/><path d="M5 6Q19 3 19 13H5ZM46 5Q60 4 60 14H46ZM25 33Q39 32 39 42H25Z" fill="#83b8b7"/>',
        radiosonde:
          '<ellipse cx="32" cy="15" rx="16" ry="13" fill="#d8d7b6"/><path d="M32 28V37" stroke="#a7c1c0" stroke-width="2"/><rect x="23" y="37" width="18" height="12" rx="2" fill="#738e9a"/><path d="M40 37L48 30" stroke="#d4c99d"/>',
        weatherRadar:
          '<rect x="21" y="30" width="22" height="19" fill="#8cabae"/><path d="M12 30A20 20 0 0 1 52 30Z" fill="#d3e2dd"/><path d="M32 10V30M17 22H47" stroke="#87a5ae"/>',
        satelliteModel:
          '<rect x="23" y="17" width="18" height="23" rx="3" fill="#c4ab76"/><path d="M23 28H5M41 28H59" stroke="#b6c9ca" stroke-width="3"/><rect x="2" y="18" width="18" height="20" fill="#5279a0"/><rect x="44" y="18" width="18" height="20" fill="#5279a0"/><path d="M11 18V38M53 18V38" stroke="#9dc6d5"/>',
        magnetometer:
          '<circle cx="32" cy="27" r="22" fill="#486a74"/><circle cx="32" cy="27" r="17" fill="#d7ddce"/><path d="M20 39L28 23L44 15L36 31Z" fill="#b96f63"/><path d="M20 39L36 31L28 23Z" fill="#6286a1"/><circle cx="32" cy="27" r="2" fill="#d8c18a"/>',
        lunarGlobe:
          '<circle cx="32" cy="23" r="20" fill="#c3c8c3"/><g fill="#8f9fa1"><circle cx="24" cy="15" r="6"/><circle cx="41" cy="28" r="8"/><circle cx="21" cy="34" r="3"/></g><path d="M32 43V48M19 49H45" stroke="#a99073" stroke-width="3"/>',
        oceanBuoy:
          '<path d="M9 32Q18 42 27 32T45 32T61 32V49H9Z" fill="#5e93a6"/><ellipse cx="32" cy="33" rx="17" ry="6" fill="#e1ad60"/><path d="M32 7V31M20 16H44L32 7Z" fill="none" stroke="#d5dbcc" stroke-width="3"/><circle cx="32" cy="7" r="3" fill="#b7ddb1"/>',
        tideGauge:
          '<path d="M5 32Q15 28 25 32T45 32T62 32V50H5Z" fill="#6eacbc"/><rect x="25" y="7" width="14" height="42" fill="#c5d2c9"/><path d="M27 13H36M27 19H34M27 25H36M27 31H34M27 37H36M27 43H34" stroke="#456772" stroke-width="2"/>',
        solarSystem:
          '<g fill="none" stroke="#708d95"><ellipse cx="32" cy="27" rx="12" ry="9"/><ellipse cx="32" cy="27" rx="21" ry="16"/><ellipse cx="32" cy="27" rx="29" ry="23"/></g><circle cx="32" cy="27" r="7" fill="#e3b66c"/><circle cx="44" cy="27" r="3" fill="#92bca7"/><circle cx="17" cy="16" r="4" fill="#c68c78"/><circle cx="56" cy="38" r="5" fill="#a7b7d0"/>',
      },
    },
    engineering: {
      title: '社会基盤・実験技術',
      layers: {
        damModel:
          '<path d="M6 17H24V46H6Z" fill="#7cbbca"/><path d="M24 10H42L55 46H24Z" fill="#a8b7b6"/><path d="M30 15H39M30 23H42M30 31H45" stroke="#6d8589" stroke-width="2"/><path d="M45 43Q52 39 60 43" stroke="#8fc8d0" stroke-width="4" fill="none"/>',
        pumpModel:
          '<circle cx="29" cy="30" r="18" fill="#7da7a5"/><circle cx="29" cy="30" r="11" fill="#315661"/><path d="M29 20V40M19 30H39M22 23L36 37M22 37L36 23" stroke="#b9c9ba" stroke-width="2"/><path d="M29 12V4H54M47 30H61" stroke="#91aeb3" stroke-width="6" fill="none"/>',
        filterModel:
          '<rect x="17" y="7" width="30" height="43" rx="5" fill="#91b8bd" stroke="#c9dbd6"/><path d="M19 16H45V25H19Z" fill="#8ac3cb"/><path d="M19 25H45V33H19Z" fill="#d8c197"/><path d="M19 33H45V40H19Z" fill="#8c7c65"/><path d="M19 40H45V47H19Z" fill="#a4bfc3"/>',
        treatmentTank:
          '<ellipse cx="32" cy="33" rx="27" ry="15" fill="#8ca4a6"/><ellipse cx="32" cy="30" rx="23" ry="11" fill="#88bdc6"/><path d="M32 19V41M9 30H55" stroke="#c4d1c9" stroke-width="3"/><circle cx="32" cy="30" r="4" fill="#617e85"/>',
        tunnelModel:
          '<path d="M7 49V27A25 25 0 0 1 57 27V49Z" fill="#9caeac"/><path d="M17 49V28A15 15 0 0 1 47 28V49Z" fill="#2d4850"/><path d="M20 45H44M32 31V36M32 40V45" stroke="#bcb99b" stroke-width="2"/>',
        buildingFrame:
          '<path d="M10 49V9H54V49M10 23H54M10 36H54M32 9V49M10 9L32 23L54 9M10 23L32 36L54 23" fill="none" stroke="#a7b9b6" stroke-width="3"/>',
        craneModel:
          '<path d="M19 49V8H58M19 8L51 20H19M19 8L5 20H19M19 20L29 33L19 45" stroke="#d0ab6d" stroke-width="3" fill="none"/><path d="M49 10V35Q49 42 55 38" stroke="#b6c5c4" stroke-width="2" fill="none"/>',
        centrifuge:
          '<rect x="9" y="20" width="46" height="29" rx="5" fill="#91a8ab"/><ellipse cx="32" cy="20" rx="22" ry="13" fill="#c5d5ce"/><ellipse cx="32" cy="20" rx="15" ry="8" fill="#52737e"/><path d="M23 14L41 26M23 26L41 14" stroke="#b2d5d0" stroke-width="3"/>',
        tensileTester:
          '<path d="M13 48V7H51V48M9 48H55M14 13H50" stroke="#b0c3c0" stroke-width="4" fill="none"/><path d="M32 13V22M32 34V45" stroke="#a5b8ba" stroke-width="4"/><path d="M28 22H36L34 26V30L36 34H28L30 30V26Z" fill="#d4b480"/>',
        robotArm:
          '<rect x="10" y="43" width="30" height="7" rx="2" fill="#66838b"/><path d="M24 43L20 25L36 10L51 25" stroke="#dbb376" stroke-width="8" stroke-linejoin="round" fill="none"/><g fill="#839fa4"><circle cx="20" cy="25" r="5"/><circle cx="36" cy="10" r="5"/></g><path d="M51 25V36M46 36V42M56 36V42M46 36H56" stroke="#b6c8c5" stroke-width="3" fill="none"/>',
      },
    },
  };
  // Separate exhibition shelves keep each SVG bounded to 12 slots.
  function labShelf(owned, roomId = 'shelf') {
    const layers = {
      oscilloscope:
        '<rect x="8" y="10" width="48" height="35" rx="4" fill="#607f84"/><rect x="12" y="14" width="30" height="25" rx="2" fill="#183b41"/><path d="M14 27Q18 12 22 27T30 27T38 27" fill="none" stroke="#a8e4b3" stroke-width="2"/><circle cx="49" cy="20" r="3" fill="#d8d4b2"/><circle cx="49" cy="31" r="3" fill="#d8d4b2"/>',
      transformer:
        '<rect x="15" y="9" width="34" height="34" rx="4" fill="none" stroke="#87959a" stroke-width="8"/><path d="M12 14H24M12 19H24M12 24H24M12 29H24M12 34H24M40 14H52M40 19H52M40 24H52M40 29H52M40 34H52" stroke="#c28c58" stroke-width="4"/>',
      circuit:
        '<rect x="7" y="10" width="50" height="35" rx="3" fill="#598b72"/><path d="M12 17H26V34H48M12 39H20V25H43V15H51" fill="none" stroke="#d9ca84" stroke-width="2"/><rect x="27" y="20" width="12" height="14" fill="#223b40"/><g fill="#d9ca84"><circle cx="12" cy="17" r="3"/><circle cx="48" cy="34" r="3"/><circle cx="51" cy="15" r="3"/></g>',
      rainGauge:
        '<path d="M12 12H52L42 24H22Z" fill="#9cb6b8"/><rect x="23" y="24" width="18" height="21" rx="3" fill="#648997"/><path d="M27 28H34M27 33H34M27 38H34" stroke="#d8e6e4" stroke-width="2"/>',
      weatherShelter:
        '<path d="M8 17L32 7L56 17Z" fill="#b2c8c8"/><rect x="13" y="17" width="38" height="24" fill="#dce5df"/><path d="M16 22H48M16 27H48M16 32H48M16 37H48M18 41V49M46 41V49" stroke="#799491" stroke-width="2"/>',
      spectroscope:
        '<path d="M25 10L42 41H9Z" fill="#779eae" stroke="#c7dedc"/><path d="M3 23L25 23" stroke="#e8e5d5" stroke-width="3"/><path d="M32 23L60 10M33 25L60 20M34 27L60 30M35 29L60 40" stroke-width="2" stroke="#d8a875"/><path d="M33 25L60 20" stroke="#9bd2b6"/><path d="M34 27L60 30" stroke="#91aed8"/>',
      radioDish:
        '<path d="M13 9Q16 39 47 32L13 9Z" fill="#a4b9c1"/><path d="M17 13L40 26M32 30L43 11M32 30V44M18 48H46" fill="none" stroke="#65858f" stroke-width="3"/><circle cx="43" cy="11" r="3" fill="#e1c98d"/>',
      bridgeModel:
        '<path d="M6 39H58M10 39Q32 6 54 39M14 39V46M50 39V46" fill="none" stroke="#a9b8bd" stroke-width="4"/><path d="M18 27V39M25 19V39M32 16V39M39 19V39M46 27V39" stroke="#d6bd91" stroke-width="2"/>',
      waterTank:
        '<rect x="8" y="12" width="48" height="35" rx="3" fill="#547b89" stroke="#b6ced0"/><path d="M10 26Q18 20 26 26T42 26T54 26V45H10Z" fill="#8fc7ce"/><path d="M32 18V46M12 35H30" stroke="#d4e2de" stroke-width="2"/>',
      seismograph:
        '<rect x="8" y="13" width="48" height="32" rx="4" fill="#6e888e"/><rect x="13" y="18" width="38" height="21" fill="#e1dbbf"/><path d="M14 29H23L26 19L29 37L32 22L35 33L38 29H50" fill="none" stroke="#526b70" stroke-width="2"/>',
      rockCase:
        '<rect x="7" y="10" width="50" height="38" rx="3" fill="#6d594a"/><path d="M9 29H55M32 12V46" stroke="#ad9477" stroke-width="2"/><path d="M14 24L20 15L27 23L24 26H15Z" fill="#b5a89b"/><path d="M37 24L43 15L51 18L49 26H38Z" fill="#94bba9"/><path d="M14 43L19 33L27 36L25 45Z" fill="#bba378"/><path d="M38 34L48 33L51 41L44 45L37 42Z" fill="#9c91ae"/>',
      serverRack:
        '<rect x="15" y="6" width="34" height="43" rx="3" fill="#435e68" stroke="#9fb7ba"/><path d="M19 15H45M19 25H45M19 35H45M19 45H45" stroke="#213940" stroke-width="3"/><g fill="#9ed9b7"><circle cx="42" cy="11" r="2"/><circle cx="42" cy="21" r="2"/><circle cx="42" cy="31" r="2"/><circle cx="42" cy="41" r="2"/></g>',
    };
    const activeLayers = Object.hasOwn(specialistRooms, roomId)
      ? specialistRooms[roomId].layers
      : layers;
    const selected = new Set(owned);
    const shelf = node('div', 'nx-discovery-room');
    const slots = Object.keys(activeLayers)
      .map((id, i) => {
        const x = 12 + (i % 4) * 84;
        const y = 12 + Math.floor(i / 4) * 70;
        const frame = '<rect width="76" height="62" rx="6" fill="#1b3540" stroke="#55777a"/>';
        const device = selected.has(id)
          ? '<g data-equipment="' + id + '" transform="translate(6 4)">' + activeLayers[id] + '</g>'
          : '<path d="M29 29H47" stroke="#526b72" stroke-width="2"/>';
        return '<g transform="translate(' + x + ' ' + y + ')">' + frame + device + '</g>';
      })
      .join('');
    shelf.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 232" role="img" aria-label="獲得した専門設備の展示棚">' +
      slots +
      '</svg>';
    return shelf;
  }
  function renderLab(list) {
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
    content.append(
      rooms,
      labView === 'room' ? labRoom(state.unlocked) : labShelf(state.unlocked, labView),
    );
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
    const visibleEquipment =
      labView === 'room'
        ? equipment.slice(0, 8)
        : labView === 'shelf'
          ? equipment.slice(8, 20)
          : equipment.filter(([id]) => Object.hasOwn(specialistRooms[labView].layers, id));
    for (const [id, title, icon, condition] of visibleEquipment) {
      const owned = state.unlocked.includes(id);
      const item = node('article', 'nx-discovery-card');
      const art = node('div', 'nx-discovery-art', owned ? icon : '·');
      art.setAttribute('aria-hidden', 'true');
      item.append(
        art,
        node('h3', '', title),
        node('p', '', owned ? '研究室に設置済み' : '解放条件：' + condition),
      );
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
  function persist() {
    if (!scopeMatches()) return;
    memoryStates.clear();
    memoryStates.set(activeScope, cleanState(state, new Set(catalog.map((item) => item.id))));
    try {
      doc.defaultView.localStorage.setItem(storageKey(activeScope), JSON.stringify(state));
    } catch (_) {
      persistent = false;
    }
    updateNotice();
  }
  function updateNotice() {
    if (!notice) return;
    notice.textContent = persistent
      ? '保存・発見履歴はこの端末内のみ。発見は図鑑を閲覧した記録で、実際の観測ではありません。'
      : '端末保存が利用できません。この画面では引き続き閲覧できますが、保存内容は再起動時に失われることがあります。';
  }
  function card(item) {
    const type = item.id[0];
    const article = node('article', 'nx-discovery-card');
    article.dataset.kind = type;
    const art = node('div', 'nx-discovery-art');
    art.setAttribute('aria-hidden', 'true');
    art.append(node('span', '', icons[type]));
    article.append(
      art,
      node('small', '', item.category),
      node('h3', '', item.title),
      node('p', '', item.body),
    );
    const link = node('a', '', type === 'V' ? '公式の観測画像・解説を見る' : '公式資料を見る');
    link.href = item.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    article.append(link, node('small', '', '出典：' + item.credit));
    if (type === 'V')
      article.append(
        node('small', '', '過去の観測資料から日替わり紹介。今日撮影された画像ではありません。'),
      );
    if (type === 'T') {
      article.append(node('small', '', '訪問・見学の可否は公式案内を確認してください。'));
      const save = action(
        state.saved.includes(item.id) ? '保存済み・解除' : '行きたいリストに保存',
        () => {
          if (state.saved.includes(item.id))
            state.saved = state.saved.filter((id) => id !== item.id);
          else state.saved.push(item.id);
          persist();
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
    if (type === 'P') {
      const discover = action(state.seen.includes(item.id) ? '発見済み' : '発見として記録', () => {
        if (!state.seen.includes(item.id)) state.seen.push(item.id);
        persist();
        discover.textContent = '発見済み';
        discover.setAttribute('aria-pressed', 'true');
      });
      discover.setAttribute('aria-pressed', String(state.seen.includes(item.id)));
      article.append(discover);
    }
    return article;
  }
  function render() {
    if (!dialog) return;
    nav.replaceChildren();
    const options = [
      ['today', '今日の3つ'],
      ['V', '絶景一覧'],
      ['T', '技術探訪'],
      ['P', '現象図鑑'],
      ['saved', '行きたいリスト'],
      ['lab', '自分だけの研究室'],
      ['earth', '地球の変化'],
    ];
    for (const [id, title] of options) {
      const control = action(title, () => {
        tab = id;
        render();
        nav.querySelector('[data-active="true"]')?.focus();
      });
      control.dataset.active = String(tab === id);
      control.setAttribute('aria-pressed', String(tab === id));
      nav.append(control);
    }
    content.replaceChildren();
    const list = node('div', 'nx-discovery-grid');
    if (tab === 'today') {
      const now = new Date();
      content.append(
        node('p', 'nx-discovery-sub', dateFormatter.format(now) + ' JST｜毎日3つの出会い'),
      );
      types.forEach((type, index) => {
        const items = catalog.filter((item) => item.id[0] === type);
        const item = daily(items, dayNumber(now), index * 7);
        const section = node('section', 'nx-discovery-section');
        section.append(node('h2', '', labels[type]), card(item));
        list.append(section);
      });
    } else if (tab === 'lab') {
      renderLab(list);
    } else if (tab === 'earth') {
      renderEarth(list);
    } else {
      const items =
        tab === 'saved'
          ? catalog.filter((item) => state.saved.includes(item.id))
          : catalog.filter((item) => item.id[0] === tab);
      const status =
        tab === 'P' ? '発見済み ' + state.seen.length + ' / ' + items.length : items.length + '件';
      content.append(node('p', 'nx-discovery-sub', status + '｜いつでも自由に閲覧できます'));
      items.forEach((item) => list.append(card(item)));
      if (!items.length)
        list.append(node('p', '', '気になる施設を見つけたら、ここに保存できます。'));
    }
    content.append(list);
    updateNotice();
  }
  function close() {
    const current = dialog;
    dialog = null;
    comparison = null;
    comparisonStatus = '';
    comparisonDay = '';
    labView = 'room';
    activeScope = null;
    state = { saved: [], seen: [], unlocked: [] };
    if (current) current.remove();
    if (style) style.remove();
    style = null;
    button.focus();
  }
  async function load() {
    if (catalog) return;
    if (!pending) {
      pending = (async () => {
        const response = await fetch('./nexus-discovery-catalog.json?v=1', {
          credentials: 'same-origin',
        });
        if (!response.ok) throw new Error('catalog unavailable');
        const value = await response.json();
        if (!validCatalog(value)) throw new Error('invalid catalog');
        catalog = value;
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
#nx-discovery{box-sizing:border-box;width:min(1040px,calc(100% - 20px));max-height:calc(100% - 20px);padding:clamp(12px,3vw,28px);border:1px solid #416672;border-radius:18px;background:#10232c;color:#eef7f7;color-scheme:dark;overflow:auto;overscroll-behavior:contain;text-align:left}
#nx-discovery::backdrop{background:#071219c9}
#nx-discovery .nx-discovery-head{display:flex;gap:12px;align-items:center;justify-content:space-between}
#nx-discovery .nx-discovery-head h1{font-size:clamp(20px,4vw,30px);margin:0;color:#fff}
#nx-discovery p{font-size:14px;line-height:1.7;color:#e0eeee;margin:8px 0}
#nx-discovery nav{display:flex;flex-wrap:wrap;gap:6px;margin:16px 0}
#nx-discovery button{border:1px solid #557e87;border-radius:8px;background:#1d3944;color:#fff;padding:8px 10px;white-space:normal;cursor:pointer}
#nx-discovery button[aria-pressed=true]{background:#286758;border-color:#9ed8bf}
#nx-discovery button:focus-visible,#nx-discovery a:focus-visible{outline:2px solid #cde9ab;outline-offset:3px}
#nx-discovery .nx-discovery-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px;align-items:start}
#nx-discovery .nx-discovery-section h2{font-size:15px;color:#c4e5df;margin:6px 0 9px}
#nx-discovery .nx-discovery-card{display:flex;flex-direction:column;gap:8px;border:1px solid #3c5a64;border-radius:14px;background:#1b3540;padding:12px;min-width:0;overflow-wrap:anywhere}
#nx-discovery .nx-discovery-card h3{font-size:18px;color:#fff;margin:0}
#nx-discovery .nx-discovery-card p{margin:0}
#nx-discovery .nx-discovery-card a{color:#b5efd9;text-decoration:underline}
#nx-discovery .nx-discovery-card small,#nx-discovery .nx-discovery-sub,#nx-discovery .nx-discovery-room{width:100%;max-width:660px;margin:12px auto;background:#0d2028;border-radius:14px;overflow:hidden}\n#nx-discovery .nx-discovery-room svg{display:block;width:100%;height:auto;max-height:430px}\n#nx-discovery .nx-discovery-notice{color:#bfd5d7;font-size:12px;line-height:1.6}
#nx-discovery .nx-discovery-art{display:grid;place-items:center;min-height:92px;border-radius:10px;background:radial-gradient(ellipse at 65% 25%,#456f82,#10212f 75%);color:#e6d9ae;font-size:60px}
#nx-discovery [data-kind=T] .nx-discovery-art{background:linear-gradient(135deg,#1d5660,#102732);color:#a9e7dc}
#nx-discovery [data-kind=P] .nx-discovery-art{background:radial-gradient(ellipse,#655782,#15243a 75%);color:#e3d1fc}
#nx-discovery .nx-discovery-notice{margin-top:18px}
#nx-discovery .nx-discovery-future{border-top:1px solid #416672;padding-top:12px;margin-top:18px}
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
    nav = node('nav');
    nav.setAttribute('aria-label', '発見のカテゴリ');
    content = node('div');
    notice = node('p', 'nx-discovery-notice');
    dialog.append(
      header,
      node('p', '', '今日は何に出会えるかな。学習を完了しなくても、自由に楽しめます。'),
      nav,
      content,
      notice,
    );
    dialog.append(
      node(
        'p',
        'nx-discovery-future',
        '科学を自由に楽しむ場所。記録は端末内、観測CSVの比較結果は画面内だけで扱います。',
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
  button.addEventListener('click', open);
})(document);
