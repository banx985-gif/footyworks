import { THEME } from "../../../../core/Theme.js";
import { ROLES } from "../../data/match.js";
import { ROLE_NAMES, FIT_TEXT, fitOf, SQUAD } from "../../data/positions.js";
import { listOf, selectionOf, validate, autoPick, moveTo, leaveOut, lockOf, overallFor, overall, byId, slotOf, available } from "../systems/squad.js";
import { DERIVED, derived, moraleOf, moraleNote } from "../systems/players.js";
const C = THEME.color;
const LINES = [
  { id: "def", title: "Defence" },
  { id: "mid", title: "Midfield & ruck" },
  { id: "fwd", title: "Forwards" }
];
function createSelection({ run, onSaveSoon = () => {
}, dialog = null }) {
  const st = { pick: null, player: null };
  const data = () => run()?.data ?? null;
  const where = (sel, id) => {
    const s = slotOf(sel, id);
    return !s ? "not picked" : s.startsWith("role:") ? ROLE_NAMES[s.slice(5)] : "bench";
  };
  function save(sel) {
    const d = data();
    if (!d) return;
    d.selection = sel;
    onSaveSoon();
  }
  function playerLine(p, roleId) {
    if (!p) return "Empty: tap to choose";
    if (!roleId) return `${p.name} · ${p.positions.join("/")} · ${overall(p)}`;
    const f = fitOf(p.positions, roleId);
    return `${p.name} · ${p.positions.join("/")} · ${overallFor(p, roleId)}${f.penalty ? ` (${FIT_TEXT[f.kind]} ${f.penalty})` : ""}`;
  }
  function teamSections(d, lock) {
    const list = listOf(d);
    const sel = selectionOf(d);
    const v = validate(list, sel);
    const status = [];
    status.push(v.ok ? { text: `Legal team: ${SQUAD.onField} on the oval + ${SQUAD.bench} on the bench ✓`, color: C.good } : { text: `Not legal yet: ${v.problems[0]}`, color: C.bad });
    for (const p of v.problems.slice(1, 4)) status.push({ text: p, color: C.bad });
    for (const w of v.warnings.slice(0, 3)) status.push({ text: w, color: C.actionDark });
    status.push({ text: lock.line, color: C.textMuted });
    const sections = [
      {
        title: "Your 23",
        lines: status,
        buttons: [{ id: "sel:auto", label: "Auto-pick the best 23", sub: "The coach picks the best fit for every spot", locked: lock.locked, onTap: () => save(autoPick(list)) }],
        columns: 1
      }
    ];
    for (const L of LINES) {
      const roles = ROLES.filter((r) => r.line === L.id);
      sections.push({
        title: L.title,
        columns: 2,
        buttons: roles.map((r) => {
          const p = byId(list, sel.roles[r.id]);
          const f = p ? fitOf(p.positions, r.id) : null;
          return { id: `slot:role:${r.id}`, label: ROLE_NAMES[r.id], sub: playerLine(p, r.id), locked: lock.locked, accent: !p ? C.bad : f.penalty <= -6 ? C.actionDark : void 0, onTap: () => st.pick = `role:${r.id}` };
        })
      });
    }
    const bench = [];
    for (let i = 0; i < SQUAD.bench; i++) {
      const p = byId(list, sel.bench[i]);
      bench.push({ id: `slot:bench:${i}`, label: `Interchange ${i + 1}`, sub: playerLine(p, null), locked: lock.locked, accent: !p ? C.bad : void 0, onTap: () => st.pick = `bench:${Math.min(i, sel.bench.length)}` });
    }
    sections.push({ title: "Interchange (5)", columns: 2, buttons: bench });
    const out = list.filter((p) => !slotOf(sel, p.id));
    sections.push({ title: `Not picked (${out.length})`, lines: out.map((p) => ({ text: `${p.name} · ${p.positions.join("/")}${available(p) ? "" : ` · ${p.fit}`}`, right: String(overall(p)), color: available(p) ? void 0 : C.textMuted })) });
    return sections;
  }
  function pickSections(d) {
    const list = listOf(d);
    const sel = selectionOf(d);
    const slot = st.pick;
    const roleId = slot.startsWith("role:") ? slot.slice(5) : null;
    const title = roleId ? ROLE_NAMES[roleId] : `Interchange ${Number(slot.slice(6)) + 1}`;
    const rate = (p) => roleId ? overallFor(p, roleId) : overall(p);
    const players = list.filter(available).sort((a, b) => rate(b) - rate(a));
    const cur = slot.startsWith("role:") ? sel.roles[roleId] : sel.bench[Number(slot.slice(6))];
    const buttons = players.map((p) => ({
      id: `pick:${p.id}`,
      label: `${p.name} · ${rate(p)}`,
      sub: `${p.positions.join("/")} · now: ${where(sel, p.id)}${roleId && fitOf(p.positions, roleId).penalty ? ` · ${FIT_TEXT[fitOf(p.positions, roleId).kind]}` : ""}`,
      accent: p.id === cur ? C.good : void 0,
      onTap: () => {
        save(moveTo(sel, slot, p.id));
        st.pick = null;
      }
    }));
    const extra = [{ id: "pick:cancel", label: "Back to the team", onTap: () => st.pick = null }];
    if (cur && !roleId) extra.unshift({ id: "pick:none", label: "Leave this spot empty", onTap: () => {
      save(leaveOut(sel, cur));
      st.pick = null;
    } });
    return [
      { title: `Who plays ${title}?`, lines: [{ text: roleId ? "Best fits first. A swap moves whoever is there now into the player’s old spot." : "Best players first.", color: C.textMuted }], buttons: extra, columns: 2 },
      { title: `Fit players (${players.length})`, buttons: players.length ? buttons : [], columns: 1 }
    ];
  }
  function listSection(d) {
    const list = listOf(d);
    const sel = selectionOf(d);
    if (st.player && byId(list, st.player)) return playerCard(d, byId(list, st.player), sel);
    return [
      {
        title: `Senior list (${list.length} of ${SQUAD.maxList})`,
        buttons: list.map((p) => ({
          id: `player:${p.id}`,
          label: `${p.founder ? "★ " : ""}${p.name} · ${overall(p)}`,
          sub: `${p.positions.join("/")} · age ${p.age} · ${where(sel, p.id)}${p.injury ? ` · injured ${Math.ceil(p.injury.days / 7)} wk` : ""}`,
          accent: p.injury ? C.bad : void 0,
          onTap: () => st.player = p.id
        })),
        columns: 2
      },
      { lines: [{ text: "Tap a player for their card. Rating: role-weighted in their main position (never a plain average).", color: C.textMuted }] }
    ];
  }
  function playerCard(d, p, sel) {
    const r = derived(p);
    const form = p.form ?? 0;
    return [
      {
        title: `${p.founder ? "★ " : ""}${p.name}`,
        lines: [
          { text: `${p.positions.map((x) => x).join(" / ")} · age ${p.age} · ${where(sel, p.id)}`, right: `Rating ${overall(p)}` },
          { text: `Form ${form > 0 ? "+" : ""}${form}`, right: `Morale ${moraleOf(p)} · ${moraleNote(p)}`, color: form > 2 ? C.good : form < -2 ? C.bad : void 0 },
          ...p.salary ? [{ text: "Salary", right: (p.salary ?? 0).toLocaleString("en-AU") }] : [],
          ...p.injury ? [{ text: `${p.injury.label} injury`, right: `${Math.ceil(p.injury.days / 7)} wk`, color: C.bad }] : [],
          ...p.unsettled === d.date.year ? [{ text: "Unsettled this season (pay talks)", color: C.actionDark }] : []
        ],
        buttons: [{ id: "player:back", label: "Back to the list", onTap: () => st.player = null }],
        columns: 1
      },
      { title: "Five core stats", lines: [["KICK", "kick"], ["HANDS", "hands"], ["CONTEST", "contest"], ["ATHLETIC", "athletic"], ["FOOTY IQ", "iq"]].map(([l, k]) => ({ text: l, right: String(p[k]) })) },
      { title: "Derived ratings", lines: DERIVED.map((x) => ({ text: x.label, right: String(r[x.id]) })) }
    ];
  }
  function menu() {
    const d = data();
    if (!d) return { title: "Selection", sections: [] };
    const lock = lockOf(d);
    if (lock.locked) st.pick = null;
    const v = validate(listOf(d), selectionOf(d));
    return {
      title: "Selection & positions",
      subtitle: v.ok ? "Your 23 is ready" : "Your 23 needs work",
      art: "ui_footy_12",
      std: "selection",
      help: dialog ? () => dialog.show({
        title: "Selection",
        body: `Pick 18 to start, one in each role, and ${SQUAD.bench} on the bench. Players in their main position play at their best; out of position costs points for that match. The bench comes on as players tire. Selection locks the day before a match.`,
        buttons: [{ id: "ok", label: "OK" }]
      }) : null,
      tabs: [
        { id: "team", label: "Team", sections: st.pick ? pickSections(d) : teamSections(d, lock) },
        { id: "list", label: "List", sections: listSection(d) }
      ]
    };
  }
  return {
    menu,
    get pick() {
      return st.pick;
    },
    set pick(v) {
      st.pick = v;
    },
    get player() {
      return st.player;
    },
    set player(v) {
      st.player = v;
    }
  };
}
export {
  createSelection
};
