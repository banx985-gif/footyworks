import { Rng } from "../../../../core/Rng.js";
import { ROLES } from "../../data/match.js";
import { founderById } from "../../data/setup.js";
import { START_LIST, SECOND, FOUNDER_POSITIONS, SQUAD, fitOf, positionById, ROLE_POSITION } from "../../data/positions.js";
import { seasonOf, nextMatch } from "./season.js";
import { personalise } from "./players.js";
import { PAY_TALKS } from "../../data/finance.js";
import { FORM } from "../../data/season.js";
const UNSETTLED_STAT = PAY_TALKS.unsettledStat;
const FORM_STAT = FORM.statPerForm;
const STAT_KEYS = ["kick", "hands", "contest", "athletic", "iq"];
const SHAPE = {
  FB: [-2, 0, 9, 0, 6],
  CHB: [0, 0, 8, 2, 5],
  BP: [0, 3, 4, 2, 5],
  HBF: [4, 3, 0, 5, 3],
  RK: [-6, 0, 16, 2, 0],
  IM: [0, 7, 5, 3, 2],
  C: [3, 6, 0, 7, 4],
  W: [4, 2, -2, 9, 2],
  HFF: [5, 3, 0, 5, 3],
  CHF: [6, 0, 8, 2, 2],
  FP: [5, 4, 0, 4, 4],
  FF: [9, 0, 6, 0, 3],
  UT: [2, 2, 2, 2, 2]
};
const WEIGHT = { def: [0.15, 0.15, 0.3, 0.15, 0.25], mid: [0.15, 0.25, 0.15, 0.3, 0.15], fwd: [0.35, 0.1, 0.25, 0.1, 0.2], ruck: [0.05, 0.1, 0.55, 0.2, 0.1] };
const lineOfRole = (roleId) => {
  const r = ROLES.find((x) => x.id === roleId);
  return r?.ruck ? "ruck" : r?.line ?? "mid";
};
function makePlayer(rng, { id, num, positions, strength = 50, name = null }) {
  const shape = SHAPE[positions[0]] ?? SHAPE.UT;
  const p = { id, num, name: name ?? `No. ${num}`, positions: positions.filter(Boolean), fit: "fit" };
  STAT_KEYS.forEach((k, j) => {
    p[k] = Math.round(Math.max(15, Math.min(95, strength + shape[j] + (rng.next() + rng.next() + rng.next() - 1.5) * 16)));
  });
  return p;
}
function makeList(seed, founderId = null, strength = 50) {
  const rng = new Rng(`list:${seed}`);
  const founder = founderId ? founderById(founderId) : null;
  const fPos = founder ? FOUNDER_POSITIONS[founder.group] : null;
  let replaced = false;
  return START_LIST.map((pos, i) => {
    const num = i + 1;
    if (fPos && !replaced && pos === fPos[0]) {
      replaced = true;
      const p = makePlayer(rng, { id: "FOUNDER", num, positions: fPos, strength, name: founder.name });
      for (const k of STAT_KEYS) p[k] = Math.min(95, p[k] + 8);
      p.founder = true;
      return p;
    }
    const second = rng.next() < 0.6 ? SECOND[pos] : null;
    return makePlayer(rng, { id: `P${String(num).padStart(2, "0")}`, num, positions: [pos, second], strength });
  });
}
function listOf(data) {
  if (!Array.isArray(data.list) || !data.list.length) data.list = makeList(data.seed, data.club?.founder?.id ?? null);
  if (data.list.some((p) => !(p.age >= 16) || !(p.morale >= 0) || /^No\. \d+$/.test(p.name ?? ""))) personalise(data.list, data.seed);
  return data.list;
}
const byId = (list, id) => list.find((p) => p.id === id) ?? null;
const available = (p) => !!p && p.fit !== "injured" && p.fit !== "suspended";
function overallFor(p, roleId) {
  const w = WEIGHT[lineOfRole(roleId)];
  const pen = fitOf(p.positions, roleId).penalty;
  return Math.round(STAT_KEYS.reduce((t, k, j) => t + Math.max(1, p[k] + pen) * w[j], 0));
}
function overall(p) {
  const role = Object.keys(ROLE_POSITION).find((r) => ROLE_POSITION[r] === p.positions[0]) ?? "C";
  return overallFor(p, role);
}
function autoPick(list) {
  const pool = list.filter(available);
  const taken = /* @__PURE__ */ new Set();
  const roles = {};
  const order = [...ROLES.map((r) => r.id)].sort((a, b) => scarcity(pool, a) - scarcity(pool, b));
  for (const r of order) {
    let best = null;
    let bv = -1e9;
    for (const p of pool) {
      if (taken.has(p.id)) continue;
      const v = overallFor(p, r) * 1 + (fitOf(p.positions, r).penalty === 0 ? 4 : 0);
      if (v > bv) {
        bv = v;
        best = p;
      }
    }
    if (best) {
      roles[r] = best.id;
      taken.add(best.id);
    }
  }
  const value = (id, r) => {
    const p = byId(pool, id);
    return overallFor(p, r) + (fitOf(p.positions, r).penalty === 0 ? 4 : 0);
  };
  const ids = ROLES.map((r) => r.id);
  for (let pass = 0; pass < 6; pass++) {
    let better = false;
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = roles[ids[i]];
        const b = roles[ids[j]];
        if (!a || !b) continue;
        if (value(b, ids[i]) + value(a, ids[j]) > value(a, ids[i]) + value(b, ids[j])) {
          roles[ids[i]] = b;
          roles[ids[j]] = a;
          better = true;
        }
      }
      for (const p of pool) {
        if (taken.has(p.id) || !roles[ids[i]]) continue;
        if (value(p.id, ids[i]) > value(roles[ids[i]], ids[i])) {
          taken.delete(roles[ids[i]]);
          roles[ids[i]] = p.id;
          taken.add(p.id);
          better = true;
        }
      }
    }
    if (!better) break;
  }
  const rest = pool.filter((p) => !taken.has(p.id)).sort((a, b) => overall(b) - overall(a));
  const bench = [];
  for (const line of ["def", "mid", "fwd"]) {
    const p = rest.find((x) => !bench.includes(x.id) && positionById(x.positions[0])?.line === line);
    if (p && bench.length < SQUAD.bench) bench.push(p.id);
  }
  for (const p of rest) if (bench.length < SQUAD.bench && !bench.includes(p.id)) bench.push(p.id);
  return { roles, bench };
}
function scarcity(pool, roleId) {
  return pool.filter((p) => fitOf(p.positions, roleId).penalty >= -3).length;
}
function selectionOf(data) {
  const list = listOf(data);
  const sel = data.selection;
  if (!sel || typeof sel !== "object" || !sel.roles || !Array.isArray(sel.bench)) data.selection = autoPick(list);
  return data.selection;
}
function validate(list, sel) {
  const problems = [];
  const warnings = [];
  const seen = /* @__PURE__ */ new Map();
  const note = (id, where) => {
    if (seen.has(id)) problems.push(`${byId(list, id)?.name ?? id} is picked twice (${seen.get(id)} and ${where})`);
    else seen.set(id, where);
  };
  if (!sel || !sel.roles) return { ok: false, problems: ["No team picked"], warnings };
  for (const r of ROLES) {
    const id = sel.roles[r.id];
    const p = id ? byId(list, id) : null;
    if (!id) problems.push(`No one at ${r.name}`);
    else if (!p) problems.push(`${r.name}: that player is no longer on the list`);
    else {
      note(id, r.name);
      if (!available(p)) problems.push(`${p.name} (${r.name}) is ${p.fit}`);
      const f = fitOf(p.positions, r.id);
      if (f.penalty <= -6) warnings.push(`${p.name} is out of position at ${r.name} (${f.penalty})`);
    }
  }
  const bench = sel.bench ?? [];
  if (bench.length !== SQUAD.bench) problems.push(`The bench needs ${SQUAD.bench} (has ${bench.length})`);
  bench.forEach((id, i) => {
    const p = byId(list, id);
    if (!p) problems.push(`Bench ${i + 1}: that player is no longer on the list`);
    else {
      note(id, "the bench");
      if (!available(p)) problems.push(`${p.name} (bench) is ${p.fit}`);
    }
  });
  const fitCount = list.filter(available).length;
  if (fitCount < SQUAD.squad) problems.push(`Only ${fitCount} fit players: a match needs ${SQUAD.squad}`);
  const rucks = list.filter((p) => p.positions.includes("RK")).length;
  if (rucks < SQUAD.rucksOnList) warnings.push(`Only ${rucks} ruck on the list (${SQUAD.rucksOnList} recommended)`);
  if (!bench.some((id) => byId(list, id)?.positions.includes("RK")) && !bench.some((id) => byId(list, id)?.positions.includes("UT"))) warnings.push("No back-up ruck or utility on the bench");
  return { ok: problems.length === 0, problems, warnings };
}
function slotOf(sel, id) {
  for (const [r, pid] of Object.entries(sel.roles)) if (pid === id) return `role:${r}`;
  const i = sel.bench.indexOf(id);
  return i >= 0 ? `bench:${i}` : null;
}
const getSlot = (sel, slot) => slot.startsWith("role:") ? sel.roles[slot.slice(5)] ?? null : sel.bench[Number(slot.slice(6))] ?? null;
function setSlot(sel, slot, id) {
  if (slot.startsWith("role:")) {
    if (id) sel.roles[slot.slice(5)] = id;
    else delete sel.roles[slot.slice(5)];
  } else {
    const i = Number(slot.slice(6));
    if (id) sel.bench[i] = id;
    else sel.bench.splice(i, 1);
  }
}
function moveTo(sel, slot, id) {
  const out = { roles: { ...sel.roles }, bench: [...sel.bench] };
  const from = slotOf(out, id);
  const there = getSlot(out, slot);
  if (from === slot) return out;
  if (slot.startsWith("bench:") && Number(slot.slice(6)) >= out.bench.length) {
    if (from) setSlot(out, from, null);
    out.bench.push(id);
    return out;
  }
  setSlot(out, slot, id);
  if (from) setSlot(out, from, there);
  return out;
}
function leaveOut(sel, id) {
  const out = { roles: { ...sel.roles }, bench: [...sel.bench] };
  const from = slotOf(out, id);
  if (from) setSlot(out, from, null);
  return out;
}
function lockOf(data) {
  const season = seasonOf(data);
  const day = data.date.day;
  const next = nextMatch(season, day);
  if (next?.kind === "round" && next.day - day <= 1 && next.day - day >= 0) {
    return { locked: true, line: `Selection is locked: Round ${next.round} is ${next.day === day ? "today" : "tomorrow"}.` };
  }
  return { locked: false, line: next?.kind === "round" ? `Selection locks the day before Round ${next.round} (day ${next.day - 1}).` : "No match coming up." };
}
function sideFrom(list, sel, { id = "YOU", name, short = null, colours, year = null }) {
  const form = (p) => {
    if (year == null) return p;
    const d = (p.form ?? 0) * FORM_STAT - (p.unsettled === year ? UNSETTLED_STAT : 0);
    if (!d) return p;
    const q = { ...p };
    for (const k of STAT_KEYS) q[k] = Math.max(1, Math.round(p[k] + d));
    return q;
  };
  const players = ROLES.map((r) => ({ ...form(byId(list, sel.roles[r.id])), role: r.id }));
  const bench = sel.bench.map((pid) => ({ ...form(byId(list, pid)) }));
  return { id, name, short: short ?? name.split(" ").slice(-1)[0], colours, players, bench };
}
export {
  STAT_KEYS,
  autoPick,
  available,
  byId,
  leaveOut,
  listOf,
  lockOf,
  makeList,
  makePlayer,
  moveTo,
  overall,
  overallFor,
  selectionOf,
  sideFrom,
  slotOf,
  validate
};
