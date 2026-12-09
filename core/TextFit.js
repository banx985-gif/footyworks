const ELL = "…";
function fitText(ctx, str, maxWidth, squash = 0.88, measure = null) {
  const s = String(str ?? "");
  if (!(maxWidth > 0) || !s) return s;
  const m = measure ?? ((t) => ctx.measureText(t).width);
  const limit = maxWidth / squash;
  if (m(s) <= limit) return s;
  const chars = [...s];
  let lo = 0;
  let hi = chars.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (m(chars.slice(0, mid).join("").trimEnd() + ELL) <= limit) lo = mid;
    else hi = mid - 1;
  }
  return lo ? chars.slice(0, lo).join("").replace(/[\s·,.:;–—-]+$/u, "") + ELL : ELL;
}
function installTextFit(ctx, { squash = 0.88 } = {}) {
  if (!ctx || ctx.__textFit) return ctx;
  const fill = ctx.fillText.bind(ctx);
  const stroke = ctx.strokeText.bind(ctx);
  const measure = (t) => ctx.measureText(t).width;
  ctx.fillText = (s, x, y, maxWidth) => maxWidth == null ? fill(s, x, y) : fill(fitText(ctx, s, maxWidth, squash, measure), x, y, maxWidth);
  ctx.strokeText = (s, x, y, maxWidth) => maxWidth == null ? stroke(s, x, y) : stroke(fitText(ctx, s, maxWidth, squash, measure), x, y, maxWidth);
  ctx.__textFit = { squash };
  return ctx;
}
export {
  fitText,
  installTextFit
};
