import { CALENDAR, ROUND_DAY } from "./calendar.js";
const CURRENCY = { credits: { name: "Credits", short: "Cr" } };
const START_CASH = 12e4;
const CAPS = { country: 18e4, regional: 3e5, state: 55e4, national: 9e5, premier: 14e5 };
const CAP_RULES = {
  registerDay: ROUND_DAY(1) - 1,
  // the list is registered the day before Round 1 (when selection locks)
  reliefPct: 3,
  // the emergency injury relief pool (bible §15): used by injury replacements from Milestone 8
  overCapFinePct: 2,
  boardCutPct: 15,
  // still over with no rises to undo (a tighter cap after a rescue): the board cuts the best-paid by up to 15% // the league's fine when the board has to undo pay rises to register the list
  startUse: 0.9,
  // a new club's 26 are paid 90% of the cap between them
  minSalary: 2500
  // nobody earns less (Country money)
};
const EMERGENCY = {
  ceilingPct: 20,
  interestPct: 1.5,
  rescueAtPct: 80,
  rescueDays: 84,
  rescueClearsPct: 50,
  // the committee clears half the debt (the rest stays as Emergency Credit)
  reputationLossPct: 12,
  tighterCapPct: 10,
  // next season's cap is 10% lower
  blocked: ["facility", "research"]
  // spending kinds blocked while in Emergency Credit
};
const LEAGUE_SCALE = { country: 1, regional: 1.6, state: 2.8, national: 4.6, premier: 7.2 };
const COSTS = {
  staffMonthly: 1400,
  // the old flat staff bill; since Milestone 14 the hired staff's wages (five Standard = 1,400)
  operationsMonthly: 700,
  // grounds, power, insurance
  medicalMonthly: 250,
  travelAway: 700
  // every away round
};
const INCOME = {
  grant: 24e3,
  // the league grant, paid on Day 43 (home & away starts)
  sponsorBase: 3e4,
  // the club's local sponsor: half at the launch (Day 14), half after Round 7 (full sponsors come later)
  sponsorLaunchDay: 14,
  sponsorSecondDay: ROUND_DAY(7) + 1,
  merchPerHome: 900,
  // canteen and merchandise every home round
  prize: { premiership: 3e4, runnerUp: 14e3, finals: 6e3 }
  // paid by the finals (Milestone 8)
};
const GATE = {
  baseCrowd: 1200,
  // a Country home round
  capacity: 2600,
  // the Main Oval at Level 1
  memberLift: 0.6
  // Milestone 34: +60% crowd for a full league-typical membership (members ÷ MEMBERS.target − 0.56)
  // the ladder's effect: data/season.js FORM.crowdPerLadder (Milestone 8)
};
const TICKET_BANDS = [
  { id: "cheap", label: "Cheap", price: 8, crowd: 1.22, members: 1.04, line: "Bigger crowds, happier members." },
  { id: "fair", label: "Fair", price: 11, crowd: 1, members: 1, line: "The usual price." },
  { id: "pricey", label: "Pricey", price: 15, crowd: 0.74, members: 0.95, line: "More per ticket, fewer through the gate." }
];
const MEMBERS = {
  start: 420,
  renewPct: 88,
  // members who renew each year (before the price's effect)
  fees: [
    { id: "low", label: "Low", fee: 45, renew: 1.05, line: "More renew and join." },
    { id: "standard", label: "Standard", fee: 60, renew: 1, line: "The usual fee." },
    { id: "high", label: "High", fee: 80, renew: 0.9, line: "More per member, fewer renew." }
  ],
  newPerYear: 70,
  // new members each year before the fee's effect, at least
  // Milestone 34 (the 25-year soak found members stuck near 600 for 25 years): each Day 1, people join until the club is
  // half-way to what its league and last season bring: target × (1 + perLadder × (4.5 − last ladder) + flag if premiers).
  target: { country: 750, regional: 1700, state: 4e3, national: 8500, premier: 16e3 },
  perLadder: 0.07,
  // 1st: +24%, 8th: −24%
  flag: 0.15,
  // a premiership: +15% more
  catchUp: 0.5,
  // half the gap each year
  // the fee per member by league: the same everywhere now (it followed LEAGUE_SCALE while members never grew); bigger
  // leagues bring more members instead
  feeScale: { country: 1, regional: 1, state: 1, national: 1, premier: 1 },
  drive: { cost: 6e3, members: 110, from: 1, to: 42, perYear: 1, line: "A pre-season membership drive: costs 6,000, about 110 new members." }
};
const TIER_GROUPS = ["Local", "Regional", "State", "National", "Premier"];
const TIER_MEMBERS = [0, 450, 600, 800, 1e3, 1250, 1500, 1800, 2150, 2550, 3e3, 3500, 4100, 4800, 5600, 6500, 7500, 8700, 1e4, 11500, 13e3, 15e3, 17500, 2e4, 24e3];
const PAY_TALKS = {
  day: 8,
  asks: 5,
  risePct: [25, 55],
  // each asks for this much more (whole hundreds)
  overRoom: 1.15,
  // yes to all of them always passes the cap room by 15% or more
  maxRise: 0.9,
  unsettledStat: 3,
  line: "Answer before Round 1: the list is registered against the cap the day before."
};
const FINANCE_TEXT = {
  title: "Finance",
  help: "Money comes in from memberships, the gate, the canteen, sponsors and the league grant; salaries are paid every month with staff, running costs and travel. Below zero the club is in Emergency Credit (up to 20% of the salary cap, 1.5% interest a month): building and costly research stop, and too deep for too long brings the Rescue Committee. The salary cap is a hard limit when the list is registered the day before Round 1.",
  rescue: "The Rescue Committee has stepped in: half the debt is cleared, the club loses 12% reputation and next season’s cap is 10% tighter. Your club carries on."
};
const MONTH_DAYS = CALENDAR.daysPerMonth;
const tierOf = (members) => {
  let i = 0;
  while (i + 1 < TIER_MEMBERS.length && members >= TIER_MEMBERS[i + 1]) i++;
  return { index: i, group: TIER_GROUPS[Math.floor(i / 5)], level: i % 5 + 1, name: `${TIER_GROUPS[Math.floor(i / 5)]} ${i % 5 + 1}`, next: TIER_MEMBERS[i + 1] ?? null };
};
const bandById = (id) => TICKET_BANDS.find((b) => b.id === id) ?? TICKET_BANDS[1];
const feeById = (id) => MEMBERS.fees.find((f) => f.id === id) ?? MEMBERS.fees[1];
const money = (n) => {
  const a = Math.abs(Math.round(n));
  const s = a >= 1e6 ? `${(a / 1e6).toFixed(a >= 1e7 ? 1 : 2)}M` : a >= 1e4 ? `${Math.round(a / 1e3)}k` : a.toLocaleString("en-AU");
  return `${n < 0 ? "−" : ""}${s}`;
};
const moneyFull = (n) => `${n < 0 ? "−" : ""}${Math.abs(Math.round(n)).toLocaleString("en-AU")}`;
export {
  CAPS,
  CAP_RULES,
  COSTS,
  CURRENCY,
  EMERGENCY,
  FINANCE_TEXT,
  GATE,
  INCOME,
  LEAGUE_SCALE,
  MEMBERS,
  MONTH_DAYS,
  PAY_TALKS,
  START_CASH,
  TICKET_BANDS,
  TIER_GROUPS,
  TIER_MEMBERS,
  bandById,
  feeById,
  money,
  moneyFull,
  tierOf
};
