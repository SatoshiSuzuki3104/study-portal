import { REFERENCE_PHOTOS } from './grove-real-recipes.mjs';
import { FANTASY_RECIPES, FANTASY_FLAVOURS, GAME_RECIPES } from './grove-cuisine-catalog.mjs';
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
import { gameRecipeArtFor, recipeArtFor, renderRecipeImage } from './grove-recipe-art.mjs';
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

// Keep the game IDs and real-world checklist data separate while projecting all
// three collections through the same recipe browser.
const gameById = new Map(GAME_RECIPES.map((recipe) => [recipe.id, recipe]));
const fantasyCards = FANTASY_RECIPES.map((recipe) => ({
  id: recipe.id,
  name: recipe.name,
  series: ['fantasy'],
  yield: recipe.servings + '人分（ゲーム内）',
  ingredients: recipe.ingredients.map((row) => [row.materialId]),
  gameRecipeId: recipe.id,
}));

export function cuisineCards(view) {
  if (view === 'fantasy-cuisine') return fantasyCards;
  return KITCHEN_RECIPES.filter((recipe) =>
    view === 'cuisine'
      ? recipeArtFor(recipe.id)?.generated
      : recipe.sourceUrl && !recipeArtFor(recipe.id)?.generated,
  );
}

export function kitchenPanel({
  state,
  demo,
  run,
  onView,
  node,
  button,
  timeLabel,
  view = 'kitchen',
}) {
  const root = node('section', '', 'nx-grove-card nx-kitchen');
  const fantasy = view === 'fantasy-cuisine';
  const generated = view === 'cuisine';
  const gameMode = generated || fantasy;
  const preferences = loadPreferences(state.scope, demo);
  const validIds = new Set([...KITCHEN_RECIPES, ...fantasyCards].map((recipe) => recipe.id));
  const recipes = cuisineCards(view);
  const ids = new Set(recipes.map((recipe) => recipe.id));
  const matching = (options) => filterKitchenRecipes(options, recipes);
  const seriesRows = fantasy ? [['fantasy', '幻想料理']] : KITCHEN_SERIES;
  const lookupRows = fantasy
    ? FANTASY_FLAVOURS.map((row) => ({
        key: row.materialId,
        name: row.name,
        group: 'fantasy',
        gameMaterialId: row.materialId,
      }))
    : KITCHEN_LOOKUP;
  const groups = fantasy ? [['fantasy', '幻想素材']] : KITCHEN_INGREDIENT_GROUPS;
  const lookup = lookupRows.filter((row) => matching({ ingredient: row.key }).length);
  const artFor = (recipe) =>
    fantasy ? gameRecipeArtFor(recipe.gameRecipeId) : recipeArtFor(recipe.id);
  const selectionKey = fantasy ? 'selectedFantasy' : generated ? 'selectedAI' : 'selected';
  const gameRows = new Map(
    recipes
      .filter((row) => row.gameRecipeId)
      .map((row) => [row.id, recipeChecklist(state, row.gameRecipeId)]),
  );
  const isReady = (recipe) =>
    gameRows.has(recipe.id) && gameRows.get(recipe.id).every((row) => row.ready);
  let selected = ids.has(preferences[selectionKey]) ? preferences[selectionKey] : recipes[0]?.id;
  const favourites = new Set(
    Array.isArray(preferences.favourites)
      ? preferences.favourites.filter((id) => validIds.has(id))
      : [],
  );
  const checklist =
    preferences.checklist &&
    typeof preferences.checklist === 'object' &&
    !Array.isArray(preferences.checklist)
      ? preferences.checklist
      : {};
  let listMode = 'all';
  let series = '';
  let ingredient = '';
  let page = 0;
  const pageSize = 18;
  const result = node('p', '', 'nx-kitchen-results');
  result.setAttribute('role', 'status');
  const homeIds = KITCHEN_RECIPES.filter(
    (row) => row.sourceUrl && !recipeArtFor(row.id)?.generated,
  ).map((row) => row.id);
  const collectionIds = new Set(
    recipes.filter((row) => row.gameRecipeId).map((row) => row.gameRecipeId),
  );
  const collected = [...collectionIds].filter((id) =>
    Object.hasOwn(state.recipeDiscoveries, id),
  ).length;
  const diarySummary = node('p', '料理写真登録・AI評価の進捗を読み込み中', 'nx-kitchen-results');
  diarySummary.setAttribute('role', 'status');
  const pages = node('div', '', 'nx-grove-line nx-kitchen-pages');
  const list = node('div', '', 'nx-kitchen-grid');
  const details = node('div', '', 'nx-kitchen-detail');
  const notice = node(
    'small',
    demo
      ? '試遊：作りたい・手持ちチェックは試遊用です。'
      : fantasy
        ? '作りたいはこの端末内のみ保存。'
        : '作りたい・手持ちチェックはこの端末内のみ保存。',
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
    return matching({
      series,
      ingredient,
      wanted: listMode === 'wanted' ? favourites : null,
    }).filter((recipe) => listMode !== 'ready' || isReady(recipe));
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
      card.dataset.recipeId = recipe.id;
      if (recipe.gameRecipeId) card.dataset.gameRecipeId = recipe.gameRecipeId;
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
      const art = renderRecipeImage(artFor(recipe), recipe.name);
      visual.append(art ?? node('span', '写真未収録', 'nx-kitchen-no-photo'));
      if (active) visual.append(node('span', '✓ 選択中', 'nx-kitchen-selected'));
      const tags = recipe.series
        .slice(0, 2)
        .map((key) => seriesRows.find(([id]) => id === key)?.[1] ?? key);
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
      if (gameMode && gameRows.has(recipe.id)) {
        const missing = gameRows.get(recipe.id).filter((row) => !row.ready).length;
        choose.append(
          node(
            'strong',
            missing ? '材料不足 ' + missing + '種' : '✓ 作成可能',
            missing ? 'nx-short' : 'nx-ready',
          ),
        );
      }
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
      diarySummary.hidden = true;
      details.append(node('p', '料理を選択すると詳細が表示されます。'));
      return;
    }
    diarySummary.hidden = !homeIds.includes(recipe.id);
    const top = node('div', '', 'nx-grove-line');
    const favourite = button(favourites.has(recipe.id) ? '作りたい ✓' : '＋ 作りたい', () => {
      if (favourites.has(recipe.id)) favourites.delete(recipe.id);
      else favourites.add(recipe.id);
      persist();
      refresh();
    });
    favourite.setAttribute('aria-pressed', String(favourites.has(recipe.id)));
    top.append(
      favourite,
      button('一覧へ戻る', () => list.scrollIntoView({ block: 'start' })),
    );
    details.append(node('h3', recipe.name));
    const game = gameById.get(recipe.gameRecipeId);
    if (gameMode && game) {
      details.append(gameMetadata(game));
    }
    const art = artFor(recipe);
    const image = renderRecipeImage(art, recipe.name);
    if (image) {
      image.classList.add('nx-recipe-preview');
      details.append(image);
    }
    if (art?.generated)
      details.append(node('small', '創作料理の完成イメージ（実際の調理結果ではありません）'));
    if (gameMode && game) {
      drawGameDetails(details, game, true);
      if (!fantasy) {
        const real = node('details', '', 'nx-kitchen-real-check');
        real.append(node('summary', '現実の材料・作り方・手持ちチェック（ゲームとは別）'));
        drawRealDetails(real, recipe);
        details.append(real);
      }
    } else {
      drawRealDetails(details, recipe);
      if (game) {
        details.append(node('h3', '森で料理する（ゲーム内）'), gameMetadata(game));
        details.append(node('small', '森の既存レシピ（分量・食材が原典と異なる場合があります）。'));
        drawGameDetails(details, game, false);
      } else {
        details.append(
          node('small', 'この実レシピの森版は未登録。現実の買い物・料理チェックは利用できます。'),
        );
      }
    }
    if (homeIds.includes(recipe.id)) {
      details.append(
        kitchenDiary({
          scope: state.scope,
          demo,
          recipe,
          recipeIds: homeIds,
          node,
          button,
          summary: diarySummary,
        }),
      );
    }
    top.append(button('森で素材を探す', () => onView('forest')));
    details.append(top);
  }

  function gameMetadata(game) {
    return node(
      'p',
      game.category +
        ' ・ ' +
        (state.recipeDiscoveries[game.id] ? '発見済み' : '未発見') +
        ' ・ 調理 ' +
        state.meals.filter((meal) => meal.recipeId === game.id).length +
        '回',
    );
  }

  function drawGameDetails(target, game, primary) {
    const rows = recipeChecklist(state, game.id);
    const missing = rows.filter((row) => !row.ready).length;
    const stock = node('div', '', 'nx-stock nx-kitchen-materials');
    for (const row of rows) {
      const tile = node('div', '', 'nx-grove-ingredient');
      tile.append(
        withMaterialIcon(node('span', row.name + '　' + row.amount), row.materialId),
        node(
          'strong',
          (row.ready ? '✓ ' : '不足 ') + row.available + ' / ' + row.units,
          row.ready ? 'nx-ready' : 'nx-short',
        ),
      );
      stock.append(tile);
    }
    const steps = node('ol', '', 'nx-kitchen-steps');
    for (const step of game.steps) steps.append(node('li', step));
    target.append(
      node(
        'strong',
        missing ? '材料不足　あと' + missing + '種' : '✓ 作成可能',
        missing ? 'nx-short' : 'nx-ready',
      ),
      node(
        'p',
        (fantasy ? '幻想素材（ゲーム内）' : '材料（' + game.servings + '人分）') +
          '　／　所持数・必要数',
      ),
      stock,
      steps,
    );
    let flair;
    if (primary && !fantasy) {
      flair = node('select');
      flair.setAttribute('aria-label', '幻想の隠し味・装飾（ゲーム内）');
      flair.append(
        new Option('なし', ''),
        ...FANTASY_FLAVOURS.filter((row) => state.inventory[row.materialId] > 0).map(
          (row) => new Option(row.name, row.materialId),
        ),
      );
      target.append(node('small', '幻想の隠し味・装飾（任意）'), flair);
    }
    const cook = button(
      primary ? '料理を完成' : '森でこの料理を完成',
      () => run('cook', { recipeId: game.id, flavourId: flair?.value || null }),
      missing > 0,
    );
    cook.classList.add('nx-kitchen-cook');
    target.append(cook);
  }

  function drawRealDetails(target, recipe) {
    const checked = new Set(Array.isArray(checklist[recipe.id]) ? checklist[recipe.id] : []);
    if (recipe.sourceUrl) {
      target.append(
        sourceLink('原典の完成写真・レシピ（' + recipe.publisher + '）', recipe.sourceUrl),
      );
    } else {
      target.append(node('small', 'NEXUSオリジナルの家庭料理例（分量は目安）'));
    }
    const reference = REFERENCE_PHOTOS[recipe.id];
    if (reference) {
      const credit = node('small', '参考実写：' + reference.subject + ' ｜ ');
      credit.append(
        sourceLink(reference.author, reference.sourceUrl),
        document.createTextNode(' ・ '),
        sourceLink(reference.license, reference.licenseUrl),
        document.createTextNode('（縮小・表示時トリミング）'),
      );
      target.append(credit);
    }
    target.append(
      node('p', [recipe.yield, recipe.method, ...recipe.equipment].filter(Boolean).join(' ｜ ')),
    );
    if (recipe.timeNote) target.append(node('small', recipe.timeNote));
    target.append(node('h3', '現実の食材・調味料'));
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
    target.append(
      progress,
      node('small', '現実に必要量を持っている材料へチェック。森での獲得数とは別です。'),
    );
    const stockGrid = node('div', '', 'nx-stock nx-kitchen-materials');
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
        for (const other of target.querySelectorAll('input[data-ingredient]'))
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
      stockGrid.append(row);
    }
    target.append(stockGrid);
    for (const rule of Object.values(recipe.alternatives)) {
      target.append(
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
    target.append(node('h3', '作り方の概要'), node('p', recipe.summary, 'nx-kitchen-steps'));
    target.append(
      node(
        'small',
        '市販の食用食材を使用してください。森の素材・幻想種は食用の根拠にはなりません。',
      ),
    );
    if (recipe.season) target.append(node('small', recipe.season));
    if (recipe.notes) target.append(node('small', recipe.notes));
    if (recipe.safety) target.append(node('p', recipe.safety, 'nx-kitchen-safety'));
  }

  const filters = node('div', '', 'nx-kitchen-filters');
  const mode = node('div', '', 'nx-grove-nav');
  const all = button('すべて（' + recipes.length + '）', () => setMode('all'));
  const wanted = button('作りたい', () => setMode('wanted'));
  const ready = gameMode
    ? button('作成可能（' + recipes.filter(isReady).length + '）', () => setMode('ready'))
    : null;
  function setMode(next) {
    listMode = next;
    page = 0;
    refresh();
  }
  mode.append(all, wanted);
  if (ready) mode.append(ready);
  const seriesLabel = node('label', '料理シリーズ');
  const seriesSelect = node('select');
  seriesSelect.setAttribute('aria-label', '料理シリーズ');
  seriesSelect.append(new Option('全シリーズ', ''));
  for (const [id, name] of seriesRows) {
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
  for (const [id, name] of groups) {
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
    setMode('all');
  });
  filters.append(mode, seriesLabel, ingredientLabel, reset);
  function refresh() {
    all.setAttribute('aria-pressed', String(listMode === 'all'));
    wanted.setAttribute('aria-pressed', String(listMode === 'wanted'));
    ready?.setAttribute('aria-pressed', String(listMode === 'ready'));
    drawList();
    drawDetails();
  }
  const layout = node('div', '', 'nx-kitchen-layout');
  const browser = node('div', '', 'nx-kitchen-browser');
  browser.append(result, list, pages);
  layout.append(browser, details);
  root.append(
    node('h2', fantasy ? '幻想料理' : generated ? '森の料理' : 'おうちレシピ'),
    node(
      'p',
      fantasy
        ? 'ゲーム内だけの架空料理です。現実の食材・調理とは無関係です。'
        : generated
          ? '森の料理は創作レシピです。画像は創作イメージです。現実の作り方とゲーム内の幻想素材は別です。'
          : '出典と参考写真のあるレシピを食材から探せます。',
    ),
    filters,
    ...(gameMode
      ? [
          node(
            'small',
            (fantasy ? '幻想料理' : '森の料理') +
              'の収集率（森で調理できる料理） ' +
              collected +
              '/' +
              collectionIds.size +
              '（' +
              (collectionIds.size ? Math.floor((100 * collected) / collectionIds.size) : 0) +
              '%）。おうちレシピの写真進捗には含みません。',
          ),
        ]
      : demo
        ? []
        : [diarySummary]),
    layout,
    notice,
  );
  if (gameMode) {
    const recipeIds = new Set(recipes.map((recipe) => recipe.gameRecipeId).filter(Boolean));
    const recent = state.meals
      .filter((meal) => recipeIds.has(meal.recipeId))
      .slice(-5)
      .reverse();
    if (recent.length) {
      const history = node('section', '', 'nx-kitchen-history');
      history.append(node('h3', '最近作った料理'));
      for (const meal of recent) {
        const plate = node('div', '🍳 ' + gameById.get(meal.recipeId).name, 'nx-grove-plate');
        if (meal.fantasyFlavour) {
          plate.classList.add('has-flair');
          plate.append(
            node(
              'span',
              ' ✨ ' +
                (FANTASY_FLAVOURS.find((row) => row.materialId === meal.fantasyFlavour.materialId)
                  ?.name || meal.fantasyFlavour.materialId),
            ),
          );
        }
        history.append(plate, node('small', timeLabel(meal.createdAt)));
      }
      root.append(history);
    }
  }
  const initialPage = recipes.findIndex((recipe) => recipe.id === selected);
  page = Math.floor(Math.max(0, initialPage) / pageSize);
  refresh();
  return root;
}
