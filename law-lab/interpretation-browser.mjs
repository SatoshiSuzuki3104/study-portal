import { articleLabel } from './model.mjs';
import {
  STANDARD_LAW,
  validateInterpretationIndex,
  forStandard,
  forInterpretation,
  interpretationSourceUrl,
} from './interpretation-model.mjs';

const node = (tag, value) => {
  const element = document.createElement(tag);
  element.textContent = value;
  return element;
};

export function createInterpretationBrowser(openStandard) {
  const panel = document.getElementById('interpretation-browser');
  const select = document.getElementById('interpretation-select');
  const content = document.getElementById('interpretation-content');
  let indexPromise;

  function load() {
    if (!indexPromise) {
      indexPromise = fetch('./interpretation-links.json')
        .then((response) => {
          if (!response.ok) throw new Error('interpretation index unavailable');
          return response.json();
        })
        .then(validateInterpretationIndex)
        .catch((error) => {
          indexPromise = undefined;
          throw error;
        });
    }
    return indexPromise;
  }

  function render(index, number) {
    const entry = forInterpretation(index, number);
    content.replaceChildren();
    if (!entry) return;
    content.append(
      node('h3', '電技解釈 ' + articleLabel(entry.number) + ' ' + entry.title),
      node('p', '参照版：' + index.interpretationRevision),
      node('p', '学習用要点（初稿）：' + entry.studyNote),
      node('p', '公式解釈の全文収録・独立校閲は未完了です。'),
    );
    const source = node(
      'a',
      entry.pdfPage
        ? '経産省公式PDFを開く（PDF ' + entry.pdfPage + 'ページ）'
        : '経産省公式PDFを開く（条番号で検索）',
    );
    source.href = interpretationSourceUrl(index, entry);
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    content.append(source, node('h4', '対応する電技省令'));
    for (const relation of entry.relations) {
      const button = node('button', relation.scope);
      button.type = 'button';
      button.addEventListener('click', () => openStandard(relation.standardNumber));
      content.append(button);
    }
  }

  async function open(number) {
    panel.open = true;
    try {
      const index = await load();
      if (!select.options.length) {
        for (const entry of index.entries) {
          const option = node('option', articleLabel(entry.number) + ' ' + entry.title);
          option.value = entry.number;
          select.append(option);
        }
      }
      if (number) select.value = number;
      render(index, select.value);
      if (number) panel.scrollIntoView({ block: 'start' });
    } catch {
      content.textContent = '対応表を取得できません。公式資料を確認してください。';
    }
  }

  select.addEventListener('change', async () => {
    try {
      render(await load(), select.value);
    } catch {
      content.textContent = '対応表を取得できません。';
    }
  });
  panel.addEventListener('toggle', () => {
    if (panel.open && !select.options.length) open();
  });

  function section(lawId, number) {
    if (lawId !== STANDARD_LAW) return null;
    const details = node('details', '');
    const body = node('div', '');
    details.append(node('summary', '対応する電技解釈（部分収録）'), body);
    let loaded = false;
    details.addEventListener('toggle', async () => {
      if (!details.open || loaded) return;
      body.textContent = '対応表を読み込み中…';
      try {
        const index = await load();
        const entries = forStandard(index, lawId, number);
        body.replaceChildren();
        if (!entries.length) {
          body.append(node('p', '未調査です。対応する解釈がないことを意味しません。'));
        }
        for (const entry of entries) {
          const button = node('button', articleLabel(entry.number) + ' ' + entry.title);
          button.type = 'button';
          button.addEventListener('click', () => open(entry.number));
          body.append(button);
        }
        loaded = true;
      } catch {
        body.textContent = '対応表を取得できません。再度開いてください。';
      }
    });
    return details;
  }

  return { section };
}
