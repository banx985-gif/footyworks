import { THEME } from "../../../../core/Theme.js";
import { JUDGES, AWARDS, CATEGORIES, HONOURS_RULES, EXPO_RULES } from "../../data/awards.js";
import { honoursOf, nightOf, finishHonours, chooseExpo, expoChoice } from "../systems/awards.js";
const C = THEME.color;
function createHonours({ run, onSaveSoon = () => {
}, onLines = () => {
}, dialog = null, close = () => {
} }) {
  const data = () => run()?.data ?? null;
  const st = { shown: 0, note: null };
  const say = (title, body) => dialog?.show({ title, body, buttons: [{ id: "ok", label: "OK" }] });
  const scoreLines = (n, upTo) => n.scores.slice(0, upTo).map((s) => {
    const j = JUDGES.find((x) => x.id === s.judge);
    return { text: `${j.name} (${CATEGORIES[s.category]}): “${s.line}”`, right: `${s.score}`, color: s.score >= 8 ? C.good : s.score <= 3 ? C.bad : void 0 };
  });
  const awardLines = (n) => n.awards.map((a) => ({
    text: `${a.name}: ${a.ours ? a.line : a.winner ? a.line : a.line || "Not this year"}`,
    right: a.ours ? "🏅 Yours" : a.nominated ? "Nominated" : "",
    color: a.ours ? C.good : C.textMuted
  }));
  function nightMenu(d) {
    const h = honoursOf(d);
    const n = nightOf(d, h.year);
    const all = st.shown >= n.scores.length;
    const total = n.scores.reduce((t, s) => t + s.score, 0);
    const cy = n.awards.find((a) => a.id === "AW11");
    const sections = [{ title: "Club of the Year: the judges", lines: st.shown ? scoreLines(n, st.shown) : [{ text: `Four judges score your year, one at a time. ${HONOURS_RULES.winAt} of 40 wins Club of the Year.`, color: C.textMuted }] }];
    if (all) {
      sections.push({ lines: [{ text: cy.ours ? `Club of the Year! ${total} of 40` : cy.nominated ? `Nominated for Club of the Year: ${total} of 40` : `${total} of 40: not this year`, color: cy.ours ? C.good : C.actionDark }] });
      sections.push({ title: "The season’s awards", lines: awardLines(n) });
      const mine = n.awards.filter((x) => x.ours);
      if (mine.length) sections.push({ title: "Your awards", columns: 2, buttons: mine.map((x) => ({ id: `honours:award:${x.id}`, label: x.name, sub: x.line, icon: `award_${x.id.toLowerCase()}`, accent: C.good, onTap: () => say(x.name, x.line || x.name) })) });
      const items = n.won.filter((w) => w.item).map((w) => w.item);
      if (items.length) sections.push({ lines: [{ text: `Award items for the Boot & Gear Room: ${items.join(", ")}.`, color: C.actionDark }] });
    }
    const next = all ? [{ id: "honours:done", label: "Done", sub: "Back to the club (the calendar goes on)", accent: C.good, onTap: () => {
      onLines(finishHonours(d));
      onSaveSoon();
      close();
    } }] : [
      { id: "honours:next", label: st.shown ? "Next score" : "First score", sub: JUDGES[st.shown] ? `${JUDGES[st.shown].name}: ${CATEGORIES[JUDGES[st.shown].category]}` : "", accent: C.progress, onTap: () => void (st.shown += 1) },
      ...h.seen ? [{ id: "honours:skip", label: "Skip", sub: "Show it all now", onTap: () => void (st.shown = n.scores.length) }] : []
    ];
    sections.push({ buttons: next, columns: next.length });
    return { title: "Footy Honours Night", subtitle: `Year ${h.year} · Day ${HONOURS_RULES.day}`, art: st.shown && !all ? JUDGES.find((j) => j.id === n.scores[st.shown - 1]?.judge)?.art ?? "award_aw11" : "award_aw11", std: "honours", accent: C.progress, help: dialog ? () => say("Footy Honours Night", "Every year on Day 168, four judges score the club: Macca Doyle the football, Vic Harper the development, Jules Warren the culture and Priya Kent the business. 30 of 40 is Club of the Year. Then the season’s awards: each one your club wins pays Club Points, lifts the winner and brings an award item.") : null, sections };
  }
  function expoMenu(d) {
    const sections = [
      { lines: [{ text: "The National Footy Expo and Draft Combine: choose one. Every choice also adds to the club’s reputation (Club Points).", color: C.textMuted }] },
      {
        title: "Your choice",
        columns: 1,
        buttons: EXPO_RULES.choices.map((c) => ({
          id: `expo:${c.id}`,
          label: c.name,
          sub: c.line,
          onTap: () => {
            const r = chooseExpo(d, c.id);
            onSaveSoon();
            if (!r.ok) return say("Not now", r.why);
            onLines(r.lines);
            close();
          }
        }))
      }
    ];
    return { title: "National Footy Expo", subtitle: `Year ${d.date.year} · Day ${EXPO_RULES.day}`, art: "event_card_02", std: "expo", accent: C.progress, sections };
  }
  function historyMenu(d) {
    const h = honoursOf(d);
    const last = [...h.nights].reverse()[0];
    const sections = [];
    if (last) {
      const total = last.scores.reduce((t, s) => t + s.score, 0);
      sections.push({ title: `Year ${last.year}: Club of the Year`, lines: [...scoreLines(last, 4), { text: "Total", right: `${total} of 40`, color: total >= HONOURS_RULES.winAt ? C.good : void 0 }] });
      sections.push({ title: `Year ${last.year}: the awards`, lines: awardLines(last) });
    } else sections.push({ title: "Honours Night", lines: [{ text: `Day ${HONOURS_RULES.day} every year: the judges’ Club of the Year and the season’s awards.`, color: C.textMuted }] });
    const won = (d.records?.awards ?? []).reduce((m, a) => (m[a.id] = [...m[a.id] ?? [], a.year], m), {});
    sections.push({
      title: "The club’s honours",
      // Milestone 28: the Dynasty Honour shows once won
      lines: AWARDS.map((a) => ({ text: a.who === "secret" && !won[a.id] ? `${a.id} · ???` : a.name, right: a.who === "secret" && !won[a.id] ? "A secret" : won[a.id] ? `${won[a.id].length}× (Year ${won[a.id].join(", ")})` : "", color: won[a.id] ? C.good : C.textMuted }))
    });
    sections.push({ title: "National Footy Expo", lines: h.expo.length ? [...h.expo].reverse().slice(0, 5).map((e) => ({ text: `Year ${e.year}: ${expoChoice(e.choice)?.name ?? e.choice}` })) : [{ text: `Day ${EXPO_RULES.day} every year: scout prospects, meet sponsors or a skills showcase.`, color: C.textMuted }] });
    return { title: "Honours & Expo", subtitle: `Year ${d.date.year}`, art: "ui_footy_19", std: "honours", sections };
  }
  function menu() {
    const d = data();
    if (!d) return { title: "Honours & Expo", std: "honours", sections: [] };
    if (d.pending?.kind === "honours" && nightOf(d)) return nightMenu(d);
    if (d.pending?.kind === "expo") return expoMenu(d);
    return historyMenu(d);
  }
  return { menu, state: st };
}
export {
  createHonours
};
