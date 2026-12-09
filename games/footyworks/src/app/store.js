import { THEME } from "../../../../core/Theme.js";
import { TOKEN_SINKS, REWARDED, PRODUCTS, SUPPORTER, STORE_TEXT, FAKE_PRICES } from "../../data/monetisation.js";
import { PALETTES, GUERNSEY_PATTERNS, paletteById, patternById } from "../../data/setup.js";
const C = THEME.color;
function createStore({ money = () => null, consent = null, dialog = null, onSaveSoon = () => {
}, refresh = () => {
}, run = () => null }) {
  const st = { note: null, pick: null, busy: false };
  const say = (title, body) => dialog?.show({ title, body, buttons: [{ id: "ok", label: "OK" }] });
  const done = (r) => {
    st.note = r.ok ? r.say ?? r.message ?? "Done." : null;
    if (!r.ok) say("Not now", r.why ?? r.message ?? "Not now.");
    onSaveSoon();
    refresh();
  };
  function askConsent(then) {
    if (!dialog || !consent) return then();
    dialog.show({
      title: STORE_TEXT.consentTitle,
      body: STORE_TEXT.consentBody,
      buttons: [
        { id: "personal", label: STORE_TEXT.consentPersonal, onTap: () => (consent.set({ personalised: true }), then()) },
        { id: "general", label: STORE_TEXT.consentGeneral, onTap: () => (consent.set({ personalised: false }), then()) }
      ]
    });
  }
  async function watch(id) {
    const m = money();
    if (!m || st.busy) return;
    const go = async () => {
      st.busy = true;
      refresh();
      const r = await m.watch(id);
      st.busy = false;
      st.note = r.message;
      onSaveSoon();
      refresh();
    };
    if (consent && !consent.answered && !m.removeAds) askConsent(go);
    else await go();
  }
  async function buy(key) {
    const m = money();
    if (!m || st.busy) return;
    st.busy = true;
    refresh();
    const r = await m.buy(key);
    st.busy = false;
    st.note = r.message;
    refresh();
  }
  async function restore() {
    const m = money();
    if (!m || st.busy) return;
    st.busy = true;
    refresh();
    const r = await m.restore();
    st.busy = false;
    st.note = r.ok ? "Purchases restored." : r.message;
    refresh();
  }
  function menu() {
    const m = money();
    const d = run()?.data ?? null;
    const sections = [];
    const base = { title: STORE_TEXT.title, std: "store", art: "ui_footy_15", help: dialog ? () => say(STORE_TEXT.title, STORE_TEXT.help) : null };
    if (!m || !m.enabled) return { ...base, subtitle: "Switched off", sections: [{ lines: [{ text: STORE_TEXT.off, color: C.textMuted }] }] };
    if (st.note) sections.push({ lines: [{ text: st.note, color: C.actionDark }] });
    if (m.supporter) sections.push({ lines: [{ text: SUPPORTER.plaque, color: C.good }] });
    if (st.pick) {
      const list = st.pick === "accent" ? PALETTES : GUERNSEY_PATTERNS;
      const now = st.pick === "accent" ? d?.club.accent : d?.club.guernsey?.pattern;
      const cost = m.costOf(st.pick);
      sections.push({
        title: st.pick === "accent" ? `Pick new club colours (${cost} tokens)` : `Pick a guernsey pattern (${cost ? `${cost} tokens` : "free"})`,
        columns: 2,
        buttons: [
          ...list.map((x) => ({ id: `store:pick:${x.id}`, label: x.name, sub: x.id === now ? "Now" : "", accent: st.pick === "accent" ? x.hex : void 0, locked: x.id === now, onTap: () => {
            if (x.id === now) return;
            const r = m.spend(st.pick, x.id);
            st.pick = null;
            done(r);
          } })),
          { id: "store:pick:back", label: "Back", sub: "", onTap: () => void (st.pick = null) }
        ]
      });
      return { ...base, subtitle: `${m.tokens} Footy Tokens`, sections };
    }
    sections.push({
      title: `Footy Tokens: ${m.tokens}`,
      lines: [{ text: "Earned on the field: each Club Rank rise, and an optional ad. They buy only these:", color: C.textMuted }],
      columns: 1,
      buttons: Object.entries(TOKEN_SINKS).map(([k, s]) => {
        const cost = m.costOf(k);
        const label = k === "accent" ? `${s.name} · now ${paletteById(d?.club.accent).name}` : k === "guernsey" ? `${s.name} · now ${patternById(d?.club.guernsey?.pattern).name}` : s.name;
        return {
          id: `store:spend:${k}`,
          label,
          sub: `${cost ? `${cost} tokens` : "Free (Supporter gift)"} · ${s.line}`,
          locked: m.tokens < cost,
          onTap: () => {
            if (m.tokens < cost) return say("Not enough tokens", `It costs ${cost} Footy Tokens (you have ${m.tokens}). They come with each Club Rank rise.`);
            if (k === "accent" || k === "guernsey") return void (st.pick = k);
            done(m.spend(k));
          }
        };
      })
    });
    const adButtons = REWARDED.map((p) => ({ p, pl: m.placement(p.id) })).filter((x) => x.pl.show);
    if (!m.adsAllowed()) sections.push({ title: "Optional ads", lines: [{ text: STORE_TEXT.adsLater, color: C.textMuted }] });
    else if (adButtons.length)
      sections.push({
        title: m.removeAds ? "Rewards (no ads: thank you!)" : "Optional ads",
        columns: 1,
        buttons: adButtons.map(({ p, pl }) => ({
          id: `store:ad:${p.id}`,
          label: st.busy ? "One moment…" : pl.label,
          sub: pl.why ? pl.why === "limit reached" ? p.limit.per === "year" ? "Used this year." : "Used up for today: back tomorrow." : pl.why === "no ad available" ? "No ad right now." : pl.why : p.limit.per === "year" ? "Once a year, while contracts are open." : `Up to ${p.limit.count} a day.`,
          locked: !!pl.why || st.busy,
          onTap: () => {
            if (pl.why || st.busy) return;
            watch(p.id);
          }
        }))
      });
    const live = m.storeLive;
    sections.push({
      title: "One-time purchases",
      lines: live ? [] : [{ text: STORE_TEXT.noStore, color: C.textMuted }],
      columns: 1,
      buttons: [
        ...Object.entries(PRODUCTS).map(([k, p]) => {
          const owned = m.owns(k);
          const price = m.price(k) ?? FAKE_PRICES[k];
          return {
            id: `store:buy:${k}`,
            label: owned ? `${p.name} ✓` : `${p.name}${live && price ? ` · ${price}` : ""}`,
            sub: owned ? "Yours. Thank you!" : p.line,
            locked: owned || !live || st.busy,
            onTap: () => {
              if (owned || !live || st.busy) return;
              buy(k);
            }
          };
        }),
        ...live ? [{ id: "store:restore", label: "Restore purchases", sub: "Bought on another phone? Bring it back here.", onTap: () => restore() }] : []
      ]
    });
    if (consent?.answered)
      sections.push({
        title: "Ads & privacy",
        lines: [{ text: consent.value.personalised ? "Ads may be picked for you." : "General ads only.", color: C.textMuted }],
        columns: 1,
        buttons: [{ id: "store:privacy", label: "Change my ads choice", sub: "", onTap: () => askConsent(() => refresh()) }]
      });
    return { ...base, subtitle: `${m.tokens} Footy Tokens${m.removeAds ? " · No ads" : ""}`, sections };
  }
  return { menu, state: st };
}
export {
  createStore
};
