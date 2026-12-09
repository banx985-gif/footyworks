import { THEME } from "../../../../core/Theme.js";
import { FOCUS, DRILLS, LEARNING, MATCH_XP } from "../../data/development.js";
import { positionById } from "../../data/positions.js";
import { listOf, overall, selectionOf } from "../systems/squad.js";
import { setSession } from "../systems/week.js";
import { focusOf, setFocus, focusCount, drillState, reservesOf } from "../systems/development.js";
import { trainingSheet } from "./leagueSheets.js";
const C = THEME.color;
const posName = (id) => positionById(id)?.name ?? id;
function createDevelopment({ run, onSaveSoon = () => {
}, dialog = null, onDrill = () => {
} }) {
  const data = () => run()?.data ?? null;
  const st = { player: null };
  const say = (title, body) => dialog?.show({ title, body, buttons: [{ id: "ok", label: "OK" }] });
  function focusTab(d) {
    const list = listOf(d);
    if (st.player) {
      const p = list.find((x) => x.id === st.player);
      if (p) {
        const cur = focusOf(d, p.id);
        return [
          {
            lines: [
              { text: `${p.name} · ${p.positions.map(posName).join(" / ")} · age ${p.age} · rating ${overall(p)}`, color: C.actionDark },
              { text: p.learn ? `Learning ${posName(p.learn.pos)}: ${Math.floor(p.learn.xp)} of ${LEARNING.pointXp}` : "Ruck and Position Craft teach a new position.", color: C.textMuted }
            ]
          },
          {
            title: "Focus",
            buttons: FOCUS.list.map((f) => ({ id: `focus:set:${f.id}`, label: f.label, sub: f.stats.length ? `+${f.stats.map((k) => k.toUpperCase()).join(", ")}${f.learns ? " · learn a position" : ""}` : f.learns ? "Learn a new position" : "No extra work", accent: cur.id === f.id ? C.good : void 0, onTap: () => {
              const r = setFocus(d, p.id, f.id);
              onSaveSoon();
              if (!r.ok) say("Not now", r.why);
              else st.player = null;
            } })),
            columns: 3
          },
          { buttons: [{ id: "focus:back", label: "Back to the list", onTap: () => st.player = null }] }
        ];
      }
      st.player = null;
    }
    const sorted = [...list].sort((a, b) => (focusOf(d, b.id).id !== "none") - (focusOf(d, a.id).id !== "none") || a.age - b.age);
    return [
      { lines: [{ text: `Individual focus: ${focusCount(d)} of ${FOCUS.max} players. A focus adds ${FOCUS.xpPct}% of a team session on top, every day.`, color: C.textMuted }] },
      { buttons: sorted.map((p) => ({ id: `focus:player:${p.id}`, label: p.name, sub: `${p.age} · ${overall(p)} · ${focusOf(d, p.id).label}${p.learn ? ` · learning ${p.learn.pos}` : ""}`, accent: focusOf(d, p.id).id !== "none" ? C.good : void 0, onTap: () => st.player = p.id })), columns: 2 }
    ];
  }
  function drillsTab(d) {
    return [
      { lines: [{ text: "Optional. Auto training always runs; a drill adds a small bonus for the whole squad, once a week each. Three stars the first time adds a mastery bonus.", color: C.textMuted }] },
      {
        buttons: DRILLS.list.map((dr) => {
          const s = drillState(d, dr.id);
          return { id: `drill:${dr.id}`, label: dr.label, sub: `${"★".repeat(s.best)}${"☆".repeat(3 - s.best)}${s.mastered ? " · mastered" : ""}${s.playedThisWeek ? " · done this week" : ""}`, onTap: () => onDrill(dr.id) };
        }),
        columns: 2
      }
    ];
  }
  function menu() {
    const d = data();
    if (!d) return { title: "Training plan", std: "training", sections: [] };
    const team = trainingSheet(d, {
      onPick: (s) => {
        setSession(d, s);
        onSaveSoon();
      }
    });
    return {
      ...team,
      help: dialog ? () => say("Training plan", "One team session runs every day until you change it. Up to six players can have an individual focus on top. Matches grow the 23, and the reserves grow the rest a little. Young players grow fastest; players over 30 slowly lose speed. Drills are optional.") : null,
      sections: void 0,
      tabs: [
        { id: "team", label: "Team", sections: team.sections },
        { id: "focus", label: `Focus (${focusCount(d)})`, sections: focusTab(d) },
        { id: "drills", label: "Drills", sections: drillsTab(d) }
      ]
    };
  }
  function reservesMenu() {
    const d = data();
    if (!d) return { title: "Reserves", std: "reserves", sections: [] };
    const sel = selectionOf(d);
    const in23 = /* @__PURE__ */ new Set([...Object.values(sel.roles ?? {}), ...sel.bench ?? []]);
    const rows = reservesOf(d).filter(({ p }) => !in23.has(p.id)).sort((a, b) => overall(b.p) - overall(a.p));
    const pressure = new Set((d.reserves?.year === d.date.year ? [d.reserves.lastPressure] : []).filter(Boolean));
    return {
      title: "Reserves",
      subtitle: `${rows.length} fit players outside the 23`,
      art: "prop_05",
      std: "reserves",
      help: dialog ? () => say("Reserves", `Every senior round, the fit players outside your 23 play in the reserves: ${MATCH_XP.reservesPct}% of a senior match's growth. A reserve rated well above the weakest of the 23 in their line pushes for selection.`) : null,
      sections: [
        { lines: rows.length ? rows.map(({ p, games }) => ({ text: `${pressure.has(p.id) ? "↑ " : ""}${p.name} · ${p.positions.join("/")} · ${p.age}`, right: `${overall(p)} · ${games} game${games === 1 ? "" : "s"}`, color: pressure.has(p.id) ? C.good : void 0 })) : [{ text: "Everyone fit is in the 23.", color: C.textMuted }] }
      ]
    };
  }
  return { menu, reservesMenu, state: st };
}
export {
  createDevelopment
};
