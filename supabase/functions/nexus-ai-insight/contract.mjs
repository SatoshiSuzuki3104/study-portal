// Provider-neutral validation for the first public-observation trial.
const assert = (ok) => {
  if (!ok) throw new Error('Invalid AI contract');
};
const str = (v, max, required = false) =>
  typeof v === 'string' && v.length <= max && (!required || v.trim().length > 0);
const day = (v) =>
  typeof v === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  Number.isFinite(Date.parse(v + 'T00:00:00Z')) &&
  new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v;
export function validateInput(body) {
  assert(
    body &&
      day(body.start) &&
      day(body.end) &&
      body.start <= body.end &&
      str(body.title, 200, true) &&
      str(body.period, 40) &&
      str(body.style, 40),
  );
  assert(Array.isArray(body.series) && body.series.length >= 1 && body.series.length <= 12);
  let count = 0;
  const series = body.series.map((s, i) => {
    assert(
      s &&
        ['primary', 'related'].includes(s.role) &&
        ['OBS', 'ANALYSIS', 'DERIVED', 'CALC', 'FCST'].includes(s.kind),
    );
    assert(
      str(s.name, 200, true) &&
        str(s.unit, 80) &&
        str(s.source, 300, true) &&
        str(s.location, 300, true),
    );
    assert(str(s.model, 160) && str(s.snapshot, 160) && str(s.context, 1000));
    assert(Array.isArray(s.points) && s.points.length > 0);
    const seen = new Set();
    const points = s.points.map((p) => {
      assert(
        Array.isArray(p) &&
          p.length === 2 &&
          day(p[0]) &&
          p[0] >= body.start &&
          p[0] <= body.end &&
          !seen.has(p[0]) &&
          Number.isFinite(p[1]),
      );
      seen.add(p[0]);
      count++;
      return p;
    });
    return {
      id: 'S' + (i + 1),
      role: s.role,
      name: s.name,
      unit: s.unit,
      source: s.source,
      kind: s.kind,
      location: s.location,
      model: s.model,
      snapshot: s.snapshot,
      context: s.context,
      points,
    };
  });
  assert(count <= 300 && series.some((s) => s.role === 'primary'));
  return {
    title: body.title,
    style: body.style,
    period: body.period,
    start: body.start,
    end: body.end,
    series,
  };
}
export function validateOutput(raw, input, profile) {
  assert(
    raw &&
      Object.keys(raw).length === 1 &&
      Array.isArray(raw.sections) &&
      raw.sections.length >= 1 &&
      raw.sections.length <= profile.maxSections,
  );
  const ids = new Set(input.series.map((s) => s.id));
  const kinds = new Set();
  const allowedEmphasis = [
    'important',
    'hypothesis',
    'key_number',
    'verification',
    'cross_domain',
    'underline',
  ];
  let length = 0;
  let last = -1;
  for (const s of raw.sections) {
    const order = profile.order.indexOf(s.kind);
    assert(
      s &&
        Object.keys(s).length === 4 &&
        order > last &&
        !kinds.has(s.kind) &&
        str(s.text, 240, true) &&
        !/[<>\r\n]/.test(s.text),
    );
    last = order;
    kinds.add(s.kind);
    length += s.text.length;
    assert(
      Array.isArray(s.evidenceIds) &&
        s.evidenceIds.length <= 12 &&
        new Set(s.evidenceIds).size === s.evidenceIds.length &&
        s.evidenceIds.every((id) => ids.has(id)),
    );
    if (s.kind === 'fact') assert(s.evidenceIds.length > 0);
    assert(Array.isArray(s.emphasis) && s.emphasis.length <= 3);
    const ranges = [];
    for (const e of s.emphasis) {
      assert(e && Object.keys(e).length === 2 && str(e.phrase, 24, true));
      assert(allowedEmphasis.includes(e.kind));
      const at = s.text.indexOf(e.phrase);
      assert(
        at >= 0 &&
          at === s.text.lastIndexOf(e.phrase) &&
          ranges.every(([a, b]) => at + e.phrase.length <= a || at >= b),
      );
      ranges.push([at, at + e.phrase.length]);
    }
  }
  assert(length <= profile.maxTotalTextChars && profile.required.every((kind) => kinds.has(kind)));
  return raw.sections;
}
export function makeGeminiBody(contract, input) {
  const profile = contract.profiles.world_insight;
  return {
    systemInstruction: {
      parts: [
        {
          text:
            contract.systemPrompt +
            '\n' +
            profile.instruction +
            '\nsection順序: ' +
            profile.order.join(', ') +
            '\n必須: conclusion。根拠IDは入力series.idのみ。',
        },
      ],
    },
    contents: [{ role: 'user', parts: [{ text: JSON.stringify(input) }] }],
    generationConfig: {
      temperature: 0,
      maxOutputTokens: 2048,
      responseMimeType: 'application/json',
      responseJsonSchema: contract.outputSchema,
    },
  };
}
