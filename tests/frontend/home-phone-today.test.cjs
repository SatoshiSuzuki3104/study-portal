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

test('traditional calendar matches JST Jan 2, lunar reset and seasonal boundaries', async () => {
  const { calendarFor } = await import('../../frontend/home/today.mjs');
  const jan2 = calendarFor('2027-01-02');
  assert.equal(jan2.solar, '冬至');
  assert.equal(jan2.part, '末候');
  assert.equal(jan2.name, '雪下出麦');
  assert.equal(jan2.reading, 'ゆきくだりてむぎのびる');
  assert.match(jan2.description, /雪の下で麦が芽を出し/);
  assert.equal(jan2.rokuyo, '大安');
  assert.equal(jan2.lunar, '11月25日');
  assert.equal(jan2.zodiac, '辛巳');
  assert.equal(jan2.choku, '執');
  assert.equal(jan2.mansion, '柳宿');
  assert.equal(jan2.moon, '月齢 24.1');
  assert.ok(jan2.customs.includes('巳の日'));
  assert.ok(jan2.customs.includes('天恩日'));
  assert.ok(jan2.observances[0].includes('書き初め'));
  assert.equal(calendarFor('2027-01-04').name, '雪下出麦');
  assert.equal(calendarFor('2027-01-05').name, '芹乃栄');
  assert.equal(calendarFor('2027-02-06').lunar, '12月30日');
  assert.equal(calendarFor('2027-02-07').lunar, '1月1日');
  assert.equal(calendarFor('2027-02-07').rokuyo, '先勝');
  assert.equal(calendarFor('2027-02-07').moon, '新月 · 月齢 0.5');
  assert.equal(calendarFor('2027-01-22').moon.split(' · ')[0], '満月');
  assert.equal(calendarFor('2026-08-07').solar, '立秋');
  assert.equal(calendarFor('2027-08-07').solar, '大暑');
  assert.equal(calendarFor('2027-08-08').solar, '立秋');
  assert.equal(calendarFor('2028-01-01'), null);
  assert.equal(calendarFor('2027-02-30'), null);
});

test('each supported date has correct coverage and every year has all 72 seasonal names', async () => {
  const { calendarFor } = await import('../../frontend/home/today.mjs');
  for (const year of [2026, 2027]) {
    const names = new Set();
    const solar = new Set();
    for (let stamp = Date.UTC(year, 0, 1); stamp < Date.UTC(year + 1, 0, 1); stamp += 86400000) {
      const date = new Date(stamp).toISOString().slice(0, 10);
      const entry = calendarFor(date);
      assert.ok(entry?.reading && entry.description, date);
      names.add(entry.name);
      solar.add(entry.solar);
      assert.match(entry.lunar, /^(1[0-2]|[1-9])月(30|[12][0-9]|[1-9])日$/);
      assert.match(entry.moon, /月齢 \d{1,2}\.\d$/);
    }
    assert.equal(names.size, 72);
    assert.equal(solar.size, 24);
  }
});

test('every seasonal term has one distinct local generated thumbnail', async () => {
  const { calendarFor, seasonArtFor } = await import('../../frontend/home/today.mjs');
  const { readFileSync } = require('node:fs');
  const { resolve } = require('node:path');
  const files = new Set();
  for (let day = Date.UTC(2027, 0, 1); day < Date.UTC(2028, 0, 1); day += 86400000) {
    const date = new Date(day).toISOString().slice(0, 10);
    const path = seasonArtFor(calendarFor(date).name);
    assert.match(path, /^assets\/home-koyomi\/season-\d\d\.webp$/);
    if (files.has(path)) continue;
    files.add(path);
    const data = readFileSync(resolve(__dirname, '../..', path));
    assert.equal(data.subarray(0, 4).toString(), 'RIFF');
    assert.equal(data.subarray(8, 12).toString(), 'WEBP');
  }
  assert.equal(files.size, 72);
  assert.equal(seasonArtFor('雪下出麦'), 'assets/home-koyomi/season-00.webp');
  assert.equal(seasonArtFor('芹乃栄'), 'assets/home-koyomi/season-01.webp');
  assert.equal(seasonArtFor('unknown'), null);
});

