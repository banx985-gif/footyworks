const ITEM_GROUPS = [
  { id: "craft", name: "Craft & technique", color: "#7B3FC4", shape: "blob", line: "KICK or HANDS" },
  { id: "knowledge", name: "Knowledge & books", color: "#2E86C1", shape: "book", line: "FOOTY IQ" },
  { id: "strength", name: "Strength & training", color: "#D0322B", shape: "slab", line: "CONTEST or ATHLETIC" },
  { id: "recovery", name: "Recovery & wellness", color: "#2E8B57", shape: "disc", line: "ATHLETIC" },
  { id: "luck", name: "Luck & gifts", color: "#E08A1E", shape: "cup", line: "the player’s weakest stat" },
  { id: "prestige", name: "Prestige & awards", color: "#B87A00", shape: "trophy", line: "FOOTY IQ or the player’s best stat" }
];
const groupById = (id) => ITEM_GROUPS.find((g) => g.id === id) ?? null;
const ROWS = [
  [5, "Skill Boots", "craft", "kick"],
  [4, "Golden Laces", "craft", "kick"],
  [6, "Juggling Ball", "craft", "hands"],
  [8, "Trick Trainer", "craft", "hands"],
  [12, "Tactics Notebook", "knowledge", "iq"],
  [11, "Vision Goggles", "knowledge", "iq"],
  [10, "Passing Wall", "knowledge", "iq"],
  [9, "Playmaker Boots", "knowledge", "iq"],
  [17, "Weighted Vest", "strength", "contest"],
  [18, "Resistance Bands", "strength", "contest"],
  [14, "Tackle Boots", "strength", "contest"],
  [7, "Agility Ladder", "strength", "athletic"],
  [19, "Recovery Boots", "recovery", "athletic"],
  [20, "Endurance Watch", "recovery", "athletic"],
  [13, "Shin Guards Pro", "recovery", "athletic"],
  [15, "Marking Bibs", "recovery", "athletic"],
  [22, "Reaction Ball", "luck", "weakest"],
  [24, "Keeper Cap", "luck", "weakest"],
  [3, "Target Net", "luck", "weakest"],
  [23, "Diving Mat", "luck", "weakest"],
  [1, "Striker Boots", "prestige", "primary"],
  [2, "Finishing Ball", "prestige", "primary"],
  [21, "Keeper Gloves", "prestige", "primary"],
  [16, "Defender’s Headband", "prestige", "iq"]
];
const ITEM_TYPES = ROWS.map(([n, name, group, stat], i) => ({ id: `FI${String(i + 1).padStart(2, "0")}`, name, group, stat, art: `item_${String(n).padStart(2, "0")}`, shared: `goalworks/item_${String(n).padStart(2, "0")}` }));
const itemTypeById = (id) => ITEM_TYPES.find((t) => t.id === id) ?? null;
const ITEM_RARITIES = {
  common: { name: "Common", gain: 1, sell: 400, weight: 62, color: "#9AA0A6", frame: "thin" },
  rare: { name: "Rare", gain: 2, sell: 1e3, weight: 27, color: "#2E86C1" },
  elite: { name: "Elite", gain: 3, sell: 2500, weight: 9, color: "#7B3FC4", gem: true },
  legendary: { name: "Legendary", gain: 5, sell: 6e3, weight: 2, color: "#E0A800", gem: true }
};
const RARITY_ORDER = ["common", "rare", "elite", "legendary"];
const ITEM_RULES = {
  storeName: "Boot & Gear Room",
  inventoryBase: 6,
  // + the Boot & Gear Room's itemCapacity (6 / 9 / 12 by level)
  periodCap: 8,
  // item points a player can take each year
  loveMult: 1.5,
  dislikeMult: 0.5,
  loveMorale: 4,
  dislikeChance: 0.35,
  // "no stat may exceed tier cap": the club's league sets how far an item can take a stat
  tierCap: { country: 72, regional: 78, state: 84, national: 90, premier: 95 }
};
const POSITION_LOVES = { FF: "craft", CHF: "prestige", HFF: "craft", FP: "craft", C: "knowledge", W: "recovery", IM: "recovery", RK: "strength", HBF: "knowledge", CHB: "strength", BP: "strength", FB: "strength", UT: "luck" };
const ITEM_SOURCES = {
  win: { live: true, name: "Match win" },
  training: { live: true, name: "Great training week" },
  fans: { live: true, name: "Fan gift" },
  sponsor: { live: true, name: "Sponsor reward" },
  cup: { live: true, name: "Cup prize" },
  award: { live: true, name: "Season award" },
  // Milestone 22: Honours Night and the Expo's showcase
  achievement: { live: true, name: "Achievement" },
  // Milestone 25
  secret: { live: true, name: "Secret" }
  // Milestone 26
};
const ITEM_DROPS = {
  win: { chance: 0.25, weights: { common: 66, rare: 26, elite: 7, legendary: 1 } },
  training: { chance: 0.35, minGrew: 2, weights: { common: 70, rare: 25, elite: 5, legendary: 0 } },
  fans: { perDay: 5 / 336, weights: { common: 55, rare: 32, elite: 11, legendary: 2 }, givers: ["A lifelong member", "The local bakery", "A junior club", "A former player", "The pub on the corner", "A cheer squad"] },
  cup: { C06: "rare", C07: "elite", C08: "elite", C09: "elite", C10: "legendary", C11: "legendary", C12: "legendary" }
  // C11/C12 Milestone 28
};
export {
  ITEM_DROPS,
  ITEM_GROUPS,
  ITEM_RARITIES,
  ITEM_RULES,
  ITEM_SOURCES,
  ITEM_TYPES,
  POSITION_LOVES,
  RARITY_ORDER,
  groupById,
  itemTypeById
};
