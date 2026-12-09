import { TRADE, LIST_RULES } from "../../data/contracts.js";
import { DRAFT } from "../../data/draft.js";
import { PLAYER, clubById } from "../../data/leagues.js";
import { positionById } from "../../data/positions.js";
import { listOf, overall } from "./squad.js";
import { clubListOf, changeClub } from "./clubs.js";
import { draftOf, draftOrder } from "./draft.js";
import { askOf, ensureContracts, dropFromSelection, listCheck } from "./contracts.js";
import { seasonOf } from "./season.js";
import { boostPct } from "./effects.js";
import { addHeat } from "./rivalry.js";
const lineOf = (pos) => pos === "RK" ? "ruck" : positionById(pos)?.line ?? "mid";
const dayOf = (data) => data.date?.day ?? 1;
const tradeOpen = (data) => dayOf(data) >= TRADE.open && dayOf(data) <= TRADE.close;
function tradesState(data) {
  const y = data.date.year;
  if (!data.trades || data.trades.year !== y) data.trades = { year: y, made: [] };
  return data.trades;
}
const tradesMade = (data) => tradesState(data).made;
const listFor = (data, club) => club === PLAYER ? listOf(data) : clubListOf(data, club);
function playerValue(data, p, club = PLAYER) {
  const ov = overall(p);
  const age = p.age ?? 25;
  const ageF = age <= 21 ? 1.15 : age <= 28 ? 1 : age <= 30 ? 0.85 : 0.65;
  const years = p.contract?.years ?? 2;
  const contractF = years <= 1 ? 0.9 : 1;
  let v = Math.pow(Math.max(0, ov - 30), 1.5) * ageF * contractF;
  const list = listFor(data, club);
  const line = lineOf(p.positions[0]);
  const have = list.filter((x) => x.id !== p.id && lineOf(x.positions[0]) === line).length;
  if (have < DRAFT.need[line]) v *= 1 + TRADE.needPct / 100;
  return Math.round(v);
}
function pickValue(data, a) {
  const base = TRADE.pickValue[a.round] ?? 0;
  let v = base;
  if (a.year === data.date.year) {
    const order = draftOrder(data);
    const at = order.indexOf(a.original);
    v = base * (1 + (order.length - 1 - at) / (order.length - 1) / 3);
  } else v = base * TRADE.nextYearPct / 100;
  return Math.round(v);
}
const pickLabel = (a) => `Year ${a.year} Round ${a.round} pick${a.original !== a.owner ? ` (${a.original === PLAYER ? "yours" : clubById(a.original)?.short ?? a.original})` : ""}`;
function assetsOf(data, club) {
  const d = draftOf(data);
  const players = listFor(data, club).filter((p) => !p.founder).map((p) => ({ kind: "player", id: p.id, label: p.name, sub: `${p.positions.join("/")} · ${p.age} · ${overall(p)}`, value: playerValue(data, p, club) }));
  const picks = data.pickAssets.filter((a) => a.owner === club && !a.used && (a.year > d.year || !d.done) && a.year >= data.date.year).map((a) => ({ kind: "pick", id: a.id, label: pickLabel(a), sub: a.year === data.date.year ? "this year" : "next year", value: pickValue(data, a) }));
  return [...players, ...picks];
}
const refKey = (r) => `${r.kind}:${r.id}`;
function resolve(data, club, refs) {
  const all = assetsOf(data, club);
  return refs.map((r) => all.find((a) => refKey(a) === refKey(r)) ?? null);
}
function judge(data, club, give = [], get = []) {
  if (!tradeOpen(data)) return { ok: false, why: "The trade window is Days 197–224" };
  if (!give.length && !get.length) return { ok: false, why: "Choose what to swap" };
  if (give.length > TRADE.maxAssets || get.length > TRADE.maxAssets) return { ok: false, why: `At most ${TRADE.maxAssets} each way` };
  if (tradesMade(data).length >= TRADE.maxPerWindow) return { ok: false, why: `${TRADE.maxPerWindow} trades is the limit for one window` };
  const mine = resolve(data, PLAYER, give);
  const theirs = resolve(data, club, get);
  if (mine.includes(null) || theirs.includes(null)) return { ok: false, why: "Something in the deal has gone" };
  const inP = theirs.filter((a) => a.kind === "player").length;
  const outP = mine.filter((a) => a.kind === "player").length;
  const myAfter = [...listOf(data).filter((p) => !give.some((r) => r.kind === "player" && r.id === p.id)), ...listFor(data, club).filter((p) => get.some((r) => r.kind === "player" && r.id === p.id))];
  const bad = listCheck(myAfter);
  if (bad.length) return { ok: false, why: `Your list would have ${bad[0]}` };
  if (listFor(data, club).length - inP + outP < LIST_RULES.min) return { ok: false, why: "Their list would be too short" };
  const getValue = mine.map((a) => a.kind === "player" ? playerValue(data, listOf(data).find((p) => p.id === a.id), club) : a.value).sort((x, y) => y - x).reduce((t, v, i) => t + v * (TRADE.packageWeights?.[i] ?? 0.35), 0);
  const giveValue = theirs.reduce((t, a) => t + a.value, 0);
  const yes = getValue >= giveValue * TRADE.acceptMargin * (1 - boostPct(data, "tradeEdge") / 100) && getValue > 0;
  return { ok: true, yes, getValue, giveValue, why: yes ? "They would say yes" : getValue < giveValue ? "Not enough for them" : "Close: add a little more" };
}
function propose(data, club, give = [], get = []) {
  const j = judge(data, club, give, get);
  if (!j.ok || !j.yes) return { ...j, done: false };
  ensureContracts(data);
  const year = data.date.year;
  const outPlayers = listOf(data).filter((p) => give.some((r) => r.kind === "player" && r.id === p.id));
  const inPlayers = clubListOf(data, club).filter((p) => get.some((r) => r.kind === "player" && r.id === p.id));
  data.list = listOf(data).filter((p) => !outPlayers.includes(p));
  for (const p of outPlayers) dropFromSelection(data, p.id);
  const nums = new Set(data.list.map((x) => x.num));
  const arrivals = inPlayers.map((p) => {
    let num = p.num;
    while (!num || nums.has(num)) num = (num || 0) + 1;
    nums.add(num);
    const copy = JSON.parse(JSON.stringify(p));
    return { ...copy, num, fit: "fit", morale: 60, contract: { years: 3, role: "best23" }, salary: askOf(data, copy, "best23", 2), tradedIn: { year, from: club } };
  });
  data.list.push(...arrivals);
  changeClub(data, club, { out: inPlayers.map((p) => p.id), add: outPlayers.map((p) => JSON.parse(JSON.stringify(p))) });
  for (const r of give) if (r.kind === "pick") data.pickAssets.find((a) => a.id === r.id).owner = club;
  for (const r of get) if (r.kind === "pick") data.pickAssets.find((a) => a.id === r.id).owner = PLAYER;
  const dr = draftOf(data);
  if (dr.slots) for (const s of dr.slots) s.owner = data.pickAssets.find((a) => a.id === s.asset)?.owner ?? s.owner;
  tradesState(data).made.push({ club, give: give.map(refKey), get: get.map(refKey), day: data.date.day });
  const heat = addHeat(data, club, "trade");
  seasonOf(data);
  return { ...j, done: true, arrivals, left: outPlayers.map((p) => p.name), news: heat };
}
export {
  assetsOf,
  judge,
  pickValue,
  playerValue,
  propose,
  tradeOpen,
  tradesMade
};
