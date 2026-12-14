// EX09: use the existing validated capacity model, not a second calculation.
import { capacityForecast } from './system-monitor.mjs';

function capacityDisplay(context) {
  const unavailable = { status: 'unavailable', text: '上限到達予測：利用不可' };
  if (
    context?.authorized !== true ||
    context.capacity?.limit?.basis !== 'verified-billing-quota' ||
    context.capacity?.sameBillingPeriod !== true
  ) {
    return unavailable;
  }
  const result = capacityForecast(
    context.capacity.samples,
    context.capacity.limit,
    context.scope,
    context.now,
    context.maxAgeMs,
  );
  if (result.status !== 'estimated') return unavailable;
  const eta =
    result.daysRemaining === null
      ? '増加なし・到達日未推定'
      : result.alreadyAtLimit
        ? '上限到達済み'
        : '約' + Math.ceil(result.daysRemaining) + '日';
  return {
    status: 'estimated',
    text: '上限到達予測：' + eta + '（単純外挿・保証なし）',
    used: result.latestBytes,
    limit: result.limitBytes,
    bytesPerDay: result.bytesPerDay,
    sampleCount: result.sampleCount,
    asOf: result.asOf,
  };
}

export { capacityDisplay };
