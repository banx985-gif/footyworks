class GuideSystem {
  constructor({ steps, bus, targetRect, screen, canShow = () => true, pause = () => false, resume = () => {
  }, applies = () => true }) {
    this.steps = steps;
    this.bus = bus;
    this.targetRect = targetRect;
    this.screen = screen;
    this.canShow = canShow;
    this.pause = pause;
    this.resume = resume;
    this.applies = applies;
    this.byId = Object.fromEntries(steps.map((s) => [s.id, s]));
    this.current = null;
    this.shownAt = 0;
    this._paused = false;
    this.reset();
    const events = /* @__PURE__ */ new Set();
    for (const s of steps) {
      if (s.trigger?.event) events.add(s.trigger.event);
      if (s.advance?.event) events.add(s.advance.event);
      if (s.skipIf) events.add(s.skipIf);
    }
    for (const e of events) bus.on(e, () => this._event(e));
    bus.on("screen:change", () => this.update());
  }
  reset() {
    this._finishPause();
    this.state = { done: [], seen: [], events: [], off: false };
    this.current = null;
  }
  get active() {
    return !this.state.off && !!this.current && this.visible;
  }
  // Seen steps in order, for the Help list.
  get seenSteps() {
    return this.state.seen.map((id) => this.byId[id]).filter(Boolean);
  }
  _event(name) {
    if (!this.state.events.includes(name)) this.state.events.push(name);
    const s = this.current;
    if (s && this.shownId === s.id && s.advance?.event === name) this.complete(false);
    else this.update();
    this._changed();
  }
  _ready(s) {
    const st = this.state;
    if (st.done.includes(s.id)) return false;
    if (s.skipIf && st.events.includes(s.skipIf)) {
      st.done.push(s.id);
      return false;
    }
    const t = s.trigger ?? {};
    if (t.after && !st.done.includes(t.after)) return false;
    if (t.event && !st.events.includes(t.event)) return false;
    if (s.when && !this.applies(s)) {
      st.done.push(s.id);
      return false;
    }
    return true;
  }
  _placeOk(s) {
    const t = s.trigger ?? {};
    if (t.screen && !t.screen.includes(this.screen())) return false;
    if (s.target && !this.targetRect(s.target)) return false;
    return true;
  }
  // Is the current step showing right now?
  get visible() {
    const s = this.current;
    return !!s && this.canShow() && this._placeOk(s);
  }
  // Pick the next step if none is waiting; pause the game while one shows.
  update() {
    if (this.state.off || this._finishing) return;
    const c = this.current;
    if (c?.skipIf && this.shownId !== c.id && this.state.events.includes(c.skipIf)) {
      this.state.done.push(c.id);
      this.current = null;
    }
    if (!this.current) {
      const next = this.steps.find((s) => this._ready(s));
      if (!next) return;
      this.current = next;
      this.bus.emit("guide:next", { step: next });
    }
    if (this.visible) {
      if (!this.state.seen.includes(this.current.id)) {
        this.state.seen.push(this.current.id);
        this._changed();
      }
      if (!this._paused && this.shownId !== this.current.id) {
        this._paused = this.current.tip ? false : this.pause(this.current);
        this.shownId = this.current.id;
        this.shownAt = performance.now();
        this.bus.emit("guide:show", { step: this.current });
      }
    }
  }
  complete(skipped = false) {
    const s = this.current;
    if (!s) return;
    if (!this.state.done.includes(s.id)) this.state.done.push(s.id);
    this.current = null;
    this.shownId = null;
    this._finishPause();
    this._finishing = true;
    try {
      this.bus.emit("guide:done", { step: s, skipped });
    } finally {
      this._finishing = false;
    }
    this._changed();
    this.update();
  }
  skip() {
    const also = this.current?.skipAlso ?? [];
    for (const id of also) if (!this.state.done.includes(id)) this.state.done.push(id);
    this.complete(true);
  }
  // --- groups (M26b): a tour that can be skipped as a whole or played again ----------------------------------------------
  groupSteps(group) {
    return this.steps.filter((s) => s.group === group);
  }
  groupDone(group) {
    return this.groupSteps(group).every((s) => this.state.done.includes(s.id));
  }
  // Every step of the group counts as done (the current one too, if it is one of them).
  skipGroup(group) {
    for (const s of this.groupSteps(group)) if (!this.state.done.includes(s.id)) this.state.done.push(s.id);
    if (this.current?.group === group) return this.complete(true);
    this._changed();
    this.update();
  }
  // Play the group again from its first step (the guide is switched on if it was off).
  restartGroup(group) {
    const ids = new Set(this.groupSteps(group).map((s) => s.id));
    this.state.done = this.state.done.filter((id) => !ids.has(id));
    this.current = null;
    this.shownId = null;
    this._finishPause();
    this.state.off = false;
    this._changed();
    this.update();
  }
  // Turn the whole guide off (Help can turn it back on).
  turnOff() {
    this.state.off = true;
    this.current = null;
    this.shownId = null;
    this._finishPause();
    this._changed();
  }
  turnOn() {
    this.state.off = false;
    this._changed();
    this.update();
  }
  _finishPause() {
    if (this._paused) this.resume();
    this._paused = false;
  }
  _changed() {
    this.bus.emit("guide:change", {});
  }
  // --- input (the ScreenRouter asks this layer first) ---------------------------------
  // tapHit(p) is called by the coach mark: 'next' | 'skip' | 'off' | 'target' | 'box' | null
  handleInput(hook, p, where) {
    if (!this.active) return false;
    const s = this.current;
    if (s.tip) {
      if (hook !== "onTap") return false;
      if (where === "close" || where === "skip") return this.complete(true), true;
      if (where === "next") return this.complete(false), true;
      if (where === "box") return true;
      if (where === "target" && s.advance?.tap) this.complete(false);
      return false;
    }
    if (hook === "onTap") {
      if (performance.now() - this.shownAt < 300) return true;
      if (where === "next") return this.complete(false), true;
      if (where === "skip") return this.skip(), true;
      if (where === "off") return this.turnOff(), true;
      if (where === "box") return true;
      if (where === "target") {
        if (s.advance?.tap) this.complete(false);
        return false;
      }
      return !!s.block;
    }
    if (hook === "onDragStart" || hook === "onDrag" || hook === "onDragEnd" || hook === "onHold") return !!s.block;
    return false;
  }
  serialize() {
    return JSON.parse(JSON.stringify({ ...this.state, current: this.current?.id ?? null }));
  }
  // After a reload: resume on the saved step (or the step it says to restart at).
  load(data) {
    this.reset();
    if (!data) return;
    this.state = { done: [...data.done ?? []], seen: [...data.seen ?? []], events: [...data.events ?? []], off: !!data.off };
    let cur = data.current ? this.byId[data.current] : null;
    if (cur?.restartAt) {
      const back = this.byId[cur.restartAt];
      const from = this.steps.indexOf(back);
      const to = this.steps.indexOf(cur);
      for (let i = from; i < to; i++) this.state.done = this.state.done.filter((id) => id !== this.steps[i].id);
      cur = back;
    }
    this.current = cur && !this.state.done.includes(cur.id) ? cur : null;
  }
}
export {
  GuideSystem
};
