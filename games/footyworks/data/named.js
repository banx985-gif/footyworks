const NAMED_TIERS = {
  standard: { id: "standard", label: "Standard", order: 0, colour: "#6B7B8C" },
  rare: { id: "rare", label: "Rare", order: 1, colour: "#1597BF" },
  elite: { id: "elite", label: "Elite", order: 2, colour: "#7650C4" },
  legendary: { id: "legendary", label: "Legendary", order: 3, colour: "#E0A526" },
  secret: { id: "secret", label: "Secret", order: 4, colour: "#C8402F" }
};
const LOCKED_TIERS = ["legendary", "secret"];
const NAMED_POSITIONS = {
  "Full Back": ["FB"],
  CHB: ["CHB"],
  "Key Defender": ["FB", "CHB"],
  "CHB/Utility": ["CHB", "UT"],
  "CHB/FB": ["CHB", "FB"],
  "Back Pocket": ["BP"],
  "Half Back": ["HBF"],
  "Wing/Back": ["W", "HBF"],
  "Half Back/Wing": ["HBF", "W"],
  "Inside Mid": ["IM"],
  Wing: ["W"],
  Centre: ["C"],
  "Inside/Outside": ["IM", "W"],
  "Wing/Centre": ["W", "C"],
  "Centre/Wing": ["C", "W"],
  Ruck: ["RK"],
  "Ruck/Forward": ["RK", "CHF"],
  Utility: ["UT"],
  "Utility/Ruck": ["UT", "RK"],
  "Ruck/Key Fwd": ["RK", "FF"],
  "Small Forward": ["FP"],
  "Key Forward": ["FF", "CHF"],
  "Centre Half Forward": ["CHF"],
  "Forward Pocket": ["FP"],
  "Full Forward": ["FF"],
  "Forward/Mid": ["HFF", "C"]
};
const NAMED_RECORDS = {
  defensiveWins: { label: "defensive wins", line: "wins holding the other side under 60 points" },
  interceptMarks: { label: "intercept marks" },
  reboundChains: { label: "rebound chains" },
  interceptPossessions: { label: "intercept possessions" },
  clearances: { label: "clearances" },
  disposalsInWins: { label: "disposals in wins" },
  hitOuts: { label: "hit-outs" },
  positions: { label: "positions played by one player", max: true },
  goals: { label: "goals" },
  contestedMarks: { label: "contested marks" }
};
const RECORD_RATES = { interceptMarks: 3, reboundChains: 2, interceptPossessions: 5, clearances: 9, hitOuts: 10, contestedMarks: 3, defensiveWinUnder: 60 };
const ROWS = [
  ["KD01", "Tom Weller", "standard", 18, "Full Back", "Closing Fist", "36/42/58/55/50", "start"],
  ["KD02", "Jack Morrow", "standard", 20, "CHB", "Body First", "42/45/61/57/54", "league:2"],
  ["KD03", "Nate Corbett", "rare", 21, "Full Back", "Spoil King", "45/47/70/61/60", "gf:1"],
  ["KD04", "Lachie Dane", "rare", 22, "CHB", "Intercept Read", "49/51/72/66/64", "league:2"],
  ["KD05", "Rory Flint", "rare", 24, "Key Defender", "Strong Hands", "52/50/76/69/67", "league:3"],
  ["KD06", "Mitch Vale", "rare", 25, "CHB/Utility", "Exit Kick", "59/54/78/71/72", "league:3"],
  ["KD07", "Cooper Stone", "elite", 23, "Full Back", "Lockdown", "62/58/88/78/80", "rank:B:defensiveWins:25"],
  ["KD08", "Hugh Mercer", "elite", 26, "CHB", "General Down Back", "69/63/91/81/85", "rank:A:interceptMarks:40"],
  ["KD09", "Dane Iron", "legendary", 27, "Key Defender", "Iron Curtain", "74/69/104/89/95", "secret:SEC-PLY-01"],
  ["KD10", "Atlas Crowe", "secret", 25, "CHB/FB", "Nothing Past", "82/75/116/97/104", "secret:SEC-PLY-02"],
  ["RD01", "Bailey Shore", "standard", 18, "Back Pocket", "Quick Exit", "49/52/46/61/55", "start"],
  ["RD02", "Finn Archer", "standard", 20, "Half Back", "Run and Carry", "54/55/48/65/58", "league:2"],
  ["RD03", "Oscar Webb", "rare", 21, "Half Back", "Laser Exit", "62/60/53/69/65", "league:2"],
  ["RD04", "Jett Nolan", "rare", 22, "Back Pocket", "Closing Speed", "57/63/58/75/66", "league:2"],
  ["RD05", "Mason Reed", "rare", 23, "Half Back", "Switch Kick", "68/65/57/73/70", "league:3"],
  ["RD06", "Liam Keane", "rare", 24, "Wing/Back", "Overlap Run", "66/69/61/79/73", "league:3"],
  ["RD07", "Kai Foster", "elite", 22, "Half Back", "Rebound Engine", "78/75/65/88/82", "rank:B:reboundChains:35"],
  ["RD08", "Zac Hollow", "elite", 25, "Back Pocket", "Interceptor", "73/79/75/86/86", "rank:A:interceptPossessions:45"],
  ["RD09", "Rex Vale", "legendary", 26, "Half Back", "Golden Rebound", "91/84/76/96/94", "secret:SEC-PLY-03"],
  ["RD10", "Jet Black", "secret", 24, "Half Back/Wing", "Slingshot", "99/91/80/108/101", "secret:SEC-PLY-04"],
  ["MF01", "Noah Banks", "standard", 18, "Inside Mid", "First Hands", "50/60/56/60/60", "start"],
  ["MF02", "Sam Ryder", "standard", 19, "Wing", "Two-Way Runner", "55/58/48/68/61", "league:2"],
  ["MF03", "Toby Nash", "rare", 20, "Inside Mid", "Clearance Nose", "58/68/64/70/69", "league:2"],
  ["MF04", "Eli Morgan", "rare", 21, "Wing", "Long Runner", "62/64/53/78/67", "league:2"],
  ["MF05", "Jai Quinn", "rare", 22, "Centre", "Clean Hands", "65/74/65/76/74", "league:3"],
  ["MF06", "Corey West", "rare", 24, "Inside/Outside", "Hard Ball", "68/71/75/79/76", "league:3"],
  ["MF07", "Luca Reid", "elite", 22, "Centre", "Clearance Beast", "76/86/84/86/84", "rank:B:clearances:100"],
  ["MF08", "Max Calder", "elite", 25, "Wing/Centre", "Running Machine", "82/82/72/98/88", "rank:A:disposalsInWins:150"],
  ["MF09", "Jaxon Crown", "legendary", 26, "Centre", "Midfield Maestro", "93/96/90/99/98", "secret:SEC-PLY-05"],
  ["MF10", "Orion Rush", "secret", 23, "Centre/Wing", "Fourth Quarter Freak", "101/104/94/112/106", "secret:SEC-PLY-06"],
  ["RU01", "Ben Tallis", "standard", 19, "Ruck", "Tap Down", "40/46/64/58/57", "start"],
  ["RU02", "Joel Hart", "standard", 21, "Ruck/Forward", "Big Reach", "45/49/68/61/59", "league:2"],
  ["RU03", "Will Cross", "rare", 22, "Ruck", "Centre Tap", "48/55/78/67/68", "league:2"],
  ["RU04", "Aiden Moss", "rare", 23, "Utility", "Plug a Hole", "57/59/72/69/72", "league:2"],
  ["RU05", "Cody Lane", "rare", 24, "Ruck/Forward", "Pack Mark", "58/56/84/71/76", "league:3"],
  ["RU06", "Hamish Cole", "rare", 26, "Ruck", "Body Work", "54/61/88/73/79", "league:3"],
  ["RU07", "Archie Flint", "elite", 23, "Ruck", "Ruck Monster", "65/68/101/82/88", "rank:B:hitOuts:150"],
  ["RU08", "Declan Stone", "elite", 25, "Utility/Ruck", "Everywhere", "73/75/92/90/92", "rank:A:positions:4"],
  ["RU09", "Brock Titan", "legendary", 27, "Ruck", "Sky King", "78/79/116/91/101", "secret:SEC-PLY-07"],
  ["RU10", "Goliath Finn", "secret", 25, "Ruck/Key Fwd", "Tap God", "88/86/128/99/110", "secret:SEC-PLY-08"],
  ["FW01", "Leo Grant", "standard", 18, "Small Forward", "Goal Sneak", "61/52/49/64/56", "start"],
  ["FW02", "Riley Cole", "standard", 20, "Key Forward", "Lead Up", "64/48/62/59/58", "league:2"],
  ["FW03", "Ty Ward", "rare", 20, "Small Forward", "Snap Sense", "72/57/52/68/65", "league:2"],
  ["FW04", "Owen Pike", "rare", 22, "Centre Half Forward", "Strong Lead", "70/55/73/66/68", "league:2"],
  ["FW05", "Milo Hart", "rare", 23, "Forward Pocket", "Ground Ball", "76/64/57/75/70", "league:3"],
  ["FW06", "Nash Bell", "rare", 24, "Full Forward", "Set Shot", "82/57/78/68/73", "league:3"],
  ["FW07", "Ari Knox", "elite", 22, "Small Forward", "Electric Pocket", "91/71/63/88/80", "rank:B:goals:50"],
  ["FW08", "Mack Voss", "elite", 25, "Key Forward", "Clunk Everything", "94/68/94/80/85", "rank:A:contestedMarks:35"],
  ["FW09", "Jace Legend", "legendary", 26, "Full Forward", "Ice Cold Set Shot", "108/78/98/86/94", "secret:SEC-PLY-09"],
  ["FW10", "Phoenix Ray", "secret", 23, "Forward/Mid", "Impossible Goal", "118/88/101/99/102", "secret:SEC-PLY-10"]
];
const BASES = {
  KD: ["chibi_20_athlete_blue", "chibi_42_rival_captain", "chibi_17_green_hoodie"],
  RD: ["chibi_22_teal_sports_tee", "chibi_43_red_stripe_winger", "chibi_18_yellow_tee"],
  MF: ["chibi_43_red_stripe_winger", "chibi_02_teal_hoodie", "chibi_22_teal_sports_tee"],
  RU: ["chibi_20_athlete_blue", "chibi_42_rival_captain", "chibi_46_ice_blue_striker"],
  FW: ["chibi_46_ice_blue_striker", "chibi_24_orange_tracksuit", "chibi_06_red_shirt"]
};
const HAIR = ["#2B1D14", "#5A3825", "#8A5A2B", "#C8A060", "#E3C77A", "#B5502C", "#1B1B1B", "#6E4B32", "#D8B46A", "#3F2A1D"];
const SKIN = ["#F2D3B3", "#E8BE98", "#C99A6E", "#A9744A", "#7C5232", "#F5DCC4", "#D7A97F", "#8E6140"];
const parseElig = (s) => {
  const [kind, a, b, c] = s.split(":");
  if (kind === "start") return { kind };
  if (kind === "league" || kind === "gf") return { kind, tier: Number(a) };
  if (kind === "rank") return { kind, rank: a, record: b, count: Number(c) };
  return { kind: "secret", secret: a };
};
const STAT_ORDER = ["kick", "hands", "contest", "athletic", "iq"];
const NAMED = ROWS.map(([id, name, tier, age, pos, trait, stats, elig], i) => {
  const group = id.slice(0, 2);
  const n = Number(id.slice(2)) - 1;
  const s = stats.split("/").map(Number);
  const art = `player_portrait_${id.toLowerCase()}`;
  return {
    id,
    name,
    group,
    tier,
    age,
    position: pos,
    positions: NAMED_POSITIONS[pos],
    trait,
    stats: Object.fromEntries(STAT_ORDER.map((k, j) => [k, s[j]])),
    eligibility: parseElig(elig),
    art,
    portrait: `assets/img_opt/players/${art}.webp`,
    chibi: { base: BASES[group][n % 3], hair: HAIR[i * 3 % HAIR.length], skin: SKIN[i * 5 % SKIN.length], kit: "club" }
  };
});
const namedById = (id) => NAMED.find((p) => p.id === id) ?? null;
const NAMED_TEXT = {
  draftTag: "Named",
  faTag: "Named",
  arrive: (p) => `${p.name} (${p.trait}) is in this year's pool.`,
  locked: "Locked: found through a secret."
};
export {
  LOCKED_TIERS,
  NAMED,
  NAMED_POSITIONS,
  NAMED_RECORDS,
  NAMED_TEXT,
  NAMED_TIERS,
  RECORD_RATES,
  namedById
};
