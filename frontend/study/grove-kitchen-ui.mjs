import { REAL_RECIPES, RECIPE_INGREDIENTS, REFERENCE_PHOTOS } from './grove-real-recipes.mjs';
import { recipeChecklist } from './grove-ecosystem.mjs';
import { withMaterialIcon } from './grove-material-icons.mjs';

// This list records user intentions only. No game reward, inventory, event or
// learning record is changed by a real-world checkbox or favourite.
const STORAGE_PREFIX = 'nexus-grove-real-kitchen:';
const demoPreferences = new Map();

function loadPreferences(scope, demo) {
  if (demo) return demoPreferences.get(scope) || {};
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_PREFIX + scope) || '{}');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

function savePreferences(scope, demo, preferences) {
  if (demo) {
    demoPreferences.set(scope, preferences);
    return true;
  }
  try {
    localStorage.setItem(STORAGE_PREFIX + scope, JSON.stringify(preferences));
    return true;
  } catch {
    return false;
  }
}

export function realRecipeProgress(recipe, checked) {
  const required = recipe.ingredients.filter(
    (row) => row[2] === 'required' || row[2] === 'preparation',
  );
  const has = (row) => checked.includes(row[0]);
  const alternativesReady = Object.values(recipe.alternatives).every((rule) =>
    rule.options.some((option) => option.every((id) => checked.includes(id))),
  );
  return {
    requiredCount: required.length,
    checkedCount: required.filter(has).length,
    ready: required.every(has) && alternativesReady,
  };
}

