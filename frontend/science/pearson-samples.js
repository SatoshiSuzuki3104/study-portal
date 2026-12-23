/* Operate on aligned, finite samples; callers decide eligibility and minimum coverage. */
function centerScaledSamples(values) {
  const scale = values.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  if (!scale) return values;
  const scaled = values.map((value) => value / scale);
  const mean = scaled.reduce((sum, value) => sum + value, 0) / scaled.length;
  return scaled.map((value) => value - mean);
}

function sampleDot(a, b) {
  return a.reduce((sum, value, index) => sum + value * b[index], 0);
}

function centeredPearson(a, b) {
  const denom = Math.sqrt(sampleDot(a, a)) * Math.sqrt(sampleDot(b, b));
  return denom > 0 ? Math.max(-1, Math.min(1, sampleDot(a, b) / denom)) : null;
}
