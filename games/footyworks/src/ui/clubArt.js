import { THEME, font } from "../../../../core/Theme.js";
import { colourById, GROUPS, GUERNSEY_PATTERNS } from "../../data/setup.js";
import { tintedGuernsey, sizedCopy } from "./guernseyArt.js";
const C = THEME.color;
const hex = (id, fallback = "#888888") => colourById(id)?.hex ?? fallback;
function crestPath(ctx, t, x, y, w, h) {
  ctx.beginPath();
  const cx = x + w / 2;
  switch (t) {
    case "round":
      ctx.arc(cx, y + h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
      break;
    case "diamond":
      ctx.moveTo(cx, y);
      ctx.lineTo(x + w, y + h / 2);
      ctx.lineTo(cx, y + h);
      ctx.lineTo(x, y + h / 2);
      ctx.closePath();
      break;
    case "banner":
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(cx, y + h * 0.8);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      break;
    case "hex":
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 6 + i * Math.PI / 3;
        const px = cx + Math.cos(a) * (w / 2);
        const py = y + h / 2 + Math.sin(a) * (h / 2);
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.closePath();
      break;
    case "oval":
      ctx.ellipse(cx, y + h / 2, w * 0.42, h / 2, 0, 0, Math.PI * 2);
      break;
    case "heater":
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h * 0.35);
      ctx.quadraticCurveTo(x + w, y + h * 0.8, cx, y + h);
      ctx.quadraticCurveTo(x, y + h * 0.8, x, y + h * 0.35);
      ctx.closePath();
      break;
    case "square":
      ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.18);
      break;
    default:
      ctx.moveTo(x, y + h * 0.08);
      ctx.quadraticCurveTo(cx, y - h * 0.04, x + w, y + h * 0.08);
      ctx.lineTo(x + w, y + h * 0.5);
      ctx.quadraticCurveTo(x + w, y + h * 0.85, cx, y + h);
      ctx.quadraticCurveTo(x, y + h * 0.85, x, y + h * 0.5);
      ctx.closePath();
  }
}
function symbol(ctx, s, cx, cy, r, col) {
  ctx.save();
  ctx.fillStyle = col;
  ctx.strokeStyle = col;
  ctx.lineWidth = r * 0.16;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  const star = (x, y, rr, n = 5) => {
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + i * Math.PI / n;
      const q = i % 2 ? rr * 0.45 : rr;
      i ? ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : ctx.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    ctx.closePath();
  };
  switch (s) {
    case "star":
      star(cx, cy, r);
      ctx.fill();
      break;
    case "sun":
      ctx.arc(cx, cy + r * 0.3, r * 0.5, Math.PI, 0);
      ctx.fill();
      for (let i = 0; i < 5; i++) {
        const a = Math.PI + (i + 0.5) * (Math.PI / 5);
        ctx.moveTo(cx + Math.cos(a) * r * 0.68, cy + r * 0.3 + Math.sin(a) * r * 0.68);
        ctx.lineTo(cx + Math.cos(a) * r, cy + r * 0.3 + Math.sin(a) * r);
      }
      ctx.stroke();
      break;
    case "wave":
      for (const dy of [-0.3, 0.25]) {
        ctx.moveTo(cx - r, cy + r * dy);
        ctx.bezierCurveTo(cx - r * 0.5, cy + r * (dy - 0.5), cx, cy + r * (dy + 0.4), cx + r, cy + r * (dy - 0.15));
      }
      ctx.stroke();
      break;
    case "peak":
      ctx.moveTo(cx - r, cy + r * 0.7);
      ctx.lineTo(cx - r * 0.2, cy - r * 0.7);
      ctx.lineTo(cx + r * 0.25, cy);
      ctx.lineTo(cx + r * 0.5, cy - r * 0.35);
      ctx.lineTo(cx + r, cy + r * 0.7);
      ctx.closePath();
      ctx.fill();
      break;
    case "leaf":
      ctx.ellipse(cx, cy, r * 0.35, r, Math.PI / 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "bolt":
      ctx.moveTo(cx + r * 0.2, cy - r);
      ctx.lineTo(cx - r * 0.5, cy + r * 0.1);
      ctx.lineTo(cx, cy + r * 0.1);
      ctx.lineTo(cx - r * 0.2, cy + r);
      ctx.lineTo(cx + r * 0.5, cy - r * 0.15);
      ctx.lineTo(cx, cy - r * 0.15);
      ctx.closePath();
      ctx.fill();
      break;
    case "cross":
      for (const [dx, dy, k] of [[0, -0.7, 0.32], [0, 0.65, 0.36], [-0.6, 0, 0.3], [0.55, -0.15, 0.26], [0.25, 0.25, 0.16]]) {
        star(cx + dx * r, cy + dy * r, r * k);
        ctx.fill();
        ctx.beginPath();
      }
      break;
    case "chevron":
      ctx.lineWidth = r * 0.32;
      ctx.moveTo(cx - r * 0.8, cy - r * 0.1);
      ctx.lineTo(cx, cy + r * 0.6);
      ctx.lineTo(cx + r * 0.8, cy - r * 0.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.8, cy - r * 0.75);
      ctx.lineTo(cx, cy - r * 0.05);
      ctx.lineTo(cx + r * 0.8, cy - r * 0.75);
      ctx.stroke();
      break;
    case "posts":
      ctx.lineWidth = r * 0.14;
      for (const dx of [-0.75, -0.25, 0.25, 0.75]) {
        const tall = Math.abs(dx) < 0.5 ? 1 : 0.6;
        ctx.moveTo(cx + dx * r, cy + r * 0.8);
        ctx.lineTo(cx + dx * r, cy + r * 0.8 - r * 1.7 * tall);
      }
      ctx.stroke();
      break;
    default:
      ctx.ellipse(cx, cy, r * 0.62, r * 0.95, Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = r * 0.07;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.25, cy - r * 0.25);
      ctx.lineTo(cx + r * 0.25, cy + r * 0.25);
      ctx.stroke();
  }
  ctx.restore();
}
function drawCrest(ctx, r, crest) {
  const s = Math.min(r.w, r.h / 1.15);
  const w = s;
  const h = s * 1.15;
  const x = r.x + (r.w - w) / 2;
  const y = r.y + (r.h - h) / 2;
  const p = hex(crest.primary);
  const q = hex(crest.secondary, "#FFFFFF");
  const shapeKey = `crest_shape_${crest.template}`;
  const symKey = `crest_symbol_${crest.symbol}`;
  if (artAssets?.has(shapeKey) && artAssets.has(symKey)) {
    const box = Math.min(r.w, r.h);
    if (tintedPiece(ctx, shapeKey, { body: q, trim: p, pattern: shade(p, 0.45) }, r.x + (r.w - box) / 2, r.y + (r.h - box) / 2, box)) {
      tintedPiece(ctx, symKey, { body: q, trim: q, pattern: shade(q, 0.55) }, r.x + r.w / 2 - box * 0.27, r.y + r.h / 2 - box * 0.29, box * 0.54);
      return;
    }
  }
  ctx.save();
  crestPath(ctx, crest.template, x, y, w, h);
  ctx.fillStyle = p;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = q;
  ctx.globalAlpha = 0.28;
  ctx.fillRect(x, y + h * 0.62, w, h * 0.06);
  ctx.restore();
  ctx.lineWidth = Math.max(2, s * 0.06);
  ctx.strokeStyle = q;
  ctx.stroke();
  ctx.lineWidth = Math.max(1.5, s * 0.025);
  ctx.strokeStyle = C.outline;
  ctx.stroke();
  ctx.restore();
  symbol(ctx, crest.symbol, x + w / 2, y + h * 0.46, s * 0.26, q);
}
function guernseyPath(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.moveTo(x + w * 0.36, y);
  ctx.quadraticCurveTo(x + w * 0.5, y + h * 0.1, x + w * 0.64, y);
  ctx.lineTo(x + w * 0.86, y + h * 0.05);
  ctx.quadraticCurveTo(x + w * 0.78, y + h * 0.22, x + w * 0.88, y + h * 0.36);
  ctx.lineTo(x + w * 0.88, y + h);
  ctx.lineTo(x + w * 0.12, y + h);
  ctx.lineTo(x + w * 0.12, y + h * 0.36);
  ctx.quadraticCurveTo(x + w * 0.22, y + h * 0.22, x + w * 0.14, y + h * 0.05);
  ctx.closePath();
}
function patternFill(ctx, look, x, y, w, h, col) {
  ctx.fillStyle = col;
  const poly = (pts) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => i ? ctx.lineTo(x + px * w, y + py * h) : ctx.moveTo(x + px * w, y + py * h));
    ctx.closePath();
    ctx.fill();
  };
  switch (look) {
    case "wideStripe":
      return poly([[0.36, 0], [0.64, 0], [0.64, 1], [0.36, 1]]);
    case "narrowStripe":
      return poly([[0.45, 0], [0.55, 0], [0.55, 1], [0.45, 1]]);
    case "doubleVertical":
      poly([[0.3, 0], [0.4, 0], [0.4, 1], [0.3, 1]]);
      return poly([[0.6, 0], [0.7, 0], [0.7, 1], [0.6, 1]]);
    case "sash":
      return poly([[0.7, 0], [0.92, 0], [0.3, 1], [0.08, 1]]);
    case "offsetSash":
      return poly([[0.85, 0.15], [1, 0.25], [0.35, 1], [0.15, 1]]);
    case "yoke":
      return poly([[0, 0], [1, 0], [1, 0.3], [0, 0.3]]);
    case "shoulders":
      poly([[0, 0], [0.38, 0], [0.38, 0.22], [0, 0.22]]);
      return poly([[0.62, 0], [1, 0], [1, 0.22], [0.62, 0.22]]);
    case "sides":
      poly([[0, 0], [0.25, 0], [0.25, 1], [0, 1]]);
      return poly([[0.75, 0], [1, 0], [1, 1], [0.75, 1]]);
    case "split":
      return poly([[0.5, 0], [1, 0], [1, 1], [0.5, 1]]);
    case "chevron":
      return poly([[0, 0.25], [0.5, 0.55], [1, 0.25], [1, 0.42], [0.5, 0.72], [0, 0.42]]);
    case "doubleChevron":
      poly([[0, 0.2], [0.5, 0.45], [1, 0.2], [1, 0.3], [0.5, 0.55], [0, 0.3]]);
      return poly([[0, 0.42], [0.5, 0.67], [1, 0.42], [1, 0.52], [0.5, 0.77], [0, 0.52]]);
    case "lowerBand":
      return poly([[0, 0.7], [1, 0.7], [1, 0.86], [0, 0.86]]);
    case "upperBand":
      return poly([[0, 0.38], [1, 0.38], [1, 0.54], [0, 0.54]]);
    case "angular":
      poly([[0, 0], [0.5, 0.5], [0, 1]]);
      return poly([[1, 0.2], [0.55, 0.62], [1, 1]]);
    case "hoops":
      for (const t of [0.3, 0.52, 0.74]) poly([[0, t], [1, t], [1, t + 0.11], [0, t + 0.11]]);
      return void 0;
    default:
      return void 0;
  }
}
let artAssets = null;
const useGuernseyArt = (assets) => artAssets = assets;
const shade = (h, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, "0")).join("");
function tintedPiece(ctx, key, cols, x, y, d) {
  const img = artAssets.get(key);
  const t = img && tintedGuernsey(img, key, cols);
  if (!t) return false;
  const px = d * (ctx.getTransform().a || 1);
  ctx.drawImage(sizedCopy(t, `${key}|${cols.body}|${cols.trim}`, px, px), x, y, d, d);
  return true;
}
function drawGuernsey(ctx, r, g) {
  const w = Math.min(r.w, r.h * 0.85);
  const h = w / 0.85;
  const x = r.x + (r.w - w) / 2;
  const y = r.y + (r.h - h) / 2;
  const p = hex(g.primary);
  const q = hex(g.secondary, "#FFFFFF");
  const t = g.third ? hex(g.third) : q;
  const art = GUERNSEY_PATTERNS.find((x2) => x2.look === g.look)?.art;
  const img = art && artAssets?.has(art) ? artAssets.get(art) : null;
  const tinted = img && tintedGuernsey(img, art, { body: p, pattern: q, trim: t });
  if (tinted) {
    const s = Math.min(r.w / tinted.width, r.h / tinted.height);
    const dw = tinted.width * s;
    const dh = tinted.height * s;
    const ps = Math.abs(ctx.getTransform?.().a ?? 1) || 1;
    const copy = sizedCopy(tinted, `${art}|${p}|${q}|${t}`, dw * ps, dh * ps);
    ctx.drawImage(copy, r.x + (r.w - dw) / 2, r.y + (r.h - dh) / 2, dw, dh);
    return;
  }
  ctx.save();
  guernseyPath(ctx, x, y, w, h);
  ctx.fillStyle = p;
  ctx.fill();
  ctx.save();
  ctx.clip();
  patternFill(ctx, g.look, x, y, w, h, q);
  ctx.strokeStyle = t;
  ctx.lineWidth = Math.max(2, w * 0.06);
  ctx.beginPath();
  ctx.moveTo(x + w * 0.36, y);
  ctx.quadraticCurveTo(x + w * 0.5, y + h * 0.1, x + w * 0.64, y);
  ctx.moveTo(x + w * 0.86, y + h * 0.05);
  ctx.quadraticCurveTo(x + w * 0.78, y + h * 0.22, x + w * 0.88, y + h * 0.36);
  ctx.moveTo(x + w * 0.14, y + h * 0.05);
  ctx.quadraticCurveTo(x + w * 0.22, y + h * 0.22, x + w * 0.12, y + h * 0.36);
  ctx.stroke();
  ctx.restore();
  guernseyPath(ctx, x, y, w, h);
  ctx.lineWidth = Math.max(1.5, w * 0.025);
  ctx.strokeStyle = C.outline;
  ctx.stroke();
  ctx.restore();
}
function drawFounder(ctx, assets, r, founder, ring = null) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, r.w * 0.16);
  ctx.fillStyle = assets.has(founder.art) ? C.panelInfo : GROUPS[founder.group].colour;
  ctx.fill();
  ctx.save();
  ctx.clip();
  if (assets.has(founder.art)) assets.drawContained(ctx, founder.art, { x: r.x + 4, y: r.y + 4, w: r.w - 8, h: r.h - 8 }, "bottom");
  else {
    const initials = founder.name.split(" ").map((s) => s[0]).join("");
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = font(Math.max(28, r.h * 0.34), true);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initials, r.x + r.w / 2, r.y + r.h * 0.45);
    ctx.font = font(Math.max(28, r.h * 0.15), true);
    ctx.fillText(GROUPS[founder.group].short, r.x + r.w / 2, r.y + r.h * 0.78);
  }
  ctx.restore();
  ctx.lineWidth = ring ? 7 : 4;
  ctx.strokeStyle = ring ?? C.outline;
  ctx.stroke();
  ctx.restore();
}
function accentStrip(ctx, r, accentHex, primary, secondary) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, THEME.panel.radius);
  ctx.clip();
  ctx.fillStyle = accentHex;
  ctx.fillRect(r.x, r.y, 18, r.h);
  ctx.fillStyle = hex(primary);
  ctx.fillRect(r.x + 18, r.y, 8, r.h);
  ctx.fillStyle = hex(secondary, "#FFFFFF");
  ctx.fillRect(r.x + 26, r.y, 6, r.h);
  ctx.restore();
}
export {
  accentStrip,
  drawCrest,
  drawFounder,
  drawGuernsey,
  useGuernseyArt
};
