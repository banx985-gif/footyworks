import { QUARTER_SEC, FIELD } from "../../data/match.js";
const MOMENT_CAP = 5;
const PER_EARLY_QUARTER = 1;
const QUARTER_KINDS = [["setShot"], ["bigMark"], ["setShot"], ["setShot", "bigMark", "centre", "lastTwo", "comeback"]];
const MIN_GAP = 40;
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
function createMoments(m, { team = 0 } = {}) {
  const st = { asked: 0, lastAt: -1e9, active: null, seen: /* @__PURE__ */ new Set(), log: [] };
  const goalOf = (t) => ({ x: m.teams[t].dir * FIELD.halfLength, y: 0 });
  const margin = () => m.score(team) - m.score(1 - team);
  const lastQ = () => m.quarter === 4;
  const nearestMate = (x, y) => m.players.filter((p) => p.team === team).reduce((a, b) => dist(a.x, a.y, x, y) <= dist(b.x, b.y, x, y) ? a : b);
  function check() {
    if (st.active || m.done || m.phase === "break" || st.asked >= MOMENT_CAP || m.time - st.lastAt < MIN_GAP) return null;
    if (m.quarter < 4 && st.log.filter((x) => x.q === m.quarter).length >= PER_EARLY_QUARTER) return null;
    const b = m.ball;
    const h = b.holder;
    let mo = null;
    if (h && h.team === team && h.setShot > 0 && m.inRange(h)) {
      const after = m.qTime >= QUARTER_SEC;
      mo = { kind: "setShot", key: `set:${h.id}:${m.events.length}`, player: h, title: after ? "After the siren!" : "Set shot", line: `${h.name} lines up from ${Math.round(dist(h.x, h.y, goalOf(team).x, 0))} m. Take the kick?` };
    } else if (b.state === "air" && b.kind === "kick" && b.team === team && b.T - b.t > 1.1 && dist(b.from.x, b.from.y, b.to.x, b.to.y) >= 30) {
      const g = goalOf(team);
      if (dist(b.to.x, b.to.y, g.x, g.y) <= FIELD.fifty) {
        const p = nearestMate(b.to.x, b.to.y);
        mo = { kind: "bigMark", key: `mark:${m.events.length}:${Math.round(b.to.x)}`, player: p, title: "Big mark", line: `It's coming down to ${p.name} in the forward 50. Take the grab?` };
      }
    } else if (lastQ() && m.phase === "stoppage" && m.stoppage?.kind === "centre" && Math.abs(margin()) <= 18) {
      const p = m.players.find((q) => q.team === team && q.ruck) ?? nearestMate(0, 0);
      mo = { kind: "centre", key: `centre:${m.events.length}`, player: p, title: "Centre bounce", line: `${Math.abs(margin()) <= 6 ? "Anyone’s game" : margin() > 0 ? "Hold them off" : "Win it back"}: take the ruck and win the clearance?` };
    } else if (lastQ() && m.qTime >= QUARTER_SEC * 0.9 && m.qTime < QUARTER_SEC && Math.abs(margin()) <= 12 && m.phase === "play") {
      const atk = margin() <= 0;
      mo = { kind: "lastTwo", key: "lastTwo", player: nearestMate(b.x, b.y), title: "Last two minutes", line: atk ? `${margin() === 0 ? "Scores level" : `Down by ${-margin()}`}: take control and go for the win?` : `Up by ${margin()}: take control and hold on?` };
    } else if (lastQ() && m.qTime < 12 && margin() < 0 && margin() >= -24) {
      mo = { kind: "comeback", key: "comeback", player: nearestMate(b.x, b.y), title: "Comeback time", line: `Down by ${-margin()} at the last change. Take control for a minute?` };
    }
    if (!mo || st.seen.has(mo.key) || !QUARTER_KINDS[m.quarter - 1].includes(mo.kind)) return null;
    return mo;
  }
  function answer(mo, yes) {
    st.seen.add(mo.key);
    st.asked++;
    st.lastAt = m.time;
    st.log.push({ kind: mo.kind, yes: !!yes, at: m.time, q: m.quarter });
    if (yes) st.active = { ...mo, from: m.elapsed, landed: null };
    return st.active;
  }
  function over() {
    const a = st.active;
    if (!a) return false;
    const b = m.ball;
    let done = false;
    if (m.done || m.phase === "break") done = true;
    else if (a.kind === "setShot" || a.kind === "bigMark") {
      const settled = b.state !== "air" && !(b.holder && b.holder.team === team && b.holder.setShot > 0) && !(b.holder && b.holder === m.user.player);
      if (settled || m.phase === "goalReset") a.landed ??= m.elapsed;
      else a.landed = null;
      done = a.landed != null && m.elapsed - a.landed >= 1.2;
      if (m.elapsed - a.from > 25) done = true;
    } else if (a.kind === "centre") done = m.phase !== "stoppage" && m.elapsed - a.from > 7 || m.elapsed - a.from > 14;
    else if (a.kind === "lastTwo") done = m.qTime >= QUARTER_SEC && m.phase !== "play";
    else if (a.kind === "comeback") done = m.elapsed - a.from >= 60 || margin() > 0;
    if (done) st.active = null;
    return done;
  }
  return {
    check,
    answer,
    over,
    get active() {
      return st.active;
    },
    get asked() {
      return st.asked;
    },
    get log() {
      return st.log;
    }
  };
}
export {
  MIN_GAP,
  MOMENT_CAP,
  PER_EARLY_QUARTER,
  QUARTER_KINDS,
  createMoments
};
