import { PLANS, PLAN_RULES, planById, starsFor } from "../../data/plans.js";
import { researchById } from "../../data/research.js";
import { nodeState } from "./research.js";
import { staffPct } from "./staff.js";
import { boostPct } from "./effects.js";
function plansOf(data) {
  const p = data.plans ??= {};
  for (const g of PLANS) if (!(p[g.id] >= 0)) p[g.id] = 0;
  return p;
}
const planOpen = (data, id) => planById(id).id === id && planById(id).unlock.every((r) => nodeState(data, r).status === "done");
function planWhy(data, id) {
  const miss = planById(id).unlock.filter((r) => nodeState(data, r).status !== "done");
  return miss.length ? `Needs ${miss.map((r) => researchById(r).name).join(" and ")} research` : null;
}
const planMatches = (data, id) => plansOf(data)[id] ?? 0;
const planStars = (data, id) => starsFor(planMatches(data, id));
const masteryMap = (data) => Object.fromEntries(PLANS.map((g) => [g.id, planStars(data, g.id)]));
function currentPlan(data) {
  const id = data.matchPlan?.plan ?? "GP01";
  return planOpen(data, id) ? id : "GP01";
}
function nextStarIn(data, id) {
  const s = planStars(data, id);
  return s >= 5 ? null : Math.max(1, Math.ceil(PLAN_RULES.starMatches[s + 1] - planMatches(data, id)));
}
function planMatch(data, finals = false) {
  const id = currentPlan(data);
  const before = planStars(data, id);
  plansOf(data)[id] = Math.round((plansOf(data)[id] + (finals ? PLAN_RULES.finalsCount : 1) * learnRate(data)) * 100) / 100;
  const after = planStars(data, id);
  if (after <= before) return [];
  const g = planById(id);
  const extra = after === 5 && g.advanced ? ` Its advanced instruction is open: ${g.advanced.name}.` : "";
  return [{ kind: "plans", text: `${g.name} mastery: ${"★".repeat(after)}.${extra}` }];
}
const learnRate = (data) => 1 + (boostPct(data, "planLearning") + staffPct(data, "planLearning")) / 100;
const engineOpts = (data) => ({
  mastery: masteryMap(data),
  execution: 1 + staffPct(data, "tactics") / 100,
  settleMult: 1 / (1 + staffPct(data, "breakAdjust") / 100)
});
const planStrength = (data) => planStars(data, currentPlan(data)) * PLAN_RULES.strengthPerStar;
function checkPlans() {
  const errors = [];
  const ids = /* @__PURE__ */ new Set();
  for (const g of PLANS) {
    if (ids.has(g.id)) errors.push(`${g.id} twice`);
    ids.add(g.id);
    for (const r of g.unlock) {
      const n = researchById(r);
      if (!n) errors.push(`${g.id}: research ${r} missing`);
      else if (!n.effects.every((e) => e.live)) errors.push(`${g.id}: research ${r} not live`);
    }
    if (g.id !== "GP01" && !g.advanced) errors.push(`${g.id}: no advanced instruction`);
  }
  const s = PLAN_RULES.starMatches;
  for (let i = 1; i < s.length; i++) if (!(s[i] > s[i - 1])) errors.push("star ladder must rise");
  return { ok: errors.length === 0, errors, plans: PLANS.length };
}
export {
  checkPlans,
  currentPlan,
  engineOpts,
  learnRate,
  masteryMap,
  nextStarIn,
  planMatch,
  planMatches,
  planOpen,
  planStars,
  planStrength,
  planWhy,
  plansOf
};
