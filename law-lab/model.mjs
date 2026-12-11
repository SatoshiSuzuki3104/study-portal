export const STATES = ['unseen', 'review', 'done'];
export function articleKey(lawId, number) {
  return lawId + ':' + number;
}
export function articleLabel(number) {
  const [base, ...suffix] = String(number).split('_');
  return '第' + base + '条' + suffix.map((part) => 'の' + part).join('');
}
export function validState(value) {
  return STATES.includes(value) ? value : 'unseen';
}
export function searchArticles(articles, query, filter, states, lawId) {
  const normalize = (value) => String(value).normalize('NFKC').toLowerCase().replace(/\s+/g, '');
  const term = normalize(query);
  return articles.filter((article) => {
    const haystack = normalize(
      [
        article.number,
        articleLabel(article.number),
        article.title,
        article.summary,
        article.engineering,
        article.example,
      ].join(' '),
    );
    const state = validState(states[articleKey(lawId, article.number)]);
    return haystack.includes(term) && (filter === 'all' || filter === state);
  });
}
export function learningProgress(articles, states, lawId) {
  return {
    done: articles.filter(
      (article) => validState(states[articleKey(lawId, article.number)]) === 'done',
    ).length,
    total: articles.length,
  };
}
