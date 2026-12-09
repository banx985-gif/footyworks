const GEOGRAPHY = { DISABLED: 0, EEA: 1, NOT_EEA: 2, US: 3, OTHER: 4 };
class GoogleConsent {
  constructor({ bridge, test = null, underAge = false } = {}) {
    this.bridge = bridge;
    this.test = test;
    this.underAge = underAge;
    this.last = null;
    this.log = [];
  }
  get supported() {
    return !!this.bridge?.plugin("AdMob")?.requestConsentInfo;
  }
  _note(text) {
    this.log.push({ at: Date.now(), text });
    if (this.log.length > 40) this.log.shift();
  }
  _info(r) {
    if (!r) return null;
    this.last = {
      status: r.status ?? "UNKNOWN",
      canRequestAds: !!r.canRequestAds,
      formAvailable: r.isConsentFormAvailable ?? this.last?.formAvailable ?? false,
      privacyOptions: r.privacyOptionsRequirementStatus === "REQUIRED"
    };
    this._note(`${this.last.status} canRequestAds=${this.last.canRequestAds} privacyOptions=${this.last.privacyOptions}`);
    return this.last;
  }
  // Google asks for this on every launch (the rules or the player's region may have changed).
  async check() {
    if (!this.supported) return null;
    const options = { tagForUnderAgeOfConsent: this.underAge };
    if (this.test) {
      options.debugGeography = GEOGRAPHY[this.test.geography] ?? GEOGRAPHY.DISABLED;
      options.testDeviceIdentifiers = this.test.devices ?? [];
    }
    const r = this._info(await this.bridge.call("AdMob", "requestConsentInfo", options));
    if (!r) this._note("check failed (offline or not set up)");
    return r;
  }
  applies(info = this.last) {
    return !!info && (info.status === "REQUIRED" || info.status === "OBTAINED" || info.privacyOptions);
  }
  async showForm() {
    if (!this.supported) return null;
    const r = await this.bridge.call("AdMob", "showConsentForm");
    if (!r) this._note("form failed");
    return this._info(r);
  }
  async showPrivacyOptions() {
    if (!this.supported) return null;
    const shown = await this.bridge.call("AdMob", "showPrivacyOptionsForm");
    if (shown === null) this._note("privacy options form failed");
    return this.check();
  }
}
export {
  GoogleConsent
};
