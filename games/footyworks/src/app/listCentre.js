import { THEME } from "../../../../core/Theme.js";
import { CONTRACT, CONTRACT_TEXT, TRADE, LIST_RULES } from "../../data/contracts.js";
import { PLAYER, clubById } from "../../data/leagues.js";
import { money } from "../../data/finance.js";
import { listOf, overall } from "../systems/squad.js";
import { capInfo, capOf } from "../systems/finance.js";
import { seasonOf } from "../systems/season.js";
import { contractsOf, expiringOf, talkOf, askOf, roleFor, resign, counter, letGo, delist, delistOpen, contractsOpen, freeAgentsOf, freeAgentAsk, signFreeAgent, nextYearWages, ensureContracts } from "../systems/contracts.js";
import { tradeOpen, assetsOf, judge, propose, tradesMade } from "../systems/trades.js";
import { NAMED_TIERS } from "../../data/named.js";
const C = THEME.color;
const ROLE_NAMES = Object.fromEntries(CONTRACT.roles.map((r) => [r.id, r.name]));
const yrs = (n) => `${n} yr${n === 1 ? "" : "s"}`;
function createListCentre({ run, onSaveSoon = () => {
}, dialog = null }) {
  const data = () => run()?.data ?? null;
  const st = { club: null, give: [], get: [], talk: null, delist: null, note: null };
  const say = (title, body) => dialog?.show({ title, body, buttons: [{ id: "ok", label: "OK" }] });
  const key = (a) => `${a.kind}:${a.id}`;
  const toggle = (arr, a) => {
    const i = arr.findIndex((x) => key(x) === key(a));
    if (i >= 0) arr.splice(i, 1);
    else if (arr.length < TRADE.maxAssets) arr.push({ kind: a.kind, id: a.id });
  };
  function tradesTab(d) {
    if (!tradeOpen(d)) return [{ lines: [{ text: `The trade window is Days ${TRADE.open}–${TRADE.close}.`, color: C.textMuted }, ...tradesMade(d).map((t) => ({ text: `Traded with ${clubById(t.club)?.name ?? t.club}` }))] }];
    if (!st.club) {
      const clubs = seasonOf(d).clubs.filter((c) => c !== PLAYER);
      return [
        { lines: [{ text: `Trades this window: ${tradesMade(d).length} of ${TRADE.maxPerWindow} · up to ${TRADE.maxAssets} each way`, color: C.textMuted }] },
        { title: "Trade with", buttons: clubs.map((c) => ({ id: `trade:club:${c}`, label: clubById(c).name, sub: clubById(c).short, onTap: () => Object.assign(st, { club: c, give: [], get: [] }) })), columns: 2 }
      ];
    }
    const j = judge(d, st.club, st.give, st.get);
    const mark = (arr, a) => arr.some((x) => key(x) === key(a)) ? "✓ " : "";
    const mine = assetsOf(d, PLAYER).sort((a, b) => b.value - a.value);
    const theirs = assetsOf(d, st.club).sort((a, b) => b.value - a.value).slice(0, 16);
    return [
      {
        lines: [
          { text: `With ${clubById(st.club).name}`, color: C.actionDark },
          { text: j.ok ? j.why : j.why, color: j.ok && j.yes ? C.good : C.bad, right: j.ok ? `${j.getValue} for ${j.giveValue}` : "" }
        ],
        buttons: [
          { id: "trade:propose", label: "Propose", accent: C.good, onTap: () => {
            const r = propose(d, st.club, st.give, st.get);
            if (r.done) {
              onSaveSoon();
              say("Trade done", `${r.arrivals.length ? `In: ${r.arrivals.map((p) => p.name).join(", ")}. ` : ""}${r.left.length ? `Out: ${r.left.join(", ")}.` : ""}`.trim() || "Picks swapped.");
              Object.assign(st, { club: null, give: [], get: [] });
            } else say("No deal", r.why);
          } },
          { id: "trade:back", label: "Another club", onTap: () => Object.assign(st, { club: null, give: [], get: [] }) }
        ],
        columns: 2
      },
      { title: `You give (${st.give.length}/${TRADE.maxAssets})`, buttons: mine.map((a) => ({ id: `trade:give:${a.kind}:${a.id}`, label: `${mark(st.give, a)}${a.label}`, sub: a.sub, onTap: () => toggle(st.give, a) })) },
      { title: `You get (${st.get.length}/${TRADE.maxAssets})`, buttons: theirs.map((a) => ({ id: `trade:get:${a.kind}:${a.id}`, label: `${mark(st.get, a)}${a.label}`, sub: a.sub, onTap: () => toggle(st.get, a) })) }
    ];
  }
  function talkView(d, p) {
    const t = talkOf(d, p.id);
    const role = roleFor(d, p);
    const maxYears = p.age >= 30 ? 2 : p.age >= 26 ? 3 : CONTRACT.maxYears;
    const lines = [
      { text: `${p.name} · ${p.positions.join("/")} · age ${p.age} · rating ${overall(p)}`, color: C.actionDark },
      { text: `Now ${money(p.salary ?? 0)} a year · promised role: ${ROLE_NAMES[role]}` },
      { text: t.offerPct < 100 ? `They came down ${100 - t.offerPct}%` : "Their ask", right: `${money(askOf(d, p, role, 1, t.offerPct))} a year`, color: C.good }
    ];
    if (t.state === "signed") lines.push({ text: `Signed: ${yrs(t.years)} at ${money(t.salary)} from next year`, color: C.good });
    if (t.state === "gone") lines.push({ text: "Leaving when Contracts close", color: C.bad });
    const open = t.state === "open";
    return [
      { lines },
      {
        title: open ? "Sign for" : void 0,
        buttons: [
          ...open ? Array.from({ length: maxYears }, (_, i) => i + 1).map((y) => ({ id: `re:sign:${p.id}:${y}`, label: yrs(y), sub: `${money(askOf(d, p, role, y, t.offerPct))} a year`, onTap: () => {
            const r = resign(d, p.id, y);
            onSaveSoon();
            if (!r.ok) say("Not now", r.why);
          } })) : [],
          ...open && t.counters > 0 ? [{ id: `re:counter:${p.id}`, label: `Counter −${CONTRACT.counterPct}%`, sub: `${t.counters} ${t.counters === 1 ? "try" : "tries"} left`, onTap: () => {
            const r = counter(d, p.id);
            onSaveSoon();
            st.note = r.took ? "They took it." : "They held firm.";
          } }] : [],
          ...open ? [{ id: `re:let:${p.id}`, label: "Let them go", onTap: () => {
            letGo(d, p.id);
            onSaveSoon();
          } }] : [],
          { id: "re:back", label: "Back to contracts", onTap: () => {
            st.talk = null;
            st.note = null;
          } }
        ],
        columns: 2
      },
      ...st.note ? [{ lines: [{ text: st.note, color: C.textMuted }] }] : []
    ];
  }
  function contractsTab(d) {
    const list = ensureContracts(d);
    if (st.talk) {
      const p = list.find((x) => x.id === st.talk);
      if (p) return talkView(d, p);
      st.talk = null;
    }
    const cap = capOf(d);
    const next = nextYearWages(d);
    const head = { lines: [{ text: `Next year's wages so far: ${money(next)} of the ${money(cap)} cap`, color: next > cap ? C.bad : C.good }] };
    if (!contractsOpen(d)) {
      return [head, { title: "Contracts (years left, this one too)", lines: [...list].sort((a, b) => a.contract.years - b.contract.years).map((p) => ({ text: `${p.name} · ${yrs(p.contract.years)}`, right: money(p.salary ?? 0) })) }, { lines: [{ text: "Contracts open on Day 232.", color: C.textMuted }] }];
    }
    const ending = expiringOf(d);
    const state = (p) => ({ open: "talk", signed: "✓ signed", gone: "leaving" })[talkOf(d, p.id).state];
    const c = contractsOf(d);
    return [
      head,
      { title: `Contracts ending (${ending.length})`, buttons: ending.map((p) => ({ id: `re:open:${p.id}`, label: p.name, sub: `${p.age} · ${overall(p)} · ${state(p)}`, onTap: () => {
        st.talk = p.id;
        st.note = null;
      } })), columns: 2 },
      ...c.retired.length ? [{ title: "Retired", lines: c.retired.map((r) => ({ text: `${r.name} (${r.age})` })) }] : []
    ];
  }
  function listTab(d) {
    const list = ensureContracts(d);
    const i = capInfo(d);
    const open = delistOpen(d);
    const rows = [...list].sort((a, b) => (b.salary ?? 0) - (a.salary ?? 0));
    return [
      { lines: [{ text: `${list.length} players (${LIST_RULES.min}–${LIST_RULES.max}) · wages ${money(i.total)} of ${money(i.cap)}`, color: i.over ? C.bad : C.good }, ...open ? [] : [{ text: "Delisting is open on Days 197–252.", color: C.textMuted }]] },
      open ? { buttons: rows.map((p) => ({ id: `delist:${p.id}`, label: st.delist === p.id ? `Tap again: delist ${p.name}` : p.name, sub: `${money(p.salary ?? 0)} · ${yrs(p.contract.years)} · ${p.age} · ${overall(p)}`, accent: st.delist === p.id ? C.bad : void 0, locked: p.founder || void 0, onTap: () => {
        if (p.founder) return;
        if (st.delist !== p.id) return void (st.delist = p.id);
        st.delist = null;
        const r = delist(d, p.id);
        onSaveSoon();
        if (!r.ok) say("Not now", r.why);
      } })) } : { lines: rows.map((p) => ({ text: `${p.name} · ${yrs(p.contract.years)} · ${p.age}`, right: money(p.salary ?? 0) })) }
    ];
  }
  function freeTab(d) {
    if (!contractsOpen(d)) return [{ lines: [{ text: "Free agents sign in Days 232–252.", color: C.textMuted }] }];
    const fa = freeAgentsOf(d);
    if (!fa.length) return [{ lines: [{ text: "No free agents left.", color: C.textMuted }] }];
    return [{ title: "Free agents (two years)", buttons: fa.map((p) => ({ id: `fa:sign:${p.id}`, label: p.name, sub: `${p.named ? `Named ${NAMED_TIERS[p.tier]?.label ?? ""} · ` : ""}${p.positions.join("/")} · ${p.age} · ${overall(p)} · ${money(freeAgentAsk(d, p))}`, onTap: () => {
      const r = signFreeAgent(d, p.id);
      onSaveSoon();
      if (!r.ok) say("Not now", r.why);
    } })) }];
  }
  function menu() {
    const d = data();
    if (!d) return { title: "Contracts & trades", std: "contracts", sections: [] };
    const label = (t, n) => n ? `${t} (${n})` : t;
    return {
      title: "Contracts & trades",
      subtitle: tradeOpen(d) ? "The trade window is open" : contractsOpen(d) ? "Contracts are open" : CONTRACT_TEXT.closed,
      art: "ui_footy_14",
      std: "contracts",
      help: dialog ? () => say("Contracts & trades", CONTRACT_TEXT.help) : null,
      tabs: [
        { id: "trades", label: "Trades", sections: tradesTab(d) },
        { id: "contracts", label: label("Contracts", contractsOpen(d) ? expiringOf(d).filter((p) => talkOf(d, p.id).state === "open").length : 0), sections: contractsTab(d) },
        { id: "list", label: "List", sections: listTab(d) },
        { id: "free", label: "Free agents", sections: freeTab(d) }
      ]
    };
  }
  return { menu, state: st };
}
export {
  createListCentre
};
