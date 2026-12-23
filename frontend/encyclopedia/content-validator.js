/* Encyclopedia content contract: no network, storage, or DOM dependencies. */
function createEncyclopediaValidator() {
  const ID528 = /^[A-Z]+\.\d+$/,
    STATUS528 = ['未作成', '作成中', '作成済み', '出典確認済み', '検証済み', '要更新'],
    TABS528 = ['basic', 'theory', 'evaluation', 'practice'];
  const obj528 = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const str528 = (x) => typeof x === 'string' && x.trim().length > 0;
  function path528(id, kind) {
    if (!ID528.test(id)) throw Error('不正な観測ID');
    return kind + '/' + id + '.json';
  }
  function https528(u) {
    try {
      return new URL(u).protocol === 'https:';
    } catch {
      return false;
    }
  }
  function wiki528(w) {
    return (
      obj528(w) &&
      str528(w.summary) &&
      str528(w.scope) &&
      str528(w.difference) &&
      str528(w.checked_at) &&
      ['ja', 'en'].some((k) => w[k] != null) &&
      ['ja', 'en'].every(
        (k) =>
          w[k] === null ||
          (obj528(w[k]) &&
            str528(w[k].title) &&
            https528(w[k].url) &&
            new URL(w[k].url).hostname === k + '.wikipedia.org'),
      )
    );
  }
  function validDepth(entry) {
    const depth = entry.learning_depth;
    if (depth === undefined) return true;
    const shape = (value, keys) =>
      obj528(value) &&
      Object.keys(value).length === keys.length &&
      keys.every((key) => Object.hasOwn(value, key));
    const list = (value, min, max) =>
      Array.isArray(value) && value.length >= min && value.length <= max;
    const unique = (value) => new Set(value).size === value.length;
    const section = (ref) => {
      if (!TABS528.includes(ref.tab) || !Number.isInteger(ref.index) || ref.index < 0) return null;
      const chapter = entry.article.sections[ref.tab]?.[ref.index];
      return chapter?.title === ref.title ? chapter : null;
    };
    if (!shape(depth, ['version', 'L1', 'L2', 'L3']) || depth.version !== 1) return false;
    for (const [level, seconds, min, max, figMin, figMax] of [
      ['L1', 30, 3, 4, 1, 1],
      ['L2', 180, 3, 8, 2, 3],
    ]) {
      const item = depth[level];
      if (
        !shape(item, ['seconds', 'paragraphs', 'figures', 'chapters', 'refs']) ||
        item.seconds !== seconds ||
        !list(item.paragraphs, min, max) ||
        !item.paragraphs.every((p) => str528(p) && p.length <= 600) ||
        !list(item.figures, figMin, figMax) ||
        !unique(item.figures) ||
        !item.figures.every(
          (id) => typeof id === 'string' && Object.hasOwn(entry.article.figures, id),
        ) ||
        !list(item.refs, 1, 30) ||
        !unique(item.refs) ||
        !item.refs.every((id) => entry.references.some((r) => r.id === id)) ||
        !list(item.chapters, 1, 10) ||
        !item.chapters.every((ref) => shape(ref, ['tab', 'index', 'title']) && section(ref))
      )
        return false;
    }
    const item = depth.L3;
    return (
      shape(item, ['seconds', 'chapters']) &&
      item.seconds === 900 &&
      list(item.chapters, 1, 20) &&
      item.chapters.every((ref) => {
        if (!shape(ref, ['tab', 'index', 'title', 'blocks'])) return false;
        const chapter = section(ref);
        return (
          chapter &&
          list(ref.blocks, 1, 100) &&
          unique(ref.blocks.map((block) => block?.index)) &&
          ref.blocks.every(
            (block) =>
              shape(block, ['index', 'type']) &&
              Number.isInteger(block.index) &&
              block.index >= 0 &&
              chapter.blocks[block.index]?.type === block.type,
          )
        );
      })
    );
  }
  function valid528(e, m) {
    if (
      !obj528(e) ||
      e.metric_id !== m.id ||
      e.title_ja !== m.name ||
      e.unit !== m.unit ||
      !str528(e.title_en) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(e.updated_at || '') ||
      !Number.isSafeInteger(e.revision) ||
      e.revision < 1 ||
      !STATUS528.includes(e.content_status) ||
      e.content_status === '未作成' ||
      !wiki528(e.wikipedia) ||
      !obj528(e.article) ||
      e.article.version !== 1 ||
      !str528(e.article.title) ||
      !str528(e.article.lead) ||
      !obj528(e.article.sections) ||
      !obj528(e.article.figures) ||
      !Array.isArray(e.references) ||
      !e.references.length ||
      !Array.isArray(e.qualifications) ||
      !Array.isArray(e.related_metrics)
    )
      return false;
    const refs = new Set(e.references.map((x) => x.id));
    if (
      refs.size !== e.references.length ||
      !e.references.every(
        (x) =>
          str528(x.id) &&
          str528(x.title) &&
          str528(x.organization) &&
          https528(x.url) &&
          str528(x.section) &&
          /^\d{4}-\d{2}-\d{2}$/.test(x.checked_at || ''),
      )
    )
      return false;
    if (
      !Object.values(e.article.figures).every(
        (f) =>
          obj528(f) &&
          typeof f.path === 'string' &&
          f.path.startsWith('figures/' + (f.shared_from ?? m.id) + '/') &&
          (f.shared_from === undefined ||
            (typeof f.shared_from === 'string' &&
              f.shared_from !== m.id &&
              ID528.test(f.shared_from) &&
              e.related_metrics.some((r) => r?.id === f.shared_from))) &&
          /^figures\/[A-Z]+\.\d+\/[a-z0-9_-]+\.(svg|png|jpg|jpeg|webp)$/.test(f.path) &&
          str528(f.alt) &&
          str528(f.caption) &&
          str528(f.source),
      )
    )
      return false;
    if (
      !e.related_metrics.every((q) => obj528(q) && ID528.test(q.id) && str528(q.relation)) ||
      !e.qualifications.every(
        (q) =>
          str528(q.id) &&
          Number.isInteger(q.stars) &&
          q.stars >= 1 &&
          q.stars <= 5 &&
          str528(q.name) &&
          str528(q.theme),
      )
    )
      return false;
    const validSections = TABS528.every(
      (k) =>
        Array.isArray(e.article.sections[k]) &&
        e.article.sections[k].length &&
        e.article.sections[k].every(
          (s) =>
            str528(s.title) &&
            str528(s.depth) &&
            Array.isArray(s.blocks) &&
            s.blocks.length &&
            Array.isArray(s.refs) &&
            s.refs.every((id) => refs.has(id)) &&
            s.blocks.every(
              (b) =>
                obj528(b) &&
                (['text', 'key'].includes(b.type)
                  ? str528(b.text)
                  : b.type === 'math'
                    ? str528(b.latex) && str528(b.note)
                    : b.type === 'figure'
                      ? Object.hasOwn(e.article.figures, b.id)
                      : b.type === 'quiz'
                        ? str528(b.question) && str528(b.answer)
                        : b.type === 'simulation' &&
                          m.id === 'WX.01' &&
                          ['lag', 'balance'].includes(b.id)),
            ),
        ),
    );
    return validSections && validDepth(e);
  }
  const stable528 = (x) =>
    Array.isArray(x)
      ? x.map(stable528)
      : obj528(x)
        ? Object.fromEntries(
            Object.keys(x)
              .sort()
              .map((k) => [k, stable528(x[k])]),
          )
        : x;
  function validStatus528(v, m) {
    return (
      obj528(v) &&
      v.contract_version === 1 &&
      v.metric_id === m.id &&
      v.title_ja === m.name &&
      v.unit === m.unit &&
      STATUS528.includes(v.status) &&
      v.status !== '未作成' &&
      Number.isSafeInteger(v.revision) &&
      v.revision >= 1
    );
  }
  return { STATUS528, wiki528, valid528, validStatus528, path528, obj528, stable528 };
}
