import { THEME } from "../../../../core/Theme.js";
import { FACILITIES, FACILITY_RULES } from "../../data/facilities.js";
import { money } from "../../data/finance.js";
import { facilityRows, upgradeOf, upgradeFacility, sellFacility, canSell, refundOf, effectText, itemOf } from "../systems/facilities.js";
import { facilityById } from "../../data/facilities.js";
const C = THEME.color;
function createFacilities({ run, onSaveSoon = () => {
}, dialog = null, bus = null, sheet = null, openStation = () => {
} }) {
  const data = () => run()?.data ?? null;
  const st = { sell: null, note: null };
  const say = (title, body) => dialog?.show({ title, body, buttons: [{ id: "ok", label: "OK" }] });
  const place = (id, move = false) => {
    sheet?.close();
    bus?.emit("grounds:place", { id, move });
  };
  function menu() {
    const d = data();
    if (!d) return { title: "Build & upgrade", std: "build", sections: [] };
    const rows = facilityRows(d);
    const built = rows.filter((r) => r.state === "built");
    const open = rows.filter((r) => r.state === "open");
    const later = rows.filter((r) => r.state === "locked" || r.state === "secret");
    const note2 = st.note ? [{ lines: [{ text: st.note, color: C.actionDark }] }] : [];
    return {
      title: "Build & upgrade",
      subtitle: `${built.length} of ${FACILITIES.length} built · Club Rank ${d.rank ?? "E"}`,
      art: "ui_footy_24",
      std: "build",
      help: dialog ? () => say("Build & upgrade", `Build a facility, then place it on the grounds: it must leave a way through to everything from the front gate. Each one can go to level ${FACILITY_RULES.maxLevel} (level 2 ×${FACILITY_RULES.mult[1]}, level 3 ×${FACILITY_RULES.mult[2]} its effect); an upgrade takes a week or two and the facility keeps working meanwhile. Selling pays back half of what it cost, upgrades included. New facilities and more land come as the Club Rank grows. Building is on hold while the club is in Emergency Credit.`) : null,
      tabs: [
        {
          id: "yours",
          label: "Yours",
          sections: [
            ...note2,
            {
              title: "On the grounds",
              columns: 2,
              buttons: built.map((r) => ({
                id: `fac:open:${r.f.id}`,
                label: `${r.f.name} · Lv ${r.level}`,
                sub: `${effectText(r.f, r.level)}${r.up?.pending ? ` · level ${r.up.pending.to} on the way` : ""}`,
                onTap: () => openStation(r.f.id)
              }))
            }
          ]
        },
        {
          id: "build",
          label: "Build",
          sections: [
            ...note2,
            {
              title: open.length ? "Tap one, then place it on the grounds" : "Nothing new to build until the Club Rank grows",
              columns: 2,
              buttons: open.map((r) => ({
                id: `fac:build:${r.f.id}`,
                label: `${r.f.name} · ${money(r.f.cost)}`,
                sub: r.can ? `${r.f.w}×${r.f.h} · ${effectText(r.f, 1)}` : r.why,
                locked: !r.can,
                onTap: () => place(r.f.id)
              }))
            }
          ]
        },
        {
          id: "later",
          label: "Later",
          sections: [
            {
              lines: later.map((r) => ({ text: r.state === "secret" ? `${r.f.id} · ??? · a secret` : `${r.f.name} · ${money(r.f.cost)}`, right: r.state === "secret" ? "Locked" : `Rank ${r.f.unlock.rank}`, color: C.textMuted }))
            }
          ]
        }
      ]
    };
  }
  function upgradePart(id) {
    const d = data();
    const f = facilityById(id);
    if (!d || !f || !itemOf(d, id)) return null;
    const u = upgradeOf(d, id);
    const lv = u ? u.to - 1 : FACILITY_RULES.maxLevel;
    const lines = [`Level ${lv} of ${FACILITY_RULES.maxLevel} · ${effectText(f, lv)}`];
    if (u?.pending) lines.push({ text: `Level ${u.pending.to} on the way (Day ${dayOf(u.pending.doneDay)})`, color: C.actionDark });
    else if (u) lines.push({ text: `Level ${u.to}: ${effectText(f, u.to)}`, color: C.textMuted });
    if (st.note && st.noteFor === id) lines.push({ text: st.note, color: C.actionDark });
    const buttons = [];
    if (u && !u.pending)
      buttons.push({
        id: `fac:up:${id}`,
        label: `Upgrade to level ${u.to} · ${money(u.cost)}`,
        sub: `${u.days} days`,
        onTap: () => {
          const r = upgradeFacility(d, id);
          onSaveSoon();
          if (!r.ok) return say("Not now", r.why);
          note(id, `Upgrade started: level ${r.to} in ${r.days} days.`);
        }
      });
    buttons.push({ id: `fac:move:${id}`, label: "Move", sub: "Pick it up and place it again (free)", onTap: () => place(id, true) });
    if (canSell(d, id))
      buttons.push({
        id: `fac:sell:${id}`,
        label: st.sell === id ? `Tap again to sell for ${money(refundOf(d, id))}` : "Sell",
        sub: `Pays back ${money(refundOf(d, id))} (half its cost)`,
        accent: st.sell === id ? C.bad : void 0,
        onTap: () => {
          if (st.sell !== id) return void (st.sell = id);
          st.sell = null;
          const r = sellFacility(d, id);
          onSaveSoon();
          if (!r.ok) return say("Not now", r.why);
          sheet?.close();
          bus?.emit("season:result", { lines: [{ kind: "grounds", text: `${f.name} sold: +${money(r.refund)}.` }] });
        }
      });
    return { lines, buttons };
  }
  const dayOf = (abs) => (abs - 1) % 336 + 1;
  const note = (id, text) => Object.assign(st, { note: text, noteFor: id });
  return { menu, upgradePart, state: st };
}
export {
  createFacilities
};
