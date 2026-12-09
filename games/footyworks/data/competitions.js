const COMPETITIONS = [
  { id: "C01", name: "Country Premiership", kind: "league", league: "country", tiers: [1], line: "The Country League season and its top-four finals.", reward: "the Regional invitation and Club Points" },
  { id: "C02", name: "Regional Premiership", kind: "league", league: "regional", tiers: [2], line: "The Regional League season and its top-four finals.", reward: "the State invitation and Club Points" },
  { id: "C03", name: "State Premiership", kind: "league", league: "state", tiers: [3], line: "The State League season and its top-four finals.", reward: "the National invitation and Club Points" },
  { id: "C04", name: "National Championship", kind: "league", league: "national", tiers: [4], line: "The National Championship season and its top-four finals.", reward: "the Premier invitation" },
  { id: "C05", name: "Premier Australian Premiership", kind: "league", league: "premier", tiers: [5], line: "The Premier League season and its top-four finals.", reward: "the top title in the land" },
  {
    id: "C06",
    name: "Country Champions Carnival",
    kind: "cup",
    tiers: [1, 2],
    size: 4,
    days: [175, 182],
    entry: { kind: "premierLower" },
    entryLine: "Win the Country or Regional premiership",
    prize: { credits: 2e4, points: 6, morale: 3 },
    line: "The lower leagues’ premiers meet after the Grand Final.",
    reward: "prize money, Club Points and morale (items come with Sponsors and Shared Items)"
  },
  {
    id: "C07",
    name: "State Champions Cup",
    kind: "cup",
    tiers: [2, 3, 4],
    size: 4,
    days: [203, 210],
    entry: { kind: "topTwo" },
    entryLine: "Finish the home and away rounds 1st or 2nd",
    prize: { credits: 6e4, points: 8, morale: 3 },
    line: "The best home and away sides from the Regional, State and National leagues.",
    reward: "a major prize"
  },
  {
    id: "C08",
    name: "National Knockout Cup",
    kind: "cup",
    tiers: [3, 4, 5],
    size: 8,
    days: [66, 87, 108],
    entry: { kind: "rank", rank: "B" },
    entryLine: "Club Rank B",
    prize: { credits: 8e4, points: 10, morale: 4 },
    line: "A midweek knockout through the season: quarter-finals, semi-finals and the final.",
    reward: "the Cup and a place in history"
  },
  {
    id: "C09",
    name: "All-Star Carnival",
    kind: "cup",
    tiers: [4, 5],
    size: 2,
    days: [217],
    entry: { kind: "allStars", count: 3 },
    entryLine: "3 of your players in the league’s best 22",
    prize: { credits: 3e4, points: 6, morale: 5 },
    line: "One exhibition match between the two best-starred clubs.",
    reward: "prestige (items come with Sponsors and Shared Items)"
  },
  {
    id: "C10",
    name: "Champions Invitational",
    kind: "cup",
    tiers: [5],
    size: 4,
    days: [259, 266],
    entry: { kind: "champion" },
    entryLine: "Win the Premier premiership at Club Rank S",
    prize: { credits: 15e4, points: 15, morale: 5 },
    line: "The champions of the land, invited for a prestige knockout.",
    reward: "prestige"
  },
  {
    id: "C11",
    name: "Legends Cup",
    kind: "cup",
    gate: "postgame",
    tiers: [1, 2, 3, 4, 5],
    fieldTiers: [5],
    size: 4,
    days: [287, 294],
    entry: { kind: "legends" },
    entryLine: "Club Rank A",
    prize: { credits: 2e5, points: 20, morale: 5 },
    line: "After Year 25: the best clubs of the land and the legends who built them.",
    reward: "a Legendary item, prize money and Club Points"
  },
  {
    id: "C12",
    name: "Pantheon Cup",
    kind: "cup",
    gate: "ngplus",
    tiers: [1, 2, 3, 4, 5],
    fieldTiers: [5],
    size: 4,
    days: [301, 308],
    entry: { kind: "pantheon" },
    entryLine: "Four Works Gods on the list and the Legends Cup won",
    prize: { credits: 3e5, points: 25, morale: 6 },
    line: "New Game+ only: the divine trophy.",
    reward: "the divine trophy, a Legendary item and the way to Havoc"
  }
];
const compById = (id) => COMPETITIONS.find((c) => c.id === id) ?? null;
const ROUND_NAMES = { 8: ["Quarter-final", "Semi-final", "Final"], 4: ["Semi-final", "Final"], 2: ["Exhibition"] };
const RIVALRY_RULES = {
  at: 10,
  keepAbove: 4,
  // a dynamic rival cools back below this and is a rival no more
  max: 2,
  cool: 0.6,
  // × each new year
  heat: { finals: 3, grandFinal: 3, close: 2, trade: 2, battle: 3, cup: 1 },
  closeMargin: 6
  // a "one-point game": within a goal
};
export {
  COMPETITIONS,
  RIVALRY_RULES,
  ROUND_NAMES,
  compById
};
