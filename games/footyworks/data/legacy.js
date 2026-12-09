const HALL_RULES = {
  minGames: 100,
  // nobody under 100 club games
  inductAt: 40,
  // the career score that inducts
  autoAt: 200,
  // a 200-game career goes in whatever the score: a legend by games alone
  perGames: 10,
  // 1 point each 10 games
  perFlag: 6,
  // each premiership played in
  perTier: 2,
  // × the highest league tier played in
  awardPoints: { AW01: 4, AW02: 8, AW03: 4, AW04: 2, AW05: 4, AW06: 4, AW08: 3, AW09: 5, AW10: 2 }
};
const MENTOR_RULES = {
  minGames: 150,
  // a retiring player with 150+ games (or any Hall of Famer) can be asked back
  pct: 6,
  // +6% training for their line's players
  years: 5,
  // for five seasons
  lines: { def: "defenders", mid: "midfielders", fwd: "forwards", ruck: "rucks" }
};
const LEGACY_RULES = {
  minGames: 200,
  // bible §28
  waitYears: 1,
  // not the year they retire: a year on at the soonest
  chance: 0.5,
  // each year after that (seeded); certain by the third
  sureAfter: 3,
  headStart: 5,
  // +5% development (growth), not copied stats
  potCap: 1.45,
  // never past the draft's best potential (DRAFT.potential's top): no guaranteed elite outcome
  ages: [18, 20]
};
export {
  HALL_RULES,
  LEGACY_RULES,
  MENTOR_RULES
};
