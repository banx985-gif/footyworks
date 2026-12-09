const ROWS = [
  ["ACH01", "First Siren", "Win your first match", "wins", "gte", 1, "small", false],
  ["ACH02", "First Goal", "Kick your first goal", "goals", "gte", 1, "small", false],
  ["ACH03", "Country Premiers", "Win the Country League flag (C01)", "flags", "has", "country", "medium"],
  ["ACH04", "Regional Premiers", "Win the Regional League flag (C02)", "flags", "has", "regional", "medium"],
  ["ACH05", "State Premiers", "Win the State League flag (C03)", "flags", "has", "state", "big"],
  ["ACH06", "National Champions", "Win the National Championship (C04)", "flags", "has", "national", "big"],
  ["ACH07", "Big League", "Reach the Premier Australian League", "bestTier", "gte", 5, "big"],
  ["ACH08", "Premier Premiers", "Win the Premier Australian League flag (C05)", "flags", "has", "premier", "huge"],
  ["ACH09", "Three in a Row", "Win 3 matches straight", "bestStreak", "gte", 3, "small", true],
  ["ACH10", "Ten Straight", "Win 10 matches straight", "bestStreak", "gte", 10, "medium", true],
  ["ACH11", "Undefeated Year", "Finish a league season unbeaten", "unbeatenYears", "gte", 1, "big"],
  ["ACH12", "Century", "Win a match by 100+ points", "biggestWin", "gte", 100, "medium"],
  ["ACH13", "After the Siren", "Win with a score after the final siren", "sirenWins", "gte", 1, "medium"],
  ["ACH14", "Thirty Down", "Win after trailing by 30+ points", "bestComeback", "gte", 30, "medium"],
  ["ACH15", "One Point", "Win by exactly 1 point", "onePointWins", "gte", 1, "small"],
  ["ACH16", "Drawn Game", "Record a draw", "draws", "gte", 1, "small"],
  ["ACH17", "Finals Run", "Win 3 finals in one finals campaign", "bestFinalsRun", "gte", 3, "big", true],
  ["ACH18", "Draft Debut", "Debut a player you drafted", "draftDebuts", "gte", 1, "small"],
  ["ACH19", "Rookie Gem", "Draft a player after pick 20 who becomes Elite (80 overall)", "rookieGems", "gte", 1, "big"],
  ["ACH20", "Mature Age", "Recruit a player aged 23+ who becomes a regular (20 club games)", "matureRegulars", "gte", 1, "medium"],
  ["ACH21", "Trade Win", "Bring in a player (trade or free agency) who earns league honours", "tradeHonours", "gte", 1, "medium"],
  ["ACH22", "Home Grown", "Win a premiership with 8 players you drafted in the 23", "homeGrownFlags", "gte", 1, "big"],
  ["ACH23", "Young Blood", "Win with 5 players aged 20 or under in the 23", "youngWins", "gte", 1, "small"],
  ["ACH24", "200 Gamer", "One player reaches 200 club games", "mostGames", "gte", 200, "big", true],
  ["ACH25", "300 Gamer", "One player reaches 300 club games", "mostGames", "gte", 300, "huge", true],
  ["ACH26", "100 Goals", "One player kicks 100 club goals", "mostGoals", "gte", 100, "medium", true],
  ["ACH27", "500 Goals", "One player kicks 500 club goals", "mostGoals", "gte", 500, "huge", true],
  ["ACH28", "Captain", "The same captain plays 100 games as captain", "mostCaptainGames", "gte", 100, "big", true],
  ["ACH29", "Club Legend", "Put your first player in the Hall of Fame", "hallMembers", "gte", 1, "big"],
  ["ACH30", "Full House", "Fill the Main Oval to its normal capacity", "fullHouses", "gte", 1, "medium"],
  ["ACH31", "Research Club", "Complete all 36 visible research", "researchDone", "gte", 36, "big", true],
  ["ACH32", "Build It", "Build all 33 normal facilities", "normalFacilities", "gte", 33, "big", true],
  ["ACH33", "Sponsor Magnet", "Meet 10 sponsor goals", "sponsorGoals", "gte", 10, "medium", true],
  ["ACH34", "All Australian Dream", "Have 5 players in the Team of the Year in one season", "bestTotY", "gte", 5, "big", true],
  ["ACH35", "Pure Coach", "Win 25 matches without Play mode", "winsNoPlay", "gte", 25, "medium", true],
  ["ACH36", "Hands On", "Win 25 matches using Play mode", "winsPlay", "gte", 25, "medium", true],
  ["ACH37", "Master Plans", "Reach 5-star mastery on 4 game plans", "plans5", "gte", 4, "big", true],
  ["ACH38", "Legacy Prospect", "Recruit your first Legacy Prospect", "legacyRecruits", "gte", 1, "big"],
  ["ACH39", "Divine Arrival", "Recruit your first Works God", "godsRecruited", "gte", 1, "huge"],
  ["ACH40", "Pantheon", "Recruit all five Works Gods", "godsRecruited", "gte", 5, "huge", true]
];
const ACH_REWARDS = {
  small: { credits: 5e3, item: null },
  medium: { credits: 15e3, item: "rare" },
  big: { credits: 4e4, item: "elite" },
  huge: { credits: 1e5, item: "legendary" }
};
const ACHIEVEMENTS = ROWS.map(([id, name, text, fact, op, value, size, bar]) => ({
  id,
  name,
  text,
  size,
  triggerEvents: ["check"],
  requires: { fact, op, value },
  progress: bar ? { fact, target: value } : void 0,
  reward: [{ currency: "credits", amount: ACH_REWARDS[size].credits }, ...ACH_REWARDS[size].item ? [{ currency: "item", rarity: ACH_REWARDS[size].item }] : []]
}));
const achievementById = (id) => ACHIEVEMENTS.find((a) => a.id === id) ?? null;
const RECORD_RULES = {
  elite: 80,
  // "Elite": 80 overall (Rookie Gem)
  matureAge: 23,
  // recruited at this age or older (Mature Age)
  regularGames: 20,
  // club games to be "a regular"
  homeGrown: 8,
  // drafted-by-club players in a premiership 23
  youngAge: 20,
  // Young Blood: 5 players this age or under
  youngCount: 5,
  leagueHonours: ["AW02", "AW03", "AW04", "AW05", "AW06", "AW10"],
  // Trade Win: a league award or the Team of the Year
  normalFacilities: 33,
  // F01–F33 (F34–F35 are secret)
  historyYears: 60
  // seasons kept on the History tab
};
const RECORDS_TEXT = {
  title: "Records & history",
  help: "Achievements are goals for every club you coach: once one is earned it stays earned, even in a new slot, and its reward (Credits, and an item for the bigger ones) goes to the club that earned it. Records are this club’s best days, and History is every season it has played."
};
export {
  ACHIEVEMENTS,
  ACH_REWARDS,
  RECORDS_TEXT,
  RECORD_RULES,
  achievementById
};
