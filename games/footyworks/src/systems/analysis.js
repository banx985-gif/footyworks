import { ANALYSIS_RULES as A, planById } from "../../data/plans.js";
import { PLAYER } from "../../data/leagues.js";
import { ladderOf } from "./league.js";
import { boostPct } from "./effects.js";
import { currentPlan } from "./plans.js";
const eraOn = (data) => (data.date?.year ?? 1) >= A.startYear || !!data.records?.premierPremiership;
function usePlan(data, id) {
  const u = data.planUse ??= [];
  u.push(id);
  if (u.length > A.window) u.splice(0, u.length - A.window);
}
function readPlans(data) {
  const n = {};
  for (const id of data.planUse ?? []) n[id] = (n[id] ?? 0) + 1;
  return Object.entries(n).map(([id, uses]) => ({ id, uses })).sort((a, b) => b.uses - a.uses || a.id.localeCompare(b.id)).slice(0, A.tracked);
}
const offsetPct = (data) => boostPct(data, "matchups") * A.matchups + boostPct(data, "adaptive") * A.adaptive + boostPct(data, "analysis") / A.analysisDiv;
const studies = (data, opponent) => {
  if (!eraOn(data) || !opponent || opponent === PLAYER) return false;
  const others = ladderOf(data).filter((r) => r.club !== PLAYER);
  return others.some((r) => r.played > 0) && others.slice(0, A.top).some((r) => r.club === opponent);
};
function counterOf(data, opponent, plan = currentPlan(data)) {
  const reads = readPlans(data);
  const r = reads.find((x) => x.id === plan);
  const none = { pct: 0, base: 0, offset: offsetPct(data), plan, reads, studied: false };
  if (!studies(data, opponent)) return none;
  if (!r) return { ...none, studied: true };
  const base = Math.round(A.maxCounter * Math.min(1, r.uses / A.fullAfter) * 10) / 10;
  const pct = Math.max(0, Math.round((base - none.offset) * 10) / 10);
  return { pct, base, offset: none.offset, plan, reads, studied: true };
}
const quickPenalty = (data, opponent) => counterOf(data, opponent).pct * A.quickPerPct;
function counterLine(data, opponent) {
  const c = counterOf(data, opponent);
  if (!c.studied) return null;
  const g = planById(c.plan);
  if (!c.base) return { text: `They study your plans, but not ${g.name}: no counter`, good: true };
  if (!c.pct) return { text: `They have read ${g.name}; your analysis cancels it`, good: true };
  return { text: `They have read ${g.name}: −${c.pct}% plan execution`, good: false };
}
function eraNews(data) {
  if (!eraOn(data) || data.eraNews) return [];
  data.eraNews = data.date.year;
  return [{ kind: "plans", text: "Opposition Analysis: the top four now study your two most-used game plans. Mix plans, or research Matchups and Adaptive Football." }];
}
export {
  counterLine,
  counterOf,
  eraNews,
  eraOn,
  offsetPct,
  quickPenalty,
  readPlans,
  studies,
  usePlan
};
