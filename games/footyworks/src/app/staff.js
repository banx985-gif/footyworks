import { THEME } from "../../../../core/Theme.js";
import { STAFF_ROLES, STAFF_RULES } from "../../data/staff.js";
import { faceOf } from "../../data/art.js";
import { money } from "../../data/finance.js";
import { staffRows, hire, wageOf, signingOf, levelOf } from "../systems/staff.js";
import { spend, moneyScale } from "../systems/finance.js";
const C = THEME.color;
const TIER = { standard: "Standard", rare: "Rare", elite: "Elite", legendary: "Legendary", secret: "Secret" };
function createStaff({ run, onSaveSoon = () => {
}, dialog = null }) {
  const data = () => run()?.data ?? null;
  const st = { confirm: null, note: null };
  const say = (title, body) => dialog?.show({ title, body, buttons: [{ id: "ok", label: "OK" }] });
  const effectLine = (s) => s.effect.live ? s.text : `${s.text} (works when ${s.effect.later} arrive)`;
  function roleTab(d, row) {
    const k = moneyScale(d);
    const h = row.hired;
    const next = STAFF_RULES.levelMatches[row.level];
    const sections = [
      {
        title: row.role.label,
        lines: h ? [
          { text: `${h.staff.name} · ${TIER[h.staff.tier]} · ${h.staff.trait}`, color: C.actionDark },
          { text: `Level ${row.level} of 3 · ${h.matches} match${h.matches === 1 ? "" : "es"}${next ? ` (level ${row.level + 1} at ${next})` : ""} · ${money(Math.round(wageOf(h.staff) * k))} a month` },
          { text: `${effectLine(h.staff)}${h.staff.effect.live && row.level > 1 ? ` · ×${STAFF_RULES.levelMult[row.level - 1]} at level ${row.level}` : ""}`, color: h.staff.effect.live ? C.good : C.textMuted }
        ] : [{ text: "Nobody in this role.", color: C.textMuted }]
      }
    ];
    if (st.note) sections.push({ lines: [{ text: st.note, color: C.actionDark }] });
    sections.push({
      title: "Hire instead",
      buttons: row.candidates.filter((c) => !c.hired).map(({ s, eligible, need }) => ({
        id: `staff:hire:${s.id}`,
        icon: s.art,
        iconCrop: faceOf(s.art),
        label: st.confirm === s.id ? `Tap again to hire ${s.name}` : s.name,
        sub: eligible ? `${TIER[s.tier]} · ${s.trait}: ${effectLine(s)} · ${money(Math.round(wageOf(s) * k))}/month, ${money(Math.round(signingOf(s) * k))} to sign` : `${TIER[s.tier]} · ${need}`,
        locked: !eligible,
        accent: st.confirm === s.id ? C.good : void 0,
        onTap: () => {
          if (st.confirm !== s.id) {
            st.confirm = s.id;
            st.note = null;
            return;
          }
          st.confirm = null;
          const r = hire(d, s.id, (fee, label) => spend(d, fee, label, "staff"), k);
          onSaveSoon();
          if (!r.ok) say("Not now", r.why);
          else st.note = `${s.name} starts today${r.left ? `; ${r.left} leaves` : ""}. Signing fee ${money(r.fee)}.`;
        }
      })),
      columns: 2
    });
    return sections;
  }
  function menu() {
    const d = data();
    if (!d) return { title: "Support staff", std: "staff", sections: [] };
    const rows = staffRows(d);
    const total = rows.reduce((t, r) => t + (r.hired ? wageOf(r.hired.staff) : 0), 0);
    return {
      title: "Support staff",
      subtitle: `Five roles · ${money(Math.round(total * moneyScale(d)))} a month`,
      art: "prop_06",
      std: "staff",
      help: dialog ? () => say("Support staff", `One person in each of five roles. Their effects work every day; the more senior matches they coach, the stronger they get (level 2 after ${STAFF_RULES.levelMatches[1]}, level 3 after ${STAFF_RULES.levelMatches[2]}). Hiring someone new costs two months of their wage, and the level starts again. Better staff come as the club climbs the leagues and the Club Rank.`) : null,
      tabs: rows.map((r) => ({ id: r.role.id, label: r.role.short, sections: roleTab(d, r) }))
    };
  }
  return { menu, state: st };
}
export {
  STAFF_ROLES,
  createStaff,
  levelOf
};
