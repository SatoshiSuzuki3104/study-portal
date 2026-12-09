// Read-only metadata projections. No article body, network, or history writes.
export function createAdditionalSources({ work, books, catalog, encyclopedia }) {
  const sources = [];
  if (work) {
    sources.push({
      kind: 'engineering',
      rows: () =>
        work.rows().map(([id, row]) => ({
          id,
          title: row.name,
          origin: 'engineering',
          tags: [row.department, row.category],
          revision: row.updated ?? null,
          deleted: row.deleted,
        })),
      navigate: work.navigate,
    });
  }
  if (books) {
    sources.push({
      kind: 'book',
      rows: () =>
        books.rows().map(([id, row]) => ({
          id,
          title: books.label(row),
          origin: 'library',
          tags: [row.book, row.section, row.category],
          revision: row.edition ?? null,
          deleted: row.deleted,
          review: books.review?.(id, row),
        })),
      navigate: books.navigate,
    });
  }
  if (catalog) {
    sources.push({
      kind: 'observation',
      rows: () =>
        catalog.metrics().map((metric) => ({
          id: metric.id,
          title: metric.name,
          origin: 'observatory',
          tags: [metric.id, metric.category, metric.unit],
          public: true,
        })),
      navigate: catalog.navigate,
    });
  }
  if (encyclopedia) {
    sources.push({
      kind: 'encyclopedia',
      rows: () => {
        const entries = encyclopedia.manifest().items;
        return encyclopedia.metrics().flatMap((metric) => {
          const entry = entries[metric.id];
          if (!entry || entry.status !== '作成済み' || !entry.file) return [];
          return [
            {
              id: metric.id,
              title: metric.name,
              origin: 'encyclopedia',
              tags: [metric.id, metric.category],
              revision: String(entry.revision ?? ''),
              public: true,
              review: encyclopedia.review?.(metric.id, entry),
            },
          ];
        });
      },
      navigate: encyclopedia.navigate,
    });
  }
  return sources;
}
