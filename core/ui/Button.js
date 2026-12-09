import { THEME, shade as darken, font, textScale } from "../Theme.js";
let press = null;
function hitRect(p, r) {
  return !!r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}
function setPressPoint(p, pixelScale = 1) {
  press = { dx: p.x * pixelScale, dy: p.y * pixelScale };
}
function clearPress() {
  press = null;
}
function isPressed(ctx, r) {
  if (!press) return false;
  const m = ctx.getTransform();
  const x = (press.dx - m.e) / m.a;
  const y = (press.dy - m.f) / m.d;
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
const LIP = THEME.button.lip;
function labelFont(f) {
  const m = /(\d+(?:\.\d+)?)px/.exec(f ?? "");
  const min = Math.round(THEME.size.button * textScale());
  const size = Math.max(min, m ? Number(m[1]) : min);
  return `${/bold/.test(f ?? "bold") ? "bold " : ""}${size}px ${THEME.family}`;
}
function drawButton(ctx, r, label, opts = {}) {
  const C = THEME.color;
  if (globalThis.__uiAudit) {
    const m = ctx.getTransform();
    globalThis.__uiAudit.buttons.push({ label, h: r.h * (m.d / (globalThis.__uiAudit.ps || 1)), w: r.w * (m.a / (globalThis.__uiAudit.ps || 1)), x: (r.x * m.a + m.e) / (globalThis.__uiAudit.ps || 1), y: (r.y * m.d + m.f) / (globalThis.__uiAudit.ps || 1), clipped: !!ctx.__clipDepth });
  }
  const { disabled = false, locked = false, badge = null } = opts;
  const accent = opts.accent && opts.accent.startsWith("#") ? opts.accent : C.action;
  const selected = !!(opts.selected ?? opts.active);
  const inert = disabled || locked;
  const pressed = !inert && (opts.pressed ?? isPressed(ctx, r));
  const radius = Math.min(THEME.button.radius, r.h / 3);
  const sink = pressed ? LIP - 2 : 0;
  const face = { x: r.x, y: r.y + sink, w: r.w, h: r.h - LIP };
  const base = selected ? C.outline : accent;
  ctx.save();
  if (!pressed) {
    ctx.fillStyle = inert ? C.line : shade(base);
    roundRect(ctx, r.x, r.y + LIP, r.w, r.h - LIP, radius);
    ctx.fill();
  }
  ctx.fillStyle = inert ? C.panelDim : pressed ? shade(base) : base;
  roundRect(ctx, face.x, face.y, face.w, face.h, radius);
  ctx.fill();
  ctx.strokeStyle = inert ? C.line : C.outline;
  ctx.lineWidth = 4;
  ctx.stroke();
  if (selected && !inert) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    roundRect(ctx, face.x + 5, face.y + 5, face.w - 10, face.h - 10, Math.max(4, radius - 5));
    ctx.stroke();
  }
  ctx.font = labelFont(opts.font);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = inert ? C.textFaint : selected ? C.textOnDark : C.textOnAction;
  const cy = face.y + face.h / 2 + 1;
  if (locked) {
    const lockW = 28;
    const tw = Math.min(ctx.measureText(label).width, face.w - 24 - lockW - 10);
    const lx = face.x + face.w / 2 - (lockW + 8 + tw) / 2;
    drawPadlock(ctx, lx, cy, lockW, C.textFaint);
    ctx.textAlign = "left";
    ctx.fillText(label, lx + lockW + 8, cy, face.w - 24 - lockW - 10);
  } else {
    ctx.fillText(label, face.x + face.w / 2, cy, face.w - 16);
  }
  if (badge !== null && badge !== void 0 && badge !== false && badge !== 0) drawBadge(ctx, r.x + r.w - 8, r.y + 6, String(badge));
  ctx.restore();
}
function drawBadge(ctx, cx, cy, text) {
  ctx.save();
  ctx.font = font(THEME.size.small, true);
  const w = Math.max(46, ctx.measureText(text).width + 24);
  roundRect(ctx, cx - w / 2, cy - 23, w, 46, 23);
  ctx.fillStyle = THEME.color.bad;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = THEME.color.textOnDark;
  ctx.stroke();
  ctx.fillStyle = THEME.color.textOnDark;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, cx, cy + 1);
  ctx.restore();
}
function drawPadlock(ctx, x, cy, s, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.14);
  const bodyH = s * 0.72;
  const top = cy - bodyH / 2 + s * 0.18;
  ctx.beginPath();
  ctx.arc(x + s / 2, top, s * 0.3, Math.PI, 0);
  ctx.stroke();
  roundRect(ctx, x, top, s, bodyH, s * 0.14);
  ctx.fill();
  ctx.restore();
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}
const shades = /* @__PURE__ */ new Map();
function shade(hex) {
  let out = shades.get(hex);
  if (!out) shades.set(hex, out = hex.startsWith("#") ? darken(hex, 0.28) : hex);
  return out;
}
export {
  clearPress,
  drawBadge,
  drawButton,
  drawPadlock,
  hitRect,
  isPressed,
  setPressPoint
};
