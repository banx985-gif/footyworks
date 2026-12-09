const FIELD = {
  halfLength: 82.5,
  // a 165 m × 135 m country oval (ellipse)
  halfWidth: 67.5,
  goalHalf: 3.2,
  // goal posts 6.4 m apart
  behindHalf: 9.6,
  // behind posts 6.4 m further out each side
  goalSquare: 9,
  // depth of the goal square (kick-ins)
  fifty: 50,
  // the 50 m arcs
  centreSquare: 25
  // half-size of the centre square
};
const TIME = {
  quarters: 4,
  realSecPerQuarter: 90,
  timeScale: 1.5,
  shownMinutes: 20,
  breakSec: 3,
  // match seconds a quarter / half-time break takes on screen (Watch skips it)
  goalResetSec: 5,
  // celebrating and walking back for the centre bounce (clock stopped)
  stoppageSetSec: 1.1,
  // players gather for a ball-up / throw-in
  thinkEvery: 0.25,
  // each player re-decides 4× a match second (staggered)
  setShotSec: 2.4,
  // a mark or free kick: time before the kick
  kickInSec: 2
};
const QUARTER_SEC = TIME.realSecPerQuarter * TIME.timeScale;
const ROLES = [
  { id: "FB", name: "Full Back", line: "def", x: -66, y: 0, pull: 0.22 },
  { id: "BPL", name: "Back Pocket", line: "def", x: -60, y: -20, pull: 0.22 },
  { id: "BPR", name: "Back Pocket", line: "def", x: -60, y: 20, pull: 0.22 },
  { id: "CHB", name: "Centre Half-Back", line: "def", x: -40, y: 0, pull: 0.3 },
  { id: "HBFL", name: "Half-Back Flank", line: "def", x: -36, y: -30, pull: 0.32 },
  { id: "HBFR", name: "Half-Back Flank", line: "def", x: -36, y: 30, pull: 0.32 },
  { id: "RK", name: "Ruck", line: "mid", x: 0, y: 0, pull: 0.75, ruck: true },
  { id: "RR", name: "Ruck-Rover", line: "mid", x: -4, y: -6, pull: 0.7 },
  { id: "RV", name: "Rover", line: "mid", x: -4, y: 6, pull: 0.7 },
  { id: "C", name: "Centre", line: "mid", x: -8, y: 0, pull: 0.62 },
  { id: "WL", name: "Wing", line: "mid", x: 0, y: -42, pull: 0.5 },
  { id: "WR", name: "Wing", line: "mid", x: 0, y: 42, pull: 0.5 },
  { id: "HFFL", name: "Half-Forward Flank", line: "fwd", x: 36, y: -30, pull: 0.32 },
  { id: "HFFR", name: "Half-Forward Flank", line: "fwd", x: 36, y: 30, pull: 0.32 },
  { id: "CHF", name: "Centre Half-Forward", line: "fwd", x: 40, y: 0, pull: 0.3 },
  { id: "FPL", name: "Forward Pocket", line: "fwd", x: 60, y: -20, pull: 0.22 },
  { id: "FPR", name: "Forward Pocket", line: "fwd", x: 60, y: 20, pull: 0.22 },
  { id: "FF", name: "Full Forward", line: "fwd", x: 66, y: 0, pull: 0.22 }
];
const PLAY = {
  runSpeed: 5.6,
  // m/s at ATHLETIC 0 … +1.8 at 100
  runSpeedPerAth: 0.018,
  carrySpeed: 0.88,
  // share of top speed with the ball
  accel: 14,
  fatigueBase: 0.22,
  // fatigue gained per match second just being out on the oval (0–100; Milestone 6)
  fatiguePerSec: 0.3,
  // … plus this per second of hard running (less with ATHLETIC)
  fatigueRecover: 0.02,
  // … less this when standing still
  breakRecover: 12,
  // a quarter break's breather
  kickMin: 12,
  kickMax: 62,
  // longest kick at KICK 100 (m)
  kickMaxBase: 44,
  handballMax: 16,
  handballSpeed: 18,
  shotRangeBase: 41,
  // set-shot range at KICK 0 (m) … +20 at 100
  shotRangePerKick: 0.2,
  pressureRadius: 4,
  tackleRadius: 1.6,
  pickupRadius: 1.4,
  markRadius: 2.6,
  holdBeforeTackleFree: 1,
  // prior opportunity: held longer than this when tackled → holding the ball
  bounceEvery: 15,
  // metres run with the ball between bounces
  maxRun: 2.6
  // seconds a carrier runs before looking to dispose
};
export {
  FIELD,
  PLAY,
  QUARTER_SEC,
  ROLES,
  TIME
};
