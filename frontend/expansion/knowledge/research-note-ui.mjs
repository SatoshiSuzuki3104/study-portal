import { prepareNote } from './research-note.mjs';

const FIELDS = {
  theme: '研究テーマ',
  question: '疑問',
  hypothesis: '仮説',
  conditions: '分析条件',
  result: '結果',
  uncertainty: '不確実性',
  evidence: '根拠',
  personalThought: '本人の考察',
  aiThought: 'AIによる考察',
  analysisVersion: '分析版',
};

export function mountResearchNote(root, repository, options) {
  const { scope, activeScope, newId, now, confirm } = options;
  const doc = root.ownerDocument;
  const inputs = new Map();
  let selected = null;
  let dirty = false;
  let busy = false;
  let disposed = false;
  let generation = 0;
  let pending = null;

  function node(tag, text = '') {
    const element = doc.createElement(tag);
    element.textContent = text;
    return element;
  }
  function button(text, action) {
    const element = node('button', text);
    element.type = 'button';
    element.addEventListener('click', action);
    return element;
  }
  function labeled(label, input) {
    const element = node('label', label);
    element.append(input);
    return element;
  }
  const status = node('p');
  status.setAttribute('role', 'status');
  const list = node('div');
  const editor = node('div');
  const refs = node('div');
  const referenceQuery = node('input');
  referenceQuery.type = 'search';
  const referenceResults = node('div');
  const search = node('input');
  search.type = 'search';
  const state = node('select');
  for (const [value, label] of [
    ['investigating', '検討中'],
    ['ongoing', '継続'],
    ['closed', '終了'],
  ]) {
    const option = node('option', label);
    option.value = value;
    state.append(option);
  }
  const backup = node('textarea');
  backup.rows = 4;
  function changed() {
    if (busy || disposed) return;
    dirty = true;
    pending = null;
  }
  for (const [key, label] of Object.entries(FIELDS)) {
    const input = node('textarea');
    input.rows = key === 'theme' ? 1 : 3;
    input.addEventListener('input', changed);
    inputs.set(key, input);
    editor.append(labeled(label, input));
  }
  state.addEventListener('change', changed);
  editor.append(labeled('研究状態', state), refs);
  function setBusy(value) {
    busy = value;
    for (const element of inputs.values()) element.disabled = value;
    state.disabled = value;
  }
  function clear() {
    generation++;
    selected = null;
    pending = null;
    dirty = false;
    setBusy(false);
    list.replaceChildren();
    refs.replaceChildren();
    referenceResults.replaceChildren();
    referenceQuery.value = '';
    for (const input of inputs.values()) input.value = '';
    state.value = 'investigating';
    backup.value = '';
    search.value = '';
    status.textContent = '';
    editor.hidden = true;
  }
  function valid() {
    if (disposed) return false;
    if (activeScope() === scope) return true;
    clear();
    return false;
  }
  function canLeave() {
    return valid() && !busy && (!dirty || confirm('未保存の変更を破棄しますか？'));
  }
  function renderReferences() {
    refs.replaceChildren(node('h4', '関連資料'));
    for (const ref of selected?.references ?? []) {
      const row = node('div');
      const label = ref.title ?? ref.id;
      row.append(node('span', ref.kind + '｜' + label));
      row.append(
        button('関連解除', () => {
          if (!valid() || !selected || busy) return;
          if (!confirm('この研究ノートから関連資料を解除しますか？')) return;
          const references = selected.references.filter((item) => item !== ref);
          selected = { ...selected, references };
          changed();
          renderReferences();
        }),
      );
      refs.append(row);
    }
  }
  function addReference(ref) {
    if (!valid() || !selected || busy) return false;
    try {
      const references = selected.references ?? [];
      const duplicate = references.some(
        (item) => item.kind === ref.kind && item.id === ref.id && item.scope === ref.scope,
      );
      if (duplicate) {
        status.textContent = '登録済みの関連資料です。';
        return false;
      }
      const validated = prepareNote(
        { ...selected, theme: 'reference-validation', references: [...references, ref] },
        scope,
      );
      selected = { ...selected, references: validated.references };
      changed();
      renderReferences();
      status.textContent = '関連資料を追加しました。保存してください。';
      return true;
    } catch {
      status.textContent = '関連資料を追加できません。';
      return false;
    }
  }
  function searchReferences() {
    if (!valid() || !selected || busy) return;
    referenceResults.replaceChildren();
    try {
      if (!referenceQuery.value.trim()) return;
      const found = options.findReferences(referenceQuery.value);
      for (const ref of found.slice(0, 20)) {
        const label = ref.title ?? ref.id;
        referenceResults.append(button('追加：' + label, () => addReference(ref)));
      }
      if (!found.length) referenceResults.append(node('p', '関連資料なし'));
    } catch {
      status.textContent = '資料検索に失敗しました。';
    }
  }
  function open(row) {
    if (!valid() || !canLeave()) return;
    selected = row;
    pending = null;
    dirty = false;
    for (const [key, input] of inputs) input.value = row[key] ?? '';
    state.value = row.status ?? 'investigating';
    renderReferences();
    referenceResults.replaceChildren();
    referenceQuery.value = '';
    editor.hidden = false;
  }
  async function refresh() {
    if (!valid() || busy) return;
    const token = ++generation;
    list.replaceChildren();
    try {
      const rows = await repository.list(search.value);
      if (!valid() || token !== generation) return;
      for (const row of rows) list.append(button(row.theme, () => open(row)));
      if (!rows.length) list.append(node('p', '研究ノートなし'));
    } catch {
      if (valid() && token === generation) status.textContent = '読込に失敗しました。';
    }
  }
  async function save() {
    if (!valid() || !selected || busy) return;
    const token = ++generation;
    const input = { ...selected, scope, status: state.value };
    for (const [key, element] of inputs) input[key] = element.value;
    if (!input.theme.trim()) {
      status.textContent = '研究テーマを入力してください。';
      return;
    }
    if (!pending) {
      pending = {
        expectedRevision: selected.revision ?? 0,
        operationId: newId(),
        now: now(),
      };
    }
    setBusy(true);
    try {
      const saved = await repository.save(input, pending);
      if (!valid() || token !== generation) return;
      selected = saved;
      pending = null;
      dirty = false;
      status.textContent = '保存しました。';
    } catch {
      if (valid() && token === generation) status.textContent = '保存失敗。入力を保持しています。';
    } finally {
      if (token === generation && !disposed) setBusy(false);
    }
    if (valid() && token === generation) await refresh();
  }
  async function exportBackup() {
    if (!valid() || busy) return;
    const token = generation;
    try {
      const data = await repository.exportBackup();
      if (valid() && token === generation) backup.value = JSON.stringify(data);
    } catch {
      if (valid() && token === generation) status.textContent = '出力に失敗しました。';
    }
  }
  async function restore() {
    if (!valid() || busy || dirty) return;
    if (!confirm('同一アカウントの研究ノートを追加復元しますか？')) return;
    const token = ++generation;
    setBusy(true);
    try {
      const result = await repository.restore(JSON.parse(backup.value));
      if (!valid() || token !== generation) return;
      status.textContent = result.added + '件追加復元しました。';
    } catch {
      if (valid() && token === generation) status.textContent = '復元失敗。上書きしません。';
    } finally {
      if (token === generation && !disposed) setBusy(false);
    }
    if (valid() && token === generation) await refresh();
  }
  if (typeof options.findReferences === 'function') {
    editor.append(labeled('関連資料検索', referenceQuery));
    editor.append(button('資料検索', searchReferences), referenceResults);
  }
  editor.append(button('保存', save));
  root.replaceChildren(
    node('h3', '研究ノート'),
    labeled('検索', search),
    button('検索実行', refresh),
    button('新規研究', () => open({ id: newId(), scope, references: [] })),
    status,
    list,
    editor,
    labeled('バックアップ JSON', backup),
    button('バックアップ出力', exportBackup),
    button('追加復元', restore),
  );
  clear();
  return {
    refresh,
    clear,
    canLeave,
    addReference,
    dispose() {
      disposed = true;
      clear();
      root.replaceChildren();
    },
  };
}
