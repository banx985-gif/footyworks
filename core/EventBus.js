class EventBus {
  constructor() {
    this._handlers = /* @__PURE__ */ new Map();
  }
  on(type, fn) {
    if (!this._handlers.has(type)) this._handlers.set(type, /* @__PURE__ */ new Set());
    this._handlers.get(type).add(fn);
    return () => this.off(type, fn);
  }
  once(type, fn) {
    const off = this.on(type, (payload) => {
      off();
      fn(payload);
    });
    return off;
  }
  off(type, fn) {
    const set = this._handlers.get(type);
    if (set) set.delete(fn);
  }
  emit(type, payload) {
    const set = this._handlers.get(type);
    if (!set) return;
    for (const fn of [...set]) {
      try {
        fn(payload);
      } catch (err) {
        console.error(`[EventBus] handler for "${type}" threw`, err);
      }
    }
  }
  clear() {
    this._handlers.clear();
  }
}
export {
  EventBus
};
