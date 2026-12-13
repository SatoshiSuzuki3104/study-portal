import { editorialFor } from './editorial-data.mjs';

const SVG_NS = 'http://www.w3.org/2000/svg';

function node(tag, value = '') {
  const element = document.createElement(tag);
  element.textContent = value;
  return element;
}

function emphasis(value, words) {
  const paragraph = node('p');
  let rest = value;
  while (rest) {
    const matches = words
      .map((word) => ({ word, index: rest.indexOf(word) }))
      .filter((match) => match.index >= 0)
      .sort((a, b) => a.index - b.index || b.word.length - a.word.length);
    if (!matches.length) {
      paragraph.append(document.createTextNode(rest));
      break;
    }
    const { word, index } = matches[0];
    paragraph.append(document.createTextNode(rest.slice(0, index)), node('strong', word));
    rest = rest.slice(index + word.length);
  }
  return paragraph;
}

function callout(label, value, kind, words) {
  const box = node('aside');
  box.className = 'law-callout law-callout-' + kind;
  const paragraph = emphasis(value, words);
  paragraph.prepend(node('b', '【' + label + '】'));
  box.append(paragraph);
  return box;
}

function svgNode(tag, attrs, value = '') {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, attr] of Object.entries(attrs)) element.setAttribute(name, String(attr));
  if (value) element.textContent = value;
  return element;
}

function diagramFigure(diagram) {
  const figure = node('figure');
  figure.className = 'law-figure';
  figure.append(node('h3', diagram.title));
  const svg = svgNode('svg', {
    viewBox: '0 0 360 190',
    role: 'img',
    'aria-label': diagram.title + '。' + diagram.items.map((item) => item.join('、')).join('。'),
  });
  if (diagram.type === 'curve') {
    const maxX = Math.max(...diagram.items.map(([x]) => x));
    const maxY = Math.max(...diagram.items.map(([, y]) => y));
    const xPosition = (x) => 46 + (x / maxX) * 290;
    const yPosition = (y) => 145 - (y / maxY) * 114;
    svg.append(svgNode('text', { x: 92, y: 13, class: 'law-svg-small' }, diagram.yLabel));
    for (const fraction of [0, 0.25, 0.5, 0.75, 1]) {
      const y = maxY * fraction;
      svg.append(
        svgNode('path', { d: 'M46 ' + yPosition(y) + 'H336', class: 'law-grid' }),
        svgNode(
          'text',
          { x: 25, y: yPosition(y) + 3, class: 'law-svg-small' },
          Number(y.toPrecision(3)),
        ),
      );
    }
    svg.append(svgNode('path', { d: 'M46 31V145H336', class: 'law-axis' }));
    const points = diagram.items.map(([x, y]) => xPosition(x) + ',' + yPosition(y)).join(' ');
    svg.append(svgNode('polyline', { points, class: 'law-curve' }));
    for (const [x, y] of diagram.items) {
      svg.append(
        svgNode('circle', { cx: xPosition(x), cy: yPosition(y), r: 3.5, class: 'law-bar' }),
        svgNode('text', { x: xPosition(x), y: 162, class: 'law-svg-small' }, String(x)),
      );
    }
    svg.append(svgNode('text', { x: 190, y: 182, class: 'law-svg-small' }, diagram.xLabel));
  } else if (diagram.type === 'bar') {
    svg.append(svgNode('path', { d: 'M35 18V153H344', class: 'law-axis' }));
    for (const [index, item] of diagram.items.entries()) {
      const [label, value] = item;
      const x = 55 + index * 100;
      const height = value * 13;
      svg.append(
        svgNode('rect', { x, y: 153 - height, width: 65, height, rx: 4, class: 'law-bar' }),
        svgNode('text', { x: x + 32.5, y: 145 - height, class: 'law-svg-text' }, value + '倍'),
        svgNode('text', { x: x + 32.5, y: 172, class: 'law-svg-text' }, label),
      );
    }
    svg.append(svgNode('text', { x: 185, y: 187, class: 'law-svg-small' }, '電流比'));
  } else if (diagram.type === 'compare') {
    for (const [index, item] of diagram.items.entries()) {
      const x = 5 + index * 120;
      svg.append(
        svgNode('rect', { x, y: 28, width: 110, height: 125, rx: 8, class: 'law-svg-box' }),
      );
      for (const [line, value] of item.entries()) {
        svg.append(
          svgNode(
            'text',
            {
              x: x + 55,
              y: 55 + line * 35,
              class: line === 2 ? 'law-svg-value' : 'law-svg-text',
            },
            value,
          ),
        );
      }
    }
  } else {
    for (const [index, item] of diagram.items.entries()) {
      const y = 4 + index * 64;
      svg.append(
        svgNode('rect', { x: 36, y, width: 288, height: 48, rx: 8, class: 'law-svg-box' }),
      );
      svg.append(
        svgNode('text', { x: 180, y: y + 18, class: 'law-svg-value' }, item[0]),
        svgNode('text', { x: 180, y: y + 36, class: 'law-svg-text' }, item[1]),
      );
      if (index < diagram.items.length - 1)
        svg.append(
          svgNode('path', { d: 'M180 ' + (y + 49) + 'v13m-5-5 5 5 5-5', class: 'law-axis' }),
        );
    }
  }
  figure.append(svg, node('figcaption', diagram.caption));
  if (diagram.type === 'curve') {
    const details = node('details');
    details.append(node('summary', 'グラフの計算点・単位'));
    const table = node('table');
    table.className = 'law-data-table';
    const header = node('tr');
    header.append(node('th', diagram.xLabel), node('th', diagram.yLabel));
    const head = node('thead');
    head.append(header);
    const body = node('tbody');
    for (const [x, y] of diagram.items) {
      const row = node('tr');
      row.append(node('td', String(x)), node('td', String(Number(y.toPrecision(6)))));
      body.append(row);
    }
    table.append(head, body);
    details.append(table);
    figure.append(details);
  }
  return figure;
}

export function renderEditorial(target, article, lawId) {
  const entry = editorialFor(lawId, article);
  const body = node('div');
  body.className = 'law-editorial';
  const words = entry?.keywords ?? [];
  body.append(node('p', entry ? '入門・図解教材（初稿）' : '入門・逐条教材（初稿）'));
  body.lastChild.className = 'law-kicker';
  if (entry) body.append(emphasis('問い｜' + entry.openingQuestion, words));
  body.append(emphasis(article.summary, words));
  body.append(
    callout(entry ? '発見' : '要点', entry?.discovery ?? article.purpose, 'discovery', words),
  );
  if (entry) {
    body.append(emphasis(entry.narrative, words), diagramFigure(entry.diagram));
    body.append(callout('原理', entry.principle, 'principle', words));
  } else {
    body.append(node('h3', '工学的背景'), emphasis(article.engineering, words));
  }
  body.append(callout('注意', article.trap, 'warning', words));
  if (entry) {
    const details = node('details');
    details.append(
      node('summary', '工学的背景・制度の目的'),
      node('p', article.purpose),
      node('p', article.engineering),
    );
    body.append(details);
  }
  body.append(node('h3', '自治体実務の例'), emphasis(article.example, words));
  if (Array.isArray(article.paragraphNotes)) {
    body.append(node('h3', '項・規定別の解説（初稿）'));
    for (const note of article.paragraphNotes) body.append(emphasis(note, words));
  }
  target.append(body);
}
