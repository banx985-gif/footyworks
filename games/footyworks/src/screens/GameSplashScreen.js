import { THEME, font } from "../../../../core/Theme.js";
import { text } from "../../../../core/ui/Kit.js";
import { LOGO_CROP } from "../../data/art.js";
const C = THEME.color;
const S = THEME.size;
const OVAL_GREEN = "#2E8B3E";
function drawTitleBackground(ctx, renderer, backdrop) {
  if (backdrop?.draw(ctx, renderer.full, { focusY: 0.6 })) return true;
  const f = renderer.full;
  ctx.fillStyle = C.bg;
  ctx.fillRect(f.x, f.y, f.w, f.h);
  return false;
}
let logoArt = null;
const useWordmarkArt = (assets) => logoArt = assets;
const LOGO = "footyworks_title_logo";
function drawWordmark(ctx, cx, y, w, line = null) {
  const pw = Math.min(w - 40, 1e3);
  const h = line ? 300 : 230;
  if (logoArt?.has(LOGO)) {
    const lh = h - (line ? 70 : 0);
    const ah = Math.min(lh + 60, pw * LOGO_CROP.h / (LOGO_CROP.w * (logoArt.aspect(LOGO) || 2)));
    const aw = ah * (LOGO_CROP.w * (logoArt.aspect(LOGO) || 2) / LOGO_CROP.h);
    logoArt.drawCrop(ctx, LOGO, LOGO_CROP, { x: cx - aw / 2, y: y + (line ? 182 : h - 10) - ah, w: aw, h: ah });
    if (line) text(ctx, line, cx, y + 200, { size: S.body, bold: true, color: C.text, align: "center", maxWidth: pw - 60 });
    return h;
  }
  ctx.save();
  ctx.fillStyle = "rgba(255, 248, 232, 0.9)";
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(cx - pw / 2, y, pw, h, 40);
  ctx.fill();
  ctx.stroke();
  ctx.font = font(136, true);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.lineJoin = "round";
  ctx.lineWidth = 16;
  ctx.strokeStyle = C.outline;
  ctx.strokeText("FOOTYWORKS", cx, y + 40, pw - 70);
  ctx.fillStyle = OVAL_GREEN;
  ctx.fillText("FOOTYWORKS", cx, y + 40, pw - 70);
  ctx.restore();
  if (line) text(ctx, line, cx, y + 200, { size: S.body, bold: true, color: C.textMuted, align: "center", maxWidth: pw - 60 });
  return h;
}
function createGameSplashScreen({ renderer, layout, backdrop, onDone }) {
  let t = 0;
  return {
    enter() {
      t = 0;
    },
    update(dt) {
      t += dt;
    },
    onTap() {
      if (t > 0.25) onDone();
    },
    onBack() {
      return false;
    },
    render(ctx) {
      const sr = layout.safeRect;
      const cx = sr.x + sr.w / 2;
      drawTitleBackground(ctx, renderer, backdrop);
      const y = sr.y + sr.h * 0.3 - 150;
      drawWordmark(ctx, cx, y, sr.w, "From a country oval to a footy dynasty.");
      const a = 0.55 + 0.45 * Math.sin(t * 3.2);
      ctx.save();
      ctx.globalAlpha = a;
      const pw = 520;
      const py = sr.y + sr.h - 360;
      ctx.fillStyle = C.chip;
      ctx.beginPath();
      ctx.roundRect(cx - pw / 2, py, pw, 96, 48);
      ctx.fill();
      text(ctx, "Tap to start", cx, py + 50, { size: S.heading, bold: true, color: C.textOnDark, align: "center", baseline: "middle" });
      ctx.restore();
      text(ctx, "A Banx Games game", cx, sr.y + sr.h - 120, { size: S.small, bold: true, color: C.textMuted, align: "center" });
    }
  };
}
export {
  OVAL_GREEN,
  createGameSplashScreen,
  drawTitleBackground,
  drawWordmark,
  useWordmarkArt
};
