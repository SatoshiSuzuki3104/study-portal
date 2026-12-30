import { groveStageId } from './grove-ecosystem.mjs';

const sightings = new Map();
// Trial only. No reward, storage or clock-based draw. Coordinates match grove-scene.
const EVENTS = new Map([
  ['ocean', ['tsunami', '津波']],
  ['meadow', ['tornado', '竜巻']],
  ['volcano', ['eruption', '噴火']],
  ['star', ['meteors', '流星群']],
]);
const TIERS = ['COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHIC'];
const LIMITS = [7000, 9400, 9900, 9990, 9999, 10000];

export function trialSighting(stageId, ticket, at, night = false) {
  const [floor, biome, instance] = stageId.split(':');
  if (
    floor !== 'ground' ||
    stageId !== groveStageId(floor, biome, Number(instance)) ||
    !EVENTS.has(biome) ||
    !Number.isInteger(ticket) ||
    ticket < 0 ||
    ticket >= 10000
  )
    throw Error('試遊条件が不正です');
  const [id, name] = EVENTS.get(night && biome === 'meadow' ? 'star' : biome);
  const tier = LIMITS.findIndex((limit) => ticket < limit);
  return Object.freeze({ stageId, id, name, at, tier, rarity: TIERS[tier] });
}

export function trialPlayer(biome, { n, button, oval, line, gradient, star }, night, refresh) {
  if (!EVENTS.has(biome)) return null;
  const stageId = groveStageId('ground', biome);
  const panel = n('div');
  const status = n('p', '自然現象の試遊です。実際の災害情報ではありません。');
  status.setAttribute('role', 'status');
  const key = stageId + (night ? ':night' : ':day');
  let record = sightings.get(key);
  let elapsed = 0,
    last = null,
    active = false;
  const play = button(
    record ? '再鑑賞' : EVENTS.get(night && biome === 'meadow' ? 'star' : biome)[1] + 'を試す',
    () => {
      if (active) return;
      record ??= trialSighting(stageId, Math.floor(Math.random() * 10000), Date.now(), night);
      sightings.set(key, record);
      elapsed = 0;
      last = null;
      active = true;
      play.disabled = true;
      stop.disabled = false;
      play.textContent = '再鑑賞';
      status.textContent =
        record.name +
        ' ・ ' +
        record.rarity +
        ' ・ ' +
        new Date(record.at).toLocaleString('ja-JP') +
        '（この画面のみ・無報酬）';
      refresh();
    },
  );
  function finish() {
    active = false;
    play.disabled = false;
    stop.disabled = true;
  }
  const stop = button('スキップ', () => {
    finish();
    refresh();
  });
  finish();
  panel.append(status, play, stop);
  function update(time, reduced) {
    if (!active) return null;
    if (reduced && last !== null) {
      finish();
      return null;
    }
    elapsed += Math.min(100, Math.max(0, time - (last ?? time)));
    last = time;
    if (elapsed >= 6000) {
      finish();
      return null;
    }
    const p = reduced ? 0.5 : elapsed / 6000;
    return {
      id: record.id,
      p,
      alpha: Math.min(1, p * 6, (1 - p) * 6),
      count: 20 + 4 * record.tier,
    };
  }
  function paint(ctx, { id, p, alpha, count }) {
    ctx.save();
    ctx.globalAlpha = alpha;
    if (id === 'tsunami') {
      const front = waveFront(p);
      for (let layer = 0; layer < 3; layer++) {
        const x = front - layer * 92;
        const y = 278 + layer * 68;
        ctx.beginPath();
        ctx.moveTo(-600, 830);
        ctx.lineTo(-600, y + 220);
        ctx.bezierCurveTo(x - 260, y + 220, x - 160, y - 140, x + 72, y + 18);
        ctx.bezierCurveTo(x - 65, y - 12, x - 65, y + 220, x + 230, 830);
        ctx.fillStyle = gradient(ctx, 0, y, 800, ['#bafcffdc', '#1584acc9', '#063765ab']);
        ctx.fill();
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#ecffffad';
        ctx.stroke();
      }
      for (let i = 0; i < count; i++) {
        const age = (i * 0.618 + p * 5) % 1;
        oval(
          ctx,
          front + 60 + age * 145,
          300 + age * age * 230 - age * (180 + (i % 6) * 26),
          3 + (i % 5),
          3,
          '#efffffcd',
        );
      }
    } else if (id === 'tornado') {
      for (let i = 0; i < count; i++) {
        const h = i / count,
          r = 16 + 202 * h * h,
          a = 28 * h - p * 34;
        const x = 260 + p * 680 + Math.sin(6 * h + p * 9) * 42;
        const y = 695 - 590 * h;
        oval(ctx, x, y, r, 18 + h * 24, '#35466058', -0.08);
        line(
          ctx,
          '#e8eee9bc',
          3,
          x + r * Math.cos(a),
          y + 14 * Math.sin(a),
          x + r * Math.cos(a + 0.7),
          y + 14 * Math.sin(a + 0.7),
        );
      }
    } else if (id === 'eruption') {
      for (let i = 0; i < count; i++) {
        const age = (p * 2.5 + i * 0.618) % 1;
        const dx = (i % 2 ? 1 : -1) * (52 + i * 11);
        oval(
          ctx,
          600 + dx * age * 0.48,
          540 - 510 * age,
          22 + age * 60,
          25 + age * 35,
          '#482f3950',
        );
        const x = 600 + dx * age,
          y = 580 - (1380 + (i % 7) * 100) * age + 1770 * age * age;
        oval(ctx, x, y, 10, 14, '#f44819be');
        oval(ctx, x, y, 5, 7, '#fff4a1');
      }
    } else {
      for (let i = 0; i < count; i++) {
        const age = (p * 2 + i * 0.618) % 1;
        const x = ((i * 373) % 1550) - 410 * age,
          y = age * age * 500 - (i % 4) * 48;
        ctx.globalAlpha = alpha * Math.sin(age * Math.PI);
        line(ctx, '#8cd5ff8a', 5, x + 86, y - 190 * age, x, y);
        line(ctx, '#fffbdc', 2, x + 45, y - 100 * age, x, y);
        star(ctx, x, y, 4 + (i % 4), '#fffcec');
      }
    }
    ctx.restore();
  }
  return {
    panel,
    update,
    paint,
    treeTilt,
    get active() {
      return active;
    },
  };
}
function waveFront(p) {
  return 2300 * p - 450;
}
export function treeTilt(effect, x) {
  if (effect?.id === 'tsunami')
    return effect.alpha * 1.19 * Math.exp(-(((waveFront(effect.p) - x) / 290) ** 2));
  if (effect?.id === 'tornado')
    return (
      effect.alpha *
      0.32 *
      Math.sin(effect.p * 24) *
      Math.exp(-(((260 + effect.p * 680 - x) / 210) ** 2))
    );
  return 0;
}
