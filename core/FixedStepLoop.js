class FixedStepLoop {
  constructor({ update, render, stepHz = 60, maxStepsPerFrame = 5, autoPauseOnHide = true, bus = null } = {}) {
    this.update = update || (() => {
    });
    this.render = render || (() => {
    });
    this.stepMs = 1e3 / stepHz;
    this.maxStepsPerFrame = maxStepsPerFrame;
    this.bus = bus;
    this.running = false;
    this.paused = false;
    this.pausedByHide = false;
    this.accumulator = 0;
    this.lastTime = 0;
    this.stepCount = 0;
    this._rafId = 0;
    this.governor = null;
    this.renderCount = 0;
    this._frameN = 0;
    this._nextDraw = 0;
    this._lastDraw = 0;
    this.stats = {
      fps: 0,
      frameMs: 0,
      frameMsMax: 0,
      updateMs: 0,
      renderMs: 0,
      stepsLastFrame: 0,
      droppedSteps: 0,
      history: new Float32Array(120),
      // recent frame times, ms
      historyIndex: 0
    };
    this._tick = this._tick.bind(this);
    this._onVisibility = this._onVisibility.bind(this);
    if (autoPauseOnHide) {
      document.addEventListener("visibilitychange", this._onVisibility);
      window.addEventListener("pagehide", this._onVisibility);
      window.addEventListener("pageshow", this._onVisibility);
    }
  }
  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.accumulator = 0;
    this._rafId = requestAnimationFrame(this._tick);
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this._rafId);
  }
  pause(reason = "user") {
    if (this.paused) return;
    this.paused = true;
    this.bus?.emit("loop:pause", { reason });
  }
  resume(reason = "user") {
    if (!this.paused) return;
    this.paused = false;
    this.pausedByHide = false;
    this.accumulator = 0;
    this.lastTime = performance.now();
    this.bus?.emit("loop:resume", { reason });
  }
  togglePause() {
    this.paused ? this.resume() : this.pause();
  }
  _onVisibility() {
    if (document.hidden) {
      if (!this.paused) {
        this.pausedByHide = true;
        this.pause("hidden");
      }
    } else if (this.pausedByHide) {
      this.resume("visible");
    }
  }
  _tick(now) {
    if (!this.running) return;
    this._rafId = requestAnimationFrame(this._tick);
    let frameMs = now - this.lastTime;
    this.lastTime = now;
    if (frameMs < 0) frameMs = 0;
    this._recordFrame(frameMs);
    let steps = 0;
    const tUpdate = performance.now();
    if (!this.paused) {
      this.accumulator += Math.min(frameMs, this.stepMs * this.maxStepsPerFrame);
      while (this.accumulator >= this.stepMs && steps < this.maxStepsPerFrame) {
        this.update(this.stepMs / 1e3);
        this.accumulator -= this.stepMs;
        this.stepCount++;
        steps++;
      }
      if (this.accumulator >= this.stepMs) {
        this.stats.droppedSteps += Math.floor(this.accumulator / this.stepMs);
        this.accumulator %= this.stepMs;
      }
    }
    const tRender = performance.now();
    const alpha = this.paused ? 0 : this.accumulator / this.stepMs;
    const gov = this.governor;
    const every = gov?.renderEvery ?? 1;
    let draw;
    let drawnMs = frameMs * every;
    if (gov?.capFps) {
      const interval = 1e3 / gov.targetFps;
      draw = now >= this._nextDraw - 2;
      if (draw) {
        this._nextDraw = now - this._nextDraw > interval ? now + interval : this._nextDraw + interval;
        drawnMs = this._lastDraw ? now - this._lastDraw : interval;
        this._lastDraw = now;
      }
    } else {
      this._frameN = (this._frameN + 1) % every;
      draw = this._frameN === 0;
    }
    if (draw) {
      this.render(alpha);
      this.renderCount++;
    }
    const tEnd = performance.now();
    if (draw) gov?.frame(drawnMs, tEnd - tUpdate);
    const s = this.stats;
    s.stepsLastFrame = steps;
    s.updateMs = lerp(s.updateMs, tRender - tUpdate, 0.1);
    if (draw) s.renderMs = lerp(s.renderMs, tEnd - tRender, 0.1);
  }
  _recordFrame(frameMs) {
    const s = this.stats;
    s.history[s.historyIndex] = frameMs;
    s.historyIndex = (s.historyIndex + 1) % s.history.length;
    s.frameMs = s.frameMs ? lerp(s.frameMs, frameMs, 0.1) : frameMs;
    s.fps = s.frameMs > 0 ? 1e3 / s.frameMs : 0;
    let max = 0;
    for (let i = 0; i < s.history.length; i++) if (s.history[i] > max) max = s.history[i];
    s.frameMsMax = max;
  }
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
export {
  FixedStepLoop
};
