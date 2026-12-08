/* Record-level inverse patch operations, without DOM or persistence. */
function createStudyRecordPatch(sp40Clone, sp40Map, sp40Eq) {
  const sp40Paths = [
    ['records'],
    ['answers'],
    ['dailyActivity'],
    ['v15', 'sp32', 'meta'],
    ['v15', 'sp32', 'cards'],
    ['paperStudy', 'items'],
    ['paperStudy', 'events'],
    ['practiceStudy', 'items'],
    ['practiceStudy', 'events'],
    ['textStudy', 'items'],
    ['textStudy', 'requests'],
    ['diaryStudy', 'items'],
  ];
  function sp40At(o, path) {
    for (let k of path) o = o?.[k];
    return o;
  }
  function sp40Capture(state) {
    return sp40Paths.map((path) => sp40Clone(sp40Map(sp40At(state, path))));
  }
  function sp40Diff(before, after) {
    let out = [];
    for (let i = 0; i < before.length; i++)
      for (let k of new Set([...Object.keys(before[i]), ...Object.keys(after[i])]))
        if (!sp40Eq(before[i][k], after[i][k]))
          out.push({ path: sp40Paths[i], key: k, old: before[i][k], next: after[i][k] });
    return out;
  }
  function sp40Apply(state, diff, reverse) {
    for (let d of diff) {
      let obj = state;
      for (let k of d.path) obj = obj[k] ??= {};
      let v = reverse ? d.old : d.next;
      if (v === undefined) delete obj[d.key];
      else obj[d.key] = sp40Clone(v);
    }
  }
  return { sp40At, sp40Capture, sp40Diff, sp40Apply };
}
