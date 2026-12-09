import { THEME } from "../../../../core/Theme.js";
import { crestKey, leagueEmblem } from "../../data/art.js";
import { PLAYER, clubById, leagueById } from "../../data/leagues.js";
import { FINALS_WEEKS } from "../../data/calendar.js";
import { TRAINING, MATCH_DAY } from "../../data/season.js";
import { seasonOf } from "../systems/season.js";
import { ladderOf, finalsGames, resultsOf, pts, finishOf } from "../systems/league.js";
import { matchPending, clubPower, ordinal } from "../systems/matchday.js";
import { rivalIn } from "../systems/promotion.js";
import { counterLine } from "../systems/analysis.js";
import { sessionOf } from "../systems/week.js";
import { listOf, selectionOf, validate } from "../systems/squad.js";
const C = THEME.color;
const nameOf = (id, mine) => id === PLAYER ? mine : clubById(id)?.name ?? id;
function matchDaySheet(data, { mine, onPlay, onQuick, help = null }) {
  const p = matchPending(data);
  if (!p) return { title: "Match day", std: "matchday", sections: [{ lines: [{ text: "No match today.", color: C.textMuted }] }] };
  const opp = nameOf(p.opponent, mine);
  const v = validate(listOf(data), selectionOf(data));
  const injured = listOf(data).filter((x) => x.injury);
  const us = clubPower(data, PLAYER, p.home, p.kind === "finals");
  const them = clubPower(data, p.opponent);
  const rival = rivalIn(data, p.opponent);
  const lines = [
    { text: `${p.home ? "Home v" : "Away at"} ${opp}`, color: C.actionDark },
    { text: `Your 23: ${us.toFixed(1)} · ${clubById(p.opponent)?.short ?? "them"}: ${them.toFixed(1)}`, right: us > them + 1 ? "Favourites" : us < them - 1 ? "Underdogs" : "Even" },
    { text: v.ok ? "Your 23 is legal ✓" : `Your 23 needs a change (${v.problems[0]}): the coach fills it before the bounce`, color: v.ok ? C.good : C.actionDark }
  ];
  if (rival) lines.splice(1, 0, { text: `Derby! ${clubById(p.opponent).name}: ${rival.story}${p.home ? " (a bigger crowd)" : ""}`, color: C.bad });
  const scout = counterLine(data, p.opponent);
  if (scout) lines.splice(rival ? 3 : 2, 0, { text: scout.text, color: scout.good ? C.good : C.bad });
  if (injured.length) lines.push({ text: `Injured: ${injured.map((x) => `${x.name} (${Math.ceil(x.injury.days / 7)} wk)`).join(", ")}`, color: C.bad });
  if (p.kind === "round") {
    const row = ladderOf(data).find((r) => r.club === PLAYER);
    if (row.played) lines.push({ text: `Ladder: ${ordinal(row.pos)} · ${row.won}-${row.lost}${row.drawn ? `-${row.drawn}` : ""}`, color: C.textMuted });
  }
  lines.push({ text: "The calendar waits until this match is played.", color: C.textMuted });
  return {
    title: p.name,
    subtitle: `${p.home ? "Home v" : "Away at"} ${opp} · Day ${p.day}`,
    // a derby shows the rival's mascot; any other match their crest (Aaron's art, 9 Dec)
    art: (/^RV0[1-8]$/.test(rival?.id ?? "") ? `mascot_${rival.id.toLowerCase()}` : null) ?? crestKey(p.opponent) ?? "ui_footy_18",
    std: "matchday",
    accent: C.progress,
    help,
    // the two choices first, so they show without scrolling on the shortest phone
    sections: [
      {
        buttons: [
          { id: "md:play", label: "Play the match", sub: "Watch, Coach or Play it at the oval", accent: C.good, onTap: onPlay },
          { id: "md:quick", label: "Quick result", sub: MATCH_DAY.quickLine, onTap: onQuick }
        ],
        columns: 1
      },
      { title: "Before the bounce", lines: lines.slice(1) }
    ]
  };
}
function ladderLines(data, mine) {
  return ladderOf(data).map((r) => ({
    text: `${r.pos}. ${nameOf(r.club, mine)} · ${r.won}-${r.lost}${r.drawn ? `-${r.drawn}` : ""} · ${r.for}-${r.against} · ${r.percentage}%`,
    right: `${r.points} pts`,
    color: r.club === PLAYER ? C.actionDark : r.pos <= 4 ? void 0 : C.textMuted
  }));
}
function ladderSheet(data, mine, { help = null } = {}) {
  const s = seasonOf(data);
  const played = Object.keys(resultsOf(data)).filter((k) => k.startsWith("R")).length;
  return {
    title: "Ladder",
    subtitle: `${leagueById(s.league).name} · Year ${s.year} · after ${played} of ${s.fixture.length} rounds`,
    art: leagueEmblem(leagueById(s.league)?.tier),
    // the league's emblem (9 Dec)
    std: "ladder",
    help,
    sections: [
      { title: "W-L(-D) · for-against · percentage", lines: ladderLines(data, mine) },
      { lines: [{ text: "Win 4 points, draw 2. Level on points: percentage (for ÷ against × 100). The top four play finals.", color: C.textMuted }] }
    ]
  };
}
function finalsSheet(data, mine, { help = null } = {}) {
  const s = seasonOf(data);
  const res = resultsOf(data);
  const sections = FINALS_WEEKS.map((f) => {
    const done = res[`F${f.week}`];
    const games = done ?? (res.R14 ? finalsGames(data, f.week) : []);
    const lines = games.length ? games.map((g) => ({
      text: `${g.name}: ${nameOf(g.home, mine)} v ${nameOf(g.away, mine)}`,
      right: done ? `${g.hg}.${g.hb} (${pts(g.hg, g.hb)}) – ${g.ag}.${g.ab} (${pts(g.ag, g.ab)})${g.extra ? " et" : ""}` : `Day ${f.day}`,
      color: g.home === PLAYER || g.away === PLAYER ? C.actionDark : void 0
    })) : [{ text: f.games.join(" · "), right: `Day ${f.day}`, color: C.textMuted }];
    return { title: f.name, lines };
  });
  const fin = finishOf(data);
  const top = s.premier ? [{ text: `Premiers: ${nameOf(s.premier, mine)}`, color: s.premier === PLAYER ? C.good : void 0 }, { text: `Your season: ${FINISH_TEXT[fin] ?? ""}`, color: C.textMuted }] : [{ text: res.R14 ? "The top four are set." : "The top four after Round 14 play the finals.", color: C.textMuted }];
  return { title: "Finals", subtitle: `${leagueById(s.league).name} · Year ${s.year}`, art: `competition_c0${leagueById(s.league)?.tier ?? 1}`, std: "finals", help, sections: [{ title: "The premiership", lines: top }, ...sections] };
}
const FINISH_TEXT = { premiers: "Premiers!", runnerUp: "Grand Final runners-up", prelim: "Out in the Preliminary Final", week1: "Out in Finals Week 1", missed: "Missed the finals" };
function trainingSheet(data, { onPick, help = null }) {
  const cur = sessionOf(data);
  const injured = listOf(data).filter((x) => x.injury);
  return {
    title: "Training plan",
    subtitle: `This week: ${cur.label}`,
    art: "prop_15",
    std: "training",
    help,
    sections: [
      {
        title: "Team session (every day until you change it)",
        lines: [{ text: cur.line, color: C.textMuted }],
        buttons: TRAINING.sessions.map((x) => ({ id: `train:${x.id}`, label: x.label, sub: x.stats.length ? `+${x.stats.map((k) => k.toUpperCase()).join(", ")}` : "Heal faster", accent: x.id === cur.id ? C.good : x.load > 1.2 ? C.actionDark : void 0, onTap: () => onPick(x.id) })),
        columns: 3
      },
      { title: `Injured (${injured.length})`, lines: injured.length ? injured.map((x) => ({ text: `${x.name} · ${x.injury.label}`, right: `${Math.ceil(x.injury.days / 7)} wk`, color: C.bad })) : [{ text: "Everyone is fit.", color: C.good }] },
      { lines: [{ text: "Young players grow fastest. Harder sessions (Contest, Running) bring a few more injuries in matches; Recovery heals the injured 1.5× faster.", color: C.textMuted }] }
    ]
  };
}
export {
  FINISH_TEXT,
  finalsSheet,
  ladderLines,
  ladderSheet,
  matchDaySheet,
  trainingSheet
};
