import { ItemSystem } from "../../../../core/ItemSystem.js";
import { Rng } from "../../../../core/Rng.js";
import { ITEM_TYPES, ITEM_RARITIES, ITEM_RULES, ITEM_GROUPS, ITEM_SOURCES, ITEM_DROPS, POSITION_LOVES, RARITY_ORDER, groupById, itemTypeById } from "../../data/items.js";
import { leagueById } from "../../data/leagues.js";
import { STAT_KEYS, listOf } from "./squad.js";
import { facPct } from "./facilities.js";
import { receive } from "./finance.js";
const MAX_STAT = 95;
const STAT_NAMES = { kick: "KICK", hands: "HANDS", contest: "CONTEST", athletic: "ATHLETIC", iq: "FOOTY IQ" };
const statName = (s) => STAT_NAMES[s] ?? s;
function normaliseItems(data) {
  if (!data.items || data.items.v !== 21) data.items = { v: 21, sys: null, rng: null, week: 0, log: [] };
  data.items.log ??= [];
  return data.items;
}
function statFor(p, stat) {
  if (!p || STAT_KEYS.includes(stat)) return stat;
  const vals = STAT_KEYS.map((k) => [k, p[k] ?? 0]);
  if (stat === "weakest") return vals.reduce((a, b) => b[1] < a[1] ? b : a)[0];
  if (stat === "primary") return vals.reduce((a, b) => b[1] > a[1] ? b : a)[0];
  return stat;
}
const tierCapOf = (data) => Math.min(MAX_STAT, ITEM_RULES.tierCap[data.league ?? "country"] ?? ITEM_RULES.tierCap.country);
const itemName = (it) => `${ITEM_RARITIES[it?.rarity]?.name ?? ""} ${itemTypeById(it?.type)?.name ?? it?.type ?? ""}`.trim();
const maxItems = (data) => ITEM_RULES.inventoryBase + Math.round(facPct(data, "itemCapacity"));
const cache = /* @__PURE__ */ new WeakMap();
function itemsOf(data) {
  const D = normaliseItems(data);
  let c = cache.get(D);
  if (!c) {
    const rng = new Rng(`${data.seed ?? "club"}:items`);
    if (D.rng != null) rng.state = D.rng;
    const person = (id) => listOf(data).find((p) => p.id === id) ?? null;
    const sys = new ItemSystem({
      types: ITEM_TYPES,
      rarities: ITEM_RARITIES,
      rules: { inventoryMax: maxItems(data), periodCap: ITEM_RULES.periodCap, loveMult: ITEM_RULES.loveMult, dislikeMult: ITEM_RULES.dislikeMult, loveMorale: ITEM_RULES.loveMorale, likes: { loves: [1, 2], dislikeChance: ITEM_RULES.dislikeChance }, periodWord: "this year" },
      rng,
      person,
      statOf: (p, stat) => p[statFor(p, stat)] ?? 0,
      statCap: (p, stat) => Math.max(p[statFor(p, stat)] ?? 0, tierCapOf(data)),
      raise: (p, stat, n) => {
        const k = statFor(p, stat);
        p[k] = Math.max(p[k] ?? 0, Math.min(tierCapOf(data), (p[k] ?? 0) + n));
      },
      morale: (p, n) => p.morale = Math.min(100, (p.morale ?? 60) + n)
    });
    sys.load(D.sys);
    c = { sys, rng };
    cache.set(D, c);
  }
  c.sys.rules.inventoryMax = maxItems(data);
  ensureLikes(data, c);
  return {
    sys: c.sys,
    rng: c.rng,
    get max() {
      return maxItems(data);
    },
    get count() {
      return c.sys.inventory.length;
    },
    get inventory() {
      return c.sys.inventory;
    },
    log: D.log
  };
}
const write = (data) => {
  const D = data.items;
  const c = cache.get(D);
  if (!c) return;
  D.sys = c.sys.serialize();
  D.rng = c.rng.state;
};
function ensureLikes(data, c) {
  let changed = false;
  const groups = ITEM_GROUPS.map((g) => g.id);
  for (const p of listOf(data)) {
    if (c.sys.likes[p.id]) continue;
    const first = POSITION_LOVES[p.positions?.[0]] ?? "luck";
    const loves = [first];
    if (c.rng.next() < 0.4) {
      const others = groups.filter((g) => g !== first);
      loves.push(others[Math.floor(c.rng.next() * others.length)]);
    }
    let dislike = null;
    if (c.rng.next() < ITEM_RULES.dislikeChance) {
      const pool = groups.filter((g) => !loves.includes(g));
      dislike = pool[Math.floor(c.rng.next() * pool.length)];
    }
    c.sys.setLikes(p.id, { loves, dislike });
    changed = true;
  }
  if (changed) {
    data.items.sys = c.sys.serialize();
    data.items.rng = c.rng.state;
  }
}
const likesOf = (data, id) => itemsOf(data).sys.likesOf(id);
function lovesText(data, id) {
  const lk = likesOf(data, id);
  const names = (ids) => ids.map((g) => groupById(g)?.name ?? g).join(", ");
  return `Loves ${names(lk.loves) || "nothing yet"}${lk.dislike ? ` · not keen on ${names([lk.dislike])}` : ""}`;
}
const pointsLeft = (data, id) => itemsOf(data).sys.pointsLeft(id);
const note = (data, entry) => {
  data.items.log = [...data.items.log ?? [], entry].slice(-30);
};
const pickRarity = (sys, weights) => sys.rollRarity(Object.fromEntries(RARITY_ORDER.map((k) => [k, weights?.[k] ?? 0]).filter(([, v]) => v > 0)));
function grant(data, source, opts = {}, day = data.date?.day ?? 0) {
  const src = ITEM_SOURCES[source];
  if (!src) return { refused: "Unknown source" };
  if (!src.live && !opts.debug) return { refused: `${src.name}: comes with ${src.waits}` };
  const I = itemsOf(data);
  const type = opts.type ?? I.sys.rollType(opts.group ? (t) => t.group === opts.group : null);
  const rarity = opts.rarity ?? pickRarity(I.sys, opts.weights ?? Object.fromEntries(RARITY_ORDER.map((k) => [k, ITEM_RARITIES[k].weight])));
  const it = I.sys.add(type, rarity, source, day);
  if (!it) {
    note(data, { day, year: data.date?.year, source, text: `${src.name}: the ${ITEM_RULES.storeName} was full, so it went to the juniors`, full: true });
    write(data);
    return { refused: `The ${ITEM_RULES.storeName} is full` };
  }
  note(data, { day, year: data.date?.year, source, uid: it.uid, text: `${src.name}${opts.note ? ` (${opts.note})` : ""}: ${itemName(it)}` });
  write(data);
  return it;
}
function preview(data, uid, id) {
  const I = itemsOf(data);
  const pv = I.sys.preview(uid, id);
  const p = listOf(data).find((x) => x.id === id);
  return { ...pv, stat: statFor(p, pv.stat ?? itemTypeById(I.sys.get(uid)?.type)?.stat) };
}
function give(data, uid, id) {
  const pv = preview(data, uid, id);
  if (!pv.ok) return pv;
  const r = itemsOf(data).sys.give(uid, id);
  write(data);
  return { ...r, stat: pv.stat };
}
function sell(data, uid) {
  const I = itemsOf(data);
  const it = I.sys.get(uid);
  const v = I.sys.sell(uid);
  if (v == null) return null;
  receive(data, v, `Sold: ${itemName(it)}`, "items");
  write(data);
  return v;
}
const lineFor = (it, src) => ({ kind: "item", text: `${src}: ${itemName(it)} for the ${ITEM_RULES.storeName}` });
function itemWin(data, day) {
  const I = itemsOf(data);
  const d = ITEM_DROPS.win;
  if (I.rng.next() >= d.chance) return write(data), [];
  const it = grant(data, "win", { weights: d.weights }, day);
  return it.uid ? [lineFor(it, "Match win")] : [{ kind: "item", text: it.refused }];
}
function itemTrainingWeek(data, day, grew) {
  const D = normaliseItems(data);
  D.week = (D.week ?? 0) + grew;
  if (day % 7 !== 0) return [];
  const n = D.week;
  D.week = 0;
  const d = ITEM_DROPS.training;
  if (n < d.minGrew) return [];
  const I = itemsOf(data);
  if (I.rng.next() >= d.chance) return write(data), [];
  const it = grant(data, "training", { weights: d.weights, note: `${n} stat points this week` }, day);
  return it.uid ? [lineFor(it, "Great training week")] : [];
}
function itemFansDay(data, day) {
  const I = itemsOf(data);
  const d = ITEM_DROPS.fans;
  if (I.rng.next() >= d.perDay) return write(data), [];
  const giver = d.givers[Math.floor(I.rng.next() * d.givers.length)];
  const it = grant(data, "fans", { weights: d.weights, note: giver }, day);
  return it.uid ? [lineFor(it, `A fan gift from ${giver.charAt(0).toLowerCase()}${giver.slice(1)}`)] : [];
}
function itemCup(data, compId, day) {
  const rarity = ITEM_DROPS.cup[compId];
  if (!rarity) return [];
  const it = grant(data, "cup", { rarity }, day);
  return it.uid ? [lineFor(it, "Cup prize")] : [];
}
function itemsYear(data, year) {
  const I = itemsOf(data);
  I.sys.newPeriod(year);
  write(data);
}
function checkItems() {
  const errors = [];
  const ids = /* @__PURE__ */ new Set();
  const arts = /* @__PURE__ */ new Set();
  const stats = [...STAT_KEYS, "weakest", "primary"];
  for (const t of ITEM_TYPES) {
    if (ids.has(t.id)) errors.push(`${t.id}: id twice`);
    ids.add(t.id);
    if (arts.has(t.art)) errors.push(`${t.id}: shared picture used twice`);
    arts.add(t.art);
    if (!groupById(t.group)) errors.push(`${t.id}: unknown group ${t.group}`);
    if (!stats.includes(t.stat)) errors.push(`${t.id}: no FOOTYWORKS stat (${t.stat})`);
    if (!t.name) errors.push(`${t.id}: no name`);
  }
  for (const g of ITEM_GROUPS) if (!ITEM_TYPES.some((t) => t.group === g.id)) errors.push(`group ${g.id} has no items`);
  for (const [r, v] of Object.entries(ITEM_RARITIES)) if (!(v.gain > 0) || !(v.sell > 0)) errors.push(`rarity ${r}: gain and sell`);
  for (const [pos, g] of Object.entries(POSITION_LOVES)) if (!groupById(g)) errors.push(`${pos} loves an unknown group`);
  for (const [k, cap] of Object.entries(ITEM_RULES.tierCap)) if (!leagueById(k) || cap > MAX_STAT) errors.push(`tier cap ${k}`);
  for (const [k, w] of Object.entries(ITEM_DROPS.cup)) if (!ITEM_RARITIES[w]) errors.push(`cup ${k}: rarity`);
  return { ok: !errors.length, errors, count: ITEM_TYPES.length };
}
export {
  checkItems,
  give,
  grant,
  itemCup,
  itemFansDay,
  itemName,
  itemTrainingWeek,
  itemWin,
  itemsOf,
  itemsYear,
  likesOf,
  lovesText,
  maxItems,
  normaliseItems,
  pointsLeft,
  preview,
  sell,
  statFor,
  statName,
  tierCapOf
};
