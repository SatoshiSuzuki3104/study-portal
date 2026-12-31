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
