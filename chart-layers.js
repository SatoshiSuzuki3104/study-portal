/* Supplemental SVG geometry. The callers supply projected points and eligibility. */
(() => {
  function lineLayers(put, series, { fill = false } = {}) {
    let hasGap = false;
    for (const { points, canBridge } of series) {
      if (!canBridge) continue;
      let path = '';
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        if (b.step - a.step > 1 && b.x > a.x && canBridge(a.step, b.step)) {
          path += `M${a.x} ${a.y}L${b.x} ${b.y}`;
        }
      }
      if (path) {
        hasGap = true;
        put('path', {
          d: path,
          class: 'nexus-chart-missing',
          'aria-hidden': 'true',
          'pointer-events': 'none',
        });
      }
    }
    if (fill && series.length > 1) {
      const paths = fillBetween(series);
      for (const [color, d] of paths) {
        put('path', {
          d,
          fill: color,
          class: 'nexus-chart-between',
          'aria-hidden': 'true',
          'pointer-events': 'none',
        });
      }
    }
    return hasGap;
  }

  function fillBetween(series) {
    const indexed = series.map(({ color, points }) => ({
      color,
      steps: new Map(points.map((p) => [p.step, p])),
    }));
    const paths = new Map();
    for (const [step, first] of indexed[0].steps) {
      const last = indexed[0].steps.get(step + 1);
      if (!last || last.x <= first.x) continue;
      const lines = [];
      for (const { color, steps } of indexed) {
        const a = steps.get(step);
        const b = steps.get(step + 1);
        if (!a || !b || a.x !== first.x || b.x !== last.x) break;
        lines.push({ color, a: a.y, dy: b.y - a.y });
      }
      if (lines.length !== series.length) continue;
      const breaks = new Set([0, 1]);
      for (let i = 0; i < lines.length; i++) {
        for (let j = i + 1; j < lines.length; j++) {
          const t = (lines[j].a - lines[i].a) / (lines[i].dy - lines[j].dy);
          if (t > 0 && t < 1) breaks.add(t);
        }
      }
      const cuts = [...breaks].sort((a, b) => a - b);
      const y = (line, t) => line.a + line.dy * t;
      const x = (t) => first.x + (last.x - first.x) * t;
      // With one band or no crossings there is no subdivision to coalesce.
      let active = lines.length > 2 && cuts.length > 2 ? new Map() : null;
      const emit = (upper, lower, start, end) => {
        const polygon = `M${x(start)} ${y(upper, start)}L${x(end)} ${y(upper, end)}L${x(end)} ${y(lower, end)}L${x(start)} ${y(lower, start)}Z`;
        paths.set(upper.color, (paths.get(upper.color) || '') + polygon);
      };
      for (let i = 1; i < cuts.length; i++) {
        const a = cuts[i - 1];
        const b = cuts[i];
        const mid = (a + b) / 2;
        lines.sort((upper, lower) => y(upper, mid) - y(lower, mid));
        const next = active && new Map();
        for (let j = 1; j < lines.length; j++) {
          const upper = lines[j - 1];
          const lower = lines[j];
          if (y(lower, mid) - y(upper, mid) < 1e-8) continue;
          if (next) {
            const previous = active.get(upper);
            next.set(upper, { lower, start: previous?.lower === lower ? previous.start : a });
          } else {
            emit(upper, lower, a, b);
          }
        }
        if (active) {
          for (const [upper, band] of active)
            if (next.get(upper)?.lower !== band.lower) emit(upper, band.lower, band.start, a);
          active = next;
        }
      }
      if (active) for (const [upper, band] of active) emit(upper, band.lower, band.start, 1);
    }
    return paths;
  }

  globalThis.nexusChartLayers = lineLayers;
})();
