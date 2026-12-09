function rankIndexFor(ranks, value) {
  let i = 0;
  for (let k = 0; k < ranks.length; k++) if (value >= ranks[k].min) i = k;
  return i;
}
function rankIndexOf(ranks, id) {
  return ranks.findIndex((r) => r.id === id);
}
function rankFloor(ranks, highestIndex) {
  return ranks[highestIndex]?.min ?? 0;
}
function rankAtLeast(ranks, highestIndex, id) {
  const i = rankIndexOf(ranks, id);
  return i >= 0 && highestIndex >= i;
}
function valueForRank(ranks, table, rankIndex) {
  for (let i = rankIndex; i >= 0; i--) if (ranks[i].id in table) return table[ranks[i].id];
  return void 0;
}
export {
  rankAtLeast,
  rankFloor,
  rankIndexFor,
  rankIndexOf,
  valueForRank
};
