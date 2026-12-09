class UnlockRunner {
  constructor({ bus = null, handlers = {} } = {}) {
    this.bus = bus;
    this.handlers = handlers;
    this.reset();
  }
  reset() {
    this.unlocked = {};
    this.log = [];
  }
  has(type, id) {
    return !!this.unlocked[type]?.includes(id);
  }
  list(type) {
    return [...this.unlocked[type] ?? []];
  }
  // Fire a list of actions. Returns the ones that fired now (already-fired ones are skipped).
  run(actions = [], source = null) {
    const fired = [];
    for (const action of actions) {
      if (!action?.type || action.id === void 0 || this.has(action.type, action.id)) continue;
      (this.unlocked[action.type] ||= []).push(action.id);
      this.log.push({ type: action.type, id: action.id, source });
      this.handlers[action.type]?.(action, source);
      this.bus?.emit("unlock:fired", { action, source });
      fired.push(action);
    }
    return fired;
  }
  serialize() {
    return { unlocked: JSON.parse(JSON.stringify(this.unlocked)), log: JSON.parse(JSON.stringify(this.log)) };
  }
  load(s) {
    this.reset();
    if (!s) return;
    this.unlocked = JSON.parse(JSON.stringify(s.unlocked ?? {}));
    this.log = JSON.parse(JSON.stringify(s.log ?? []));
  }
}
export {
  UnlockRunner
};
