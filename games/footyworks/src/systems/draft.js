import { Rng } from "../../../../core/Rng.js";
import { DRAFT } from "../../data/draft.js";
import { START_LIST, SECOND, SQUAD, positionById } from "../../data/positions.js";
import { PLAYER, leagueById } from "../../data/leagues.js";
import { makePlayer, listOf, overall } from "./squad.js";
import { nameFor } from "./players.js";
import { seasonOf } from "./season.js";
import { ladderOf } from "./league.js";
import { clubStrength, clubListOf } from "./clubs.js";
import { capInfo } from "./finance.js";
import { changeClub } from "./clubs.js";
import { namedPool, markRecruited } from "./named.js";
import { legacyProspects } from "./legacy.js";
import { staffPct } from "./staff.js";
import { facLevel } from "./facilities.js";
import { boostPct } from "./effects.js";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lineOf = (pos) => pos === "RK" ? "ruck" : positionById(pos)?.line ?? "mid";
const tierOf = (data) => leagueById(data.league ?? "country")?.tier ?? 1;
function poolStrength(data) {
  const s = seasonOf(data);
  const others = s.clubs.filter((c) => c !== PLAYER);
  const avg = others.reduce((t, c) => t + clubStrength(c, data.seed), 0) / others.length;
  return avg - DRAFT.belowLeague;
}
function ageFor(rng) {
  let r = rng.next();
  const band = DRAFT.ages.find((b) => (r -= b.share) < 0) ?? DRAFT.ages[0];
  return band.from + Math.floor(rng.next() * (band.to - band.from + 1));
}
function makePool(data, year) {
  const rng = new Rng(`draft:${data.seed}:${year}`);
  const n = Math.round((DRAFT.poolByTier[tierOf(data)] ?? 24) * (1 + boostPct(data, "prospects") / 100));
  const base = poolStrength(data);
  const used = new Set(listOf(data).map((p) => p.name));
  const pool = [];
  for (let i = 0; i < n; i++) {
    const pos = START_LIST[Math.floor(rng.next() * START_LIST.length)];
    const second = rng.next() < 0.5 ? SECOND[pos] : null;
    const strength = base + (rng.next() + rng.next() - 1) * DRAFT.spread * 2;
    const p = makePlayer(rng, { id: `D${year}-${String(i + 1).padStart(2, "0")}`, num: 0, positions: [pos, second], strength });
    p.name = nameFor(rng, used);
    p.age = ageFor(rng);
    const [a, b] = DRAFT.potential;
    p.dev = { pot: Math.round((a + rng.next() * (b - a)) * 100) / 100, late: rng.next() * 100 < DRAFT.lateBloomerPct };
    p.scoutOff = rng.next() * 2 - 1;
    p.aiOff = (rng.next() * 2 - 1) * DRAFT.aiNoise;
    pool.push(p);
  }
  const gems = Math.round(n * (staffPct(data, "gems") + boostPct(data, "gems")) / 100);
  for (let i = 0; i < gems; i++) {
    const pos = START_LIST[Math.floor(rng.next() * START_LIST.length)];
    const p = makePlayer(rng, { id: `D${year}-G${i + 1}`, num: 0, positions: [pos, rng.next() < 0.5 ? SECOND[pos] : null], strength: base + (rng.next() - 0.5) * DRAFT.spread });
    p.name = nameFor(rng, used);
    p.age = 18;
    p.dev = { pot: Math.round((DRAFT.gemPotential[0] + rng.next() * (DRAFT.gemPotential[1] - DRAFT.gemPotential[0])) * 100) / 100, late: false };
    p.scoutOff = rng.next() * 2 - 1;
    p.aiOff = (rng.next() * 2 - 1) * DRAFT.aiNoise;
    p.gem = true;
    pool.push(p);
  }
  for (const p of namedPool(data, "draft")) pool.push({ ...p, scoutOff: (rng.next() * 2 - 1) * 0.3, aiOff: 0 });
  pool.push(...legacyProspects(data, year, new Rng(`legacy:${data.seed}:${year}`), base, used));
  return pool;
}
function ensureAssets(data, year) {
  data.pickAssets ??= [];
  const clubs = seasonOf(data).clubs;
  for (const y of [year, year + 1])
    for (const c of clubs)
      for (let r = 1; r <= DRAFT.rounds; r++) {
        const id = `Y${y}-R${r}-${c}`;
        if (!data.pickAssets.some((a) => a.id === id)) data.pickAssets.push({ id, year: y, round: r, original: c, owner: c });
      }
  data.pickAssets = data.pickAssets.filter((a) => a.year >= year - 1);
}
const picksOf = (data, club = PLAYER) => {
  draftOf(data);
  return data.pickAssets.filter((a) => a.owner === club && a.year >= data.date.year).sort((a, b) => a.year - b.year || a.round - b.round);
};
function draftOrder(data) {
  const s = seasonOf(data);
  const ladder = ladderOf(data).map((r) => r.club);
  let finish2 = ladder;
  if (s.premier) finish2 = [s.premier, s.runnerUp, ...ladder.filter((c) => c !== s.premier && c !== s.runnerUp)];
  return [...finish2].reverse();
}
function draftOf(data) {
  const year = data.date?.year ?? 1;
  if (!data.draft || data.draft.year !== year || !Array.isArray(data.draft.pool)) {
    const last = data.draft?.year < year && data.draft.done ? { year: data.draft.year, made: data.draft.made.filter((m) => m.club === PLAYER) } : data.draft?.last ?? null;
    data.draft = { year, pool: makePool(data, year), made: [], at: 0, done: false, started: false, last };
  }
  ensureAssets(data, year);
  return data.draft;
}
const prospectsOf = (data) => {
  const d = draftOf(data);
  const taken = new Set(d.made.map((m) => m.prospect));
  return d.pool.filter((p) => !taken.has(p.id));
};
function sleeperOf(data) {
  if (!(staffPct(data, "sleeperClue") + boostPct(data, "sleeperClue") > 0)) return null;
  const late = prospectsOf(data).filter((p) => p.dev?.late).sort((a, b) => b.dev.pot - a.dev.pot)[0];
  return late?.id ?? null;
}
const prospectById = (data, id) => draftOf(data).pool.find((p) => p.id === id) ?? null;
function scoutOf(data, p) {
  const lv = clamp(facLevel(data, "F05") || 1, 1, 3);
  const expo = data.expoScout?.[draftOf(data).year] ?? 0;
  const w = Math.max(1, Math.round(DRAFT.scoutWidth[lv] * (1 - (staffPct(data, "scoutNarrow") + boostPct(data, "scout")) / 100) * (1 - expo / 100)));
  const truth = overall(p);
  const mid = Math.round(truth + (p.scoutOff ?? 0) * w * 0.5);
  return { lo: mid - w, hi: mid + w, mid, width: w };
}
function slots(data) {
  const order = draftOrder(data);
  const year = draftOf(data).year;
  const out = [];
  for (let r = 1; r <= DRAFT.rounds; r++)
    for (const c of order) {
      const a = data.pickAssets.find((x) => x.year === year && x.round === r && x.original === c);
      out.push({ no: out.length + 1, round: r, original: c, owner: a?.owner ?? c, asset: a?.id ?? null });
    }
  return out;
}
const slotsOf = (data) => {
  const d = draftOf(data);
  d.slots ??= slots(data);
  return d.slots;
};
const currentSlot = (data) => {
  const d = draftOf(data);
  return d.done ? null : slotsOf(data)[d.at] ?? null;
};
function draftNight(data, day) {
  if (day !== DRAFT.day) return [];
  const d = draftOf(data);
  if (d.done || d.started) return [];
  d.started = true;
  d.slots = slots(data);
  data.pending = { kind: "draft", name: "Draft Night", day };
  advance(data);
  return [{ kind: "draftNight" }];
}
function valueFor(data, club, p) {
  const list = club === PLAYER ? listOf(data) : clubListOf(data, club);
  const line = lineOf(p.positions[0]);
  const have = list.filter((x) => lineOf(x.positions[0]) === line).length;
  return overall(p) + (p.aiOff ?? 0) + (have < DRAFT.need[line] ? DRAFT.needBonus : 0) + (20 - p.age) * 0.5;
}
function take(data, slot, prospectId) {
  const d = draftOf(data);
  if (prospectId && slot.owner !== PLAYER) {
    const { scoutOff, aiOff, ...p } = d.pool.find((x) => x.id === prospectId);
    changeClub(data, slot.owner, { add: [{ ...JSON.parse(JSON.stringify(p)), morale: DRAFT.rookieMorale, drafted: { year: d.year, round: slot.round, pick: slot.no, pos: p.positions?.[0] } }] });
  }
  if (prospectId) markRecruited(data, d.pool.find((x) => x.id === prospectId)?.named, slot.owner);
  d.made.push({ no: slot.no, round: slot.round, club: slot.owner, prospect: prospectId ?? null });
  d.at++;
  if (d.at >= slotsOf(data).length) finish(data);
}
function finish(data) {
  const d = draftOf(data);
  d.done = true;
  if (data.pending?.kind === "draft") data.pending = null;
  for (const a of data.pickAssets) if (a.year === d.year) a.used = true;
}
function advance(data) {
  const d = draftOf(data);
  while (!d.done) {
    const slot = currentSlot(data);
    const left = prospectsOf(data);
    if (!left.length) {
      finish(data);
      break;
    }
    if (slot.owner === PLAYER) {
      if (listOf(data).filter((p) => !p.god).length >= SQUAD.maxList) {
        take(data, slot, null);
        continue;
      }
      break;
    }
    const best = left.reduce((b, p) => valueFor(data, slot.owner, p) > valueFor(data, slot.owner, b) ? p : b);
    take(data, slot, best.id);
  }
  return d;
}
const yourTurn = (data) => currentSlot(data)?.owner === PLAYER && !draftOf(data).done;
function signUp(data, p, slot) {
  const list = listOf(data);
  const nums = new Set(list.map((x) => x.num));
  let num = 1;
  while (nums.has(num)) num++;
  const { scoutOff, aiOff, ...rest } = p;
  const player = { ...rest, id: p.id, num, fit: "fit", morale: DRAFT.rookieMorale, salary: DRAFT.rookieSalary[slot.round - 1], drafted: { year: draftOf(data).year, round: slot.round, pick: slot.no, pos: p.positions?.[0] }, contract: { years: 3, role: "dev" } };
  list.push(player);
  return player;
}
function pickProspect(data, id) {
  if (!yourTurn(data)) return { ok: false, why: "Not your pick" };
  const p = prospectsOf(data).find((x) => x.id === id);
  if (!p) return { ok: false, why: "Already taken" };
  const slot = currentSlot(data);
  const player = signUp(data, p, slot);
  take(data, slot, p.id);
  advance(data);
  return { ok: true, player, slot };
}
const roomFor = (data) => {
  const slot = currentSlot(data);
  return !!slot && capInfo(data).room >= DRAFT.rookieSalary[slot.round - 1];
};
function passPick(data) {
  if (!yourTurn(data)) return { ok: false };
  take(data, currentSlot(data), null);
  advance(data);
  return { ok: true };
}
function autoDraft(data) {
  const got = [];
  draftOf(data);
  advance(data);
  for (let i = 0; i < 100 && yourTurn(data); i++) {
    if (!roomFor(data)) {
      passPick(data);
      continue;
    }
    const best = prospectsOf(data).sort((a, b) => scoutOf(data, b).mid - scoutOf(data, a).mid || a.age - b.age)[0];
    const r = pickProspect(data, best.id);
    if (r.ok) got.push(r.player);
  }
  if (data.pending?.kind === "draft" && draftOf(data).done) data.pending = null;
  return got;
}
function ageUp(data) {
  for (const p of listOf(data)) if (p.age >= 16 && !p.god) p.age++;
}
function growthOf(p) {
  if (!p?.dev) return 1;
  return p.dev.pot * (p.dev.late && p.age >= DRAFT.lateBloomerAge ? DRAFT.lateBloomerBoost : 1);
}
const draftLines = (data) => draftOf(data).made.filter((m) => m.club === PLAYER && m.prospect);
export {
  advance,
  ageUp,
  autoDraft,
  currentSlot,
  draftLines,
  draftNight,
  draftOf,
  draftOrder,
  growthOf,
  passPick,
  pickProspect,
  picksOf,
  prospectById,
  prospectsOf,
  roomFor,
  scoutOf,
  sleeperOf,
  slotsOf,
  yourTurn
};
