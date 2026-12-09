const FOCUS = {
  // individual focus (bible §14): each adds XP on top of the team session, into one stat (or two, or a position)
  list: [
    { id: "none", label: "Team session only", stats: [] },
    { id: "kick", label: "KICK", stats: ["kick"] },
    { id: "hands", label: "HANDS", stats: ["hands"] },
    { id: "contest", label: "CONTEST", stats: ["contest"] },
    { id: "athletic", label: "ATHLETIC", stats: ["athletic"] },
    { id: "iq", label: "IQ", stats: ["iq"] },
    { id: "setShot", label: "Set Shot", stats: ["kick", "iq"] },
    { id: "ruck", label: "Ruck", stats: ["contest"], learns: "RK" },
    { id: "craft", label: "Position Craft", stats: [], learns: "second" }
  ],
  xpPct: 60,
  // a focus is 60% of a team session's XP (split over its stats)
  max: 6
  // players with an individual focus at once (one coach can only watch so many)
};
const LEARNING = {
  // a new position: learned with Ruck or Position Craft focus, and by playing there in matches
  pointXp: 100,
  perFocusDay: 0.9,
  // XP a day of focus (before the age curve)
  perMatch: 6,
  // a match played in a role of that position
  maxPositions: 3
};
const MATCH_XP = {
  // senior matches grow players too (bible §14 "opportunity"): XP into the two stats the role leans on most
  perMatch: 7,
  reservesPct: 55,
  // bible §14: reserves get 55% of normal match XP
  // reserves form that can trigger a selection-pressure note: a reserve this many rating points above the weakest
  // selected player in the same line
  pressureGap: 3
};
const DECLINE = {
  // bible §8: decline checks begin 29–31. At the new year a player this old may lose a point or two
  from: 30,
  // chance (%) of −1 ATHLETIC by age, then CONTEST from 33
  athletic: { 30: 35, 31: 50, 32: 65, 33: 80, 34: 90 },
  contestFrom: 33,
  contestPct: 40,
  floor: 20
};
const DRILLS = {
  // optional training minigames (bible §14): Auto Train is always on; a drill adds a bounded bonus
  list: [
    { id: "setShot", label: "Set Shot", stats: ["kick"], line: "Stop the marker in the goal window." },
    { id: "handball", label: "Handball Targets", stats: ["hands"], line: "Hit the target as it slides past." },
    { id: "marking", label: "Marking Timing", stats: ["contest"], line: "Leap at the top of the flight." },
    { id: "ruckTap", label: "Ruck Tap", stats: ["contest", "iq"], line: "Tap it down to the rover." },
    { id: "sprint", label: "Sprint Gate", stats: ["athletic"], line: "Burst through the gate on time." }
  ],
  tries: 5,
  // the squad's XP from one drill, by stars (0–3): small and once a week each
  xpByStars: [0, 8, 16, 26],
  perWeek: 1,
  // each drill counts once a week
  masteryXp: 40,
  // the first time a drill reaches three stars: a one-off bonus
  zone: { start: 0.18, width: 0.16, speed: 0.9 }
  // the timing bar (narrower and faster each try)
};
export {
  DECLINE,
  DRILLS,
  FOCUS,
  LEARNING,
  MATCH_XP
};
