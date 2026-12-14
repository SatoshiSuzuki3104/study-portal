import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ELECTRIC_ACT_LAW,
  EDITORIAL_LAW,
  EDITORIAL_LESSONS,
  editorialFor,
} from './editorial-data.mjs';
import { ELECTRIC_ACT_LESSONS } from './editorial-electric-act.mjs';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const catalog = read('./articles-technical-standard.json');

test('sixty-two illustrated drafts preserve exact original identity', () => {
  assert.deepEqual(Object.keys(EDITORIAL_LESSONS).sort(), [
    '1',
    '10',
    '11',
    '12',
    '13',
    '14',
    '15',
    '15_2',
    '16',
    '17',
    '18',
    '19',
    '2',
    '20',
    '21',
    '22',
    '23',
    '24',
    '25',
    '26',
    '27',
    '27_2',
    '28',
    '29',
    '3',
    '30',
    '31',
    '32',
    '33',
    '34',
    '35',
    '36',
    '37',
    '38',
    '39',
    '4',
    '40',
    '41',
    '42',
    '43',
    '44',
    '45',
    '46',
    '47',
    '48',
    '49',
    '5',
    '50',
    '51',
    '52',
    '53',
    '54',
    '55',
    '56',
    '57',
    '58',
    '59',
    '6',
    '60',
    '7',
    '8',
    '9',
  ]);
  for (const [number, entry] of Object.entries(EDITORIAL_LESSONS)) {
    const article = catalog.articles.find((lesson) => lesson.number === number);
    assert.equal(editorialFor(EDITORIAL_LAW, article), entry);
    assert.ok(entry.openingQuestion && entry.discovery && entry.narrative && entry.principle);
    assert.ok(entry.diagram.caption);
    assert.ok(entry.diagram.items.length >= 3);
    assert.ok(entry.keywords.every((word) => word.length));
  }
});
test('same number in another law and revised originals never use stale editorial data', () => {
  const article = catalog.articles.find((lesson) => lesson.number === '11');
  assert.equal(editorialFor('339AC0000000170', article), null);
  assert.equal(editorialFor(EDITORIAL_LAW, { ...article, referenceRevision: 'new' }), null);
  assert.equal(editorialFor(EDITORIAL_LAW, { ...article, referenceArticleSha256: 'new' }), null);
  assert.equal(editorialFor(EDITORIAL_LAW, { ...article, number: '999' }), null);
});
test('illustrative Joule heating is normalized and not a statutory limit', () => {
  assert.deepEqual(
    EDITORIAL_LESSONS['14'].diagram.items.map((item) => item[1]),
    [1, 4, 9],
  );
  assert.match(EDITORIAL_LESSONS['14'].diagram.caption, /法定値ではない/);
});
test('article 58 threshold labels match the teaching catalog', () => {
  assert.deepEqual(
    EDITORIAL_LESSONS['58'].diagram.items.map((item) => item[2]),
    ['0.1 MΩ以上', '0.2 MΩ以上', '0.4 MΩ以上'],
  );
  assert.match(EDITORIAL_LESSONS['22'].diagram.caption, /仮定/);
});

test('seventeen curve datasets are finite, ordered and independently reproduce the formulas', () => {
  const formulas = {
    5: (x) => 0.1 / x,
    6: (x) => 1000 / x,
    16: (x) => (Math.PI * x) / 50,
    17: (x) => 10 * Math.log10(100 / x),
    33: (x) => x / 600,
    34: (x) => 50 * x,
    19: (x) => x / 50,
    25: (x) => (x * x) / 4000,
    54: (x) => (55.845 * 3600 * x) / (2 * 96485),
    7: (x) => 10 * x,
    8: (x) => x,
    '27_2': (x) => 20 / x,
    32: (x) => 0.6125 * x * x,
    45: (x) => x * x,
    43: (x) => x / 50,
    51: (x) => 0.30625 * x * x,
    60: (x) => x,
  };
  for (const [number, formula] of Object.entries(formulas)) {
    const { diagram } = EDITORIAL_LESSONS[number];
    assert.equal(diagram.type, 'curve');
    assert.ok(diagram.xLabel && diagram.yLabel);
    let previous = -1;
    for (const [x, y] of diagram.items) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y));
      assert.ok(x > previous && y >= 0);
      assert.ok(Math.abs(y - formula(x)) < 1e-8);
      previous = x;
    }
    assert.match(diagram.caption, /仮定|モデル|近似|算例/);
  }
});

test('restriction diagrams distinguish exceptions and applicability', () => {
  assert.deepEqual(
    EDITORIAL_LESSONS['37'].diagram.items.map((item) => item[0]),
    ['原則', '例外条件1', '例外条件2'],
  );
  assert.match(EDITORIAL_LESSONS['37'].diagram.caption, /論理整理/);
  assert.equal(EDITORIAL_LESSONS['39'].diagram.items[1][1], '道路を含む');
  assert.equal(EDITORIAL_LESSONS['39'].diagram.items[2][1], '道路を除く');
  assert.equal(EDITORIAL_LESSONS['40'].diagram.items[1][0], '本文の除外');
  assert.equal(EDITORIAL_LESSONS['40'].diagram.items[2][0], 'ただし書');
});

