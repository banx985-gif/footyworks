import { FacilitySystem } from "../../../../core/FacilitySystem.js";
import { FACILITIES, FACILITY_RULES, LAND, EFFECT_WORDS, facilityById } from "../../data/facilities.js";
import { GRID, STATIONS } from "../../data/grounds.js";
import { CALENDAR } from "../../data/calendar.js";
import { spend, receive, balanceOf, blocked } from "./finance.js";
const RANKS = ["E", "D", "C", "B", "A", "S"];
const rankOk = (data, want) => RANKS.indexOf(data.rank ?? "E") >= RANKS.indexOf(want);
const DEFS = Object.fromEntries(FACILITIES.map((f) => [f.id, { id: f.id, name: f.name, cost: f.cost, w: f.w, h: f.h, effects: f.effects.filter((e) => e.live) }]));
const absDay = (data) => ((data.date?.year ?? 1) - 1) * CALENDAR.daysPerYear + (data.date?.day ?? 1);
const REASONS = {
  outside: "Outside the grounds",
  locked: "That land opens with a higher Club Rank",
  door: "Keep the front gate clear",
  blocked: "That would block the way to the {name}"
};
const cache = /* @__PURE__ */ new WeakMap();
function facilitiesOf(data) {
  let fs = cache.get(data);
  if (fs) return fs;
  fs = new FacilitySystem({
    defs: DEFS,
    area: { cols: GRID.cols, rows: GRID.rows },
    zones: LAND,
    zoneShown: (z) => rankOk(data, z.rank),
    entrance: FACILITY_RULES.entrance,
    sellRefundPct: FACILITY_RULES.sellRefundPct,
    reasons: REASONS,
    levels: { max: FACILITY_RULES.maxLevel, mult: FACILITY_RULES.mult }
  });
  data.grounds ??= { visited: [], menuOpened: false };
  if (data.grounds.facilities) fs.load(data.grounds.facilities);
  else {
    for (const s of FACILITY_RULES.start) fs.place(s.id, s.col, s.row);
  }
  cache.set(data, fs);
  openLand(data, fs);
  save(data, fs);
  return fs;
}
const save = (data, fs) => data.grounds.facilities = fs.serialize();
function openLand(data, fs) {
  const opened = [];
  for (let again = true; again; ) {
    again = false;
    for (const z of fs.nextZones) if (fs.openZone(z.id)) opened.push(z), again = true;
  }
  return opened;
}
const template = Object.fromEntries(STATIONS.map((s) => [s.id, s]));
const FAC_ACTIONS = { F08: { id: "items", label: "Give items to players", sub: "A stat raised for good" } };
function stationsOf(data) {
  const fs = facilitiesOf(data);
  return fs.placed.map((it) => {
    const f = facilityById(it.def);
    const box = fs.footprint(it);
    const door = fs.accessCells(it.uid)[0] ?? { col: box.col + Math.floor(box.w / 2), row: box.row + box.h };
    const t = template[f.id];
    return {
      ...t ?? { line: `${f.fn[0].toUpperCase()}${f.fn.slice(1)}.`, work: `Checking on the ${f.name}` },
      ...FAC_ACTIONS[f.id] ? { action: FAC_ACTIONS[f.id] } : {},
      id: f.id,
      uid: it.uid,
      name: f.name,
      art: f.art,
      at: { col: box.col, row: box.row },
      size: { w: box.w, h: box.h },
      rot: it.rot,
      door,
      tall: f.tall,
      kind: f.kind,
      tint: f.tint,
      level: fs.level(it.uid),
      pending: fs.upgradePending(it.uid),
      effect: effectText(f, fs.level(it.uid))
    };
  });
}
const stationOf = (data, id) => stationsOf(data).find((s) => s.id === id) ?? null;
const itemOf = (data, id) => facilitiesOf(data).placed.find((p) => p.def === id) ?? null;
const facLevel = (data, id) => facilitiesOf(data).levelOfDef(id);
const facPct = (data, key) => facilitiesOf(data).total(key);
const facMult = (data, key) => 1 + facPct(data, key) / 100;
function effectText(f, level = 1) {
  const m = FACILITY_RULES.mult[Math.max(1, level) - 1];
  return f.effects.map((e) => {
    if (!e.live) return `${f.text} (comes with ${e.later})`;
    const v = e.scale === false ? e.value : Math.round(e.value * m * 10) / 10;
    return EFFECT_WORDS[e.key]?.(v) ?? f.text;
  }).join(" · ");
}
function canBuild(data, id) {
  const f = facilityById(id);
  if (!f) return { ok: false, why: "Unknown facility" };
  if (f.unlock.kind === "secret" && !(f.id === "F34" && (data.secretsFound ?? []).includes("SEC-CLB-01")) && !(f.id === "F35" && (data.secretsFound ?? []).includes("SEC-CLB-02"))) return { ok: false, why: "Locked: a secret", locked: true };
  if (f.unlock.kind === "rank" && !rankOk(data, f.unlock.rank)) return { ok: false, why: `Needs Club Rank ${f.unlock.rank}`, locked: true };
  if (itemOf(data, id)) return { ok: false, why: "Already built" };
  if (blocked(data, "facility")) return { ok: false, why: "Not while the club is in Emergency Credit" };
  if (balanceOf(data) < f.cost) return { ok: false, why: `Needs ${f.cost.toLocaleString("en-AU")} Credits` };
  return { ok: true };
}
const spotFor = (data, id, rot = 0, near = null) => facilitiesOf(data).findSpot(id, rot, near);
const checkSpot = (data, id, col, row, rot = 0, ignore = null) => facilitiesOf(data).check(id, col, row, rot, ignore);
function build(data, id, col, row, rot = 0) {
  const ok = canBuild(data, id);
  if (!ok.ok) return ok;
  const fs = facilitiesOf(data);
  const r = fs.place(id, col, row, rot);
  if (!r.ok) return { ok: false, why: r.reason };
  const f = facilityById(id);
  if (f.cost) spend(data, f.cost, `Built: ${f.name}`, "facilities");
  save(data, fs);
  return { ok: true, item: r.item };
}
function moveFacility(data, id, col, row, rot) {
  const fs = facilitiesOf(data);
  const it = itemOf(data, id);
  if (!it) return { ok: false, why: "Not built" };
  const r = fs.move(it.uid, col, row, rot);
  if (!r.ok) return { ok: false, why: r.reason };
  save(data, fs);
  return { ok: true };
}
const canSell = (data, id) => !!itemOf(data, id) && !FACILITY_RULES.keep.includes(id);
const refundOf = (data, id) => {
  const it = itemOf(data, id);
  return it ? facilitiesOf(data).sellValue(it) : 0;
};
function sellFacility(data, id) {
  if (!canSell(data, id)) return { ok: false, why: itemOf(data, id) ? "The club needs this one" : "Not built" };
  const fs = facilitiesOf(data);
  const r = fs.remove(itemOf(data, id).uid);
  if (r.refund) receive(data, r.refund, `Sold: ${facilityById(id).name}`, "facilities");
  save(data, fs);
  return { ok: true, refund: r.refund };
}
function upgradeOf(data, id) {
  const it = itemOf(data, id);
  const f = facilityById(id);
  if (!it) return null;
  const fs = facilitiesOf(data);
  const lv = fs.level(it.uid);
  if (lv >= FACILITY_RULES.maxLevel) return null;
  const base = f.cost || STARTER_VALUE;
  return { to: lv + 1, cost: Math.round(base * FACILITY_RULES.upgradePct[lv] / 100), days: FACILITY_RULES.upgradeDays[lv], pending: fs.upgradePending(it.uid) };
}
const STARTER_VALUE = 2e4;
function upgradeFacility(data, id) {
  const u = upgradeOf(data, id);
  if (!u) return { ok: false, why: itemOf(data, id) ? "Already at the top level" : "Not built" };
  if (u.pending) return { ok: false, why: "Upgrade under way" };
  if (blocked(data, "facility")) return { ok: false, why: "Not while the club is in Emergency Credit" };
  if (balanceOf(data) < u.cost) return { ok: false, why: `Needs ${u.cost.toLocaleString("en-AU")} Credits` };
  const fs = facilitiesOf(data);
  const r = fs.startUpgrade(itemOf(data, id).uid, { cost: u.cost, today: absDay(data), days: u.days });
  if (!r.ok) return { ok: false, why: r.why };
  spend(data, u.cost, `Upgrade: ${facilityById(id).name} to level ${u.to}`, "facilities");
  save(data, fs);
  return { ok: true, to: u.to, doneDay: r.doneDay, days: u.days };
}
function facilitiesDay(data) {
  const fs = facilitiesOf(data);
  const out = [];
  for (const z of openLand(data, fs)) out.push({ kind: "grounds", text: `New land: the ${z.name} is yours to build on.` });
  for (const d of fs.tickUpgrades(absDay(data))) out.push({ kind: "grounds", text: `The ${facilityById(fs.get(d.uid).def).name} is now level ${d.level}.` });
  save(data, fs);
  return out;
}
function facilityRows(data) {
  const fs = facilitiesOf(data);
  return FACILITIES.map((f) => {
    const it = itemOf(data, f.id);
    const c = canBuild(data, f.id);
    const state = it ? "built" : f.unlock.kind === "secret" && c.locked ? "secret" : c.locked ? "locked" : "open";
    return { f, it, state, level: it ? fs.level(it.uid) : 0, why: c.ok ? null : c.why, can: c.ok, up: it ? upgradeOf(data, f.id) : null };
  });
}
function checkFacilities() {
  const errors = [];
  if (FACILITIES.length !== 35) errors.push(`${FACILITIES.length} facilities, want 35`);
  const ids = /* @__PURE__ */ new Set();
  for (const f of FACILITIES) {
    if (ids.has(f.id)) errors.push(`${f.id} twice`);
    ids.add(f.id);
    if (!(f.w > 0 && f.h > 0)) errors.push(`${f.id} size`);
    if (!(f.cost >= 0)) errors.push(`${f.id} cost`);
    if (!f.effects.length) errors.push(`${f.id} has no effect`);
    for (const e of f.effects) if (e.live && !EFFECT_WORDS[e.key]) errors.push(`${f.id} effect ${e.key} has no words`);
    if (f.unlock.kind === "rank" && !RANKS.includes(f.unlock.rank)) errors.push(`${f.id} rank ${f.unlock.rank}`);
  }
  for (const id of ["F34", "F35"]) if (facilityById(id)?.unlock.kind !== "secret") errors.push(`${id} should be secret`);
  return errors;
}
export {
  build,
  canBuild,
  canSell,
  checkFacilities,
  checkSpot,
  effectText,
  facLevel,
  facMult,
  facPct,
  facilitiesDay,
  facilitiesOf,
  facilityRows,
  itemOf,
  moveFacility,
  refundOf,
  sellFacility,
  spotFor,
  stationOf,
  stationsOf,
  upgradeFacility,
  upgradeOf
};
