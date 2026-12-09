import { THEME, font } from "../../../../core/Theme.js";
import { tintedGuernsey, sizedCopy } from "./guernseyArt.js";
const C = THEME.color;
const STICK_R = 140;
const KNOB_R = 62;
const ICON = { kick: "ui_footy_01", handball: "ui_footy_02", Contest: "ui_footy_03", sprint: "ui_footy_04", switch: "ui_footy_05", Mark: "ui_footy_07", Tackle: "ui_footy_09", Ruck: "ui_footy_10" };
const iconFor = (id, label) => ICON[id === "contest" ? label : id] ?? null;
const mix = (hex, to, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + to * k).toString(16).padStart(2, "0")).join("");
function buttonArt(ctx, assets, key, accent, x, y, d) {
  const img = assets.get(key);
  if (!img || !/^#[0-9a-f]{6}$/i.test(accent)) return false;
  const t = tintedGuernsey(img, key, { body: mix(accent, 255, 0.45), trim: accent, pattern: mix(accent, 0, 0.4) });
  if (!t) return false;
  const px = d * (ctx.getTransform().a || 1);
  ctx.drawImage(sizedCopy(t, `${key}|${accent}`, px, px), x - d / 2, y - d / 2, d, d);
  return true;
}
function createControls({ area, leftHanded = () => false, onAction = () => {
}, assets = null }) {
  const stick = { id: null, bx: 0, by: 0, kx: 0, ky: 0, active: false };
  const pressed = /* @__PURE__ */ new Map();
  let held = /* @__PURE__ */ new Set();
  function layout() {
    const a = area();
    const lh = leftHanded();
    const side = (x) => lh ? a.x + a.w - (x - a.x) : x;
    const right = a.x + a.w - 24;
    const bottom = a.y + a.h - 18;
    const kick = { id: "kick", label: "Kick", r: 108, x: right - 112, y: bottom - 114, accent: C.action };
    const handball = { id: "handball", label: "Handball", r: 80, x: kick.x - 230, y: kick.y + 26, accent: C.progress };
    const contest = { id: "contest", label: "Contest", r: 80, x: kick.x - 26, y: kick.y - 222, accent: C.bad };
    const sprint = { id: "sprint", label: "Sprint", r: 70, x: kick.x - 214, y: kick.y - 168, accent: C.good };
    const sw = { id: "switch", label: "Switch", r: 60, x: kick.x - 382, y: kick.y - 40, accent: C.purple };
    const buttons = [kick, handball, contest, sprint, sw].map((b) => ({ ...b, x: side(b.x) }));
    const stickHome = { x: side(a.x + 190), y: bottom - 190 };
    const stickZone = lh ? { x: a.x + a.w * 0.52, y: a.y, w: a.w * 0.48, h: a.h } : { x: a.x, y: a.y, w: a.w * 0.48, h: a.h };
    return { a, buttons, stickHome, stickZone };
  }
  const inCircle = (p, b) => Math.hypot(p.x - b.x, p.y - b.y) <= b.r + 14;
  const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  const c = {
    get stickVector() {
      if (!stick.active) return { x: 0, y: 0 };
      return { x: (stick.kx - stick.bx) / STICK_R, y: (stick.ky - stick.by) / STICK_R };
    },
    // Screen right = field +y; screen up = field +x.
    toField(v) {
      return { x: -v.y, y: v.x };
    },
    get held() {
      return held;
    },
    contains(p) {
      return inRect(p, area());
    },
    buttonRect(id) {
      if (id === "stick") {
        const h = layout().stickHome;
        return { x: h.x - 20, y: h.y - 20, w: 40, h: 40 };
      }
      const b = layout().buttons.find((x) => x.id === id);
      return b ? { x: b.x - b.r * 0.6, y: b.y - b.r * 0.6, w: b.r * 1.2, h: b.r * 1.2 } : null;
    },
    down(p) {
      const L = layout();
      if (!inRect(p, L.a)) return false;
      const b = L.buttons.find((x) => inCircle(p, x));
      if (b) {
        pressed.set(p.id, b.id);
        held.add(b.id);
        onAction(b.id, "down");
        return true;
      }
      if (inRect(p, L.stickZone) && stick.id == null) {
        stick.id = p.id;
        stick.active = true;
        stick.bx = p.x;
        stick.by = p.y;
        stick.kx = p.x;
        stick.ky = p.y;
        onAction("stick", "move");
        return true;
      }
      return true;
    },
    move(p) {
      if (p.id !== stick.id) return;
      let dx = p.x - stick.bx;
      let dy = p.y - stick.by;
      const d = Math.hypot(dx, dy);
      if (d > STICK_R) {
        dx = dx / d * STICK_R;
        dy = dy / d * STICK_R;
      }
      stick.kx = stick.bx + dx;
      stick.ky = stick.by + dy;
      onAction("stick", "move");
    },
    up(p) {
      if (p.id === stick.id) {
        stick.id = null;
        stick.active = false;
        onAction("stick", "move");
      }
      const b = pressed.get(p.id);
      if (b) {
        pressed.delete(p.id);
        held.delete(b);
        onAction(b, "up");
      }
    },
    reset() {
      stick.id = null;
      stick.active = false;
      pressed.clear();
      held = /* @__PURE__ */ new Set();
    },
    render(ctx, m) {
      const L = layout();
      const base = stick.active ? { x: stick.bx, y: stick.by } : L.stickHome;
      ctx.save();
      ctx.globalAlpha = stick.active ? 0.85 : 0.5;
      if (assets?.has("ui_match_stick_base") && assets.has("ui_match_stick_knob")) {
        assets.drawContained(ctx, "ui_match_stick_base", { x: base.x - STICK_R, y: base.y - STICK_R, w: STICK_R * 2, h: STICK_R * 2 });
        const kx = stick.active ? stick.kx : base.x;
        const ky = stick.active ? stick.ky : base.y;
        assets.drawContained(ctx, "ui_match_stick_knob", { x: kx - KNOB_R, y: ky - KNOB_R, w: KNOB_R * 2, h: KNOB_R * 2 });
      } else {
        ctx.fillStyle = "rgba(255,248,236,0.35)";
        ctx.strokeStyle = "rgba(255,248,236,0.9)";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(base.x, base.y, STICK_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = C.sheet;
        ctx.beginPath();
        ctx.arc(stick.active ? stick.kx : base.x, stick.active ? stick.ky : base.y, KNOB_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = C.outline;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.restore();
      const u = m.user;
      const carrier = m.ball.holder === u.player;
      for (const b of L.buttons) {
        let label = b.label;
        let enabled = true;
        if (b.id === "contest") label = m.control.contestLabel();
        if (b.id === "kick" || b.id === "handball") enabled = carrier;
        if (b.id === "switch") enabled = !carrier;
        const down = held.has(b.id);
        ctx.save();
        ctx.globalAlpha = enabled ? 0.95 : 0.45;
        const art = down ? "ui_match_button_down" : "ui_match_button";
        if (!(assets?.has(art) && buttonArt(ctx, assets, art, b.accent, b.x, b.y + (down ? 6 : 0), b.r * 2.1))) {
          ctx.fillStyle = "rgba(0,0,0,0.25)";
          ctx.beginPath();
          ctx.arc(b.x, b.y + 8, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = b.accent;
          ctx.beginPath();
          ctx.arc(b.x, b.y + (down ? 6 : 0), b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = C.outline;
          ctx.lineWidth = 5;
          ctx.stroke();
        }
        const icon = iconFor(b.id, label);
        const by = b.y + (down ? 6 : 0);
        ctx.fillStyle = C.textOnAction;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (icon && assets?.has(icon)) {
          const d = b.r * 1.15;
          assets.drawContained(ctx, icon, { x: b.x - d / 2, y: by - b.r * 0.86, w: d, h: d });
          ctx.font = font(b.r > 90 ? THEME.size.small + 2 : THEME.size.small - 2, true);
          ctx.fillText(label, b.x, by + b.r * 0.6, b.r * 1.5);
        } else {
          ctx.font = font(b.r > 90 ? THEME.size.heading : b.r > 70 ? THEME.size.small + 2 : THEME.size.small, true);
          ctx.fillText(label, b.x, by, b.r * 1.8);
        }
        ctx.restore();
      }
      if (u.kickHold != null && carrier) {
        const k = L.buttons.find((b) => b.id === "kick");
        const pw = Math.min(1, u.kickHold / 0.9);
        ctx.save();
        ctx.strokeStyle = "#FFE15A";
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.arc(k.x, k.y, k.r + 18, -Math.PI / 2, -Math.PI / 2 + pw * Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  };
  return c;
}
function drawSetShotMeter(ctx, r, value, window) {
  ctx.save();
  ctx.fillStyle = "rgba(42,36,31,0.82)";
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(r.x, r.y, r.w, r.h, 24);
  else ctx.rect(r.x, r.y, r.w, r.h);
  ctx.fill();
  const bar = { x: r.x + 30, y: r.y + r.h - 56, w: r.w - 60, h: 30 };
  ctx.fillStyle = "#C8402F";
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  const mid = bar.x + bar.w / 2;
  const ww = bar.w / 2 * window;
  ctx.fillStyle = "#F2C230";
  ctx.fillRect(mid - ww * 2.2, bar.y, ww * 4.4, bar.h);
  ctx.fillStyle = "#2E8B57";
  ctx.fillRect(mid - ww, bar.y, ww * 2, bar.h);
  const mx = mid + value * bar.w / 2;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(mx - 6, bar.y - 12, 12, bar.h + 24);
  ctx.fillStyle = C.textOnDark;
  ctx.font = font(THEME.size.small, true);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("Set shot: tap KICK in the green", r.x + r.w / 2, r.y + 14, r.w - 40);
  ctx.restore();
}
export {
  createControls,
  drawSetShotMeter,
  iconFor
};
