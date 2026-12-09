const ENDING = { year: 25, hisSecret: "SEC-HIS-05", hisBonus: 5 };
const GRADE_BANDS = [
  { grade: "C", below: 45 },
  { grade: "B", below: 60 },
  { grade: "A", below: 75 },
  { grade: "S", below: 88 },
  { grade: "S+", below: Infinity }
];
const CATEGORIES = [
  { id: "climb", name: "League climb & premierships", line: "The highest league reached, and every flag" },
  { id: "finals", name: "Finals", line: "Top-four finishes and finals won" },
  { id: "development", name: "Player development", line: "Players rated 75+ on the list now" },
  { id: "draft", name: "Draft value", line: "Drafted players rated 70+ on the list now" },
  { id: "legacy", name: "Hall of Fame & legacy", line: "Hall of Famers and Legacy Prospects" },
  { id: "club", name: "Facilities & research", line: "Normal facilities at level 3 and research done" },
  { id: "money", name: "Finances & sponsors", line: "Cash in the bank and sponsor goals met" },
  { id: "culture", name: "Membership & culture", line: "The membership tier and full houses" },
  { id: "discovery", name: "Discovery", line: "Secrets found" }
];
const NG = {
  max: 3,
  // the other clubs' list strength (+ points on clubStrength), by New Game+ level
  opponents: [0, 3, 5, 8],
  // Prestige Tokens for a verdict, by grade (account-wide; spent in a later milestone, never on match power)
  tokens: { C: 0, B: 1, A: 2, S: 3, "S+": 5 },
  // NG+1: a Hall of Famer comes back as a young Legacy Prospect; NG+2 also a Legacy mentor (bible §34)
  legacyFrom: 1,
  mentorFrom: 2,
  prospectAge: [18, 20],
  prospectPot: 1.45
  // the draft's best potential: a head start, no guaranteed elite
};
const NG_TEXT = {
  tab: "Verdict",
  none: "The verdict comes at the end of Year 25. Until then, every season counts towards it.",
  postgame: "The club plays on after Year 25: the Legends Cup is open, and New Game+ can start any time.",
  start: "Start New Game+",
  startSub: (n) => `A new club in an empty slot at New Game+ ${n}. This club stays in its slot as it is.`,
  maxed: "New Game+ 3 is the last: this lineage is complete.",
  notYet: "New Game+ opens with the Year-25 verdict.",
  carry: (n) => [
    "Your secrets, achievements, Prestige Tokens and records stay with you (they belong to the account).",
    "The Hall of Fame and its history come along to the new club.",
    "Any Works Gods and CEO Banx follow the club.",
    n >= NG.legacyFrom ? "Choose one Hall of Famer: they come back as a young Legacy Prospect." : null,
    n >= NG.mentorFrom ? "A Hall of Famer also joins as the Legacy mentor for five seasons." : null,
    `Opponents are stronger (+${NG.opponents[Math.min(NG.max, n)]} list strength).`
  ].filter(Boolean),
  trueEnding: "The Immortal Club: the true FOOTYWORKS ending. Every secret, every God, the Pantheon Cup. There is nothing left to find."
};
export {
  CATEGORIES,
  ENDING,
  GRADE_BANDS,
  NG,
  NG_TEXT
};
