import { THEME } from "../../../../core/Theme.js";
import { RESEARCH, RESEARCH_RULES, researchById } from "../../data/research.js";
import { money } from "../../data/finance.js";
import { researchRows, nodeState, startResearch, stopResearch, activeOf, openSlots, doneCount } from "../systems/research.js";
const C = THEME.color;
function createResearch({ run, onSaveSoon = () => {
}, dialog = null }) {
  const data = () => run()?.data ?? null;
  const st = { tab: null, note: null };
  const say = (title, body) => dialog?.show({ title, body, buttons: [{ id: "ok", label: "OK" }] });
  const later = (n) => n.effects.find((e) => !e.live)?.later;
  function slotLines(d) {
    const act = activeOf(d);
    const lines = [];
    for (let i = 0; i < RESEARCH_RULES.slots.length; i++) {
      const open = i < openSlots(d);
      const a = act.find((x) => x.i === i);
      if (!open) lines.push({ text: `Slot ${i + 1}: opens with the Video Room`, color: C.textMuted });
      else if (a) {
        const s = nodeState(d, a.id);
        lines.push({ text: `Slot ${i + 1}: ${s.n.name}`, right: `${s.left} day${s.left === 1 ? "" : "s"} left`, color: C.actionDark });
      } else lines.push({ text: `Slot ${i + 1}: free`, right: "Pick a topic", color: C.good });
    }
    return lines;
  }
  function nodeButton(d, s) {
    const n = s.n;
    const what = `${n.text}${later(n) ? ` (works when ${later(n)} arrive)` : ""}`;
    let sub;
    if (s.status === "done") sub = `Done ✓ · ${what}`;
    else if (s.status === "active") sub = `Researching · ${s.left} days left · tap to stop`;
    else if (s.status === "locked") sub = s.why;
    else sub = `${s.paid ? "Paid · " : `${money(s.cost)} Cr · `}${s.paid ? s.left : s.days} days · ${what}`;
    return {
      id: `res:${n.id}`,
      icon: `research_${n.id.toLowerCase()}`,
      label: `${n.tier}. ${n.name}`,
      sub,
      locked: s.status === "locked",
      accent: s.status === "done" ? C.good : s.status === "active" ? C.progress : void 0,
      onTap: () => {
        if (s.status === "done") return;
        const r = s.status === "active" ? stopResearch(d, n.id) : startResearch(d, n.id);
        onSaveSoon();
        if (!r.ok) return say("Not now", r.why);
        st.note = s.status === "active" ? `${n.name} stopped: the work so far is kept, and starting it again is free.` : `${n.name} started: done in ${r.days} days.`;
      }
    };
  }
  function menu() {
    const d = data();
    if (!d) return { title: "Research", std: "research", sections: [] };
    const rows = researchRows(d);
    return {
      title: "Research",
      subtitle: `${doneCount(d)} of ${RESEARCH.length} done`,
      art: "ui_footy_22",
      std: "research",
      help: dialog ? () => say("Research", `Six branches of six. Each topic needs the one before it in its branch, and the last in each branch also needs the third of two others. A topic costs Credits to start, then takes its days on the calendar. Stop any time: the work is kept and a restart is free. A second slot opens while the club has a Video Room. Topics from the third tier up can't be started while the club is in Emergency Credit.`) : null,
      tabs: rows.map((r) => ({
        id: r.branch.id,
        label: r.branch.short,
        sections: [{ title: "Research slots", lines: slotLines(d) }, ...st.note ? [{ lines: [{ text: st.note, color: C.actionDark }] }] : [], { title: r.branch.name, columns: 1, buttons: r.nodes.map((s) => nodeButton(d, s)) }]
      }))
    };
  }
  return { menu, state: st };
}
export {
  createResearch,
  researchById
};
