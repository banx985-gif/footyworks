import { THEME } from "../../../../core/Theme.js";
import { PLANS, PLAN_RULES, ANALYSIS_RULES, planById } from "../../data/plans.js";
import { cleanPlan } from "../../data/coach.js";
import { currentPlan, planOpen, planWhy, planStars, planMatches, nextStarIn, learnRate } from "../systems/plans.js";
import { eraOn, readPlans, offsetPct } from "../systems/analysis.js";
const C = THEME.color;
const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);
function analysisSection(d) {
  const A = ANALYSIS_RULES;
  const off = Math.round(offsetPct(d) * 10) / 10;
  if (!eraOn(d)) return { title: "Opposition analysis", lines: [{ text: `From Year ${A.startYear} (or a Premier League flag) the top four study your two most-used plans.`, color: C.textMuted }] };
  const reads = readPlans(d);
  const lines = [{ text: `The top four study your last ${A.window} matches. Read plans cost up to ${A.maxCounter}% execution against them.`, color: C.textMuted }];
  for (const r of reads) lines.push({ text: `Read: ${planById(r.id).name}`, right: `${r.uses} of last ${(d.planUse ?? []).length}`, color: C.bad });
  if (!reads.length) lines.push({ text: "No plan read yet.", color: C.good });
  lines.push({ text: off ? `Your analysis takes ${off}% off every counter.` : "Matchups, Adaptive Football and a Data Lab take the counter off.", color: off ? C.good : C.textMuted });
  return { title: "Opposition analysis", lines };
}
function createPlans({ run, onSaveSoon = () => {
}, dialog = null }) {
  const data = () => run()?.data ?? null;
  const st = { note: null };
  const say = (title, body) => dialog?.show({ title, body, buttons: [{ id: "ok", label: "OK" }] });
  function choose(d, id) {
    d.matchPlan = cleanPlan({ ...d.matchPlan ?? {}, plan: id, adv: id === currentPlan(d) ? d.matchPlan?.adv : "off" });
    st.note = `${planById(id).name} is the plan for the next match.`;
    onSaveSoon();
  }
  function planButton(d, g) {
    const open = planOpen(d, g.id);
    const s = planStars(d, g.id);
    const next = nextStarIn(d, g.id);
    const played = Math.floor(planMatches(d, g.id));
    const chosen = currentPlan(d) === g.id;
    const sub = open ? `${g.line} · ${played} match${played === 1 ? "" : "es"} · ${next == null ? "mastered" : `next star in ${next}`}` : planWhy(d, g.id);
    return {
      id: `plan:${g.id}`,
      icon: `gameplan_${g.id.toLowerCase()}`,
      label: `${chosen ? "✓ " : ""}${g.name}  ${stars(s)}`,
      sub,
      locked: !open,
      accent: chosen ? C.good : void 0,
      onTap: () => {
        if (!open) return say(g.name, `${planWhy(d, g.id)}. Develop → Research.`);
        if (!chosen) choose(d, g.id);
      }
    };
  }
  function menu() {
    const d = data();
    if (!d) return { title: "Game plans", std: "plans", sections: [] };
    const id = currentPlan(d);
    const g = planById(id);
    const s = planStars(d, id);
    const sections = [];
    const lines = [{ text: `${g.name}  ${stars(s)}`, color: C.actionDark }, { text: g.line, color: C.textMuted }];
    if (s < 1) lines.push({ text: `Below 1★ a plan works at ${Math.round(PLAN_RULES.unfamiliar * 100)}%: play matches with it to learn it.`, color: C.textMuted });
    sections.push({ title: "Plan for the next match", lines });
    if (st.note) sections.push({ lines: [{ text: st.note, color: C.actionDark }] });
    if (g.advanced) {
      const on = d.matchPlan?.adv === "on";
      sections.push({
        title: "Advanced instruction (5★)",
        buttons: [
          {
            id: "plan:adv",
            label: `${g.advanced.name}: ${s >= 5 ? on ? "On" : "Off" : "locked"}`,
            sub: s >= 5 ? `${g.advanced.line} Tap to turn ${on ? "off" : "on"}.` : `${g.advanced.line} Opens at 5★.`,
            locked: s < 5,
            accent: s >= 5 && on ? C.good : void 0,
            onTap: () => {
              if (s < 5) return;
              d.matchPlan = cleanPlan({ ...d.matchPlan ?? {}, plan: id, adv: on ? "off" : "on" });
              st.note = `${g.advanced.name} ${on ? "off" : "on"}.`;
              onSaveSoon();
            }
          }
        ]
      });
    }
    sections.push(analysisSection(d));
    sections.push({ title: "Game plans", columns: 1, buttons: PLANS.map((x) => planButton(d, x)) });
    const rate = Math.round((learnRate(d) - 1) * 100);
    return {
      title: "Game plans",
      subtitle: `${PLANS.filter((x) => planOpen(d, x.id)).length} of ${PLANS.length} open${rate ? ` · learning +${rate}%` : ""}`,
      art: "prop_14",
      std: "plans",
      help: dialog ? () => say(
        "Game plans",
        `Each plan changes how your side plays, its strength and its cost together. Research opens the plans. Every league or finals match played with a plan teaches it (a final counts twice; the Coach Office and the Head Coach make it faster): ${PLAN_RULES.starMatches.slice(1).join(", ")} matches for 1★ to 5★. Below 1★ a plan works at 80%. 2★: tighter shape, cleaner kicks. 3★: a little stronger. 4★: a switch to it in a match needs no settling in. 5★: its advanced instruction. In quick results each star is worth a little strength. Change the plan here or in a match (Coach → Game plan).`
      ) : null,
      sections
    };
  }
  return { menu, state: st };
}
export {
  createPlans
};
