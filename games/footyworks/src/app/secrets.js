import { THEME } from "../../../../core/Theme.js";
import { faceOf } from "../../data/art.js";
import { SECRETS_TEXT, REWARD_KINDS, SECRETS } from "../../data/secrets.js";
import { GODS, CEO_BANX, GODS_TEXT } from "../../data/gods.js";
import { listOf, overall } from "../systems/squad.js";
import { divineMult } from "../systems/gods.js";
const secretArt = (sec) => [...GODS, CEO_BANX].find((g) => g.secret === sec.id)?.art ?? (sec.id === "SEC-RIV-01" ? "extra_20" : null);
const C = THEME.color;
const rewardOf = (sec) => Object.keys(sec.reward).map((k) => {
  const def = REWARD_KINDS[k];
  return def ? def.text(sec.reward) + (def.live ? "" : ` (comes with ${def.later})`) : "";
}).filter(Boolean).join(" · ");
function createSecretsArchive({ run, book, dialog = null, onSaveSoon = () => {
} }) {
  const data = () => run()?.data ?? null;
  const st = { open: null, note: null };
  const say = (title, body) => dialog?.show({ title, body, buttons: [{ id: "ok", label: "OK" }] });
  function foundTab(all) {
    const got = all.filter((x) => x.found);
    if (!got.length) return [{ lines: [{ text: "None found yet. Clues turn up here as you get close to one.", color: C.textMuted }] }];
    return [
      {
        title: `Found (${got.length})`,
        buttons: got.map(({ sec, found }) => ({
          id: `sec:${sec.id}`,
          icon: secretArt(sec),
          iconCrop: secretArt(sec) && /portrait/.test(secretArt(sec)) ? faceOf(secretArt(sec)) : null,
          label: sec.name,
          sub: `${found.club ? `${found.club}, ` : ""}Year ${found.year}`,
          accent: st.open === sec.id ? C.good : void 0,
          onTap: () => Object.assign(st, { open: st.open === sec.id ? null : sec.id, note: null })
        }))
      },
      ...got.filter(({ sec }) => st.open === sec.id).map(({ sec }) => ({
        title: sec.name,
        lines: [...sec.conditions.map((c) => ({ text: c.text, right: "✓", rightColor: C.good })), { text: `Reward: ${rewardOf(sec)}`, color: C.actionDark }, ...st.note ? [{ text: st.note, color: C.good }] : []],
        // Milestone 27: the recurring cast can be invited to this club too
        buttons: book.canInvite?.(sec.id) ? [{ id: `sec:invite:${sec.id}`, label: `Invite ${sec.reward.ceo ? "CEO Banx" : sec.name.split(" — ")[0]} to this club`, sub: "Found by one of your clubs: they come here too", onTap: () => {
          const r = book.invite(sec.id);
          if (!r.ok) return say("Not now", r.why);
          onSaveSoon();
          st.note = r.lines?.[0]?.text ?? "They have arrived.";
        } }] : void 0
      }))
    ];
  }
  function cluesTab(all) {
    const clues = all.filter((x) => !x.found && x.stage > 0).sort((a, b) => b.stage - a.stage || (b.progress?.frac ?? 0) - (a.progress?.frac ?? 0));
    if (!clues.length) return [{ lines: [{ text: "No clues yet. Keep winning, building and recruiting: a rumour turns up when you are about a third of the way to a secret.", color: C.textMuted }] }];
    return [
      {
        title: `Clues (${clues.length})`,
        bars: clues.map(({ sec, stage, progress }) => ({ label: `${stage === 2 ? "Clearer clue" : "Rumour"}: ${sec.clues[stage - 1]}`, value: Math.round((progress?.frac ?? 0) * 100), max: 100, text: stage === 2 ? `${Math.round((progress?.frac ?? 0) * 100)}%` : "a third" }))
      }
    ];
  }
  function castTab(d) {
    const here = new Map(listOf(d).filter((p) => p.god).map((p) => [p.god, p]));
    const row = (who, sec, at, line) => {
      const found = book.isFound(sec);
      if (at) return { text: `${who}: ${line}`, right: "At the club", rightColor: C.good };
      if (found) return { text: `${who}: found by one of your clubs. Invite them from the Found tab.`, right: "Found", color: C.actionDark };
      return { text: "???: a secret", right: book.clueStage(sec) ? "A clue" : "", color: C.textMuted };
    };
    const m = divineMult(d);
    return [
      { lines: [{ text: GODS_TEXT.help, color: C.textMuted }] },
      { title: "CEO Banx", lines: [row("CEO Banx", CEO_BANX.secret, !!d.ceo, `${CEO_BANX.role}. ${CEO_BANX.perk.name}: ${CEO_BANX.perk.text}`)] },
      {
        title: `The Works Gods (${here.size} of 5 here)${m > 1 ? ` · Divine Pavilion ×${m}` : ""}`,
        lines: GODS.map((g) => row(`${g.name}, ${g.title}`, g.secret, here.has(g.id), `${g.role}, ${overall(here.get(g.id) ?? { ...g.stats, positions: g.positions })} overall. ${g.blessing.name}: ${g.blessing.text}`))
      }
    ];
  }
  function menu() {
    const d = data();
    const all = d ? book.list() : [];
    const found = all.filter((x) => x.found).length;
    const hidden = all.filter((x) => !x.found && !x.stage).length;
    return {
      title: SECRETS_TEXT.title,
      subtitle: `${found} of ${SECRETS.length} found · ${hidden} still hidden`,
      art: "ui_footy_20",
      std: "secrets",
      help: dialog ? () => say(SECRETS_TEXT.title, SECRETS_TEXT.help) : null,
      tabs: d ? [
        { id: "found", label: "Found", sections: foundTab(all) },
        { id: "clues", label: "Clues", sections: cluesTab(all) },
        { id: "cast", label: "Gods & CEO", sections: castTab(d) }
      ] : []
    };
  }
  return { menu, state: st };
}
export {
  createSecretsArchive
};
