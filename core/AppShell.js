class AppShell {
  constructor({ bridge, onBack, confirmQuit, onBackground = () => {
  }, onResume = () => {
  }, isRunning = () => false, awakeCheckMs = 1e3 } = {}) {
    this.bridge = bridge;
    this.active = true;
    this.quitAsked = false;
    this.counts = { back: 0, background: 0, resume: 0 };
    if (!bridge?.isNative) return;
    bridge.onBack(() => {
      this.counts.back++;
      if (onBack?.() === true) return;
      if (this.quitAsked) return;
      this.quitAsked = true;
      confirmQuit?.(() => bridge.exitApp());
      setTimeout(() => this.quitAsked = false, 400);
    });
    bridge.onAppState((active) => {
      if (active === this.active) return;
      this.active = active;
      if (!active) {
        this.counts.background++;
        bridge.keepAwake(false);
        onBackground();
      } else {
        this.counts.resume++;
        onResume();
      }
    });
    this.timer = setInterval(() => bridge.keepAwake(this.active && !!isRunning()), awakeCheckMs);
  }
}
export {
  AppShell
};
