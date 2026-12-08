/* Exploratory daily spectrum and additive seasonal decomposition. No imputation. */
function createSciencePeriodicAnalysis() {
  const dayMs = 86400000;
  function daily(values) {
    const rows = [...values]
      .map(([date, value]) => {
        const ms =
          typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
            ? Date.parse(date + 'T00:00:00Z')
            : NaN;
        if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== date) {
          throw new RangeError('invalid date');
        }
        return { date, day: ms / dayMs, value };
      })
      .sort((a, b) => a.day - b.day);
    if (rows.some((p, i) => !Number.isFinite(p.value) || (i && p.day !== rows[i - 1].day + 1))) {
      return null;
    }
    return rows;
  }

  function spectrum(values) {
    const rows = daily(values);
    if (!rows) return { status: 'missing_or_nonconsecutive' };
    const n = rows.length;
    if (n < 16 || n > 8192) return { status: 'unsupported_length', n };
    if ((n & (n - 1)) !== 0) return { status: 'power_of_two_required', n };
    const scale = rows.reduce((m, p) => Math.max(m, Math.abs(p.value)), 0) || 1;
    const real = rows.map((p) => p.value / scale);
    const mean = real.reduce((s, v) => s + v, 0) / n;
    for (let i = 0; i < n; i++) real[i] -= mean;
    const energy = real.reduce((s, v) => s + v * v, 0);
    if (!(energy > 0)) return { status: 'constant_series', n };
    const imag = new Array(n).fill(0);
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      while (j & bit) {
        j ^= bit;
        bit >>= 1;
      }
      j ^= bit;
      if (i < j) [real[i], real[j]] = [real[j], real[i]];
    }
    for (let size = 2; size <= n; size *= 2) {
      for (let start = 0; start < n; start += size) {
        for (let k = 0; k < size / 2; k++) {
          const angle = (-2 * Math.PI * k) / size;
          const a = start + k;
          const b = a + size / 2;
          const r = real[b] * Math.cos(angle) - imag[b] * Math.sin(angle);
          const q = real[b] * Math.sin(angle) + imag[b] * Math.cos(angle);
          real[b] = real[a] - r;
          imag[b] = imag[a] - q;
          real[a] += r;
          imag[a] += q;
        }
      }
    }
    const bins = Array.from({ length: n / 2 }, (_, i) => {
      const k = i + 1;
      const weight = k === n / 2 ? 1 : 2;
      return {
        frequency: k / n,
        periodDays: n / k,
        powerFraction: (weight * (real[k] ** 2 + imag[k] ** 2)) / (n * energy),
      };
    });
    return { status: 'descriptive_only', n, resolution: 1 / n, bins };
  }

  function seasonal(values, period) {
    if (!Number.isInteger(period) || period < 2 || period > 366) {
      throw new RangeError('invalid period');
    }
    const rows = daily(values);
    if (!rows) return { status: 'missing_or_nonconsecutive' };
    if (rows.length < 3 * period) return { status: 'insufficient_cycles' };
    const n = rows.length;
    const half = Math.floor(period / 2);
    const trend = new Array(n).fill(null);
    for (let i = half; i < n - half; i++) {
      let sum = 0;
      for (let j = -half; j <= half; j++) {
        const weight = period % 2 === 0 && Math.abs(j) === half ? 0.5 : 1;
        sum += (rows[i + j].value / period) * weight;
      }
      trend[i] = sum;
    }
    const sums = new Array(period).fill(0);
    const counts = new Array(period).fill(0);
    for (let i = 0; i < n; i++) {
      if (trend[i] === null) continue;
      sums[i % period] += rows[i].value - trend[i];
      counts[i % period]++;
    }
    const raw = sums.map((v, i) => v / counts[i]);
    const center = raw.reduce((s, v) => s + v / period, 0);
    const factors = raw.map((v) => v - center);
    const points = rows.map((p, i) => ({
      date: p.date,
      observed: p.value,
      trend: trend[i],
      seasonal: factors[i % period],
      residual: trend[i] === null ? null : p.value - trend[i] - factors[i % period],
    }));
    if (
      points.some(
        (p) =>
          !Number.isFinite(p.seasonal) ||
          (p.trend !== null && (!Number.isFinite(p.trend) || !Number.isFinite(p.residual))),
      )
    ) {
      return { status: 'numeric_overflow' };
    }
    return { status: 'descriptive_only', period, points };
  }
  return { spectrum, seasonal };
}