export function kitchenPanel({ state, demo, run, onView, node, button }) {
  const root = node('section', '', 'nx-grove-card nx-kitchen');
  const preferences = loadPreferences(state.scope, demo);
  const valid = (id) => REAL_RECIPES.some((recipe) => recipe.id === id);
  let selected = valid(preferences.selected) ? preferences.selected : REAL_RECIPES[0].id;
  const favourites = new Set(
    Array.isArray(preferences.favourites) ? preferences.favourites.filter(valid) : [],
  );
  const checklist =
    preferences.checklist &&
    typeof preferences.checklist === 'object' &&
    !Array.isArray(preferences.checklist)
      ? preferences.checklist
      : {};
  let filter = 'all';
  const list = node('div', '', 'nx-kitchen-grid');
  const details = node('div', '', 'nx-kitchen-detail');
  const notice = node(
    'small',
    demo ? '試遊：現実のチェックは試遊用です。' : '作りたい・手持ちチェックはこの端末内のみ保存。',
  );
  notice.setAttribute('role', 'status');

  function persist() {
    if (
      !savePreferences(state.scope, demo, {
        selected,
        favourites: [...favourites],
        checklist,
      })
    )
      notice.textContent = '端末に保存できませんでした。この画面内だけで保持します。';
  }

  function sourceLink(label, url) {
    const link = node('a', label);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function drawList() {
    list.replaceChildren();
    const rows = REAL_RECIPES.filter((recipe) => filter === 'all' || favourites.has(recipe.id));
    if (!rows.length) list.append(node('p', '作りたい料理を選んで保存してください。'));
    for (const recipe of rows) {
      const card = node('article', '', 'nx-kitchen-recipe');
      const choose = button(recipe.name, () => {
        selected = recipe.id;
        persist();
        drawList();
        drawDetails();
        details.scrollIntoView({ block: 'nearest' });
      });
      choose.setAttribute('aria-pressed', String(selected === recipe.id));
      const reference = REFERENCE_PHOTOS[recipe.id];
      if (reference) {
        const photo = node('img', '', 'nx-kitchen-photo');
        photo.src = new URL('../../' + reference.image, import.meta.url).href;
        photo.alt = '参考実写：' + reference.subject;
        photo.loading = 'lazy';
        card.append(photo);
      }
      card.append(
        node('small', recipe.category + ' ・ ' + recipe.method),
        choose,
        node(
          'small',
          recipe.yield +
            (recipe.minutes === null
              ? ''
              : ' ｜ ' +
                recipe.minutes +
                '分' +
                (recipe.timeComparator === 'greater_than' ? '超' : '')),
        ),
        sourceLink('原典の完成写真・レシピ', recipe.sourceUrl),
        node('small', recipe.publisher + (favourites.has(recipe.id) ? ' ｜ 作りたい' : '')),
      );
      if (reference) {
        const credit = node('small', '参考実写：' + reference.subject + ' ｜ ');
        credit.append(
          sourceLink(reference.author, reference.sourceUrl),
          document.createTextNode(' ・ '),
          sourceLink(reference.license, reference.licenseUrl),
          document.createTextNode('（縮小・表示時トリミング）'),
        );
        card.append(credit);
      }
      list.append(card);
    }
  }

  function drawDetails() {
    const recipe = REAL_RECIPES.find((row) => row.id === selected);
    const checked = new Set(Array.isArray(checklist[recipe.id]) ? checklist[recipe.id] : []);
    details.replaceChildren();
    const top = node('div', '', 'nx-grove-line');
    const favourite = button(favourites.has(recipe.id) ? '作りたい ✓' : '＋ 作りたい', () => {
      if (favourites.has(recipe.id)) favourites.delete(recipe.id);
      else favourites.add(recipe.id);
      persist();
      drawList();
      drawDetails();
    });
    favourite.setAttribute('aria-pressed', String(favourites.has(recipe.id)));
    top.append(
      node('h3', recipe.name),
      favourite,
      button('一覧へ戻る', () => list.scrollIntoView({ block: 'start' })),
    );
    details.append(
      top,
      sourceLink('写真・詳しい作り方（' + recipe.publisher + '）', recipe.sourceUrl),
    );
    details.append(node('p', recipe.yield + ' ｜ ' + recipe.equipment.join('・')));
    if (recipe.timeNote) details.append(node('small', recipe.timeNote));
    details.append(node('h3', '現実の食材・調味料'));
    const progress = node('p');
    progress.setAttribute('role', 'status');
    function updateProgress() {
      const result = realRecipeProgress(recipe, [...checked]);
      progress.textContent =
        '手持ち確認 ' +
        result.checkedCount +
        '/' +
        result.requiredCount +
        ' 件（必須・下処理）' +
        (result.ready ? ' ・ 準備OK（自己申告）' : '');
    }
    details.append(
      progress,
      node('small', '現実に必要量を持っている材料へチェック。森での獲得数とは別です。'),
    );
    for (const [id, amount, requirement, , note] of recipe.ingredients) {
      const ingredient = RECIPE_INGREDIENTS[id];
      const row = node('label', '', 'nx-kitchen-ingredient');
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = checked.has(id);
      check.addEventListener('change', () => {
        if (check.checked) checked.add(id);
        else checked.delete(id);
        checklist[recipe.id] = [...checked];
        persist();
        updateProgress();
        // A single physical ingredient may appear in two roles (e.g. salt).
        for (const other of details.querySelectorAll('input[data-ingredient]'))
          if (other.dataset.ingredient === id) other.checked = check.checked;
      });
      check.dataset.ingredient = id;
      const requirementLabel = {
        required: '必須',
        preparation: '下処理',
        optional: 'お好み',
        alternative: '選択材料',
      }[requirement];
      const info = withMaterialIcon(
        node('span', ingredient.name + ' ' + amount + ' ｜ ' + requirementLabel),
        ingredient.gameMaterialId,
      );
      if (note) info.append(node('small', note));
      const stock = ingredient.gameMaterialId
        ? '森：' + (state.inventory[ingredient.gameMaterialId] ?? 0) + '個（対応素材）'
        : '森：対応素材なし';
      row.append(check, info, node('small', stock));
      details.append(row);
    }
    for (const rule of Object.values(recipe.alternatives)) {
      details.append(
        node(
          'small',
          '選択材料：' +
            rule.options
              .map((option) => option.map((id) => RECIPE_INGREDIENTS[id].name).join('＋'))
              .join(' または '),
        ),
      );
    }
    updateProgress();
    details.append(node('h3', '作り方の概要'), node('p', recipe.summary));
    if (recipe.season) details.append(node('small', recipe.season));
    if (recipe.notes) details.append(node('small', recipe.notes));
    if (recipe.safety) details.append(node('p', recipe.safety, 'nx-kitchen-safety'));
    details.append(node('h3', '森で料理する'));
    if (recipe.gameRecipeId) {
      const rows = recipeChecklist(state, recipe.gameRecipeId);
      details.append(node('small', '森の既存レシピ（分量・食材が原典と異なる場合があります）。'));
      for (const row of rows)
        details.append(
          node(
            'p',
            (row.ready ? '✓ ' : '不足 ') + row.name + ' ｜ ' + row.available + '/' + row.units,
          ),
        );
      details.append(
        button(
          '森でこの料理を完成',
          () => run('cook', { recipeId: recipe.gameRecipeId, flavourId: null }),
          rows.some((row) => !row.ready),
        ),
      );
    } else {
      details.append(
        node('small', 'この実レシピの森版は未登録。現実の買い物・料理チェックは利用できます。'),
      );
    }
    details.append(button('森で素材を探す', () => onView('forest')));
  }

  const filters = node('div', '', 'nx-grove-nav');
  const all = button('すべて（10）', () => setFilter('all'));
  const wanted = button('作りたい', () => setFilter('wanted'));
  function setFilter(next) {
    filter = next;
    all.setAttribute('aria-pressed', String(next === 'all'));
    wanted.setAttribute('aria-pressed', String(next === 'wanted'));
    drawList();
  }
  filters.append(all, wanted);
  const layout = node('div', '', 'nx-kitchen-layout');
  layout.append(list, details);
  root.append(
    node('h2', '森のキッチン'),
    node('p', '森の食材から、現実で食べたい料理へ。'),
    filters,
    layout,
    notice,
  );
  setFilter('all');
  drawDetails();
  return root;
}
