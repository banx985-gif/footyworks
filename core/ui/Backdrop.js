function coverRect(imgW, imgH, rect, { shiftX = 0, shiftY = 0, focusX = 0.5, focusY = 0.5, zoom = 1 } = {}) {
  const s = Math.max(rect.w / imgW, rect.h / imgH) * Math.max(1, zoom);
  const w = imgW * s;
  const h = imgH * s;
  const spareX = w - rect.w;
  const spareY = h - rect.h;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const x = rect.x - clamp(spareX * focusX - shiftX, 0, spareX);
  const y = rect.y - clamp(spareY * focusY - shiftY, 0, spareY);
  return { x, y, w, h };
}
function createBackdrop({ assets, key, src, reducedMotion = () => false, drift = { px: 18, secs: 40 } }) {
  let t = 0;
  let asked = null;
  return {
    key,
    src,
    load() {
      asked ??= assets.loadOptional(key, src);
      return asked;
    },
    has: () => assets.has(key),
    update(dt) {
      t += dt;
    },
    draw(ctx, rect, { shiftX = 0, shiftY = 0, focusX = 0.5, focusY = 0.5, zoom = 1.04 } = {}) {
      const img = assets.get(key);
      if (!img) return false;
      const moving = drift && !reducedMotion();
      const dx = moving ? Math.sin(t / drift.secs * Math.PI * 2) * drift.px : 0;
      const dy = moving ? Math.cos(t / drift.secs * Math.PI * 2) * drift.px * 0.4 : 0;
      const r = coverRect(img.naturalWidth, img.naturalHeight, rect, { shiftX: shiftX + dx, shiftY: shiftY + dy, focusX, focusY, zoom: moving ? Math.max(zoom, 1.04) : zoom });
      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.w, rect.h);
      ctx.clip();
      assets.draw(ctx, key, r.x, r.y, r.w, r.h);
      ctx.restore();
      return true;
    }
  };
}
export {
  coverRect,
  createBackdrop
};
