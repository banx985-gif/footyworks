import { leagueById } from "../../data/leagues.js";
import { THEME } from "../../../../core/Theme.js";
import { TICKET_BANDS, MEMBERS, EMERGENCY, CAP_RULES, PAY_TALKS, FINANCE_TEXT, bandById, feeById, tierOf, money, moneyFull } from "../../data/finance.js";
import { listOf, overall } from "../systems/squad.js";
import { financeOf, balanceOf, capInfo, ceilingOf, rescueLine, totals, ledgerOf, talksOf, answerTalk, takeBack, setTicket, setFee, driveState, membershipDrive, gateFor, unsettledOf, feeOf } from "../systems/finance.js";
const C = THEME.color;
const KIND_NAMES = { start: "Starting cash", members: "Memberships", gate: "Gate", merch: "Canteen & merchandise", sponsors: "Sponsors", grants: "League grant", prize: "Prize money", rescue: "Rescue Committee", salaries: "Player salaries", staff: "Support staff", operations: "Running costs", medical: "Medical", travel: "Travel", marketing: "Membership drive", interest: "Interest", fines: "Fines", payouts: "Delisting payouts", items: "Items sold", abilities: "Ability coaching", carried: "Earlier" };
function createFinance({ run, onSaveSoon = () => {
}, dialog = null }) {
  const data = () => run()?.data ?? null;
  const done = (r) => {
    if (r?.ok !== false) onSaveSoon();
    else if (r?.why && dialog) dialog.show({ title: "Not now", body: r.why, buttons: [{ id: "ok", label: "OK" }] });
    return r;
  };
  function moneyTab(d) {
    const bal = balanceOf(d);
    const f = financeOf(d);
    const ceil = ceilingOf(d);
    const status = [{ text: "Cash", right: moneyFull(bal), color: bal < 0 ? C.bad : C.good }];
    if (bal < 0) {
      status.push({ text: `Emergency Credit: ${moneyFull(-bal)} of ${moneyFull(ceil)}`, color: C.bad });
      status.push({ text: `${EMERGENCY.interestPct}% interest each month · building and costly research on hold`, color: C.bad });
      if (bal < rescueLine(d)) status.push({ text: `Deeper than ${moneyFull(-rescueLine(d))} for ${f.debtDays} of ${EMERGENCY.rescueDays} days: then the Rescue Committee steps in`, color: C.bad });
    } else status.push({ text: `Emergency Credit if needed: up to ${moneyFull(ceil)} (${EMERGENCY.ceilingPct}% of the cap)`, color: C.textMuted });
    if (f.rescues.length) {
      const r = f.rescues[f.rescues.length - 1];
      status.push({ text: `Rescue Committee, Year ${r.year}: ${moneyFull(r.cleared)} cleared, −${EMERGENCY.reputationLossPct}% reputation${f.tightCapYear >= d.date.year ? `, Year ${f.tightCapYear} cap ${EMERGENCY.tighterCapPct}% tighter` : ""}`, color: C.actionDark });
    }
    const t = totals(d);
    const ins = Object.entries(t).filter(([k, v]) => v > 0 && k !== "start").sort((a, b) => b[1] - a[1]);
    const outs = Object.entries(t).filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]);
    const sum = (xs) => xs.reduce((s, [, v]) => s + v, 0);
    const net = sum(ins) + sum(outs);
    const recent = ledgerOf(d).slice(-8).reverse().map((l) => ({ text: l.reason, right: `${l.amount > 0 ? "+" : ""}${moneyFull(l.amount)}`, color: l.amount < 0 ? C.bad : C.good }));
    return [
      { title: "Cash", lines: status },
      { title: `Year ${d.date.year}: money in`, lines: ins.length ? [...ins.map(([k, v]) => ({ text: KIND_NAMES[k] ?? k, right: `+${moneyFull(v)}` })), { text: "Total in", right: `+${moneyFull(sum(ins))}`, color: C.good }] : [{ text: "Nothing yet", color: C.textMuted }] },
      { title: `Year ${d.date.year}: money out`, lines: outs.length ? [...outs.map(([k, v]) => ({ text: KIND_NAMES[k] ?? k, right: moneyFull(v) })), { text: "Total out", right: moneyFull(sum(outs)), color: C.bad }] : [{ text: "Nothing yet", color: C.textMuted }] },
      { lines: [{ text: "This year so far", right: `${net >= 0 ? "+" : ""}${moneyFull(net)}`, color: net >= 0 ? C.good : C.bad }, { text: "Salaries, staff and running costs are paid at each month end (every 28 days).", color: C.textMuted }] },
      { title: "Latest", lines: recent }
    ];
  }
  function capTab(d) {
    const f = financeOf(d);
    const i = capInfo(d);
    const reg = f.registered?.year === d.date.year ? f.registered : null;
    const status = [
      { text: `Salary cap (${leagueById(d.league ?? "country")?.name ?? "Country League"})`, right: moneyFull(i.cap) },
      // M18: any league
      { text: `Salaries (${listOf(d).length} players)`, right: moneyFull(i.total), color: i.over ? C.bad : void 0 },
      { text: i.over ? "Over the cap by" : "Room under the cap", right: moneyFull(Math.abs(i.room)), color: i.over ? C.bad : C.good },
      { text: `Injury relief pool (${CAP_RULES.reliefPct}%): for injury replacements`, right: moneyFull(i.relief), color: C.textMuted },
      reg ? { text: reg.ok ? `Registered for Year ${reg.year}${reg.undone?.length ? `: the board undid ${reg.undone.length} rise${reg.undone.length > 1 ? "s" : ""} (fine ${moneyFull(reg.fine)})` : " ✓"}` : "Not registered: over the cap", color: reg.ok ? reg.undone?.length ? C.actionDark : C.good : C.bad } : { text: `The list is registered against the cap on Day ${CAP_RULES.registerDay} (the day before Round 1). Over the cap, the board undoes pay rises and the league fines the club.`, color: C.actionDark }
    ];
    const sections = [{ title: "The cap", lines: status }];
    const talks = talksOf(d);
    if (talks.length) {
      const byId = (id) => listOf(d).find((p) => p.id === id);
      const asked = talks.reduce((t, a) => t + (a.state === "asked" ? a.to - a.from : 0), 0);
      const lines = [{ text: reg ? "Pay talks are over for this year." : PAY_TALKS.line, color: C.textMuted }];
      if (!reg && asked) lines.push({ text: `Yes to every open ask adds ${moneyFull(asked)}: room left ${moneyFull(i.room)}`, color: asked > i.room ? C.bad : C.actionDark });
      const buttons = [];
      for (const a of talks) {
        const p = byId(a.id);
        const head = `${p?.name ?? a.id} · ${p?.positions.join("/")} · ${p ? overall(p) : ""}`;
        const ask = `${moneyFull(a.from)} → ${moneyFull(a.to)} (+${moneyFull(a.to - a.from)})`;
        if (a.state === "asked" && !reg) {
          buttons.push({ id: `talk:yes:${a.id}`, label: `Yes: ${head}`, sub: ask, accent: C.good, onTap: () => done(answerTalk(d, a.id, true)) });
          buttons.push({ id: `talk:no:${a.id}`, label: `No: ${p?.name ?? a.id}`, sub: `Unsettled this season (−${PAY_TALKS.unsettledStat} every stat)`, accent: C.bad, onTap: () => done(answerTalk(d, a.id, false)) });
        } else if (a.state === "yes" && !reg) buttons.push({ id: `talk:back:${a.id}`, label: `Take back: ${head}`, sub: `Said yes: ${ask}. Taking it back unsettles the player`, onTap: () => done(takeBack(d, a.id)) });
        else lines.push({ text: `${head}: ${a.state === "yes" ? `yes, ${moneyFull(a.to)}` : a.state === "taken" ? "yes taken back (unsettled)" : "no (unsettled)"}`, color: a.state === "yes" ? C.good : C.textMuted });
      }
      sections.push({ title: "Pay talks", lines, buttons, columns: 1 });
    }
    const list = [...listOf(d)].sort((a, b) => (b.salary ?? 0) - (a.salary ?? 0));
    sections.push({ title: "Salaries", lines: list.map((p) => ({ text: `${p.founder ? "★ " : ""}${p.name} · ${p.positions.join("/")} · ${overall(p)}${unsettledOf(d, p) ? " · unsettled" : ""}`, right: moneyFull(p.salary ?? 0), color: unsettledOf(d, p) ? C.actionDark : void 0 })) });
    return sections;
  }
  function membersTab(d) {
    const f = financeOf(d);
    const tier = tierOf(f.members);
    const g = gateFor(d);
    const band = bandById(f.ticket);
    const fee = feeById(f.fee);
    const drive = driveState(d);
    return [
      {
        title: "Members",
        lines: [
          { text: `${f.members.toLocaleString("en-AU")} members`, right: tier.name, color: C.good },
          { text: tier.next ? `${(tier.next - f.members).toLocaleString("en-AU")} more for the next tier` : "Top tier", color: C.textMuted },
          { text: `Home crowd now about ${g.crowd.toLocaleString("en-AU")} × ${g.price}`, right: moneyFull(g.gate) },
          { text: "Members renew on Day 1 each year. Bigger membership means bigger home crowds.", color: C.textMuted }
        ]
      },
      { title: `Ticket price: ${band.label}`, lines: [{ text: band.line, color: C.textMuted }], buttons: TICKET_BANDS.map((b) => ({ id: `ticket:${b.id}`, label: `${b.label} · ${b.price}`, accent: b.id === f.ticket ? C.good : void 0, onTap: () => done(setTicket(d, b.id)) })), columns: 3 },
      { title: `Membership fee: ${fee.label}`, lines: [{ text: `${fee.line} Charged when members renew next year.`, color: C.textMuted }], buttons: MEMBERS.fees.map((x) => ({ id: `fee:${x.id}`, label: `${x.label} · ${feeOf(d, x.id)}`, accent: x.id === f.fee ? C.good : void 0, onTap: () => done(setFee(d, x.id)) })), columns: 3 },
      { title: "Membership drive", buttons: [{ id: "fin:drive", label: `Run a drive · ${moneyFull(drive.cost)}`, sub: drive.ok ? MEMBERS.drive.line : drive.why, locked: !drive.ok, onTap: () => done(membershipDrive(d)) }], columns: 1 }
    ];
  }
  function menu() {
    const d = data();
    if (!d) return { title: FINANCE_TEXT.title, sections: [] };
    const bal = balanceOf(d);
    const i = capInfo(d);
    return {
      title: FINANCE_TEXT.title,
      subtitle: `Cash ${moneyFull(bal)} · cap ${money(i.total)} of ${money(i.cap)}`,
      art: "ui_footy_15",
      std: "finance",
      accent: bal < 0 ? C.bad : void 0,
      help: dialog ? () => dialog.show({ title: FINANCE_TEXT.title, body: FINANCE_TEXT.help, buttons: [{ id: "ok", label: "OK" }] }) : null,
      tabs: [
        { id: "money", label: "Money", sections: moneyTab(d) },
        { id: "cap", label: talksOf(d).some((a) => a.state === "asked") && !(financeOf(d).registered?.year === d.date.year) ? "Cap (!)" : "Cap", sections: capTab(d) },
        { id: "members", label: "Members", sections: membersTab(d) }
      ]
    };
  }
  return { menu };
}
export {
  createFinance
};
