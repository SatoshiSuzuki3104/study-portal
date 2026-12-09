// EXP-α EX01: metadata-only, session-scoped index; no IO.
export function createKnowledgeIndex(scope) {
  if (typeof scope !== 'string' || !scope) throw new Error('scope required');
  const kinds = new Set();
  for (const kind of ['qualification', 'engineering', 'paper', 'book']) kinds.add(kind);
  kinds.add('encyclopedia');
  kinds.add('observation');
  const rows = new Map();
  function norm(value) {
    return String(value ?? '')
      .normalize('NFKC')
      .toLowerCase()
      .trim();
  }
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
    ) {
      return false;
    }
    const rawTags = Array.isArray(row.tags) ? row.tags : [];
    const strings = rawTags.filter((t) => typeof t === 'string');
    const normalizedTags = strings.map(norm).filter(Boolean);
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
    const searchable = norm([item.title, ...tags].join(' '));
    const identity = key(item.kind, item.id);
    rows.set(identity, { item, searchable, identity, normalizedTitle: norm(item.title) });
    return true;
  }
  function remove(kind, id) {
    return rows.delete(key(kind, id));
  }
  function copyItem(item) {
    return { ...item, tags: [...item.tags] };
  }
  function search(query, { kind = null, offset = 0, limit = 30 } = {}) {
    const normalizedQuery = norm(query);
    const terms = normalizedQuery.split(/\s+/u).filter(Boolean);
    if (terms.length === 0) return { total: 0, items: [] };
    const start = Number.isSafeInteger(offset) ? Math.max(0, offset) : 0;
    const requested = Number.isSafeInteger(limit) ? limit : 30;
    const size = Math.max(1, Math.min(100, requested));
    function matchesQuery({ item, searchable }) {
      if (kind && item.kind !== kind) return false;
      return terms.every((t) => searchable.includes(t));
    }
    const matches = [...rows.values()].filter(matchesQuery);
    const titleMatch = ({ normalizedTitle }) => Number(normalizedTitle.includes(normalizedQuery));
    function compareMatches(a, b) {
      const rank = titleMatch(b) - titleMatch(a);
      const title = a.item.title.localeCompare(b.item.title, 'ja');
      return rank || title || a.identity.localeCompare(b.identity);
    }
    matches.sort(compareMatches);
    return {
      total: matches.length,
      items: matches.slice(start, start + size).map(({ item }) => copyItem(item)),
    };
  }
  function related(kind, id, limit = 12) {
    const source = rows.get(key(kind, id))?.item;
    if (!source) return [];
    const tags = new Set(source.tags);
    const requested = Number.isSafeInteger(limit) ? limit : 12;
    const size = Math.max(1, Math.min(20, requested));
    const targetKey = (edge) => key(edge.target.kind, edge.target.id);
    function compareEdges(a, b) {
      const rank = b.evidence.length - a.evidence.length;
      return rank || targetKey(a).localeCompare(targetKey(b));
    }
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
  function clear() {
    rows.clear();
  }
  function size() {
    return rows.size;
  }
  return { upsert, remove, search, related, clear, size };
}
