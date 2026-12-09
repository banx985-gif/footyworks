class Haptics {
  constructor({ enabled = () => true, nav = globalThis.navigator, vibrate = null } = {}) {
    this.enabled = enabled;
    this.nav = nav;
    this.vibrateFn = vibrate;
    this.count = 0;
    this.counts = { tick: 0, light: 0, medium: 0, strong: 0 };
  }
  _buzz(ms, level = null) {
    if (!this.enabled()) return false;
    this.count++;
    if (level) this.counts[level]++;
    try {
      if (this.vibrateFn) this.vibrateFn(ms);
      else this.nav?.vibrate?.(ms);
    } catch {
    }
    return true;
  }
  tick() {
    return this._buzz(8, "tick");
  }
  light() {
    return this._buzz(12, "light");
  }
  medium() {
    return this._buzz(28, "medium");
  }
  // A short pattern: buzz, pause, a longer buzz.
  strong() {
    return this._buzz([40, 50, 90], "strong");
  }
}
export {
  Haptics
};
