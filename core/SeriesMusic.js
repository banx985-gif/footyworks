class SeriesMusic {
  constructor({ basePath = "", tracks = {}, moods = {}, createAudio = () => new Audio(), random = Math.random, fade = 3 } = {}) {
    this.basePath = basePath;
    this.tracks = tracks;
    this.moods = moods;
    this.createAudio = createAudio;
    this.random = random;
    this.fade = fade;
    this.mood = null;
    this.volume = 0.75;
    this.muted = false;
    this.away = false;
    this.unlocked = false;
    this.failed = /* @__PURE__ */ new Set();
    this.last = null;
    this.cur = null;
    this.out = [];
  }
  get current() {
    return this.cur?.id ?? null;
  }
  state() {
    return { mood: this.mood, current: this.current, fading: this.out.map((x) => x.id), playing: !!this.cur && !this.away && this.unlocked, volume: this.volume, muted: this.muted, away: this.away, failed: [...this.failed] };
  }
  // the tracks that fit the mood, without ones that failed to load
  _pool(mood = this.mood) {
    return (this.moods[mood] ?? []).filter((id) => this.tracks[id] && !this.failed.has(id));
  }
  _pick(avoid, lead = false) {
    const pool = this._pool();
    if (!pool.length) return null;
    if (lead && pool[0] !== avoid) return pool[0];
    const fresh = pool.filter((id) => id !== avoid);
    const list = fresh.length ? fresh : pool;
    return list[Math.min(list.length - 1, Math.floor(this.random() * list.length))];
  }
  setMood(mood) {
    if (mood === this.mood) return;
    this.mood = mood;
    if (this.cur && this._pool().includes(this.cur.id)) return;
    this._next(true);
  }
  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    if (!this.cur) this._next();
    else this._play(this.cur);
  }
  installUnlock(target = globalThis) {
    const go = () => {
      this.unlock();
      for (const ev of ["pointerdown", "touchend", "keydown"]) target?.removeEventListener?.(ev, go, true);
    };
    for (const ev of ["pointerdown", "touchend", "keydown"]) target?.addEventListener?.(ev, go, true);
  }
  installBackground(doc = globalThis.document) {
    doc?.addEventListener?.("visibilitychange", () => this.setAway(doc.visibilityState === "hidden"));
    doc?.addEventListener?.("pause", () => this.setAway(true));
    doc?.addEventListener?.("resume", () => this.setAway(false));
  }
  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    this._apply();
  }
  setMuted(on) {
    this.muted = !!on;
    this._apply();
    if (!this.muted && this.cur && this.unlocked && !this.away) this._play(this.cur);
  }
  setAway(on) {
    on = !!on;
    if (on === this.away) return;
    this.away = on;
    for (const t of [this.cur, ...this.out]) {
      if (!t) continue;
      if (on) this._pause(t);
      else {
        if (t === this.cur) t.gain = Math.min(t.gain, 0.2);
        if (t === this.cur) t.dir = 1;
        this._play(t);
      }
    }
    this._apply();
  }
  // Start the next fitting track (crossfading the current one out).
  _next(lead = false) {
    const id = this._pick(this.cur?.id ?? this.last, lead);
    if (this.cur) {
      this.cur.dir = -1;
      this.out.push(this.cur);
      this.last = this.cur.id;
      this.cur = null;
    }
    if (!id) return;
    let el = null;
    try {
      el = this.createAudio();
      el.preload = "auto";
      el.loop = false;
      el.src = this.basePath + this.tracks[id];
      el.volume = 0;
    } catch {
      el = null;
    }
    const t = { id, el, gain: 0, dir: 1 };
    this.cur = t;
    const fail = () => {
      if (this.failed.has(id)) return;
      this.failed.add(id);
      if (this.cur === t) {
        this.cur = null;
        this._next();
      }
    };
    if (!el) return void fail();
    el.addEventListener?.("error", fail);
    el.addEventListener?.("ended", () => {
      if (this.cur === t) this._next();
    });
    this._play(t);
  }
  _play(t) {
    if (!t?.el || !this.unlocked || this.away) return;
    try {
      const p = t.el.play?.();
      p?.catch?.(() => {
      });
    } catch {
    }
  }
  _pause(t) {
    try {
      t?.el?.pause?.();
    } catch {
    }
  }
  _apply() {
    const v = this.muted ? 0 : this.volume;
    for (const t of [this.cur, ...this.out]) if (t?.el) t.el.volume = Math.max(0, Math.min(1, v * t.gain));
  }
  update(dt) {
    if (!this.unlocked || this.away || !(dt > 0)) return;
    const step = dt / Math.max(0.01, this.fade);
    if (this.cur && this.cur.dir > 0) {
      this.cur.gain = Math.min(1, this.cur.gain + step);
      if (this.cur.gain >= 1) this.cur.dir = 0;
    }
    for (const t of this.out) t.gain = Math.max(0, t.gain - step);
    for (const t of this.out.filter((x) => x.gain <= 0)) {
      this._pause(t);
      if (t.el) t.el.src = "";
    }
    this.out = this.out.filter((x) => x.gain > 0);
    const el = this.cur?.el;
    if (el && Number.isFinite(el.duration) && el.duration > this.fade * 2 && el.duration - el.currentTime <= this.fade) this._next();
    else if (!this.cur && this.mood && this._pool().length) this._next();
    this._apply();
  }
}
export {
  SeriesMusic
};
