const BRANCHES = [
  { id: "skills", name: "Skills", short: "Skills" },
  { id: "plan", name: "Game Plan", short: "Plans" },
  { id: "conditioning", name: "Conditioning", short: "Fitness" },
  { id: "recruitment", name: "Recruitment", short: "Recruit" },
  { id: "development", name: "Development", short: "Develop" },
  { id: "club", name: "Club & Culture", short: "Club" }
];
const RESEARCH_RULES = {
  // price in Credits and days of work, by tier (not scaled by league: the bible's research is the club's own)
  cost: [0, 6e3, 12e3, 22e3, 38e3, 6e4, 9e4],
  days: [0, 7, 10, 14, 21, 28, 42],
  costlyTier: 3,
  // tier 3 and up is "high-cost research": refused in Emergency Credit (bible §30)
  slots: [{ id: "main", name: "Research" }, { id: "second", name: "Video Room", facility: "F10" }],
  capstoneNeeds: 3,
  // a tier-6 node needs tier 3 of these two other branches
  capstone: { skills: ["plan", "conditioning"], plan: ["skills", "development"], conditioning: ["skills", "recruitment"], recruitment: ["development", "club"], development: ["conditioning", "recruitment"], club: ["plan", "development"] }
};
const live = { live: true };
const later = (what) => ({ live: false, later: what });
const ROWS = [
  ["R01", "skills", "Clean Kicking", 1, "+5% KICK training", [{ key: "xp:kick", value: 5, ...live }]],
  ["R02", "skills", "Fast Hands", 2, "+5% HANDS training", [{ key: "xp:hands", value: 5, ...live }]],
  ["R03", "skills", "Marking Craft", 3, "+5% CONTEST training; with Basic Structure opens Running Side", [{ key: "xp:contest", value: 5, ...live }]],
  ["R04", "skills", "Tackle Technique", 4, "−5% injury risk; opens Pressure Footy and Tall Timber", [{ key: "injuryResist", value: 5, ...live }]],
  ["R05", "skills", "Set Shot Routine", 5, "+0.5 strength every match", [{ key: "readiness", value: 0.5, points: true, ...live }]],
  ["R06", "skills", "Elite Skill", 6, "+4% all training", [{ key: "xp:all", value: 4, ...live }]],
  ["R07", "plan", "Basic Structure", 1, "+5% IQ training; with Marking Craft opens Running Side", [{ key: "xp:iq", value: 5, ...live }]],
  ["R08", "plan", "Defensive Shape", 2, "opens the Defensive Wall game plan", [{ key: "plan:defensive", value: 1, ...live }]],
  ["R09", "plan", "Fast Ball Movement", 3, "opens Fast Ball Movement and Counter Punch", [{ key: "plan:fast", value: 1, ...live }]],
  ["R10", "plan", "Stoppage Setup", 4, "opens the Contested Kings game plan", [{ key: "plan:stoppage", value: 1, ...live }]],
  ["R11", "plan", "Matchups", 5, "takes 3% off an opponent counter", [{ key: "matchups", value: 1, ...live }]],
  ["R12", "plan", "Adaptive Football", 6, "takes 4% off an opponent counter", [{ key: "adaptive", value: 1, ...live }]],
  ["R13", "conditioning", "Running Base", 1, "+5% ATHLETIC training", [{ key: "xp:athletic", value: 5, ...live }]],
  ["R14", "conditioning", "Strength Work", 2, "+3% CONTEST and ATHLETIC training", [{ key: "xp:contest", value: 3, ...live }, { key: "xp:athletic", value: 3, ...live }]],
  ["R15", "conditioning", "Recovery Science", 3, "injuries heal 10% faster", [{ key: "heal", value: 10, ...live }]],
  ["R16", "conditioning", "Load Management", 4, "−10% fatigue injury risk", [{ key: "fatigue", value: 10, ...live }]],
  ["R17", "conditioning", "Injury Prevention", 5, "−10% injury risk", [{ key: "injuryResist", value: 10, ...live }]],
  ["R18", "conditioning", "Peak September", 6, "+1 strength in finals", [{ key: "finals", value: 1, points: true, ...live }]],
  ["R19", "recruitment", "Local Scouts", 1, "scouting ranges 10% narrower", [{ key: "scout", value: 10, ...live }]],
  ["R20", "recruitment", "Regional Network", 2, "+10% prospects in each draft class", [{ key: "prospects", value: 10, ...live }]],
  ["R21", "recruitment", "Draft Interviews", 3, "one late bloomer flagged on the board", [{ key: "sleeperClue", value: 1, ...live }]],
  ["R22", "recruitment", "Potential Modelling", 4, "scouting ranges 15% narrower", [{ key: "scout", value: 15, ...live }]],
  ["R23", "recruitment", "Trade Intelligence", 5, "other clubs accept trades 5% below fair value", [{ key: "tradeEdge", value: 5, ...live }]],
  ["R24", "recruitment", "National Network", 6, "+10% high-potential prospects", [{ key: "gems", value: 10, ...live }]],
  ["R25", "development", "Individual Focus", 1, "+10% individual focus XP", [{ key: "focusXp", value: 10, ...live }]],
  ["R26", "development", "Position Learning", 2, "+10% position learning", [{ key: "positionLearning", value: 10, ...live }]],
  ["R27", "development", "Reserve Pathway", 3, "+15% reserves XP", [{ key: "reservesXp", value: 15, ...live }]],
  ["R28", "development", "Mentoring", 4, "+5% XP for players 21 and under", [{ key: "youthXp", value: 5, ...live }]],
  ["R29", "development", "Breakout Programs", 5, "+10% growth for players 21 and under", [{ key: "youthGrowth", value: 10, ...live }]],
  ["R30", "development", "Legacy Development", 6, "better Legacy Prospects", [{ key: "legacy", value: 1, ...later("Legacy Prospects") }]],
  ["R31", "club", "Membership Drive", 1, "+5% new members each year", [{ key: "members", value: 5, ...live }]],
  ["R32", "club", "Sponsor Relations", 2, "+10% sponsor money", [{ key: "sponsor", value: 10, ...live }]],
  ["R33", "club", "Home Ground", 3, "+0.5 strength at home", [{ key: "homeEdge", value: 0.5, points: true, ...live }]],
  ["R34", "club", "Leadership Group", 4, "club morale and leadership", [{ key: "leadership", value: 1, ...later("Leadership") }]],
  ["R35", "club", "Finals Culture", 5, "+0.5 strength in finals", [{ key: "finals", value: 0.5, points: true, ...live }]],
  ["R36", "club", "Dynasty Club", 6, "+5% crowds and gate takings", [{ key: "crowd", value: 5, ...live }, { key: "gate", value: 5, ...live }]]
];
const RESEARCH = ROWS.map(([id, branch, name, tier, text, effects]) => ({ id, branch, name, tier, text, effects }));
const researchById = (id) => RESEARCH.find((n) => n.id === id) ?? null;
const branchById = (id) => BRANCHES.find((b) => b.id === id) ?? null;
function requiresOf(n) {
  const out = [];
  if (n.tier > 1) out.push(RESEARCH.find((x) => x.branch === n.branch && x.tier === n.tier - 1).id);
  if (n.tier === 6) for (const b of RESEARCH_RULES.capstone[n.branch]) out.push(RESEARCH.find((x) => x.branch === b && x.tier === RESEARCH_RULES.capstoneNeeds).id);
  return out;
}
export {
  BRANCHES,
  RESEARCH,
  RESEARCH_RULES,
  branchById,
  requiresOf,
  researchById
};
