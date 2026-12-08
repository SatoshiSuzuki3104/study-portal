/* Study packet parsing and URL normalization, without DOM or storage access. */
function createStudyPacketParser(chatAnswerUrl) {
  // 4.0.7: read a single balanced JSON object and collect conversation URLs only outside rows.
  function sp47Conversation(raw) {
    let valid = chatAnswerUrl(raw);
    if (!valid) return null;
    let u = new URL(valid);
    u.hash = '';
    u.search = '';
    u.pathname = u.pathname.replace(/\/$/, '');
    return u.href;
  }
  function sp47HasCode(t) {
    return /(?:SP(?:26|34|40):|STUDY_PORTAL_(?:(?:PAPER|PRACTICE|TEXT|DIARY)_)?META)/.test(t);
  }
  function sp40Packet(raw, manual = '') {
    let t = String(raw ?? '').trim();
    if (!t) throw Error('登録コードがありません');
    if (t.length > 250000) throw Error('登録コードが長すぎます（25万文字まで）');
    let marker =
        /(SP(?:26|34|40):|STUDY_PORTAL_(?:(PAPER|PRACTICE|TEXT|DIARY)_)?META)\s*[:：]?\s*/g,
      hit = marker.exec(t);
    if (!hit)
      throw Error(
        '登録コードがありません。解説末尾の STUDY_PORTAL_…META からJSON末尾まで貼り付けてください',
      );
    let start = marker.lastIndex;
    let fence = t.slice(start).match(/^```(?:json|text|plaintext)?\s*/i);
    if (fence) start += fence[0].length;
    if (t[start] !== '{')
      throw Error('JSONの解析に失敗しました：登録コードの直後に { がありません');
    let depth = 0,
      quoted = false,
      escaped = false,
      end = -1;
    for (let i = start; i < t.length; i++) {
      let c = t[i];
      if (quoted) {
        if (escaped) escaped = false;
        else if (c === '\\') escaped = true;
        else if (c === '"') quoted = false;
        continue;
      }
      if (c === '"') {
        quoted = true;
        continue;
      }
      if (c === '{') depth++;
      else if (c === '}' && --depth === 0) {
        end = i + 1;
        break;
      }
    }
    if (end < 0)
      throw Error('JSONの解析に失敗しました：閉じ括弧がありません。コード全体をコピーしてください');
    let json;
    try {
      json = JSON.parse(t.slice(start, end));
    } catch (e) {
      throw Error('JSONの解析に失敗しました：' + e.message);
    }
    let outside = t.slice(0, hit.index) + '\n' + t.slice(end);
    if (sp47HasCode(outside)) throw Error('複数の登録コードがあります。1件ずつ登録してください');
    let envelope = hit[1].startsWith('SP'),
      p = envelope ? json : { meta: json },
      m = p?.meta;
    if (!m || typeof m !== 'object' || Array.isArray(m))
      throw Error('JSONの構造が不正です：meta がありません');
    let kind =
      m.type === 'dailyDiary'
        ? 'diary'
        : m.type === 'textbookStudy'
          ? 'text'
          : m.type === 'municipalPractice'
            ? 'practice'
            : m.scope
              ? 'qual'
              : m.mode
                ? 'paper'
                : '';
    let expected = envelope
      ? kind
      : hit[2] === 'DIARY'
        ? 'diary'
        : hit[2] === 'TEXT'
          ? 'text'
          : hit[2] === 'PRACTICE'
            ? 'practice'
            : hit[2] === 'PAPER'
              ? 'paper'
              : 'qual';
    if (!kind || kind !== expected || (m.type === 'municipalPractice' && m.scope))
      throw Error('登録コードの種別が一致しません（資格・論文・自治体実務）');
    if (kind === 'text' && (m.scope || m.mode !== 'explain'))
      throw Error('テキスト登録コードの形式が不正です');
    if (
      kind !== 'qual' &&
      (!((kind === 'text' && m.version === 2) || m.version === 1) ||
        !['discover', 'explain'].includes(m.mode))
    )
      throw Error('登録コードのversionまたはmodeが不正です');
    let max = kind === 'qual' ? 200 : kind === 'paper' ? 20 : 50;
    if (
      !Array.isArray(m.rows) ||
      !m.rows.length ||
      m.rows.length > max ||
      (kind !== 'qual' && m.mode === 'explain' && m.rows.length !== 1)
    )
      throw Error(
        '教材件数が不正です：' +
          (kind !== 'qual' && m.mode === 'explain'
            ? '詳細解説はrowsが1件必要です'
            : `rowsは1～${max}件必要です`),
      );
    if (m.rows.some((r) => !r || typeof r !== 'object' || Array.isArray(r)))
      throw Error('rowsの形式が不正です：各教材はJSONオブジェクトが必要です');
    let urls = new Set();
    function add(raw) {
      if (raw === undefined || raw === null || raw === '') return;
      if (typeof raw !== 'string' || !sp47Conversation(raw))
        throw Error('会話URLが不正です。ChatGPTの個別会話URLを指定してください');
      urls.add(sp47Conversation(raw));
    }
    if (envelope) {
      add(p.url);
      add(p.conversationUrl);
      add(p.chatgptUrl);
    }
    add(m.conversationUrl);
    add(m.chatgptUrl);
    add(m.url);
    add(String(manual ?? '').trim());
    // Official-source URLs inside metadata/rows are deliberately excluded.
    let external = outside.match(/https?:\/\/[^\s<>"'`\]\[(){}、。　]+/gi) || [];
    for (let rawUrl of external) {
      let u = rawUrl.replace(/[.,;:!?*」』）】]+$/, '');
      if (sp47Conversation(u)) add(u);
      else if (/https?:\/\/(?:chatgpt\.com|chat\.openai\.com)(?:[/:?#]|$)/i.test(u))
        throw Error('会話URLが不正です。ChatGPTの個別会話URLを指定してください');
    }
    if (urls.size > 1) throw Error('会話URLが複数あります。登録する会話URLを1つにしてください');
    let url = [...urls][0] || '';
    if (!url && kind !== 'qual' && m.mode === 'explain')
      throw Error(
        '会話URLがありません。上の会話URL欄に貼り付けるか、登録コードの前後に追加してください',
      );
    return { meta: m, url, kind };
  }
  return { sp47Conversation, sp47HasCode, sp40Packet };
}
