import { Rng } from "../../../../core/Rng.js";
import { ABILITIES, abilityById, EVOLUTIONS, ABILITY_RULES as R, TIER_STRENGTH, TRAIT_ABILITY, TIER_NAMES } from "../../data/abilities.js";
import { NAMED } from "../../data/named.js";
import { listOf, selectionOf, byId } from "./squad.js";
import { spend, moneyScale } from "./finance.js";
import { positionById } from "../../data/positions.js";
import { godById } from "../../data/gods.js";
const BY_NAME = Object.fromEntries(ABILITIES.map((a) => [a.name, a.id]));
const NAMED_BY_ID = Object.fromEntries(NAMED.map((n) => [n.id, n]));
const LINE_OF = {};
EVOLUTIONS.forEach((line, i) => line.forEach((id, step) => LINE_OF[id] = { line: i, step }));
const nextOf = (id) => {
  const l = LINE_OF[id];
  return l && l.step < 2 ? EVOLUTIONS[l.line][l.step + 1] : null;
};
const related = (a, b) => LINE_OF[a] && LINE_OF[b] && LINE_OF[a].line === LINE_OF[b].line;
const signatureFor = (trait) => BY_NAME[trait] ?? TRAIT_ABILITY[trait] ?? null;
const lineOf = (p) => positionById(p.positions?.[0])?.line ?? "mid";
function abilitiesOf(data, p) {
  if (p.ab) return p.ab;
  const rng = new Rng(`ability:${data?.seed ?? "club"}:${p.id}`);
  let innate = null;
  if (rng.next() < R.innateChance) {
    const lean = R.lineLeans[p.positions?.[0] === "RK" ? "ruck" : lineOf(p)] ?? R.lineLeans.mid;
    const std = lean[Math.floor(rng.next() * lean.length)];
    innate = rng.next() < R.innateRare ? nextOf(std) : std;
  }
  const named = p.named ? NAMED_BY_ID[p.named] : null;
  const signature = named ? signatureFor(named.trait) : null;
  if (signature && innate && (signature === innate || related(signature, innate))) innate = null;
  p.ab = { innate, learned: [], signature };
  return p.ab;
}
const heldOf = (p) => [p.ab?.innate, ...(p.ab?.learned ?? []).map((l) => l.id), p.ab?.signature].filter(Boolean);
function legalCheck(p) {
  const ab = p.ab;
  if (!ab) return [];
  const errs = [];
  const held = heldOf(p);
  if (held.some((id) => !abilityById(id))) errs.push("unknown ability");
  if (new Set(held).size !== held.length) errs.push("an ability twice");
  for (let i = 0; i < held.length; i++) for (let j = i + 1; j < held.length; j++) if (held[i] !== held[j] && related(held[i], held[j])) errs.push(`${held[i]} with its own evolution ${held[j]}`);
  if ((ab.learned ?? []).length > R.learnedMax) errs.push("more than 2 learned");
  if (ab.innate && !["standard", "rare"].includes(abilityById(ab.innate)?.tier)) errs.push("innate must be Standard or Rare");
  if ((ab.learned ?? []).some((l) => !["standard", "rare", "elite"].includes(abilityById(l.id)?.tier))) errs.push("learned must be Standard to Elite");
  return errs;
}
const LOWER = ["kickErr", "handErr", "calmErr", "pressErr", "defKick", "snapSd", "setSd", "hardShot", "fatigue", "chain", "rebound1", "everywhere"];
function abilityFx(p, ids = heldOf(p)) {
  const out = {};
  const sets = ids.map((id) => abilityById(id)?.fx ?? {});
  if (p?.god && godById(p.god)?.blessing.fx) sets.push(godById(p.god).blessing.fx);
  for (const fx of sets) {
    for (const [k, v] of Object.entries(fx)) {
      if (k === "team") {
        out.team ??= {};
        for (const [tk, tv] of Object.entries(v)) out.team[tk] = out.team[tk] == null ? tv : tk === "composure" ? Math.min(out.team[tk], tv) : Math.max(out.team[tk], tv);
      } else if (out[k] == null) out[k] = v;
      else out[k] = LOWER.includes(k) ? Math.min(out[k], v) : Math.max(out[k], v);
    }
  }
  return out;
}
function teachingOf(data) {
  const t = data.teaching ??= { year: data.date?.year ?? 1, used: 0 };
  if (t.year !== (data.date?.year ?? 1)) Object.assign(t, { year: data.date?.year ?? 1, used: 0 });
  return t;
}
const sessionsLeft = (data) => Math.max(0, R.teachPerYear - teachingOf(data).used);
const teachCost = (data) => Math.round(R.teachCost * moneyScale(data));
function teachable(data, p, id) {
  const a = abilityById(id);
  const cost = teachCost(data);
  if (!a || a.tier !== "standard") return { ok: false, why: "Only Standard abilities are taught; they grow from there", cost };
  const ab = abilitiesOf(data, p);
  const held = heldOf(p);
  if (held.includes(id)) return { ok: false, why: `${p.name} has it already`, cost };
  if (held.some((h) => related(h, id))) return { ok: false, why: `${p.name} has a stronger form of it`, cost };
  if (ab.learned.length >= R.learnedMax) return { ok: false, why: `${p.name} has learned two already`, cost };
  if ((p[a.stat] ?? 0) < R.teachStat) return { ok: false, why: `Needs ${R.teachStat}+ ${a.stat.toUpperCase()}`, cost };
  if (sessionsLeft(data) <= 0) return { ok: false, why: "No coaching sessions left this year", cost };
  return { ok: true, cost };
}
function teach(data, pid, id) {
  const p = byId(listOf(data), pid);
  if (!p) return { ok: false, why: "Not on the list" };
  const c = teachable(data, p, id);
  if (!c.ok) return c;
  const paid = spend(data, c.cost, `Ability coaching: ${p.name}`, "abilities", "research");
  if (!paid.ok) return paid;
  p.ab.learned.push({ id, games: 0, year: data.date?.year ?? 1 });
  teachingOf(data).used++;
  return { ok: true, cost: c.cost, ability: abilityById(id) };
}
function evolveNeed(p, l) {
  const next = nextOf(l.id);
  if (!next) return null;
  const tier = abilityById(next).tier;
  const need = R.evolve[tier];
  if (!need) return null;
  return { next, games: need.games, stat: need.stat, statKey: abilityById(next).stat };
}
function abilityMatch(data, played = []) {
  const list = listOf(data);
  const lines = [];
  for (const x of played) {
    const p = byId(list, x.id);
    if (!p) continue;
    const ab = abilitiesOf(data, p);
    for (const l of ab.learned) {
      l.games = (l.games ?? 0) + 1;
      const need = evolveNeed(p, l);
      if (!need || l.games < need.games || (p[need.statKey] ?? 0) < need.stat) continue;
      const from = abilityById(l.id);
      l.id = need.next;
      l.games = 0;
      const to = abilityById(l.id);
      lines.push({ kind: "ability", text: `${p.name}'s ${from.name} became ${to.name} (${TIER_NAMES[to.tier]}).` });
    }
  }
  return lines;
}
function abilityStrength(data) {
  const list = listOf(data);
  const sel = selectionOf(data);
  const ids = [...Object.values(sel?.roles ?? {}), ...sel?.bench ?? []];
  let t = 0;
  for (const id of ids) {
    const p = byId(list, id);
    if (!p) continue;
    abilitiesOf(data, p);
    for (const a of heldOf(p)) t += TIER_STRENGTH[abilityById(a)?.tier] ?? 0;
  }
  return Math.min(3, Math.round(t * 100) / 100);
}
function checkAbilities() {
  const errors = [];
  if (ABILITIES.length !== 40) errors.push(`${ABILITIES.length} abilities, not 40`);
  if (new Set(ABILITIES.map((a) => a.id)).size !== 40 || new Set(ABILITIES.map((a) => a.name)).size !== 40) errors.push("ids / names twice");
  const count = (t) => ABILITIES.filter((a) => a.tier === t).length;
  if (count("standard") !== 10 || count("rare") !== 10 || count("elite") !== 10 || count("legendary") !== 5 || count("secret") !== 5) errors.push("tiers 10/10/10/5/5");
  const seen = /* @__PURE__ */ new Set();
  for (const line of EVOLUTIONS) {
    if (line.map((id) => abilityById(id)?.tier).join() !== "standard,rare,elite") errors.push(`evolution ${line.join("→")}`);
    for (const id of line) {
      if (seen.has(id)) errors.push(`${id} in two lines`);
      seen.add(id);
    }
  }
  for (const a of ABILITIES) if (!a.fx || !Object.keys(a.fx).length || !a.effect) errors.push(`${a.id} has no effect`);
  for (const n of NAMED) if (!signatureFor(n.trait)) errors.push(`${n.id} trait ${n.trait}`);
  return { ok: !errors.length, errors };
}
export {
  abilitiesOf,
  abilityFx,
  abilityMatch,
  abilityStrength,
  checkAbilities,
  evolveNeed,
  heldOf,
  legalCheck,
  nextOf,
  sessionsLeft,
  signatureFor,
  teach,
  teachCost,
  teachable,
  teachingOf
};
