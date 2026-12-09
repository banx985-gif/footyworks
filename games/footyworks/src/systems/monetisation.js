import { EntitlementService } from "../../../../core/EntitlementService.js";
import { AdService, NO_AD_PROVIDER } from "../../../../core/AdService.js";
import { CommerceService, NO_STORE_PROVIDER } from "../../../../core/CommerceService.js";
import { Rng } from "../../../../core/Rng.js";
import { SUPPORTER, SERVICES, PRODUCTS, TOKEN_SINKS, NEVER_FOR_TOKENS, NEVER_WORDS, REWARDED, AD_CAPS, STORE_MESSAGES, EARN } from "../../data/monetisation.js";
import { PALETTES, GUERNSEY_PATTERNS } from "../../data/setup.js";
import { refreshFreeAgents } from "./contracts.js";
import { rerollOffers } from "./sponsors.js";
const blank = () => ({ tokens: 0, earned: 0, ent: null, processed: [], ads: null, adsRun: null, firstWin: false, spent: {}, supporter: false, supporterGift: false, freeGuernsey: 0 });
function createMonetisation({ bus = null, now = () => Date.now(), account = () => ({}), run = () => null, provider = null, adProvider = null, enabled = SERVICES.enabled, busy = () => null } = {}) {
  const accObj = typeof account === "function" ? account : () => account;
  const acc = () => {
    const a = accObj() ?? {};
    const m = a.money ??= blank();
    for (const [k, v] of Object.entries(blank())) m[k] ??= v;
    return m;
  };
  const ent = new EntitlementService({ now, bus });
  const save = () => {
    acc().ent = ent.serialize();
    acc().processed = ent.serializeProcessed();
    acc().ads = ads.serializeAccount();
    acc().adsRun = ads.serializeRun();
  };
  const supporterOn = (gift) => {
    const a = acc();
    let changed = !a.supporter;
    a.supporter = true;
    if (!ent.removeAds) {
      ent.setRemoveAds(true);
      changed = true;
    }
    if (gift && !a.supporterGift) {
      a.supporterGift = true;
      a.freeGuernsey += 1;
      changed = true;
    }
    if (changed) bus?.emit("money:supporter", {});
    return changed;
  };
  const store = new CommerceService({
    provider: enabled ? provider ?? NO_STORE_PROVIDER : NO_STORE_PROVIDER,
    products: PRODUCTS,
    entitlements: ent,
    messages: STORE_MESSAGES,
    now,
    bus,
    grant: (product) => {
      if (product.supporter) supporterOn(true);
    },
    owned: (keys) => {
      if (keys.includes(SUPPORTER.key)) supporterOn(false);
    },
    commit: async () => {
      save();
      bus?.emit("money:change", {});
    }
  });
  const real = enabled ? adProvider ?? NO_AD_PROVIDER : NO_AD_PROVIDER;
  const wrapped = {
    id: real.id,
    available: (kind) => enabled && ent.removeAds ? true : !!real.available?.(kind),
    show: async (kind, id) => enabled && ent.removeAds ? { status: "completed" } : real.show(kind, id)
  };
  const ads = new AdService({ provider: wrapped, caps: AD_CAPS, placements: REWARDED, now, adFree: () => ent.removeAds, bus });
  function load() {
    ent.reset?.();
    ent.load?.(acc().ent ?? null);
    ent.loadProcessed?.(acc().processed ?? []);
    if (acc().supporter && !ent.removeAds) ent.setRemoveAds(true);
    ads.loadAccount(acc().ads ?? null);
    ads.loadRun(acc().adsRun ?? null);
  }
  load();
  const d = () => run()?.data ?? null;
  const latchWin = () => {
    if (!acc().firstWin && (d()?.records?.wins ?? 0) > 0) {
      acc().firstWin = true;
      save();
    }
    return acc().firstWin;
  };
  const adsAllowed = () => enabled && latchWin();
  const yearScope = () => d() ? `${d().seed}:${d().date?.year ?? 1}` : null;
  const scopeOf = (p) => p.limit.per === "realHours" ? null : yearScope();
  function tokenBlock(sink) {
    if (NEVER_FOR_TOKENS.includes(sink) || !Object.hasOwn(TOKEN_SINKS, sink)) return NEVER_WORDS;
    return null;
  }
  const costOf = (sink) => sink === "guernsey" && acc().freeGuernsey > 0 ? 0 : TOKEN_SINKS[sink]?.cost ?? null;
  function apply(sink, arg) {
    const o = d();
    if (!o) return { ok: false, why: "Open a club first." };
    const salt = new Rng(`${o.seed}:refresh:${sink}:${o.date?.year ?? 1}:${o.date?.day ?? 0}:${(acc().spent[sink] ?? 0) + 1}`).int(1, 1e6);
    if (sink === "freeAgents") {
      const r = refreshFreeAgents(o, salt);
      return r.ok ? { ok: true, say: `${r.n} new free agents are on the market (Team → Contracts & trades).` } : r;
    }
    if (sink === "sponsorGoals") {
      const n = rerollOffers(o, salt);
      return n ? { ok: true, say: `${n} sponsor offer${n === 1 ? "" : "s"} picked new goals.` } : { ok: false, why: "No ordinary sponsor offer is open right now." };
    }
    if (sink === "accent") {
      if (!arg || !PALETTES.some((x) => x.id === arg) || arg === o.club.accent) return { ok: false, why: "Pick a different colour." };
      o.club.accent = arg;
      return { ok: true, say: `New club colours: ${PALETTES.find((x) => x.id === arg).name}.` };
    }
    if (sink === "guernsey") {
      if (!arg || !GUERNSEY_PATTERNS.some((x) => x.id === arg) || arg === o.club.guernsey?.pattern) return { ok: false, why: "Pick a different pattern." };
      o.club.guernsey = { ...o.club.guernsey ?? {}, pattern: arg };
      return { ok: true, say: `New guernsey: ${GUERNSEY_PATTERNS.find((x) => x.id === arg).name}.` };
    }
    return { ok: false, why: NEVER_WORDS };
  }
  function spend(sink, arg = null) {
    if (!enabled) return { ok: false, why: "The Footy Store is switched off." };
    const why = tokenBlock(sink);
    if (why) return { ok: false, why };
    const cost = costOf(sink);
    if (acc().tokens < cost) return { ok: false, why: `It costs ${cost} Footy Tokens (you have ${acc().tokens}).` };
    const r = apply(sink, arg);
    if (!r.ok) return r;
    if (cost === 0 && sink === "guernsey") acc().freeGuernsey -= 1;
    else acc().tokens -= cost;
    acc().spent[sink] = (acc().spent[sink] ?? 0) + 1;
    save();
    bus?.emit("money:change", {});
    return r;
  }
  function placement(id) {
    const p = REWARDED.find((x) => x.id === id);
    if (!p) return { show: false, why: "unknown" };
    if (!enabled) return { show: false, why: "off" };
    if (!adsAllowed()) return { show: false, why: "After your first win." };
    const scope = scopeOf(p);
    const why = busy() ?? (p.reward.sink && !d() ? "Open a club first." : null) ?? ads.rewardBlock(id, scope);
    return { show: true, why, label: ent.removeAds ? p.label.replace("Watch an ad: ", "Free: ") : p.label };
  }
  async function watch(id) {
    const p = REWARDED.find((x) => x.id === id);
    if (!p || !adsAllowed() || busy()) return { ok: false, message: "Not available." };
    const r = await ads.rewarded(id, scopeOf(p), () => {
      if (p.reward.tokens) {
        acc().tokens += p.reward.tokens;
        acc().earned += p.reward.tokens;
        return { tokens: p.reward.tokens };
      }
      const a = apply(p.reward.sink);
      return a.ok ? a : false;
    });
    save();
    if (r.ok) bus?.emit("money:change", {});
    const message = r.ok ? r.reward?.tokens ? `+${r.reward.tokens} Footy Tokens.` : r.reward?.say : r.reason === "cancelled" ? "Closed early: no reward." : r.reason === "nothing to reward now" ? "Nothing to refresh right now: no ad used." : "No ad right now.";
    return { ok: r.ok, message };
  }
  function earnRank(n = 1) {
    if (!enabled || n <= 0) return 0;
    const t = EARN.rankUp * n;
    acc().tokens += t;
    acc().earned += t;
    save();
    bus?.emit("money:change", {});
    return t;
  }
  bus?.on?.("season:day", ({ events } = {}) => {
    const n = (events ?? []).filter((e) => e.kind === "rank").length;
    if (n) earnRank(n);
    latchWin();
  });
  bus?.on?.("season:result", () => latchWin());
  const off = (extra = {}) => ({ ok: false, status: "unavailable", message: STORE_MESSAGES.unavailable, ...extra });
  return {
    get enabled() {
      return enabled;
    },
    get tokens() {
      return acc().tokens;
    },
    get removeAds() {
      return ent.removeAds;
    },
    get supporter() {
      return !!acc().supporter;
    },
    get freeGuernsey() {
      return acc().freeGuernsey;
    },
    get storeLive() {
      return enabled && (provider ?? NO_STORE_PROVIDER) !== NO_STORE_PROVIDER;
    },
    owns: (key) => key === SUPPORTER.key ? !!acc().supporter : PRODUCTS[key]?.entitlement === "removeAds" ? ent.removeAds : false,
    adsAllowed,
    tokenBlock,
    costOf,
    spend,
    placement,
    watch,
    earnRank,
    buy: async (key) => enabled ? store.buy(key) : off(),
    restore: async () => enabled ? store.restore() : off(),
    loadProducts: async () => enabled ? store.loadProducts() : off({ products: [] }),
    price: (key) => store.price(key),
    save,
    load,
    store,
    ads,
    entitlements: ent
  };
}
export {
  createMonetisation
};
