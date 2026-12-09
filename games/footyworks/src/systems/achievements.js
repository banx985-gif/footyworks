import { AchievementSystem } from "../../../../core/AchievementSystem.js";
import { FactRegistry } from "../../../../core/SecretEngine.js";
import { ACHIEVEMENTS, ACH_REWARDS, RECORD_RULES as R } from "../../data/achievements.js";
import { leagueById, clubById } from "../../data/leagues.js";
import { PLANS } from "../../data/plans.js";
import { listOf, selectionOf, overall, byId } from "./squad.js";
import { careerOf, hallOf } from "./legacy.js";
import { doneCount } from "./research.js";
import { facilitiesOf } from "./facilities.js";
import { sponsorsOf } from "./sponsors.js";
import { planStars } from "./plans.js";
import { receive, moneyScale } from "./finance.js";
import { grant, itemName } from "./items.js";
const year = (data) => data.date?.year ?? 1;
const tierOf = (data) => leagueById(data.league ?? "country")?.tier ?? 1;
function recordsOf(data) {
  const r = data.records ??= {};
  r.goals ??= 0;
  r.streak ??= 0;
  r.bestStreak ??= 0;
  r.draws ??= 0;
  r.onePointWins ??= 0;
  r.sirenWins ??= 0;
  r.bestComeback ??= 0;
  r.winsPlay ??= 0;
  r.winsNoPlay ??= 0;
  r.youngWins ??= 0;
  r.homeGrownFlags ??= 0;
  r.fullHouses ??= 0;
  r.flagLeagues ??= [];
  r.captainGames ??= {};
  r.years ??= {};
  r.best ??= {};
  r.bestTier = Math.max(r.bestTier ?? 1, tierOf(data));
  return r;
}
const yearOf = (data) => {
  const r = recordsOf(data);
  return r.years[year(data)] ??= { league: data.league ?? "country", w: 0, l: 0, d: 0, pf: 0, pa: 0, finalsWins: 0, ladder: null };
};
function captainOf(data) {
  const list = listOf(data);
  const chosen = data.captain ? byId(list, data.captain) : null;
  if (chosen) return chosen;
  const sel = selectionOf(data);
  const ids = Object.values(sel?.roles ?? {});
  const pool = ids.map((id) => byId(list, id)).filter(Boolean);
  return pool.sort((a, b) => careerOf(b).games - careerOf(a).games || overall(b) - overall(a))[0] ?? null;
}
function setCaptain(data, id) {
  if (!byId(listOf(data), id)) return { ok: false, why: "Not on your list" };
  data.captain = id;
  return { ok: true };
}
function recordMatch(data, m) {
  const r = recordsOf(data);
  const y = yearOf(data);
  const lines = [];
  const list = listOf(data);
  const sel = selectionOf(data);
  const in23 = Object.values(sel?.roles ?? {}).map((id) => byId(list, id)).filter(Boolean);
  const margin = m.us - m.them;
  const vs = clubById(m.opponent)?.name ?? m.opponent ?? "them";
  const best = (key, value, text) => {
    if (value <= (r.best[key]?.value ?? 0)) return false;
    const had = !!r.best[key];
    r.best[key] = { value, text, year: year(data) };
    return had;
  };
  r.goals += m.goals ?? 0;
  y.pf += m.us;
  y.pa += m.them;
  if (m.won) {
    y.w++;
    r.streak++;
    r.bestStreak = Math.max(r.bestStreak, r.streak);
    if (margin === 1) r.onePointWins++;
    if (m.siren) r.sirenWins++;
    if (m.down > 0) r.bestComeback = Math.max(r.bestComeback, m.down);
    if (m.usedPlay) r.winsPlay++;
    else r.winsNoPlay++;
    if (in23.filter((p) => (p.age ?? 25) <= R.youngAge).length >= R.youngCount) r.youngWins++;
    if (m.kind === "finals") y.finalsWins++;
    if (best("biggestWin", margin, `${margin} points v ${vs}`)) lines.push({ kind: "news", text: `Club record: the biggest win, by ${margin} points` });
    if (m.down > 0 && best("comeback", m.down, `from ${m.down} down v ${vs}`)) lines.push({ kind: "news", text: `Club record: the biggest comeback, from ${m.down} points down` });
  } else {
    r.streak = 0;
    if (m.won === false) y.l++;
    else {
      y.d++;
      r.draws++;
    }
  }
  if (best("highScore", m.us, `${m.us} points v ${vs}`) && m.us >= 100) lines.push({ kind: "news", text: `Club record: the highest score, ${m.us} points` });
  const top = (m.players ?? []).reduce((a, x) => (x.goals ?? 0) > (a?.goals ?? 0) ? x : a, null);
  if (top?.goals) {
    const p = byId(list, top.id);
    if (best("mostGoalsMatch", top.goals, `${p?.name ?? "A player"}, ${top.goals} goals v ${vs}`) && top.goals >= 6) lines.push({ kind: "news", text: `Club record: ${p?.name ?? "a player"} kicked ${top.goals} goals in a match` });
  }
  if (m.full) r.fullHouses++;
  const cap = captainOf(data);
  if (cap && in23.includes(cap)) r.captainGames[cap.id] = (r.captainGames[cap.id] ?? 0) + 1;
  if (m.kind === "finals" && m.week === 3 && m.won) {
    if (!r.flagLeagues.includes(data.league ?? "country")) r.flagLeagues.push(data.league ?? "country");
    if (in23.filter((p) => p.drafted).length >= R.homeGrown) r.homeGrownFlags++;
  }
  for (const p of list) {
    const c = careerOf(p);
    if (c.games > (r.best.mostGames?.value ?? 0)) r.best.mostGames = { value: c.games, text: `${p.name}, ${c.games} games`, year: year(data) };
    if (c.goals > (r.best.mostGoals?.value ?? 0)) r.best.mostGoals = { value: c.goals, text: `${p.name}, ${c.goals} goals`, year: year(data) };
  }
  return lines;
}
function recordLadder(data, pos) {
  yearOf(data).ladder = pos;
}
const joinOf = (p) => p.drafted ? { year: p.drafted.year, how: "draft" } : p.tradedIn ? { year: p.tradedIn.year, how: "trade" } : p.signedFA ? { year: p.signedFA, how: "free agency" } : null;
const joinAge = (data, p) => {
  const j = joinOf(p);
  return j ? (p.age ?? 0) - (year(data) - j.year) : null;
};
function factValue(data, name) {
  const r = recordsOf(data);
  const list = listOf(data);
  switch (name) {
    case "wins":
      return r.wins ?? 0;
    case "goals":
      return r.goals;
    case "flags":
      return r.flagLeagues;
    case "bestTier":
      return r.bestTier;
    case "bestStreak":
      return r.bestStreak;
    case "unbeatenYears":
      return Object.entries(r.years).filter(([y, t]) => r.finishes?.[y] && t.l === 0 && t.w + t.d >= 14).length;
    case "biggestWin":
      return r.best.biggestWin?.value ?? 0;
    case "sirenWins":
      return r.sirenWins;
    case "bestComeback":
      return r.bestComeback;
    case "onePointWins":
      return r.onePointWins;
    case "draws":
      return r.draws;
    case "bestFinalsRun":
      return Math.max(0, ...Object.values(r.years).map((t) => t.finalsWins ?? 0));
    case "draftDebuts":
      return Math.max(r.draftDebuts ?? 0, list.filter((p) => p.drafted && careerOf(p).games >= 1).length);
    case "rookieGems":
      return list.filter((p) => p.drafted?.pick > 20 && overall(p) >= R.elite).length;
    case "matureRegulars":
      return list.filter((p) => joinAge(data, p) >= R.matureAge && careerOf(p).games >= R.regularGames).length;
    case "tradeHonours":
      return list.filter((p) => (p.tradedIn || p.signedFA) && (p.awards ?? []).some((a) => R.leagueHonours.includes(a.id) && a.year >= joinOf(p).year)).length;
    case "homeGrownFlags":
      return r.homeGrownFlags;
    case "youngWins":
      return r.youngWins;
    case "mostGames":
      return Math.max(r.best.mostGames?.value ?? 0, ...list.map((p) => careerOf(p).games));
    case "mostGoals":
      return Math.max(r.best.mostGoals?.value ?? 0, ...list.map((p) => careerOf(p).goals));
    case "mostCaptainGames":
      return Math.max(0, ...Object.values(r.captainGames));
    case "hallMembers":
      return hallOf(data).members.length;
    case "fullHouses":
      return r.fullHouses;
    case "researchDone":
      return doneCount(data);
    case "normalFacilities":
      return new Set(facilitiesOf(data).placed.map((x) => x.def).filter((id) => Number(id.slice(1)) <= R.normalFacilities)).size;
    case "sponsorGoals":
      return (sponsorsOf(data).history ?? []).filter((h) => h.met).length;
    case "bestTotY": {
      const by = {};
      for (const a of r.awards ?? []) if (a.id === "AW10") by[a.year] = (by[a.year] ?? 0) + (a.players?.length ?? 0);
      return Math.max(0, ...Object.values(by));
    }
    case "winsNoPlay":
      return r.winsNoPlay;
    case "winsPlay":
      return r.winsPlay;
    case "plans5":
      return PLANS.filter((g) => planStars(data, g.id) >= 5).length;
    case "legacyRecruits":
      return Math.max(r.legacyRecruits ?? 0, list.filter((p) => p.legacy).length);
    case "godsRecruited":
      return list.filter((p) => p.god).length;
    // the Works Gods come with the Secret Engine (M26–M28)
    default:
      return void 0;
  }
}
const FACT_NAMES = [...new Set(ACHIEVEMENTS.map((a) => a.requires.fact))];
function createAchievementBook({ account = {}, run = () => null, bus = null, onAccount = () => {
} } = {}) {
  const data = () => run()?.data ?? null;
  const acct = () => typeof account === "function" ? account() : account;
  const facts = new FactRegistry();
  for (const name of FACT_NAMES) facts.define(name, () => data() ? factValue(data(), name) : void 0);
  const paid = [];
  const pay = (r, def) => {
    const d = data();
    if (!d) return;
    if (r.currency === "credits") {
      const amount = Math.round(r.amount * moneyScale(d) / 100) * 100;
      receive(d, amount, `Achievement: ${def.name}`, "prize");
      paid.push({ def, amount });
    }
    if (r.currency === "item") {
      const it = grant(d, "achievement", { rarity: r.rarity, note: def.name });
      if (it?.uid) paid.push({ def, item: itemName(it) });
    }
  };
  const sys = new AchievementSystem({ bus, defs: ACHIEVEMENTS, facts, pay, now: () => ({ day: data()?.date?.day ?? 0, year: data()?.date?.year ?? 1, runId: data()?.seed ?? null }) });
  sys.load(acct()?.achievements ?? null);
  const save = () => {
    const a = acct();
    if (!a) return;
    a.achievements = sys.serialize();
    onAccount(a);
  };
  const linesFor = (got) => got.map((g) => {
    const bits = paid.filter((x) => x.def.id === g.def.id);
    const money = bits.find((x) => x.amount)?.amount;
    const item = bits.find((x) => x.item)?.item;
    const reward = g.paidNow ? [money ? `+${money.toLocaleString("en-AU")} Credits` : null, item].filter(Boolean).join(", ") : "";
    return { kind: "achievement", id: g.def.id, text: `Achievement: ${g.def.name}!${reward ? ` ${reward}` : ""}` };
  });
  function check() {
    if (!data()) return [];
    paid.length = 0;
    const got = sys.notify("check");
    if (!got.length) return [];
    save();
    return linesFor(got);
  }
  function list() {
    return ACHIEVEMENTS.map((a) => ({ ...a, unlocked: sys.isUnlocked(a.id), when: sys.account.unlocked[a.id] ?? null, progress: data() ? sys.progress(a) : null }));
  }
  function unlock(id) {
    paid.length = 0;
    const g = sys.unlock(id);
    if (!g) return [];
    save();
    return linesFor([g]);
  }
  return {
    sys,
    check,
    list,
    unlock,
    save,
    get count() {
      return sys.count;
    },
    get unseen() {
      return sys.unseen;
    },
    markSeen() {
      sys.markAllSeen();
      save();
    },
    // (re)read the account store: after it loads at boot, and in tests
    load(acc = acct()) {
      sys.resetAccount();
      sys.load(acc?.achievements ?? null);
    }
  };
}
const FINISH = { premiers: "Premiers", runnerUp: "Runners-up", prelim: "Preliminary final", week1: "Finals, week 1", missed: "No finals" };
const ordinal = (n) => `${n}${n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th"}`;
function historyRows(data) {
  const r = recordsOf(data);
  const bf = Object.fromEntries((r.awards ?? []).filter((a) => a.id === "AW01").map((a) => [a.year, a.players?.[0]]));
  const list = listOf(data);
  const nameOf = (id) => byId(list, id)?.name ?? (r.names?.[id] ?? null);
  return Object.entries(r.years).map(([y, t]) => ({
    year: Number(y),
    league: leagueById(t.league)?.short ?? t.league,
    record: `${t.w}-${t.l}${t.d ? `-${t.d}` : ""}`,
    ladder: t.ladder ? ordinal(t.ladder) : null,
    finish: FINISH[r.finishes?.[y]] ?? (Number(y) === year(data) ? "This season" : "—"),
    bestAndFairest: bf[y] ? nameOf(bf[y]) : null
  })).sort((a, b) => b.year - a.year).slice(0, R.historyYears);
}
function recordRows(data) {
  const r = recordsOf(data);
  const b = r.best;
  const cap = captainOf(data);
  const capGames = cap ? r.captainGames[cap.id] ?? 0 : 0;
  const mostCap = Object.entries(r.captainGames).sort((x, y) => y[1] - x[1])[0];
  return [
    { label: "Matches", value: `${r.matches ?? 0} played, ${r.wins ?? 0} won` },
    { label: "Premierships", value: r.premiershipYears?.length ? `${r.premiershipYears.length} (${r.premiershipYears.map((y) => `Y${y}`).join(", ")})` : "None yet" },
    { label: "Biggest win", value: b.biggestWin ? `${b.biggestWin.text} (Year ${b.biggestWin.year})` : "—" },
    { label: "Highest score", value: b.highScore ? `${b.highScore.text} (Year ${b.highScore.year})` : "—" },
    { label: "Biggest comeback", value: b.comeback ? `${b.comeback.text} (Year ${b.comeback.year})` : "—" },
    { label: "Longest winning run", value: `${r.bestStreak} (now ${r.streak})` },
    { label: "Most goals in a match", value: b.mostGoalsMatch ? `${b.mostGoalsMatch.text} (Year ${b.mostGoalsMatch.year})` : "—" },
    { label: "Most club games", value: b.mostGames?.text ?? "—" },
    { label: "Most club goals", value: b.mostGoals?.text ?? "—" },
    { label: "Captain", value: cap ? `${cap.name}, ${capGames} game${capGames === 1 ? "" : "s"} as captain${data.captain ? "" : " (picked for you)"}` : "—" },
    { label: "Most games as captain", value: mostCap ? `${byId(listOf(data), mostCap[0])?.name ?? "A former captain"}, ${mostCap[1]}` : "—" }
  ];
}
function checkAchievements() {
  const errors = [];
  if (ACHIEVEMENTS.length !== 40) errors.push(`${ACHIEVEMENTS.length} achievements, not 40`);
  ACHIEVEMENTS.forEach((a, i) => {
    if (a.id !== `ACH${String(i + 1).padStart(2, "0")}`) errors.push(`${a.id} out of order`);
    if (!a.name || !a.text) errors.push(`${a.id}: name and text`);
    if (!ACH_REWARDS[a.size]) errors.push(`${a.id}: size ${a.size}`);
  });
  for (const a of ACHIEVEMENTS) if (!["gte", "has"].includes(a.requires.op)) errors.push(`${a.id}: op ${a.requires.op}`);
  return { ok: !errors.length, errors };
}
export {
  FACT_NAMES,
  captainOf,
  checkAchievements,
  createAchievementBook,
  factValue,
  historyRows,
  recordLadder,
  recordMatch,
  recordRows,
  recordsOf,
  setCaptain
};
