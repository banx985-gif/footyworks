const PLAN_RULES = {
  starMatches: [0, 3, 8, 16, 28, 44],
  // matches to reach 0★ … 5★
  // what the stars do (bible §19): below 1★ the plan works at 80%; 1★ full (the familiarity floor); 2★ −5% positioning
  // error; 3★ +3% execution; 4★ a mid-match switch to it has no settling-in time; 5★ its advanced instruction
  unfamiliar: 0.8,
  execution3: 1.03,
  positionErr2: 0.95,
  settleSec: 120,
  // a plan switched to mid-match works at 80% for this long (none at 4★)
  finalsCount: 2,
  strengthPerStar: 0.15
  // quick results: each star of the plan in use is worth this much strength (max +0.75)
};
const PLANS = [
  { id: "GP01", name: "Balanced", line: "No bias: the side plays to its strengths.", unlock: [], fx: {} },
  {
    id: "GP02",
    name: "Pressure Footy",
    line: "Hunt the ball carrier: more tackles and contests, more running.",
    unlock: ["R04"],
    fx: { hunters: 1, tackle: 0.05, fatigue: 1.12 },
    advanced: { id: "fullPress", name: "Full-ground press", line: "Forwards press too: +1 more hunter, even more running.", fx: { hunters: 1, fatigue: 1.08 } }
  },
  {
    id: "GP03",
    name: "Fast Ball Movement",
    line: "Kick early and long: quicker transition, more turnovers.",
    unlock: ["R09"],
    fx: { tempo: "fast", kickBar: -4, kickErr: 1.12 },
    advanced: { id: "switch", name: "Switch play", line: "Kicks go to the open side: less error on long kicks.", fx: { kickErr: 0.94 } }
  },
  {
    id: "GP04",
    name: "Contested Kings",
    line: "Win it at the coal face: better stoppages and ground balls, slower outside.",
    unlock: ["R10"],
    fx: { ruck: 8, ground: 0.08, runMore: 0.85 },
    advanced: { id: "thirdMan", name: "Third-man up", line: "An extra body at every stoppage: +6 more at the ruck.", fx: { ruck: 6 } }
  },
  {
    id: "GP05",
    name: "Defensive Wall",
    line: "Hold shape behind the ball: more intercept marks, slower scoring.",
    unlock: ["R08"],
    fx: { spare: true, intercept: 10, tempo: "hold", kickBar: 4 },
    advanced: { id: "zone", name: "Zone defence", line: "The wall reads the kick: +6 more on intercepts.", fx: { intercept: 6 } }
  },
  {
    id: "GP06",
    name: "Running Side",
    line: "Run and carry: more outside run, the heaviest legs.",
    unlock: ["R03", "R07"],
    fx: { runMore: 1.3, fatigue: 1.15, kickBar: 2 },
    advanced: { id: "overlap", name: "Overlap run", line: "Runners go past the carrier: carry even longer.", fx: { runMore: 1.15 } }
  },
  {
    id: "GP07",
    name: "Tall Timber",
    line: "Go long to the talls: more marks and long kicks, weaker at ground level.",
    unlock: ["R04"],
    fx: { mark: 8, kickBar: -2, ground: -0.06 },
    advanced: { id: "bomb", name: "Bomb it long", line: "Kick to the hot spot: +5 more in marking contests.", fx: { mark: 5 } }
  },
  {
    id: "GP08",
    name: "Counter Punch",
    line: "Absorb, then strike on the turnover: quick rebounds, less pressure up the ground.",
    unlock: ["R09"],
    fx: { rebound: 8, hunters: -1, tackle: -0.02 },
    advanced: { id: "launch", name: "Launch pad", line: "The rebound runs longer: +4 more on the break.", fx: { rebound: 4 } }
  }
];
const planById = (id) => PLANS.find((p) => p.id === id) ?? PLANS[0];
const starsFor = (matches) => {
  let s = 0;
  PLAN_RULES.starMatches.forEach((m, i) => matches >= m ? s = i : 0);
  return s;
};
const ADD = ["hunters", "tackle", "kickBar", "mark", "intercept", "ruck", "ground", "rebound"];
const MUL = ["fatigue", "runMore", "kickErr"];
function planFx(id, { adv = false, stars = 1, settling = false, execution = 1 } = {}) {
  const plan = planById(id);
  const k = execution * (stars < 1 ? PLAN_RULES.unfamiliar : 1) * (stars >= 3 ? PLAN_RULES.execution3 : 1) * (settling ? PLAN_RULES.unfamiliar : 1);
  const out = { tempo: null, spare: false, hunters: 0, tackle: 0, kickBar: 0, mark: 0, intercept: 0, ruck: 0, ground: 0, rebound: 0, fatigue: 1, runMore: 1, kickErr: 1, handErr: 1 };
  const parts = [plan.fx, adv && stars >= 5 && plan.advanced ? plan.advanced.fx : null];
  for (const fx of parts) {
    if (!fx) continue;
    if (fx.tempo) out.tempo = fx.tempo;
    if (fx.spare) out.spare = true;
    for (const key of ADD) if (fx[key]) out[key] += fx[key] * k;
    for (const key of MUL) if (fx[key]) out[key] *= 1 + (fx[key] - 1) * k;
  }
  out.hunters = Math.round(out.hunters);
  if (stars >= 2) {
    out.kickErr *= PLAN_RULES.positionErr2;
    out.handErr *= PLAN_RULES.positionErr2;
  }
  if (stars >= 3) {
    out.mark += 1.5;
    out.ground += 0.015;
  }
  return out;
}
const ANALYSIS_RULES = {
  startYear: 19,
  top: 4,
  window: 28,
  tracked: 2,
  maxCounter: 8,
  fullAfter: 10,
  // uses of a plan in the window for the whole counter
  matchups: 3,
  // per R11 point
  adaptive: 4,
  // per R12 point
  analysisDiv: 2.5,
  // Data Lab analysis % ÷ this
  quickPerPct: 0.1
};
export {
  ANALYSIS_RULES,
  PLANS,
  PLAN_RULES,
  planById,
  planFx,
  starsFor
};
