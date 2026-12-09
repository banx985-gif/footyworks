const RANK_RULES = {
  ranks: ["E", "D", "C", "B", "A", "S"],
  need: { E: 0, D: 45, C: 190, B: 420, A: 700, S: 1100 },
  points: { win: 3, draw: 1, finals: 8, grandFinal: 6, premiership: 20, facilityLevel: 2, research: 2, cup: 1, sponsor: 5, award: 1, expo: 1 }
  // cup: × the cup's own points (Milestone 20)
};
const LICENCES = [
  { from: "country", to: "regional", rank: "D", facilities: [["F01", 2], ["F02", 2]] },
  { from: "regional", to: "state", rank: "C", facilities: [["F09", 2], ["F18", 1]] },
  { from: "state", to: "national", rank: "B", facilities: [["F21", 1], ["F30", 1]] },
  { from: "national", to: "premier", rank: "A", facilities: [["F30", 2], ["F24", 2], ["F29", 1]] }
];
const licenceFrom = (league) => LICENCES.find((l) => l.from === league) ?? null;
const PROMOTION = {
  // the invitation after a premiership stays open for the next full season (bible: no punishment for winning early)
  openSeasons: 1,
  // with it, a small infrastructure grant when the licence isn't met yet, by the league being joined
  grant: { regional: 4e4, state: 9e4, national: 18e4, premier: 32e4 }
  // the move happens at the turn of the year (Day 1) once the licence is met; a toast and a news line say so
};
const RIVALS = [
  { id: "RV01", club: "CL02", league: "country", story: "the first derby", style: "contested footy" },
  { id: "RV02", club: "RL04", league: "regional", story: "the hard-nosed regional rival", style: "clearances" },
  { id: "RV03", club: "SL01", league: "state", story: "the slick state rival", style: "rebound" },
  { id: "RV04", club: "NC07", league: "national", story: "the fast national rival", style: "outside run" },
  { id: "RV05", club: "PL02", league: "premier", story: "the rich powerhouse", style: "balanced elite" },
  { id: "RV06", club: "PL03", league: "premier", story: "the pressure powerhouse", style: "high press" },
  { id: "RV07", club: "PL07", league: "premier", story: "the home-state prestige rival", style: "rebound/skill" },
  { id: "RV08", club: null, league: null, story: "the hidden all-star rival", style: "adaptive/counter", later: "the secrets" }
];
const RIVAL_RULES = { crowd: 1.25, morale: 3 };
const rivalOfClub = (clubId) => RIVALS.find((r) => r.club === clubId && !r.later) ?? null;
export {
  LICENCES,
  PROMOTION,
  RANK_RULES,
  RIVALS,
  RIVAL_RULES,
  licenceFrom,
  rivalOfClub
};
