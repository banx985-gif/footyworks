const TONES = [75, 140, 240];
const SPREAD = 32;
const cache = /* @__PURE__ */ new Map();
const MAX = 24;
const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
};
function tintValue(v, cols) {
  let r = 0, g = 0, b = 0, sum = 0;
  for (let k = 0; k < 3; k++) {
    const d = (v - TONES[k]) / SPREAD;
    const w = Math.exp(-d * d);
    const shade = Math.min(1.12, v / TONES[k]);
    r += w * cols[k][0] * shade;
    g += w * cols[k][1] * shade;
    b += w * cols[k][2] * shade;
    sum += w;
  }
  if (sum < 1e-6) {
    const k = v < TONES[0] ? 0 : 2;
    const shade = Math.min(1.12, v / TONES[k]);
    return cols[k].map((c) => Math.min(255, c * shade));
  }
  return [Math.min(255, r / sum), Math.min(255, g / sum), Math.min(255, b / sum)];
}
function tintedGuernsey(img, art, { body, pattern, trim }) {
  const key = `${art}|${body}|${pattern}|${trim}`;
  if (cache.has(key)) return cache.get(key);
  if (typeof document === "undefined") return null;
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(img, 0, 0);
  let data;
  try {
    data = x.getImageData(0, 0, w, h);
  } catch {
    return null;
  }
  const cols = [rgb(pattern), rgb(trim), rgb(body)];
  const lut = Array.from({ length: 256 }, (_, v) => tintValue(v, cols));
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    const v = Math.round(px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114);
    const t = lut[v];
    px[i] = t[0];
    px[i + 1] = t[1];
    px[i + 2] = t[2];
  }
  x.putImageData(data, 0, 0);
  if (cache.size >= MAX) cache.delete(cache.keys().next().value);
  cache.set(key, c);
  return c;
}
const sized = /* @__PURE__ */ new Map();
function sizedCopy(src, key, w, h) {
  const W = Math.max(1, Math.round(w));
  const H = Math.max(1, Math.round(h));
  const k = `${key}|${W}x${H}`;
  if (sized.has(k)) return sized.get(k);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d");
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = "high";
  x.drawImage(src, 0, 0, W, H);
  if (sized.size >= MAX * 2) sized.delete(sized.keys().next().value);
  sized.set(k, c);
  return c;
}
export {
  sizedCopy,
  tintValue,
  tintedGuernsey
};
