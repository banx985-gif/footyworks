const ADMOB_TEST_IDS = Object.freeze({
  appId: "ca-app-pub-3940256099942544~3347511713",
  // Google's sample AdMob app id (goes in the AndroidManifest)
  interstitial: "ca-app-pub-3940256099942544/1033173712",
  rewarded: "ca-app-pub-3940256099942544/5224354917"
});
const LOAD_TIMEOUT_MS = 2e4;
const SHOW_TIMEOUT_MS = 18e4;
const EV = {
  rewarded: { loaded: "onRewardedVideoAdLoaded", failedLoad: "onRewardedVideoAdFailedToLoad", failedShow: "onRewardedVideoAdFailedToShow", dismissed: "onRewardedVideoAdDismissed", reward: "onRewardedVideoAdReward" },
  interstitial: { loaded: "interstitialAdLoaded", failedLoad: "interstitialAdFailedToLoad", failedShow: "interstitialAdFailedToShow", dismissed: "interstitialAdDismissed" }
};
const METHOD = {
  rewarded: { prepare: "prepareRewardVideoAd", show: "showRewardVideoAd" },
  interstitial: { prepare: "prepareInterstitial", show: "showInterstitial" }
};
const withTimeout = (p, ms, value) => Promise.race([p, new Promise((r) => setTimeout(() => r(value), ms))]);
class AdMobProvider {
  constructor({ bridge, consent = () => ({ given: false, personalised: false }), ids = ADMOB_TEST_IDS, testing = true } = {}) {
    this.id = testing ? "admob-test" : "admob";
    this.bridge = bridge;
    this.consent = consent;
    this.ids = ids;
    this.testing = testing;
    this.ready = false;
    this.loaded = { rewarded: false, interstitial: false };
    this.loading = { rewarded: null, interstitial: null };
    this.log = [];
    this._waiters = [];
  }
  get plugin() {
    return this.bridge?.plugin("AdMob") ?? null;
  }
  _note(text) {
    this.log.push({ at: Date.now(), text });
    if (this.log.length > 40) this.log.shift();
  }
  async init() {
    if (this.ready || !this.plugin || !this.consent().given) return this.ready;
    const ok = await this.bridge.call("AdMob", "initialize", { initializeForTesting: this.testing, testingDevices: [] });
    if (ok === null) {
      this._note("initialize failed");
      return false;
    }
    for (const kind of Object.keys(EV)) {
      for (const [what, name] of Object.entries(EV[kind])) {
        this.bridge.listen("AdMob", name, (data) => this._event(kind, what, data));
      }
    }
    this.ready = true;
    this._note(`initialised (${this.id})`);
    this.preload("rewarded");
    this.preload("interstitial");
    return true;
  }
  _event(kind, what, data) {
    if (what === "loaded") this.loaded[kind] = true;
    if (what === "failedLoad") this.loaded[kind] = false;
    this._note(`${kind}: ${what}${data?.message ? ` (${data.message})` : ""}`);
    for (const w of [...this._waiters]) w(kind, what);
  }
  _wait(kind, whats, ms) {
    return withTimeout(
      new Promise((resolve) => {
        const w = (k, what) => {
          if (k !== kind || !whats.includes(what)) return;
          this._waiters = this._waiters.filter((x) => x !== w);
          resolve(what);
        };
        this._waiters.push(w);
      }),
      ms,
      "timeout"
    );
  }
  _options(kind) {
    return { adId: this.ids[kind], isTesting: this.testing, npa: !this.consent().personalised, immersiveMode: true };
  }
  // Load the next ad of this kind in the background (one at a time).
  preload(kind) {
    if (!this.ready || this.loaded[kind] || this.loading[kind]) return this.loading[kind];
    this.loading[kind] = (async () => {
      const r = await withTimeout(this.bridge.call("AdMob", METHOD[kind].prepare, this._options(kind)), LOAD_TIMEOUT_MS, null);
      this.loaded[kind] = r !== null;
      this.loading[kind] = null;
      return this.loaded[kind];
    })();
    return this.loading[kind];
  }
  // AdService asks this before an ad: the player said yes to ads and the ad service started. (A not-yet-loaded ad is
  // loaded at show time; if that fails the ad reports 'offline' and AdService gives nothing and counts nothing.)
  available() {
    return this.ready && !!this.consent().given;
  }
  async show(kind, placementId) {
    if (!this.available()) return { status: "offline" };
    if (!this.loaded[kind]) await this.preload(kind);
    if (!this.loaded[kind]) {
      this._note(`${kind} (${placementId}): no ad loaded`);
      return { status: "offline" };
    }
    this.loaded[kind] = false;
    let earned = false;
    const onReward = (k, what) => k === kind && what === "reward" && (earned = true);
    this._waiters.push(onReward);
    const end = this._wait(kind, ["dismissed", "failedShow"], SHOW_TIMEOUT_MS);
    this.bridge.call("AdMob", METHOD[kind].show).then((r) => {
      if (r === null) this._event(kind, "failedShow", null);
      else if (kind === "rewarded" && typeof r.amount === "number") earned = true;
    });
    const outcome = await end;
    await new Promise((r) => setTimeout(r, 50));
    this._waiters = this._waiters.filter((x) => x !== onReward);
    const status = outcome === "failedShow" ? "failed" : kind === "rewarded" ? earned ? "completed" : "cancelled" : outcome === "dismissed" ? "completed" : "failed";
    this._note(`${kind} (${placementId}): ${status}`);
    setTimeout(() => this.preload(kind), 1e3);
    return { status };
  }
}
export {
  ADMOB_TEST_IDS,
  AdMobProvider
};
