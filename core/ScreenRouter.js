const INPUT_ROUTES = {
  "input:tap": "onTap",
  "input:down": "onDown",
  "input:up": "onUp",
  "input:dragstart": "onDragStart",
  "input:drag": "onDrag",
  "input:dragend": "onDragEnd",
  "input:hold": "onHold",
  "input:wheel": "onWheel"
};
class ScreenRouter {
  constructor(bus, { roots = [] } = {}) {
    this.bus = bus;
    this.screens = /* @__PURE__ */ new Map();
    this.current = null;
    this.currentName = null;
    this.modal = null;
    this.layers = [];
    this.roots = new Set(roots);
    this.history = [];
    for (const [type, hook] of Object.entries(INPUT_ROUTES)) {
      bus.on(type, (p) => {
        if (this.modal?.active) {
          this.modal[hook]?.(p);
          return;
        }
        for (const layer of this.layers) if (layer.active && layer.handleInput(hook, p) === true) return;
        this.current?.[hook]?.(p);
      });
    }
  }
  register(name, screen) {
    this.screens.set(name, screen);
    return this;
  }
  go(name, params = {}, { replace = false } = {}) {
    const next = this.screens.get(name);
    if (!next) {
      console.error(`[ScreenRouter] unknown screen "${name}"`);
      return;
    }
    const prevName = this.currentName;
    this.previous = prevName;
    this.current?.exit?.();
    this.current = next;
    this.currentName = name;
    this._remember(name, params, replace);
    next.enter?.(params);
    this.bus.emit("screen:change", { from: prevName, to: name });
  }
  _remember(name, params, replace) {
    const h = this.history;
    if (this.roots.has(name)) h.length = 0;
    else {
      const i = h.findIndex((e) => e.name === name);
      if (i >= 0) h.length = i;
      else if (replace) h.pop();
    }
    h.push({ name, params: { ...params } });
  }
  // The screen back would go to (or null).
  get backTarget() {
    return this.history.length > 1 ? this.history[this.history.length - 2] : null;
  }
  back() {
    if (this.modal?.active) {
      this.modal.onBack?.();
      return true;
    }
    for (const layer of this.layers) if (layer.active && layer.onBack?.() === true) return true;
    if (this.current?.onBack?.() === true) return true;
    const here = this.history[this.history.length - 1];
    if (here?.params?.back && this.screens.has(here.params.back)) {
      this.go(here.params.back, here.params.backParams ?? {});
      return true;
    }
    const to = this.backTarget;
    if (!to) return false;
    this.go(to.name, to.params);
    return true;
  }
  update(dt) {
    this.current?.update?.(dt);
  }
  render(ctx, alpha) {
    this.current?.render?.(ctx, alpha);
  }
}
export {
  ScreenRouter
};
