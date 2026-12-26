/* Operate on aligned, finite samples; callers decide eligibility and minimum coverage. */
function centerScaledSamples(values) {
  const scale = values.reduce((max, value) => Math.max(max, Math.abs(value)), 0) || 1;
  const origin = values[0];
  // Subtract the common offset before scaling: rounding near 1 can otherwise
  // erase the mean or distort the variance of representably distinct readings.
  const shifted = values.map((value) => {
    const delta = value - origin;
    return Number.isFinite(delta) ? delta / scale : value / scale - origin / scale;
  });
  const mean = shifted.reduce((sum, value) => sum + value, 0) / values.length;
  return shifted.map((value) => value - mean);
}

function sampleDot(a, b) {
  return a.reduce((sum, value, index) => sum + value * b[index], 0);
}

function centeredPearson(a, b) {
  const denom = Math.sqrt(sampleDot(a, a)) * Math.sqrt(sampleDot(b, b));
  return denom > 0 ? Math.max(-1, Math.min(1, sampleDot(a, b) / denom)) : null;
}
