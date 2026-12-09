import { Rng } from "../../../../core/Rng.js";
import { FOCUS, LEARNING, MATCH_XP, DECLINE, DRILLS } from "../../data/development.js";
import { TRAINING } from "../../data/season.js";
import { ROLES } from "../../data/match.js";
import { ROLE_POSITION, SECOND, positionById } from "../../data/positions.js";
import { listOf, overall, available } from "./squad.js";
import { growthOf } from "./draft.js";
import { staffMult } from "./staff.js";
import { boostMult } from "./effects.js";
import { STAFF_RULES } from "../../data/staff.js";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ageCurve = (age) => (TRAINING.ageCurve.find(([a]) => (age ?? 24) <= a) ?? [0, 0.2])[1];
const lineOfPos = (pos) => pos === "RK" ? "ruck" : positionById(pos)?.line ?? "mid";
const LINE_STATS = { def: ["contest", "iq"], mid: ["hands", "athletic"], fwd: ["kick", "contest"], ruck: ["contest", "athletic"] };
function addXp(p, stat, xp) {
  p.xp ??= {};
  p.xp[stat] = (p.xp[stat] ?? 0) + xp;
  let grew = 0;
  while (p.xp[stat] >= TRAINING.pointXp) {
    p.xp[stat] -= TRAINING.pointXp;
    if (p[stat] < TRAINING.maxStat) {
      p[stat]++;
      grew++;
    }
  }
  return grew;
}
const focusById = (id) => FOCUS.list.find((f) => f.id === id) ?? FOCUS.list[0];
function focusOf(data, id) {
  return focusById(data.training?.focus?.[id] ?? "none");
}
function focusCount(data) {
  const f = data.training?.focus ?? {};
  const ids = new Set(listOf(data).map((p) => p.id));
  return Object.entries(f).filter(([id, v]) => v !== "none" && ids.has(id)).length;
}
function setFocus(data, id, focusId) {
  data.training ??= {};
  data.training.focus ??= {};
  const f = focusById(focusId);
  if (f.id !== "none" && focusOf(data, id).id === "none" && focusCount(data) >= FOCUS.max) return { ok: false, why: `At most ${FOCUS.max} players can have a focus` };
  if (f.id === "none") delete data.training.focus[id];
  else data.training.focus[id] = f.id;
  return { ok: true };
}
function learnTarget(p, f) {
  if (f.learns === "RK") return "RK";
  if (f.learns === "second") return p.learn?.pos ?? [SECOND[p.positions[0]], ...Object.values(SECOND)].find((x) => x && !p.positions.includes(x)) ?? null;
  return null;
}
function learnXp(p, pos, xp) {
  if (!pos || p.positions.includes(pos) || p.positions.length >= LEARNING.maxPositions) return false;
  if (p.learn?.pos !== pos) p.learn = { pos, xp: p.learn?.pos === pos ? p.learn.xp : 0 };
  p.learn.xp += xp;
  if (p.learn.xp >= LEARNING.pointXp) {
    p.positions = [...p.positions, pos];
    delete p.learn;
    return true;
  }
  return false;
}
function focusDay(data, p, xpDay, mult) {
  const f = focusOf(data, p.id);
  if (f.id === "none") return null;
  const xp = xpDay * FOCUS.xpPct / 100;
  for (const k of f.stats) addXp(p, k, xp * mult * boostMult(data, "focusXp") / f.stats.length);
  const pos = learnTarget(p, f);
  if (pos && learnXp(p, pos, LEARNING.perFocusDay * ageCurve(p.age) * staffMult(data, "positionLearning") * boostMult(data, "positionLearning"))) return { learned: pos, id: p.id };
  return null;
}
function matchGrowth(data, playedIds, sel) {
  const list = listOf(data);
  const roleOf = new Map(Object.entries(sel?.roles ?? {}).map(([r, id]) => [id, r]));
  const in23 = new Set(playedIds);
  const events = [];
  const yr = data.date?.year ?? 1;
  data.reserves ??= {};
  if (data.reserves.year !== yr) Object.assign(data.reserves, { year: yr, games: {}, notes: 0 });
  for (const p of list) {
    if (!available(p)) continue;
    const g = growthOf(p) * ageCurve(p.age) * staffMult(data, "youthXp", p) * staffMult(data, "youthGrowth", p) * ((p.age ?? 24) <= STAFF_RULES.youthAge ? boostMult(data, "youthXp") * boostMult(data, "youthGrowth") : 1);
    if (in23.has(p.id)) {
      const role = roleOf.get(p.id);
      const pos = role ? ROLE_POSITION[role] : p.positions[0];
      for (const k of LINE_STATS[lineOfPos(pos)]) addXp(p, k, MATCH_XP.perMatch * g / 2);
      if (role && !p.positions.includes(pos) && learnXp(p, pos, LEARNING.perMatch * ageCurve(p.age) * staffMult(data, "positionLearning") * boostMult(data, "positionLearning"))) events.push({ kind: "squad", text: `${p.name} has learned a new position: ${positionById(pos).name}.` });
    } else {
      for (const k of LINE_STATS[lineOfPos(p.positions[0])]) addXp(p, k, MATCH_XP.perMatch * g * MATCH_XP.reservesPct * boostMult(data, "reservesXp") / 100 / 2);
      data.reserves.games[p.id] = (data.reserves.games[p.id] ?? 0) + 1;
    }
  }
  const reserves = list.filter((p) => available(p) && !in23.has(p.id));
  const weakest = (line) => list.filter((p) => in23.has(p.id) && lineOfPos(p.positions[0]) === line).sort((a, b) => overall(a) - overall(b))[0];
  const push = reserves.map((p) => ({ p, w: weakest(lineOfPos(p.positions[0])) })).filter(({ p, w }) => w && overall(p) >= overall(w) + MATCH_XP.pressureGap).sort((a, b) => overall(b.p) - overall(b.w) - (overall(a.p) - overall(a.w)))[0];
  if (push) {
    data.reserves.notes++;
    data.reserves.lastPressure = push.p.id;
    events.push({ kind: "squad", text: `${push.p.name} is pushing for selection after the reserves (rating ${overall(push.p)}, ahead of ${push.w.name} on ${overall(push.w)}).`, pressure: push.p.id });
  }
  return events;
}
function reservesOf(data) {
  const r = data.reserves?.year === data.date?.year ? data.reserves : { games: {} };
  return listOf(data).filter((p) => available(p)).map((p) => ({ p, games: r.games?.[p.id] ?? 0 }));
}
function declineYear(data) {
  const rng = new Rng(`decline:${data.seed}:${data.date?.year ?? 1}`);
  const out = [];
  for (const p of listOf(data)) {
    if (!(p.age >= DECLINE.from)) continue;
    const pct = DECLINE.athletic[Math.min(34, p.age)] ?? 0;
    if (rng.next() * 100 < pct && p.athletic > DECLINE.floor) {
      p.athletic--;
      out.push({ id: p.id, stat: "athletic" });
    }
    if (p.age >= DECLINE.contestFrom && rng.next() * 100 < DECLINE.contestPct && p.contest > DECLINE.floor) {
      p.contest--;
      out.push({ id: p.id, stat: "contest" });
    }
  }
  return out;
}
const weekOf = (data) => `${data.date?.year ?? 1}:${Math.floor(((data.date?.day ?? 1) - 1) / 7)}`;
const drillById = (id) => DRILLS.list.find((d) => d.id === id) ?? null;
function drillState(data, id) {
  data.drills ??= { done: {}, mastery: {}, best: {} };
  const d = data.drills;
  return { playedThisWeek: d.done[id] === weekOf(data), mastered: !!d.mastery[id], best: d.best[id] ?? 0 };
}
function drillResult(data, id, stars) {
  const dr = drillById(id);
  if (!dr) return { ok: false };
  const st = drillState(data, id);
  const s = clamp(stars | 0, 0, 3);
  data.drills.best[id] = Math.max(st.best, s);
  if (st.playedThisWeek) return { ok: true, counted: false, stars: s, xp: 0 };
  data.drills.done[id] = weekOf(data);
  let xp = DRILLS.xpByStars[s];
  const mastery = s === 3 && !st.mastered;
  if (mastery) {
    data.drills.mastery[id] = true;
    xp += DRILLS.masteryXp;
  }
  let grew = 0;
  for (const p of listOf(data)) if (available(p)) for (const k of dr.stats) grew += addXp(p, k, xp * ageCurve(p.age) / dr.stats.length);
  return { ok: true, counted: true, stars: s, xp, mastery, grew };
}
const roleNames = ROLES;
export {
  addXp,
  ageCurve,
  declineYear,
  drillById,
  drillResult,
  drillState,
  focusById,
  focusCount,
  focusDay,
  focusOf,
  learnXp,
  matchGrowth,
  reservesOf,
  roleNames,
  setFocus
};