test('every existing technical standard lesson has an illustrated draft', () => {
  assert.equal(catalog.articles.length, 62);
  assert.deepEqual(
    Object.keys(EDITORIAL_LESSONS).sort(),
    catalog.articles.map((article) => article.number).sort(),
  );
});

test('monitoring and wiring diagrams preserve clause-specific distinctions', () => {
  assert.equal(EDITORIAL_LESSONS['48'].diagram.items[1][2], '3 m以上');
  assert.equal(EDITORIAL_LESSONS['48'].diagram.items[2][2], '水平3 m以上');
  assert.equal(EDITORIAL_LESSONS['53'].diagram.items[0][1], '帰線：第1項');
  assert.equal(EDITORIAL_LESSONS['53'].diagram.items[2][2], '排流線：第1項');
  assert.equal(EDITORIAL_LESSONS['57'].diagram.items[2][2], '使用禁止');
});

test('all thirty-one electric act lessons bind to their own law and original identity', () => {
  const act = read('./articles.json');
  const manifest = read('./original/' + ELECTRIC_ACT_LAW + '/manifest.json');
  assert.deepEqual(Object.keys(ELECTRIC_ACT_LESSONS), [
    '1',
    '38',
    '39',
    '40',
    '41',
    '42',
    '43',
    '44',
    '45',
    '46',
    '47',
    '48',
    '49',
    '50',
    '51',
    '52',
    '53',
    '54',
    '55',
    '56',
    '57',
    '58',
    '59',
    '60',
    '61',
    '62',
    '63',
    '64',
    '65',
    '66',
    '57_2',
  ]);
  for (const [number, entry] of Object.entries(ELECTRIC_ACT_LESSONS)) {
    const article = act.articles.find((lesson) => lesson.number === number);
    const original = manifest.entries.find(
      (item) =>
        item.number === number && item.tag === 'Article' && item.path.includes('/MainProvision['),
    );
    assert.equal(entry.referenceRevision, manifest.revisionId);
    assert.equal(entry.referenceArticleSha256, original.sha256);
    assert.equal(editorialFor(ELECTRIC_ACT_LAW, article), entry);
    assert.equal(editorialFor(EDITORIAL_LAW, article), null);
    assert.equal(
      editorialFor(ELECTRIC_ACT_LAW, { ...article, referenceArticleSha256: 'changed' }),
      null,
    );
    assert.ok(entry.openingQuestion && entry.discovery && entry.narrative && entry.principle);
    assert.ok(entry.diagram.caption && entry.diagram.items.length === 3);
  }
});
test('identical article numbers resolve to separate law-specific lessons', () => {
  const act = read('./articles.json').articles.find((article) => article.number === '39');
  const standard = catalog.articles.find((article) => article.number === '39');
  assert.equal(editorialFor(ELECTRIC_ACT_LAW, act), ELECTRIC_ACT_LESSONS['39']);
  assert.equal(editorialFor(EDITORIAL_LAW, standard), EDITORIAL_LESSONS['39']);
  assert.equal(editorialFor(ELECTRIC_ACT_LAW, standard), null);
  assert.equal(editorialFor(EDITORIAL_LAW, act), null);
  assert.equal(
    Object.keys(ELECTRIC_ACT_LESSONS).length + Object.keys(EDITORIAL_LESSONS).length,
    93,
  );
});

test('electric act procedures distinguish timing, actors and conditions', () => {
  assert.equal(ELECTRIC_ACT_LESSONS['46'].diagram.items[0][0], '使用開始前');
  assert.equal(ELECTRIC_ACT_LESSONS['48'].diagram.items[1][0], '原則30日');
  assert.equal(ELECTRIC_ACT_LESSONS['53'].diagram.items[1][2], '使用開始後');
  assert.equal(ELECTRIC_ACT_LESSONS['51'].diagram.items[0][1], '設置者');
  assert.equal(ELECTRIC_ACT_LESSONS['54'].diagram.items[2][1], '主務大臣');
});

test('all existing law catalogs have source-bound illustrated drafts', () => {
  const act = read('./articles.json');
  assert.equal(act.articles.length, 31);
  assert.deepEqual(
    Object.keys(ELECTRIC_ACT_LESSONS).sort(),
    act.articles.map((article) => article.number).sort(),
  );
  assert.equal(Object.keys(ELECTRIC_ACT_LESSONS).length + catalog.articles.length, 93);
});

test('land use diagrams distinguish time limits, authority and limited application', () => {
  assert.deepEqual(
    ELECTRIC_ACT_LESSONS['58'].diagram.items.map((item) => item[0]),
    ['15日以内', '6か月', '1年'],
  );
  assert.equal(ELECTRIC_ACT_LESSONS['60'].diagram.items[1][2], '身分証明書');
  assert.equal(ELECTRIC_ACT_LESSONS['63'].diagram.items[1][0], '都道府県知事');
  assert.equal(ELECTRIC_ACT_LESSONS['65'].diagram.items[1][2], '前三項不適用');
  assert.deepEqual(
    ELECTRIC_ACT_LESSONS['66'].diagram.items.map((item) => item[0]),
    ['第61条第3項', '第62条', '第63条'],
  );
});
