function pickIndex(n, { not = null, random = Math.random } = {}) {
  if (n <= 0) return -1;
  if (n === 1) return 0;
  const skip = Number.isInteger(not) && not >= 0 && not < n;
  let i = Math.floor(random() * (skip ? n - 1 : n));
  if (skip && i >= not) i++;
  return i;
}
function pickName(list, { not = null, random = Math.random } = {}) {
  if (!list?.length) return "";
  const at = list.indexOf(not);
  return list[pickIndex(list.length, { not: at >= 0 ? at : null, random })];
}
function randomiseAll(spec, current = {}, random = Math.random) {
  const out = { ...current };
  for (const [field, src] of Object.entries(spec)) {
    if (Array.isArray(src)) out[field] = pickName(src, { not: current[field], random });
    else out[field] = pickIndex(src, { not: current[field], random });
  }
  return out;
}
export {
  pickIndex,
  pickName,
  randomiseAll
};
