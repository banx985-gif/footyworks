import { THEME } from "../../../../core/Theme.js";
import { text, para, panel } from "../../../../core/ui/Kit.js";
import { drawButton, hitRect } from "../../../../core/ui/Button.js";
import { Rng } from "../../../../core/Rng.js";
import { DRILLS } from "../../data/development.js";
const C = THEME.color;
const S = THEME.size;
const starsFor = (hits) => hits >= 5 ? 3 : hits >= 4 ? 2 : hits >= 2 ? 1 : 0;
function createDrillScreen({ renderer, layout, onLeave }) {
  let drill = null;
  let onResult = null;
  let t = 0;
  let tries = [];
  let zone = { a: 0, b: 0 };
  let speed = 1;
  let result = null;
  let rng = new Rng("drill");
  let hold = null;
  let rects = {};
  function nextZone() {
    const n = tries.length;
    const w = DRILLS.zone.width * (1 - n * 0.1);
    const a = 0.08 + rng.next() * (0.84 - w);
    zone = { a, b: a + w };
    speed = DRILLS.zone.speed * (1 + n * 0.15);
  }
  const marker = () => hold != null ? hold : (Math.sin(t * speed * Math.PI) + 1) / 2;
  function layoutRects() {
    const sr = layout.safeRect;
    const pad = 40;
    rects = {
      back: { x: sr.x + pad, y: sr.y + pad, w: 220, h: 110 },
      bar: { x: sr.x + pad + 20, y: sr.y + sr.h * 0.42, w: sr.w - 2 * pad - 40, h: 90 },
      tap: { x: sr.x + pad, y: sr.y + sr.h - 360, w: sr.w - 2 * pad, h: 200 },
      done: { x: sr.x + sr.w / 2 - 260, y: sr.y + sr.h - 360, w: 520, h: 140 }
    };
  }
  function attempt() {
    if (result || !drill) return;
    const m = marker();
    tries.push(m >= zone.a && m <= zone.b);
    if (tries.length >= DRILLS.tries) {
      const hits = tries.filter(Boolean).length;
      const stars = starsFor(hits);
      result = { hits, stars, applied: onResult?.(stars) ?? null };
    } else nextZone();
  }
  return {
    get drill() {
      return drill;
    },
    get result() {
      return result;
    },
    get zone() {
      return zone;
    },
    get marker() {
      return marker();
    },
    set hold(v) {
      hold = v;
    },
    // open a drill: onResult(stars) applies the bonus and returns what it did ({ counted, xp, mastery })
    open(id, fn) {
      drill = DRILLS.list.find((d) => d.id === id) ?? DRILLS.list[0];
      onResult = fn;
      t = 0;
      tries = [];
      result = null;
      hold = null;
      rng = new Rng(`drill:${id}:${Date.now() % 1e5}`);
      nextZone();
    },
    enter() {
    },
    update(dt) {
      if (!result) t += dt;
    },
    onBack() {
      onLeave();
      return true;
    },
    onTap(p) {
      layoutRects();
      if (hitRect(p, rects.back)) return void onLeave();
      if (result) {
        if (hitRect(p, rects.done)) onLeave();
        return;
      }
      attempt();
    },
    render(ctx) {
      layoutRects();
      const f = renderer.full;
      ctx.fillStyle = C.bg;
      ctx.fillRect(f.x, f.y, f.w, f.h);
      const sr = layout.safeRect;
      const cx = sr.x + sr.w / 2;
      drawButton(ctx, rects.back, "Back");
      if (!drill) return;
      text(ctx, drill.label, cx, sr.y + 200, { size: S.major, bold: true, align: "center" });
      para(ctx, drill.line, sr.x + 60, sr.y + 300, sr.w - 120, { size: S.body, color: C.textMuted, align: "center" });
      const b = rects.bar;
      panel(ctx, { x: b.x - 10, y: b.y - 10, w: b.w + 20, h: b.h + 20 }, { radius: 30 });
      ctx.fillStyle = C.good;
      ctx.fillRect(b.x + zone.a * b.w, b.y, (zone.b - zone.a) * b.w, b.h);
      const mx = b.x + marker() * b.w;
      ctx.fillStyle = C.outline;
      ctx.fillRect(mx - 8, b.y - 30, 16, b.h + 60);
      for (let i = 0; i < DRILLS.tries; i++) {
        const x = cx + (i - (DRILLS.tries - 1) / 2) * 90;
        const y = b.y + b.h + 120;
        ctx.beginPath();
        ctx.arc(x, y, 28, 0, Math.PI * 2);
        ctx.fillStyle = i < tries.length ? tries[i] ? C.good : C.bad : C.panel;
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = C.outline;
        ctx.stroke();
      }
      if (!result) {
        drawButton(ctx, rects.tap, "Tap when the marker is in the green", { accent: C.progress });
        return;
      }
      const r = result;
      const stars = `${"★".repeat(r.stars)}${"☆".repeat(3 - r.stars)}`;
      text(ctx, stars, cx, b.y + b.h + 220, { size: S.major, bold: true, align: "center", color: C.actionDark });
      const a = r.applied;
      const line = !a ? `${r.hits} of ${DRILLS.tries}` : a.counted ? `${r.hits} of ${DRILLS.tries}: +${a.xp} XP for the squad${a.mastery ? " (mastery bonus!)" : ""}` : `${r.hits} of ${DRILLS.tries}. Already counted this week: practice only.`;
      para(ctx, line, sr.x + 60, b.y + b.h + 320, sr.w - 120, { size: S.body, bold: true, align: "center" });
      drawButton(ctx, rects.done, "Done", { accent: C.good });
    },
    rectOf(id) {
      layoutRects();
      if (id === "done" && !result) return null;
      if (id === "tap" && result) return null;
      return rects[id] ?? null;
    }
  };
}
export {
  createDrillScreen,
  starsFor
};
