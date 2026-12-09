const STAFF_ROLES = [
  { id: "HC", label: "Head Coach", short: "Head", line: "Game plans, the box and finals." },
  { id: "AC", label: "Line Coach", short: "Line", line: "Line training and each line’s shape." },
  { id: "RC", label: "Recruiter", short: "Recruit", line: "Scouting ranges and the draft class." },
  { id: "DC", label: "Development Coach", short: "Develop", line: "Young players’ growth and new positions." },
  { id: "HP", label: "High Performance", short: "Perform", line: "Injuries and fatigue." }
];
const STAFF_RULES = {
  // monthly wage by tier (× the league's money scale). Five Standard staff cost what the old flat staff bill did.
  wage: { standard: 280, rare: 520, elite: 950, legendary: 1500, secret: 2200 },
  signingMonths: 2,
  // hiring someone new costs two months of their wage up front
  // staff progression: senior matches with the club → level 2 and 3; each level makes the effect stronger
  levelMatches: [0, 28, 70],
  levelMult: [1, 1.25, 1.5],
  start: ["HC01", "AC01", "RC01", "DC01", "HP01"],
  // a new club starts with the five Standard staff
  youthAge: 21
  // "youth" and "21 and under"
};
const later = (what) => ({ live: false, later: what });
const live = { live: true };
const ROWS = [
  ["HC01", "Mick Rowan", "standard", "Simple Footy", "+4% team game-plan learning", { key: "planLearning", pct: 4, ...live }, "start"],
  ["HC02", "Tara Bell", "rare", "Calm Box", "game plans settle in 6% faster", { key: "breakAdjust", pct: 6, ...live }, "league:2"],
  ["HC03", "Gavin North", "elite", "Structure Coach", "+8% tactical execution", { key: "tactics", pct: 8, ...live }, "rank:B"],
  ["HC04", "Eliza Crowe", "legendary", "Finals Mind", "+10% finals composure", { key: "finalsComposure", pct: 10, ...later("Secrets") }, "secret"],
  ["HC05", "Coach Prime", "secret", "Complete System", "+12% game-plan execution; mastery decays 50% slower", { key: "planExecution", pct: 12, ...later("Secrets") }, "secret"],
  ["AC01", "Mara Cole", "standard", "Clear Message", "+4% line training", { key: "lineTraining", pct: 4, live: true }, "start"],
  ["AC02", "Tom Finch", "rare", "Defensive Shape", "+6% defensive-line IQ gain", { key: "defenceIq", pct: 6, live: true }, "league:2"],
  ["AC03", "Seth Vale", "elite", "Connection", "+8% line chemistry", { key: "chemistry", pct: 8, ...later("Line chemistry") }, "rank:B"],
  ["AC04", "Nina Storm", "legendary", "Three-Line Sync", "+10% transition efficiency", { key: "transition", pct: 10, ...later("Secrets") }, "secret"],
  ["AC05", "Coach Vector", "secret", "Perfect Matchups", "+12% matchup effectiveness", { key: "matchups", pct: 12, ...later("Secrets") }, "secret"],
  ["RC01", "Dale Moss", "standard", "Local Eye", "narrows regional prospect range", { key: "scoutNarrow", pct: 25, live: true }, "start"],
  ["RC02", "Jade Mercer", "rare", "Late Pick", "+1 draft sleeper clue", { key: "sleeperClue", pct: 100, live: true }, "league:2"],
  ["RC03", "Noor Banks", "elite", "Hidden Gem", "+15% rare prospect discovery", { key: "gems", pct: 15, live: true }, "rank:B"],
  ["RC04", "Silas Scout", "legendary", "National Eye", "reveals one hidden trait on shortlisted prospects", { key: "traitReveal", pct: 0, ...later("Secrets") }, "secret"],
  ["RC05", "Scout Zero", "secret", "Future Sight", "one exact potential reveal per draft", { key: "potentialReveal", pct: 0, ...later("Secrets") }, "secret"],
  ["DC01", "Ruby Grant", "standard", "Patience", "+5% youth XP", { key: "youthXp", pct: 5, live: true }, "start"],
  ["DC02", "Ben Shore", "rare", "Position Craft", "+8% secondary-position learning", { key: "positionLearning", pct: 8, live: true }, "league:2"],
  ["DC03", "Hana Cross", "elite", "Breakout Year", "+10% growth for players 21 and under", { key: "youthGrowth", pct: 10, live: true }, "rank:B"],
  ["DC04", "Milo Crest", "legendary", "Club Maker", "one extra development breakthrough check/season", { key: "breakthrough", pct: 0, ...later("Secrets") }, "secret"],
  ["DC05", "Sage Future", "secret", "Legacy Builder", "Legacy Prospects can exceed projected cap by +5", { key: "legacy", pct: 0, ...later("Secrets") }, "secret"],
  ["HP01", "Jae Quinn", "standard", "Recovery Hands", "-5% fatigue recovery time", { key: "recovery", pct: 5, live: true }, "start"],
  ["HP02", "Priya Stone", "rare", "Load Watch", "-8% fatigue accumulation", { key: "fatigue", pct: 8, live: true }, "league:2"],
  ["HP03", "Mara Reed", "elite", "Soft Tissue", "+10% injury resistance", { key: "injuryResist", pct: 10, live: true }, "rank:B"],
  ["HP04", "Dr. Selene Hale", "legendary", "Return Strong", "returning players get +5 morale/form buffer", { key: "returnStrong", pct: 0, ...later("Secrets") }, "secret"],
  ["HP05", "Dr. Apex", "secret", "Second Wind", "first Serious injury each season downgrades one tier", { key: "secondWind", pct: 0, ...later("Secrets") }, "secret"]
];
const CHIBI = {
  HC: ["chibi_07_moustache_polo", "chibi_15_denim_jacket", "chibi_29_navy_suit", "chibi_25_grey_pink_blazer", "chibi_04_silver_green_suit"],
  AC: ["chibi_27_bob_green_shirt", "chibi_30_teal_jumper", "chibi_17_green_hoodie", "chibi_23_ponytail_purple_sports", "chibi_14_glasses_vest"],
  RC: ["chibi_13_beard_workwear", "chibi_05_blue_top", "chibi_14_glasses_vest", "chibi_11_moustache_shorts", "chibi_29_navy_suit"],
  DC: ["chibi_16_curly_coral_tee", "chibi_06_red_shirt", "chibi_21_platinum_sporty", "chibi_12_beach_shirt", "chibi_01_curly_yellow_jumper"],
  HP: ["chibi_20_athlete_blue", "chibi_23_ponytail_purple_sports", "chibi_19_sporty_red", "chibi_08_red_cardigan", "chibi_14_glasses_vest"]
};
const parseElig = (s) => {
  const [kind, a] = s.split(":");
  if (kind === "league") return { kind, tier: Number(a) };
  if (kind === "rank") return { kind, rank: a };
  return { kind };
};
const STAFF = ROWS.map(([id, name, tier, trait, text, effect, elig]) => {
  const role = id.slice(0, 2);
  const art = `staff_portrait_${id.toLowerCase()}`;
  return { id, name, role, tier, trait, text, effect, eligibility: parseElig(elig), art, portrait: `assets/img_opt/staff/${art}.webp`, chibi: { base: CHIBI[role][Number(id.slice(2)) - 1] } };
});
const staffById = (id) => STAFF.find((s) => s.id === id) ?? null;
const roleById = (id) => STAFF_ROLES.find((r) => r.id === id) ?? null;
export {
  STAFF,
  STAFF_ROLES,
  STAFF_RULES,
  roleById,
  staffById
};
