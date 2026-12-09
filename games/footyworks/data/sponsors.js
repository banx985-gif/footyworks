const SPONSORS = [
  { id: "SP01", name: "Redline Workwear", tier: "Local", unlock: { kind: "wins", n: 1 }, fee: 6e3, reward: 9e3, items: "strength", perk: null, goals: ["wins", "youth"], line: "Money and strength-and-training items." },
  { id: "SP02", name: "BushTrack Utes", tier: "Regional", unlock: { kind: "wins", n: 3 }, fee: 9e3, reward: 12e3, items: null, perk: { key: "travel", value: 50 }, goals: ["wins", "crowd"], line: "Away travel costs half while signed, plus sponsor cash." },
  { id: "SP03", name: "TrueGrip Boots", tier: "Regional", unlock: { kind: "rank", rank: "D" }, fee: 8e3, reward: 12e3, items: "craft", perk: null, goals: ["wins", "development"], line: "Kicking and handling items." },
  { id: "SP04", name: "ClearCall Mobile", tier: "National", unlock: { kind: "rank", rank: "C" }, fee: 14e3, reward: 18e3, items: null, perk: { key: "crowd", value: 10 }, goals: ["members", "crowd"], line: "Fan reach: home crowds 10% bigger while signed." },
  { id: "SP05", name: "IronBank", tier: "National", unlock: { kind: "rank", rank: "C" }, fee: 16e3, reward: 22e3, items: "knowledge", perk: null, goals: ["finals", "members"], line: "Contract flexibility: a bigger signing fee and FOOTY IQ items." },
  { id: "SP06", name: "FuelUp Foods", tier: "Elite", unlock: { kind: "rank", rank: "B" }, fee: 2e4, reward: 26e3, items: "recovery", perk: { key: "heal", value: 10 }, goals: ["wins", "youth"], line: "Recovery items; injuries heal 10% faster while signed." },
  { id: "SP07", name: "Southern Skies", tier: "Elite", unlock: { kind: "rank", rank: "A" }, fee: 26e3, reward: 34e3, items: null, perk: { key: "fatigue", value: 6 }, goals: ["finals", "plan"], line: "Away travel is easier: 6% less fatigue while signed." },
  { id: "SP08", name: "PrimeSport", tier: "Global", unlock: { kind: "league", league: "premier" }, fee: 4e4, reward: 6e4, items: "prestige", perk: null, goals: ["finals", "wins", "crowd"], line: "The major sponsor: big money and prestige items." },
  { id: "SP09", name: "Legacy Athletic", tier: "Secret", unlock: { kind: "secret", secret: "SEC-SPN-01" }, fee: 35e3, reward: 7e4, items: "prestige", perk: null, goals: ["development", "youth"], line: "A sponsor for clubs that grow their own: big money and prestige items." },
  // Milestone 26
  { id: "SP10", name: "Pantheon Sports", tier: "Divine", unlock: { kind: "secret", secret: "SEC-SPN-02" }, fee: 5e4, reward: 1e5, items: "prestige", perk: null, goals: ["finals", "wins"], line: "The sponsor of gods: the biggest deal in the land." }
  // Milestone 26
];
const sponsorById = (id) => SPONSORS.find((s) => s.id === id) ?? null;
const GOALS = {
  wins: { name: "Wins", line: (n) => `Win ${n} home and away matches`, target: (t) => 6 + Math.min(2, t - 1) },
  finals: { name: "Finals", line: () => "Play in the finals", target: () => 1 },
  youth: { name: "Youth games", line: (n) => `${n} games by players 21 and under`, target: (t) => 30 + 5 * t },
  crowd: { name: "Crowd", line: (n) => `A home crowd of ${n.toLocaleString("en-AU")}`, target: (t) => [2400, 3600, 6e3, 1e4, 16e3][t - 1] },
  members: { name: "Members", line: (n) => `${n.toLocaleString("en-AU")} members`, target: (t) => [650, 1500, 3500, 7500, 14e3][t - 1] },
  // Milestone 34: about 85% of each league's usual membership (data/finance.js MEMBERS.target)
  plan: { name: "Game plan", line: (n) => `${n} matches with a plan other than Balanced`, target: () => 8 },
  development: { name: "Development", line: (n) => `Your list gains ${n} stat points this year`, target: (t) => 20 + 4 * t }
};
const SPONSOR_RULES = {
  slots: { E: 1, C: 2, A: 3 },
  // deals the club can hold at once, by Club Rank
  settleDay: 162,
  // the day after the Grand Final
  offerDay: 1,
  // the year's offers (and a newly unlocked sponsor's, the day it opens)
  rewardItems: 2,
  // items in a met goal's reward (rare or better from Elite tier on)
  reputation: 2
};
export {
  GOALS,
  SPONSORS,
  SPONSOR_RULES,
  sponsorById
};
