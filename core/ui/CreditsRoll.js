import { THEME, font } from "../Theme.js";
const SIZES = { heading: 44, line: 38, lineGap: 16, headingGap: 70 };
class CreditsRoll {
  constructor({ blocks = [], speed = 90, fast = 4 } = {}) {
    this.blocks = blocks;
    this.speed = speed;
    this.fast = fast;
    this.restart();
  }
  restart() {
    this.offset = 0;
    this.done = false;
  }
  // Height of everything, top to bottom.
  get contentHeight() {
    let h = 0;
    for (const b of this.blocks) h += this._height(b);
    return h;
  }
  _height(b) {
    if (b.image) return (b.h ?? 300) + 40;
    if (b.heading) return SIZES.heading + SIZES.headingGap - 20;
    if (b.line) return SIZES.line + SIZES.lineGap;
    return b.gap ?? 40;
  }
  update(dt, { fast = false, viewHeight = 1920 } = {}) {
    if (this.done) return;
    this.offset += dt * this.speed * (fast ? this.fast : 1);
    if (this.offset > this.contentHeight + viewHeight) this.done = true;
  }
  get progress() {
    return Math.min(1, this.offset / Math.max(1, this.contentHeight));
  }
  // The roll starts just below the rect and moves up through it.
  render(ctx, assets, rect, { color = THEME.color.text, headingColor = THEME.color.actionDark } = {}) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const cx = rect.x + rect.w / 2;
    let y = rect.y + rect.h - this.offset;
    for (const b of this.blocks) {
      const h = this._height(b);
      if (y + h > rect.y && y < rect.y + rect.h) {
        if (b.image) {
          const ih = b.h ?? 300;
          assets.drawContained(ctx, b.image, { x: rect.x + 40, y: y + 20, w: rect.w - 80, h: ih });
        } else if (b.heading) {
          ctx.font = font(SIZES.heading, true);
          ctx.fillStyle = headingColor;
          ctx.fillText(b.heading, cx, y + 30, rect.w - 60);
        } else if (b.line) {
          ctx.font = font(SIZES.line, !!b.bold);
          ctx.fillStyle = b.color ?? color;
          ctx.fillText(b.line, cx, y, rect.w - 60);
        }
      }
      y += h;
    }
    ctx.restore();
  }
}
export {
  CreditsRoll
};
