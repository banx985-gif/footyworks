import { THEME } from "../../../../core/Theme.js";
import { RECORDS_TEXT, ACH_REWARDS } from "../../data/achievements.js";
import { historyRows, recordRows, captainOf, setCaptain } from "../systems/achievements.js";
import { listOf, overall } from "../systems/squad.js";
import { careerOf } from "../systems/legacy.js";
import { money } from "../../data/finance.js";
import { moneyScale } from "../systems/finance.js";
import { gradeRun, canStartNg, ngCandidates } from "../systems/ngplus.js";
import { CATEGORIES, NG, NG_TEXT, ENDING } from "../../data/ngplus.js";
const C = THEME.color;
const ITEM_WORD = { rare: "Rare item", elite: "Elite item", legendary: "Legendary item" };
const rewardText = (d, a) => `${money(Math.round(ACH_REWARDS[a.size].credits * moneyScale(d) / 100) * 100)} Cr${ACH_REWARDS[a.size].item ? ` + ${ITEM_WORD[ACH_REWARDS[a.size].item]}` : ""}`;
function createRecords({ run, book, onSaveSoon = () => {
}, dialog = null, account = () => null, onNewGamePlus = null }) {
  const data = () => run()?.data ?? null;
  const st = { confirm: null, choosing: false, note: null, legacy: null };
  const say = (title, body) => dialog?.show({ title, body, buttons: [{ id: "ok", label: "OK" }] });
  function achTab(d) {
    const all = book.list();
    const got = all.filter((a) => a.unlocked);
    const sections = [{ lines: [{ text: `${got.length} of ${all.length} earned. They stay earned for every club you coach; each reward goes once, to the club that earns it.` }] }];
    const close = all.filter((a) => !a.unlocked && a.progress && a.progress.value > 0).sort((a, b) => b.progress.frac - a.progress.frac).slice(0, 6);
    if (close.length) sections.push({ title: "Closest", bars: close.map((a) => ({ label: a.name, value: a.progress.value, max: a.progress.target, text: `${a.progress.value} / ${a.progress.target}` })) });
    sections.push({
      title: `Earned (${got.length})`,
      lines: got.length ? got.map((a) => ({ text: `${a.name}: ${a.text}`, right: a.when ? `✓ Y${a.when.year}` : "✓", rightColor: C.good })) : [{ text: "None yet. Win a match for the first one.", color: C.textMuted }]
    });
    const left = all.filter((a) => !a.unlocked);
    if (left.length)
      sections.push({
        title: `To earn (${left.length})`,
        lines: left.map((a) => ({ text: `${a.name}: ${a.text}`, right: rewardText(d, a), color: C.textMuted }))
      });
    return sections;
  }
  function recordsTab(d) {
    const sections = [];
    if (st.note) sections.push({ lines: [{ text: st.note, color: C.actionDark }] });
    sections.push({ title: "Club records", lines: recordRows(d).map((r) => ({ text: r.label, right: r.value })) });
    const cap = captainOf(d);
    if (!st.choosing) {
      sections.push({ title: "Captain", buttons: [{ id: "rec:captain", label: cap ? `Captain: ${cap.name}` : "Choose a captain", sub: d.captain ? "Tap to choose another" : "Picked for you (most club games in the 23). Tap to choose.", onTap: () => Object.assign(st, { choosing: true, confirm: null, note: null }) }] });
    } else {
      const list = listOf(d).filter((p) => p.fit !== "retired").sort((a, b) => careerOf(b).games - careerOf(a).games || overall(b) - overall(a)).slice(0, 24);
      sections.push({
        title: "Choose the captain",
        columns: 2,
        buttons: [
          ...list.map((p) => {
            const sure = st.confirm === p.id;
            return {
              id: `rec:cap:${p.id}`,
              label: sure ? `Tap again: ${p.name}` : p.name,
              sub: `${p.positions[0]} · ${overall(p)} · ${careerOf(p).games} games`,
              accent: sure ? C.good : void 0,
              onTap: () => {
                if (!sure) return void (st.confirm = p.id);
                const r = setCaptain(d, p.id);
                if (!r.ok) return say("Not now", r.why);
                onSaveSoon();
                Object.assign(st, { choosing: false, confirm: null, note: `${p.name} is the captain.` });
              }
            };
          }),
          { id: "rec:cap:back", label: "Keep the captain", onTap: () => Object.assign(st, { choosing: false, confirm: null }) }
        ]
      });
    }
    return sections;
  }
  function historyTab(d) {
    const rows = historyRows(d);
    return [
      {
        title: "Seasons",
        lines: rows.length ? rows.map((r) => ({ text: `Year ${r.year} · ${r.league} · ${r.record}${r.ladder ? ` · ${r.ladder} on the ladder` : ""}${r.bestAndFairest ? ` · B&F ${r.bestAndFairest}` : ""}`, right: r.finish, rightColor: r.finish === "Premiers" ? C.good : void 0 })) : [{ text: "The first season is still to be played.", color: C.textMuted }]
      }
    ];
  }
  function verdictTab(d) {
    const sections = [];
    const g = d.grade;
    const ng = d.ngPlus ?? 0;
    const tokens = account()?.prestigeTokens ?? 0;
    if (d.trueEnding) sections.push({ title: "The true ending", lines: [{ text: NG_TEXT.trueEnding, color: C.good }] });
    if (g) {
      sections.push({
        title: `Year ${g.year} verdict: ${g.grade}`,
        lines: [
          ...CATEGORIES.map((c) => ({ text: c.name, right: `${g.scores[c.id]}`, color: g.scores[c.id] >= 75 ? C.good : void 0 })),
          ...g.bonus ? [{ text: "Twenty-Five Years secret", right: `+${g.bonus}`, color: C.good }] : [],
          { text: `Total (C under 45 · B · A 60+ · S 75+ · S+ 88+)`, right: `${g.total} → ${g.grade}`, color: C.actionDark },
          { text: `Prestige Tokens: ${g.tokens} from this verdict · ${tokens} on the account`, color: C.textMuted },
          { text: NG_TEXT.postgame, color: C.textMuted }
        ]
      });
    } else {
      const live = gradeRun(d);
      sections.push({
        title: `So far (Year ${d.date.year} of ${ENDING.year})`,
        lines: [{ text: NG_TEXT.none, color: C.textMuted }, ...CATEGORIES.map((c) => ({ text: `${c.name}: ${c.line}`, right: `${live.scores[c.id]}` })), { text: "If the verdict were today", right: `${live.total} → ${live.grade}`, color: C.actionDark }]
      });
    }
    const past = d.records?.pastRuns ?? [];
    if (ng || past.length) sections.push({ title: `New Game+ ${ng}`, lines: past.length ? past.map((p) => ({ text: `${p.club} (${p.ngPlus ? `NG+${p.ngPlus}` : "first run"}) · ${p.years} years · ${p.premierships} flag${p.premierships === 1 ? "" : "s"}`, right: p.grade ?? "—" })) : [{ text: "The first run of this lineage." }] });
    const can = canStartNg(d);
    if (!can.ok) {
      sections.push({ title: "New Game+", lines: [{ text: ng >= NG.max ? NG_TEXT.maxed : NG_TEXT.notYet, color: C.textMuted }] });
      return sections;
    }
    const n = can.next;
    sections.push({ title: `New Game+ ${n}: what carries over`, lines: NG_TEXT.carry(n).map((t) => ({ text: t })) });
    const hall = ngCandidates(d);
    if (n >= NG.legacyFrom && hall.length) {
      const pick = st.legacy ?? hall[0].id;
      sections.push({
        title: "The Legacy Prospect",
        columns: 2,
        buttons: hall.slice(0, 8).map((m) => ({ id: `rec:ng:legacy:${m.id}`, label: m.name, sub: `${m.positions?.[0] ?? ""} · ${m.games} games${pick === m.id ? " · chosen" : ""}`, accent: pick === m.id ? C.good : void 0, onTap: () => void (st.legacy = m.id) }))
      });
    } else if (n >= NG.legacyFrom) sections.push({ lines: [{ text: "No Hall of Famers yet: the new club starts without a Legacy Prospect.", color: C.textMuted }] });
    sections.push({
      buttons: [{ id: "rec:ng:start", label: `${NG_TEXT.start} ${n}`, sub: NG_TEXT.startSub(n), accent: C.good, onTap: () => onNewGamePlus ? onNewGamePlus({ legacyId: st.legacy ?? hall[0]?.id ?? null }) : say("New Game+", "Not available here.") }],
      columns: 1
    });
    return sections;
  }
  function menu() {
    const d = data();
    if (!d) return { title: RECORDS_TEXT.title, std: "records", sections: [] };
    const n = book.count;
    return {
      title: RECORDS_TEXT.title,
      subtitle: `${n} of 40 achievements · ${(d.records?.premiershipYears ?? []).length} premiership${(d.records?.premiershipYears ?? []).length === 1 ? "" : "s"}`,
      art: "prop_13",
      std: "records",
      help: dialog ? () => say(RECORDS_TEXT.title, RECORDS_TEXT.help) : null,
      tabs: [
        { id: "ach", label: `Achievements`, sections: achTab(d) },
        { id: "records", label: "Records", sections: recordsTab(d) },
        { id: "history", label: "History", sections: historyTab(d) },
        { id: "verdict", label: NG_TEXT.tab, sections: verdictTab(d) }
        // Milestone 28
      ]
    };
  }
  return { menu, state: st };
}
export {
  createRecords
};
