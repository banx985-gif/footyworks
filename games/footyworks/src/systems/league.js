import { Rng } from "../../../../core/Rng.js";
import { PLAYER } from "../../data/leagues.js";
import { LEAGUE_RULES } from "../../data/season.js";
import { seasonOf } from "./season.js";
function quickScore(a, b, rng, homeAdv = LEAGUE_RULES.homeAdv) {
  const diff = a + homeAdv - b;
  const k = LEAGUE_RULES.shotK;
  const shots = (m) => Math.max(2, Math.round(m + (rng.next() + rng.next() + rng.next() - 1.5) * Math.sqrt(m) * 2));
  const sa = shots(LEAGUE_RULES.baseShots * Math.exp(k * diff));
  const sb = shots(LEAGUE_RULES.baseShots * Math.exp(-k * diff));
  const goals = (s) => {
    let g = 0;
    for (let i = 0; i < s; i++) if (rng.next() < LEAGUE_RULES.accuracy) g++;
    return g;
  };
  const hg = goals(sa);
  const ag = goals(sb);
  return { hg, hb: sa - hg, ag, ab: sb - ag };
}
const pts = (g, b) => g * 6 + b;
const scoreText = (g, b) => `${g}.${b} (${pts(g, b)})`;
const winnerOf = (r) => pts(r.hg, r.hb) > pts(r.ag, r.ab) ? r.home : pts(r.ag, r.ab) > pts(r.hg, r.hb) ? r.away : null;
function resultsOf(data) {
  const s = seasonOf(data);
  if (!s.results || typeof s.results !== "object") s.results = {};
  return s.results;
}
function ladderOf(data) {
  const s = seasonOf(data);
  const res = resultsOf(data);
  const rows = new Map(s.clubs.map((c) => [c, { club: c, played: 0, won: 0, lost: 0, drawn: 0, for: 0, against: 0, points: 0 }]));
  for (const r of s.fixture) {
    for (const g of res[`R${r.round}`] ?? []) {
      const h = rows.get(g.home);
      const a = rows.get(g.away);
      const hp = pts(g.hg, g.hb);
      const ap = pts(g.ag, g.ab);
      h.played++;
      a.played++;
      h.for += hp;
      h.against += ap;
      a.for += ap;
      a.against += hp;
      if (hp > ap) {
        h.won++;
        a.lost++;
        h.points += 4;
      } else if (ap > hp) {
        a.won++;
        h.lost++;
        a.points += 4;
      } else {
        h.drawn++;
        a.drawn++;
        h.points += 2;
        a.points += 2;
      }
    }
  }
  const list = [...rows.values()].map((x) => ({ ...x, percentage: x.against ? Math.round(x.for / x.against * 1e3) / 10 : x.for ? 999 : 100 }));
  list.sort((a, b) => b.points - a.points || b.percentage - a.percentage || b.for - a.for || s.clubs.indexOf(a.club) - s.clubs.indexOf(b.club));
  list.forEach((x, i) => x.pos = i + 1);
  return list;
}
const positionOf = (data, club = PLAYER) => ladderOf(data).find((r) => r.club === club)?.pos ?? null;
function playRound(data, round, strengthOf, mine = null) {
  const s = seasonOf(data);
  const r = s.fixture.find((x) => x.round === round);
  const res = resultsOf(data);
  if (!r || res[`R${round}`]) return res[`R${round}`] ?? null;
  const rng = new Rng(`round:${data.seed}:${s.year}:${round}`);
  res[`R${round}`] = r.games.map((g) => {
    const ours = g.home === PLAYER || g.away === PLAYER;
    const q = ours && mine ? mine : quickScore(strengthOf(g.home, true), strengthOf(g.away), rng);
    return { home: g.home, away: g.away, hg: q.hg, hb: q.hb, ag: q.ag, ab: q.ab, played: ours && !!mine && !mine.quick };
  });
  return res[`R${round}`];
}
function finalsGames(data, week) {
  const res = resultsOf(data);
  const top = ladderOf(data).slice(0, 4).map((x) => x.club);
  if (week === 1) return [{ name: "Qualifying Final", home: top[0], away: top[1] }, { name: "Elimination Final", home: top[2], away: top[3] }];
  const w1 = res.F1;
  if (!w1) return [];
  if (week === 2) return [{ name: "Preliminary Final", home: loserOf(w1[0]), away: winnerOfFinal(w1[1]) }];
  const w2 = res.F2;
  if (!w2) return [];
  return [{ name: "Grand Final", home: winnerOfFinal(w1[0]), away: winnerOfFinal(w2[0]) }];
}
const winnerOfFinal = (g) => winnerOf(g) ?? g.home;
const loserOf = (g) => winnerOfFinal(g) === g.home ? g.away : g.home;
const inFinals = (data, week) => finalsGames(data, week).some((g) => g.home === PLAYER || g.away === PLAYER);
function playFinals(data, week, strengthOf, mine = null) {
  const s = seasonOf(data);
  const res = resultsOf(data);
  if (res[`F${week}`]) return res[`F${week}`];
  const games = finalsGames(data, week);
  if (!games.length) return null;
  const rng = new Rng(`finals:${data.seed}:${s.year}:${week}`);
  res[`F${week}`] = games.map((g) => {
    const ours = g.home === PLAYER || g.away === PLAYER;
    let q = ours && mine ? { ...mine } : quickScore(strengthOf(g.home, true, true), strengthOf(g.away, false, true), rng, 0);
    if (pts(q.hg, q.hb) === pts(q.ag, q.ab)) q = rng.next() < 0.5 + (strengthOf(g.home) - strengthOf(g.away)) * 0.03 ? { ...q, hg: q.hg + 1, extra: true } : { ...q, ag: q.ag + 1, extra: true };
    return { name: g.name, home: g.home, away: g.away, hg: q.hg, hb: q.hb, ag: q.ag, ab: q.ab, extra: !!q.extra, played: ours && !!mine && !mine.quick };
  });
  if (week === 3) {
    const gf = res.F3[0];
    s.premier = winnerOfFinal(gf);
    s.runnerUp = loserOf(gf);
  }
  return res[`F${week}`];
}
function finishOf(data) {
  const s = seasonOf(data);
  const res = resultsOf(data);
  if (s.premier) return s.premier === PLAYER ? "premiers" : s.runnerUp === PLAYER ? "runnerUp" : res.F2?.[0] && [res.F2[0].home, res.F2[0].away].includes(PLAYER) ? "prelim" : res.F1?.some((g) => [g.home, g.away].includes(PLAYER)) ? "week1" : "missed";
  if (res.R14 && !ladderOf(data).slice(0, 4).some((x) => x.club === PLAYER)) return "missed";
  return null;
}
export {
  finalsGames,
  finishOf,
  inFinals,
  ladderOf,
  playFinals,
  playRound,
  positionOf,
  pts,
  quickScore,
  resultsOf,
  scoreText,
  winnerOf
};
