import { COMPETITIONS, compById, ROUND_NAMES } from "../../data/competitions.js";
import { ROUND_DAY, ROUNDS, FINALS_WEEKS, EVENTS, CALENDAR } from "../../data/calendar.js";
import { PLAYER, CLUBS, clubById, leagueById, LEAGUES } from "../../data/leagues.js";
import { Rng } from "../../../../core/Rng.js";
import { quickScore, pts, ladderOf } from "./league.js";
import { seasonOf } from "./season.js";
import { clubRating, clubListOf } from "./clubs.js";
import { listOf, overall } from "./squad.js";
import { receive, moneyScale } from "./finance.js";
import { earn } from "./promotion.js";
import { clubPower } from "./matchday.js";
import { cupHeat } from "./rivalry.js";
import { itemCup } from "./items.js";
const RANKS = ["E", "D", "C", "B", "A", "S"];
const tierOf = (data) => leagueById(data.league ?? "country")?.tier ?? 1;
const nameOf = (club, data) => club === PLAYER ? data.club?.name ?? "Your club" : clubById(club)?.name ?? club;
function cupsOf(data) {
  const y = data.date?.year ?? 1;
  if (data.cups?.year !== y) data.cups = { year: y, runs: {} };
  return data.cups;
}
const premierThisYear = (data, league) => {
  const s = seasonOf(data);
  return s.premier === PLAYER && (data.league ?? "country") === league;
};
function allStarsOf(data) {
  const s = seasonOf(data);
  const clubs = [...new Set(s.fixture.flatMap((r) => r.games.flatMap((g) => [g.home, g.away])))];
  const all = clubs.flatMap((c) => (c === PLAYER ? listOf(data) : clubListOf(data, c)).map((p) => ({ club: c, r: overall(p) })));
  all.sort((a, b) => b.r - a.r);
  return all.slice(0, 22).filter((x) => x.club === PLAYER).length;
}
function entryOf(data, comp) {
  const e = comp.entry;
  if (!e) return { ok: false, why: "League only" };
  if (!comp.tiers.includes(tierOf(data))) return { ok: false, why: `For ${comp.tiers.map((t) => LEAGUES[t - 1].short).join(", ")} clubs` };
  if (e.kind === "premierLower") return premierThisYear(data, "country") || premierThisYear(data, "regional") ? { ok: true } : { ok: false, why: comp.entryLine };
  if (e.kind === "topTwo") {
    const row = ladderOf(data).find((r) => r.club === PLAYER);
    return row && row.played >= ROUNDS && row.pos <= 2 ? { ok: true } : { ok: false, why: comp.entryLine };
  }
  if (e.kind === "rank") return RANKS.indexOf(data.rank ?? "E") >= RANKS.indexOf(e.rank) ? { ok: true } : { ok: false, why: comp.entryLine };
  if (e.kind === "allStars") {
    const n = allStarsOf(data);
    return n >= e.count ? { ok: true, n } : { ok: false, why: `${comp.entryLine} (now ${n})`, n };
  }
  if (e.kind === "legends") return RANKS.indexOf(data.rank ?? "E") >= RANKS.indexOf("A") ? { ok: true } : { ok: false, why: comp.entryLine };
  if (e.kind === "pantheon") {
    const gods = listOf(data).filter((p) => p.god).length;
    const c11 = (data.records?.trophies ?? []).some((t) => t.id === "C11");
    return gods >= 4 && c11 ? { ok: true } : { ok: false, why: `${comp.entryLine} (Gods ${Math.min(4, gods)}/4${c11 ? ", Legends Cup won" : ""})` };
  }
  if (e.kind === "champion") return premierThisYear(data, "premier") && data.rank === "S" ? { ok: true } : { ok: false, why: comp.entryLine };
  return { ok: false, why: comp.entryLine };
}
function fieldFor(data, comp, withPlayer) {
  const from = comp.fieldTiers ?? comp.tiers;
  const pool = CLUBS.filter((c) => from.includes(leagueById(c.league).tier)).map((c) => ({ id: c.id, r: clubRating(data, c.id) }));
  pool.sort((a, b) => b.r - a.r || a.id.localeCompare(b.id));
  const need = comp.size - (withPlayer ? 1 : 0);
  const field = pool.slice(0, need).map((x) => x.id);
  if (withPlayer) field.push(PLAYER);
  const rng = new Rng(`cup:${data.seed}:${data.date.year}:${comp.id}`);
  for (let i = field.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [field[i], field[j]] = [field[j], field[i]];
  }
  return field;
}
const powerOf = (data, club) => club === PLAYER ? clubPower(data, PLAYER, false, true) : clubRating(data, club);
function tie(data, comp, a, b, round) {
  const rng = new Rng(`tie:${data.seed}:${data.date.year}:${comp.id}:${round}:${a}:${b}`);
  const q = quickScore(powerOf(data, a), powerOf(data, b), rng, 0);
  let pa = pts(q.hg, q.hb);
  let pb = pts(q.ag, q.ab);
  let extra = false;
  if (pa === pb) {
    extra = true;
    if (rng.next() < 0.5 + (powerOf(data, a) - powerOf(data, b)) / 40) q.hg++;
    else q.ag++;
    pa = pts(q.hg, q.hb);
    pb = pts(q.ag, q.ab);
  }
  return { a, b, winner: pa > pb ? a : b, score: `${q.hg}.${q.hb} (${pa}) to ${q.ag}.${q.ab} (${pb})`, margin: Math.abs(pa - pb), extra };
}
function cupDay(data, day) {
  const out = [];
  const cups = cupsOf(data);
  for (const comp of COMPETITIONS) {
    if (comp.kind !== "cup") continue;
    if (!gateOpen(data, comp)) continue;
    const i = comp.days.indexOf(day);
    if (i < 0) continue;
    let run = cups.runs[comp.id];
    if (i === 0) {
      if (!comp.tiers.includes(tierOf(data))) continue;
      const e = entryOf(data, comp);
      run = cups.runs[comp.id] = { id: comp.id, field: fieldFor(data, comp, e.ok), round: 0, ties: [], entered: e.ok, out: false, winner: null, done: false };
      run.alive = [...run.field];
      if (e.ok) out.push({ kind: "cup", text: `${comp.name}: the club is in! ${comp.size > 2 ? `${comp.size} clubs, ${comp.days.length} rounds from Day ${comp.days[0]}.` : "One exhibition match today."}` });
    }
    if (!run || run.done || run.round !== i) continue;
    const names = ROUND_NAMES[comp.size];
    const next = [];
    for (let k = 0; k < run.alive.length; k += 2) {
      const t = tie(data, comp, run.alive[k], run.alive[k + 1], i);
      run.ties.push({ round: i, ...t });
      next.push(t.winner);
      if (t.a === PLAYER || t.b === PLAYER) {
        const opp = t.a === PLAYER ? t.b : t.a;
        const won = t.winner === PLAYER;
        const us = t.a === PLAYER ? t.score : t.score.split(" to ").reverse().join(" to ");
        out.push({ kind: "cup", text: `${comp.name} ${names[i]}: ${won ? "won" : "lost"} ${us} against ${nameOf(opp, data)}${t.extra ? " after extra time" : ""}.` });
        out.push(...cupHeat(data, opp, t.margin));
        if (!won) run.out = true;
      }
    }
    run.alive = next;
    run.round++;
    if (run.round >= comp.days.length) {
      run.done = true;
      run.winner = run.alive[0];
      if (run.winner === PLAYER) {
        const k = moneyScale(data);
        receive(data, Math.round(comp.prize.credits * k), `${comp.name} prize`, "prize");
        earn(data, "cup", comp.prize.points);
        for (const p of listOf(data)) p.morale = Math.min(100, (p.morale ?? 60) + comp.prize.morale);
        const rec = data.records ??= {};
        rec.trophies = [...rec.trophies ?? [], { id: comp.id, year: data.date.year }];
        out.push({ kind: "premiers", text: `${comp.name} winners! +${Math.round(comp.prize.credits * k).toLocaleString("en-AU")} Credits` });
        out.push(...itemCup(data, comp.id, day));
      } else if (!run.entered) out.push({ kind: "cup", text: `${comp.name}: won by ${nameOf(run.winner, data)}.` });
    }
  }
  return out;
}
function trophiesOf(data) {
  const rec = data.records ?? {};
  const leagueIn = (y) => (rec.promotions ?? []).filter((p) => p.year <= y).at(-1)?.to ?? "country";
  const flags = (rec.premiershipYears ?? []).map((y) => ({ id: compForLeague(leagueIn(y)), year: y })).filter((x) => x.id);
  return [...flags, ...rec.trophies ?? []].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
}
const compForLeague = (league) => COMPETITIONS.find((c) => c.kind === "league" && c.league === league)?.id ?? null;
function gateOpen(data, comp) {
  if (!comp.gate) return true;
  const ng = data?.ngPlus ?? 0;
  if (comp.gate === "postgame") return ng >= 1 || !!data?.grade;
  if (comp.gate === "ngplus") return ng >= 1;
  return false;
}
function compState(data, comp) {
  if (comp.kind === "secret" || !gateOpen(data, comp)) return { status: "secret", line: "A secret." };
  if (comp.kind === "league") {
    const here = (data.league ?? "country") === comp.league;
    return { status: here ? "playing" : "other", line: here ? "Your league this year." : `For ${leagueById(comp.league).name} clubs.` };
  }
  const run = cupsOf(data).runs[comp.id];
  const day = data.date.day;
  if (run?.done) return { status: run.winner === PLAYER ? "won" : run.entered ? "out" : "done", line: run.winner === PLAYER ? "Winners this year!" : `Won by ${nameOf(run.winner, data)}${run.entered ? " (the club went out)" : ""}.` };
  if (run) {
    const names = ROUND_NAMES[comp.size];
    if (run.entered && run.out) return { status: "out", line: `Out. The ${names[run.round]} is on Day ${comp.days[run.round]}.` };
    if (run.entered) {
      const opp = run.alive[run.alive.indexOf(PLAYER) ^ 1];
      return { status: "in", line: `${names[run.round]} on Day ${comp.days[run.round]} against ${nameOf(opp, data)}.` };
    }
    return { status: "running", line: `Being played; the club is not in it (${comp.entryLine}).` };
  }
  const e = entryOf(data, comp);
  if (!comp.tiers.includes(tierOf(data))) return { status: "other", line: e.why };
  if (day > comp.days[0]) return { status: "done", line: "Played earlier this year." };
  return { status: e.ok ? "qualified" : "open", line: e.ok ? `Qualified: starts Day ${comp.days[0]}.` : `Entry: ${e.why}. Starts Day ${comp.days[0]}.` };
}
function checkCompetitions() {
  const errors = [];
  const taken = /* @__PURE__ */ new Set([...Array.from({ length: ROUNDS }, (_, r) => ROUND_DAY(r + 1)), ...FINALS_WEEKS.map((f) => f.day), ...EVENTS.filter((e) => e.kind !== "period").map((e) => e.day)]);
  const ids = /* @__PURE__ */ new Set();
  for (const c of COMPETITIONS) {
    if (ids.has(c.id)) errors.push(`${c.id} twice`);
    ids.add(c.id);
    if (c.kind === "cup") {
      if (!(c.size === 2 ** c.days.length)) errors.push(`${c.id}: ${c.size} clubs need ${Math.log2(c.size)} days`);
      if (!ROUND_NAMES[c.size]) errors.push(`${c.id}: no round names`);
      for (const d of c.days) {
        if (taken.has(d)) errors.push(`${c.id}: Day ${d} clashes`);
        if (d < 1 || d > CALENDAR.daysPerYear) errors.push(`${c.id}: Day ${d}`);
        taken.add(d);
      }
      for (let i = 1; i < c.days.length; i++) if (!(c.days[i] > c.days[i - 1])) errors.push(`${c.id}: days must rise`);
      if (!c.entry || !c.prize || !c.tiers.length) errors.push(`${c.id}: entry, prize and tiers`);
      const pool = CLUBS.filter((x) => (c.fieldTiers ?? c.tiers).includes(leagueById(x.league).tier)).length;
      if (c.gate && !["postgame", "ngplus"].includes(c.gate)) errors.push(`${c.id}: gate ${c.gate}`);
      if (pool < c.size) errors.push(`${c.id}: only ${pool} clubs`);
    }
  }
  if (COMPETITIONS.length !== 12) errors.push(`${COMPETITIONS.length} competitions, not 12`);
  return { ok: errors.length === 0, errors };
}
export {
  checkCompetitions,
  compForLeague,
  compState,
  cupDay,
  cupsOf,
  entryOf,
  gateOpen,
  trophiesOf
};
