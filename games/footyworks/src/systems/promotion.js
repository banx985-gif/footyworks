import { RANK_RULES, LICENCES, PROMOTION, RIVALS, RIVAL_RULES, licenceFrom, rivalOfClub } from "../../data/promotion.js";
import { FACILITIES } from "../../data/facilities.js";
import { leagueById, clubById, LEAGUES } from "../../data/leagues.js";
import { facilitiesOf, facLevel } from "./facilities.js";
import { doneCount } from "./research.js";
import { receive } from "./finance.js";
import { dynamicRival } from "./rivalry.js";
const RANKS = RANK_RULES.ranks;
const facName = (id) => FACILITIES.find((f) => f.id === id)?.name ?? id;
const rankAt = (r) => RANKS.indexOf(r ?? "E");
function rankState(data) {
  const s = data.clubPoints ??= { earned: 0, facBest: 0 };
  const now = facilitiesOf(data).placed.reduce((t, p) => t + facilitiesOf(data).level(p.uid), 0);
  if (now > s.facBest) s.facBest = now;
  return s;
}
function clubPoints(data) {
  const s = rankState(data);
  const P = RANK_RULES.points;
  return s.earned + s.facBest * P.facilityLevel + doneCount(data) * P.research;
}
function nextRank(data) {
  const i = rankAt(data.rank);
  if (i >= RANKS.length - 1) return null;
  const rank = RANKS[i + 1];
  return { rank, need: RANK_RULES.need[rank], points: clubPoints(data) };
}
function earn(data, key, n = 1) {
  rankState(data).earned += (RANK_RULES.points[key] ?? 0) * n;
}
function rankDay(data) {
  const pts = clubPoints(data);
  const out = [];
  let i = rankAt(data.rank);
  while (i < RANKS.length - 1 && pts >= RANK_RULES.need[RANKS[i + 1]]) {
    i++;
    data.rank = RANKS[i];
    out.push({ kind: "rank", text: `Club Rank ${RANKS[i]}! ${rankNews(data)}` });
  }
  return out;
}
function rankNews(data) {
  const lic = licenceOf(data);
  if (lic && !lic.later && lic.rank === data.rank) return `The ${leagueById(lic.to).name} licence's rank is met.`;
  return "New facilities and land can open.";
}
function licenceOf(data) {
  const l = licenceFrom(data.league ?? "country");
  if (!l) return null;
  const items = l.facilities.map(([id, level]) => ({ id, name: facName(id), level, have: facLevel(data, id), ok: facLevel(data, id) >= level }));
  const rankOk = rankAt(data.rank) >= rankAt(l.rank);
  return { licence: l, to: l.to, rank: l.rank, rankOk, items, ok: rankOk && items.every((x) => x.ok) && !l.later, later: l.later ?? null };
}
function invite(data, year) {
  const lic = licenceOf(data);
  if (!lic || lic.later) return [];
  const to = leagueById(lic.to);
  data.invitation = { year, from: data.league ?? "country", to: lic.to, until: year + PROMOTION.openSeasons, granted: false };
  const out = [];
  if (lic.ok) out.push({ kind: "invite", text: `The ${to.name} invites the club up: the move happens on Day 1 of Year ${year + 1}.` });
  else {
    const grant = PROMOTION.grant[lic.to] ?? 0;
    if (grant) receive(data, grant, `Infrastructure grant: ${to.short} invitation`, "prize");
    data.invitation.granted = true;
    out.push({ kind: "invite", text: `The ${to.name} invites the club up once the licence is met (open until the end of Year ${year + 1}). An infrastructure grant of ${grant.toLocaleString("en-AU")} helps.` });
  }
  return out;
}
function promotionYear(data, year) {
  const inv = data.invitation;
  if (!inv?.to || inv.from !== (data.league ?? "country")) {
    if (inv && !inv.to) data.invitation = null;
    return [];
  }
  const lic = licenceOf(data);
  if (lic?.ok && lic.to === inv.to) {
    const from = data.league;
    data.league = inv.to;
    data.invitation = null;
    const rec = data.records ??= {};
    rec.promotions = [...rec.promotions ?? [], { year, from, to: inv.to }];
    return [{ kind: "promoted", text: `Welcome to the ${leagueById(inv.to).name}! Year ${year} starts a league higher.`, league: inv.to }];
  }
  if (year > inv.until) {
    data.invitation = null;
    return [{ kind: "invite", text: `The ${leagueById(inv.to).name} invitation lapsed: the licence wasn't met. Win the premiership again for a new one.` }];
  }
  return [];
}
const rivalIn = (data, clubId) => {
  const r = rivalOfClub(clubId) ?? dynamicRival(data, clubId);
  return r && r.league === (data.league ?? "country") ? r : null;
};
function rivalResult(data, clubId, won) {
  const r = rivalIn(data, clubId);
  if (!r) return [];
  const rec = (data.records ??= {}).rivals ??= {};
  const h = rec[clubId] ??= { w: 0, l: 0, d: 0 };
  if (won === true) h.w++;
  else if (won === false) h.l++;
  else h.d++;
  const name = clubById(clubId).name;
  return [{ kind: "derby", text: `${won ? "Derby win" : won === false ? "Derby loss" : "Derby draw"} against ${name}: ${h.w}–${h.l}${h.d ? `–${h.d}` : ""} all time.` }];
}
const rivalMorale = (won) => won === true ? RIVAL_RULES.morale : won === false ? -RIVAL_RULES.morale : 0;
function checkPromotion() {
  const errors = [];
  const keys = LEAGUES.map((l) => l.key);
  for (let i = 0; i < LICENCES.length; i++) {
    const l = LICENCES[i];
    if (l.from !== keys[i] || l.to !== keys[i + 1]) errors.push(`licence ${i}: ${l.from} → ${l.to}`);
    if (!RANKS.includes(l.rank)) errors.push(`licence ${l.from}: rank ${l.rank}`);
    for (const [id, lv] of l.facilities) {
      const f = FACILITIES.find((x) => x.id === id);
      if (!f) errors.push(`licence ${l.from}: no ${id}`);
      else if (!l.later && f.unlock.rank && rankAt(f.unlock.rank) > rankAt(l.rank)) errors.push(`licence ${l.from}: ${id} needs Rank ${f.unlock.rank}, more than the licence's ${l.rank}`);
      if (!(lv >= 1 && lv <= 3)) errors.push(`licence ${l.from}: ${id} level ${lv}`);
    }
  }
  for (let i = 1; i < RANKS.length; i++) if (!(RANK_RULES.need[RANKS[i]] > RANK_RULES.need[RANKS[i - 1]])) errors.push("rank points must rise");
  for (const r of RIVALS) if (r.club && clubById(r.club)?.league !== `L${keys.indexOf(r.league) + 1}`) errors.push(`${r.id}: ${r.club} is not a ${r.league} club`);
  return { ok: errors.length === 0, errors };
}
export {
  checkPromotion,
  clubPoints,
  earn,
  invite,
  licenceOf,
  nextRank,
  promotionYear,
  rankDay,
  rankState,
  rivalIn,
  rivalMorale,
  rivalResult
};
