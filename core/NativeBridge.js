class NativeBridge {
  constructor({ win = globalThis.window } = {}) {
    this.win = win;
    const cap = win?.Capacitor;
    this.cap = cap ?? null;
    this.isNative = !!cap?.isNativePlatform?.();
    this.platform = this.isNative ? cap.getPlatform?.() ?? "android" : "web";
    this._plugins = /* @__PURE__ */ new Map();
    this._awake = null;
  }
  plugin(name) {
    if (!this.isNative) return null;
    if (this._plugins.has(name)) return this._plugins.get(name);
    let p = null;
    try {
      if (this.cap.isPluginAvailable?.(name) !== false) p = this.cap.registerPlugin?.(name) ?? this.cap.Plugins?.[name] ?? null;
    } catch {
      p = null;
    }
    this._plugins.set(name, p);
    return p;
  }
  // Call a plugin method; any failure (no plugin, not implemented, the phone said no) returns null.
  async call(name, method, options) {
    const p = this.plugin(name);
    if (!p?.[method]) return null;
    try {
      return await p[method](options) ?? {};
    } catch (err) {
      console.warn(`[NativeBridge] ${name}.${method}`, err?.message ?? err);
      return null;
    }
  }
  async listen(name, event, fn) {
    const p = this.plugin(name);
    if (!p?.addListener) return null;
    try {
      return await p.addListener(event, fn);
    } catch {
      return null;
    }
  }
  onBack(fn) {
    return this.listen("App", "backButton", () => fn());
  }
  onAppState(fn) {
    return this.listen("App", "appStateChange", (s) => fn(!!s?.isActive));
  }
  exitApp() {
    return this.call("App", "exitApp");
  }
  keepAwake(on) {
    if (!this.isNative || this._awake === !!on) return;
    this._awake = !!on;
    this.call("KeepAwake", on ? "keepAwake" : "allowSleep");
  }
  vibrate(ms) {
    if (!this.isNative) return false;
    if (Array.isArray(ms)) {
      let t = 0;
      ms.forEach((d, i) => {
        if (i % 2 === 0) setTimeout(() => this.call("Haptics", "vibrate", { duration: d }), t);
        t += d;
      });
      return true;
    }
    this.call("Haptics", "vibrate", { duration: ms });
    return true;
  }
  hideSplash() {
    return this.call("SplashScreen", "hide");
  }
  openUrl(url) {
    if (this.isNative) this.win.location.href = url;
    else this.win?.open?.(url, "_blank", "noopener");
  }
}
export {
  NativeBridge
};
