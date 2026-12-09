import { SPONSORS, sponsorById, GOALS, SPONSOR_RULES } from "../../data/sponsors.js";
import { ITEM_RARITIES } from "../../data/items.js";
import { leagueById } from "../../data/leagues.js";
import { Rng } from "../../../../core/Rng.js";
import { listOf, STAT_KEYS } from "./squad.js";
import { receive, moneyScale, membersOf, gateFor } from "./finance.js";
import { earn } from "./promotion.js";
import { grant, itemName } from "./items.js";
import { currentPlan } from "./plans.js";
import { ceoPct } from "./gods.js";
const RANKS = ["E", "D", "C", "B", "A", "S"];
const YOUTH = 21;
const tierOf = (data) => leagueById(data.league ?? "country")?.tier ?? 1;
const statSum = (data) => listOf(data).reduce((t, p) => t + STAT_KEYS.reduce((a, k) => a + (p[k] ?? 0), 0), 0);
const devSnap = (data) => Object.fromEntries(listOf(data).map((p) => [p.id, STAT_KEYS.reduce((a, k) => a + (p[k] ?? 0), 0)]));
function sponsorsOf(data) {
  const y = data.date?.year ?? 1;
  const S = data.sponsors ??= { year: y, offers: [], signed: [], opened: [], history: [] };
  S.offers ??= [];
  S.signed ??= [];
  S.opened ??= [];
  S.history ??= [];
  return S;
}
function isOpen(data, s) {
  const u = s.unlock;
  if (s.later) return false;
  if (u.kind === "secret") return (data.secretsFound ?? []).includes(u.secret);
  if (u.kind === "wins") return (data.records?.wins ?? 0) >= u.n;
  if (u.kind === "rank") return RANKS.indexOf(data.rank ?? "E") >= RANKS.indexOf(u.rank);
  if (u.kind === "league") return (data.league ?? "country") === u.league;
  return false;
}
const unlockLine = (s) => {
  const u = s.unlock;
  if (s.later || u.kind === "secret") return "A secret";
  if (u.kind === "wins") return `Opens after ${u.n} win${u.n > 1 ? "s" : ""}`;
  if (u.kind === "rank") return `Opens at Club Rank ${u.rank}`;
  if (u.kind === "league") return "Opens in the Premier League";
  return "";
};
function slotsOf(data) {
  const r = data.rank ?? "E";
  const T = SPONSOR_RULES.slots;
  return RANKS.indexOf(r) >= RANKS.indexOf("A") ? T.A : RANKS.indexOf(r) >= RANKS.indexOf("C") ? T.C : T.E;
}
const backing = (data) => 1 + ceoPct(data, "sponsor") / 100;
const feeFor = (data, s) => Math.round(s.fee * moneyScale(data) * backing(data) / 100) * 100;
const rewardFor = (data, s) => Math.round(s.reward * moneyScale(data) * backing(data) / 100) * 100;
function makeOffer(data, s) {
  const rng = new Rng(`sponsor:${data.seed}:${data.date?.year ?? 1}:${s.id}`);
  const goal = s.goals[Math.floor(rng.next() * s.goals.length)];
  return { id: s.id, goal, target: GOALS[goal].target(tierOf(data)) };
}
const offersOf = (data) => sponsorsOf(data).offers;
function rerollOffers(data, salt) {
  let n = 0;
  for (const o of sponsorsOf(data).offers) {
    const s = sponsorById(o.id);
    if (!s || s.unlock.kind === "secret") continue;
    const rng = new Rng(`sponsor:${data.seed}:${data.date?.year ?? 1}:${s.id}:${salt}`);
    const goal = s.goals[Math.floor(rng.next() * s.goals.length)];
    Object.assign(o, { goal, target: GOALS[goal].target(tierOf(data)) });
    n++;
  }
  return n;
}
const goalLine = (deal) => GOALS[deal.goal]?.line(deal.target) ?? "";
function sign(data, id) {
  const S = sponsorsOf(data);
  const offer = S.offers.find((o) => o.id === id);
  const s = sponsorById(id);
  if (!offer || !s) return { ok: false, why: "No offer from them this year" };
  if (S.signed.length >= slotsOf(data)) return { ok: false, why: `Your Club Rank allows ${slotsOf(data)} sponsor deal${slotsOf(data) > 1 ? "s" : ""} at once` };
  if ((data.date?.day ?? 1) >= SPONSOR_RULES.settleDay) return { ok: false, why: "The season is over: new offers come on Day 1" };
  const fee = feeFor(data, s);
  receive(data, fee, `Sponsor: ${s.name} signed`, "sponsors");
  const deal = { ...offer, year: data.date?.year ?? 1, day: data.date?.day ?? 1, n: 0 };
  if (offer.goal === "development") deal.snap = devSnap(data);
  S.signed.push(deal);
  S.offers = S.offers.filter((o) => o.id !== id);
  return { ok: true, fee, deal };
}
function progressOf(data, deal) {
  let n = deal.n ?? 0;
  if (deal.goal === "members") n = membersOf(data);
  if (deal.goal === "development") n = Math.max(0, listOf(data).reduce((t, p) => t + (deal.snap?.[p.id] != null ? STAT_KEYS.reduce((a, k) => a + (p[k] ?? 0), 0) - deal.snap[p.id] : 0), 0));
  return { n, target: deal.target, met: n >= deal.target };
}
function sponsorMatch(data, { kind, won, home, opponent, players = [] }) {
  const S = sponsorsOf(data);
  if (!S.signed.length) return;
  const list = listOf(data);
  const youth = players.filter((x) => (list.find((p) => p.id === x.id)?.age ?? 30) <= YOUTH).length;
  const crowd = home && kind === "round" ? gateFor(data, opponent).crowd : 0;
  const plan = currentPlan(data);
  for (const d of S.signed) {
    if (d.goal === "wins" && won && kind === "round") d.n++;
    if (d.goal === "finals" && kind === "finals") d.n = 1;
    if (d.goal === "youth") d.n += youth;
    if (d.goal === "crowd") d.n = Math.max(d.n, crowd);
    if (d.goal === "plan" && plan !== "GP01") d.n++;
  }
}
import { perkPct } from "./effects.js";
function settle(data, day) {
  const S = sponsorsOf(data);
  const out = [];
  for (const d of S.signed) {
    const s = sponsorById(d.id);
    const pr = progressOf(data, d);
    if (pr.met) {
      const money = Math.round(rewardFor(data, s) * (d.rewardMult ?? 1));
      receive(data, money, `Sponsor goal met: ${s.name}`, "sponsors");
      earn(data, "sponsor", SPONSOR_RULES.reputation);
      const got = [];
      const elite = ["Elite", "Global"].includes(s.tier);
      for (let i = 0; i < SPONSOR_RULES.rewardItems; i++) {
        const it = grant(data, "sponsor", { group: s.items ?? void 0, weights: elite ? { rare: 60, elite: 32, legendary: 8 } : { common: 50, rare: 38, elite: 11, legendary: 1 }, note: s.name }, day);
        if (it.uid) got.push(itemName(it));
      }
      out.push({ kind: "sponsor", text: `${s.name}: goal met! +${money.toLocaleString("en-AU")} Credits${got.length ? `, ${got.join(" and ")}` : ""}` });
    } else out.push({ kind: "sponsor", text: `${s.name}: goal missed (${pr.n.toLocaleString("en-AU")} of ${pr.target.toLocaleString("en-AU")}). The deal ends.` });
    S.history = [...S.history, { year: d.year, id: d.id, goal: d.goal, target: d.target, n: pr.n, met: pr.met }].slice(-40);
  }
  S.signed = [];
  S.offers = [];
  return out;
}
function sponsorsDay(data, day) {
  const S = sponsorsOf(data);
  const y = data.date?.year ?? 1;
  const out = [];
  if (S.year !== y) {
    S.year = y;
    S.offers = [];
    S.signed = [];
  }
  if (day === SPONSOR_RULES.settleDay) {
    if (S.signed.length) out.push(...settle(data, day));
    S.offers = [];
  }
  if (day >= SPONSOR_RULES.settleDay) return out;
  const fresh = [];
  for (const s of SPONSORS) {
    if (!isOpen(data, s)) continue;
    const newly = !S.opened.includes(s.id);
    if (newly) S.opened.push(s.id);
    const offeredThisYear = S.offers.some((o) => o.id === s.id) || S.signed.some((d) => d.id === s.id) || S.offered?.[s.id] === y;
    if (offeredThisYear) continue;
    S.offers.push(makeOffer(data, s));
    (S.offered ??= {})[s.id] = y;
    fresh.push({ s, newly });
  }
  const en = data.sponsorsEnhanced;
  if (en?.year === y && !en.used && fresh.length) {
    const best = [...fresh].sort((a, b) => b.s.reward - a.s.reward)[0];
    const o = S.offers.find((x) => x.id === best.s.id);
    o.target = Math.max(1, Math.round(o.target * en.target));
    o.rewardMult = en.reward;
    en.used = true;
    out.push({ kind: "sponsor", text: `${best.s.name} remembers the Expo: a bigger reward for an easier goal this year.` });
  }
  if (fresh.length === 1) out.push({ kind: "sponsor", text: `${fresh[0].newly ? "A new sponsor: " : ""}${fresh[0].s.name} offers a deal. Club → Sponsors` });
  else if (fresh.length > 1) out.push({ kind: "sponsor", text: `${fresh.length} sponsors offer deals this year. Club → Sponsors` });
  return out;
}
function sponsorRows(data) {
  const S = sponsorsOf(data);
  return SPONSORS.map((s) => {
    const deal = S.signed.find((d) => d.id === s.id);
    const offer = S.offers.find((o) => o.id === s.id);
    const open = isOpen(data, s);
    return { s, deal, offer, open, progress: deal ? progressOf(data, deal) : null, fee: feeFor(data, s), reward: Math.round(rewardFor(data, s) * (deal?.rewardMult ?? offer?.rewardMult ?? 1)), unlock: unlockLine(s) };
  });
}
function checkSponsors() {
  const errors = [];
  const ids = /* @__PURE__ */ new Set();
  for (const s of SPONSORS) {
    if (ids.has(s.id)) errors.push(`${s.id}: id twice`);
    ids.add(s.id);
    if (s.later) continue;
    if (!s.goals.length) errors.push(`${s.id}: no goals`);
    for (const g of s.goals) if (!GOALS[g]) errors.push(`${s.id}: unknown goal ${g}`);
    if (!(s.reward > s.fee * 0)) errors.push(`${s.id}: reward`);
    if (!["wins", "rank", "league", "secret"].includes(s.unlock.kind)) errors.push(`${s.id}: unlock`);
    if (s.perk && !["travel", "crowd", "heal", "fatigue"].includes(s.perk.key)) errors.push(`${s.id}: perk ${s.perk.key} is read nowhere`);
  }
  for (const [k, g] of Object.entries(GOALS)) for (let t = 1; t <= 5; t++) if (!(g.target(t) > 0) || !g.line(g.target(t))) errors.push(`goal ${k} tier ${t}`);
  if (!ITEM_RARITIES.rare) errors.push("rarities");
  return { ok: !errors.length, errors };
}
export {
  checkSponsors,
  feeFor,
  goalLine,
  isOpen,
  offersOf,
  perkPct,
  progressOf,
  rerollOffers,
  rewardFor,
  sign,
  slotsOf,
  sponsorMatch,
  sponsorRows,
  sponsorsDay,
  sponsorsOf,
  statSum,
  unlockLine
};
