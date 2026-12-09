import { Rng } from "../../../../core/Rng.js";
import { GIVEN, FAMILY } from "../../data/names.js";
import { PLAYER_MODEL } from "../../data/positions.js";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DERIVED = [
  { id: "kickEff", label: "Kick Efficiency", w: [0.7, 0, 0, 0, 0.3] },
  { id: "handEff", label: "Handball Efficiency", w: [0, 0.7, 0, 0, 0.3] },
  { id: "marking", label: "Marking", w: [0, 0.25, 0.6, 0.15, 0] },
  { id: "tackling", label: "Tackling", w: [0, 0, 0.6, 0.25, 0.15] },
  { id: "speed", label: "Speed", w: [0, 0, 0, 0.9, 0.1] },
  { id: "endurance", label: "Endurance", w: [0, 0, 0.2, 0.8, 0] },
  { id: "strength", label: "Strength", w: [0, 0, 0.8, 0.2, 0] },
  { id: "ruckCraft", label: "Ruck Craft", w: [0, 0, 0.6, 0.15, 0.25] },
  { id: "goalSense", label: "Goal Sense", w: [0.5, 0, 0, 0, 0.5] },
  { id: "setShot", label: "Set Shot", w: [0.75, 0, 0, 0, 0.25] },
  { id: "clearance", label: "Clearance", w: [0, 0.4, 0.35, 0, 0.25] },
  { id: "intercept", label: "Intercept", w: [0, 0, 0.3, 0.2, 0.5] },
  { id: "composure", label: "Composure", w: [0, 0.3, 0, 0, 0.7] },
  { id: "workRate", label: "Work Rate", w: [0, 0, 0, 0.6, 0.4] }
];
const STATS = ["kick", "hands", "contest", "athletic", "iq"];
function derived(p) {
  const out = {};
  for (const d of DERIVED) out[d.id] = Math.round(STATS.reduce((t, k, j) => t + (p[k] ?? 0) * d.w[j], 0));
  if (!(p.positions ?? []).includes("RK")) out.ruckCraft = Math.round(out.ruckCraft * 0.7);
  out.composure = clamp(out.composure + Math.round((moraleOf(p) - 60) / 13), 1, 99);
  return out;
}
function nameFor(rng, used = /* @__PURE__ */ new Set()) {
  for (let i = 0; i < 200; i++) {
    const n = `${GIVEN[Math.floor(rng.next() * GIVEN.length)]} ${FAMILY[Math.floor(rng.next() * FAMILY.length)]}`;
    if (!used.has(n)) {
      used.add(n);
      return n;
    }
  }
  return `Player ${used.size + 1}`;
}
function ageFor(rng) {
  let r = rng.next();
  const band = PLAYER_MODEL.ageBands.find((b) => (r -= b.share) < 0) ?? PLAYER_MODEL.ageBands[0];
  return band.from + Math.floor(rng.next() * (band.to - band.from + 1));
}
const moraleOf = (p) => p?.morale >= 0 ? p.morale : PLAYER_MODEL.moraleStart;
function nudgeMorale(p, n) {
  p.morale = clamp(Math.round(moraleOf(p) + n), 0, 100);
  return p.morale;
}
const moraleNote = (p) => {
  const m = moraleOf(p);
  return m >= 85 ? "Flying" : m >= 65 ? "Happy" : m >= 45 ? "Settled" : m >= 25 ? "Flat" : "Unhappy";
};
function personalise(list, seed) {
  const rng = new Rng(`names:${seed}`);
  const used = new Set(list.filter((p) => !/^No\. \d+$/.test(p.name ?? "")).map((p) => p.name));
  for (const p of list) {
    if (!p.name || /^No\. \d+$/.test(p.name)) p.name = nameFor(rng, used);
    if (!(p.age >= 16)) p.age = p.founder ? 24 : ageFor(rng);
    if (!(p.morale >= 0)) p.morale = PLAYER_MODEL.moraleStart;
  }
  return list;
}
const surname = (p) => String(p?.name ?? "").split(" ").slice(-1)[0];
export {
  DERIVED,
  ageFor,
  derived,
  moraleNote,
  moraleOf,
  nameFor,
  nudgeMorale,
  personalise,
  surname
};
