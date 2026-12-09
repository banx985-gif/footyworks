import { RIVALRY_RULES as R } from "../../data/competitions.js";
import { RIVALS } from "../../data/promotion.js";
import { PLAYER, clubById, leagueById } from "../../data/leagues.js";
const WHY = { finals: "finals battles", grandFinal: "a Grand Final", close: "one-point games", trade: "trades between the clubs", battle: "a premiership race", cup: "cup ties" };
const story = (club) => RIVALS.some((r) => r.club === club);
function heatOf(data, club) {
  return data.rivalHeat?.[club]?.heat ?? 0;
}
const dynamicRivals = (data) => data.dynamicRivals ?? [];
function addHeat(data, club, key, times = 1) {
  if (!club || club === PLAYER || !clubById(club)) return [];
  const h = (data.rivalHeat ??= {})[club] ??= { heat: 0, why: {} };
  h.heat = Math.round((h.heat + (R.heat[key] ?? 0) * times) * 10) / 10;
  h.why[key] = (h.why[key] ?? 0) + times;
  const list = data.dynamicRivals ??= [];
  if (h.heat >= R.at && !list.includes(club) && !story(club) && list.length < R.max) {
    list.push(club);
    return [{ kind: "derby", text: `A new rivalry: ${clubById(club).name}, built on ${whyOf(h)}. Every meeting is a derby now.` }];
  }
  return [];
}
const whyOf = (h) => {
  const top = Object.entries(h.why).sort((a, b) => b[1] - a[1])[0]?.[0];
  return WHY[top] ?? "big games";
};
function matchHeat(data, opp, { finals = false, grandFinal = false, margin = 99 } = {}) {
  const out = [];
  if (finals) out.push(...addHeat(data, opp, "finals"));
  if (grandFinal) out.push(...addHeat(data, opp, "grandFinal"));
  if (margin <= R.closeMargin) out.push(...addHeat(data, opp, "close"));
  return out;
}
function cupHeat(data, opp, margin) {
  const out = addHeat(data, opp, "cup");
  if (margin <= R.closeMargin) out.push(...addHeat(data, opp, "close"));
  return out;
}
function battleHeat(data, ladder) {
  const top = ladder.slice(0, 2).map((r) => r.club);
  if (!top.includes(PLAYER)) return [];
  return addHeat(data, top.find((c) => c !== PLAYER), "battle");
}
function coolYear(data) {
  for (const [club, h] of Object.entries(data.rivalHeat ?? {})) {
    h.heat = Math.round(h.heat * R.cool * 10) / 10;
    if (h.heat < 0.5) delete data.rivalHeat[club];
  }
  if (data.dynamicRivals) data.dynamicRivals = data.dynamicRivals.filter((c) => heatOf(data, c) >= R.keepAbove);
}
function dynamicRival(data, club) {
  if (!dynamicRivals(data).includes(club)) return null;
  const c = clubById(club);
  return { id: `DR-${club}`, club, league: leagueById(c.league).key, story: `a rivalry built on ${whyOf(data.rivalHeat[club])}`, style: "grown in play", dynamic: true };
}
export {
  addHeat,
  battleHeat,
  coolYear,
  cupHeat,
  dynamicRival,
  dynamicRivals,
  heatOf,
  matchHeat
};
