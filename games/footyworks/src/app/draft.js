import { THEME } from "../../../../core/Theme.js";
import { DRAFT, DRAFT_TEXT } from "../../data/draft.js";
import { PLAYER, clubById } from "../../data/leagues.js";
import { positionById } from "../../data/positions.js";
import { listOf, overall } from "../systems/squad.js";
import { capInfo } from "../systems/finance.js";
import { money } from "../../data/finance.js";
import { draftOf, prospectsOf, scoutOf, picksOf, draftOrder, currentSlot, yourTurn, pickProspect, passPick, autoDraft, slotsOf, prospectById, sleeperOf } from "../systems/draft.js";
import { NAMED_TIERS } from "../../data/named.js";
const C = THEME.color;
const posText = (p) => p.positions.map((x) => positionById(x)?.id ?? x).join("/");
const tonight = (d) => listOf(d).filter((p) => p.drafted?.year === draftOf(d).year);
const ordinal = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
function createDraft({ run, onSaveSoon = () => {
}, onDone = () => {
}, dialog = null }) {
  const data = () => run()?.data ?? null;
  const nameOf = (club, d) => club === PLAYER ? d.club?.name ?? "You" : clubById(club)?.short ?? club;
  const board = (d, tappable, sleeper = sleeperOf(d)) => prospectsOf(d).map((p) => ({ p, s: scoutOf(d, p) })).sort((a, b) => b.s.mid - a.s.mid || a.p.age - b.p.age).map(({ p, s }) => ({
    id: `draft:pick:${p.id}`,
    label: p.name,
    sub: `${p.id === sleeper ? "Sleeper? · " : ""}${p.named ? `Named ${NAMED_TIERS[p.tier]?.label ?? ""} · ` : ""}${p.legacy ? `Legacy: family of ${p.legacy.of} · ` : ""}${posText(p)} · age ${p.age} · scouted ${s.lo}–${s.hi}`,
    // Milestone 13: named players say so
    onTap: () => {
      if (!tappable) return;
      const r = pickProspect(d, p.id);
      onSaveSoon();
      if (draftOf(d).done) onDone(tonight(d));
    }
  }));
  function nightMenu(d) {
    const slot = currentSlot(d);
    const mine = yourTurn(d);
    const made = draftOf(d).made;
    const ours = made.filter((m) => m.club === PLAYER && m.prospect).map((m) => prospectById(d, m.prospect)?.name);
    return {
      title: DRAFT_TEXT.night,
      subtitle: mine ? `Your pick: No. ${slot.no} (Round ${slot.round}) · ${prospectsOf(d).length} left` : "The draft is done",
      art: "event_card_03",
      std: "draft",
      accent: C.progress,
      help: dialog ? () => dialog.show({ title: "The draft", body: DRAFT_TEXT.help, buttons: [{ id: "ok", label: "OK" }] }) : null,
      sections: [
        {
          buttons: [
            { id: "draft:auto", label: "Auto-draft", sub: DRAFT_TEXT.autoLine, onTap: () => {
              autoDraft(d);
              onSaveSoon();
              onDone(tonight(d));
            } },
            { id: "draft:pass", label: "Pass", sub: DRAFT_TEXT.passLine, onTap: () => {
              passPick(d);
              onSaveSoon();
              if (draftOf(d).done) onDone(tonight(d));
            } }
          ],
          columns: 2
        },
        { title: "On the board (tap to draft)", buttons: board(d, mine) },
        {
          title: "Picks so far",
          lines: [
            ...mine ? [capLine(d, slot)] : [],
            ...ours.length ? [{ text: `Yours: ${ours.join(", ")}`, color: C.good }] : [],
            ...made.slice(-8).reverse().map((m) => ({ text: `No. ${m.no} ${nameOf(m.club, d)}`, right: m.prospect ? prospectById(d, m.prospect)?.name : "passed", color: m.club === PLAYER ? C.actionDark : void 0 }))
          ]
        }
      ]
    };
  }
  function capLine(d, slot) {
    const wage = DRAFT.rookieSalary[slot.round - 1];
    const room = capInfo(d).room;
    return room >= wage ? { text: `Rookie wage ${money(wage)} a year · cap room ${money(room)}`, color: C.textMuted } : { text: `Rookie wage ${money(wage)} but only ${money(Math.max(0, room))} cap room: Auto-draft passes this pick`, color: C.bad };
  }
  function picksTab(d) {
    const order = draftOrder(d);
    const at = (club, round) => (round - 1) * order.length + order.indexOf(club) + 1;
    const year = d.date.year;
    const lines = picksOf(d).map((a) => ({
      text: `Year ${a.year} · Round ${a.round}${a.original !== PLAYER ? ` (from ${nameOf(a.original, d)})` : ""}`,
      right: a.used ? "used" : a.year === year ? `about No. ${at(a.original, a.round)}` : "next year"
    }));
    return [
      { title: "Your picks", lines },
      { title: "Order as the ladder stands (worst first)", lines: order.map((c, i) => ({ text: `${ordinal(i + 1)} ${nameOf(c, d)}`, color: c === PLAYER ? C.actionDark : void 0 })) },
      { lines: [{ text: "Trading picks comes with Contracts & trades.", color: C.textMuted }] }
    ];
  }
  function draftedTab(d) {
    const dr = draftOf(d);
    const list = listOf(d);
    const ours = list.filter((p) => p.drafted).sort((a, b) => b.drafted.year - a.drafted.year || a.drafted.pick - b.drafted.pick);
    if (!ours.length) return [{ lines: [{ text: dr.done ? "No players drafted yet." : `Your first Draft Night is Day ${DRAFT.day}.`, color: C.textMuted }] }];
    return [{ title: "Drafted by the club", lines: ours.map((p) => ({ text: `${p.name} · ${posText(p)} · age ${p.age}`, right: `Year ${p.drafted.year} No. ${p.drafted.pick} · ${overall(p)}` })) }];
  }
  function menu() {
    const d = data();
    if (!d) return { title: "Draft", std: "draft", sections: [] };
    if (d.pending?.kind === "draft") return nightMenu(d);
    const dr = draftOf(d);
    return {
      title: "Draft",
      subtitle: dr.done ? `Year ${dr.year} draft done · next year's class arrives on Day 1` : `${prospectsOf(d).length} prospects · Draft Night Day ${DRAFT.day}`,
      art: "prop_11",
      std: "draft",
      help: dialog ? () => dialog.show({ title: "The draft", body: DRAFT_TEXT.help, buttons: [{ id: "ok", label: "OK" }] }) : null,
      tabs: [
        { id: "board", label: "Board", sections: dr.done ? [{ lines: [{ text: "This year's draft is done.", color: C.textMuted }] }] : [{ title: `Scouted ranges (±${scoutOf(d, prospectsOf(d)[0] ?? dr.pool[0]).width}: the Recruitment Desk)`, lines: board(d, false).map((b) => ({ text: b.label, right: b.sub })) }] },
        { id: "picks", label: "Picks", sections: picksTab(d) },
        { id: "drafted", label: "Drafted", sections: draftedTab(d) }
      ]
    };
  }
  return { menu };
}
export {
  createDraft
};
