import { HALL_RULES as H, MENTOR_RULES as M, LEGACY_RULES as L } from "../../data/legacy.js";
import { SECOND, positionById } from "../../data/positions.js";
import { DRAFT } from "../../data/draft.js";
import { leagueById } from "../../data/leagues.js";
import { makePlayer, listOf } from "./squad.js";
import { nameFor } from "./players.js";
const tierOf = (data) => leagueById(data.league ?? "country")?.tier ?? 1;
const lineOf = (pos) => pos === "RK" ? "ruck" : positionById(pos)?.line ?? "mid";
function careerOf(p) {
  p.career ??= { games: 0, goals: 0, finals: 0, flags: 0, peak: 1 };
  return p.career;
}
function careerMatch(data, { kind, week, won, players = [] }) {
  const list = listOf(data);
  const tier = tierOf(data);
  for (const x of players) {
    const p = list.find((y) => y.id === x.id);
    if (!p) continue;
    const c = careerOf(p);
    c.games++;
    c.goals += x.goals ?? 0;
    if (kind === "finals") c.finals++;
    if (kind === "finals" && week === 3 && won) c.flags++;
    c.peak = Math.max(c.peak ?? 1, tier);
  }
}
function hallScore(p) {
  const c = careerOf(p);
  const aw = (p.awards ?? []).reduce((t, a) => t + (H.awardPoints[a.id] ?? 0), 0);
  return Math.floor(c.games / H.perGames) + c.flags * H.perFlag + (c.peak ?? 1) * H.perTier + aw;
}
const hallEligible = (p) => careerOf(p).games >= H.autoAt || careerOf(p).games >= H.minGames && hallScore(p) >= H.inductAt;
function hallOf(data) {
  const h = data.hall ??= { members: [], offers: [], mentor: null, legacy: [] };
  h.members ??= [];
  h.offers ??= [];
  h.legacy ??= [];
  return h;
}
const memberOf = (p, year) => ({
  id: p.id,
  name: p.name,
  positions: [...p.positions ?? []].filter(Boolean),
  year,
  age: p.age,
  ...careerOf(p),
  awards: (p.awards ?? []).map((a) => a.id),
  score: hallScore(p),
  founder: !!p.founder
});
function retireLegacy(data, players) {
  const h = hallOf(data);
  const year = data.date?.year ?? 1;
  const out = [];
  h.offers = h.offers.filter((o) => o.year >= year - 1);
  for (const p of players) {
    const c = careerOf(p);
    const inducted = hallEligible(p);
    if (inducted && !h.members.some((m) => m.id === p.id)) {
      h.members.push(memberOf(p, year));
      out.push({ kind: "hall", text: `${p.name} enters the Hall of Fame: ${c.games} games, ${c.goals} goals${c.flags ? `, ${c.flags} premiership${c.flags > 1 ? "s" : ""}` : ""}.` });
    }
    if (inducted || c.games >= M.minGames) {
      h.offers.push({ id: p.id, name: p.name, line: lineOf(p.positions?.[0]), year, games: c.games, hall: inducted });
      out.push({ kind: "hall", text: `${p.name} would come back as a ${M.lines[lineOf(p.positions?.[0])]} mentor: Club → Hall of Fame.` });
    }
  }
  return out;
}
function takeMentor(data, id) {
  const h = hallOf(data);
  const o = h.offers.find((x) => x.id === id);
  if (!o) return { ok: false, why: "No such offer" };
  const year = data.date?.year ?? 1;
  const before = h.mentor;
  h.mentor = { id: o.id, name: o.name, line: o.line, from: year, until: year + M.years - 1 };
  h.offers = h.offers.filter((x) => x.id !== id);
  return { ok: true, mentor: h.mentor, left: before && before.until >= year ? before.name : null };
}
const mentorOf = (data) => {
  const m = data.hall?.mentor;
  return m && (data.date?.year ?? 1) <= m.until ? m : null;
};
function mentorPct(data, p) {
  const m = mentorOf(data);
  return m && lineOf(p?.positions?.[0]) === m.line ? M.pct : 0;
}
function legacyProspects(data, year, rng, base, used) {
  const h = hallOf(data);
  const ready = h.members.filter((m) => m.games >= L.minGames && !m.legacyDone && year - m.year >= L.waitYears);
  for (const m of ready) {
    const tries = m.legacyTries = (m.legacyTries ?? 0) + 1;
    if (tries < L.sureAfter && rng.next() >= L.chance) continue;
    const pos = m.positions[0] ?? "UT";
    const p = makePlayer(rng, { id: `D${year}-L1`, num: 0, positions: [pos, SECOND[pos] ?? null], strength: base + (rng.next() - 0.5) * DRAFT.spread });
    p.name = nameFor(rng, used);
    p.age = L.ages[0] + Math.floor(rng.next() * (L.ages[1] - L.ages[0] + 1));
    const [a, b] = DRAFT.potential;
    const roll = a + rng.next() * (b - a);
    p.dev = { pot: Math.round(Math.min(L.potCap, roll * (1 + L.headStart / 100)) * 100) / 100, late: false, legacy: L.headStart };
    p.legacy = { of: m.name, id: m.id };
    p.scoutOff = (rng.next() * 2 - 1) * 0.3;
    p.aiOff = -4;
    m.legacyDone = true;
    m.legacyYear = year;
    h.legacy = [...h.legacy, { year, of: m.name, prospect: p.id, name: p.name }].slice(-20);
    return [p];
  }
  return [];
}
function checkLegacy() {
  const errors = [];
  if (L.minGames !== 200) errors.push("bible: 200+ games");
  if (L.ages[0] !== 18 || L.ages[1] !== 20) errors.push("bible: 18–20");
  if (L.headStart !== 5) errors.push("bible: +5% head start");
  if (L.potCap > DRAFT.potential[1]) errors.push("a Legacy Prospect must stay within the draft’s potential");
  for (const k of Object.keys(H.awardPoints)) if (!/^AW(0\d|10)$/.test(k)) errors.push(`award ${k}`);
  return { ok: !errors.length, errors };
}
export {
  careerMatch,
  careerOf,
  checkLegacy,
  hallEligible,
  hallOf,
  hallScore,
  legacyProspects,
  mentorOf,
  mentorPct,
  retireLegacy,
  takeMentor
};
