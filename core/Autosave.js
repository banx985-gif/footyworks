class Autosave {
  constructor({ bus = null, triggers = [], save, stamp = () => null, running = () => false, intervalMs = 3e4, enabled = () => true }) {
    this.bus = bus;
    this.saveFn = save;
    this.stamp = stamp;
    this.running = running;
    this.intervalMs = intervalMs;
    this.enabled = enabled;
    this.elapsed = 0;
    this.lastStamp = null;
    this.pending = null;
    this.saving = null;
    this.again = false;
    this.stats = { saves: 0, skipped: 0, failed: 0, lastMs: 0, maxMs: 0, totalMs: 0, byReason: {} };
    for (const ev of triggers) bus?.on(ev, () => this.request(ev));
  }
  request(reason = "request") {
    if (!this.enabled()) return;
    if (this.pending) return;
    this.pending = reason;
    setTimeout(() => this.flush(), 0);
  }
  async flush() {
    const reason = this.pending ?? "flush";
    this.pending = null;
    if (this.saving) {
      this.again = true;
      this.againReason ??= reason;
      return this.saving;
    }
    const t0 = globalThis.performance?.now() ?? Date.now();
    this.saving = Promise.resolve().then(() => this.saveFn(reason)).then(() => {
      const ms = (globalThis.performance?.now() ?? Date.now()) - t0;
      const s = this.stats;
      s.saves++;
      s.lastMs = ms;
      s.maxMs = Math.max(s.maxMs, ms);
      s.totalMs += ms;
      s.byReason[reason] = (s.byReason[reason] ?? 0) + 1;
      this.elapsed = 0;
      this.lastStamp = this.stamp();
      this.bus?.emit("autosave:done", { reason, ms });
    }).catch((err) => {
      this.stats.failed++;
      this.bus?.emit("autosave:failed", { reason, error: err });
    }).finally(() => {
      this.saving = null;
      if (this.again) {
        this.again = false;
        this.pending = this.pending ?? this.againReason ?? "again";
        this.againReason = null;
        this.flush();
      }
    });
    return this.saving;
  }
  // Called every frame with real seconds.
  tick(dt) {
    if (!this.enabled() || !this.running()) return;
    this.elapsed += dt * 1e3;
    if (this.elapsed < this.intervalMs) return;
    this.elapsed = 0;
    if (this.stamp() === this.lastStamp) {
      this.stats.skipped++;
      return;
    }
    this.request("interval");
  }
  background() {
    if (!this.enabled()) return null;
    this.pending = this.pending ?? "background";
    return this.flush();
  }
  installBackground(win = globalThis.window, doc = globalThis.document) {
    doc?.addEventListener("visibilitychange", () => doc.visibilityState === "hidden" && this.background());
    win?.addEventListener("pagehide", () => this.background());
  }
}
export {
  Autosave
};
