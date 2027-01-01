const test = require('node:test');
const assert = require('node:assert/strict');

test('authorized phone import never sums or overwrites manual records', async () => {
  const { parsePhoneFragment, acceptPhoneTotal } =
    await import('../../frontend/home/pedometer.mjs');
  const token = '0'.repeat(32);
  const now = '2026-12-31T12:00:00Z';
  const payload = parsePhoneFragment('#nx-steps-v1=' + token + '/2026-12-31/1000', '2026-12-31');
  assert.throws(() => parsePhoneFragment('#nx-steps-v1=' + token + '/2027-01-01/10', '2026-12-31'));
  assert.throws(() => acceptPhoneTotal({}, payload, null, now));
  const first = acceptPhoneTotal({}, payload, token, now);
  assert.equal(first['2026-12-31'].source, '手入力'); // old version remains readable
  assert.equal(first['2026-12-31'].method, 'phone-v1');
  assert.equal(acceptPhoneTotal(first, payload, token, now), first);
  const next = acceptPhoneTotal(first, { ...payload, steps: 2000 }, token, now);
  assert.equal(next['2026-12-31'].steps, 2000);
  assert.throws(() => acceptPhoneTotal(next, payload, token, now));
  assert.throws(() =>
    acceptPhoneTotal({ '2026-12-31': { steps: 1, source: 'CSV' } }, payload, token, now),
  );
});

test('daily calendar uses JST, year-specific official holidays, and bounded wiki references', async () => {
  const { todayDate, holidayFor, parseDatePage, dateRequest } =
    await import('../../frontend/home/today.mjs');
  assert.equal(todayDate(Date.parse('2026-12-31T15:00:00Z')), '2027-01-01');
  assert.equal(holidayFor('2027-03-22'), '振替休日');
  assert.equal(holidayFor('2028-03-22'), null);
  const sections = parseDatePage(
    '== できごと ==\n* [[1900年]] - 科学の試験。\n* {{unsupported}}\n== 誕生日 ==\n* [[人物]]、研究者\n== 記念日・年中行事 ==\n* 合成記念日です。',
  );
  assert.deepEqual(sections.history, ['1900年 - 科学の試験。']);
  assert.deepEqual(sections.science, sections.history);
  assert.deepEqual(sections.birthdays, ['人物、研究者']);
  assert.deepEqual(sections.anniversaries, ['合成記念日です。']);
  assert.equal(new URL(dateRequest('2027-01-01')).searchParams.get('page'), '1月1日');
});

test('daily selection scans past early unrelated entries, ranks milestones and deduplicates', async () => {
  const { parseDatePage, selectFacts } = await import('../../frontend/home/today.mjs');
  const sections = parseDatePage(
    [
      '== できごと ==',
      '* 100年 - 皇帝が即位した。',
      '* 200年 - 王位継承が行われた。',
      '* 300年 - 教皇が就任した。',
      '* 1801年 - 小惑星ケレスを発見した。',
      '* 1900年 - 発電所が完成した。',
      '* 1900年 - 発電所が完成した。',
      '* 1901年 - {{不明な記述}}',
      '== 誕生日 ==',
      '* 人物、科学者',
      '== 記念日・年中行事 ==',
      '* 元日（元旦）',
      '* 歳旦祭（各社寺）',
      '* 世界環境の日',
    ].join('\n'),
  );
  const facts = selectFacts(sections, '元日');
  assert.deepEqual(
    facts.map((fact) => fact.label),
    ['宇宙・天文', '電気・エネルギー', '自然災害・環境'],
  );
  assert.ok(facts.every((fact) => !fact.text.includes('人物')));
  assert.equal(selectFacts({ history: ['100年 - 皇帝が即位した。'] }).length, 0);
  assert.equal(selectFacts({ history: ['1801年 - 小惑星ケレスを発見した。'] }).length, 1);
});

test('daily topic rules cover the 18 selected subjects and exclude incidental history', async () => {
  const { classifyFact, calendarIcon, holidayFor } = await import('../../frontend/home/today.mjs');
  // Synthetic events for classification, not claims about specific dates.
  const fixtures = [
    ['宇宙・天文', '新しい小惑星が発見された。'],
    ['物理学・化学', '新元素が発見された。'],
    ['生物学・自然科学', '遺伝子の構造を解明した。'],
    ['医学・医療', '新しいワクチンを開発した。'],
    ['電気・エネルギー', '新しい送電方式を開発した。'],
    ['発明・技術革新', '蒸気機関の新型が発明された。'],
    ['建築・土木・インフラ', '新しいトンネルが開通した。'],
    ['コンピューター・AI', '新しい人工知能を開発した。'],
    ['地理・探検・新発見', '探検隊が島を発見した。'],
    ['自然災害・環境', '大規模な地震が発生した。'],
    ['交通・鉄道・航空', '新しい鉄道が開通した。'],
    ['建造物・施設の完成', '博物館が完成した。'],
    ['料理・食文化', '新しい食品が発売された。'],
    ['動物・植物', '鳥類の新種が発見された。'],
    ['祝日・記念日', '国際記念日', 'anniversaries'],
    ['珍事件・面白い雑学', '珍しい現象が発生した。'],
    ['経済・産業', '新通貨が導入された。'],
    ['法律・政治・行政', '新しい法律が施行された。'],
  ];
  for (const [label, value, section] of fixtures)
    assert.equal(classifyFact(value, section)?.label, label, value);
  assert.equal(classifyFact('ある皇帝が即位した。'), null);
  assert.equal(classifyFact('科学技術の展示を見学した。'), null);
  assert.equal(classifyFact('東寺の年中行事が行われた。', 'anniversaries'), null);
  assert.equal(calendarIcon(holidayFor('2027-01-01'), '2027-01-01'), 'newyear');
  assert.equal(calendarIcon(holidayFor('2027-03-22'), '2027-03-22'), 'rest');
  assert.equal(calendarIcon(null, '2027-01-02'), 'rest');
  assert.equal(calendarIcon(null, '2027-01-04'), 'calendar');
});

test('daily shortlist limits overflow and prioritizes multiple subjects', async () => {
  const { selectFacts } = await import('../../frontend/home/today.mjs');
  const history = Array.from({ length: 25 }, (_, i) => `小惑星の候補${i}を発見した。`);
  history.push('新しいワクチンを開発した。', '新しい送電方式を開発した。');
  const facts = selectFacts({ history });
  assert.equal(facts.length, 12);
  assert.ok(facts.slice(0, 4).some((item) => item.label === '医学・医療'));
  assert.ok(facts.slice(0, 4).some((item) => item.label === '電気・エネルギー'));
});
