import { drawButton } from "./Button.js";
import { THEME } from "../Theme.js";
const COL = THEME.color;
const PAD = 26;
const FACE = 112;
const BTN_H = THEME.button.minH;
const TITLE = THEME.size.heading;
const BODY = THEME.size.body;
const LINE = 44;
const ART_H = 250;
const TOUR_DIM = "rgba(28,20,12,0.55)";
class CoachMark {
  constructor({ layout, assets, face = null, font = THEME.family, finger = null, labels = { next: "Got it", skip: "Skip", off: "Guide off", skipTour: "Skip tour", tapHere: "Tap the glowing spot" } }) {
    this.layout = layout;
    this.assets = assets;
    this.face = face;
    this.finger = finger;
    this.font = font;
    this.labels = { skipTour: "Skip tour", tapHere: "Tap the glowing spot", ...labels };
    this.last = null;
    this._wrap = /* @__PURE__ */ new Map();
    this.time = 0;
  }
  update(dt) {
    this.time += dt;
  }
  hit(p) {
    const L = this.last;
    if (!L) return null;
    for (const [id, r] of Object.entries(L.buttons)) if (inside(p, r)) return id;
    if (inside(p, L.box)) return "box";
    if (L.target && inside(p, L.target)) return "target";
    return null;
  }
  // Word-wrap text to a width (cached by text + width).
  lines(ctx, text, width) {
    const key = `${width}|${text}`;
    let out = this._wrap.get(key);
    if (out) return out;
    ctx.font = `${BODY}px ${this.font}`;
    out = [];
    let line = "";
    for (const word of text.split(" ")) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > width && line) {
        out.push(line);
        line = word;
      } else line = test;
    }
    if (line) out.push(line);
    this._wrap.set(key, out);
    return out;
  }
  // opts: { block, next } — next: show the "Got it" button. style / nextLabel / bottom: see the top of the file.
  render(ctx, step, target, { block = true, next = false, style = null, nextLabel = null, bottom = null } = {}) {
    const tip = style === "tour" ? false : style === "tip";
    const tour = style === "tour";
    const sr = this.layout.safeRect;
    const W = this.layout.renderer.width;
    const H = this.layout.renderer.height;
    const pad = 14;
    const hole = target ? { x: target.x - pad, y: target.y - pad, w: target.w + pad * 2, h: target.h + pad * 2 } : null;
    ctx.save();
    if (tour) {
      ctx.fillStyle = TOUR_DIM;
      if (!hole) ctx.fillRect(0, 0, W, H);
      else {
        const hx = Math.max(0, hole.x);
        const hy = Math.max(0, hole.y);
        const hr = Math.min(W, hole.x + hole.w);
        const hb = Math.min(H, hole.y + hole.h);
        ctx.fillRect(0, 0, W, hy);
        ctx.fillRect(0, hb, W, H - hb);
        ctx.fillRect(0, hy, hx, hb - hy);
        ctx.fillRect(hr, hy, W - hr, hb - hy);
      }
    } else if (!tip) {
      ctx.fillStyle = block ? COL.overlay : COL.overlay;
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      if (hole) roundRect(ctx, hole.x, hole.y, hole.w, hole.h, 22, true);
      ctx.fill("evenodd");
    }
    if (hole) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 4);
      ctx.strokeStyle = `rgba(255,183,77,${0.35 + 0.35 * pulse})`;
      ctx.lineWidth = (tip ? 6 : 14) + pulse * (tip ? 4 : 10);
      roundRect(ctx, hole.x, hole.y, hole.w, hole.h, 22);
      ctx.stroke();
      ctx.strokeStyle = COL.action;
      ctx.lineWidth = 6;
      roundRect(ctx, hole.x, hole.y, hole.w, hole.h, 22);
      ctx.stroke();
    }
    const boxW = Math.min(sr.w - 48, 900);
    const textX = PAD + FACE + 22;
    const textW = boxW - textX - PAD;
    const lines = this.lines(ctx, step.text, tip ? textW - BTN_H + 10 : textW);
    const artH = step.art && !tip ? ART_H + 16 : 0;
    const bodyH = Math.max(FACE, TITLE + 14 + lines.length * LINE);
    const boxH = PAD + artH + bodyH + (tip ? 0 : 20 + BTN_H) + PAD;
    const x = sr.x + (sr.w - boxW) / 2;
    let y;
    let arrow = null;
    if (!hole) y = tip ? Math.min(sr.y + sr.h, bottom ?? sr.y + sr.h) - boxH - 40 : sr.y + (sr.h - boxH) / 2;
    else {
      const gap = tour ? 96 : 30;
      const below = sr.y + sr.h - (hole.y + hole.h) - gap - 4;
      const above = hole.y - sr.y - gap - 4;
      if (below >= boxH) {
        y = hole.y + hole.h + gap;
        arrow = "up";
      } else if (above >= boxH) {
        y = hole.y - gap - boxH;
        arrow = "down";
      } else if (below >= above) {
        y = tour ? Math.min(hole.y + hole.h + gap, sr.y + sr.h - boxH) : hole.y + hole.h + gap;
        arrow = "up";
      } else {
        y = Math.max(sr.y, hole.y - gap - boxH);
        arrow = "down";
      }
    }
    const box = { x, y, w: boxW, h: boxH };
    ctx.shadowColor = COL.overlay;
    ctx.shadowBlur = 24;
    ctx.fillStyle = COL.sheet;
    roundRect(ctx, box.x, box.y, box.w, box.h, 28);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = COL.outline;
    ctx.lineWidth = 4;
    ctx.stroke();
    if (arrow && hole) {
      const ax = Math.min(box.x + box.w - 60, Math.max(box.x + 60, hole.x + hole.w / 2));
      ctx.fillStyle = COL.sheet;
      ctx.beginPath();
      if (arrow === "up") {
        ctx.moveTo(ax - 22, box.y + 2);
        ctx.lineTo(ax, box.y - 24);
        ctx.lineTo(ax + 22, box.y + 2);
      } else {
        ctx.moveTo(ax - 22, box.y + box.h - 2);
        ctx.lineTo(ax, box.y + box.h + 24);
        ctx.lineTo(ax + 22, box.y + box.h - 2);
      }
      ctx.fill();
    }
    let cy = box.y + PAD;
    if (step.art && !tip) {
      this.assets.drawContained(ctx, step.art, { x: box.x + PAD, y: cy, w: box.w - PAD * 2, h: ART_H });
      cy += ART_H + 16;
    }
    if (this.face) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(box.x + PAD + FACE / 2, cy + FACE / 2, FACE / 2, 0, Math.PI * 2);
      ctx.fillStyle = COL.panelGold;
      ctx.fill();
      ctx.clip();
      this.assets.drawCrop(ctx, this.face.key, this.face.crop, { x: box.x + PAD, y: cy, w: FACE, h: FACE });
      ctx.restore();
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = COL.text;
    ctx.font = `bold ${TITLE}px ${this.font}`;
    ctx.fillText(step.title, box.x + textX, cy, tip ? textW - BTN_H : textW);
    ctx.font = `${BODY}px ${this.font}`;
    ctx.fillStyle = COL.text;
    lines.forEach((l, i) => ctx.fillText(l, box.x + textX, cy + TITLE + 14 + i * LINE));
    const buttons = {};
    if (tip) {
      buttons.close = { x: box.x + box.w - PAD - BTN_H + 10, y: box.y + PAD - 10, w: BTN_H - 10, h: BTN_H - 10 };
      drawPill(ctx, buttons.close, "✕", false, this.font);
      ctx.restore();
      this.last = { box, target: hole, buttons };
      return;
    }
    const by = box.y + box.h - PAD - BTN_H;
    if (tour) {
      buttons.skipTour = { x: box.x + PAD, y: by, w: 280, h: BTN_H };
      drawPill(ctx, buttons.skipTour, this.labels.skipTour, false, this.font);
      if (next) {
        buttons.next = { x: box.x + box.w - PAD - 320, y: by, w: 320, h: BTN_H };
        drawPill(ctx, buttons.next, nextLabel ?? "Next", true, this.font);
      } else {
        ctx.fillStyle = COL.actionDark ?? COL.gold;
        ctx.font = `bold 32px ${this.font}`;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(hole ? step.hint ?? this.labels.tapHere : "", box.x + box.w - PAD, by + BTN_H / 2, box.w - PAD * 2 - 300);
      }
      if (hole && !this.drawFinger(ctx, hole) && arrow) drawArrow(ctx, hole, arrow, this.time);
      ctx.restore();
      this.last = { box, target: hole, buttons };
      return;
    }
    buttons.off = { x: box.x + PAD, y: by, w: 230, h: BTN_H };
    buttons.skip = { x: box.x + PAD + 244, y: by, w: 180, h: BTN_H };
    if (next) buttons.next = { x: box.x + box.w - PAD - 250, y: by, w: 250, h: BTN_H };
    drawPill(ctx, buttons.off, this.labels.off, false, this.font);
    drawPill(ctx, buttons.skip, this.labels.skip, false, this.font);
    if (next) drawPill(ctx, buttons.next, this.labels.next, true, this.font);
    if (hole) this.drawFinger(ctx, hole);
    if (!next) {
      ctx.fillStyle = COL.gold;
      ctx.font = `bold 28px ${this.font}`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(hole ? step.hint ?? "Tap the glowing spot" : "", box.x + box.w - PAD, by + BTN_H / 2, box.w - PAD * 2 - 440);
    }
    ctx.restore();
    this.last = { box, target: hole, buttons };
  }
}
CoachMark.prototype.drawFinger = function(ctx, hole) {
  const f = this.finger;
  if (!f || !this.assets?.has?.(f.key)) return false;
  const size = f.size ?? 170;
  const h = size / (this.assets.aspect(f.key) || 1);
  const [tx, ty] = f.tip ?? [0.12, 0.88];
  const t = this.time % 1.1 / 1.1;
  const lift = t < 0.25 ? 1 - t / 0.25 : t < 0.45 ? 0 : t < 0.7 ? (t - 0.45) / 0.25 : 1;
  const off = 22 * lift;
  const x = hole.x + hole.w / 2 - size * tx + off;
  const y = hole.y + hole.h / 2 - h * ty - off;
  ctx.save();
  if (lift < 0.15) {
    ctx.globalAlpha = 0.5 * (1 - lift / 0.15);
    ctx.strokeStyle = COL.action;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(hole.x + hole.w / 2, hole.y + hole.h / 2, 26 + 18 * (1 - lift / 0.15), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  this.assets.draw(ctx, f.key, x, y, size, h);
  ctx.restore();
  return true;
};
function drawArrow(ctx, hole, dir, time) {
  const bob = Math.sin(time * 6) * 12;
  const cx = hole.x + hole.w / 2;
  const tipY = dir === "up" ? hole.y + hole.h + 8 - bob : hole.y - 8 + bob;
  const s = dir === "up" ? 1 : -1;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, tipY);
  ctx.lineTo(cx + 34, tipY + s * 40);
  ctx.lineTo(cx + 13, tipY + s * 40);
  ctx.lineTo(cx + 13, tipY + s * 74);
  ctx.lineTo(cx - 13, tipY + s * 74);
  ctx.lineTo(cx - 13, tipY + s * 40);
  ctx.lineTo(cx - 34, tipY + s * 40);
  ctx.closePath();
  ctx.fillStyle = COL.action;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = COL.outline;
  ctx.stroke();
  ctx.restore();
}
function inside(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}
function roundRect(ctx, x, y, w, h, r, sub = false) {
  if (!sub) ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}
function drawPill(ctx, r, label, primary) {
  drawButton(ctx, r, label, { accent: primary ? COL.action : COL.textMuted });
}
export {
  CoachMark
};
