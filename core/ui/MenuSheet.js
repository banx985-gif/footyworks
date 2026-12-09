import { THEME } from "../Theme.js";
const THEME_OUTLINE = () => THEME.color.outline;
const THEME_ACTION = () => THEME.color.action;
function menuSheet({ title = "Menu", subtitle = "", art = null, accent = void 0, groups = [], open, state = () => ({}) }) {
  const sections = [];
  for (const g of groups) {
    const buttons = [];
    for (const r of g.rows) {
      const st = state(r.id) ?? {};
      if (st.hidden) continue;
      buttons.push({
        id: `menu:${r.id}`,
        label: r.label,
        sub: st.locked ? st.locked : st.sub ?? r.line,
        icon: r.icon ?? null,
        locked: !!st.locked,
        badge: st.badge ?? null,
        onTap: () => {
          if (!st.locked) open(r.id);
        }
      });
    }
    if (buttons.length) sections.push({ title: g.title, columns: 1, buttons });
  }
  return { title, subtitle, art, accent, menuSheet: true, sections };
}
const menuRowIds = (groups) => groups.flatMap((g) => g.rows.map((r) => r.id));
function registerMenuIcon(assets, key, { tile = "#FFF6E5", bar = null, outline = null } = {}) {
  assets.setFallback(key, (ctx, x, y, w, h) => {
    const sz = Math.min(w, h);
    const ox = x + (w - sz) / 2;
    const oy = y + (h - sz) / 2;
    ctx.save();
    ctx.fillStyle = tile;
    ctx.strokeStyle = outline ?? THEME_OUTLINE();
    ctx.lineWidth = Math.max(2, sz * 0.05);
    ctx.beginPath();
    ctx.roundRect(ox + sz * 0.08, oy + sz * 0.08, sz * 0.84, sz * 0.84, sz * 0.18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = bar ?? THEME_ACTION();
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.roundRect(ox + sz * 0.24, oy + sz * (0.28 + i * 0.18), sz * 0.52, sz * 0.09, sz * 0.045);
      ctx.fill();
    }
    ctx.restore();
  });
}
export {
  menuRowIds,
  menuSheet,
  registerMenuIcon
};
