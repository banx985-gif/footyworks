import { THEME, font } from "../../../../core/Theme.js";
import { drawButton, hitRect } from "../../../../core/ui/Button.js";
import { text } from "../../../../core/ui/Kit.js";
import { drawTitleBackground, drawWordmark } from "./GameSplashScreen.js";
import { paletteById } from "../../data/setup.js";
import { roundText } from "../systems/club.js";
const C = THEME.color;
const S = THEME.size;
const BTN_H = 130;
const GAP = 28;
const TITLE_H = 300;
function createMenuScreen({ renderer, layout, backdrop = null, continueInfo, onContinue, onSlots, onNewGame, onSettings }) {
  const rects = {};
  function pass(ctx, tap) {
    for (const k of Object.keys(rects)) delete rects[k];
    const sr = layout.safeRect;
    const cx = sr.x + sr.w / 2;
    const li = continueInfo();
    let hit = null;
    const rows = [
      li && ["continue", "Continue", () => onContinue(li.n), C.action],
      ["slots", "Campaign Slots", onSlots, C.progress],
      ["new", "New Game", onNewGame, li ? C.progress : C.action],
      ["settings", "Settings", onSettings, C.progress]
    ].filter(Boolean);
    const blockH = TITLE_H + 80 + rows.length * (BTN_H + GAP) + (li ? 60 : 0);
    let y = sr.y + Math.max(40, (sr.h - blockH) / 2 - 40);
    if (ctx) drawWordmark(ctx, cx, y, sr.w, "From a country oval to a footy dynasty.");
    y += TITLE_H + 80;
    const bw = Math.min(sr.w - 120, 820);
    for (const [id, label, fn, accent] of rows) {
      const r = { x: cx - bw / 2, y, w: bw, h: BTN_H };
      rects[id] = r;
      if (ctx) drawButton(ctx, r, label, { accent, font: font(id === "continue" ? 44 : S.button, true) });
      if (tap && !hit && hitRect(tap, r)) hit = fn;
      y += BTN_H;
      if (id === "continue") {
        if (ctx) {
          const m = li.summary;
          const chip = `Slot ${li.n} · ${m.club} · Year ${m.year}, ${roundText(m.round, m.when)}`;
          ctx.font = font(S.small, true);
          const tw = Math.min(ctx.measureText(chip).width + 48, bw);
          ctx.fillStyle = "rgba(255, 248, 232, 0.9)";
          ctx.beginPath();
          ctx.roundRect(cx - tw / 2, y + 6, tw, 48, 24);
          ctx.fill();
          text(ctx, chip, cx, y + 30, { size: S.small, bold: true, color: paletteById(m.accent).dark, align: "center", baseline: "middle", maxWidth: bw - 30 });
        }
        y += 60;
      }
      y += GAP;
    }
    return hit;
  }
  return {
    onTap(p) {
      pass(null, p)?.();
    },
    onBack() {
      return false;
    },
    render(ctx) {
      drawTitleBackground(ctx, renderer, backdrop);
      pass(ctx, null);
    },
    // Screen rect of a button (tests): 'continue', 'slots', 'new', 'settings'.
    rectOf(id) {
      pass(null, null);
      return rects[id] ?? null;
    }
  };
}
export {
  createMenuScreen
};
