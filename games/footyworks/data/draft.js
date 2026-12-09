const DRAFT = {
  day: 231,
  // Draft Night (data/calendar.js)
  rounds: 3,
  poolByTier: { 1: 24, 2: 27, 3: 30, 4: 33, 5: 36 },
  // bible §15: 24–36 prospects by league tier
  // a prospect starts below a senior player of the league (they grow into it)
  belowLeague: 7,
  spread: 5,
  ages: [
    { from: 18, to: 18, share: 0.55 },
    { from: 19, to: 20, share: 0.3 },
    { from: 21, to: 23, share: 0.15 }
    // mature-age prospects
  ],
  // hidden: how fast they grow (training XP ×) and late bloomers (× more once they turn 21)
  potential: [0.75, 1.45],
  gemPotential: [1.25, 1.45],
  // Milestone 14: the Recruiter's Hidden Gem prospects
  lateBloomerPct: 12,
  lateBloomerBoost: 1.35,
  lateBloomerAge: 21,
  // scouting shows a range (± points around a slightly-off guess) until the Recruitment Desk improves
  scoutWidth: { 1: 8, 2: 5, 3: 3 },
  rookieSalary: [6e3, 4e3, 2500],
  // by round, Credits a year
  rookieMorale: 70,
  aiNoise: 6,
  // other clubs' guesses are rough too
  // the club's own players, by line, that a club wants at least (a gap makes a position worth more)
  need: { def: 8, mid: 8, fwd: 7, ruck: 2 },
  needBonus: 3
};
const DRAFT_TEXT = {
  night: "Draft Night",
  waiting: "Draft Night: tap to make your picks (the calendar waits)",
  help: "Three rounds. The worst club on the ladder picks first and the premiers pick last. Scouting shows a range: the true level is somewhere inside it. Young players grow fastest, and some grow faster than anyone expects. Your picks join the list on a rookie wage. If your list is full (34), a pick passes.",
  passLine: "Pass this pick",
  autoLine: "Auto-draft: the best guess left for each of your picks"
};
export {
  DRAFT,
  DRAFT_TEXT
};
