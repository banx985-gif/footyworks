import { artSrc } from "../../data/art.js";
function lazyArt(assets) {
  const asked = /* @__PURE__ */ new Set();
  const want = (key) => {
    if (asked.has(key) || assets.images.has(key)) return;
    const src = artSrc(key);
    if (!src) return;
    asked.add(key);
    assets.manifest[key] ??= src;
    assets.loadOptional(key, src).then((img) => {
      if (!img) assets.missing.set(key, src);
    });
  };
  for (const m of ["has", "get", "aspect", "sprite"]) {
    const real = assets[m].bind(assets);
    assets[m] = (key, ...rest) => {
      want(key);
      return real(key, ...rest);
    };
  }
  for (const m of ["draw", "drawContained", "drawCrop"]) {
    const real = assets[m].bind(assets);
    assets[m] = (ctx, key, ...rest) => {
      want(key);
      return real(ctx, key, ...rest);
    };
  }
  assets.wantArt = (keys) => keys.forEach(want);
  assets.artAsked = asked;
  return assets;
}
export {
  lazyArt
};
