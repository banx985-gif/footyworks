const JUDGES = [
  { id: "J1", name: "Macca Doyle", art: "judge_01", category: "football", look: "old-school football eye", lines: ["They won the hard ball all year.", "Ladder never lies, mate.", "Not pretty, but they got the job done."] },
  { id: "J2", name: "Vic Harper", art: "judge_04", category: "development", look: "development and club-building", lines: ["Look at the kids coming through.", "This list is better than it was in March.", "A club building something."] },
  { id: "J3", name: "Jules Warren", art: "judge_03", category: "culture", look: "media and fan perspective", lines: ["The rooms are buzzing.", "The fans have something to sing about.", "You can feel it at the ground."] },
  { id: "J4", name: "Priya Kent", art: "judge_02", category: "business", look: "analytics", lines: ["The numbers add up.", "Members, sponsors, a healthy ledger.", "Run like a proper business."] }
];
const CATEGORIES = { football: "Football", development: "Development", culture: "Culture", business: "Business" };
const AWARDS = [
  { id: "AW01", name: "Club Best & Fairest", art: "award_aw01", who: "club", how: "most votes in the club’s matches (3-2-1 each game)", points: 2, morale: 6, rarity: "rare" },
  { id: "AW02", name: "League Champion Medal", art: "award_aw02", who: "league", how: "the best player in the league", points: 6, morale: 10, rarity: "elite" },
  { id: "AW03", name: "Leading Goalkicker", art: "award_aw03", who: "league", how: "the most goals in the league", points: 4, morale: 8, rarity: "rare" },
  { id: "AW04", name: "Rising Star", art: "award_aw04", who: "league", how: "the best player 21 and under in the league", points: 4, morale: 8, rarity: "rare" },
  { id: "AW05", name: "Defender of the Year", art: "award_aw05", who: "league", how: "the best key or half-back in the league", points: 4, morale: 8, rarity: "rare" },
  { id: "AW06", name: "Ruck of the Year", art: "award_aw06", who: "league", how: "the best ruck in the league", points: 4, morale: 8, rarity: "rare" },
  { id: "AW07", name: "Coach of the Year", art: "award_aw07", who: "coach", how: "premiers, minor premiers, or 3+ places better than last year", points: 5, morale: 4, rarity: "elite" },
  { id: "AW08", name: "Finals Hero", art: "award_aw08", who: "club", how: "the club’s best in a finals series it won a final in", points: 3, morale: 8, rarity: "rare" },
  { id: "AW09", name: "Grand Final Medal", art: "award_aw09", who: "club", how: "best on ground in a Grand Final the club won", points: 6, morale: 10, rarity: "elite" },
  { id: "AW10", name: "Team of the Year", art: "award_aw10", who: "team", how: "a place in the league’s best 22", points: 1, morale: 5, rarity: "common" },
  { id: "AW11", name: "Club of the Year", art: "award_aw11", who: "panel", how: "the four judges’ scores: 30 or more of 40", points: 10, morale: 5, rarity: "legendary" },
  { id: "AW12", name: "Dynasty Honour", art: "award_aw12", who: "secret", how: "A secret.", later: "the secrets" }
];
const awardById = (id) => AWARDS.find((a) => a.id === id) ?? null;
const HONOURS_RULES = {
  day: 168,
  winAt: 30,
  // Club of the Year: 30+ of 40
  nominateAt: 24,
  // nominated (a few Club Points)
  nominatedPoints: 3,
  judgeSpread: 1,
  // each judge's own taste: up to ±1 on their score
  defPositions: ["FB", "CHB", "BP", "HBF"],
  youthAge: 21,
  votes: [3, 2, 1],
  // best & fairest votes a game: disposals + 6 a goal decide them
  goalWorth: 6,
  // the league's leading goalkicker elsewhere (the other clubs' matches are quick results): a seeded tally by tier
  otherGoals: { base: 24, perTier: 3, spread: 10 }
};
const EXPO_RULES = {
  day: 196,
  points: 3,
  // every choice: reputation (Club Points)
  choices: [
    { id: "scout", name: "Scout Prospects", line: "Extra draft information: this year’s prospect ranges narrow by half.", narrow: 50 },
    { id: "sponsors", name: "Meet Sponsors", line: "One enhanced sponsor offer next season: a bigger reward for an easier goal.", reward: 1.5, target: 0.85 },
    { id: "showcase", name: "Skills Showcase", line: "A shared item (rare or better) and a morale lift for players 21 and under.", youthMorale: 8, weights: { rare: 70, elite: 25, legendary: 5 } }
  ],
  auto: "showcase"
  // a skipped Expo (or the calendar skipping past it) takes the showcase
};
export {
  AWARDS,
  CATEGORIES,
  EXPO_RULES,
  HONOURS_RULES,
  JUDGES,
  awardById
};
