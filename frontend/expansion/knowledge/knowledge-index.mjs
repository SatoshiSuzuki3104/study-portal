// EXP-α EX01: metadata-only, session-scoped index; no IO.
export function createKnowledgeIndex(scope) {
  if (typeof scope !== 'string' || !scope) throw new Error('scope required');
  const kinds = new Set([
    'qualification',
    'engineering',
    'paper',
    'book',
    'encyclopedia',
    'observation',
  ]);
  const rows = new Map();
  const norm = (value) => String(value ?? '').normalize('NFKC').toLowerCase().trim();
  const key = (kind, id) => JSON.stringify([kind, id]);
  function upsert(row) {
    if (
      !row ||
      !kinds.has(row.kind) ||
      typeof row.id !== 'string' ||
      !row.id ||
      typeof row.title !== 'string' ||
      !row.title.trim() ||
      !['public', scope].includes(row.scope)
    )
      return false;
    const rawTags = Array.isArray(row.tags) ? row.tags : [];
    const normalizedTags = rawTags.filter((t) => typeof t === 'string').map(norm).filter(Boolean);
    const tags = [...new Set(normalizedTags)].slice(0, 64);
    const item = {
      kind: row.kind,
      id: row.id,
      title: row.title,
      scope: row.scope,
      origin: String(row.origin ?? ''),
      revision: row.revision ?? null,
      tags,
    };
    rows.set(key(item.kind, item.id), { item, searchable: norm([item.title, ...tags].join(' ')) });
    return true;
  }
  function remove(kind, id) {
    return rows.delete(key(kind, id));
  }
  function copyItem(item) {
    return { ...item, tags: [...item.tags] };
  }
  function search(query, { kind = null, offset = 0, limit = 30 } = {}) {
    const terms = norm(query).split(/\s+/u).filter(Boolean);
    if (terms.length === 0) return { total: 0, items: [] };
    const start = Number.isSafeInteger(offset) ? Math.max(0, offset) : 0;
    const size = Number.isSafeInteger(limit) ? Math.max(1, Math.min(100, limit)) : 30;
    const matches = [...rows.values()].filter(
      ({ item, searchable }) =>
        (!kind || item.kind === kind) && terms.every((t) => searchable.includes(t)),
    );
    const titleMatch = ({ item }) => Number(norm(item.title).includes(norm(query)));
    const itemKey = ({ item }) => key(item.kind, item.id);
    matches.sort(
      (a, b) =>
        titleMatch(b) - titleMatch(a) ||
        a.item.title.localeCompare(b.item.title, 'ja') ||
        itemKey(a).localeCompare(itemKey(b)),
    );
    return {
      total: matches.length,
      items: matches.slice(start, start + size).map(({ item }) => copyItem(item)),
    };
  }
  function related(kind, id, limit = 12) {
    const source = rows.get(key(kind, id))?.item;
    if (!source) return [];
    const tags = new Set(source.tags);
    const size = Number.isSafeInteger(limit) ? Math.max(1, Math.min(20, limit)) : 12;
    const targetKey = (edge) => key(edge.target.kind, edge.target.id);
    const compareEdges = (a, b) =>
      b.evidence.length - a.evidence.length || targetKey(a).localeCompare(targetKey(b));
    return [...rows.values()]
      .filter(({ item }) => key(item.kind, item.id) !== key(kind, id))
      .map(({ item }) => ({
        target: { kind: item.kind, id: item.id, title: item.title },
        relation: 'shared-keyword',
        inferred: true,
        evidence: item.tags.filter((t) => tags.has(t)),
      }))
      .filter((edge) => edge.evidence.length)
      .sort(compareEdges)
      .slice(0, size);
  }
  return { upsert, remove, search, related, clear: () => rows.clear(), size: () => rows.size };
}
