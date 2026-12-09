import { THEME } from "../../../../core/Theme.js";
import { leagueEmblem } from "../../data/art.js";
import { RANK_RULES } from "../../data/promotion.js";
import { leagueById, clubById } from "../../data/leagues.js";
import { RIVALS } from "../../data/promotion.js";
import { clubPoints, nextRank, licenceOf } from "../systems/promotion.js";
import { dynamicRivals, dynamicRival } from "../systems/rivalry.js";
const C = THEME.color;
const tick = (ok) => ok ? "✓" : "✗";
function promotionSheet(data, { onBuild = null, help = null } = {}) {
  const lg = leagueById(data.league ?? "country");
  const rank = data.rank ?? "E";
  const pts = clubPoints(data);
  const nx = nextRank(data);
  const P = RANK_RULES.points;
  const sections = [];
  sections.push({
    title: "Club Rank",
    lines: [
      { text: `Rank ${rank}`, right: `${pts} Club Points`, color: C.actionDark },
      { text: nx ? `Rank ${nx.rank} at ${nx.need} points (${Math.max(0, nx.need - pts)} to go)` : "The top rank.", color: C.textMuted },
      { text: `Points: a win ${P.win}, a draw ${P.draw}, finals ${P.finals}, a Grand Final +${P.grandFinal}, a premiership +${P.premiership}, each facility level ${P.facilityLevel}, each research topic ${P.research}. The rank never falls.`, color: C.textMuted }
    ]
  });
  const lic = licenceOf(data);
  if (lic) {
    const to = leagueById(lic.to);
    const lines = [];
    if (lic.later) lines.push({ text: `The ${to.name} licence comes in a later update.`, color: C.textMuted });
    else {
      lines.push({ text: `Club Rank ${lic.rank}`, right: tick(lic.rankOk), color: lic.rankOk ? C.good : C.bad });
      for (const x of lic.items) lines.push({ text: `${x.name} level ${x.level}${x.have ? ` (now ${x.have})` : " (not built)"}`, right: tick(x.ok), color: x.ok ? C.good : C.bad });
      lines.push({ text: lic.ok ? "Licence met: a premiership takes the club up." : "Win the premiership with the licence met to move up.", color: C.textMuted });
    }
    sections.push({ title: `Licence: ${to.name}`, lines });
  }
  const inv = data.invitation?.to ? data.invitation : null;
  sections.push({
    title: "Invitation",
    lines: [
      inv ? { text: `The ${leagueById(inv.to).name} has invited the club (open until the end of Year ${inv.until}). The move comes on Day 1 of a new year once the licence is met.`, color: C.actionDark } : { text: `None yet. Win the ${lg.name} premiership to be invited up.`, color: C.textMuted }
    ]
  });
  const here = data.league ?? "country";
  const rvs = [...RIVALS.filter((r) => r.league === here && !r.later), ...dynamicRivals(data).map((c) => dynamicRival(data, c)).filter((r) => r.league === here)];
  if (rvs.length) {
    const lines = rvs.map((rv) => {
      const h = data.records?.rivals?.[rv.club] ?? { w: 0, l: 0, d: 0 };
      return { text: `${clubById(rv.club).name}: ${rv.story} (${rv.style})`, right: `${h.w}–${h.l}${h.d ? `–${h.d}` : ""}` };
    });
    lines.push({ text: "Derbies draw a bigger home crowd; a win lifts the whole list, a loss stings.", color: C.textMuted });
    sections.push({ title: rvs.length > 1 ? "Rivals" : "Rival", lines });
  }
  if (onBuild) sections.push({ buttons: [{ id: "prom:build", label: "Build & upgrade", sub: "Level the licence facilities up", onTap: onBuild }], columns: 1 });
  return { title: "Moving up", subtitle: `${lg.name} · Club Rank ${rank}`, art: leagueEmblem(Math.min(5, (lg.tier ?? 1) + 1)), std: "promotion", help, sections };
}
export {
  promotionSheet
};
