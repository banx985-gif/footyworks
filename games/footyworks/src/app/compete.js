import { THEME } from "../../../../core/Theme.js";
import { PERIODS, EVENTS, FINALS_WEEKS, monthDayOf, periodAt } from "../../data/calendar.js";
import { PLAYER, clubById, leagueById } from "../../data/leagues.js";
import { rivalIn } from "../systems/promotion.js";
import { seasonOf, playerGame, nextMatch } from "../systems/season.js";
const C = THEME.color;
const md = (day) => {
  const m = monthDayOf(day);
  return `M${m.month} D${m.day}`;
};
const clubNameOf = (id, mine) => id === PLAYER ? mine : clubById(id)?.name ?? id;
function fixtureLines(data, mine) {
  const season = seasonOf(data);
  const today = data.date.day;
  const next = nextMatch(season, today);
  return season.fixture.map((r) => {
    const g = playerGame(r);
    const opp = clubNameOf(g.opponent, mine);
    const status = r.day < today ? "Played*" : next?.kind === "round" && next.round === r.round ? r.day === today ? "Today" : `In ${r.day - today} d` : `Day ${r.day}`;
    return {
      text: `R${r.round} · ${g.home ? "Home v" : "Away at"} ${opp}${rivalIn(data, g.opponent) ? " (derby)" : ""}`,
      right: status,
      color: next?.kind === "round" && next.round === r.round ? C.actionDark : r.day < today ? C.textMuted : void 0
    };
  });
}
function fixtureSheet(data, mine, { help = null } = {}) {
  const season = seasonOf(data);
  const lg = leagueById(season.league);
  const today = data.date.day;
  const ours = fixtureLines(data, mine);
  const homes = season.fixture.filter((r) => playerGame(r).home).length;
  const finals = FINALS_WEEKS.map((f) => ({ text: `${f.name} · ${f.games.join(" · ")}`, right: f.day < today ? "Done" : `Day ${f.day}`, color: f.day < today ? C.textMuted : void 0 }));
  const all = season.fixture.map((r) => ({
    title: `Round ${r.round} · Day ${r.day} (${md(r.day)})`,
    lines: r.games.map((g) => ({ text: `${clubNameOf(g.home, mine)} v ${clubNameOf(g.away, mine)}`, color: g.home === PLAYER || g.away === PLAYER ? C.actionDark : void 0 }))
  }));
  const note = { text: "* No results yet: match results come with the match engine in a later update.", color: C.textMuted };
  return {
    title: "Fixture",
    subtitle: `${lg.name} · Year ${season.year} · ${homes} home, ${season.fixture.length - homes} away`,
    art: "prop_09",
    help,
    std: "fixture",
    tabs: [
      { id: "ours", label: "Our games", sections: [{ title: "Home & away (every club twice)", lines: ours }, { title: "Finals (top four)", lines: finals }, { lines: [note] }] },
      { id: "all", label: "All rounds", sections: all }
    ]
  };
}
function calendarSheet(data, { help = null } = {}) {
  seasonOf(data);
  const today = data.date.day;
  const now = periodAt(today);
  const periods = PERIODS.map((p) => ({ text: `${p.id === now.id ? "▶ " : ""}${p.name} — ${p.line}`, right: p.from === p.to ? `Day ${p.from}` : `${p.from}–${p.to}`, color: p.id === now.id ? C.actionDark : p.to < today ? C.textMuted : void 0 }));
  const dates = EVENTS.map((e) => ({ text: `${e.name} — ${e.line}`, right: `Day ${e.day}`, color: e.day < today ? C.textMuted : e.day === today ? C.actionDark : void 0 }));
  return {
    title: "Calendar",
    subtitle: `Year ${data.date.year} · Day ${today} of 336 (${md(today)}) · ${now.name}`,
    art: null,
    help,
    std: "calendar",
    tabs: [
      { id: "year", label: "The year", sections: [{ title: "12 months × 28 days", lines: periods }] },
      { id: "dates", label: "Key dates", sections: [{ title: "Every year", lines: dates }] }
    ]
  };
}
export {
  calendarSheet,
  clubNameOf,
  fixtureLines,
  fixtureSheet
};
