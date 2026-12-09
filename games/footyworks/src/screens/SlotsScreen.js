import { THEME } from "../../../../core/Theme.js";
import { drawButton, hitRect } from "../../../../core/ui/Button.js";
import { card, text } from "../../../../core/ui/Kit.js";
import { founderById, paletteById, START } from "../../data/setup.js";
import { drawFounder, drawCrest, accentStrip } from "../ui/clubArt.js";
import { roundText, playTime } from "../systems/club.js";
const C = THEME.color;
const S = THEME.size;
const LEAGUE_NAMES = { country: "Country League", regional: "Regional League", state: "State League", national: "National Championship", premier: "Premier Australian League" };
const ordinal = (n) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};
function createSlotsScreen({ layout, assets, cards, last, onBack, onPlay, onDelete, onNewInSlot }) {
  let mode = "browse";
  let note = null;
  const rects = {};
  const backRect = () => {
    const sr = layout.safeRect;
    return { x: sr.x + 24, y: sr.y + 24, w: 220, h: 110 };
  };
  function pass(ctx, tap) {
    for (const k of Object.keys(rects)) delete rects[k];
    const sr = layout.safeRect;
    let hit = null;
    const box = (r, fn, id) => {
      if (id) rects[id] = r;
      if (tap && !hit && hitRect(tap, r)) hit = fn;
    };
    const br = backRect();
    box(br, onBack, "back");
    if (ctx) {
      drawButton(ctx, br, "‹ Back", { accent: C.progress });
      text(ctx, mode === "new" ? "Choose a slot" : "Campaign Slots", sr.x + sr.w / 2 + 60, br.y + br.h / 2 - 4, { size: S.title, bold: true, align: "center", baseline: "middle", maxWidth: sr.w - 320 });
    }
    let y = br.y + br.h + 24;
    const line = note ?? (mode === "new" ? "Where should your new club go?" : null);
    if (line) {
      if (ctx) text(ctx, line, sr.x + sr.w / 2, y, { size: S.body, bold: true, color: C.actionDark, align: "center", maxWidth: sr.w - 60 });
      y += 64;
    }
    const gap = 24;
    const h = Math.min(380, (sr.y + sr.h - 30 - y - gap * 3) / 4);
    const x = sr.x + 24;
    const w = sr.w - 48;
    for (const s of cards()) {
      const r = { x, y, w, h };
      rects[`slot${s.n}`] = r;
      if (s.summary) occupied(ctx, r, s, box);
      else if (s.error) damaged(ctx, r, s, box);
      else {
        box(r, () => onNewInSlot(s.n), `new${s.n}`);
        if (ctx) empty(ctx, r, s);
      }
      y += h + gap;
    }
    return hit;
  }
  function occupied(ctx, r, s, box) {
    const m = s.summary;
    const isLast = s.n === last();
    const bw = 230;
    const bh = Math.min(104, (r.h - 48) / 2);
    const g = Math.max(10, Math.min(20, r.h - bh * 2 - 40));
    const b1 = { x: r.x + r.w - bw - 24, y: r.y + r.h / 2 - bh - g / 2, w: bw, h: bh };
    const b2 = { x: b1.x, y: r.y + r.h / 2 + g / 2, w: bw, h: bh };
    if (mode === "new") {
      const rep = { x: b1.x, y: r.y + (r.h - bh) / 2, w: bw, h: bh };
      box(rep, () => onNewInSlot(s.n), `replace${s.n}`);
      if (ctx) {
        body();
        drawButton(ctx, rep, "Replace", { accent: C.bad });
      }
      return;
    }
    box(b1, () => onPlay(s.n), `play${s.n}`);
    box(b2, () => onDelete(s.n), `delete${s.n}`);
    box(r, () => onPlay(s.n), `card${s.n}`);
    if (ctx) {
      body();
      drawButton(ctx, b1, "Play");
      drawButton(ctx, b2, "Delete", { accent: C.bad });
    }
    function body() {
      card(ctx, r, isLast && mode === "browse" ? "info" : "normal");
      accentStrip(ctx, r, paletteById(m.accent).hex, m.primary, m.secondary);
      const k = Math.min(1, r.h / 360);
      const ps = Math.min(r.h - 80 * k, 200);
      const founder = founderById(m.founderId);
      const px = r.x + 52;
      const py = r.y + 18 * k;
      if (founder) drawFounder(ctx, assets, { x: px, y: py, w: ps, h: ps }, founder, paletteById(m.accent).hex);
      text(ctx, m.founderName, px + ps / 2, py + ps + 6 * k, { size: S.small, bold: true, align: "center", maxWidth: ps + 30 });
      const tx = px + ps + 28;
      const tw = b1.x - 20 - tx;
      const cs = 86 * k;
      const crestAt = (y) => drawCrest(ctx, { x: b1.x - 20 - cs, y, w: cs, h: cs * 1.15 }, { template: m.template, symbol: m.symbol, primary: m.primary, secondary: m.secondary });
      let ty = r.y + 20 * k;
      text(ctx, `SLOT ${s.n}${isLast ? " · LAST PLAYED" : ""}`, tx, ty, { size: S.small, bold: true, color: isLast ? C.progress : C.textMuted, maxWidth: tw });
      ty += 40 * k;
      text(ctx, m.club, tx, ty, { size: S.heading, bold: true, maxWidth: tw });
      ty += 56 * k;
      text(ctx, `Coach ${m.coach} · Founder ${m.founderGroup}`, tx, ty, { size: S.small, maxWidth: b1.x - 20 - tx });
      ty += 44 * k;
      const ladder = m.ladder ? ` · ${ordinal(m.ladder)} on the ladder` : "";
      text(ctx, `${LEAGUE_NAMES[m.league] ?? START.leagueName}${ladder}${m.rank ? ` · Rank ${m.rank}` : ""}`, tx, ty, { size: S.small, bold: true, color: C.progress, maxWidth: b1.x - 20 - tx });
      ty += 44 * k;
      crestAt(ty - 22 * k);
      text(ctx, `Year ${m.year} · ${roundText(m.round, m.when)}${m.ngPlus ? ` · NG+${m.ngPlus}` : ""}`, tx, ty, { size: S.body, bold: true, color: C.actionDark, maxWidth: tw - cs - 12 });
      ty += 46 * k;
      if (ty + 30 * k < r.y + r.h) text(ctx, `Played ${playTime(m.playSec)}${m.grade ? ` · Grade ${m.grade}` : ""}`, tx, ty, { size: S.small, color: C.textMuted, maxWidth: tw - cs - 12 });
    }
  }
  function empty(ctx, r, s) {
    ctx.save();
    ctx.fillStyle = C.panelAlt;
    ctx.strokeStyle = C.action;
    ctx.lineWidth = 5;
    ctx.setLineDash([18, 12]);
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, THEME.panel.radius);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    const cy = r.y + r.h / 2;
    const rad = Math.min(62, r.h * 0.28);
    ctx.fillStyle = C.action;
    ctx.beginPath();
    ctx.arc(r.x + 120, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, "+", r.x + 120, cy + 4, { size: rad * 1.5, bold: true, color: C.textOnAction, align: "center", baseline: "middle" });
    text(ctx, "NEW CLUB", r.x + 220, cy - 32, { size: S.title, bold: true, color: C.actionDark, baseline: "middle", maxWidth: r.w - 260 });
    text(ctx, `Slot ${s.n} is empty · tap to start`, r.x + 222, cy + 34, { size: S.body, color: C.textMuted, baseline: "middle", maxWidth: r.w - 260 });
  }
  function damaged(ctx, r, s, box) {
    const del = { x: r.x + r.w - 254, y: r.y + r.h / 2 - 55, w: 230, h: 110 };
    box(del, () => onDelete(s.n), `delete${s.n}`);
    if (!ctx) return;
    card(ctx, r, "bad");
    text(ctx, `Slot ${s.n}: this save can't be read`, r.x + 40, r.y + r.h / 2 - 30, { size: S.heading, bold: true, color: C.bad, baseline: "middle", maxWidth: del.x - r.x - 60 });
    text(ctx, "Delete it to use the slot again.", r.x + 40, r.y + r.h / 2 + 30, { size: S.body, color: C.textMuted, baseline: "middle", maxWidth: del.x - r.x - 60 });
    drawButton(ctx, del, "Delete", { accent: C.bad });
  }
  return {
    get mode() {
      return mode;
    },
    enter(params = {}) {
      mode = params.mode ?? "browse";
      note = params.note ?? null;
    },
    onTap(p) {
      pass(null, p)?.();
    },
    render(ctx) {
      pass(ctx, null);
    },
    // Screen rect of a tappable thing (tests): 'back', 'play1', 'delete2', 'new3', 'replace4', 'slot1', 'card1'…
    rectOf(id) {
      pass(null, null);
      return rects[id] ?? null;
    }
  };
}
export {
  createSlotsScreen
};
