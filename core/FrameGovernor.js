class FrameGovernor {
  constructor({ mode = "auto", slowFrameMs = 20, downAfterSec = 3, upAfterSec = 5, upWorkMs = 7.5, bus = null, capFps = false } = {}) {
    this.capFps = capFps;
    this.slowFrameMs = slowFrameMs;
    this.downAfterSec = downAfterSec;
    this.upAfterSec = upAfterSec;
    this.upWorkMs = upWorkMs;
    this.bus = bus;
    this.switches = 0;
    this.setMode(mode);
  }
  setMode(mode) {
    this.mode = ["auto", "high", "low"].includes(mode) ? mode : "auto";
    this.state = this.mode === "low" ? "half" : "full";
    this._slowFor = 0;
    this._fastFor = 0;
    this._avg = 0;
  }
  get targetFps() {
    return this.state === "half" ? 30 : 60;
  }
  get renderEvery() {
    return this.state === "half" ? 2 : 1;
  }
  frame(frameMs, workMs) {
    if (this.mode !== "auto" || !(frameMs > 0)) return;
    const sec = Math.min(frameMs, 250) / 1e3;
    if (this.state === "full") {
      this._avg = this._avg ? this._avg + (frameMs - this._avg) * 0.1 : frameMs;
      this._slowFor = this._avg > this.slowFrameMs ? this._slowFor + sec : 0;
      if (this._slowFor >= this.downAfterSec) this._set("half");
    } else {
      this._fastFor = workMs <= this.upWorkMs ? this._fastFor + sec : 0;
      if (this._fastFor >= this.upAfterSec) this._set("full");
    }
  }
  _set(state) {
    this.state = state;
    this._slowFor = 0;
    this._fastFor = 0;
    this._avg = 0;
    this.switches++;
    this.bus?.emit("perf:fps", { state, fps: state === "half" ? 30 : 60 });
  }
}
export {
  FrameGovernor
};
