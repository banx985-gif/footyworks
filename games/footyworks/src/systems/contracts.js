import { Rng } from "../../../../core/Rng.js";
import { CONTRACT, RETIRE, DELIST, FREE_AGENTS, LIST_RULES } from "../../data/contracts.js";
import { CAP_RULES } from "../../data/finance.js";
import { CALENDAR } from "../../data/calendar.js";
import { START_LIST, SECOND } from "../../data/positions.js";
import { listOf, overall, selectionOf, makePlayer } from "./squad.js";
import { nameFor, nudgeMorale } from "./players.js";
import { capOf, spend } from "./finance.js";
import { ceoPct } from "./gods.js";
const listCount = (list) => list.filter((p) => !p.god).length;
import { clubStrength, clubListOf, changeClub } from "./clubs.js";
import { seasonOf } from "./season.js";
import { PLAYER } from "../../data/leagues.js";
import { namedPool, markRecruited } from "./named.js";
import { retireLegacy } from "./legacy.js";
const round100 = (n) => Math.round(n / 100) * 100;
const roleById = (id) => CONTRACT.roles.find((r) => r.id === id) ?? CONTRACT.roles[2];
const dayOf = (data) => data.date?.day ?? 1;
function ensureContracts(data) {
  const list = listOf(data);
  if (list.every((p) => p.contract)) return list;
  const rng = new Rng(`contracts:${data.seed}`);
  for (const p of list) {
    if (p.contract) continue;
    const roll = (lo, hi) => lo + Math.floor(rng.next() * (hi - lo + 1));
    const band = p.age <= 22 ? "young" : p.age <= 29 ? "prime" : "old";
    const years = p.founder ? CONTRACT.founderYears : p.drafted ? CONTRACT.rookieYears + (p.drafted.year === data.date.year ? 1 : 0) : roll(...CONTRACT.startYears[band]);
    p.contract = { years, role: null };
  }
  return list;
}
function contractsOf(data) {
  ensureContracts(data);
  const year = data.date?.year ?? 1;
  if (!data.contracts || data.contracts.year !== year) data.contracts = { year, talks: {}, freeAgents: [], retired: [], left: [], delisted: [], signed: [] };
  return data.contracts;
}
const listAvg = (data) => {
  const list = listOf(data);
  return list.reduce((t, p) => t + overall(p), 0) / list.length;
};
function roleFor(data, p) {
  const sel = selectionOf(data);
  const in23 = Object.values(sel.roles ?? {}).includes(p.id) || (sel.bench ?? []).includes(p.id);
  const ov = overall(p);
  if (in23 && ov >= listAvg(data) + 8) return "star";
  if (in23) return "best23";
  return p.age <= 20 ? "dev" : "depth";
}
function askOf(data, p, role = roleFor(data, p), years = 1, pct = 100) {
  const cap = capOf(data);
  const base = cap * CONTRACT.askBase * Math.max(0.3, 1 + CONTRACT.askPerPoint * (overall(p) - listAvg(data)));
  const yearsOff = p.age >= 27 ? (Math.min(3, years) - 1) * CONTRACT.yearsDiscountPct : 0;
  const ask = base * roleById(role).askPct * (100 - yearsOff) * pct * (100 - ceoPct(data, "goodwill")) / 100 / 100 / 100 / 100;
  return Math.max(CAP_RULES.minSalary, round100(ask));
}
const expiringOf = (data) => ensureContracts(data).filter((p) => p.contract.years <= 1);
const contractsOpen = (data) => dayOf(data) >= FREE_AGENTS.day && dayOf(data) <= FREE_AGENTS.until;
const delistOpen = (data) => dayOf(data) >= DELIST.from && dayOf(data) <= DELIST.to;
const giveOf = (data, p) => Math.round(new Rng(`give:${data.seed}:${data.date.year}:${p.id}`).next() * 20);
function talkOf(data, id) {
  const c = contractsOf(data);
  c.talks[id] ??= { state: "open", counters: CONTRACT.counters, offerPct: 100 };
  return c.talks[id];
}
const find = (data, id) => listOf(data).find((p) => p.id === id) ?? null;
function resign(data, id, years) {
  const p = find(data, id);
  if (!p || p.contract.years > 1) return { ok: false, why: "Their contract has more than a year to run" };
  if (!contractsOpen(data)) return { ok: false, why: "Contracts open on Day 232" };
  const t = talkOf(data, id);
  if (t.state !== "open") return { ok: false, why: t.state === "signed" ? "Already signed" : "They are leaving" };
  const maxYears = p.age >= 30 ? 2 : p.age >= 26 ? 3 : CONTRACT.maxYears;
  const y = Math.max(1, Math.min(maxYears, years | 0));
  const role = roleFor(data, p);
  const salary = askOf(data, p, role, y, t.offerPct);
  Object.assign(t, { state: "signed", years: y, salary, role });
  p.contract = { years: 1 + y, role, next: salary };
  nudgeMorale(p, CONTRACT.moraleYes);
  contractsOf(data).signed.push(p.id);
  return { ok: true, salary, years: y };
}
function counter(data, id) {
  const p = find(data, id);
  const t = talkOf(data, id);
  if (!p || t.state !== "open" || t.counters <= 0 || !contractsOpen(data)) return { ok: false, why: "No more counters" };
  t.counters--;
  const want = t.offerPct - CONTRACT.counterPct;
  if (100 - want <= giveOf(data, p)) {
    t.offerPct = want;
    return { ok: true, took: true, offerPct: want };
  }
  nudgeMorale(p, -2);
  return { ok: true, took: false, offerPct: t.offerPct };
}
function letGo(data, id) {
  const p = find(data, id);
  if (!p || p.contract.years > 1) return { ok: false };
  talkOf(data, id).state = "gone";
  return { ok: true };
}
function listCheck(list) {
  const problems = [];
  if (listCount(list) > LIST_RULES.max) problems.push(`over ${LIST_RULES.max} players`);
  if (listCount(list) < LIST_RULES.min) problems.push(`under ${LIST_RULES.min} players`);
  if (list.filter((p) => p.positions.includes("RK")).length < LIST_RULES.minRucks) problems.push(`fewer than ${LIST_RULES.minRucks} rucks`);
  return problems;
}
const monthsLeft = (data) => CALENDAR.monthsPerYear - Math.floor((dayOf(data) - 1) / CALENDAR.daysPerMonth);
function delist(data, id) {
  const p = find(data, id);
  if (!p) return { ok: false, why: "Not on the list" };
  if (!delistOpen(data)) return { ok: false, why: "List changes are open on Days 197–252" };
  if (p.founder) return { ok: false, why: "The Founder stays with the club" };
  const after = listOf(data).filter((x) => x.id !== id);
  const bad = listCheck(after).filter((x) => !x.startsWith("over"));
  if (bad.length) return { ok: false, why: `The list would have ${bad[0]}` };
  const payout = round100((p.salary ?? 0) * monthsLeft(data) * DELIST.payoutPct / 100 / CALENDAR.monthsPerYear);
  if (payout > 0) spend(data, payout, `Payout: ${p.name} delisted`, "payouts");
  data.list = after;
  dropFromSelection(data, id);
  contractsOf(data).delisted.push({ id: p.id, name: p.name, payout });
  return { ok: true, payout };
}
function dropFromSelection(data, id) {
  const s = data.selection;
  if (!s) return;
  for (const [r, pid] of Object.entries(s.roles ?? {})) if (pid === id) delete s.roles[r];
  if (Array.isArray(s.bench)) s.bench = s.bench.filter((x) => x !== id);
  delete data.selection;
}
function makeFreeAgents(data, salt = null) {
  const rng = new Rng(`fa:${data.seed}:${data.date.year}${salt == null ? "" : `:${salt}`}`);
  const s = seasonOf(data);
  const others = s.clubs.filter((c) => c !== PLAYER);
  const base = others.reduce((t, c) => t + clubStrength(c, data.seed), 0) / others.length - FREE_AGENTS.belowLeague;
  const used = new Set(listOf(data).map((p) => p.name));
  const out = [];
  for (let i = 0; i < FREE_AGENTS.generated; i++) {
    const pick = START_LIST[Math.floor(rng.next() * START_LIST.length)];
    const pos = i < LIST_RULES.minRucks ? "RK" : pick;
    const p = makePlayer(rng, { id: `FA${data.date.year}${salt == null ? "" : `r${salt}`}-${i + 1}`, num: 0, positions: [pos, rng.next() < 0.5 ? SECOND[pos] : null], strength: base + (rng.next() * 2 - 1) * FREE_AGENTS.spread });
    p.name = nameFor(rng, used);
    const [a, b] = FREE_AGENTS.ages;
    p.age = a + Math.floor(rng.next() * (b - a + 1));
    p.morale = 60;
    out.push(p);
  }
  for (const p of namedPool(data, "fa")) out.push({ ...p, morale: 60 });
  return out;
}
function refreshFreeAgents(data, salt) {
  if (!contractsOpen(data)) return { ok: false, why: `Free agents are on the market from Day ${FREE_AGENTS.day} to Day ${FREE_AGENTS.until}.` };
  const c = contractsOf(data);
  const named = c.freeAgents.filter((p) => p.named);
  c.freeAgents = [...makeFreeAgents(data, salt).filter((p) => !p.named), ...named];
  return { ok: true, n: c.freeAgents.length - named.length };
}
const freeAgentsOf = (data) => contractsOpen(data) ? contractsOf(data).freeAgents : [];
const freeAgentAsk = (data, p) => askOf(data, p, "depth", 2, FREE_AGENTS.askPct);
function signFreeAgent(data, id) {
  if (!contractsOpen(data)) return { ok: false, why: "Free agents sign in Days 232–252" };
  const c = contractsOf(data);
  const p = c.freeAgents.find((x) => x.id === id);
  if (!p) return { ok: false, why: "Already signed elsewhere" };
  if (listCount(listOf(data)) >= LIST_RULES.max) return { ok: false, why: `The list is full (${LIST_RULES.max})` };
  const salary = addFreeAgent(data, p);
  return { ok: true, salary };
}
function addFreeAgent(data, p) {
  const c = contractsOf(data);
  const list = listOf(data);
  const nums = new Set(list.map((x) => x.num));
  let num = 1;
  while (nums.has(num)) num++;
  const salary = freeAgentAsk(data, p);
  list.push({ ...p, num, fit: "fit", salary, contract: { years: 3, role: "depth" }, signedFA: data.date.year });
  c.freeAgents = c.freeAgents.filter((x) => x.id !== p.id);
  c.signed.push(p.id);
  markRecruited(data, p.named, PLAYER);
  return salary;
}
const retireChance = (age) => RETIRE.byAge[Math.min(38, age)] ?? 0;
function contractsDay(data, day) {
  const out = [];
  if (day === RETIRE.day) {
    const c = contractsOf(data);
    const rng = new Rng(`retire:${data.seed}:${data.date.year}`);
    const going = listOf(data).filter((p) => rng.next() * 100 < retireChance(p.age) && !p.god);
    for (const p of going) {
      c.retired.push({ id: p.id, name: p.name, age: p.age, founder: !!p.founder });
      data.records ??= {};
      (data.records.retired ??= []).push({ name: p.name, year: data.date.year, age: p.age });
    }
    if (going.length) {
      data.list = listOf(data).filter((p) => !going.includes(p));
      for (const p of going) dropFromSelection(data, p.id);
      out.push({ kind: "contracts", text: `${going.map((p) => `${p.name} (${p.age})`).join(", ")} ${going.length > 1 ? "retire" : "retires"}.` });
      out.push(...retireLegacy(data, going));
    }
    c.freeAgents = makeFreeAgents(data);
    const n = expiringOf(data).length;
    out.push({ kind: "contracts", text: `Contracts are open: ${n} contract${n === 1 ? "" : "s"} end this year, and ${c.freeAgents.length} free agents are looking for a club.`, open: true });
  }
  if (day === FREE_AGENTS.until + 1) {
    const c = contractsOf(data);
    const undecided = expiringOf(data).filter((p) => talkOf(data, p.id).state === "open" && !p.founder).sort((a, b) => overall(b) - overall(a));
    const kept = [];
    for (const p of undecided) {
      const role = roleFor(data, p);
      const staying = listOf(data).length - expiringOf(data).filter((x) => talkOf(data, x.id).state !== "signed" && !x.founder).length;
      const rucksStaying = listOf(data).filter((x) => x.positions.includes("RK") && !(expiringOf(data).includes(x) && talkOf(data, x.id).state !== "signed" && !x.founder)).length;
      const lastRuck = p.positions.includes("RK") && rucksStaying < LIST_RULES.minRucks;
      if (role !== "best23" && role !== "star" && staying >= LIST_RULES.keep && !lastRuck) continue;
      const salary = askOf(data, p, role, 2);
      if (nextYearWages(data) + salary > capOf(data)) continue;
      Object.assign(talkOf(data, p.id), { state: "signed", years: 2, salary, role, auto: true });
      p.contract = { years: 3, role, next: salary };
      kept.push(p.name);
    }
    if (kept.length) out.push({ kind: "contracts", text: `Your list manager re-signed ${kept.join(", ")} (two years each).` });
    const leaving = expiringOf(data).filter((p) => talkOf(data, p.id).state !== "signed" && !p.founder);
    if (leaving.length) {
      data.list = listOf(data).filter((p) => !leaving.includes(p));
      for (const p of leaving) {
        c.left.push({ id: p.id, name: p.name });
        dropFromSelection(data, p.id);
      }
      out.push({ kind: "contracts", text: `${leaving.map((p) => p.name).join(", ")} ${leaving.length > 1 ? "leave" : "leaves"} the club.` });
    }
    const f = listOf(data).find((p) => p.founder && p.contract.years <= 1 && talkOf(data, p.id).state !== "signed");
    if (f) f.contract = { years: 2, role: f.contract.role, next: f.salary };
    const rucks = listOf(data).filter((p) => p.positions.includes("RK")).length;
    if (rucks < LIST_RULES.minRucks) {
      const fa = c.freeAgents.filter((p) => p.positions.includes("RK")).sort((a, b) => overall(b) - overall(a));
      for (const p of fa.slice(0, LIST_RULES.minRucks - rucks)) {
        if (listCount(listOf(data)) >= LIST_RULES.max) break;
        addFreeAgent(data, p);
        out.push({ kind: "contracts", text: `Your list manager signed ${p.name}, a ruck, from the free agents.` });
      }
    }
    c.freeAgents = [];
    for (const club of seasonOf(data).clubs.filter((x) => x !== PLAYER)) {
      const l = clubListOf(data, club);
      if (l.length <= LIST_RULES.max) continue;
      const cut = [...l].sort((a, b) => overall(a) - overall(b) || b.age - a.age).filter((p) => !p.positions.includes("RK")).slice(0, l.length - LIST_RULES.max);
      changeClub(data, club, { out: cut.map((p) => p.id) });
    }
  }
  return out;
}
function newContractYear(data) {
  for (const p of ensureContracts(data)) {
    p.contract.years = Math.max(1, p.contract.years - 1);
    if (p.contract.next) {
      p.salary = p.contract.next;
      delete p.contract.next;
    }
  }
}
function nextYearWages(data) {
  return listOf(data).reduce((t, p) => {
    if (p.contract?.years <= 1 && talkOf(data, p.id).state !== "signed" && !p.founder) return t;
    return t + (p.contract?.next ?? p.salary ?? 0);
  }, 0);
}
export {
  askOf,
  contractsDay,
  contractsOf,
  contractsOpen,
  counter,
  delist,
  delistOpen,
  dropFromSelection,
  ensureContracts,
  expiringOf,
  freeAgentAsk,
  freeAgentsOf,
  letGo,
  listCheck,
  newContractYear,
  nextYearWages,
  refreshFreeAgents,
  resign,
  roleFor,
  signFreeAgent,
  talkOf
};
