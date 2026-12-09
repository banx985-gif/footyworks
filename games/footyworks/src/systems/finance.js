import { EconomySystem } from "../../../../core/EconomySystem.js";
import { Rng } from "../../../../core/Rng.js";
import { CALENDAR, ROUND_DAY } from "../../data/calendar.js";
import { PLAYER } from "../../data/leagues.js";
import { RIVAL_RULES, rivalOfClub } from "../../data/promotion.js";
import { CURRENCY, START_CASH, CAPS, CAP_RULES, EMERGENCY, LEAGUE_SCALE, COSTS, INCOME, GATE, MEMBERS, PAY_TALKS, MONTH_DAYS, bandById, feeById, tierOf, money } from "../../data/finance.js";
import { listOf, overall } from "./squad.js";
import { seasonOf } from "./season.js";
import { positionOf } from "./league.js";
import { FORM } from "../../data/season.js";
import { PLAYER_MODEL } from "../../data/positions.js";
import { staffWagesMonthly } from "./staff.js";
import { boostPct as facPct, boostMult as facMult } from "./effects.js";
const C = "credits";
const absDay = (data, day = data.date?.day ?? 1) => ((data.date?.year ?? 1) - 1) * CALENDAR.daysPerYear + day;
const leagueKey = (data) => data.league in CAPS ? data.league : "country";
const scale = (data) => LEAGUE_SCALE[leagueKey(data)] ?? 1;
const moneyScale = scale;
const feeOf = (data, id = financeOf(data).fee) => Math.round(feeById(id).fee * (MEMBERS.feeScale?.[leagueKey(data)] ?? 1));
const memberTarget = (data) => MEMBERS.target?.[leagueKey(data)] ?? MEMBERS.start;
const books = /* @__PURE__ */ new WeakMap();
function bookOf(data) {
  let e = books.get(data);
  if (e && e._fin === data.finance) return e;
  const f = data.finance;
  e = new EconomySystem({ currencies: CURRENCY, now: () => absDay(data), maxLines: 400, debt: { warnBelow: 0, limit: -ceilingOf(data), monthlyInterestPct: EMERGENCY.interestPct, closureMonths: Infinity, blockedWhileNegative: EMERGENCY.blocked } });
  if (f?.book) e.load(f.book);
  e._fin = f;
  books.set(data, e);
  return e;
}
const sync = (data, e) => {
  data.finance.book = e.serialize();
};
function pay(data, amount, reason, category) {
  const e = bookOf(data);
  e.debt.limit = -ceilingOf(data);
  const line = e.add(C, amount, reason, category);
  sync(data, e);
  return line;
}
function capOf(data, year = data.date?.year ?? 1) {
  const base = CAPS[leagueKey(data)];
  const tight = data.finance?.tightCapYear === year ? 1 - EMERGENCY.tighterCapPct / 100 : 1;
  return Math.round(base * tight / 100) * 100;
}
const ceilingOf = (data) => Math.round(CAPS[leagueKey(data)] * EMERGENCY.ceilingPct / 100);
const salaryTotal = (list) => list.reduce((t, p) => t + (p.salary ?? 0), 0);
function capInfo(data) {
  const list = listOf(data);
  const cap = capOf(data);
  const total = salaryTotal(list);
  return { cap, total, room: cap - total, relief: Math.round(cap * CAP_RULES.reliefPct / 100), over: total > cap, use: total / cap };
}
function setSalaries(list, cap, startUse = CAP_RULES.startUse) {
  const need = list.filter((p) => !(p.salary > 0));
  if (!need.length) return list;
  const mean = list.reduce((t, p) => t + overall(p), 0) / list.length;
  const w = need.map((p) => Math.max(0.4, 1 + (overall(p) - mean) / 22) * (p.founder ? 1.25 : 1));
  const pot = cap * startUse - salaryTotal(list.filter((p) => p.salary > 0));
  const sw = w.reduce((a, b) => a + b, 0);
  need.forEach((p, i) => {
    p.salary = Math.max(CAP_RULES.minSalary, Math.round(pot * w[i] / sw / 100) * 100);
  });
  return list;
}
function financeOf(data) {
  if (data.finance && data.finance.book) return data.finance;
  seasonOf(data);
  const year = data.date.year;
  const day = data.date.day;
  data.reputation ??= 50;
  data.finance = {
    book: null,
    members: MEMBERS.start,
    ticket: "fair",
    fee: "standard",
    debtDays: 0,
    // days in a row deeper than the rescue line
    rescues: [],
    tightCapYear: null,
    driveYear: null,
    // this year's pay talks and registration; a save past those days counts them as done
    talks: { year, asks: [], done: day > PAY_TALKS.day },
    registered: day > CAP_RULES.registerDay ? { year, ok: true, total: 0, cap: 0, late: true } : null,
    seasonStart: { year, members: MEMBERS.start }
  };
  setSalaries(listOf(data), capOf(data));
  pay(data, START_CASH, "Starting cash", "start");
  const fee = feeById(data.finance.fee).fee;
  pay(data, data.finance.members * fee, `Memberships: ${data.finance.members} × ${fee}`, "members");
  if (data.finance.registered?.late) data.finance.registered.total = capInfo(data).total;
  return data.finance;
}
const receive = (data, amount, reason, category) => (financeOf(data), pay(data, Math.abs(amount), reason, category));
const balanceOf = (data) => (financeOf(data), bookOf(data).balance(C));
const ledgerOf = (data) => (financeOf(data), bookOf(data).ledger);
const inDebt = (data) => balanceOf(data) < 0;
const blocked = (data, kind) => inDebt(data) && EMERGENCY.blocked.includes(kind);
const rescueLine = (data) => -Math.round(ceilingOf(data) * EMERGENCY.rescueAtPct / 100);
const reconcile = (data) => (financeOf(data), bookOf(data).reconcile());
function totals(data, year = data.date.year) {
  financeOf(data);
  const from = (year - 1) * CALENDAR.daysPerYear + 1;
  return bookOf(data).totals(C, from, from + CALENDAR.daysPerYear - 1);
}
const unsettledOf = (data, p) => !!p && p.unsettled === data.date?.year;
const membersOf = (data) => financeOf(data).members;
const tierNow = (data) => tierOf(membersOf(data));
function financeDay(data, day) {
  const f = financeOf(data);
  const year = data.date.year;
  const season = seasonOf(data);
  const out = [];
  const say = (text, good = null) => out.push({ kind: "money", text, good });
  const k = scale(data);
  if (day === 1) {
    const fee = feeById(f.fee);
    const band = bandById(f.ticket);
    const renew = Math.round(f.members * MEMBERS.renewPct * fee.renew * band.members / 100);
    const last = data.records?.years?.[year - 1];
    const pos = last?.ladder ?? 4.5;
    const flag = (data.records?.premiershipYears ?? []).includes(year - 1);
    const want = memberTarget(data) * (1 + MEMBERS.perLadder * (4.5 - pos) + (flag ? MEMBERS.flag : 0)) * fee.renew * band.members * facMult(data, "members");
    const joined = Math.max(Math.round(MEMBERS.newPerYear * fee.renew * band.members * facMult(data, "members")), Math.round((want - renew) * MEMBERS.catchUp));
    f.members = renew + joined;
    f.seasonStart = { year, members: f.members };
    f.talks = { year, asks: [], done: false };
    f.registered = null;
    pay(data, f.members * feeOf(data, fee.id), `Memberships: ${f.members} × ${feeOf(data, fee.id)}`, "members");
    say(`${f.members.toLocaleString("en-AU")} members this year (${tierOf(f.members).name})`, true);
  }
  if (day === PAY_TALKS.day && f.talks.year === year && !f.talks.done && !f.talks.asks.length) {
    f.talks.asks = makeTalks(data);
    if (f.talks.asks.length) say(`${f.talks.asks.length} players want a pay rise: Finance → Cap`);
  }
  if (day === INCOME.sponsorLaunchDay) {
    const sp = Math.round(INCOME.sponsorBase * k / 2 * facMult(data, "sponsor"));
    pay(data, sp, "Local sponsor (launch)", "sponsors");
    say(`Sponsor launch: +${money(sp)}`, true);
  }
  if (day === INCOME.sponsorSecondDay) pay(data, Math.round(INCOME.sponsorBase * k / 2 * facMult(data, "sponsor")), "Local sponsor (mid-season)", "sponsors");
  if (day === ROUND_DAY(1) - 6) {
    pay(data, INCOME.grant * k, "League grant", "grants");
    say(`League grant: +${money(INCOME.grant * k)}`, true);
  }
  if (day === CAP_RULES.registerDay && !(f.registered?.year === year)) out.push(...register(data).lines.map((text) => ({ kind: "money", text })));
  const round = season.fixture.find((r) => r.day === day);
  const game = round?.games.find((g) => g.home === PLAYER || g.away === PLAYER);
  if (game?.home === PLAYER) {
    const g = gateFor(data, game.away);
    pay(data, g.gate, `Gate, Round ${round.round}: ${g.crowd.toLocaleString("en-AU")} × ${g.price}`, "gate");
    pay(data, INCOME.merchPerHome * k, `Canteen & merchandise, Round ${round.round}`, "merch");
  } else if (game) pay(data, -Math.round(COSTS.travelAway * k * (1 - Math.min(100, facPct(data, "travel")) / 100)), `Travel, Round ${round.round}`, "travel");
  if (day % MONTH_DAYS === 0) out.push(...monthEnd(data));
  const bal = balanceOf(data);
  f.debtDays = bal < rescueLine(data) ? f.debtDays + 1 : 0;
  if (f.debtDays >= EMERGENCY.rescueDays) out.push(...rescue(data));
  return out;
}
function monthEnd(data) {
  const out = [];
  const k = scale(data);
  const list = listOf(data);
  const wages = Math.round(salaryTotal(list) / CALENDAR.monthsPerYear);
  pay(data, -wages, "Player salaries", "salaries");
  pay(data, -staffWagesMonthly(data) * k, "Support staff", "staff");
  pay(data, -COSTS.operationsMonthly * k, "Running costs", "operations");
  pay(data, -COSTS.medicalMonthly * k, "Medical", "medical");
  if (facPct(data, "merch") > 0) pay(data, Math.round(facPct(data, "merch") * k), "Merch Shop", "merch");
  const e = bookOf(data);
  const before = e.balance(C);
  e.monthEnd();
  sync(data, e);
  const interest = before - e.balance(C);
  const bal = e.balance(C);
  out.push({ kind: "money", text: `Month end: wages ${money(wages)} paid · cash ${money(bal)}${interest ? ` (interest ${money(interest)})` : ""}`, good: bal >= 0 });
  if (bal < 0) out.push({ kind: "money", text: `In Emergency Credit: building and costly research are on hold`, good: false });
  return out;
}
function rescue(data) {
  const f = data.finance;
  const bal = balanceOf(data);
  const clear = Math.round(-bal * EMERGENCY.rescueClearsPct / 100);
  pay(data, clear, "Rescue Committee: debt restructured", "rescue");
  data.reputation = Math.round(data.reputation * (1 - EMERGENCY.reputationLossPct / 100) * 10) / 10;
  f.tightCapYear = data.date.year + 1;
  f.rescues.push({ year: data.date.year, day: data.date.day, cleared: clear });
  f.debtDays = 0;
  return [{ kind: "money", text: "The Rescue Committee has stepped in (Finance has the details)", good: false, rescue: true }];
}
function gateFor(data, opponent = null) {
  const f = financeOf(data);
  const band = bandById(f.ticket);
  const k = scale(data);
  const lift = Math.max(0.6, 1 + GATE.memberLift * (f.members / memberTarget(data) - MEMBERS.start / MEMBERS.target.country));
  const s = seasonOf(data);
  const pos = s.results && Object.keys(s.results).length ? positionOf(data) : 4.5;
  const form = 1 + FORM.crowdPerLadder * (4.5 - pos);
  const more = facMult(data, "crowd") * (opponent && rivalOfClub(opponent)?.league === (data.league ?? "country") ? RIVAL_RULES.crowd : 1);
  const cap = Math.round(GATE.capacity * k * more);
  const crowd = Math.max(100, Math.min(cap, Math.round(GATE.baseCrowd * k * lift * band.crowd * form * more)));
  return { crowd, price: band.price, gate: Math.round(crowd * band.price * facMult(data, "gate")), full: crowd >= cap };
}
function makeTalks(data) {
  const list = listOf(data);
  const rng = new Rng(`talks:${data.seed}:${data.date.year}`);
  const best = list.filter((p) => !p.founder).sort((a, b) => overall(b) - overall(a)).slice(0, PAY_TALKS.asks + 2);
  const pick = rng.shuffle(best).slice(0, PAY_TALKS.asks);
  const [lo, hi] = PAY_TALKS.risePct;
  const asks = pick.map((p) => ({ id: p.id, from: p.salary, rise: (lo + rng.next() * (hi - lo)) / 100 }));
  const room = capInfo(data).room;
  const want = asks.reduce((t, a) => t + a.from * a.rise, 0);
  const grow = want > 0 && want < room * PAY_TALKS.overRoom ? room * PAY_TALKS.overRoom / want : 1;
  return asks.map((a) => ({ id: a.id, from: a.from, to: Math.round(a.from * (1 + Math.min(PAY_TALKS.maxRise, a.rise * grow)) / 100) * 100, state: "asked" }));
}
const talksOf = (data) => {
  const f = financeOf(data);
  return f.talks.year === data.date.year ? f.talks.asks : [];
};
const playerOf = (data, id) => listOf(data).find((p) => p.id === id) ?? null;
function answerTalk(data, id, yes) {
  const f = financeOf(data);
  const a = talksOf(data).find((x) => x.id === id);
  if (!a || a.state !== "asked") return { ok: false, why: "Nothing to answer" };
  if (f.registered?.year === data.date.year) return { ok: false, why: "The list is already registered" };
  const p = playerOf(data, id);
  a.state = yes ? "yes" : "no";
  if (yes) {
    p.salary = a.to;
    delete p.unsettled;
  } else p.unsettled = data.date.year;
  p.morale = Math.max(0, Math.min(100, (p.morale ?? 60) + (yes ? PLAYER_MODEL.morale.payYes : PLAYER_MODEL.morale.payNo)));
  if (talksOf(data).every((x) => x.state !== "asked")) f.talks.done = true;
  return { ok: true };
}
function takeBack(data, id) {
  const f = financeOf(data);
  const a = talksOf(data).find((x) => x.id === id);
  if (!a || a.state !== "yes") return { ok: false, why: "Nothing to take back" };
  if (f.registered?.year === data.date.year) return { ok: false, why: "The list is already registered" };
  const p = playerOf(data, id);
  p.salary = a.from;
  p.unsettled = data.date.year;
  a.state = "taken";
  return { ok: true };
}
function register(data) {
  const f = financeOf(data);
  const year = data.date.year;
  const lines = [];
  for (const a of talksOf(data)) if (a.state === "asked") answerTalk(data, a.id, false);
  const undone = [];
  let info = capInfo(data);
  if (info.over) {
    const yes = talksOf(data).filter((a) => a.state === "yes").reverse();
    for (const a of yes) {
      if (!capInfo(data).over) break;
      takeBack(data, a.id);
      undone.push(a.id);
    }
  }
  const cuts = [];
  if (capInfo(data).over) {
    const paid = listOf(data).filter((p) => !p.founder).sort((a, b) => b.salary - a.salary);
    for (const p of paid) {
      const over = capInfo(data).total - capOf(data);
      if (over <= 0) break;
      const cut = Math.min(Math.ceil(over / 100) * 100, Math.round(p.salary * CAP_RULES.boardCutPct / 100 / 100) * 100);
      if (p.salary - cut < CAP_RULES.minSalary) continue;
      p.salary -= cut;
      p.unsettled = year;
      cuts.push({ id: p.id, cut });
    }
    if (cuts.length) lines.push(`The board cut ${cuts.length} salar${cuts.length > 1 ? "ies" : "y"} to fit the cap: those players are unsettled`);
  }
  info = capInfo(data);
  let fine = 0;
  if (undone.length) {
    fine = Math.round(capOf(data) * CAP_RULES.overCapFinePct / 100);
    pay(data, -fine, "League fine: list over the salary cap", "fines");
    lines.push(`Over the cap! The board undid ${undone.length} pay rise${undone.length > 1 ? "s" : ""} and the league fined you ${money(fine)}`);
  }
  f.registered = { year, ok: !info.over, total: info.total, cap: info.cap, undone, cuts, fine };
  f.talks.done = true;
  lines.push(info.over ? `List NOT registered: ${money(info.total)} is over the ${money(info.cap)} cap` : `List registered: ${money(info.total)} of the ${money(info.cap)} cap`);
  return { ok: !info.over, undone, fine, lines };
}
function setTicket(data, id) {
  financeOf(data).ticket = bandById(id).id;
}
function setFee(data, id) {
  financeOf(data).fee = feeById(id).id;
}
function driveState(data) {
  const f = financeOf(data);
  const d = data.date.day;
  const cost = Math.round(MEMBERS.drive.cost * scale(data));
  if (d < MEMBERS.drive.from || d > MEMBERS.drive.to) return { ok: false, cost, why: "Drives run in pre-season (Days 1–42)" };
  if (f.driveYear === data.date.year) return { ok: false, cost, why: "One drive a year: done this year" };
  if (balanceOf(data) < cost) return { ok: false, cost, why: `Needs ${money(cost)} in the bank` };
  return { ok: true, cost };
}
function membershipDrive(data) {
  const s = driveState(data);
  if (!s.ok) return s;
  const f = data.finance;
  const fee = feeById(f.fee);
  const add = Math.round(MEMBERS.drive.members * fee.renew * bandById(f.ticket).members);
  pay(data, -s.cost, "Membership drive", "marketing");
  f.members += add;
  pay(data, add * feeOf(data, fee.id), `New members: ${add} × ${feeOf(data, fee.id)}`, "members");
  f.driveYear = data.date.year;
  return { ok: true, added: add, cost: s.cost };
}
function spend(data, amount, reason, category, kind = null) {
  if (kind && blocked(data, kind)) return { ok: false, why: "Not while the club is in Emergency Credit" };
  pay(data, -Math.abs(amount), reason, category);
  return { ok: true };
}
const financeLine = (data) => {
  const i = capInfo(data);
  return `cash ${money(balanceOf(data))} · cap ${money(i.total)}/${money(i.cap)} · members ${membersOf(data)}`;
};
export {
  answerTalk,
  balanceOf,
  blocked,
  capInfo,
  capOf,
  ceilingOf,
  driveState,
  feeOf,
  financeDay,
  financeLine,
  financeOf,
  gateFor,
  inDebt,
  ledgerOf,
  memberTarget,
  membersOf,
  membershipDrive,
  moneyScale,
  receive,
  reconcile,
  register,
  rescueLine,
  salaryTotal,
  setFee,
  setSalaries,
  setTicket,
  spend,
  takeBack,
  talksOf,
  tierNow,
  totals,
  unsettledOf
};
