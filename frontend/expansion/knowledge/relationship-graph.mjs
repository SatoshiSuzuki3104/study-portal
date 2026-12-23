// Bounded, static relationship diagram. The adjacent list remains interactive.
export function layoutRelationshipGraph(edges) {
  const items = edges.slice(0, 12);
  const leftCount = Math.ceil(items.length / 2);
  return items.map((edge, index) => {
    const left = index < leftCount;
    const row = left ? index : index - leftCount;
    const count = left ? leftCount : items.length - leftCount;
    return { edge, x: left ? 105 : 535, y: 38 + (row * 284) / Math.max(1, count - 1) };
  });
}

export function createRelationshipGraph(document, source, edges) {
  const ns = 'http://www.w3.org/2000/svg';
  function element(tag, attrs = {}, text = '') {
    const node = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    if (text) node.textContent = text;
    return node;
  }
  function shorten(value) {
    const chars = Array.from(String(value));
    return chars.length > 12 ? chars.slice(0, 11).join('') + '…' : chars.join('');
  }
  const svg = element('svg', {
    viewBox: '0 0 640 360',
    width: '100%',
    role: 'img',
    'aria-label': '共通キーワードによる推定関係。詳細は下の一覧。',
  });
  svg.append(element('title', {}, source.title + ' の関連知識'));
  const points = layoutRelationshipGraph(edges);
  for (const { x, y } of points) {
    svg.append(
      element('line', {
        x1: 320,
        y1: 180,
        x2: x,
        y2: y,
        stroke: 'currentColor',
        'stroke-opacity': 0.45,
        'stroke-dasharray': '4 3',
      }),
    );
  }
  function label(x, y, text, central) {
    svg.append(
      element('rect', {
        x: x - 91,
        y: y - 19,
        width: 182,
        height: 38,
        rx: 8,
        fill: 'currentColor',
        'fill-opacity': central ? 0.12 : 0.05,
        stroke: 'currentColor',
      }),
    );
    const value = element(
      'text',
      { x, y: y + 5, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 13 },
      shorten(text),
    );
    value.append(element('title', {}, String(text)));
    svg.append(value);
  }
  label(320, 180, source.title, true);
  for (const { edge, x, y } of points) label(x, y, edge.target.title, false);
  return svg;
}
