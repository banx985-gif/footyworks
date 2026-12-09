const LEAGUE_RULES = {
  baseShots: 14,
  // scoring shots for each of two equal sides
  shotK: 0.055,
  // shots × e^(k × strength gap): 8 points stronger ≈ 21 shots v 9
  accuracy: 0.52,
  // share of shots that are goals
  homeAdv: 1.5,
  // strength points for playing at home (home and away rounds; finals are neutral)
  points: { win: 4, draw: 2, loss: 0 },
  finalists: 4
};
const FORM = {
  min: -10,
  max: 10,
  win: 2,
  loss: -2,
  draw: 0,
  bigMargin: 40,
  // a win or loss by this much counts double
  statPerForm: 0.15,
  // in matches: every point of form is 0.15 on each stat (±1.5 at the ends)
  drift: 0.5,
  // each week form drifts this far back towards 0
  crowdPerLadder: 0.05
  // the gate: +5% for each ladder place above 5th, −5% below 4th (bible §31 "form")
};
const TRAINING = {
  sessions: [
    { id: "kicking", label: "Kicking", stats: ["kick"], load: 1, line: "Kicking for goal and to position." },
    { id: "hands", label: "Hands", stats: ["hands"], load: 1, line: "Handball and clean hands." },
    { id: "contest", label: "Contest", stats: ["contest"], load: 1.25, line: "Marking, tackling and the ruck. A little more risk." },
    { id: "running", label: "Running", stats: ["athletic"], load: 1.35, line: "Speed and endurance. The most risk." },
    { id: "structure", label: "Structure", stats: ["iq"], load: 0.8, line: "Footy IQ: positions and game plan." },
    { id: "recovery", label: "Recovery", stats: [], load: 0.4, line: "No growth this week, injured players heal faster, fewer injuries." }
  ],
  defaultSession: "structure",
  xpPerDay: 1.2,
  // base XP a day for a session's stats (about 3 points a season in the trained stat at 24)
  pointXp: 100,
  ageCurve: [
    [18, 1.6],
    [21, 1.3],
    [24, 1],
    [28, 0.7],
    [31, 0.4],
    [99, 0.2]
  ],
  maxStat: 95,
  recoveryHeal: 1.5,
  // injured players heal 1.5× faster in a Recovery week
  offSeason: { from: 162, to: 336, xpPct: 30 }
  // off-season: lighter (no matches); the preseason is full training
};
const INJURY = {
  perMatch: 0.012,
  // base chance a player is hurt in a match
  fatigueExtra: 4e-4,
  // + per point of end-of-match fatigue
  trainingExtra: 4e-3,
  // + per training load above 1 (per week)
  kinds: [
    { id: "minor", label: "Minor", weeks: [1, 2], share: 0.62 },
    { id: "moderate", label: "Moderate", weeks: [3, 5], share: 0.3 },
    { id: "serious", label: "Serious", weeks: [8, 12], share: 0.08 }
  ],
  medicalCost: 400
  // a treatment bill when someone is hurt (Credits)
};
const FINALS_GATE = { crowd: 1.6, share: 0.5 };
const MATCH_DAY = {
  holdCalendar: true,
  // match scenes pause the club calendar until the result is in (bible §3)
  quickLine: "A quick result from the two lists (no Key Moments, no highlights)."
};
export {
  FINALS_GATE,
  FORM,
  INJURY,
  LEAGUE_RULES,
  MATCH_DAY,
  TRAINING
};
