import { THEME } from "../../../../core/Theme.js";
import { COMPETITIONS, RIVALRY_RULES } from "../../data/competitions.js";
import { clubById, leagueById } from "../../data/leagues.js";
import { compState, trophiesOf } from "../systems/competitions.js";
import { dynamicRivals, heatOf } from "../systems/rivalry.js";
const C = THEME.color;
const MARK = { won: "🏆", in: "In", qualified: "✓", out: "Out", open: "", running: "", done: "", other: "", playing: "Now", secret: "" };
const COLOR = { won: C.good, in: C.good, qualified: C.good, out: C.bad, playing: C.actionDark };
function competitionsSheet(data, { help = null } = {}) {
  const rows = COMPETITIONS.map((c) => {
    const s = compState(data, c);
    const name = s.status === "secret" ? `${c.id} · ???` : c.name;
    return { text: `${name}: ${s.line}`, right: MARK[s.status] ?? "", color: COLOR[s.status] ?? (s.status === "secret" || s.status === "other" ? C.textMuted : void 0) };
  });
  const trophies = trophiesOf(data);
  const byComp = {};
  for (const t of trophies) (byComp[t.id] ??= []).push(t.year);
  const cabinet = Object.entries(byComp).map(([id, years]) => ({ text: COMPETITIONS.find((c) => c.id === id).name, right: `${years.length}× (Year ${years.join(", ")})` }));
  const sections = [
    { title: "This year", lines: rows.slice(5) },
    { title: "League premierships", lines: rows.slice(0, 5) },
    { title: `Trophy cabinet (${trophies.length})`, lines: cabinet.length ? cabinet : [{ text: "No trophies yet. Win your league or a cup.", color: C.textMuted }] }
  ];
  const heat = Object.keys(data.rivalHeat ?? {}).map((club) => ({ club, h: heatOf(data, club) })).sort((a, b) => b.h - a.h).slice(0, 4);
  const dyn = dynamicRivals(data);
  const lines = heat.map((x) => ({ text: `${clubById(x.club).name}${dyn.includes(x.club) ? " (rival)" : ""}`, right: `heat ${x.h}`, color: dyn.includes(x.club) ? C.bad : void 0 }));
  lines.push({ text: `Finals, one-point games, trades, premiership races and cup ties build heat. At ${RIVALRY_RULES.at} a club becomes a rival; heat cools each year.`, color: C.textMuted });
  sections.push({ title: "Rivalries", lines });
  return { title: "Cups & trophies", subtitle: `Year ${data.date.year} · ${trophies.length} troph${trophies.length === 1 ? "y" : "ies"}`, art: trophies.length ? `competition_${trophies.at(-1).id.toLowerCase()}` : `competition_c0${leagueById(data.league ?? "country")?.tier ?? 1}`, std: "competitions", help, sections };
}
export {
  competitionsSheet
};
