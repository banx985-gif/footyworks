class SystemBack {
  constructor({ onBack, win = globalThis.window, key = "Escape" } = {}) {
    this.onBack = onBack;
    this.win = win;
    this.armed = false;
    if (!win?.history) return;
    this._arm();
    win.addEventListener("popstate", () => {
      this.armed = false;
      if (this.press()) this._arm();
    });
    win.addEventListener("keydown", (e) => {
      if (e.key !== key || e.repeat) return;
      e.preventDefault();
      this.press();
    });
  }
  // After a back press was let through (at the root) and the player carries on in the game: catch the next one again.
  rearm() {
    this._arm();
  }
  _arm() {
    if (this.armed) return;
    try {
      this.win.history.pushState({ canvasBack: true }, "");
      this.armed = true;
    } catch {
    }
  }
  press() {
    try {
      return this.onBack?.() === true;
    } catch (err) {
      console.error("[SystemBack]", err);
      return true;
    }
  }
}
export {
  SystemBack
};
