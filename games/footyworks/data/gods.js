const GOD_IDS = ["GOD1", "GOD2", "GOD3", "GOD4", "GOD5"];
const GODS = [
  {
    id: "GOD1",
    name: "Bolt",
    title: "God of Tinkering",
    role: "Rebounding Defender / Utility",
    positions: ["HBF", "UT"],
    stats: { kick: 92, hands: 90, contest: 84, athletic: 88, iq: 95 },
    blessing: { name: "Tinker’s Touch", text: "Training focus gains +10% for the whole list while Bolt is at the club.", effect: { key: "focusXp", pct: 10 } },
    secret: "SEC-GOD-01",
    art: "special_portrait_02",
    chibi: "god_bolt",
    loop: ["F02", "F04", "F01"]
  },
  {
    id: "GOD2",
    name: "Jinx",
    title: "Goddess of Luck",
    role: "Small Forward",
    positions: ["FP", "HFF"],
    stats: { kick: 93, hands: 92, contest: 78, athletic: 92, iq: 93 },
    blessing: { name: "Lucky Bounce", text: "Once a quarter, a close contest she loses is played again.", fx: { reroll: 1, snapSd: 0.88 } },
    secret: "SEC-GOD-02",
    art: "special_portrait_03",
    chibi: "god_jinx",
    loop: ["F01", "F05", "F02"]
  },
  {
    id: "GOD3",
    name: "Zip",
    title: "God of Speed",
    role: "Wing / Midfielder",
    positions: ["W", "C"],
    stats: { kick: 90, hands: 91, contest: 80, athletic: 95, iq: 91 },
    blessing: { name: "Lightning Legs", text: "+6% speed through the chain and 20% less tiredness for Zip.", fx: { chain: 0.94, fatigue: 0.8 } },
    secret: "SEC-GOD-03",
    art: "special_portrait_04",
    chibi: "god_zip",
    loop: ["F04", "F02", "F05"]
  },
  {
    id: "GOD4",
    name: "Kaching",
    title: "God of Fortune",
    role: "Ruck / Forward",
    positions: ["RK", "FF"],
    stats: { kick: 86, hands: 85, contest: 95, athletic: 84, iq: 90 },
    blessing: { name: "Golden Crowd", text: "+8% home gate takings while Kaching is in the 23.", effect: { key: "gate", pct: 8, selected: true } },
    secret: "SEC-GOD-04",
    art: "special_portrait_05",
    chibi: "god_kaching",
    loop: ["F05", "F01", "F04"]
  },
  {
    id: "GOD5",
    name: "Havoc",
    title: "God of Chaos",
    role: "Forward / Midfielder",
    positions: ["CHF", "IM"],
    stats: { kick: 95, hands: 93, contest: 92, athletic: 93, iq: 94 },
    blessing: { name: "Chaos Ball", text: "Wild last quarters (+12% in the final quarter) and impossible goals (harder shots go in).", fx: { q4: 12, hardShot: 0.85 } },
    secret: "SEC-GOD-05",
    art: "special_portrait_06",
    chibi: "god_havoc",
    loop: ["F02", "F01", "F05", "F04"],
    after: ["GOD1", "GOD2", "GOD3", "GOD4"]
    // never before the other four (bible §12)
  }
];
const godById = (id) => GODS.find((g) => g.id === id) ?? null;
const CEO_BANX = {
  id: "CEO",
  name: "CEO Banx",
  role: "Club President / Football Director",
  perk: { name: "Banx Backing", text: "Sponsor cash +6% and contract asks 5% lower (goodwill). Never changes a match.", sponsorPct: 6, goodwillPct: 5 },
  secret: "SEC-BANX-01",
  art: "special_portrait_01",
  chibi: "chibi_71_aaron_banx_games_founder",
  loop: ["F05", "F04", "F01", "F02"],
  arrival: "The founder of Banx Games drops by to see what you’ve built, and stays on as club president."
};
const GOD_RULES = {
  age: 27,
  // the Gods never age or retire
  contractYears: 50,
  // and never leave
  morale: 90,
  arrival: (g) => `${g.name}, ${g.title}, has arrived at the club! Blessing: ${g.blessing.name}.`
};
const DIVINE = { facility: "F35", perLevel: 0.25 };
const GODS_TEXT = {
  help: "The five Works Gods and CEO Banx are outside the normal 50. Each comes from its own secret, never bought. A God plays like a special player with a blessing; Havoc only comes after the other four. CEO Banx is the club president: Banx Backing gives sponsor cash and contract goodwill, never match strength. Once found, any of them can be invited to your other clubs from Club → Secrets."
};
export {
  CEO_BANX,
  DIVINE,
  GODS,
  GODS_TEXT,
  GOD_IDS,
  GOD_RULES,
  godById
};
