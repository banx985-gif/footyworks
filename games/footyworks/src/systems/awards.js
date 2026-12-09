import { JUDGES, CATEGORIES, AWARDS, awardById, HONOURS_RULES as H, EXPO_RULES as X } from "../../data/awards.js";
import { PLAYER, clubById, leagueById } from "../../data/leagues.js";
import { Rng } from "../../../../core/Rng.js";
import { listOf, overall, STAT_KEYS } from "./squad.js";
import { clubListOf } from "./clubs.js";
import { seasonOf } from "./season.js";
import { ladderOf, finishOf } from "./league.js";
import { totals, moneyScale, membersOf } from "./finance.js";
import { earn } from "./promotion.js";
import { grant, itemName } from "./items.js";
const tierOf = (data) => leagueById(data.league ?? "country")?.tier ?? 1;
const statAvg = (list) => list.length ? list.reduce((t, p) => t + STAT_KEYS.reduce((a, k) => a + (p[k] ?? 0), 0), 0) / list.length / STAT_KEYS.length : 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function honoursOf(data) {
  const y = data.date?.year ?? 1;
  const h = data.honours ??= { year: y, stats: {}, nights: [], seen: false, expo: [] };
  h.nights ??= [];
  h.expo ??= [];
  if (h.year !== y) {
    if (h.endPos?.year === y - 1) h.lastPos = h.endPos;
    h.year = y;
    h.stats = {};
    h.snap = null;
    h.derbyWins = 0;
  }
  h.stats ??= {};
  if (!h.snap) h.snap = { avg: statAvg(listOf(data)), year: y };
  return h;
}
function leagueLists(data) {
  const s = seasonOf(data);
  const clubs = [...new Set(s.fixture.flatMap((r) => r.games.flatMap((g) => [g.home, g.away])))];
  return clubs.flatMap((c) => (c === PLAYER ? listOf(data) : clubListOf(data, c)).map((p) => ({ club: c, p })));
}
const clubName = (data, c) => c === PLAYER ? data.club?.name ?? "Your club" : clubById(c)?.name ?? c;
function honoursMatch(data, { kind, week, won, derby = false, players = [] }) {
  const h = honoursOf(data);
  if (derby && won) h.derbyWins = (h.derbyWins ?? 0) + 1;
  const score = (x) => (x.disposals ?? 0) + (x.goals ?? 0) * H.goalWorth;
  const ranked = [...players].sort((a, b) => score(b) - score(a) || String(a.id).localeCompare(String(b.id)));
  for (const x of players) {
    const t = h.stats[x.id] ??= { games: 0, goals: 0, disposals: 0, votes: 0, finals: 0, gf: 0 };
    t.games++;
    t.goals += x.goals ?? 0;
    t.disposals += x.disposals ?? 0;
  }
  ranked.slice(0, H.votes.length).forEach((x, i) => {
    const t = h.stats[x.id];
    if (kind === "round") t.votes += H.votes[i];
    else {
      t.finals += H.votes[i];
      if (week === 3 && won) t.gf += H.votes[i];
    }
  });
  if (kind === "finals" && won) h.wonFinal = h.year;
}
function judgeScores(data) {
  const h = honoursOf(data);
  const s = seasonOf(data);
  const rng = new Rng(`judges:${data.seed}:${h.year}`);
  const row = ladderOf(data).find((r) => r.club === PLAYER);
  const pos = row?.pos ?? 8;
  const finish = finishOf(data);
  const list = listOf(data);
  const football = 2 + (8 - pos) * 0.9 + ({ premiers: 2, runnerUp: 1.2, prelim: 0.8, week1: 0.4 }[finish] ?? 0);
  const grew = statAvg(list) - (h.snap?.avg ?? statAvg(list));
  const young = Object.entries(h.stats).filter(([id]) => (list.find((p) => p.id === id)?.age ?? 30) <= H.youthAge).reduce((t2, [, v]) => t2 + v.games, 0);
  const development = 2 + grew * 1.6 + Math.min(3, young / 25);
  const morale = list.length ? list.reduce((t2, p) => t2 + (p.morale ?? 60), 0) / list.length : 60;
  const derbies = h.derbyWins ?? 0;
  const culture = 1 + morale / 16 + Math.min(1.2, derbies * 0.4) + (s.premier === PLAYER ? 0.8 : 0);
  const t = totals(data);
  const net = Object.entries(t).filter(([k]) => k !== "start").reduce((a, [, v]) => a + v, 0);
  const met = (data.sponsors?.history ?? []).filter((x) => x.year === h.year && x.met).length;
  const business = 4 + clamp(net / (moneyScale(data) * 6e4), -2.5, 2.5) + met * 0.7 + Math.min(1, membersOf(data) / (1e3 * tierOf(data)));
  const raw = { football, development, culture, business };
  return JUDGES.map((j) => {
    const taste = Math.round((rng.next() * 2 - 1) * H.judgeSpread);
    const score = clamp(Math.round(raw[j.category] + taste), 1, 10);
    return { judge: j.id, name: j.name, category: j.category, label: CATEGORIES[j.category], score, line: j.lines[Math.floor(rng.next() * j.lines.length)] };
  });
}
function awardsFor(data, scores = judgeScores(data)) {
  const h = honoursOf(data);
  const s = seasonOf(data);
  const list = listOf(data);
  const all = leagueLists(data);
  const out = [];
  const bestOf = (pool) => [...pool].sort((a, b) => overall(b.p) - overall(a.p) || String(a.p.id).localeCompare(String(b.p.id)))[0] ?? null;
  const put = (a, w, line, players = null) => out.push({ id: a.id, name: a.name, ours: !!w && w.club === PLAYER, winner: w ? { club: w.club, id: w.p?.id ?? null, name: w.p?.name ?? clubName(data, w.club) } : null, players: players ?? (w?.club === PLAYER && w.p ? [w.p.id] : []), line });
  const mostOf = (k) => {
    const best = Object.entries(h.stats).filter(([id]) => list.some((p) => p.id === id)).sort((a, b) => b[1][k] - a[1][k] || a[0].localeCompare(b[0]))[0];
    return best && best[1][k] > 0 ? { club: PLAYER, p: list.find((p) => p.id === best[0]), n: best[1][k] } : null;
  };
  for (const a of AWARDS) {
    if (a.who === "secret") continue;
    if (a.id === "AW01") {
      const w = mostOf("votes");
      put(a, w, w ? `${w.p.name}, ${w.n} votes` : "No votes yet");
    } else if (a.id === "AW02") {
      const w = bestOf(all);
      put(a, w, w ? `${w.p.name} (${clubName(data, w.club)})` : "");
    } else if (a.id === "AW03") {
      const w = mostOf("goals");
      const rng = new Rng(`goalkicker:${data.seed}:${h.year}`);
      const other = Math.round(H.otherGoals.base + H.otherGoals.perTier * tierOf(data) + (rng.next() * 2 - 1) * H.otherGoals.spread);
      if (w && w.n >= other) put(a, w, `${w.p.name}, ${w.n} goals`);
      else {
        const fwd = all.filter((x) => x.club !== PLAYER && ["FF", "CHF"].includes(x.p.positions?.[0]));
        const o = fwd.length ? fwd[Math.floor(rng.next() * fwd.length)] : null;
        put(a, o, `${o ? `${o.p.name} (${clubName(data, o.club)})` : "Another club"}, ${other} goals${w ? `; your best ${w.p.name}, ${w.n}` : ""}`);
      }
    } else if (a.id === "AW04") {
      const w = bestOf(all.filter((x) => (x.p.age ?? 30) <= H.youthAge));
      put(a, w, w ? `${w.p.name} (${clubName(data, w.club)}), ${w.p.age}` : "");
    } else if (a.id === "AW05") {
      const w = bestOf(all.filter((x) => H.defPositions.includes(x.p.positions?.[0])));
      put(a, w, w ? `${w.p.name} (${clubName(data, w.club)})` : "");
    } else if (a.id === "AW06") {
      const w = bestOf(all.filter((x) => x.p.positions?.[0] === "RK"));
      put(a, w, w ? `${w.p.name} (${clubName(data, w.club)})` : "");
    } else if (a.id === "AW07") {
      const pos = ladderOf(data).find((r) => r.club === PLAYER)?.pos ?? 8;
      const yes = s.premier === PLAYER || pos === 1 || h.lastPos && h.lastPos.league === (data.league ?? "country") && h.lastPos.pos - pos >= 3;
      out.push({ id: a.id, name: a.name, ours: !!yes, winner: yes ? { club: PLAYER, id: null, name: data.club?.coach?.name ?? "You" } : null, players: [], line: yes ? s.premier === PLAYER ? "Premiers" : pos === 1 ? "Minor premiers" : `Up from ${h.lastPos.pos} to ${pos}` : "Another coach this year" });
    } else if (a.id === "AW08") {
      const w = h.wonFinal === h.year ? mostOf("finals") : null;
      put(a, w, w ? `${w.p.name}, ${w.n} finals votes` : "The club needs to win a final");
    } else if (a.id === "AW09") {
      const w = s.premier === PLAYER ? mostOf("gf") : null;
      put(a, w, w ? `${w.p.name}, best on ground` : s.premier ? `Won by ${clubName(data, s.premier)}` : "");
    } else if (a.id === "AW10") {
      const best22 = [...all].sort((x, y) => overall(y.p) - overall(x.p)).slice(0, 22).filter((x) => x.club === PLAYER);
      out.push({ id: a.id, name: a.name, ours: best22.length > 0, winner: best22.length ? { club: PLAYER, id: null, name: `${best22.length} of yours` } : null, players: best22.map((x) => x.p.id), line: best22.length ? best22.map((x) => x.p.name).join(", ") : "None of yours this year" });
    } else if (a.id === "AW11") {
      const total = scores.reduce((t, x) => t + x.score, 0);
      const won = total >= H.winAt;
      out.push({ id: a.id, name: a.name, ours: won, nominated: !won && total >= H.nominateAt, winner: won ? { club: PLAYER, id: null, name: data.club?.name ?? "Your club" } : null, players: [], total, line: `${total} of 40${won ? "" : total >= H.nominateAt ? ": nominated" : ""}` });
    }
  }
  return out;
}
function honoursNight(data, day) {
  if (day !== H.day) return [];
  const h = honoursOf(data);
  if (h.nights.some((n) => n.year === h.year)) return [];
  const scores = judgeScores(data);
  const awards = awardsFor(data, scores);
  const list = listOf(data);
  const won = [];
  for (const r of awards) {
    if (!r.ours && !r.nominated) continue;
    const a = awardById(r.id);
    if (r.nominated) {
      earn(data, "award", H.nominatedPoints);
      continue;
    }
    earn(data, "award", a.points);
    const rec = data.records ??= {};
    rec.awards = [...rec.awards ?? [], { id: a.id, year: h.year, players: r.players }];
    for (const id of r.players) {
      const p = list.find((x) => x.id === id);
      if (!p) continue;
      p.morale = Math.min(100, (p.morale ?? 60) + a.morale);
      p.awards = [...p.awards ?? [], { id: a.id, year: h.year }];
    }
    if (!r.players.length && (a.who === "coach" || a.who === "panel")) for (const p of list) p.morale = Math.min(100, (p.morale ?? 60) + Math.round(a.morale / 2));
    const it = grant(data, "award", { rarity: a.rarity, note: a.name }, day);
    won.push({ id: a.id, item: it.uid ? itemName(it) : null });
  }
  const night = { year: h.year, scores, awards, won };
  h.endPos = { pos: ladderOf(data).find((r) => r.club === PLAYER)?.pos ?? 8, league: data.league ?? "country", year: h.year };
  h.nights = [...h.nights, night].slice(-30);
  data.pending = { kind: "honours", name: "Footy Honours Night", day };
  return [{ kind: "honoursNight" }];
}
const nightOf = (data, year = data.date?.year) => honoursOf(data).nights.find((n) => n.year === year) ?? null;
function finishHonours(data) {
  if (data.pending?.kind !== "honours") return [];
  data.pending = null;
  const h = honoursOf(data);
  h.seen = true;
  const n = nightOf(data, h.year);
  const ours = (n?.awards ?? []).filter((a) => a.ours).map((a) => a.name);
  return [{ kind: "honours", text: ours.length ? `Honours Night: ${ours.join(", ")}.` : "Honours Night: no awards for the club this year." }];
}
function expoDay(data, day) {
  if (day !== X.day) return [];
  const h = honoursOf(data);
  if (h.expo.some((e) => e.year === h.year)) return [];
  data.pending = { kind: "expo", name: "National Footy Expo", day };
  return [{ kind: "expoDay" }];
}
const expoChoice = (id) => X.choices.find((c) => c.id === id) ?? null;
function chooseExpo(data, id) {
  const c = expoChoice(id);
  if (!c || data.pending?.kind !== "expo") return { ok: false, why: "The Expo is not on" };
  const h = honoursOf(data);
  const y = h.year;
  const lines = [];
  earn(data, "expo", X.points);
  if (c.id === "scout") {
    (data.expoScout ??= {})[y] = c.narrow;
    lines.push("The scouts came back with sharper reports: this year’s prospect ranges are half as wide.");
  } else if (c.id === "sponsors") {
    data.sponsorsEnhanced = { year: y + 1, reward: c.reward, target: c.target };
    lines.push("A good night with the sponsors: next season’s best offer pays more for an easier goal.");
  } else if (c.id === "showcase") {
    const it = grant(data, "award", { weights: c.weights, note: "Skills Showcase" });
    for (const p of listOf(data)) if ((p.age ?? 30) <= H.youthAge) p.morale = Math.min(100, (p.morale ?? 60) + c.youthMorale);
    lines.push(it.uid ? `The young players lit up the showcase: a ${itemName(it)} for the Boot & Gear Room.` : "The young players lit up the showcase (the Boot & Gear Room was full).");
  }
  h.expo = [...h.expo, { year: y, choice: c.id }].slice(-30);
  data.pending = null;
  return { ok: true, lines: lines.map((text) => ({ kind: "expo", text })) };
}
function honoursDay(data, day) {
  honoursOf(data);
  return [...honoursNight(data, day), ...expoDay(data, day)];
}
function checkAwards() {
  const errors = [];
  if (JUDGES.length !== 4) errors.push("four judges");
  if (new Set(JUDGES.map((j) => j.category)).size !== 4) errors.push("one category each");
  for (const j of JUDGES) if (!CATEGORIES[j.category] || !j.lines.length) errors.push(`${j.id}: words`);
  if (AWARDS.length !== 12) errors.push("twelve awards");
  for (const a of AWARDS) {
    if (a.who === "secret") continue;
    if (!(a.points > 0) || !a.rarity) errors.push(`${a.id}: reward`);
  }
  if (H.day >= X.day) errors.push("Honours Night comes before the Expo");
  if (X.choices.length !== 3 || !expoChoice(X.auto)) errors.push("three Expo choices");
  return { ok: !errors.length, errors };
}
export {
  awardsFor,
  checkAwards,
  chooseExpo,
  expoChoice,
  expoDay,
  finishHonours,
  honoursDay,
  honoursMatch,
  honoursNight,
  honoursOf,
  judgeScores,
  nightOf
};
