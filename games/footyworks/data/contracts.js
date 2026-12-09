const LIST_RULES = {
  max: 34,
  // bible §15: senior list max 34
  min: 24,
  // never fewer than a 23 and one spare
  keep: 26,
  // when nobody decides, the list manager re-signs enough to stay at 26 (bible §15: 26 at the start)
  minRucks: 2
  // bible §15: at least 2 recognised ruck-capable players
};
const CONTRACT = {
  startYears: { young: [2, 4], prime: [1, 4], old: [1, 2] },
  // a starter list's contracts (remaining years, this one too)
  founderYears: 4,
  rookieYears: 2,
  // drafted players
  maxYears: 5,
  // roles a player is promised (bible §15): the ask changes with the role
  roles: [
    { id: "dev", name: "Development", askPct: 80 },
    { id: "depth", name: "Depth", askPct: 92 },
    { id: "best23", name: "Best 23", askPct: 100 },
    { id: "star", name: "Star", askPct: 115 }
  ],
  // the wage a player asks for: a share of the cap by how good they are against the club's list
  askBase: 0.034,
  // × cap for an average senior of the list
  askPerPoint: 0.06,
  // +6% for each rating point above the list's average (−6% below)
  askMinPct: 100,
  // never under the league minimum (CAP_RULES.minSalary)
  counters: 2,
  // bible §15: 1–3 counters; ours is two
  counterPct: 10,
  // a counter offers this much less
  // older players want security: they ask more for one year and less a year for more years
  yearsDiscountPct: 3,
  // each extra year (to 3) is 3% cheaper a year for a player 27+
  moraleYes: 6,
  moraleLetGo: -4
  // the rest of the list notices a popular player let go
};
const RETIRE = {
  // the chance a player retires at the end of a season, by age (bible §8: typical 32–36, a few to 38)
  byAge: { 31: 5, 32: 15, 33: 25, 34: 40, 35: 60, 36: 80, 37: 90, 38: 100 },
  day: 232
  // announced when Contracts open
};
const DELIST = {
  // a delisted player's pay for the rest of this year is paid out at once
  payoutPct: 100,
  // delisting is allowed in the trade window and the contracts period
  from: 197,
  to: 252
};
const FREE_AGENTS = {
  day: 232,
  until: 252,
  generated: 8,
  // mature-age free agents (bible §8: 23–29) plus the players other clubs delist
  ages: [23, 29],
  belowLeague: 2,
  // a little under the league's seniors
  spread: 6,
  askPct: 90
  // free agents ask a little less than a re-signing senior
};
const TRADE = {
  open: 197,
  close: 224,
  maxAssets: 3,
  // bible §15: at most 3 out and 3 in
  // the value of a pick by round (a share of a good young player's value)
  pickValue: { 1: 22, 2: 12, 3: 6 },
  nextYearPct: 85,
  // a next-year pick is worth a little less
  acceptMargin: 1.05,
  // they want 5% more than they give
  needPct: 15,
  // a player in a line they are short of is worth 15% more to them
  maxPerWindow: 4,
  // trades a club can make in one window (keeps it a window, not a marketplace)
  // Milestone 34 (the soak found two average players bought a star every year): quality over quantity. What a club gets
  // counts best piece first, then the second at half and the third at a third of its value.
  packageWeights: [1, 0.5, 0.35]
};
const CONTRACT_TEXT = {
  help: "Trade window (Days 197–224): swap up to three players or picks for up to three of theirs. Draft Night is Day 231. Contracts (Days 232–252): re-sign players whose contracts end (they ask for a wage by how good they are and the role you promise), delist players to free cap room, and sign free agents. A player not re-signed by Day 252 leaves. Some older players retire at the end of a season. The salary cap is checked when the list is registered on Day 48.",
  closed: "Trades open on Day 197; contracts and free agents on Day 232."
};
export {
  CONTRACT,
  CONTRACT_TEXT,
  DELIST,
  FREE_AGENTS,
  LIST_RULES,
  RETIRE,
  TRADE
};
