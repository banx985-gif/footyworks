import { NAMED, NAMED_TIERS, LOCKED_TIERS, NAMED_RECORDS, RECORD_RATES, namedById } from "../../data/named.js";
import { POSITIONS, ROLE_POSITION } from "../../data/positions.js";
import { leagueById, clubById, PLAYER } from "../../data/leagues.js";
import { GROUPS } from "../../data/setup.js";
import { TRAINING } from "../../data/season.js";
import { listOf, overall } from "./squad.js";
import { derived } from "./players.js";
const RANKS = ["E", "D", "C", "B", "A", "S"];
const rankAtLeast = (rank, want) => RANKS.indexOf(rank ?? "E") >= RANKS.indexOf(want);
const tierOfLeague = (id) => leagueById(id ?? "country")?.tier ?? 1;
const DRAFT_MAX_AGE = 20;
function namedState(data) {
  data.named ??= {};
  const s = data.named;
  s.recruited ??= {};
  s.gf ??= {};
  s.records ??= {};
  s.bestTier = Math.max(s.bestTier ?? 1, tierOfLeague(data.league));
  return s;
}
function refreshNamed(data) {
  const s = namedState(data);
  const f = data.club?.founder?.id;
  if (f && namedById(f) && !s.recruited[f]) s.recruited[f] = PLAYER;
  const season = data.season ?? null;
  if (season?.premier && (season.premier === PLAYER || season.runnerUp === PLAYER)) s.gf[tierOfLeague(data.league)] = true;
  return s;
}
const isLocked = (n) => LOCKED_TIERS.includes(n.tier);
const secretOpen = (data, n) => isLocked(n) && n.eligibility.kind === "secret" && (data?.secretsFound ?? []).includes(n.eligibility.secret);
function eligibleOf(data, n) {
  const s = namedState(data);
  const e = n.eligibility;
  if (secretOpen(data, n)) return true;
  if (isLocked(n) || e.kind === "secret") return false;
  if (e.kind === "start") return true;
  if (e.kind === "league") return s.bestTier >= e.tier;
  if (e.kind === "gf") return !!Object.keys(s.gf).find((t) => Number(t) >= e.tier && s.gf[t]);
  if (e.kind === "rank") return rankAtLeast(data.rank, e.rank) && (s.records[e.record] ?? 0) >= e.count;
  return false;
}
const leagueName = (tier) => ["", "Country League", "Regional League", "State League", "National Championship", "Premier Australian League"][tier] ?? `tier ${tier}`;
function needOf(data, n) {
  const e = n.eligibility;
  const s = namedState(data);
  if (secretOpen(data, n)) return "Found through a secret: in the draft or free agency.";
  if (isLocked(n) || e.kind === "secret") return "Locked: found through a secret.";
  if (e.kind === "start") return "From the first year.";
  if (e.kind === "league") return `Reach the ${leagueName(e.tier)}.`;
  if (e.kind === "gf") return `Play a Grand Final in the ${leagueName(e.tier)}.`;
  const r = NAMED_RECORDS[e.record];
  return `Club Rank ${e.rank} and ${e.count} ${r.label} (${Math.min(e.count, Math.floor(s.records[e.record] ?? 0))} so far).`;
}
function takenIds(data) {
  const s = namedState(data);
  const ids = new Set(Object.keys(s.recruited));
  for (const p of data.list ?? []) if (p.named) ids.add(p.named);
  for (const m of Object.values(data.clubMoves ?? {})) for (const p of m.in ?? []) if (p.named) ids.add(p.named);
  return ids;
}
function markRecruited(data, id, club) {
  if (!id || !namedById(id)) return;
  namedState(data).recruited[id] ??= club;
}
function playerFrom(n) {
  const p = { id: n.id, num: 0, name: n.name, positions: [...n.positions], fit: "fit", age: n.age, morale: 70, named: n.id, tier: n.tier, trait: n.trait, dev: { pot: 1, late: false } };
  for (const [k, v] of Object.entries(n.stats)) p[k] = Math.min(TRAINING.maxStat, v);
  return p;
}
function namedPool(data, kind) {
  refreshNamed(data);
  const taken = takenIds(data);
  return NAMED.filter((n) => !taken.has(n.id) && eligibleOf(data, n) && (kind === "draft" ? n.age <= DRAFT_MAX_AGE : n.age > DRAFT_MAX_AGE)).map(playerFrom);
}
function namedMatch(data, { won, us, them, goals = 0, players = [], sel = null }) {
  const s = namedState(data);
  const r = s.records;
  const add = (k, v) => r[k] = Math.round(((r[k] ?? 0) + v) * 10) / 10;
  const list = listOf(data);
  const ids = /* @__PURE__ */ new Set([...Object.values(sel?.roles ?? {}), ...sel?.bench ?? []]);
  const side = list.filter((p) => ids.has(p.id));
  const avg = (k) => (side.length ? side.reduce((t, p) => t + (derived(p)[k] ?? 50), 0) / side.length : 50) / 50;
  if (won && them < RECORD_RATES.defensiveWinUnder) add("defensiveWins", 1);
  add("goals", goals);
  if (won) add("disposalsInWins", players.reduce((t, p) => t + (p.disposals ?? 0), 0));
  add("interceptMarks", RECORD_RATES.interceptMarks * avg("intercept"));
  add("interceptPossessions", RECORD_RATES.interceptPossessions * avg("intercept"));
  add("reboundChains", RECORD_RATES.reboundChains * avg("workRate"));
  add("clearances", RECORD_RATES.clearances * avg("clearance"));
  add("hitOuts", RECORD_RATES.hitOuts * avg("ruckCraft"));
  add("contestedMarks", RECORD_RATES.contestedMarks * avg("marking"));
  for (const [role, id] of Object.entries(sel?.roles ?? {})) {
    const p = list.find((x) => x.id === id);
    const pos = ROLE_POSITION[role];
    if (!p || !pos) continue;
    p.played = [.../* @__PURE__ */ new Set([...p.played ?? [], pos])];
    r.positions = Math.max(r.positions ?? 0, p.played.length);
  }
  return r;
}
function namedRows(data) {
  refreshNamed(data);
  const s = namedState(data);
  const mine = new Map(listOf(data).filter((p) => p.named || p.founder).map((p) => [p.named ?? data.club?.founder?.id, p]));
  const elsewhere = /* @__PURE__ */ new Map();
  for (const [club, m] of Object.entries(data.clubMoves ?? {})) for (const p of m.in ?? []) if (p.named && !(m.out ?? []).includes(p.id)) elsewhere.set(p.named, club);
  return NAMED.map((n) => {
    let state;
    let line;
    if (mine.has(n.id)) {
      state = "yours";
      line = `Yours · rating ${overall(mine.get(n.id))}`;
    } else if (elsewhere.has(n.id)) {
      state = "elsewhere";
      line = `At ${clubById(elsewhere.get(n.id))?.name ?? elsewhere.get(n.id)}: trade for them`;
    } else if (s.recruited[n.id]) {
      state = "gone";
      line = "Recruited before (gone from the league)";
    } else if (eligibleOf(data, n)) {
      state = "pool";
      line = n.age <= DRAFT_MAX_AGE ? "In the draft (Day 231)" : "A free agent (Days 232–252)";
    } else {
      state = isLocked(n) ? "locked" : "later";
      line = needOf(data, n);
    }
    return { n, state, line, tier: NAMED_TIERS[n.tier] };
  });
}
function checkNamed() {
  const errors = [];
  const ids = /* @__PURE__ */ new Set();
  const posIds = new Set(POSITIONS.map((p) => p.id));
  if (NAMED.length !== 50) errors.push(`${NAMED.length} named players, not 50`);
  for (const g of Object.keys(GROUPS)) {
    const inG = NAMED.filter((n) => n.group === g);
    if (inG.length !== 10) errors.push(`${g}: ${inG.length} players`);
    const count = (t) => inG.filter((n) => n.tier === t).length;
    if (count("standard") !== 2 || count("rare") !== 4 || count("elite") !== 2 || count("legendary") !== 1 || count("secret") !== 1) errors.push(`${g}: tier counts`);
  }
  for (const n of NAMED) {
    if (ids.has(n.id)) errors.push(`duplicate ${n.id}`);
    ids.add(n.id);
    if (!n.positions?.length || n.positions.some((p) => !posIds.has(p))) errors.push(`${n.id}: position ${n.position}`);
    if (!NAMED_TIERS[n.tier]) errors.push(`${n.id}: tier ${n.tier}`);
    if (n.portrait !== `assets/img_opt/players/player_portrait_${n.id.toLowerCase()}.webp`) errors.push(`${n.id}: portrait`);
    if (!/^chibi_\d\d_/.test(n.chibi?.base ?? "")) errors.push(`${n.id}: chibi`);
    if (Object.values(n.stats).some((v) => !(v > 0))) errors.push(`${n.id}: stats`);
    const e = n.eligibility;
    if (isLocked(n) !== (e.kind === "secret")) errors.push(`${n.id}: Legendary / Secret must be secret-locked, and only they`);
    if (e.kind === "rank" && !NAMED_RECORDS[e.record]) errors.push(`${n.id}: record ${e.record}`);
  }
  return errors;
}
export {
  DRAFT_MAX_AGE,
  checkNamed,
  eligibleOf,
  isLocked,
  markRecruited,
  namedMatch,
  namedPool,
  namedRows,
  namedState,
  needOf,
  playerFrom,
  refreshNamed,
  secretOpen,
  takenIds
};
