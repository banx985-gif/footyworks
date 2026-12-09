import { TRAINING, FORM, INJURY } from "../../data/season.js";
import { listOf, selectionOf, validate, autoPick, available, overallFor, STAT_KEYS } from "./squad.js";
import { ROLES } from "../../data/match.js";
import { PAY_TALKS } from "../../data/finance.js";
import { PLAYER_MODEL } from "../../data/positions.js";
import { moraleOf, nudgeMorale } from "./players.js";
import { growthOf } from "./draft.js";
import { addXp, focusDay, matchGrowth } from "./development.js";
import { staffMult } from "./staff.js";
import { boostMult } from "./effects.js";
import { mentorPct } from "./legacy.js";
import { STAFF_RULES } from "../../data/staff.js";
const YOUTH_AGE = STAFF_RULES.youthAge;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ensureAges = (data) => listOf(data);
const ageCurve = (age) => (TRAINING.ageCurve.find(([a]) => (age ?? 24) <= a) ?? [0, 0.2])[1];
const sessionById = (id) => TRAINING.sessions.find((s) => s.id === id) ?? TRAINING.sessions.find((s) => s.id === TRAINING.defaultSession);
const sessionOf = (data) => sessionById(data.training?.session);
function setSession(data, id) {
  data.training ??= {};
  data.training.session = sessionById(id).id;
}
function trainingDay(data, day) {
  ensureAges(data);
  const s = sessionOf(data);
  const off = day >= TRAINING.offSeason.from && day <= TRAINING.offSeason.to;
  const xpDay = TRAINING.xpPerDay * (off ? TRAINING.offSeason.xpPct / 100 : 1);
  const grew = [];
  for (const p of listOf(data)) {
    if (p.injury) {
      p.injury.days -= (s.id === "recovery" ? TRAINING.recoveryHeal : 1) * staffMult(data, "recovery") * boostMult(data, "heal");
      if (p.injury.days <= 0) {
        delete p.injury;
        p.fit = "fit";
      }
      continue;
    }
    const [m0, m1] = PLAYER_MODEL.moraleXp;
    const mult = growthOf(p) * ageCurve(p.age) * (m0 + (m1 - m0) * moraleOf(p) / 100) * staffMult(data, "youthXp", p) * staffMult(data, "youthGrowth", p);
    const line = staffMult(data, "lineTraining");
    const defIq = ["FB", "CHB", "BP", "HBF"].includes(p.positions?.[0]) ? staffMult(data, "defenceIq") : 1;
    const fac = (1 + mentorPct(data, p) / 100) * boostMult(data, "xp:all") * (p.positions?.[0] === "RK" ? boostMult(data, "xp:ruck") : 1) * ((p.age ?? 24) <= YOUTH_AGE ? boostMult(data, "youthXp") * boostMult(data, "youthGrowth") : 1);
    for (const k of s.stats) if (addXp(p, k, xpDay * mult * line * fac * boostMult(data, `xp:${k}`) * (k === "iq" ? defIq : 1))) grew.push({ id: p.id, stat: k });
    const learned = focusDay(data, p, xpDay, mult);
    if (learned) grew.push(learned);
  }
  return grew;
}
function matchSelection(data) {
  const list = listOf(data);
  let sel = selectionOf(data);
  if (!validate(list, sel).ok) sel = autoPick(list);
  return sel;
}
function formStat(p, year) {
  return (p.form ?? 0) * FORM.statPerForm - (p.unsettled === year ? PAY_TALKS.unsettledStat : 0);
}
function teamStrength(data) {
  const list = listOf(data);
  const sel = matchSelection(data);
  const byId = (id) => list.find((p) => p.id === id);
  let t = 0;
  for (const r of ROLES) {
    const p = byId(sel.roles[r.id]);
    t += p ? overallFor(p, r.id) + formStat(p, data.date.year) : 30;
  }
  return Math.round(t / ROLES.length * 10) / 10;
}
function afterMatch(data, game, rng) {
  const list = listOf(data);
  const byId = (id) => list.find((p) => p.id === id);
  const big = game.margin >= FORM.bigMargin ? 2 : 1;
  const side = (game.won === true ? FORM.win : game.won === false ? FORM.loss : FORM.draw) * big;
  data.teamForm = clamp(Math.round(((data.teamForm ?? 0) * (1 - FORM.drift / 10) + side) * 10) / 10, FORM.min, FORM.max);
  const out = { injuries: [], formUp: [], formDown: [] };
  const played = game.players ?? [];
  const mean = played.length ? played.reduce((t, x) => t + (x.disposals ?? 0), 0) / played.length : 0;
  const load = Math.max(0, sessionOf(data).load - 1);
  const M = PLAYER_MODEL.morale;
  const inSide = new Set(played.map((x) => x.id));
  for (const p of list) {
    if (inSide.has(p.id)) nudgeMorale(p, (game.won === true ? M.win : game.won === false ? M.loss : 0) + M.picked);
    else if (!p.injury) nudgeMorale(p, M.dropped / 4);
  }
  for (const x of played) {
    const p = byId(x.id);
    if (!p) continue;
    const own = clamp(Math.round(((x.disposals ?? mean) - mean) / 4 + (x.goals ?? 0) * 0.5), -2, 2);
    const before = p.form ?? 0;
    p.form = clamp(Math.round((before - Math.sign(before) * FORM.drift + side / 2 + own) * 10) / 10, FORM.min, FORM.max);
    if (p.form > before + 1) out.formUp.push(p.id);
    if (p.form < before - 1) out.formDown.push(p.id);
    const chance = (INJURY.perMatch + (x.fatigue ?? 40) * INJURY.fatigueExtra * (2 - staffMult(data, "fatigue")) * (2 - boostMult(data, "fatigue")) + load * INJURY.trainingExtra) * (2 - staffMult(data, "injuryResist")) * (2 - boostMult(data, "injuryResist"));
    if (rng.next() < chance) {
      const r = rng.next();
      let acc = 0;
      const kind = INJURY.kinds.find((k) => (acc += k.share) >= r) ?? INJURY.kinds[0];
      const weeks = kind.weeks[0] + Math.floor(rng.next() * (kind.weeks[1] - kind.weeks[0] + 1));
      p.injury = { kind: kind.id, label: kind.label, weeks, days: weeks * 7 };
      p.fit = "injured";
      out.injuries.push({ id: p.id, name: p.name, kind: kind.label, weeks });
    }
  }
  out.news = matchGrowth(data, played.map((x) => x.id), game.sel ?? data.selection);
  return out;
}
function quickPlayers(data, rng) {
  const sel = matchSelection(data);
  const ids = [...Object.values(sel.roles), ...sel.bench];
  return ids.map((id) => ({ id, disposals: 10 + Math.floor(rng.next() * 14), goals: rng.next() < 0.25 ? 1 + Math.floor(rng.next() * 3) : 0, fatigue: 35 + rng.next() * 30 }));
}
const fitCount = (data) => listOf(data).filter(available).length;
export {
  STAT_KEYS,
  afterMatch,
  ageCurve,
  ensureAges,
  fitCount,
  formStat,
  matchSelection,
  quickPlayers,
  sessionById,
  sessionOf,
  setSession,
  teamStrength,
  trainingDay
};
