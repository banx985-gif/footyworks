import { Rng } from "../../../../core/Rng.js";
import { ROUNDS, ROUND_DAY, FINALS_WEEKS, EVENTS, PERIODS, periodAt, CALENDAR } from "../../data/calendar.js";
import { PLAYER, opponentsIn, leagueById } from "../../data/leagues.js";
function makeFixture(clubIds, seed = 1) {
  const n = clubIds.length;
  if (n % 2 || n < 2) throw new Error("A fixture needs an even number of clubs");
  const rng = new Rng(`fixture:${seed}`);
  const t = rng.shuffle([...clubIds]);
  const half = [];
  const last = /* @__PURE__ */ new Map();
  const homes = new Map(clubIds.map((c) => [c, 0]));
  const wants = (c) => (last.get(c) === false ? 2 : last.get(c) === true ? 0 : 1) - homes.get(c) * 0.01;
  for (let k = 0; k < n - 1; k++) {
    const games = [];
    for (let i = 0; i < n / 2; i++) {
      const a = t[i];
      const b = t[n - 1 - i];
      const wa = wants(a);
      const wb = wants(b);
      const aHome = wa === wb ? (k + i) % 2 === 0 : wa > wb;
      games.push(aHome ? { home: a, away: b } : { home: b, away: a });
    }
    for (const g of games) {
      last.set(g.home, true);
      last.set(g.away, false);
      homes.set(g.home, homes.get(g.home) + 1);
    }
    half.push(games);
    t.splice(1, 0, t.pop());
  }
  const second = half.map((games) => games.map((g) => ({ home: g.away, away: g.home })));
  return [...half, ...second].map((games, i) => ({ round: i + 1, day: ROUND_DAY(i + 1), games }));
}
function newSeason({ year, league, seed }) {
  const lg = leagueById(league);
  const clubs = [PLAYER, ...opponentsIn(lg.id)];
  const fixture = makeFixture(clubs, `${seed}:${year}:${lg.id}`);
  if (fixture.length !== ROUNDS) throw new Error(`Expected ${ROUNDS} rounds, made ${fixture.length}`);
  return { year, league: lg.id, clubs, fixture, finals: FINALS_WEEKS.map((f) => ({ week: f.week, day: f.day })), complete: false };
}
function seasonOf(data) {
  if (!data.date || typeof data.date !== "object") data.date = { year: 1, round: 0 };
  const d = data.date;
  if (!(d.day >= 1 && d.day <= CALENDAR.daysPerYear)) d.day = 1;
  if (!(d.progress >= 0 && d.progress < 1)) d.progress = 0;
  if (!(d.speed === 0 || d.speed === 1 || d.speed === 2 || d.speed === 4)) d.speed = 1;
  if (!data.season || data.season.year !== d.year || !Array.isArray(data.season.fixture)) data.season = newSeason({ year: d.year, league: data.league ?? "country", seed: data.seed ?? "footyworks" });
  if (!data.records || typeof data.records !== "object") data.records = {};
  const r = data.records;
  r.seasonsCompleted ??= 0;
  r.premierships ??= 0;
  d.round = roundReached(d.day);
  return data.season;
}
function roundReached(day) {
  let r = 0;
  for (let i = 1; i <= ROUNDS; i++) if (ROUND_DAY(i) <= day) r = i;
  return r;
}
function whenText(day) {
  const p = periodAt(day);
  if (p.id === "homeaway") {
    const r = roundReached(day);
    const next = Math.min(ROUNDS, r + (r === 0 || ROUND_DAY(r) < day ? 1 : 0));
    return `Round ${Math.max(1, next)}`;
  }
  if (p.id === "finals") {
    const w = FINALS_WEEKS.find((f) => day <= f.day) ?? FINALS_WEEKS[FINALS_WEEKS.length - 1];
    return w.name;
  }
  return p.name;
}
function playerGame(round) {
  const g = round.games.find((x) => x.home === PLAYER || x.away === PLAYER);
  return g ? { home: g.home === PLAYER, opponent: g.home === PLAYER ? g.away : g.home } : null;
}
function nextMatch(season, day) {
  const r = season.fixture.find((x) => x.day >= day);
  if (r) return { kind: "round", round: r.round, day: r.day, inDays: r.day - day, ...playerGame(r) };
  const f = FINALS_WEEKS.find((x) => x.day >= day);
  if (f) return { kind: "finals", week: f.week, name: f.name, day: f.day, inDays: f.day - day };
  return null;
}
function dayEvents(season, day) {
  const out = [];
  for (const e of EVENTS) if (e.day === day) out.push({ kind: "event", event: e });
  const r = season.fixture.find((x) => x.day === day);
  if (r) out.push({ kind: "round", round: r.round, day, ...playerGame(r) });
  const f = FINALS_WEEKS.find((x) => x.day === day);
  if (f) out.push({ kind: "finals", week: f.week, name: f.name, day });
  return out;
}
function enterDay(data, day) {
  const season = seasonOf(data);
  data.date.day = day;
  data.date.round = roundReached(day);
  const evs = dayEvents(season, day);
  if (day === FINALS_WEEKS[FINALS_WEEKS.length - 1].day && !season.complete) {
    season.complete = true;
    data.records.seasonsCompleted++;
    evs.push({ kind: "seasonDone" });
  }
  return evs;
}
function newYear(data, year) {
  data.date.year = year;
  data.date.day = 1;
  data.date.round = 0;
  data.season = newSeason({ year, league: data.league ?? "country", seed: data.seed ?? "footyworks" });
  return data.season;
}
function checkFixture(fixture, clubs) {
  const p = [];
  const meet = /* @__PURE__ */ new Map();
  for (const r of fixture) {
    const seen = /* @__PURE__ */ new Set();
    for (const g of r.games) {
      if (g.home === g.away) p.push(`R${r.round}: ${g.home} plays itself`);
      for (const c of [g.home, g.away]) {
        if (seen.has(c)) p.push(`R${r.round}: ${c} twice`);
        seen.add(c);
      }
      const k = `${g.home}>${g.away}`;
      meet.set(k, (meet.get(k) ?? 0) + 1);
    }
    if (seen.size !== clubs.length) p.push(`R${r.round}: ${seen.size} of ${clubs.length} clubs play`);
  }
  for (const a of clubs)
    for (const b of clubs) if (a !== b && meet.get(`${a}>${b}`) !== 1) p.push(`${a} at home to ${b}: ${meet.get(`${a}>${b}`) ?? 0}×`);
  return p;
}
export {
  PERIODS,
  checkFixture,
  dayEvents,
  enterDay,
  makeFixture,
  newSeason,
  newYear,
  nextMatch,
  playerGame,
  roundReached,
  seasonOf,
  whenText
};
