import { Rng } from "../../../../core/Rng.js";
import { PLAYER, leagueById, clubById } from "../../data/leagues.js";
import { ROUND_DAY, FINALS_WEEKS } from "../../data/calendar.js";
import { INCOME } from "../../data/finance.js";
import { PLAYER_MODEL } from "../../data/positions.js";
import { FINALS_GATE, INJURY } from "../../data/season.js";
import { seasonOf } from "./season.js";
import { playRound, playFinals, finalsGames, ladderOf, positionOf, pts, winnerOf, finishOf, quickScore } from "./league.js";
import { teamStrength, afterMatch, quickPlayers, matchSelection, ensureAges } from "./week.js";
import { receive, gateFor, spend } from "./finance.js";
import { selectionOf, validate, autoPick, listOf } from "./squad.js";
import { clubRating } from "./clubs.js";
import { namedMatch } from "./named.js";
import { staffMatch } from "./staff.js";
import { boostPct } from "./effects.js";
import { planMatch, planStrength, currentPlan } from "./plans.js";
import { usePlan, eraNews, quickPenalty } from "./analysis.js";
import { matchHeat, battleHeat } from "./rivalry.js";
import { itemWin } from "./items.js";
import { sponsorMatch } from "./sponsors.js";
import { honoursMatch } from "./awards.js";
import { careerMatch } from "./legacy.js";
import { abilityMatch, abilityStrength } from "./abilities.js";
import { recordMatch, recordLadder } from "./achievements.js";
import { secretMatch, sheetFromEngine, quickSheet } from "./secrets.js";
import { earn, rankDay, invite, rivalIn, rivalResult, rivalMorale } from "./promotion.js";
function clubPower(data, club, home = false, finals = false) {
  if (club !== PLAYER) return clubRating(data, club);
  return teamStrength(data) + boostPct(data, "readiness") + (home ? boostPct(data, "homeEdge") : 0) + (finals ? boostPct(data, "finals") : 0) + planStrength(data) + abilityStrength(data);
}
const strengthOf = (data) => (club, home = false, finals = false) => clubPower(data, club, home, finals);
const pendingOf = (data) => data.pending ?? null;
const matchPending = (data) => data?.pending && (data.pending.kind === "round" || data.pending.kind === "finals") ? data.pending : null;
function matchDay(data, day) {
  const s = seasonOf(data);
  const out = [];
  const r = s.fixture.find((x) => x.day === day);
  if (r && !s.results?.[`R${r.round}`]) {
    const g = r.games.find((x) => x.home === PLAYER || x.away === PLAYER);
    data.pending = { kind: "round", round: r.round, name: `Round ${r.round}`, day, home: g.home === PLAYER, opponent: g.home === PLAYER ? g.away : g.home };
    out.push({ kind: "matchDay", text: `Round ${r.round}: match day` });
  }
  const f = FINALS_WEEKS.find((x) => x.day === day);
  if (f && !s.results?.[`F${f.week}`]) {
    const games = finalsGames(data, f.week);
    const ours = games.find((x) => x.home === PLAYER || x.away === PLAYER);
    if (ours) {
      data.pending = { kind: "finals", week: f.week, name: ours.name, day, home: ours.home === PLAYER, opponent: ours.home === PLAYER ? ours.away : ours.home };
      out.push({ kind: "matchDay", text: `${ours.name}: match day` });
    } else if (games.length) {
      playFinals(data, f.week, strengthOf(data));
      out.push(...finalsNews(data, f.week));
    }
  }
  return out;
}
function commitPlayed(data, engine) {
  const p = matchPending(data);
  if (!p) return null;
  const t0 = engine.teams[0];
  const t1 = engine.teams[1];
  const mine = p.home ? { hg: t0.goals, hb: t0.behinds, ag: t1.goals, ab: t1.behinds } : { hg: t1.goals, hb: t1.behinds, ag: t0.goals, ab: t0.behinds };
  const players = engine.players.filter((x) => x.team === 0).map((x) => ({ id: x.id, disposals: x.disposals, goals: x.stats?.goals ?? 0, fatigue: x.fatigue ?? 45 }));
  return commit(data, mine, players, false, { down: engine.worstDown?.[0] ?? 0, siren: engine.afterSiren === 0, usedPlay: !!engine.usedPlay, sheet: sheetFromEngine(engine) });
}
function commitQuick(data) {
  const p = matchPending(data);
  if (!p) return null;
  const rng = new Rng(`quick:${data.seed}:${data.date.year}:${p.kind}:${p.round ?? p.week}`);
  const home = p.home ? PLAYER : p.opponent;
  const away = p.home ? p.opponent : PLAYER;
  const pw = (club, h) => clubPower(data, club, h, p.kind === "finals") - (club === PLAYER ? quickPenalty(data, p.opponent) : 0);
  const q = quickScore(pw(home, true), pw(away, false), rng, p.kind === "finals" ? 0 : void 0);
  return commit(data, { ...q, quick: true }, quickPlayers(data, rng), true);
}
function commit(data, mine, players, quick, extra = {}) {
  const p = data.pending;
  const year = data.date.year;
  const lines = [];
  const full = p.home && p.kind === "round" && gateFor(data, p.opponent).full;
  ensureAges(data);
  const list = listOf(data);
  if (!validate(list, selectionOf(data)).ok) data.selection = autoPick(list);
  let game;
  if (p.kind === "round") game = playRound(data, p.round, strengthOf(data), { ...mine, quick })?.find((g) => g.home === PLAYER || g.away === PLAYER);
  else game = playFinals(data, p.week, strengthOf(data), { ...mine, quick })?.find((g) => g.home === PLAYER || g.away === PLAYER);
  data.pending = null;
  if (!game) return { lines };
  const ours = p.home ? [game.hg, game.hb, game.ag, game.ab] : [game.ag, game.ab, game.hg, game.hb];
  const us = pts(ours[0], ours[1]);
  const them = pts(ours[2], ours[3]);
  const won = us > them ? true : us < them ? false : null;
  const rec = data.records ??= {};
  rec.matches = (rec.matches ?? 0) + 1;
  if (won) rec.wins = (rec.wins ?? 0) + 1;
  const rng = new Rng(`after:${data.seed}:${year}:${p.kind}:${p.round ?? p.week}`);
  namedMatch(data, { won, us, them, goals: ours[0], players, sel: selectionOf(data) });
  const after = afterMatch(data, { won, margin: Math.abs(us - them), players }, rng);
  const head = `${won ? "Won" : won === false ? "Lost" : "Drew"} ${ours[0]}.${ours[1]} (${us}) to ${ours[2]}.${ours[3]} (${them})${game.extra ? " after extra time" : ""}`;
  lines.push({ kind: "result", text: head, won });
  for (const i of after.injuries) {
    lines.push({ kind: "injury", text: `${i.name}: ${i.kind.toLowerCase()} injury, ${i.weeks} week${i.weeks > 1 ? "s" : ""} out` });
    spend(data, INJURY.medicalCost, `Treatment: ${i.name}`, "medical");
  }
  lines.push(...after.news ?? []);
  lines.push(...staffMatch(data));
  lines.push(...planMatch(data, p.kind === "finals"));
  usePlan(data, currentPlan(data));
  lines.push(...eraNews(data));
  if (won !== false) earn(data, won ? "win" : "draw");
  if (won) lines.push(...itemWin(data, data.date?.day ?? 0));
  sponsorMatch(data, { kind: p.kind, won, home: p.home, opponent: p.opponent, players });
  honoursMatch(data, { kind: p.kind, week: p.week, won, derby: !!rivalIn(data, p.opponent), players });
  careerMatch(data, { kind: p.kind, week: p.week, won, players });
  lines.push(...abilityMatch(data, players));
  lines.push(...recordMatch(data, { kind: p.kind, week: p.week, home: p.home, opponent: p.opponent, won, us, them, goals: ours[0], players, full, ...extra }));
  const sheet = extra.sheet ?? quickSheet(data, { us: { goals: ours[0], behinds: ours[1] }, them: { goals: ours[2], behinds: ours[3] } }, new Rng(`sheet:${data.seed}:${year}:${p.kind}:${p.round ?? p.week}`));
  secretMatch(data, { kind: p.kind, week: p.week, home: p.home, opponent: p.opponent, won, us, them, sheet, usedPlay: !!extra.usedPlay, injuries: after.injuries });
  lines.push(...rivalResult(data, p.opponent, won));
  lines.push(...matchHeat(data, p.opponent, { finals: p.kind === "finals", grandFinal: p.kind === "finals" && p.week === 3, margin: Math.abs(us - them) }));
  if (rivalIn(data, p.opponent)) for (const x of listOf(data)) x.morale = Math.max(0, Math.min(100, (x.morale ?? 60) + rivalMorale(won)));
  lines.push(...rankDay(data));
  if (p.kind === "round") {
    lines.push({ kind: "ladder", text: `Ladder: ${ordinal(positionOf(data))}` });
    if (p.round === 14) {
      recordLadder(data, positionOf(data));
      lines.push(...seasonEnd(data), ...battleHeat(data, ladderOf(data)));
    }
  } else {
    const g = gateFor(data);
    receive(data, Math.round(g.crowd * FINALS_GATE.crowd * g.price * FINALS_GATE.share), `Finals gate: ${p.name}`, "gate");
    if (p.week === 1) receive(data, INCOME.prize.finals, "Finals appearance", "prize");
    lines.push(...finalsNews(data, p.week));
  }
  return { lines, game, won, after };
}
const ordinal = (n) => `${n}${n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th"}`;
function seasonEnd(data) {
  const pos = positionOf(data);
  if (pos <= 4) earn(data, "finals");
  return [{ kind: "ladder", text: pos <= 4 ? `Home and away done: ${ordinal(pos)}, into the finals!` : `Home and away done: ${ordinal(pos)}. No finals this year.` }];
}
function finalsNews(data, week) {
  const s = seasonOf(data);
  const out = [];
  if (week !== 3) return out;
  const lg = leagueById(s.league);
  earn(data, "grandFinal");
  const rec = data.records ??= {};
  if (s.premier === PLAYER) {
    rec.premierships = (rec.premierships ?? 0) + 1;
    for (const p of listOf(data)) p.morale = Math.min(100, (p.morale ?? 60) + PLAYER_MODEL.morale.premiership);
    rec.premiershipYears = [...rec.premiershipYears ?? [], s.year];
    if (data.league === "premier") rec.premierPremiership ??= s.year;
    receive(data, INCOME.prize.premiership, `Premiership prize: ${lg.short}`, "prize");
    out.push({ kind: "premiers", text: `PREMIERS! ${lg.name} ${s.year}` });
    earn(data, "premiership");
    out.push(...rankDay(data));
    out.push(...invite(data, s.year));
  } else if (s.runnerUp === PLAYER) {
    receive(data, INCOME.prize.runnerUp, "Grand Final runner-up", "prize");
    out.push({ kind: "news", text: "Runners-up in the Grand Final" });
  } else out.push({ kind: "news", text: `Premiers: ${clubLabel(s.premier)}` });
  rec.finishes = { ...rec.finishes ?? {}, [s.year]: finishOf(data) };
  return out;
}
const clubLabel = (id) => clubById(id)?.name ?? id;
export {
  ROUND_DAY,
  clubPower,
  commitPlayed,
  commitQuick,
  ladderOf,
  matchDay,
  matchPending,
  matchSelection,
  ordinal,
  pendingOf,
  strengthOf,
  winnerOf
};
