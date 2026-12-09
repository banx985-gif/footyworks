import { THEME } from "../../../../core/Theme.js";
import { HALL_RULES, MENTOR_RULES, LEGACY_RULES } from "../../data/legacy.js";
import { awardById } from "../../data/awards.js";
import { hallOf, takeMentor, mentorOf, careerOf, hallScore } from "../systems/legacy.js";
import { listOf } from "../systems/squad.js";
const C = THEME.color;
function createHall({ run, onSaveSoon = () => {
}, dialog = null }) {
  const data = () => run()?.data ?? null;
  const st = { confirm: null, note: null };
  const say = (title, body) => dialog?.show({ title, body, buttons: [{ id: "ok", label: "OK" }] });
  function menu() {
    const d = data();
    if (!d) return { title: "Hall of Fame", std: "hall", sections: [] };
    const h = hallOf(d);
    const year = d.date?.year ?? 1;
    const sections = [];
    if (st.note) sections.push({ lines: [{ text: st.note, color: C.actionDark }] });
    sections.push({
      title: `Hall of Fame (${h.members.length})`,
      lines: h.members.length ? h.members.map((m2) => ({ text: `${m2.name}, inducted Year ${m2.year}: ${m2.games} games, ${m2.goals} goals${m2.flags ? `, ${m2.flags} flag${m2.flags > 1 ? "s" : ""}` : ""}${m2.awards.length ? ` · ${[...new Set(m2.awards)].map((a) => awardById(a)?.name).join(", ")}` : ""}`, right: m2.games >= LEGACY_RULES.minGames ? m2.legacyDone ? "Legacy ✓" : "Legacy?" : "", color: C.actionDark })) : [{ text: `A retiring player with ${HALL_RULES.minGames}+ club games and a big enough career goes in for good.`, color: C.textMuted }]
    });
    const m = mentorOf(d);
    const offers = h.offers.filter((o) => o.year >= year - 1);
    sections.push({ title: "Line mentor", lines: [{ text: m ? `${m.name} mentors the ${MENTOR_RULES.lines[m.line]}: +${MENTOR_RULES.pct}% training until Year ${m.until}.` : `None now. A retiring legend can come back for ${MENTOR_RULES.years} seasons: +${MENTOR_RULES.pct}% training for their line.`, color: m ? C.good : C.textMuted }] });
    if (offers.length)
      sections.push({
        title: "Back as a coach?",
        columns: 1,
        buttons: offers.map((o) => ({
          id: `hall:mentor:${o.id}`,
          label: st.confirm === o.id ? `Tap again: ${o.name} mentors the ${MENTOR_RULES.lines[o.line]}` : `${o.name}${o.hall ? " (Hall of Fame)" : ""}`,
          sub: `${o.games} games · +${MENTOR_RULES.pct}% training for the ${MENTOR_RULES.lines[o.line]} for ${MENTOR_RULES.years} seasons${m ? ` (instead of ${m.name})` : ""}`,
          accent: st.confirm === o.id ? C.good : void 0,
          onTap: () => {
            if (st.confirm !== o.id) return void (st.confirm = o.id);
            st.confirm = null;
            const r = takeMentor(d, o.id);
            onSaveSoon();
            if (!r.ok) return say("Not now", r.why);
            st.note = `${o.name} is back at the club, mentoring the ${MENTOR_RULES.lines[o.line]}.`;
          }
        }))
      });
    sections.push({ title: "Legacy Prospects", lines: h.legacy.length ? [...h.legacy].reverse().map((x) => ({ text: `Year ${x.year}: ${x.name}, from the family of ${x.of}` })) : [{ text: `A Hall of Famer with ${LEGACY_RULES.minGames}+ games may, a year or more after retiring, send an ${LEGACY_RULES.ages[0]}–${LEGACY_RULES.ages[1]}-year-old to the draft: same position, a small head start, nothing promised.`, color: C.textMuted }] });
    const near = listOf(d).map((p) => ({ p, c: careerOf(p), s: hallScore(p) })).filter((x) => x.c.games >= HALL_RULES.minGames / 2).sort((a, b) => b.s - a.s).slice(0, 5);
    if (near.length) sections.push({ title: "On the way", lines: near.map((x) => ({ text: `${x.p.name}, ${x.p.age}: ${x.c.games} games`, right: `${x.s} / ${HALL_RULES.inductAt}`, color: x.s >= HALL_RULES.inductAt && x.c.games >= HALL_RULES.minGames ? C.good : void 0 })) });
    return {
      title: "Hall of Fame",
      subtitle: `${h.members.length} legend${h.members.length === 1 ? "" : "s"} · Year ${year}`,
      art: "award_aw12",
      // Dynasty Honour (Aaron's art, 9 Dec)
      std: "hall",
      help: dialog ? () => say("Hall of Fame", `When a player retires with ${HALL_RULES.minGames}+ games for the club, their career is scored: games, premierships, awards and the highest league they played in. ${HALL_RULES.inductAt} points puts them in the Hall of Fame for good. Legends can come back as a line mentor, and a ${LEGACY_RULES.minGames}-game Hall of Famer may one day send a Legacy Prospect to the draft.`) : null,
      sections
    };
  }
  return { menu, state: st };
}
export {
  createHall
};
