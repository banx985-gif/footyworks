import { ResearchSystem } from "../../../../core/ResearchSystem.js";
import { UnlockRunner } from "../../../../core/UnlockActions.js";
import { DataValidator } from "../../../../core/DataValidator.js";
import { RESEARCH, RESEARCH_RULES, BRANCHES, researchById, requiresOf } from "../../data/research.js";
import { spend, balanceOf, blocked } from "./finance.js";
import { itemOf } from "./facilities.js";
const SLOT_WORKER = (i) => `slot${i}`;
const NODES = RESEARCH.map((n) => ({ id: n.id, name: n.name, cost: 1, requires: requiresOf(n), condition: null, actions: [{ type: "research", id: n.id }] }));
const cache = /* @__PURE__ */ new WeakMap();
function researchOf(data) {
  let sys = cache.get(data);
  if (sys) return sys;
  sys = new ResearchSystem({
    nodes: NODES,
    queues: RESEARCH_RULES.slots.map((s) => ({ id: s.id, name: s.name, rule: s.facility ? { facility: s.facility } : null })),
    runner: new UnlockRunner(),
    staff: { get: (id) => /^slot\d$/.test(id) ? { id } : null },
    rules: { basePerDay: 1, statDivisor: 1 },
    // one work day a club day
    hooks: {
      conditionMet: (rule) => !rule?.facility || !!itemOf(data, rule.facility),
      workerStat: () => 0,
      workOf: (n) => RESEARCH_RULES.days[researchById(n.id).tier]
    }
  });
  data.research ??= { sys: null };
  sys.load(data.research.sys);
  cache.set(data, sys);
  return sys;
}
const save = (data, sys) => data.research.sys = sys.serialize();
function resPct(data, key) {
  const sys = researchOf(data);
  let t = 0;
  for (const id of sys.done) for (const e of researchById(id)?.effects ?? []) if (e.live && e.key === key) t += e.value;
  return t;
}
const costOf = (n) => RESEARCH_RULES.cost[n.tier];
const daysOf = (n) => RESEARCH_RULES.days[n.tier];
function nodeState(data, id) {
  const sys = researchOf(data);
  const n = researchById(id);
  const status = sys.status(id);
  const slot = sys.queueOf(id);
  const paid = !!sys.paid[id];
  const left = status === "done" ? 0 : Math.max(0, Math.ceil(daysOf(n) - (sys.progress[id] ?? 0)));
  let why = null;
  if (status === "locked") why = `Needs ${sys.missing(id).nodes.map((r) => researchById(r).name).join(" and ")}`;
  return { n, status, slot, paid, left, why, cost: paid ? 0 : costOf(n), days: daysOf(n), progress: sys.fraction(id) };
}
const openSlots = (data) => researchOf(data).openQueues;
const freeSlot = (data) => {
  const sys = researchOf(data);
  for (let i = 0; i < sys.openQueues; i++) if (!sys.queues[i].nodeId) return i;
  return -1;
};
const activeOf = (data) => researchOf(data).queues.map((q, i) => ({ i, id: q.nodeId })).filter((q) => q.id && q.i < researchOf(data).openQueues);
function startResearch(data, id, i = null) {
  const sys = researchOf(data);
  const s = nodeState(data, id);
  if (!s.n) return { ok: false, why: "Unknown research" };
  if (s.status === "done") return { ok: false, why: "Already done" };
  if (s.status === "active") return { ok: false, why: "Already being researched" };
  if (s.status === "locked") return { ok: false, why: s.why };
  const slot = i ?? freeSlot(data);
  if (slot < 0 || !sys.queueOpen(slot)) return { ok: false, why: sys.openQueues > 1 ? "Both research slots are busy" : "The research slot is busy" };
  if (!s.paid) {
    if (s.n.tier >= RESEARCH_RULES.costlyTier && blocked(data, "research")) return { ok: false, why: "Not while the club is in Emergency Credit" };
    if (balanceOf(data) < s.cost) return { ok: false, why: `Needs ${s.cost.toLocaleString("en-AU")} Credits` };
  }
  sys.rp = s.paid ? 0 : sys.costOf(id);
  const r = sys.start(slot, id, SLOT_WORKER(slot));
  sys.rp = 0;
  if (!r.ok) return { ok: false, why: r.reason };
  if (!s.paid) spend(data, s.cost, `Research: ${s.n.name}`, "research");
  save(data, sys);
  return { ok: true, slot, days: s.left || s.days };
}
function stopResearch(data, id) {
  const sys = researchOf(data);
  const i = sys.queueOf(id);
  if (i < 0) return { ok: false, why: "Not being researched" };
  sys.stop(i);
  save(data, sys);
  return { ok: true };
}
function researchDay(data) {
  const sys = researchOf(data);
  if (!sys.queues.some((q) => q.nodeId)) return [];
  const before = sys.done.length;
  sys.dailyTick();
  save(data, sys);
  return sys.done.slice(before).map((id) => ({ kind: "research", text: `Research done: ${researchById(id).name} (${researchById(id).text}).` }));
}
const researchRows = (data) => BRANCHES.map((b) => ({ branch: b, nodes: RESEARCH.filter((n) => n.branch === b.id).map((n) => nodeState(data, n.id)) }));
const doneCount = (data) => researchOf(data).doneCount;
function checkResearch() {
  const errors = [];
  if (RESEARCH.length !== 36) errors.push(`${RESEARCH.length} nodes, want 36`);
  const ids = /* @__PURE__ */ new Set();
  for (const n of RESEARCH) {
    if (ids.has(n.id)) errors.push(`${n.id} twice`);
    ids.add(n.id);
    if (!BRANCHES.some((b) => b.id === n.branch)) errors.push(`${n.id} branch ${n.branch}`);
    if (!(n.tier >= 1 && n.tier <= 6)) errors.push(`${n.id} tier ${n.tier}`);
    if (!n.effects.length) errors.push(`${n.id} has no effect`);
    for (const e of n.effects) if (!e.live && !e.later) errors.push(`${n.id} ${e.key}: neither live nor later`);
    for (const r of requiresOf(n)) if (!researchById(r)) errors.push(`${n.id} needs unknown ${r}`);
    if (!(costOf(n) > 0 && daysOf(n) > 0)) errors.push(`${n.id} price or days`);
  }
  for (const b of BRANCHES) {
    const tiers = RESEARCH.filter((n) => n.branch === b.id).map((n) => n.tier).sort();
    if (tiers.join() !== "1,2,3,4,5,6") errors.push(`${b.id} tiers ${tiers.join()}`);
  }
  const v = new DataValidator({ fetchFn: null });
  v.noCycles("research", NODES);
  errors.push(...v.errors);
  return errors;
}
export {
  activeOf,
  checkResearch,
  costOf,
  daysOf,
  doneCount,
  freeSlot,
  nodeState,
  openSlots,
  resPct,
  researchDay,
  researchOf,
  researchRows,
  startResearch,
  stopResearch
};
