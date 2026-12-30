'use strict';
const byId = (id) => document.getElementById(id);
const statusLine = byId('status');
const results = byId('results');
let source;
let offset = 0;
let stopped = false;
let choices = [];
async function request(action, data = {}) {
  const response = await chrome.runtime.sendMessage({ historyAction: action, ...data });
  if (!response?.ok) throw Error(response?.message || '拡張機能を再読み込みしてください。');
  return response.value;
}
function controls(busy) {
  byId('scan').disabled = busy;
  byId('next').disabled = busy || !source || offset >= source.groups.length;
  byId('select').disabled = busy || !choices.some((c) => c.code);
  byId('save').disabled = busy || !choices.some((c) => c.box.checked);
  for (const c of choices) c.box.disabled = busy;
}
function preview(group, cards, note) {
  const section = document.createElement('section');
  const link = document.createElement('a');
  link.href = group.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = group.items.map((item) => item.label).join(' ／ ');
  section.append(link, document.createTextNode('　' + note));
  for (const card of cards) {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.onchange = () => controls(false);
    label.append(
      box,
      document.createTextNode(
        (card.code ? '登録コード' : '本文から抽出・要確認') +
          ' ｜ ' +
          card.label +
          '\n' +
          card.q +
          '\n' +
          (card.a || '解説を参照'),
      ),
    );
    choices.push({ ...card, box });
    section.append(label);
  }
  results.append(section);
}
async function scan(reset) {
  if (reset && choices.length && !confirm('表示中の候補を破棄して再調査しますか？')) return;
  controls(true);
  stopped = false;
  byId('stop').disabled = false;
  try {
    if (reset) {
      source = await request('list');
      offset = 0;
      results.replaceChildren();
      choices = [];
    }
    const end = Math.min(offset + 150, source.groups.length);
    for (; offset < end && !stopped; offset++) {
      const group = source.groups[offset];
      statusLine.textContent = '巡回中 ' + (offset + 1) + ' / ' + source.groups.length;
      const cards = await request('read', { group, context: source.context });
      preview(group, cards, cards.length ? '' : '問題と答えの対応を特定できません');
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    statusLine.textContent =
      (stopped ? '停止　' : '') +
      offset +
      ' / ' +
      source.groups.length +
      ' 会話を確認　候補 ' +
      choices.length +
      ' 件';
  } catch (e) {
    statusLine.textContent = '巡回を停止しました。' + e.message;
  } finally {
    byId('stop').disabled = true;
    controls(false);
  }
}
byId('scan').onclick = () => scan(true);
byId('next').onclick = () => scan(false);
byId('stop').onclick = () => {
  stopped = true;
};
byId('select').onclick = () => {
  for (const c of choices) if (c.code) c.box.checked = true;
  controls(false);
};
byId('save').onclick = async () => {
  const cards = choices
    .filter((c) => c.box.checked)
    .map(({ key, url, q, a }) => ({ key, url, q, a }));
  if (!cards.length || !confirm(cards.length + '件を過去問に追加しますか？')) return;
  controls(true);
  statusLine.textContent = '保存を確認しています…';
  try {
    const { count, total } = await request('save', { cards, context: source.context });
    statusLine.textContent =
      count + ' 大問に' + total + '枚追加しました。未処理分は再調査してください。';
    results.replaceChildren();
    choices = [];
    source = null;
  } catch (e) {
    statusLine.textContent = e.message + '　再試行前にPortalの保存状況を確認してください。';
  } finally {
    controls(false);
  }
};
