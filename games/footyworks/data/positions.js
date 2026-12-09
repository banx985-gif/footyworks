const POSITIONS = [
  { id: "FB", name: "Full Back", line: "def" },
  { id: "CHB", name: "Centre Half-Back", line: "def" },
  { id: "BP", name: "Back Pocket", line: "def" },
  { id: "HBF", name: "Half-Back Flank", line: "def" },
  { id: "RK", name: "Ruck", line: "mid" },
  { id: "IM", name: "Inside Mid", line: "mid" },
  { id: "C", name: "Centre", line: "mid" },
  { id: "W", name: "Wing", line: "mid" },
  { id: "HFF", name: "Half-Forward Flank", line: "fwd" },
  { id: "CHF", name: "Centre Half-Forward", line: "fwd" },
  { id: "FP", name: "Forward Pocket", line: "fwd" },
  { id: "FF", name: "Full Forward", line: "fwd" },
  { id: "UT", name: "Utility", line: null }
];
const positionById = (id) => POSITIONS.find((p) => p.id === id) ?? null;
const ROLE_POSITION = { FB: "FB", BPL: "BP", BPR: "BP", CHB: "CHB", HBFL: "HBF", HBFR: "HBF", RK: "RK", RR: "IM", RV: "IM", C: "C", WL: "W", WR: "W", HFFL: "HFF", HFFR: "HFF", CHF: "CHF", FPL: "FP", FPR: "FP", FF: "FF" };
const ROLE_NAMES = { FB: "Full Back", BPL: "Back Pocket (L)", BPR: "Back Pocket (R)", CHB: "Centre Half-Back", HBFL: "Half-Back Flank (L)", HBFR: "Half-Back Flank (R)", RK: "Ruck", RR: "Ruck-Rover", RV: "Rover", C: "Centre", WL: "Wing (L)", WR: "Wing (R)", HFFL: "Half-Forward (L)", HFFR: "Half-Forward (R)", CHF: "Centre Half-Forward", FPL: "Forward Pocket (L)", FPR: "Forward Pocket (R)", FF: "Full Forward" };
const FIT = { main: 0, second: -3, utility: -4, line: -6, other: -12, ruck: -15 };
const FIT_TEXT = { main: "main position", second: "second position", utility: "utility", line: "same line, new spot", other: "out of position", ruck: "no ruck" };
function fitOf(positions, roleId) {
  const want = ROLE_POSITION[roleId];
  if (!positions?.length || !want) return { kind: "main", penalty: 0 };
  if (positions[0] === want) return { kind: "main", penalty: FIT.main };
  if (positions.slice(1).includes(want)) return { kind: "second", penalty: FIT.second };
  if (want === "RK") return { kind: "ruck", penalty: FIT.ruck };
  if (positions.includes("UT")) return { kind: "utility", penalty: FIT.utility };
  const line = positionById(want).line;
  if (positions.some((p) => positionById(p)?.line === line)) return { kind: "line", penalty: FIT.line };
  return { kind: "other", penalty: FIT.other };
}
const SQUAD = {
  list: 26,
  // bible §6: 26 senior players at the start
  maxList: 34,
  onField: 18,
  bench: 5,
  squad: 23,
  tags: 3,
  // bible §18: tag up to 3 opposition threats
  rucksOnList: 2
  // bible §15: at least 2 recognised ruck-capable players on the full list
};
const ROTATION = {
  every: 1.5,
  // match seconds between looks at the bench
  at: 46,
  // a player this tired comes off (auto)
  atMids: 38,
  // … midfielders sooner with Priority → Mids first
  ready: 22,
  // a bench player is ready to go on at or below this
  benchRecover: 1.1,
  // fatigue lost per match second on the bench
  maxPerMatch: 80,
  // a match cap on rotations per side (the competition's interchange cap)
  awayFromBall: 14
  // metres: nobody is rotated off near the ball
};
const START_LIST = ["FB", "FB", "CHB", "BP", "BP", "HBF", "HBF", "HBF", "RK", "RK", "IM", "IM", "IM", "C", "W", "W", "IM", "HFF", "HFF", "HFF", "CHF", "FP", "FP", "FF", "FF", "UT"];
const SECOND = { FB: "CHB", CHB: "FB", BP: "HBF", HBF: "W", RK: "FF", IM: "C", C: "IM", W: "HBF", HFF: "W", CHF: "FF", FP: "HFF", FF: "CHF", UT: null };
const FOUNDER_POSITIONS = { KD: ["FB", "CHB"], RD: ["HBF", "W"], MF: ["C", "IM"], RU: ["RK", "UT"], FW: ["FF", "CHF"] };
const PLAYER_MODEL = {
  ageBands: [
    { from: 18, to: 21, share: 0.45 },
    { from: 22, to: 27, share: 0.4 },
    { from: 28, to: 32, share: 0.15 }
  ],
  moraleStart: 60,
  morale: { win: 2, loss: -2, dropped: -4, picked: 1, payYes: 10, payNo: -15, premiership: 15 },
  moraleXp: [0.8, 1.2]
  // training XP × 0.8 at morale 0 … × 1.2 at 100 (bible §14 XP formula "morale")
};
export {
  FIT,
  FIT_TEXT,
  FOUNDER_POSITIONS,
  PLAYER_MODEL,
  POSITIONS,
  ROLE_NAMES,
  ROLE_POSITION,
  ROTATION,
  SECOND,
  SQUAD,
  START_LIST,
  fitOf,
  positionById
};
