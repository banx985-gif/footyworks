const FACILITY_RULES = {
  maxLevel: 3,
  mult: [1, 1.5, 2],
  // bible §22: Lv1 ×1.0, Lv2 ×1.5, Lv3 ×2.0
  sellRefundPct: 50,
  // bible §22: 50% of construction + upgrade spend
  upgradePct: [0, 60, 120],
  // level 2 costs 60% of the build price, level 3 120%
  upgradeDays: [0, 7, 14],
  onePerClub: true,
  // each facility once
  keep: ["F01", "F02", "F04", "F05"],
  // the four start facilities (the coach's loop, the Team rows) move but never sell
  // what a new club has (and where): the Milestone 1 grounds
  start: [
    { id: "F01", col: 1, row: 1 },
    { id: "F02", col: 11, row: 2 },
    { id: "F04", col: 2, row: 10 },
    { id: "F05", col: 6, row: 10 }
  ],
  entrance: { col: 10, row: 13 }
  // the club's front gate: always clear, everything must be reachable from it
};
const later = (what) => ({ live: false, later: what });
const live = { live: true };
const ROWS = [
  ["F01", "Main Oval", 9, 7, "home matches/training", "+home familiarity", "start", 0, 16, "#5FB24E", [{ key: "homeEdge", value: 1, ...live }]],
  ["F02", "Clubrooms", 5, 4, "morale/admin", "+staff morale", "start", 0, 190, "#C9874A", [{ key: "staffMorale", value: 5, ...later("staff morale") }]],
  ["F03", "Change Rooms", 4, 3, "match prep", "+game-day readiness", "start", 9e3, 120, "#8E6BB0", [{ key: "readiness", value: 0.5, ...live }]],
  ["F04", "Coach Office", 3, 2, "tactics/selection", "+game-plan learning", "start", 0, 140, "#4C86C6", [{ key: "planLearning", value: 5, ...live }]],
  ["F05", "Recruitment Desk", 3, 2, "scouting/draft", "+prospect info", "start", 0, 130, "#D9A13B", [{ key: "scoutLevel", value: 1, scale: false, ...live }]],
  ["F06", "Basic Gym", 4, 3, "Athletic training", "+ATH training", "start", 12e3, 120, "#C8402F", [{ key: "xp:athletic", value: 6, ...live }]],
  ["F07", "Physio Room", 3, 3, "injury recovery", "-recovery time", "start", 1e4, 120, "#2FA6A0", [{ key: "heal", value: 8, ...live }]],
  ["F08", "Boot & Gear Room", 3, 2, "shared item inventory", "+item capacity", "start", 6e3, 110, "#7A6A55", [{ key: "itemCapacity", value: 6, ...live }]],
  ["F09", "Training Oval", 8, 6, "team training", "+training group", "rank:D", 3e4, 16, "#79C25E", [{ key: "xp:all", value: 6, ...live }]],
  ["F10", "Video Room", 3, 3, "opponent study", "+IQ/game-plan prep", "rank:D", 22e3, 130, "#3F5C8C", [{ key: "xp:iq", value: 6, ...live }]],
  ["F11", "Recovery Baths", 4, 3, "fatigue recovery", "-fatigue", "rank:D", 26e3, 100, "#5CB8D6", [{ key: "fatigue", value: 8, ...live }]],
  ["F12", "Supporters Club", 4, 4, "fans/membership", "+matchday income", "rank:D", 32e3, 150, "#E07B39", [{ key: "gate", value: 6, ...live }]],
  ["F13", "Strength Centre", 4, 3, "Contest/Athletic", "+CON/ATH", "rank:C", 45e3, 130, "#9C3B2E", [{ key: "xp:contest", value: 5, ...live }, { key: "xp:athletic", value: 5, ...live }]],
  ["F14", "Kicking Lab", 4, 3, "Kicking", "+KICK training", "rank:C", 42e3, 120, "#2E8B57", [{ key: "xp:kick", value: 8, ...live }]],
  ["F15", "Handball Court", 4, 3, "Hands", "+HANDS training", "rank:C", 4e4, 90, "#1597BF", [{ key: "xp:hands", value: 8, ...live }]],
  ["F16", "Marking Rig", 4, 4, "marks/contest", "+marking", "rank:C", 44e3, 170, "#6B8E23", [{ key: "xp:contest", value: 6, ...live }]],
  ["F17", "Ruck Pit", 4, 4, "ruck craft", "+ruck training", "rank:C", 4e4, 90, "#7650C4", [{ key: "xp:ruck", value: 10, ...live }]],
  ["F18", "Medical Centre", 5, 4, "injury prevention", "+health", "rank:C", 6e4, 160, "#D94F70", [{ key: "injuryResist", value: 8, ...live }]],
  ["F19", "Rehab Track", 5, 3, "return-to-play", "+rehab", "rank:B", 7e4, 30, "#B5651D", [{ key: "heal", value: 10, ...live }]],
  ["F20", "Nutrition Kitchen", 4, 3, "recovery/stamina", "+recovery", "rank:B", 65e3, 120, "#E0A526", [{ key: "heal", value: 5, ...live }, { key: "fatigue", value: 5, ...live }]],
  ["F21", "Development Academy", 5, 4, "young players", "+youth XP", "rank:B", 9e4, 170, "#3C9D5D", [{ key: "youthXp", value: 8, ...live }]],
  ["F22", "Reserves Shed", 4, 3, "depth/development", "+reserve XP", "rank:B", 7e4, 110, "#8C7B5A", [{ key: "reservesXp", value: 15, ...live }]],
  ["F23", "Scouting Office", 4, 3, "draft/recruiting", "+scout accuracy", "rank:B", 75e3, 130, "#C79A2E", [{ key: "scout", value: 15, ...live }]],
  ["F24", "Data Lab", 4, 3, "opposition/tactics", "+analysis", "rank:B", 85e3, 130, "#4A6FA5", [{ key: "analysis", value: 5, ...live }]],
  ["F25", "Indoor Training Hall", 6, 5, "weather-proof training", "+training reliability", "rank:A", 16e4, 200, "#6D8FB3", [{ key: "xp:all", value: 5, ...live }]],
  ["F26", "High Performance Lab", 5, 4, "load/performance", "+training cap", "rank:A", 15e4, 170, "#3B6E8F", [{ key: "trainingCap", value: 1, scale: false, ...later("Legends (stats over 95)") }]],
  ["F27", "Media Room", 4, 3, "fans/sponsors", "+reputation", "rank:A", 12e4, 140, "#A64D79", [{ key: "reputation", value: 5, ...later("Reputation") }]],
  ["F28", "Merch Shop", 4, 3, "fan revenue", "+income", "rank:A", 12e4, 120, "#E2574C", [{ key: "merch", value: 900, ...live }]],
  ["F29", "Sponsor Lounge", 4, 3, "sponsor quality", "+offers", "rank:A", 13e4, 140, "#B08D57", [{ key: "sponsorOffers", value: 1, ...later("Sponsors") }]],
  ["F30", "Grandstand", 7, 4, "attendance", "+capacity", "rank:B", 2e5, 230, "#8A8F99", [{ key: "crowd", value: 10, ...live }]],
  ["F31", "Oval Lights", 5, 2, "night matches/events", "+crowd/prestige", "rank:S", 22e4, 280, "#F2C94C", [{ key: "crowd", value: 6, ...live }, { key: "prestige", value: 5, ...later("Prestige") }]],
  ["F32", "Premiership Room", 5, 4, "trophies/history", "+prestige", "rank:S", 24e4, 170, "#C9A227", [{ key: "prestige", value: 10, ...later("Prestige") }]],
  ["F33", "Hall of Fame", 5, 4, "legends/legacy", "+legacy prospects", "rank:S", 26e4, 190, "#7E5A9B", [{ key: "legacy", value: 1, ...later("Legacy Prospects") }]],
  ["F34", "Legends Wing", 6, 5, "secret development", "+legend mastery", "secret", 3e5, 200, "#5B3E8C", [{ key: "legendMastery", value: 5, ...later("Secrets") }]],
  ["F35", "Divine Pavilion", 6, 5, "Gods/Pantheon hub", "+Divine interactions", "secret", 4e5, 240, "#E8D27A", [{ key: "divine", value: 25, scale: false, ...live }]]
];
const parseUnlock = (u) => u.startsWith("rank:") ? { kind: "rank", rank: u.slice(5) } : { kind: u };
const FACILITIES = ROWS.map(([id, name, w, h, fn, text, unlock, cost, tall, tint, effects]) => ({
  id,
  name,
  w,
  h,
  fn,
  text,
  unlock: parseUnlock(unlock),
  cost,
  tall,
  tint,
  kind: id === "F01" || id === "F09" ? "oval" : "block",
  art: `facility_${id.toLowerCase()}`,
  effects
}));
const facilityById = (id) => FACILITIES.find((f) => f.id === id) ?? null;
const EFFECT_WORDS = {
  divine: (v) => `The Pantheon hub: each level makes the Gods' off-field blessings ${v}% stronger`,
  // Milestone 27
  homeEdge: (v) => `+${v} strength at home`,
  readiness: (v) => `+${v} strength every match`,
  scoutLevel: () => "scouting ranges narrow with each level",
  "xp:athletic": (v) => `+${v}% ATHLETIC training`,
  "xp:contest": (v) => `+${v}% CONTEST training`,
  "xp:kick": (v) => `+${v}% KICK training`,
  "xp:hands": (v) => `+${v}% HANDS training`,
  "xp:iq": (v) => `+${v}% IQ training`,
  "xp:all": (v) => `+${v}% all training`,
  "xp:ruck": (v) => `+${v}% training for rucks`,
  heal: (v) => `injuries heal ${v}% faster`,
  fatigue: (v) => `−${v}% fatigue injury risk`,
  injuryResist: (v) => `−${v}% injury risk`,
  gate: (v) => `+${v}% gate takings`,
  crowd: (v) => `+${v}% crowds`,
  youthXp: (v) => `+${v}% XP for players 21 and under`,
  reservesXp: (v) => `+${v}% reserves XP`,
  scout: (v) => `scouting ranges ${v}% narrower`,
  merch: (v) => `+${v} Credits a month`,
  analysis: (v) => `opposition analysis: ${Math.round(v / 2.5 * 10) / 10}% off a counter`,
  itemCapacity: (v) => `room for ${v} more items`,
  travel: (v) => `away travel ${v}% cheaper`,
  planLearning: (v) => `+${v}% game-plan mastery from each match`
};
const LAND = [
  { id: "L1", name: "East Paddock", rank: "D", col: 16, row: 0, w: 12, h: 14 },
  { id: "L2", name: "Creek Paddock", rank: "C", col: 28, row: 0, w: 12, h: 14, requires: ["L1"] },
  { id: "L3", name: "Showground Strip", rank: "B", col: 40, row: 0, w: 12, h: 14, requires: ["L2"] },
  { id: "L4", name: "Old Racecourse", rank: "A", col: 52, row: 0, w: 12, h: 14, requires: ["L3"] }
];
export {
  EFFECT_WORDS,
  FACILITIES,
  FACILITY_RULES,
  LAND,
  facilityById
};
