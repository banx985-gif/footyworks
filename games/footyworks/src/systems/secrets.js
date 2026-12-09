import { Rng } from "../../../../core/Rng.js";
import { SECRETS, SECRET_RULES as R, REWARD_KINDS, secretById } from "../../data/secrets.js";
import { ROLES } from "../../data/match.js";
import { leagueById, PLAYER } from "../../data/leagues.js";
import { quickScore, pts as points } from "./league.js";
import { clubPower } from "./matchday.js";
import { clubRating } from "./clubs.js";
import { earn } from "./promotion.js";
import { RIVALS } from "../../data/promotion.js";
import { PLANS } from "../../data/plans.js";
import { FACILITIES } from "../../data/facilities.js";
import { tierOf as memberTier } from "../../data/finance.js";
import { listOf, selectionOf, overall, byId } from "./squad.js";
import { careerOf, hallOf, mentorOf } from "./legacy.js";
import { recordsOf, captainOf } from "./achievements.js";
import { doneCount } from "./research.js";
import { facilitiesOf, facLevel } from "./facilities.js";
import { sponsorsOf } from "./sponsors.js";
import { planStars, currentPlan } from "./plans.js";
import { balanceOf, membersOf, inDebt, capInfo } from "./finance.js";
import { namedState } from "./named.js";
import { heldOf } from "./abilities.js";
import { abilityById } from "../../data/abilities.js";
import { grant } from "./items.js";
import { arriveGod, arriveCeo, canArrive } from "./gods.js";
import { namedById } from "../../data/named.js";
import { COMPETITIONS } from "../../data/competitions.js";
const LINE = Object.fromEntries(ROLES.map((r) => [r.id, r.line]));
const MID_ROLES = ["C", "RR", "RV", "WL", "WR"];
const year = (data) => data.date?.year ?? 1;
const tierOf = (league) => leagueById(league ?? "country")?.tier ?? 1;
const pts = (g, b) => g * 6 + b;
const inc = (o, k, n = 1) => o[k] = (o[k] ?? 0) + n;
const side = (t) => ({
  goals: t.goals,
  behinds: t.behinds,
  tackles: t.stats?.tackles ?? 0,
  contestedMarks: t.stats?.contestedMarks ?? 0,
  clearances: t.stats?.clearances ?? 0,
  centreClearances: t.stats?.centreClearances ?? 0,
  disposals: (t.stats?.kicks ?? 0) + (t.stats?.handballs ?? 0),
  effective: t.stats?.effective ?? 0,
  rebounds: t.stats?.rebounds ?? 0,
  reboundScores: t.stats?.reboundScores ?? 0,
  qGoals: [...t.qGoals ?? [0, 0, 0, 0]]
});
function sheetFromEngine(r) {
  const teams = r.teams ?? [];
  const players = (r.players ?? []).filter((p) => p.team === 0).map((p) => ({ id: p.id, role: p.role, disposals: p.disposals ?? (p.stats?.kicks ?? 0) + (p.stats?.handballs ?? 0), clearances: p.stats?.clearances ?? 0, hitouts: p.stats?.hitouts ?? 0, goals: p.stats?.goals ?? 0 }));
  const them = (r.players ?? []).filter((p) => p.team === 1);
  return {
    us: side(teams[0] ?? {}),
    them: side(teams[1] ?? {}),
    breaks: (r.quarterScores ?? []).map((q) => [...q]),
    players,
    theirKeyFwdGoals: them.filter((p) => p.role === "FF").reduce((t, p) => t + (p.stats?.goals ?? 0), 0),
    played: true
  };
}
function quickSheet(data, { us, them }, rng = new Rng("quick-sheet")) {
  const sum = pts(us.goals, us.behinds) + pts(them.goals, them.behinds) || 1;
  const share = pts(us.goals, us.behinds) / sum;
  const r = (lo, hi) => lo + rng.next() * (hi - lo);
  const split = (g) => {
    const q = [0, 0, 0, 0];
    for (let i = 0; i < g; i++) q[Math.floor(rng.next() * 4) % 4]++;
    return q;
  };
  const make = (s, sh, sc) => {
    const clearances = Math.round(r(4, 10) + sh * 26);
    const disposals = Math.round(130 + sh * 70 + r(-12, 12));
    return {
      goals: s.goals,
      behinds: s.behinds,
      tackles: Math.round(r(16, 32) + (1 - sh) * 6),
      contestedMarks: Math.round(r(10, 18) + sh * 30),
      clearances,
      centreClearances: Math.round(clearances * r(0.55, 0.8)),
      disposals,
      effective: Math.round(disposals * Math.min(0.78, r(0.58, 0.66) + sh * 0.08)),
      rebounds: Math.round(r(10, 26) + (1 - sh) * 6),
      // a winning side can still have 25+ (the engine's range is 9–26)
      reboundScores: Math.round(sc * r(0.05, 0.14)),
      qGoals: split(s.goals)
    };
  };
  const u = make(us, share, us.goals + us.behinds);
  const t = make(them, 1 - share, them.goals + them.behinds);
  const breaks = [];
  let a = 0;
  let b = 0;
  for (let q = 0; q < 4; q++) {
    a += u.qGoals[q] * 6 + Math.round(us.behinds / 4 + (q === 3 ? us.behinds - Math.round(us.behinds / 4) * 4 : 0));
    b += t.qGoals[q] * 6 + Math.round(them.behinds / 4 + (q === 3 ? them.behinds - Math.round(them.behinds / 4) * 4 : 0));
    breaks.push([a, b]);
  }
  const sel = selectionOf(data);
  const roles = Object.entries(sel?.roles ?? {});
  const W = { FF: 6, CHF: 3, FPL: 2.5, FPR: 2.5, HFFL: 1.5, HFFR: 1.5 };
  const weights = roles.map(([role]) => W[role] ?? (LINE[role] === "mid" || role === "RK" ? 0.6 : 0.15));
  const goalsBy = roles.map(() => 0);
  const wsum = weights.reduce((x, y) => x + y, 0);
  for (let g = 0; g < us.goals; g++) {
    let x = rng.next() * wsum;
    const i = weights.findIndex((w) => (x -= w) < 0);
    goalsBy[i < 0 ? 0 : i]++;
  }
  const players = roles.map(([role, id], i) => {
    const mid = MID_ROLES.includes(role);
    return { id, role, goals: goalsBy[i], disposals: Math.round(mid ? r(14, 22) + share * 12 : r(7, 15) + share * 6), clearances: mid ? Math.round(r(0, 4) + share * 5) : role === "RK" ? Math.round(r(0, 3)) : 0, hitouts: role === "RK" ? Math.round(r(12, 24) + share * 18) : 0 };
  });
  for (const id of sel?.bench ?? []) players.push({ id, role: "bench", goals: 0, disposals: Math.round(r(4, 10)), clearances: 0, hitouts: 0 });
  const theirKeyFwdGoals = Math.round(them.goals * r(0.12, 0.35));
  return { us: u, them: t, breaks, players, theirKeyFwdGoals, played: false };
}
function runOf(data) {
  const s = data.secretRun ??= {};
  for (const k of ["keyFwdHeldWins", "finalUnder50", "runWinsUnder60", "reboundScores", "reboundWins", "win3qtDown", "win3qtDown30", "centreClearanceWins", "finalGoals8", "centuryNoPlay", "noGoalWins", "quarterGoals", "contestedMarks", "tackles", "clearanceMargin", "efficiencyWin", "youngFiveWins", "captainOutFinals", "homeStreak", "bestHomeStreak", "closeWins", "finalOnePoint", "finalsWins", "noTradeFlag", "draftCoreFlag", "homeGrownPremier", "bushFlag", "derbyStreak", "bestDerbyStreak", "maxMemberRun", "maxMemberSeasons", "profitAtCap", "beatEclipse"]) s[k] ??= 0;
  for (const k of ["midGames", "ruckHitouts", "seasonGoals", "planWins", "finalsWinsVs", "years", "cupNoSerious", "legacyCaptainCup", "captainPromotions"]) s[k] ??= {};
  s.gfs ??= [];
  return s;
}
const yearRec = (s, y) => s.years[y] ??= { hw: 0, hg: 0, aw: 0, ag: 0, rl: 0, rp: 0, seriousDays: [] };
function secretMatch(data, m) {
  const s = runOf(data);
  const y = year(data);
  const sh = m.sheet;
  const yr = yearRec(s, y);
  const list = listOf(data);
  const sel = selectionOf(data);
  const margin = m.us - m.them;
  const final = m.kind === "finals";
  s.lastTier ??= tierOf(data.league);
  if (m.kind === "round") {
    yr.rp++;
    if (m.won === false) yr.rl++;
    if (m.home) {
      yr.hg++;
      if (m.won) yr.hw++;
    } else {
      yr.ag++;
      if (m.won) yr.aw++;
    }
  }
  for (const i of m.injuries ?? []) if ((i.weeks ?? 0) >= 6) (yr.seriousDays ??= []).push(data.date?.day ?? 0);
  s.quarterGoals = Math.max(s.quarterGoals, ...sh?.us.qGoals ?? [0]);
  s.contestedMarks = Math.max(s.contestedMarks, sh?.us.contestedMarks ?? 0);
  s.tackles = Math.max(s.tackles, sh?.us.tackles ?? 0);
  s.reboundScores += sh?.us.reboundScores ?? 0;
  for (const p of sh?.players ?? []) {
    if (p.hitouts) inc(s.ruckHitouts, p.id, p.hitouts);
    if (p.goals) inc(s.seasonGoals[y] ??= {}, p.id, p.goals);
    if (MID_ROLES.includes(p.role) && p.disposals >= R.midDisposals && p.clearances >= 5) inc(s.midGames, p.id);
  }
  if (m.home) s.homeStreak = m.won ? s.homeStreak + 1 : 0;
  s.bestHomeStreak = Math.max(s.bestHomeStreak, s.homeStreak);
  const rv01 = RIVALS.find((r) => r.id === "RV01")?.club;
  if (m.opponent === rv01) {
    s.derbyStreak = m.won ? s.derbyStreak + 1 : 0;
    s.bestDerbyStreak = Math.max(s.bestDerbyStreak, s.derbyStreak);
  }
  if (final && m.week === 3) s.gfs.push({ year: y, opponent: m.opponent, won: !!m.won, league: data.league ?? "country" });
  if (!m.won) return;
  if ((sh?.theirKeyFwdGoals ?? 1) === 0) s.keyFwdHeldWins++;
  if (m.them < 60) s.runWinsUnder60++;
  if ((sh?.us.rebounds ?? 0) >= R.reboundWin) s.reboundWins++;
  const qt3 = sh?.breaks?.[2];
  if (qt3 && qt3[0] < qt3[1]) {
    s.win3qtDown++;
    if (qt3[1] - qt3[0] >= 30) s.win3qtDown30++;
  }
  if ((sh?.us.centreClearances ?? 0) - (sh?.them.centreClearances ?? 0) >= 10) s.centreClearanceWins++;
  if (margin >= 100 && !m.usedPlay) s.centuryNoPlay++;
  if (sh && sh.them.goals === 0) s.noGoalWins++;
  s.clearanceMargin = Math.max(s.clearanceMargin, (sh?.us.clearances ?? 0) - (sh?.them.clearances ?? 0));
  if (sh?.us.disposals) s.efficiencyWin = Math.max(s.efficiencyWin, Math.round(100 * sh.us.effective / sh.us.disposals));
  const starting = Object.values(sel?.roles ?? {}).map((id) => byId(list, id)).filter(Boolean);
  if (starting.filter((p) => (p.age ?? 25) <= 20).length >= 5) s.youngFiveWins++;
  if (margin <= 6) s.closeWins++;
  inc(s.planWins, currentPlan(data));
  if (final) {
    s.finalsWins++;
    inc(s.finalsWinsVs, m.opponent);
    if (m.them < 50) s.finalUnder50++;
    if (margin === 1) s.finalOnePoint++;
    if ((sh?.players ?? []).some((p) => p.goals >= 8)) s.finalGoals8++;
    const cap = captainOf(data);
    if (cap && (cap.fit === "injured" || cap.fit === "suspended")) s.captainOutFinals++;
    if (m.week === 3) {
      const in23 = [...Object.values(sel?.roles ?? {}), ...sel?.bench ?? []].map((id) => byId(list, id)).filter(Boolean);
      const drafted = in23.filter((p) => p.drafted).length;
      if (drafted >= 12) s.draftCoreFlag++;
      if (drafted >= 8 && data.league === "premier") s.homeGrownPremier++;
      if (!list.some((p) => p.tradedIn?.year === y)) s.noTradeFlag++;
      if ((data.league ?? "country") === "country" && in23.every((p) => !p.ngCarry)) s.bushFlag++;
    }
  }
}
function secretDay(data, day) {
  const s = runOf(data);
  const trophies = data.records?.trophies ?? [];
  for (const t2 of trophies.slice(s.trophiesSeen ?? 0)) if (t2.year === year(data) && captainOf(data)?.legacy) inc(s.legacyCaptainCup, t2.id);
  s.trophiesSeen = trophies.length;
  if (day !== 1) return;
  const y = year(data) - 1;
  if (y < 1) return;
  const tierIdx = memberTier(membersOf(data) ?? 0).index;
  const groupTop = Math.min(24, tierOf(data.league) * 5 - 1);
  s.maxMemberRun = tierIdx >= groupTop ? s.maxMemberRun + 1 : 0;
  s.maxMemberSeasons = Math.max(s.maxMemberSeasons, s.maxMemberRun);
  const before = s.balanceAt;
  s.balanceAt = balanceOf(data);
  const cap = capInfo(data);
  if (before !== void 0 && s.balanceAt > before && cap.use >= 0.95) s.profitAtCap++;
  const t = tierOf(data.league);
  const cap0 = captainOf(data);
  if (s.lastTier && t > s.lastTier && cap0) (s.captainPromotions[cap0.id] ??= []).push(year(data));
  s.lastTier = t;
}
const ECLIPSE = { day: 280, name: "Eclipse FC", edge: 4, secret: "SEC-RIV-01" };
function eclipsePower(data) {
  const powers = RIVALS.filter((r) => ["RV05", "RV06", "RV07"].includes(r.id)).map((r) => {
    try {
      return clubRating(data, r.club);
    } catch {
      return 70;
    }
  });
  return Math.max(70, ...powers) + ECLIPSE.edge;
}
function eclipseDay(data, day) {
  if (day !== ECLIPSE.day || !(data.secretsFound ?? []).includes(ECLIPSE.secret)) return [];
  const s = runOf(data);
  const y = year(data);
  if (s.eclipseYear === y) return [];
  s.eclipseYear = y;
  const rng = new Rng(`eclipse:${data.seed}:${y}`);
  const q = quickScore(clubPower(data, PLAYER, true), eclipsePower(data), rng);
  const us = points(q.hg, q.hb);
  const them = points(q.ag, q.ab);
  const won = us > them;
  s.eclipse = { played: (s.eclipse?.played ?? 0) + 1, won: (s.eclipse?.won ?? 0) + (won ? 1 : 0) };
  if (won) {
    s.beatEclipse++;
    earn(data, "cup", 50);
  }
  return [{ kind: "secret", text: `Eclipse FC challenge: ${won ? "won" : us === them ? "drew" : "lost"} ${q.hg}.${q.hb} (${us}) to ${q.ag}.${q.ab} (${them}).${won ? " The hidden all-stars are beaten!" : " They will be back next off-season."}` }];
}
const premierYears = (data) => {
  const r = recordsOf(data);
  return (r.premiershipYears ?? []).map((y) => ({ y, league: r.years?.[y]?.league ?? "country" }));
};
const consecutive = (ys) => {
  let best = 0;
  let run = 0;
  let prev = null;
  for (const y of [...ys].sort((a, b) => a - b)) {
    run = prev !== null && y === prev + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = y;
  }
  return best;
};
const joinYear = (p) => p.drafted?.year ?? p.tradedIn?.year ?? p.signedFA ?? p.joined ?? 1;
const joinAge = (data, p) => (p.age ?? 0) - (year(data) - joinYear(p));
const facL3 = (data, ids) => ids.filter((id) => facLevel(data, id) >= 3).length;
const NORMAL = FACILITIES.filter((f) => Number(f.id.slice(1)) <= 33).map((f) => f.id);
const accountRuns = (account) => Object.values(account?.secrets?.runs ?? {});
const accountSum = (account, data, k) => {
  const runs = { ...account?.secrets?.runs ?? {} };
  if (data) runs[data.seed] = runSnapshot(data);
  return Object.values(runs).reduce((t, r) => t + (r[k] ?? 0), 0);
};
function runSnapshot(data) {
  const s = runOf(data);
  const named = namedState(data);
  return {
    finalsWins: s.finalsWins,
    sponsorGoals: (sponsorsOf(data).history ?? []).filter((h) => h.met).length,
    sponsorSP09: (sponsorsOf(data).history ?? []).filter((h) => h.met && h.id === "SP09").length,
    ruckBest: Math.max(0, ...Object.values(s.ruckHitouts)),
    ruckHitouts: { ...s.ruckHitouts },
    recruited: [.../* @__PURE__ */ new Set([...Object.keys(named.recruited ?? {}), ...listOf(data).filter((p) => p.named || p.god).map((p) => p.named ?? p.god)])]
  };
}
const recruitedEver = (account, data) => {
  const set = new Set(accountRuns(account).flatMap((r) => r.recruited ?? []));
  if (data) for (const id of runSnapshot(data).recruited) set.add(id);
  return set;
};
function measure(data, account, key) {
  const s = runOf(data);
  const r = recordsOf(data);
  const list = listOf(data);
  const [k, arg] = key.split(":");
  switch (k) {
    case "ngLevel":
      return data.ngPlus ?? 0;
    case "recruited":
      return recruitedEver(account, data).has(arg) ? 1 : 0;
    case "keyFwdHeldWins":
    case "finalUnder50":
    case "runWinsUnder60":
    case "reboundScores":
    case "reboundWins":
    case "win3qtDown":
    case "win3qtDown30":
    case "centreClearanceWins":
    case "finalGoals8":
    case "centuryNoPlay":
    case "noGoalWins":
    case "quarterGoals":
    case "contestedMarks":
    case "tackles":
    case "clearanceMargin":
    case "efficiencyWin":
    case "youngFiveWins":
    case "captainOutFinals":
    case "closeWins":
    case "finalOnePoint":
    case "noTradeFlag":
    case "draftCoreFlag":
    case "homeGrownPremier":
    case "bushFlag":
    case "maxMemberSeasons":
    case "profitAtCap":
    case "beatEclipse":
      return s[k];
    case "homeStreak":
      return s.bestHomeStreak;
    case "derbyStreak":
      return s.bestDerbyStreak;
    case "flagTier":
      return Math.max(0, ...premierYears(data).map((p) => tierOf(p.league)));
    case "midGames":
    case "midBigGames":
      return Math.max(0, ...Object.values(s.midGames));
    case "ruckHitouts": {
      const runs = accountRuns(account).map((x) => x.ruckBest ?? 0);
      return Math.max(0, ...runs, ...Object.values(s.ruckHitouts));
    }
    case "ruckOfYear":
      return (r.awards ?? []).filter((a) => a.id === "AW06").length;
    case "seasonGoals":
      return Math.max(0, ...Object.values(s.seasonGoals).flatMap((o) => Object.values(o)));
    case "leadingGoalkicker":
      return (r.awards ?? []).filter((a) => a.id === "AW03").length;
    case "sirenWins":
      return r.sirenWins ?? 0;
    case "onePointWins":
      return r.onePointWins ?? 0;
    case "perfectHome":
      return Object.values(s.years).filter((t) => t.hg >= 7 && t.hw === t.hg).length;
    case "perfectAway":
      return Object.values(s.years).filter((t) => t.ag >= 7 && t.aw === t.ag).length;
    case "unbeatenHomeAway":
      return Object.values(s.years).filter((t) => t.rp >= 14 && t.rl === 0).length;
    case "fromFourth":
      return premierYears(data).filter((p) => r.years?.[p.y]?.ladder === 4).length;
    case "woodenToWinners": {
      const last = Object.entries(r.years ?? {}).filter(([, t]) => t.ladder === 8).map(([y]) => Number(y));
      return last.filter((y) => premierYears(data).some((p) => p.y > y && p.y <= y + 3)).length;
    }
    case "gfRedemption":
      return s.gfs.filter((g) => !g.won && s.gfs.some((h) => h.won && h.year === g.year + 1 && h.league === g.league)).length;
    case "threeIn5": {
      const ys = premierYears(data).map((p) => p.y);
      return ys.some((y) => ys.filter((z) => z >= y && z < y + 5).length >= 3) ? 1 : 0;
    }
    case "finalsWinsAccount":
      return accountSum(account, data, "finalsWins");
    case "premierBackToBack":
      return consecutive(premierYears(data).filter((p) => p.league === "premier").map((p) => p.y)) >= 2 ? 1 : 0;
    case "premierThreePeat":
      return consecutive(premierYears(data).filter((p) => p.league === "premier").map((p) => p.y)) >= 3 ? 1 : 0;
    case "premierFlags":
      return premierYears(data).filter((p) => p.league === "premier").length;
    case "premierships":
      return (r.premiershipYears ?? []).length;
    case "pick30Elite":
      return list.filter((p) => p.drafted?.pick >= 30 && overall(p) >= R.elite).length;
    case "matureBF":
      return list.filter((p) => !p.drafted && (p.tradedIn || p.signedFA) && joinAge(data, p) >= 25 && (p.awards ?? []).some((a) => a.id === "AW01" && a.year >= joinYear(p))).length;
    case "positionFlip":
      return list.filter((p) => p.drafted?.pos && overall(p) >= R.elite && p.positions?.[0] !== p.drafted.pos).length;
    case "breakout":
      return list.filter((p) => p.drafted && p.drafted.round >= 2 && overall(p) >= R.breakout).length;
    case "threeFromOneDraft": {
      const by = {};
      for (const p of list) if (p.drafted && careerOf(p).games >= 100) inc(by, p.drafted.year);
      return Object.values(by).some((n) => n >= 3) ? 1 : 0;
    }
    case "legacyElite":
      return list.filter((p) => p.legacy && overall(p) >= R.elite).length;
    case "hallMembers":
      return hallOf(data).members.length;
    case "fullHouses":
      return r.fullHouses ?? 0;
    case "facilitiesL3":
      return facL3(data, NORMAL);
    case "facilitiesL3Range": {
      const [a, b] = arg.split("-").map((x) => Number(x.slice(1)));
      return facL3(data, NORMAL.filter((id) => Number(id.slice(1)) >= a && Number(id.slice(1)) <= b));
    }
    case "facLevel":
      return facLevel(data, arg) ?? 0;
    case "researchDone":
      return doneCount(data);
    case "plans5":
      return PLANS.filter((g) => planStars(data, g.id) >= 5).length;
    case "planStars":
      return planStars(data, arg);
    case "planWins":
      return s.planWins[arg] ?? 0;
    case "finalsWinsVs": {
      const club = RIVALS.find((x) => x.id === arg)?.club;
      return s.finalsWinsVs[club] ?? 0;
    }
    case "rankS":
      return data.rank === "S" ? 1 : 0;
    case "secretsFound":
      return Object.keys(account?.secrets?.found ?? {}).length;
    case "gfNemesis": {
      const by = {};
      for (const g of s.gfs) (by[g.opponent] ??= []).push(g.won);
      return Object.values(by).some((w) => w.length >= 3 && w.slice(0, 2).filter(Boolean).length === 1) ? 1 : 0;
    }
    case "sponsorGoalsAccount":
      return accountSum(account, data, "sponsorGoals");
    case "sponsorDone":
      return arg === "SP09" ? accountSum(account, data, "sponsorSP09") : 0;
    case "godsRecruited":
      return ["GOD1", "GOD2", "GOD3", "GOD4", "GOD5"].filter((g) => recruitedEver(account, data).has(g)).length;
    case "oneClubChampion":
      return list.filter((p) => !p.god && year(data) - joinYear(p) >= 18 && careerOf(p).games >= 250).length;
    case "captainForever": {
      const flag = premierYears(data).some((p) => p.league === "premier");
      return flag && Object.values(s.captainPromotions).some((ys) => ys.length >= 3) ? 1 : 0;
    }
    case "bestTier":
      return r.bestTier ?? tierOf(data.league);
    case "legendMentor": {
      const m = mentorOf(data);
      const h = hallOf(data);
      const member = m ? h.members.find((x) => x.id === m.id) : null;
      return member && member.games >= 200 ? 1 : 0;
    }
    case "yearsDone":
      return year(data) - 1;
    case "solvent":
      return balanceOf(data) > 0 ? 1 : 0;
    case "noEmergency":
      return inDebt(data) ? 0 : 1;
    case "cupNoSerious": {
      const days = COMPETITIONS.find((c) => c.id === arg)?.days ?? [];
      return (r.trophies ?? []).filter((t) => t.id === arg && !(s.years[t.year]?.seriousDays ?? []).some((x) => x >= days[0] && x <= days[days.length - 1])).length;
    }
    case "cup":
      return (r.trophies ?? []).filter((t) => t.id === arg).length;
    case "secretPlayers":
      return [...recruitedEver(account, data)].filter((id) => namedById(id)?.eligibility?.kind === "secret").length;
    case "eliteRunners":
      return list.filter((p) => heldOf(p).some((a) => abilityById(a)?.stat === "athletic" && ["elite", "legendary", "secret"].includes(abilityById(a)?.tier))).length;
    case "legacyCaptainCup":
      return s.legacyCaptainCup[arg] ?? 0;
    case "ceoPresent":
      return list.some((p) => p.ceo) || data.ceo ? 1 : 0;
    default:
      return void 0;
  }
}
function progressOf(data, account, sec) {
  const rows = sec.conditions.map((c) => {
    const value = measure(data, account, c.key) ?? 0;
    return { ...c, value, met: value >= c.need };
  });
  const counted = rows.filter((x) => !FREE_KEYS.includes(x.key));
  const use = counted.length ? counted : rows;
  const frac = use.reduce((t, x) => t + Math.min(1, x.value / x.need), 0) / use.length;
  return { rows, frac, met: rows.every((x) => x.met) };
}
const FREE_KEYS = ["solvent", "noEmergency"];
const MEASURE_KEYS = [...new Set(SECRETS.flatMap((s) => s.conditions.map((c) => c.key)))];
function createSecretBook({ account = {}, run = () => null, bus = null, onAccount = () => {
} } = {}) {
  const data = () => run()?.data ?? null;
  const acct = () => typeof account === "function" ? account() : account;
  const store = () => {
    const a = acct() ?? {};
    a.secrets ??= {};
    a.secrets.found ??= {};
    a.secrets.clues ??= {};
    a.secrets.runs ??= {};
    return a.secrets;
  };
  const save = () => onAccount(acct());
  const reward = (d, sec) => {
    const r = sec.reward;
    const out = [];
    if (r.item) {
      const it = grant(d, "secret", { rarity: r.item, note: sec.name });
      if (it?.uid) out.push(`${/^[aeiou]/i.test(r.item) ? "an" : "a"} ${r.item[0].toUpperCase()}${r.item.slice(1)} item`);
    }
    if (r.record) (recordsOf(d).badges ??= []).push({ id: sec.id, text: r.record, year: year(d) });
    let skip = "item";
    if (r.god) {
      const a = arriveGod(d, r.god, recruitedEver(acct(), d));
      if (!a.ok) {
        out.push(`${a.why}: invite them from Club → Secrets once they can come`);
        skip = "god";
      }
    }
    if (r.ceo) arriveCeo(d);
    if (r.tokens) {
      const a = acct();
      if (a) a.prestigeTokens = (a.prestigeTokens ?? 0) + r.tokens;
    }
    if (r.award) (recordsOf(d).awards ??= []).push({ id: r.award, year: year(d), players: [] });
    if (r.ending) d.trueEnding = { year: year(d), ng: d.ngPlus ?? 0 };
    for (const [kind, def] of Object.entries(REWARD_KINDS)) if (r[kind] !== void 0 && kind !== "item" && kind !== skip) out.push(def.text(r) + (def.live ? "" : ` (comes with ${def.later})`));
    return out;
  };
  function check() {
    const d = data();
    if (!d) return [];
    const st = store();
    st.runs[d.seed] = runSnapshot(d);
    d.secretsFound = Object.keys(st.found);
    const lines = [];
    const ng = d.ngPlus ?? 0;
    for (const sec of SECRETS) {
      if (st.found[sec.id]) continue;
      if (sec.ng > ng) continue;
      const pr = progressOf(d, acct(), sec);
      if (pr.met) {
        st.found[sec.id] = { year: year(d), club: d.club?.name ?? d.setup?.club ?? null, runId: d.seed };
        d.secretsFound = Object.keys(st.found);
        const got = reward(d, sec);
        lines.push({ kind: "secret", id: sec.id, text: `Secret found: ${sec.name}!${got.length ? ` ${got.join(" · ")}` : ""}` });
        continue;
      }
      const stage = pr.frac >= R.clueAt[1] ? 2 : pr.frac >= R.clueAt[0] ? 1 : 0;
      if (stage > (st.clues[sec.id] ?? 0)) {
        st.clues[sec.id] = stage;
        lines.push({ kind: "secret", id: sec.id, clue: stage, text: `${stage === 1 ? "A rumour" : "A clearer clue"}: ${sec.clues[stage - 1]}` });
      }
    }
    if (lines.length) save();
    return lines;
  }
  function force(id) {
    const d = data();
    const sec = secretById(id);
    if (!d || !sec || store().found[id]) return [];
    store().found[id] = { year: year(d), club: null, runId: d.seed, forced: true };
    d.secretsFound = Object.keys(store().found);
    save();
    return [{ kind: "secret", id, text: `Secret found: ${sec.name}! ${reward(d, sec).join(" · ")}` }];
  }
  function invite(id) {
    const d = data();
    const sec = secretById(id);
    if (!d || !sec || !store().found[id]) return { ok: false, why: "Not found yet" };
    let r = { ok: false, why: "Nobody to invite" };
    if (sec.reward.god) r = arriveGod(d, sec.reward.god, recruitedEver(acct(), d));
    else if (sec.reward.ceo) r = arriveCeo(d).ok ? { ok: true, lines: [{ kind: "secret", text: "CEO Banx has joined as club president." }] } : { ok: false, why: "CEO Banx is already here" };
    if (r.ok) save();
    return r;
  }
  const canInvite = (id) => {
    const d = data();
    const sec = secretById(id);
    if (!d || !sec || !store().found[id]) return false;
    if (sec.reward.ceo) return !d.ceo;
    return !!sec.reward.god && canArrive(d, sec.reward.god, recruitedEver(acct(), d)).ok;
  };
  return {
    check,
    force,
    invite,
    canInvite,
    store,
    get found() {
      return Object.keys(store().found).length;
    },
    isFound: (id) => !!store().found[id],
    clueStage: (id) => store().found[id] ? 3 : store().clues[id] ?? 0,
    list() {
      const d = data();
      return SECRETS.map((sec) => ({ sec, found: store().found[sec.id] ?? null, stage: store().found[sec.id] ? 3 : store().clues[sec.id] ?? 0, progress: d ? progressOf(d, acct(), sec) : null }));
    }
  };
}
const MEASURE_MAX = {
  ngLevel: R.maxNg,
  flagTier: 5,
  bestTier: 5,
  facilitiesL3: NORMAL.length,
  researchDone: 36,
  plans5: PLANS.length,
  planStars: 5,
  hallMembers: Infinity,
  rankS: 1,
  secretsFound: SECRETS.length - 1,
  // never itself
  godsRecruited: 5,
  "facilitiesL3Range:F13-F26": 14,
  efficiencyWin: 100,
  facLevel: 3
};
function checkSecrets() {
  const errors = [];
  if (SECRETS.length !== 66) errors.push(`${SECRETS.length} secrets, not 66`);
  const ids = /* @__PURE__ */ new Set();
  const order = SECRETS.map((s) => s.id);
  for (const sec of SECRETS) {
    if (ids.has(sec.id)) errors.push(`${sec.id} twice`);
    ids.add(sec.id);
    if (!sec.name || sec.clues?.length !== 2 || !sec.conditions?.length || !sec.reward) errors.push(`${sec.id}: name, two clues, conditions and a reward`);
    if (!(sec.ng >= 0 && sec.ng <= R.maxNg)) errors.push(`${sec.id}: New Game+ ${sec.ng}`);
    for (const c of sec.conditions) {
      const [k] = c.key.split(":");
      if (!(c.need > 0) || !c.text) errors.push(`${sec.id}: ${c.key} need and text`);
      if (measure({ date: { year: 1, day: 1 }, seed: "check", list: [], records: {} }, {}, c.key) === void 0 && !["recruited", "facLevel", "planStars", "planWins", "finalsWinsVs", "sponsorDone", "cup", "cupNoSerious", "facilitiesL3Range", "legacyCaptainCup"].includes(k)) errors.push(`${sec.id}: no measure for ${c.key}`);
      const max = MEASURE_MAX[c.key] ?? MEASURE_MAX[k] ?? Infinity;
      if (c.need > max) errors.push(`${sec.id}: ${c.key} needs ${c.need}, the most is ${max}`);
      if (k === "ngLevel" && c.need !== sec.ng) errors.push(`${sec.id}: its New Game+ condition and ng differ`);
      if (k === "recruited") {
        const from = SECRETS.find((x) => x.reward.player === c.key.slice(10) || x.reward.god === c.key.slice(10));
        if (!from) errors.push(`${sec.id}: ${c.key} is nobody's reward`);
        else if (from.id === sec.id || from.ng > sec.ng) errors.push(`${sec.id}: ${c.key} comes from ${from.id}, which can't come first`);
      }
      if (k === "sponsorDone" && !SECRETS.some((x) => x.reward.sponsor === c.key.split(":")[1] && order.indexOf(x.id) < order.indexOf(sec.id))) errors.push(`${sec.id}: ${c.key} needs its sponsor found first`);
    }
    for (const kind of Object.keys(sec.reward)) if (!REWARD_KINDS[kind]) errors.push(`${sec.id}: reward ${kind}`);
  }
  const bible = ["PLY", 10, "MAT", 12, "SEA", 10, "DRF", 8, "CLB", 6, "RIV", 3, "SPN", 2, "HIS", 5, "BANX", 1, "GOD", 5, "NGP", 4];
  for (let i = 0; i < bible.length; i += 2) for (let n = 1; n <= bible[i + 1]; n++) if (!ids.has(`SEC-${bible[i]}-${String(n).padStart(2, "0")}`)) errors.push(`missing SEC-${bible[i]}-${String(n).padStart(2, "0")}`);
  return { ok: !errors.length, errors };
}
export {
  ECLIPSE,
  MEASURE_KEYS,
  MEASURE_MAX,
  checkSecrets,
  createSecretBook,
  eclipseDay,
  eclipsePower,
  measure,
  progressOf,
  quickSheet,
  runOf,
  runSnapshot,
  secretDay,
  secretMatch,
  sheetFromEngine
};
