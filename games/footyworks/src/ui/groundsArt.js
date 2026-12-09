import { THEME, font } from "../../../../core/Theme.js";
import { registerMenuIcon } from "../../../../core/ui/MenuSheet.js";
import { GRID, PATHS, COACH, MENU_ICON } from "../../data/grounds.js";
import { FACILITIES } from "../../data/facilities.js";
const C = THEME.color;
const PH = { grass: "#8CC66A", grassEdge: "#5E9C45", tile: "rgba(40,90,30,0.10)", path: "#E9D7AE", pathEdge: "#C9B184", oval: "#6DBA55", ovalLine: "#F7F3E8" };
function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${ch(n >> 16)},${ch(n >> 8 & 255)},${ch(n & 255)})`;
};
function drawLot(ctx, iso, cols = GRID.cols, assets = null) {
  if (assets && drawLotArt(ctx, iso, cols, assets)) return;
  ctx.save();
  const lot = iso.outline(0, 0, cols, GRID.rows);
  const edge = 26;
  poly(ctx, [lot[3], lot[2], lot[1], { x: lot[1].x, y: lot[1].y + edge }, { x: lot[2].x, y: lot[2].y + edge }, { x: lot[3].x, y: lot[3].y + edge }]);
  ctx.fillStyle = PH.grassEdge;
  ctx.fill();
  poly(ctx, lot);
  ctx.fillStyle = PH.grass;
  ctx.fill();
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = PH.tile;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let c = 1; c < cols; c++) {
    const a = iso.corner(c, 0);
    const b = iso.corner(c, GRID.rows);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  for (let r = 1; r < GRID.rows; r++) {
    const a = iso.corner(0, r);
    const b = iso.corner(cols, r);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
  for (const p of PATHS) {
    const w = p.w === GRID.cols ? cols : p.w;
    poly(ctx, iso.outline(p.col + 0.15, p.row + 0.15, w - 0.3, p.h - 0.3));
    ctx.fillStyle = PH.path;
    ctx.fill();
    ctx.strokeStyle = PH.pathEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}
const TILE_KEYS = ["grounds_tile_grass_a", "grounds_tile_grass_b", "grounds_tile_path_straight", "grounds_tile_path_cross", "grounds_edge_left", "grounds_edge_right"];
let lotCache = null;
function drawLotArt(ctx, iso, cols, assets) {
  if (!TILE_KEYS.map((k) => assets.has(k)).every(Boolean)) return false;
  if (typeof document === "undefined") return paintLotArt(ctx, iso, cols, assets);
  const x0 = iso.corner(0, GRID.rows).x - 2;
  const y0 = iso.corner(0, 0).y - 2;
  const w = iso.corner(cols, 0).x - x0 + 2;
  const h = iso.corner(cols, GRID.rows).y + 40 - y0;
  const key = `${cols}|${Math.round(x0)}|${Math.round(y0)}|${Math.round(w)}`;
  if (lotCache?.key !== key) {
    const k = Math.min(2, 4096 / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.ceil(w * k);
    c.height = Math.ceil(h * k);
    const x = c.getContext("2d");
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = "high";
    x.scale(k, k);
    x.translate(-x0, -y0);
    paintLotArt(x, iso, cols, assets);
    lotCache = { key, c };
  }
  ctx.drawImage(lotCache.c, x0, y0, w, h);
  return true;
}
function paintLotArt(ctx, iso, cols, assets) {
  const along = /* @__PURE__ */ new Set();
  const across = /* @__PURE__ */ new Set();
  for (const p of PATHS) {
    const w = p.w === GRID.cols ? cols : p.w;
    for (let c = p.col; c < p.col + w; c++) for (let r = p.row; r < p.row + p.h; r++) (p.h === 1 ? along : across).add(`${c},${r}`);
  }
  for (let r = 0; r < GRID.rows; r++) {
    for (let c = 0; c < cols; c++) {
      const [t, rt, b, l] = iso.outline(c, r, 1, 1);
      const box = { x: l.x, y: t.y, w: rt.x - l.x, h: b.y - t.y };
      const k = `${c},${r}`;
      const a = along.has(k), x = across.has(k);
      if (a && x) assets.draw(ctx, "grounds_tile_path_cross", box.x, box.y, box.w, box.h);
      else if (a) assets.draw(ctx, "grounds_tile_path_straight", box.x, box.y, box.w, box.h);
      else if (x) {
        ctx.save();
        ctx.translate(box.x + box.w, box.y);
        ctx.scale(-1, 1);
        assets.draw(ctx, "grounds_tile_path_straight", 0, 0, box.w, box.h);
        ctx.restore();
      } else assets.draw(ctx, r % 2 ? "grounds_tile_grass_b" : "grounds_tile_grass_a", box.x, box.y, box.w, box.h);
    }
  }
  const EDGE = { run: 0.846, deep: 24 };
  const face = (key, p0, p1, flip) => {
    const img = assets.get(key);
    if (!img) return;
    const W = img.naturalWidth, H = img.naturalHeight;
    const d = EDGE.deep / (H * (1 - EDGE.run));
    const lip = H * EDGE.run * (flip ? -1 : 1);
    ctx.save();
    ctx.transform((p1.x - p0.x) / W, (p1.y - p0.y - d * lip) / W, 0, d, p0.x, p0.y - (flip ? d * H * EDGE.run : 0));
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  };
  for (let c = 0; c < cols; c++) face("grounds_edge_left", iso.corner(c, GRID.rows), iso.corner(c + 1, GRID.rows));
  for (let r = GRID.rows; r > 0; r--) face("grounds_edge_right", iso.corner(cols, r), iso.corner(cols, r - 1), true);
  return true;
}
function stationShape(iso, s) {
  const [t, r, b, l] = iso.outline(s.at.col, s.at.row, s.size.w, s.size.h);
  const h = s.kind === "oval" ? 0 : s.tall;
  return [l, { x: l.x, y: l.y - h }, { x: t.x, y: t.y - h }, { x: r.x, y: r.y - h }, r, b];
}
function stationArtRect(iso, s, assets) {
  const [t, r, b, l] = iso.outline(s.at.col, s.at.row, s.size.w, s.size.h);
  const w = r.x - l.x;
  const h = w / (assets.aspect(s.art) || 1);
  return { x: l.x, y: b.y + 8 - h, w, h };
}
function pointInPoly(p, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i];
    const b = pts[j];
    if (a.y > p.y !== b.y > p.y && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
function drawStation(ctx, assets, iso, s, { highlight = false } = {}) {
  ctx.save();
  if (assets.has(s.art)) {
    const r = stationArtRect(iso, s, assets);
    assets.draw(ctx, s.art, r.x, r.y, r.w, r.h);
  } else if (s.kind === "oval") drawOvalStandIn(ctx, iso, s);
  else drawBlockStandIn(ctx, iso, s);
  if (highlight) {
    poly(ctx, stationShape(iso, s));
    ctx.strokeStyle = C.action;
    ctx.lineWidth = 8;
    ctx.stroke();
  }
  ctx.restore();
}
function drawBlockStandIn(ctx, iso, s) {
  const [t, r, b, l] = iso.outline(s.at.col, s.at.row, s.size.w, s.size.h);
  const h = s.tall;
  const up = (p) => ({ x: p.x, y: p.y - h });
  ctx.lineJoin = "round";
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 4;
  poly(ctx, [l, b, r, { x: r.x + 18, y: r.y + 10 }, { x: b.x + 18, y: b.y + 10 }, { x: l.x + 18, y: l.y + 10 }]);
  ctx.fillStyle = C.shade;
  ctx.fill();
  poly(ctx, [l, b, up(b), up(l)]);
  ctx.fillStyle = shade(s.tint, -0.18);
  ctx.fill();
  ctx.stroke();
  poly(ctx, [b, r, up(r), up(b)]);
  ctx.fillStyle = shade(s.tint, -0.32);
  ctx.fill();
  ctx.stroke();
  poly(ctx, [up(t), up(r), up(b), up(l)]);
  ctx.fillStyle = shade(s.tint, 0.25);
  ctx.fill();
  ctx.stroke();
  const d = iso.cellCenter(s.door.col, s.door.row);
  const dw = 46;
  const dx = Math.min(Math.max(d.x, l.x + dw), b.x - dw);
  const fy = l.y + (dx - l.x) / (b.x - l.x) * (b.y - l.y);
  ctx.fillStyle = shade(s.tint, -0.55);
  ctx.beginPath();
  ctx.roundRect(dx - dw / 2, fy - Math.min(96, h * 0.7), dw, Math.min(96, h * 0.7), [12, 12, 0, 0]);
  ctx.fill();
}
function drawOvalStandIn(ctx, iso, s) {
  const cx = (s.at.col + s.size.w / 2) * GRID.cell;
  const cy = (s.at.row + s.size.h / 2) * GRID.cell;
  const rx = (s.size.w / 2 - 0.35) * GRID.cell;
  const ry = (s.size.h / 2 - 0.35) * GRID.cell;
  const ring = (k) => {
    const pts = [];
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * Math.PI * 2;
      pts.push(iso.toWorld(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k));
    }
    return pts;
  };
  poly(ctx, ring(1));
  ctx.fillStyle = PH.oval;
  ctx.fill();
  ctx.strokeStyle = PH.ovalLine;
  ctx.lineWidth = 7;
  ctx.stroke();
  poly(ctx, ring(0.22));
  ctx.lineWidth = 4;
  ctx.stroke();
  for (const end of [-1, 1]) {
    const a = iso.toWorld(cx + end * rx * 0.97, cy - 70);
    const b = iso.toWorld(cx + end * rx * 0.97, cy + 70);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}
function drawStationTag(ctx, iso, s, zoom) {
  const [t] = iso.outline(s.at.col, s.at.row, s.size.w, s.size.h);
  const c = iso.cellCenter(s.at.col + s.size.w / 2 - 0.5, s.at.row + s.size.h / 2 - 0.5);
  const y = s.kind === "oval" ? c.y : Math.min(c.y, t.y) - s.tall - 20;
  const size = THEME.size.small / Math.max(0.6, zoom);
  ctx.save();
  ctx.font = font(size, true);
  const w = ctx.measureText(s.name).width + size * 1.1;
  const h = size * 1.6;
  ctx.fillStyle = C.chip;
  ctx.beginPath();
  ctx.roundRect(c.x - w / 2, y - h, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = C.textOnDark;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(s.name, c.x, y - h / 2);
  ctx.restore();
}
const SHEET = { columns: 8, back: 4, feetX: 138 / 256, feetY: 240 / 256, body: 220 / 256 };
const ANIMS = { idle: [0, 4, 4], walk: [1, 8, 10], work: [2, 6, 8], cheer: [3, 6, 8] };
const HALF = { suffix: "_half", belowFramePx: 150 };
const sheetKey = (name) => `walk_${name}`;
const sheetSrc = (name) => `assets/images/cast/${name}_sheet.png`;
const halfSrc = (name) => `assets/img_opt/cast/${name}_sheet${HALF.suffix}.webp`;
const loading = /* @__PURE__ */ new Map();
function sheetImage(assets, name, half) {
  const key = sheetKey(name) + (half ? HALF.suffix : "");
  const st = loading.get(key);
  if (st === "ready") return assets.get(key);
  if (!st) {
    loading.set(key, "loading");
    Promise.resolve(assets.loadOptional(key, half ? halfSrc(name) : sheetSrc(name))).then((img) => loading.set(key, img ? "ready" : "failed")).catch(() => loading.set(key, "failed"));
  }
  return null;
}
const walkerLoadState = () => Object.fromEntries(loading);
function drawWalker(ctx, assets, name, { x, y, h, anim = "idle", back = false, mirror = false, t = 0 }) {
  const shown = h / SHEET.body * Math.abs(ctx.getTransform?.().d ?? 1);
  let img = null;
  if (shown <= HALF.belowFramePx) {
    img = sheetImage(assets, name, true);
    if (!img && loading.get(sheetKey(name) + HALF.suffix) === "failed") img = sheetImage(assets, name, false);
  } else img = sheetImage(assets, name, false) ?? assets.get(sheetKey(name) + HALF.suffix);
  const iw = img?.naturalWidth || img?.width;
  if (!iw) return false;
  const fs = iw / SHEET.columns;
  const [row0, frames, fps] = ANIMS[anim] ?? ANIMS.idle;
  const row = row0 + (back ? SHEET.back : 0);
  const f = Math.floor(Math.max(0, t) * fps) % frames;
  const k = h / (SHEET.body * fs);
  const dw = fs * k;
  ctx.save();
  ctx.translate(x, y);
  if (mirror) ctx.scale(-1, 1);
  ctx.fillStyle = C.shade;
  ctx.beginPath();
  ctx.ellipse(0, 0, h * 0.2, h * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(img, f * fs, row * fs, fs, fs, -SHEET.feetX * dw, -SHEET.feetY * dw, dw, dw);
  ctx.restore();
  return true;
}
function drawWalkerStandIn(ctx, { x, y, h, color }) {
  ctx.save();
  ctx.fillStyle = C.shade;
  ctx.beginPath();
  ctx.ellipse(x, y, h * 0.2, h * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.strokeStyle = C.outline;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x - h * 0.16, y - h * 0.62, h * 0.32, h * 0.6, h * 0.12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#F2C9A0";
  ctx.beginPath();
  ctx.arc(x, y - h * 0.78, h * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
const ICON_WORDS = { ui_footy_04: "Sprint", ui_footy_11: "Swap", ui_footy_12: "Team", ui_footy_13: "Draft", ui_footy_14: "Trade", ui_footy_15: "Cap", ui_footy_16: "Ladder", ui_footy_17: "Finals", ui_footy_18: "Fixture", ui_footy_19: "Flag", ui_footy_20: "Fame", ui_footy_21: "Legacy", ui_footy_22: "Plans", ui_footy_23: "Members", ui_footy_24: "Club" };
const COACH_CARD = "fw_coach_card";
function registerGroundsFallbacks(assets, { accent = () => C.progress } = {}) {
  registerMenuIcon(assets, MENU_ICON);
  for (const s of FACILITIES) {
    assets.setFallback(s.art, (ctx, x, y, w, h) => {
      const z = Math.min(w, h);
      const ox = x + (w - z) / 2;
      const oy = y + (h - z) / 2;
      ctx.save();
      ctx.fillStyle = s.tint;
      ctx.strokeStyle = C.outline;
      ctx.lineWidth = Math.max(2, z * 0.04);
      ctx.beginPath();
      ctx.roundRect(ox + z * 0.06, oy + z * 0.06, z * 0.88, z * 0.88, z * 0.18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = C.textOnDark;
      ctx.font = font(z * 0.3, true);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(s.id, ox + z / 2, oy + z / 2, z * 0.8);
      ctx.restore();
    });
  }
  for (const [key, word] of Object.entries(ICON_WORDS)) {
    assets.setFallback(key, (ctx, x, y, w, h) => {
      const z = Math.min(w, h);
      ctx.save();
      ctx.fillStyle = C.panel;
      ctx.strokeStyle = C.outline;
      ctx.lineWidth = Math.max(2, z * 0.05);
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, z * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accent();
      ctx.font = font(z * 0.2, true);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(word, x + w / 2, y + h / 2, z * 0.74);
      ctx.restore();
    });
  }
  assets.setFallback(COACH_CARD, (ctx, x, y, w, h) => {
    const z = Math.min(w, h);
    if (!drawWalker(ctx, assets, COACH.sheet, { x: x + w / 2, y: y + (h + z * 0.9) / 2, h: z * 0.9, anim: "idle" })) drawWalkerStandIn(ctx, { x: x + w / 2, y: y + (h + z * 0.9) / 2, h: z * 0.85, color: accent() });
  });
}
export {
  COACH_CARD,
  HALF,
  drawLot,
  drawStation,
  drawStationTag,
  drawWalker,
  drawWalkerStandIn,
  halfSrc,
  pointInPoly,
  registerGroundsFallbacks,
  sheetKey,
  sheetSrc,
  stationArtRect,
  stationShape,
  walkerLoadState
};
