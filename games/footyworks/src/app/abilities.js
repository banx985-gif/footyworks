import { THEME } from "../../../../core/Theme.js";
import { ABILITIES, abilityById, TIER_NAMES, ABILITY_RULES as R } from "../../data/abilities.js";
import { abilitiesOf, heldOf, teachable, teach, sessionsLeft, teachCost, evolveNeed } from "../systems/abilities.js";
import { listOf, overall } from "../systems/squad.js";
import { money } from "../../data/finance.js";
const C = THEME.color;
const TIER_COLOUR = { standard: void 0, rare: C.progress, elite: C.actionDark, legendary: C.good, secret: C.good };
function createAbilities({ run, onSaveSoon = () => {
}, dialog = null }) {
  const data = () => run()?.data ?? null;
  const st = { confirm: null, note: null, player: null };
  const say = (title, body) => dialog?.show({ title, body, buttons: [{ id: "ok", label: "OK" }] });
  const nameOf = (id) => abilityById(id)?.name ?? id;
  function menu() {
    const d = data();
    if (!d) return { title: "Abilities", std: "abilities", sections: [] };
    const list = listOf(d);
    for (const p2 of list) abilitiesOf(d, p2);
    const sections = [];
    if (st.note) sections.push({ lines: [{ text: st.note, color: C.actionDark }] });
    const left = sessionsLeft(d);
    sections.push({ lines: [{ text: `Coaching sessions left this year: ${left} of ${R.teachPerYear}, ${money(teachCost(d))} each.`, color: left ? void 0 : C.textMuted }] });
    const p = st.player ? list.find((x) => x.id === st.player) : null;
    if (!p) {
      const open = list.filter((x) => x.ab.learned.length < R.learnedMax).sort((a, b) => overall(b) - overall(a));
      sections.push({
        title: "Teach a player",
        columns: 2,
        buttons: open.slice(0, 30).map((x) => ({ id: `ab:player:${x.id}`, label: x.name, sub: `${x.positions[0]} · ${overall(x)} · ${heldOf(x).length ? heldOf(x).map(nameOf).join(", ") : "none yet"}`, onTap: () => Object.assign(st, { player: x.id, confirm: null, note: null }) }))
      });
    } else {
      const std = ABILITIES.filter((a) => a.tier === "standard");
      sections.push({
        title: `Teach ${p.name}`,
        columns: 1,
        buttons: [
          ...std.map((a) => {
            const t = teachable(d, p, a.id);
            const sure = st.confirm === a.id;
            return {
              id: `ab:teach:${a.id}`,
              icon: `ability_${a.id.toLowerCase()}`,
              label: sure ? `Tap again: teach ${a.name} for ${money(t.cost)}` : a.name,
              sub: t.ok ? `${a.effect} · grows from ${a.stat.toUpperCase()}` : t.why,
              locked: !t.ok,
              accent: sure ? C.good : void 0,
              onTap: () => {
                if (!t.ok) return;
                if (!sure) return void (st.confirm = a.id);
                st.confirm = null;
                const r = teach(d, p.id, a.id);
                if (!r.ok) return say("Not now", r.why);
                onSaveSoon();
                st.note = `${p.name} learned ${a.name}.`;
                st.player = null;
              }
            };
          }),
          { id: "ab:back", label: "Choose another player", onTap: () => Object.assign(st, { player: null, confirm: null }) }
        ]
      });
    }
    const holders = list.filter((x) => heldOf(x).length).sort((a, b) => heldOf(b).length - heldOf(a).length || overall(b) - overall(a));
    sections.push({
      title: `Your players' abilities (${holders.length})`,
      lines: holders.length ? holders.map((x) => {
        const parts = [];
        if (x.ab.innate) parts.push(`${nameOf(x.ab.innate)} (trait)`);
        for (const l of x.ab.learned) {
          const need = evolveNeed(x, l);
          parts.push(need ? `${nameOf(l.id)} (${l.games}/${need.games} games to ${nameOf(need.next)})` : nameOf(l.id));
        }
        if (x.ab.signature) parts.push(`${nameOf(x.ab.signature)} (signature)`);
        return { text: `${x.name}: ${parts.join(" · ")}` };
      }) : [{ text: "Nobody yet. Teach one above.", color: C.textMuted }]
    });
    const heldAll = new Set(list.flatMap((x) => heldOf(x)));
    sections.push({
      title: `Ability book (${heldAll.size} of ${ABILITIES.length} at the club)`,
      lines: ABILITIES.map((a) => {
        const known = a.tier !== "secret" || heldAll.has(a.id);
        return { text: known ? `${a.name}: ${a.effect}` : "???: a secret ability", right: heldAll.has(a.id) ? `${TIER_NAMES[a.tier]} ✓` : TIER_NAMES[a.tier], color: TIER_COLOUR[a.tier] };
      })
    });
    return {
      title: "Abilities",
      subtitle: `${heldAll.size} at the club · ${left} session${left === 1 ? "" : "s"} left`,
      art: "ui_footy_04",
      std: "abilities",
      help: dialog ? () => say("Abilities", `Each player can hold one trait they arrive with, up to ${R.learnedMax} abilities you teach, and a signature if they're a named player. A taught ability grows with club games and a better stat: Standard, then Rare, then Elite. Abilities work in played matches and quick results. Two that do the same thing don't add up: only the stronger counts.`) : null,
      sections
    };
  }
  return { menu, state: st };
}
export {
  createAbilities
};
