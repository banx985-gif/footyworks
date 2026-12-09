const subs = /* @__PURE__ */ new Set();
let count = 0;
let lastAt = -1e9;
const now = () => globalThis.performance?.now?.() ?? Date.now();
function onCanvasLoss(owner, fn) {
  const ref = typeof WeakRef === "function" && owner && typeof owner === "object" ? new WeakRef(owner) : { deref: () => owner };
  const sub = { ref, fn };
  subs.add(sub);
  return () => subs.delete(sub);
}
function canvasLost(reason = "lost") {
  count++;
  lastAt = now();
  for (const s of [...subs]) {
    const o = s.ref.deref();
    if (o === void 0) {
      subs.delete(s);
      continue;
    }
    try {
      s.fn(o, reason);
    } catch (err) {
      console.error("[CanvasLoss] a cache failed to reset", err);
    }
  }
}
const canvasLossCount = () => count;
function report(reason) {
  if (reason === "canvas" && now() - lastAt < 250) return;
  canvasLost(reason);
}
function watchCanvas(c) {
  if (!c?.addEventListener || c.__lossWatched) return c;
  c.__lossWatched = true;
  c.addEventListener("contextlost", () => report("canvas"));
  return c;
}
function watchCanvasLoss(canvas, { pollSec = 1 } = {}) {
  if (typeof document === "undefined") return null;
  const canary = document.createElement("canvas");
  canary.width = canary.height = 4;
  const watched = [canvas, canary].filter(Boolean).map((c) => ({ c, g: c.getContext?.("2d") ?? null, lost: false }));
  for (const w of watched) {
    w.c.addEventListener?.("contextlost", () => {
      w.lost = true;
      report("lost");
    });
    w.c.addEventListener?.("contextrestored", () => {
      w.lost = false;
      report("restored");
    });
  }
  const timer = setInterval(() => {
    for (const w of watched) {
      const lost = !!w.g?.isContextLost?.();
      if (lost === w.lost) continue;
      w.lost = lost;
      report(lost ? "lost" : "restored");
    }
  }, pollSec * 1e3);
  return { stop: () => clearInterval(timer) };
}
export {
  canvasLossCount,
  canvasLost,
  onCanvasLoss,
  watchCanvas,
  watchCanvasLoss
};
