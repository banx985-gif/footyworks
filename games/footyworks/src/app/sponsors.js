import { THEME } from "../../../../core/Theme.js";
import { SPONSOR_RULES, GOALS } from "../../data/sponsors.js";
import { groupById } from "../../data/items.js";
import { money } from "../../data/finance.js";
import { sponsorRows, sponsorsOf, slotsOf, sign, goalLine } from "../systems/sponsors.js";
import { CEO_BANX } from "../../data/gods.js";
const C = THEME.color;
const perkLine = (s) => s.line ? s.line : "";
const perkOnly = (s) => s.perk ? s.line : "";
const fmt = (n) => Math.round(n).toLocaleString("en-AU");
function createSponsors({ run, onSaveSoon = () => {
}, dialog = null }) {
  const data = () => run()?.data ?? null;
  const st = { confirm: null, note: null };
  const say = (title, body) => dialog?.show({ title, body, buttons: [{ id: "ok", label: "OK" }] });
  function menu() {
    const d = data();
    if (!d) return { title: "Sponsors", std: "sponsors", sections: [] };
    const rows = sponsorRows(d);
    const S = sponsorsOf(d);
    const slots = slotsOf(d);
    const sections = [];
    if (st.note) sections.push({ lines: [{ text: st.note, color: C.actionDark }] });
    if (d.ceo) sections.push({ lines: [{ text: `CEO Banx, club president: ${CEO_BANX.perk.name}, sponsor cash +${CEO_BANX.perk.sponsorPct}% (already in every fee and reward below).`, color: C.good }] });
    const deals = rows.filter((r) => r.deal);
    sections.push({
      title: `Deals this season (${deals.length} of ${slots})`,
      lines: deals.length ? deals.flatMap((r) => [
        { text: `${r.s.name}: ${goalLine(r.deal)}`, right: r.progress.met ? "Met ✓" : `${fmt(r.progress.n)} / ${fmt(r.progress.target)}`, color: r.progress.met ? C.good : C.actionDark },
        { text: `Reward on Day ${SPONSOR_RULES.settleDay}: ${money(r.reward)} and ${SPONSOR_RULES.rewardItems} ${r.s.items ? `${groupById(r.s.items).name.toLowerCase()} ` : ""}items. ${perkOnly(r.s)}`.trim(), color: C.textMuted }
      ]) : [{ text: "No sponsor deal yet. Sign an offer below.", color: C.textMuted }]
    });
    const offers = rows.filter((r) => r.offer);
    const day = d.date?.day ?? 1;
    sections.push(
      offers.length ? {
        title: "Offers this year",
        columns: 1,
        buttons: offers.map((r) => ({
          id: `sponsors:sign:${r.s.id}`,
          icon: `sponsor_${r.s.id.toLowerCase()}`,
          label: st.confirm === r.s.id ? `Tap again to sign ${r.s.name}` : `${r.s.name} (${r.s.tier})`,
          sub: `${money(r.fee)} now. Goal: ${goalLine(r.offer)} → ${money(r.reward)} + items. ${perkLine(r.s)}`,
          locked: deals.length >= slots ? `All ${slots} deal slot${slots > 1 ? "s" : ""} used (more at Club Rank ${slots === 1 ? "C" : "A"})` : null,
          accent: st.confirm === r.s.id ? C.good : void 0,
          onTap: () => {
            if (st.confirm !== r.s.id) {
              st.confirm = r.s.id;
              st.note = null;
              return;
            }
            st.confirm = null;
            const res = sign(d, r.s.id);
            onSaveSoon();
            if (!res.ok) return say("Not now", res.why);
            st.note = `${r.s.name} signed: ${money(res.fee)} paid in. Goal: ${goalLine(res.deal)}.`;
          }
        }))
      } : { title: "Offers this year", lines: [{ text: day >= SPONSOR_RULES.settleDay ? "The season is over: new offers come on Day 1." : "No offers waiting. New sponsors open with wins, Club Rank and the Premier League.", color: C.textMuted }] }
    );
    sections.push({
      title: "Every sponsor",
      lines: rows.map((r) => ({
        text: r.s.later || r.s.unlock.kind === "secret" && !r.open ? `${r.s.id} · ???` : `${r.s.name} · ${r.s.tier}`,
        // a secret sponsor stays ??? until its secret is found (Milestone 26)
        right: r.deal ? "Signed" : r.offer ? "Offer" : r.open ? "Open" : r.unlock,
        color: r.deal ? C.good : r.open ? void 0 : C.textMuted
      }))
    });
    const hist = (S.history ?? []).slice(-5).reverse();
    if (hist.length) sections.push({ title: "Past deals", lines: hist.map((h) => ({ text: `Year ${h.year}: ${rows.find((r) => r.s.id === h.id)?.s.name ?? h.id} · ${GOALS[h.goal]?.name ?? h.goal}`, right: h.met ? "Met" : "Missed", color: h.met ? C.good : C.bad })) });
    return {
      title: "Sponsors",
      subtitle: `${deals.length} of ${slots} deals · Year ${d.date?.year ?? 1}`,
      art: "ui_footy_15",
      std: "sponsors",
      help: dialog ? () => say("Sponsors", `Sponsors open as the club wins and climbs. On Day 1 each one offers a deal for the season with one goal. Signing pays its fee straight away. Meet the goal by Day ${SPONSOR_RULES.settleDay} for the reward: more money, items and Club Points. Miss it and the deal simply ends. Your Club Rank sets how many deals you can hold at once.`) : null,
      sections
    };
  }
  return { menu, state: st };
}
export {
  createSponsors
};
