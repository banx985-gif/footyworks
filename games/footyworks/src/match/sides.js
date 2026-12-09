import { Rng } from "../../../../core/Rng.js";
import { ROLES } from "../../data/match.js";
import { founderById } from "../../data/setup.js";
import { ROLE_POSITION, SECOND } from "../../data/positions.js";
const SHAPE = {
  def: [0, 0, 6, 0, 6],
  mid: [0, 6, 0, 8, 2],
  fwd: [8, 0, 3, 0, 2],
  ruck: [-6, 0, 16, 2, 0]
};
const FOUNDER_ROLE = { KD: "FB", RD: "HBFL", MF: "C", RU: "RK", FW: "FF" };
const STAT_KEYS = ["kick", "hands", "contest", "athletic", "iq"];
const BENCH = ["HBF", "IM", "W", "HFF", "RK"];
const BENCH_LINE = ["def", "mid", "mid", "fwd", "mid"];
function makeSide({ id, name, short = null, colours, strength = 50, seed = 1, founderId = null }) {
  const rng = new Rng(`side:${seed}:${id}`);
  const founder = founderId ? founderById(founderId) : null;
  const players = ROLES.map((r, i) => {
    const shape = r.ruck ? SHAPE.ruck : SHAPE[r.line];
    const pos = ROLE_POSITION[r.id];
    const p = { id: `${id}-${r.id}`, name: `No. ${i + 1}`, num: i + 1, role: r.id, positions: [pos, SECOND[pos]].filter(Boolean) };
    STAT_KEYS.forEach((k, j) => {
      p[k] = Math.round(Math.max(15, Math.min(95, strength + shape[j] + (rng.next() + rng.next() + rng.next() - 1.5) * 16)));
    });
    return p;
  });
  if (founder) {
    const p = players.find((x) => x.role === FOUNDER_ROLE[founder.group]);
    p.name = founder.name;
    p.founder = true;
    for (const k of STAT_KEYS) p[k] = Math.min(95, p[k] + 8);
  }
  const bench = BENCH.map((pos, i) => {
    const shape = pos === "RK" ? SHAPE.ruck : SHAPE[BENCH_LINE[i]];
    const p = { id: `${id}-I${i + 1}`, name: `No. ${19 + i}`, num: 19 + i, positions: [pos, SECOND[pos]].filter(Boolean) };
    STAT_KEYS.forEach((k, j) => {
      p[k] = Math.round(Math.max(15, Math.min(95, strength - 2 + shape[j] + (rng.next() + rng.next() + rng.next() - 1.5) * 16)));
    });
    return p;
  });
  return { id, name, short: short ?? name.split(" ").slice(-1)[0], colours, players, bench };
}
const sideRating = (side) => Math.round(side.players.reduce((t, p) => t + STAT_KEYS.reduce((u, k) => u + p[k], 0) / 5, 0) / side.players.length);
export {
  makeSide,
  sideRating
};
