class AdConsent {
  constructor({ key, storage = globalThis.localStorage, now = () => Date.now() } = {}) {
    this.key = key;
    this.storage = storage;
    this.now = now;
    this._value = null;
    try {
      this._value = JSON.parse(storage?.getItem(key) ?? "null");
    } catch {
      this._value = null;
    }
  }
  get answered() {
    return !!this._value?.at;
  }
  get value() {
    return { given: !!this._value?.given, personalised: !!this._value?.personalised, at: this._value?.at ?? null, source: this._value?.source ?? "game" };
  }
  set({ personalised = false, given = true, source = "game" } = {}) {
    this._value = { given: !!given, personalised: !!personalised, at: this.now(), source };
    try {
      this.storage?.setItem(this.key, JSON.stringify(this._value));
    } catch {
    }
    return this.value;
  }
}
export {
  AdConsent
};
