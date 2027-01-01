import { REFERENCE_PHOTOS } from './grove-real-recipes.mjs';
import {
  KITCHEN_RECIPES,
  KITCHEN_INGREDIENTS,
  KITCHEN_SERIES,
  KITCHEN_INGREDIENT_GROUPS,
  KITCHEN_LOOKUP,
  kitchenIngredientKey,
  filterKitchenRecipes,
} from './grove-kitchen-catalog.mjs';
import { recipeChecklist } from './grove-ecosystem.mjs';
import { withMaterialIcon } from './grove-material-icons.mjs';
import { recipeArtFor, renderRecipeImage } from './grove-recipe-art.mjs';
import { kitchenDiary } from './grove-kitchen-diary.mjs';

// This list records user intentions only. No game reward, inventory, event or
// learning record is changed by a real-world checkbox or favourite.
const groupIcons = {
  fruit: '🍎',
  nut: '🌰',
  mushroom: '🍄',
  mountain: '🌿',
  spice: '🌿',
  sap: '🍯',
  fish: '🐟',
  animal: '🥩',
  grain: '🌾',
  vegetable: '🥬',
  other: '🧂',
};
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

export function kitchenPanel({ state, demo, run, onView, node, button, generated = false }) {
  const root = node('section', '', 'nx-grove-card nx-kitchen');
  const preferences = loadPreferences(state.scope, demo);
  const valid = (id) => KITCHEN_RECIPES.some((recipe) => recipe.id === id);
  const recipes = KITCHEN_RECIPES.filter((recipe) =>
    generated
      ? recipeArtFor(recipe.id)?.generated
      : recipe.sourceUrl && !recipeArtFor(recipe.id)?.generated,
  );
  const ids = new Set(recipes.map((recipe) => recipe.id));
  const matching = (options) => filterKitchenRecipes(options).filter((row) => ids.has(row.id));
  const lookup = KITCHEN_LOOKUP.filter((row) => matching({ ingredient: row.key }).length);
  const selectionKey = generated ? 'selectedAI' : 'selected';
  let selected = ids.has(preferences[selectionKey]) ? preferences[selectionKey] : recipes[0].id;
  const favourites = new Set(
    Array.isArray(preferences.favourites) ? preferences.favourites.filter(valid) : [],
  );
  const checklist =
    preferences.checklist &&
    typeof preferences.checklist === 'object' &&
    !Array.isArray(preferences.checklist)
      ? preferences.checklist
      : {};
  let wantedOnly = false;
  let series = '';
  let ingredient = '';
  let page = 0;
  const pageSize = 18;
  const result = node('p', '', 'nx-kitchen-results');
  result.setAttribute('role', 'status');
  const homeIds = KITCHEN_RECIPES.filter(
    (row) => row.sourceUrl && !recipeArtFor(row.id)?.generated,
  ).map((row) => row.id);
  const forestIds = new Set(
    KITCHEN_RECIPES.filter((row) => row.gameRecipeId && recipeArtFor(row.id)?.generated).map(
      (row) => row.gameRecipeId,
    ),
  );
  const collected = [...forestIds].filter((id) =>
    Object.hasOwn(state.recipeDiscoveries, id),
  ).length;
  const diarySummary = node('p', '料理写真登録・AI評価の進捗を読み込み中', 'nx-kitchen-results');
  diarySummary.setAttribute('role', 'status');
  const pages = node('div', '', 'nx-grove-line nx-kitchen-pages');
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
        ...preferences,
        [selectionKey]: selected,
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

  function filteredRecipes() {
    return matching({ series, ingredient, wanted: wantedOnly ? favourites : null });
  }

  function drawList() {
    list.replaceChildren();
    pages.replaceChildren();
    const rows = filteredRecipes();
    page = Math.max(0, Math.min(page, Math.ceil(rows.length / pageSize) - 1));
    const visibleRows = rows.slice(page * pageSize, (page + 1) * pageSize);
    result.textContent =
      rows.length +
      '件' +
      (rows.length
        ? ' ｜ ' + (page + 1) + ' / ' + Math.ceil(rows.length / pageSize) + 'ページ'
        : '');
    if (!rows.length) {
      list.append(node('p', '条件に合う料理はありません。絞り込みを変更してください。'));
      return;
    }
    if (!visibleRows.some((recipe) => recipe.id === selected)) {
      selected = visibleRows[0].id;
      persist();
    }
    for (const recipe of visibleRows) {
      const active = selected === recipe.id;
      const card = node('article', '', 'nx-kitchen-recipe');
      card.classList.toggle('is-selected', active);
      const choose = button('', () => {
        selected = recipe.id;
        persist();
        drawList();
        drawDetails();
        list.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
        if (window.matchMedia('(max-width: 899px)').matches)
          details.scrollIntoView({ block: 'start' });
      });
      choose.className = 'nx-kitchen-select';
      choose.setAttribute('aria-label', recipe.name);
      choose.setAttribute('aria-pressed', String(active));
      const visual = node('span', '', 'nx-kitchen-visual');
      const art = renderRecipeImage(recipeArtFor(recipe.id), recipe.name);
      visual.append(art ?? node('span', '写真未収録', 'nx-kitchen-no-photo'));
      if (active) visual.append(node('span', '✓ 選択中', 'nx-kitchen-selected'));
      const tags = recipe.series
        .slice(0, 2)
        .map((key) => KITCHEN_SERIES.find(([id]) => id === key)[1]);
      choose.append(
        visual,
        node('strong', recipe.name),
        node('small', tags.join(' ・ ')),
        node(
          'small',
          recipe.yield +
            (recipe.minutes == null
              ? ''
              : ' ｜ ' +
                recipe.minutes +
                '分' +
                (recipe.timeComparator === 'greater_than' ? '超' : '')),
        ),
      );
      if (favourites.has(recipe.id)) choose.append(node('small', '★ 作りたい'));
      card.append(choose);
      list.append(card);
    }
    if (rows.length > pageSize) {
      pages.append(
        button(
          '前のページ',
          () => {
            page--;
            refresh();
          },
          page === 0,
        ),
        button(
          '次のページ',
          () => {
            page++;
            refresh();
          },
          (page + 1) * pageSize >= rows.length,
        ),
      );
    }
  }

  function drawDetails() {
    const recipe = filteredRecipes().find((row) => row.id === selected);
    details.replaceChildren();
    if (!recipe) {
      details.append(node('p', '料理を選択すると詳細が表示されます。'));
      return;
    }
    const checked = new Set(Array.isArray(checklist[recipe.id]) ? checklist[recipe.id] : []);
    const top = node('div', '', 'nx-grove-line');
    const favourite = button(favourites.has(recipe.id) ? '作りたい ✓' : '＋ 作りたい', () => {
      if (favourites.has(recipe.id)) favourites.delete(recipe.id);
      else favourites.add(recipe.id);
      persist();
      refresh();
    });
    favourite.setAttribute('aria-pressed', String(favourites.has(recipe.id)));
    top.append(
      node('h3', recipe.name),
      node('strong', '✓ 選択中', 'nx-kitchen-detail-selection'),
      favourite,
      button('一覧へ戻る', () => list.scrollIntoView({ block: 'start' })),
    );
    details.append(top);
    if (recipe.sourceUrl) {
      details.append(
        sourceLink('原典の完成写真・レシピ（' + recipe.publisher + '）', recipe.sourceUrl),
      );
    } else {
      details.append(node('small', 'NEXUSオリジナルの家庭料理例（分量は目安）'));
    }
    const art = recipeArtFor(recipe.id);
    const image = renderRecipeImage(art, recipe.name);
    if (image) {
      image.classList.add('nx-recipe-preview');
      details.append(image);
    }
    if (art?.generated)
      details.append(node('small', '創作料理の完成イメージ（実際の調理結果ではありません）'));
    const reference = REFERENCE_PHOTOS[recipe.id];
    if (reference) {
      const credit = node('small', '参考実写：' + reference.subject + ' ｜ ');
      credit.append(
        sourceLink(reference.author, reference.sourceUrl),
        document.createTextNode(' ・ '),
        sourceLink(reference.license, reference.licenseUrl),
        document.createTextNode('（縮小・表示時トリミング）'),
      );
      details.append(credit);
    }
    details.append(
      node('p', [recipe.yield, recipe.method, ...recipe.equipment].filter(Boolean).join(' ｜ ')),
    );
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
      const ingredient = KITCHEN_INGREDIENTS[id];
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
        id,
      );
      if (!info.querySelector('.nx-material-icon')) {
        const group = lookup.find((item) => item.key === kitchenIngredientKey(id))?.group;
        const icon = node('span', groupIcons[group] ?? '🍴', 'nx-material-icon');
        icon.setAttribute('aria-hidden', 'true');
        info.prepend(icon);
      }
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
              .map((option) => option.map((id) => KITCHEN_INGREDIENTS[id].name).join('＋'))
              .join(' または '),
        ),
      );
    }
    updateProgress();
    details.append(node('h3', '作り方の概要'), node('p', recipe.summary));
    details.append(
      node(
        'small',
        '市販の食用食材を使用してください。森の素材・幻想種は食用の根拠にはなりません。',
      ),
    );
    if (recipe.season) details.append(node('small', recipe.season));
    if (recipe.notes) details.append(node('small', recipe.notes));
    if (recipe.safety) details.append(node('p', recipe.safety, 'nx-kitchen-safety'));
    diarySummary.hidden = !homeIds.includes(recipe.id);
    details.append(
      diarySummary.hidden
        ? node(
            'small',
            '幻想料理の収集率（森で調理できる料理） ' +
              collected +
              '/' +
              forestIds.size +
              '（' +
              (forestIds.size ? Math.floor((100 * collected) / forestIds.size) : 0) +
              '%）。おうちレシピの写真進捗には含みません。',
          )
        : kitchenDiary({
            scope: state.scope,
            demo,
            recipe,
            recipeIds: homeIds,
            node,
            button,
            summary: diarySummary,
          }),
    );
    details.append(node('h3', '森で料理する（ゲーム内・幻想素材を含む）'));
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

  const filters = node('div', '', 'nx-kitchen-filters');
  const mode = node('div', '', 'nx-grove-nav');
  const all = button('すべて（' + recipes.length + '）', () => setWanted(false));
  const wanted = button('作りたい', () => setWanted(true));
  function setWanted(next) {
    wantedOnly = next;
    page = 0;
    refresh();
  }
  mode.append(all, wanted);
  const seriesLabel = node('label', '料理シリーズ');
  const seriesSelect = node('select');
  seriesSelect.setAttribute('aria-label', '料理シリーズ');
  seriesSelect.append(new Option('全シリーズ', ''));
  for (const [id, name] of KITCHEN_SERIES) {
    const count = matching({ series: id }).length;
    if (count) seriesSelect.append(new Option(name + '（' + count + '）', id));
  }
  seriesSelect.addEventListener('change', () => {
    series = seriesSelect.value;
    page = 0;
    refresh();
  });
  seriesLabel.append(seriesSelect);
  const ingredientLabel = node('label', '食材から探す');
  const ingredientSelect = node('select');
  ingredientSelect.setAttribute('aria-label', '食材から探す');
  ingredientSelect.append(new Option('全食材', ''));
  const inStock = lookup.filter(
    (row) => row.gameMaterialId && (state.inventory[row.gameMaterialId] ?? 0) > 0,
  );
  if (inStock.length) {
    const stockGroup = node('optgroup');
    stockGroup.label = '森の手持ち食材';
    for (const row of inStock) {
      stockGroup.append(
        new Option(row.name + '（森：' + state.inventory[row.gameMaterialId] + '個）', row.key),
      );
    }
    ingredientSelect.append(stockGroup);
  }
  const stocked = new Set(inStock.map((row) => row.key));
  for (const [id, name] of KITCHEN_INGREDIENT_GROUPS) {
    const group = node('optgroup');
    group.label = name;
    for (const row of lookup.filter((item) => item.group === id && !stocked.has(item.key))) {
      group.append(new Option(row.name, row.key));
    }
    if (group.children.length) ingredientSelect.append(group);
  }
  ingredientSelect.addEventListener('change', () => {
    ingredient = ingredientSelect.value;
    page = 0;
    refresh();
  });
  ingredientLabel.append(ingredientSelect);
  const reset = button('絞り込み解除', () => {
    series = '';
    ingredient = '';
    seriesSelect.value = '';
    ingredientSelect.value = '';
    setWanted(false);
  });
  filters.append(mode, seriesLabel, ingredientLabel, reset);
  function refresh() {
    all.setAttribute('aria-pressed', String(!wantedOnly));
    wanted.setAttribute('aria-pressed', String(wantedOnly));
    drawList();
    drawDetails();
  }
  const layout = node('div', '', 'nx-kitchen-layout');
  const browser = node('div', '', 'nx-kitchen-browser');
  browser.append(result, list, pages);
  layout.append(browser, details);
  root.append(
    node('h2', generated ? '森の料理のレシピ集' : 'おうちレシピ'),
    node(
      'p',
      generated
        ? '森の料理は創作レシピです。画像は創作イメージです。現実の作り方とゲーム内の幻想素材は別です。'
        : '出典と参考写真のあるレシピを食材から探せます。',
    ),
    filters,
    ...(demo ? [] : [diarySummary]),
    layout,
    notice,
  );
  const initialPage = recipes.findIndex((recipe) => recipe.id === selected);
  page = Math.floor(Math.max(0, initialPage) / pageSize);
  refresh();
  return root;
}
