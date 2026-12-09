const SMOOTH_ART = { on: false, quality: "high" };
function enableSmoothArt({ quality = "high" } = {}) {
  SMOOTH_ART.on = true;
  SMOOTH_ART.quality = quality;
}
function smoothContext(ctx, quality = SMOOTH_ART.quality) {
  if (!ctx) return ctx;
  ctx.imageSmoothingEnabled = true;
  if ("imageSmoothingQuality" in ctx || ctx.imageSmoothingQuality === void 0) ctx.imageSmoothingQuality = quality;
  return ctx;
}
export {
  SMOOTH_ART,
  enableSmoothArt,
  smoothContext
};
