import { FIELD } from "../../data/match.js";
import { PHONE_OVAL } from "../../data/art.js";
const SQ = 0.82;
function makeView({ cx, cy, s, camX = 0, camY = 0, sq = SQ }) {
  return {
    s,
    sq,
    toScreen: (x, y, z = 0) => ({ x: cx + (y - camY) * s, y: cy - (x - camX) * s * sq - z * s * 0.9 })
  };
}
function drawOvalStandIn(ctx, view, art = null) {
  const { s, sq: SQ2 } = view;
  const c = view.toScreen(0, 0);
  const rx = FIELD.halfWidth * s;
  const ry = FIELD.halfLength * s * SQ2;
  if (art?.key && art.assets?.has(art.key)) {
    const P = PHONE_OVAL;
    const kx = s / P.pxPerM;
    const ky = s * SQ2 / (P.pxPerM * P.sq);
    art.assets.draw(ctx, art.key, c.x - P.w / 2 * kx, c.y - P.h / 2 * ky, P.w * kx, P.h * ky);
    ctx.save();
    drawLines(ctx, view, c, rx, ry);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, rx + 3 * s, ry + 3 * s * SQ2, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#5E9E46";
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#74B556";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  const band = 10 * s * SQ2;
  for (let y = c.y - ry; y < c.y + ry; y += band * 2) ctx.fillRect(c.x - rx, y, rx * 2, band);
  ctx.restore();
  drawLines(ctx, view, c, rx, ry);
  ctx.restore();
}
function drawLines(ctx, view, c, rx, ry) {
  const { s, sq: SQ2 } = view;
  ctx.strokeStyle = "rgba(255,255,255,0.92)";
  ctx.lineWidth = Math.max(2, 0.35 * s);
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  const sq = FIELD.centreSquare;
  const a = view.toScreen(sq, -sq);
  const b = view.toScreen(-sq, sq);
  ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
  for (const r of [5, 1.5]) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, r * s, r * s * SQ2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  const l0 = view.toScreen(0, -3);
  const l1 = view.toScreen(0, 3);
  ctx.moveTo(l0.x, l0.y);
  ctx.lineTo(l1.x, l1.y);
  ctx.stroke();
  for (const end of [1, -1]) {
    const g = view.toScreen(end * FIELD.halfLength, 0);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.beginPath();
    ctx.ellipse(g.x, g.y, FIELD.fifty * s, FIELD.fifty * s * SQ2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    const q0 = view.toScreen(end * FIELD.halfLength, -FIELD.goalHalf);
    const q1 = view.toScreen(end * (FIELD.halfLength - FIELD.goalSquare), FIELD.goalHalf);
    ctx.strokeRect(Math.min(q0.x, q1.x), Math.min(q0.y, q1.y), Math.abs(q1.x - q0.x), Math.abs(q1.y - q0.y));
  }
}
const POST_ART = {
  goal: { key: "prop_02", crop: { x: 0.366, y: 0.014, w: 0.097, h: 0.968 }, aspect: 0.097 * 1536 / (0.968 * 1024) },
  behind: { key: "prop_03", crop: { x: 0.336, y: 0.079, w: 0.14, h: 0.864 }, aspect: 0.14 * 1536 / (0.864 * 1024) }
};
const BALL_CROP = { x: 0.22, y: 0.255, w: 0.63, h: 0.57 };
function drawPostsStandIn(ctx, view, end, assets = null) {
  const s = view.s;
  for (const [y, tall] of [[-FIELD.behindHalf, 6], [-FIELD.goalHalf, 10], [FIELD.goalHalf, 10], [FIELD.behindHalf, 6]]) {
    const base = view.toScreen(end * FIELD.halfLength, y);
    const top = view.toScreen(end * FIELD.halfLength, y, tall);
    const post = tall > 8 ? POST_ART.goal : POST_ART.behind;
    if (assets?.has(post.key)) {
      const h = base.y - top.y;
      const w = h * post.aspect;
      assets.drawCrop(ctx, post.key, post.crop, { x: base.x - w / 2, y: top.y, w, h });
      continue;
    }
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = Math.max(2, (tall > 8 ? 0.5 : 0.35) * s);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}
function drawFootballerStandIn(ctx, x, y, h, { main, second, num = null, ring = null, clash = false, faceLeft = false }) {
  const w = h * 0.46;
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.7, w * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  if (ring) {
    ctx.strokeStyle = ring;
    ctx.lineWidth = Math.max(2, h * 0.07);
    ctx.beginPath();
    ctx.ellipse(x, y, w * 1.05, w * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#F7F7F2";
  ctx.fillRect(x - w * 0.36, y - h * 0.36, w * 0.3, h * 0.36);
  ctx.fillRect(x + w * 0.06, y - h * 0.36, w * 0.3, h * 0.36);
  const by = y - h * 0.78;
  const bh = h * 0.46;
  ctx.fillStyle = main;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x - w / 2, by, w, bh, w * 0.22);
  else ctx.rect(x - w / 2, by, w, bh);
  ctx.fill();
  ctx.fillStyle = second;
  ctx.fillRect(x - w / 2, by + bh * 0.4, w, bh * 0.2);
  ctx.strokeStyle = "rgba(30,24,20,0.75)";
  ctx.lineWidth = Math.max(1.5, h * 0.035);
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x - w / 2, by, w, bh, w * 0.22);
  else ctx.rect(x - w / 2, by, w, bh);
  ctx.stroke();
  ctx.fillStyle = "#E8B98F";
  ctx.beginPath();
  ctx.arc(x + (faceLeft ? -1 : 1) * w * 0.04, by - h * 0.12, h * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(30,24,20,0.6)";
  ctx.lineWidth = Math.max(1, h * 0.03);
  ctx.stroke();
  if (clash) {
    ctx.fillStyle = "#2A241F";
    ctx.beginPath();
    ctx.moveTo(x - h * 0.1, by - h * 0.36);
    ctx.lineTo(x + h * 0.1, by - h * 0.36);
    ctx.lineTo(x, by - h * 0.26);
    ctx.closePath();
    ctx.fill();
  }
  if (num != null && h >= 34) {
    ctx.fillStyle = second;
    ctx.font = `bold ${Math.round(h * 0.24)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(num), x, by + bh * 0.28);
  }
}
function drawBallStandIn(ctx, view, ball, assets = null) {
  const s = view.s;
  const g = view.toScreen(ball.x, ball.y);
  const b = view.toScreen(ball.x, ball.y, ball.z);
  const r = Math.max(5, 0.55 * s);
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(g.x, g.y, r * 1.1, r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  if (assets?.has("prop_01")) {
    const w = r * 2.9;
    assets.drawCrop(ctx, "prop_01", BALL_CROP, { x: b.x - w / 2, y: b.y - w * 0.9 / 2, w, h: w * 0.9 });
    return;
  }
  ctx.fillStyle = "#B5322A";
  ctx.strokeStyle = "#5A1712";
  ctx.lineWidth = Math.max(1.5, r * 0.22);
  ctx.beginPath();
  ctx.ellipse(b.x, b.y, r * 1.25, r * 0.8, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
function coloursClash(a, b) {
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2) < 90;
}
export {
  SQ,
  coloursClash,
  drawBallStandIn,
  drawFootballerStandIn,
  drawOvalStandIn,
  drawPostsStandIn,
  makeView
};
