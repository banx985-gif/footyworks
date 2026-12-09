import { PLANS } from "./plans.js";
const COACH_OPTIONS = [
  { id: "tempo", label: "Tempo", line: "Hold keeps the ball by hand and runs; Fast kicks long and early.", options: [{ id: "hold", label: "Hold" }, { id: "steady", label: "Steady" }, { id: "fast", label: "Fast" }] },
  { id: "pressure", label: "Pressure", line: "More players hunt the ball carrier. High tires them faster and gives away more frees.", options: [{ id: "low", label: "Low" }, { id: "normal", label: "Normal" }, { id: "high", label: "High" }] },
  { id: "spare", label: "Spare behind the ball", line: "A wing drops back as an extra defender when they have the ball.", options: [{ id: "off", label: "Off" }, { id: "on", label: "On" }] },
  { id: "ruck", label: "Stoppages", line: "An extra midfielder goes to every ball-up and throw-in; one less forward at centre bounces.", options: [{ id: "standard", label: "Standard" }, { id: "extra", label: "Extra mid" }] }
];
const BENCH_OPTIONS = [
  { id: "rotation", label: "Rotations", line: "Auto brings tired players off by itself; Manual leaves it to you.", options: [{ id: "auto", label: "Auto" }, { id: "manual", label: "Manual" }] },
  { id: "priority", label: "Rotate first", line: "Mids first rotates the midfield sooner, the hardest runners.", options: [{ id: "even", label: "Even" }, { id: "mids", label: "Mids first" }] }
];
const COACH_DEFAULTS = { plan: "GP01", adv: "off", tempo: "steady", pressure: "normal", spare: "off", ruck: "standard", rotation: "auto", priority: "even" };
const GAME_PLANS = PLANS;
const COACH_EFFECT = {
  tempo: {
    hold: { kickBar: 7, kickNotRun: 0.2, runMore: 1.25, handballUnderPressure: 0.8 },
    steady: { kickBar: 0, kickNotRun: 0.45, runMore: 1, handballUnderPressure: 0.6 },
    fast: { kickBar: -7, kickNotRun: 0.75, runMore: 0.65, handballUnderPressure: 0.4 }
  },
  pressure: {
    low: { hunters: 1, tackle: -0.06, illegal: 0.7, fatigue: 0.9 },
    normal: { hunters: 2, tackle: 0, illegal: 1, fatigue: 1 },
    high: { hunters: 3, tackle: 0.06, illegal: 1.45, fatigue: 1.15 }
  }
};
const cleanPlan = (p) => {
  const out = { ...COACH_DEFAULTS };
  for (const o of [...COACH_OPTIONS, ...BENCH_OPTIONS]) if (p && o.options.some((x) => x.id === p[o.id])) out[o.id] = p[o.id];
  if (p && PLANS.some((x) => x.id === p.plan)) out.plan = p.plan;
  if (p?.adv === "on") out.adv = "on";
  return out;
};
export {
  BENCH_OPTIONS,
  COACH_DEFAULTS,
  COACH_EFFECT,
  COACH_OPTIONS,
  GAME_PLANS,
  cleanPlan
};