test('expandable calendar guide covers every supported daily value without additional data', async () => {
  const { calendarFor, calendarDetailsFor } = await import('../../frontend/home/today.mjs');
  const first = calendarDetailsFor(calendarFor('2027-01-01'));
  assert.equal(first.length, 9);
  assert.equal(first[0].entries[0].value, '仏滅');
  assert.equal(first[2].entries[0].reading, 'かのえたつ');
  assert.equal(first[4].entries[0].reading, 'きしゅく');
  assert.equal(first[5].entries[0].reading, 'むつき・ひのとひつじ');
  assert.equal(first[6].entries[0].value, '23.1');
  assert.equal(first[8].entries[0].value, '三が日');
  for (let stamp = Date.UTC(2026, 0, 1); stamp < Date.UTC(2028, 0, 1); stamp += 86400000) {
    const date = new Date(stamp).toISOString().slice(0, 10);
    const calendar = calendarFor(date);
    const cards = calendarDetailsFor(calendar);
    assert.equal(
      cards.length,
      7 + Number(Boolean(calendar.customs.length)) + Number(Boolean(calendar.observances.length)),
    );
    const entries = cards.flatMap((card) => {
      assert.ok(card.label && card.icon, date);
      return card.entries;
    });
    for (const item of entries) {
      assert.ok(item.value && item.description, date);
      assert.ok(!String(item.reading).includes('undefined'), date);
    }
    for (const value of [
      ...calendar.customs,
      ...calendar.observances.flatMap((value) => value.split('・')),
    ]) {
      assert.ok(
        entries.some((entry) => entry.value === value),
        date + ': ' + value,
      );
    }
  }
});

test('the 2027 edition covers exactly 365 dates with three editorial entries and valid local artwork', async () => {
  const { annualEventsFor, eventDatePresentation } = await import('../../frontend/home/today.mjs');
  const { DAILY_EVENTS, EVENT_THEMES } = await import('../../frontend/home/today-events.mjs');
  const fs = require('node:fs');
  const path = require('node:path');
  assert.equal(Object.keys(DAILY_EVENTS).length, 365);
  const themes = new Set();
  let count = 0;
  for (let stamp = Date.UTC(2027, 0, 1); stamp < Date.UTC(2028, 0, 1); stamp += 86400000) {
    const date = new Date(stamp).toISOString().slice(0, 10);
    const entries = annualEventsFor(date);
    assert.equal(entries?.length, 3, date);
    assert.equal(new Set(entries.map(([title]) => title)).size, 3, date);
    for (const [title, description, tile] of entries) {
      assert.ok(title.length > 0 && description.length > 0, date);
      assert.ok(Number.isInteger(tile) && EVENT_THEMES[tile], date);
      themes.add(tile);
      count += 1;
    }
  }
  assert.equal(count, 1095);
  assert.equal(EVENT_THEMES.length, 32);
  assert.equal(themes.size, 32);
  for (const index of [0, 1]) {
    const asset = fs.readFileSync(
      path.resolve(__dirname, '../../assets/home-koyomi/event-atlas-' + index + '.webp'),
    );
    assert.equal(asset.subarray(0, 4).toString(), 'RIFF');
    assert.equal(asset.subarray(8, 12).toString(), 'WEBP');
    assert.ok(asset.length < 350000);
  }
  assert.deepEqual(
    annualEventsFor('2027-01-02').map(([title]) => title),
    ['書き初め', '初夢', 'お正月の遊び'],
  );
  assert.equal(annualEventsFor('2027-02-29'), null);
  assert.equal(annualEventsFor('2028-01-01'), null);
  assert.deepEqual(eventDatePresentation('2027-01-02'), { weekday: 6, text: '1月2日 土曜日' });
  assert.deepEqual(eventDatePresentation('2027-01-03'), { weekday: 0, text: '1月3日 日曜日' });
});
