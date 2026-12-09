import { createKnowledgeIndex } from './knowledge-index.mjs';
import { selectRecall } from './recall.mjs';

// Read-only projection of the existing qualification and paper contracts.
export function createLearningBridge({ scope, activeScope, study, paper, today, sources = [] }) {
  if (typeof scope !== 'string' || !scope || scope === 'public') {
    throw new Error('private scope required');
  }
  const index = createKnowledgeIndex(scope);
  const extraKinds = new Set(['engineering', 'book', 'observation', 'encyclopedia']);
  const extra = new Map();
  for (const source of sources) {
    if (!extraKinds.has(source.kind) || extra.has(source.kind)) {
      throw new Error('invalid source');
    }
    if (typeof source.rows !== 'function' || typeof source.navigate !== 'function') {
      throw new Error('invalid source adapter');
    }
    extra.set(source.kind, source);
  }
  let previous = new Map();
  let reviews = [];
  function invalidate() {
    index.clear();
    previous.clear();
    reviews = [];
  }
  function checkScope() {
    if (activeScope() === scope) return;
    invalidate();
    throw new Error('account changed');
  }
  function rebuild() {
    checkScope();
    const date = today();
    const entries = new Map();
    const candidates = [];
    function add(item, review) {
      if (typeof item.id !== 'string' || !item.id) return;
      if (typeof item.title !== 'string' || !item.title.trim()) return;
      const key = JSON.stringify([item.kind, item.id]);
      entries.set(key, { ...item, scope });
      if (review) {
        const { available, due, weak, lastCorrect, completed } = review;
        candidates.push({ ...item, available, due, weak, lastCorrect, completed, scope });
      }
    }
    const registered = new Map();
    for (const row of study.searchRows?.() ?? []) {
      if (!row || typeof row.id !== 'string' || !row.id) continue;
      registered.set(row.id, row);
      add({
        kind: 'qualification',
        id: row.id,
        title: row.label,
        origin: 'academy',
        tags: [row.text],
      });
    }
    for (const row of study.reviewRows()) {
      if (!row || typeof row.k !== 'string' || !row.k) continue;
      const record = study.learn(row.k) ?? {};
      add(
        {
          kind: 'qualification',
          id: row.k,
          title: study.label(row.k),
          origin: 'academy',
          tags: [
            ...(Array.isArray(record.topics) ? record.topics : []),
            registered.get(row.k)?.text,
          ],
        },
        {
          available: true,
          due: row.due,
          weak: row.weak,
          lastCorrect: row.last?.correct,
          completed: record.completed,
        },
      );
    }
    for (const [id, row] of paper.rows()) {
      if (!row || row.deleted) continue;
      const explanations = Object.values(row.explanations ?? {});
      const available = explanations.some((entry) => entry && !entry.deleted);
      const due = available && paper.due(id, row);
      add(
        {
          kind: 'paper',
          id,
          title: row.title,
          origin: 'research',
          tags: paper.keywords(row),
          revision: row.updated ?? null,
        },
        {
          available,
          due: due ? date : null,
          completed: row.level === 3 || row.level === 4 ? true : null,
        },
      );
    }
    for (const [kind, source] of extra) {
      for (const row of source.rows()) {
        if (!row || row.deleted) continue;
        const { review, public: isPublic, ...item } = row;
        // Personal review state is always scoped to the current account.
        const record = review?.available === true ? review : null;
        add({ ...item, kind }, record);
        if (isPublic === true) {
          const key = JSON.stringify([kind, row.id]);
          const entry = entries.get(key);
          if (entry) entry.scope = 'public';
        }
      }
    }
    checkScope();
    // Preserve unchanged metadata and remove records no longer visible to the host.
    for (const [key, old] of previous) {
      if (!entries.has(key)) index.remove(old.kind, old.id);
    }
    for (const [key, item] of entries) {
      if (JSON.stringify(previous.get(key)) !== JSON.stringify(item)) index.upsert(item);
    }
    previous = entries;
    reviews = candidates;
    const supported = ['qualification', 'paper', ...extra.keys()];
    return { indexed: index.size(), supported };
  }
  function refresh() {
    try {
      return rebuild();
    } catch (error) {
      invalidate();
      throw error;
    }
  }
  function search(query, options) {
    checkScope();
    return index.search(query, options);
  }
  function related(kind, id, limit) {
    checkScope();
    return index.related(kind, id, limit);
  }
  function recall(options = {}) {
    checkScope();
    return selectRecall(reviews, { ...options, scope, today: today() });
  }
  function navigate(kind, id) {
    checkScope();
    if (!previous.has(JSON.stringify([kind, id]))) return false;
    if (kind === 'qualification') return study.navigate(id) !== false;
    if (kind === 'paper') return paper.navigate(id) !== false;
    if (extra.has(kind)) return extra.get(kind).navigate(id) !== false;
    return false;
  }
  return { refresh, search, related, recall, navigate };
}
