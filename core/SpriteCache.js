import { onCanvasLoss, watchCanvas } from "./CanvasLoss.js";
class SpriteCache {
  constructor({ maxSizesPerImage = 16, maxPixels = Infinity, frameBudgetMs = Infinity, maxUpscale = Infinity } = {}) {
    this.frameBudgetMs = frameBudgetMs;
    this.maxUpscale = maxUpscale;
    this.spentMs = 0;
    this.pixelScale = 1;
    this.maxSizesPerImage = maxSizesPerImage;
    this.maxPixels = maxPixels;
    this.totalPixels = 0;
    this.peakPixels = 0;
    this.byKey = /* @__PURE__ */ new Map();
    this.stats = { made: 0, hits: 0, cleared: 0, pruned: 0, evicted: 0, deferred: 0 };
    this.used = /* @__PURE__ */ new Map();
    this.clock = 0;
    onCanvasLoss(this, (sc) => {
      sc.clear();
      sc.stats.lost = (sc.stats.lost ?? 0) + 1;
    });
  }
  // Call at the start of every drawn frame when frameBudgetMs is set.
  beginFrame() {
    this.spentMs = 0;
  }
  setPixelScale(scale) {
    if (!(scale > 0) || Math.abs(scale - this.pixelScale) < 1e-4) return false;
    this.pixelScale = scale;
    this.clear();
    return true;
  }
  clear() {
    this.byKey.clear();
    this.used.clear();
    this.totalPixels = 0;
    this.stats.cleared++;
  }
  // Size in real pixels for a logical size.
  pixels(w, h) {
    return { pw: Math.max(1, Math.round(w * this.pixelScale)), ph: Math.max(1, Math.round(h * this.pixelScale)) };
  }
  // The copy of `img` for a logical w×h, made once and reused. key names the image.
  get(key, img, w, h) {
    let pw = Math.max(1, Math.round(w * this.pixelScale));
    let ph = Math.max(1, Math.round(h * this.pixelScale));
    if (this.maxUpscale < Infinity) {
      const sw = (img.naturalWidth || img.width) * this.maxUpscale;
      if (sw > 0 && pw > sw) {
        ph = Math.max(1, Math.round(ph * sw / pw));
        pw = Math.max(1, Math.round(sw));
      }
    }
    const code = pw * 65536 + ph;
    this.used.delete(key);
    this.used.set(key, this.clock);
    let sizes = this.byKey.get(key);
    if (!sizes) {
      sizes = /* @__PURE__ */ new Map();
      this.byKey.set(key, sizes);
    }
    const hit = sizes.get(code);
    if (hit) {
      this.stats.hits++;
      return hit;
    }
    if (this.spentMs >= this.frameBudgetMs) {
      this.stats.deferred++;
      return img;
    }
    const t0 = this.frameBudgetMs < Infinity ? globalThis.performance?.now() ?? 0 : 0;
    const copy = SpriteCache.resample(img, pw, ph);
    if (this.frameBudgetMs < Infinity) this.spentMs += (globalThis.performance?.now() ?? 0) - t0;
    if (sizes.size >= this.maxSizesPerImage) {
      const old = sizes.keys().next().value;
      this.totalPixels -= SpriteCache.area(sizes.get(old));
      sizes.delete(old);
    }
    sizes.set(code, copy);
    this.totalPixels += pw * ph;
    this.stats.made++;
    if (this.totalPixels > this.maxPixels) this._evict(key);
    this.peakPixels = Math.max(this.peakPixels, this.totalPixels);
    return copy;
  }
  // A new cap applies at once (the images drawn longest ago go first).
  setMaxPixels(px) {
    this.maxPixels = px > 0 ? px : Infinity;
    if (this.totalPixels > this.maxPixels) this._evict(null);
  }
  static area(c) {
    return c ? c.width * c.height : 0;
  }
  // Over the cap: drop whole images, least recently drawn first (never the one just drawn).
  _evict(keep) {
    for (const key of this.used.keys()) {
      if (this.totalPixels <= this.maxPixels) break;
      if (key === keep) continue;
      const sizes = this.byKey.get(key);
      for (const c of sizes?.values() ?? []) this.totalPixels -= SpriteCache.area(c);
      this.stats.evicted += sizes?.size ?? 0;
      this.byKey.delete(key);
      this.used.delete(key);
    }
  }
  // Call now and then (e.g. every few seconds) with the seconds since the last call.
  prune(dtSec, ageSec = 45) {
    this.clock += dtSec;
    let n = 0;
    for (const [key, t] of this.used) {
      if (this.clock - t < ageSec) continue;
      const sizes = this.byKey.get(key);
      n += sizes?.size ?? 0;
      for (const c of sizes?.values() ?? []) this.totalPixels -= SpriteCache.area(c);
      this.byKey.delete(key);
      this.used.delete(key);
    }
    this.stats.pruned += n;
    return n;
  }
  get count() {
    let n = 0;
    for (const s of this.byKey.values()) n += s.size;
    return n;
  }
  // Shrink an image to pw×ph real pixels, halving step by step until the last step is under 2×.
  static resample(img, pw, ph) {
    let src = img;
    let sw = img.naturalWidth || img.width;
    let sh = img.naturalHeight || img.height;
    while (sw >= pw * 2 && sh >= ph * 2) {
      const nw = Math.max(pw, Math.floor(sw / 2));
      const nh = Math.max(ph, Math.floor(sh / 2));
      src = SpriteCache.draw(src, nw, nh);
      sw = nw;
      sh = nh;
    }
    return SpriteCache.draw(src, pw, ph);
  }
  static draw(src, w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    g.drawImage(src, 0, 0, w, h);
    return watchCanvas(c);
  }
}
export {
  SpriteCache
};
