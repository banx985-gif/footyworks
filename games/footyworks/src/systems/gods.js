import { GODS, GOD_IDS, godById, CEO_BANX, GOD_RULES as R, DIVINE } from "../../data/gods.js";
import { PLAYER } from "../../data/leagues.js";
import { CAP_RULES } from "../../data/finance.js";
import { listOf, selectionOf } from "./squad.js";
import { facLevel } from "./facilities.js";
import { namedState } from "./named.js";
const year = (data) => data.date?.year ?? 1;
const godsOf = (data) => listOf(data).filter((p) => p.god);
const ceoHere = (data) => !!data?.ceo;
function canArrive(data, id, ever = /* @__PURE__ */ new Set()) {
  const g = godById(id);
  if (!g) return { ok: false, why: "No such God" };
  if (listOf(data).some((p) => p.god === id)) return { ok: false, why: `${g.name} is already at the club` };
  const all = /* @__PURE__ */ new Set([...ever, ...Object.keys(namedState(data).recruited ?? {}), ...godsOf(data).map((p) => p.god)]);
  const missing = (g.after ?? []).filter((x) => !all.has(x));
  if (missing.length) return { ok: false, why: `${g.name} only comes after ${missing.map((x) => godById(x).name).join(", ")}` };
  return { ok: true };
}
function arriveGod(data, id, ever = /* @__PURE__ */ new Set()) {
  const ok = canArrive(data, id, ever);
  if (!ok.ok) return { ok: false, why: ok.why, lines: [] };
  const g = godById(id);
  const list = listOf(data);
  const nums = new Set(list.map((x) => x.num));
  let num = 1;
  while (nums.has(num)) num++;
  const p = { id: g.id, num, name: g.name, positions: [...g.positions], fit: "fit", age: R.age, morale: R.morale, god: g.id, tier: "divine", trait: g.blessing.name, dev: { pot: 1, late: false }, salary: CAP_RULES.minSalary, contract: { years: R.contractYears, role: "best23" }, joined: year(data) };
  Object.assign(p, g.stats);
  list.push(p);
  namedState(data).recruited[g.id] ??= PLAYER;
  return { ok: true, player: p, lines: [{ kind: "secret", text: R.arrival(g) }] };
}
function arriveCeo(data) {
  if (data.ceo) return { ok: false, lines: [] };
  data.ceo = { since: year(data) };
  return { ok: true, lines: [{ kind: "secret", text: `CEO Banx: ${CEO_BANX.arrival}` }] };
}
const divineMult = (data) => 1 + (facLevel(data, DIVINE.facility) ?? 0) * DIVINE.perLevel;
function godPct(data, key) {
  if (!data) return 0;
  const gods = godsOf(data);
  if (!gods.length) return 0;
  const sel = selectionOf(data);
  const in23 = /* @__PURE__ */ new Set([...Object.values(sel?.roles ?? {}), ...sel?.bench ?? []]);
  let pct = 0;
  for (const p of gods) {
    const e = godById(p.god)?.blessing.effect;
    if (!e || e.key !== key || p.fit === "injured") continue;
    if (e.selected && !in23.has(p.id)) continue;
    pct += e.pct;
  }
  return pct * divineMult(data);
}
function ceoPct(data, kind) {
  if (!ceoHere(data)) return 0;
  return kind === "sponsor" ? CEO_BANX.perk.sponsorPct : kind === "goodwill" ? CEO_BANX.perk.goodwillPct : 0;
}
const godFx = (p) => p?.god ? godById(p.god)?.blessing.fx ?? null : null;
function castOnGrounds(data) {
  const out = [];
  if (ceoHere(data)) out.push({ id: CEO_BANX.id, name: CEO_BANX.name, chibi: CEO_BANX.chibi, loop: CEO_BANX.loop });
  for (const p of godsOf(data)) {
    const g = godById(p.god);
    if (g && p.fit !== "injured") out.push({ id: g.id, name: g.name, chibi: g.chibi, loop: g.loop });
  }
  return out;
}
function checkGods(secretById) {
  const errors = [];
  if (GODS.length !== 5) errors.push("five Gods");
  for (const g of GODS) {
    const s = secretById(g.secret);
    if (!s || s.reward.god !== g.id) errors.push(`${g.id}: its secret ${g.secret} must bring it`);
    for (const k of ["kick", "hands", "contest", "athletic", "iq"]) if (!(g.stats[k] > 0 && g.stats[k] <= 95)) errors.push(`${g.id}: ${k}`);
    if (!g.blessing.fx && !g.blessing.effect) errors.push(`${g.id}: a blessing`);
  }
  const havoc = godById("GOD5");
  if (JSON.stringify(havoc.after) !== JSON.stringify(GOD_IDS.slice(0, 4))) errors.push("Havoc after the other four");
  const h = secretById(havoc.secret);
  for (const id of GOD_IDS.slice(0, 4)) if (!h.conditions.some((c) => c.key === `recruited:${id}`)) errors.push(`Havoc's secret needs ${id}`);
  if (!secretById(CEO_BANX.secret)?.reward.ceo) errors.push("CEO Banx’s secret");
  return { ok: !errors.length, errors };
}
export {
  arriveCeo,
  arriveGod,
  canArrive,
  castOnGrounds,
  ceoHere,
  ceoPct,
  checkGods,
  divineMult,
  godFx,
  godPct,
  godsOf
};
