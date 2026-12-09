import { NG } from "../../data/ngplus.js";
import { Rng } from "../../../../core/Rng.js";
import { clubById, leagueById } from "../../data/leagues.js";
import { ROLES } from "../../data/match.js";
import { makeList, autoPick, sideFrom, overallFor, byId } from "./squad.js";
import { personalise } from "./players.js";
function clubStrength(clubId, seed = "footyworks", ng = 0) {
  const c = clubById(clubId);
  const tier = leagueById(c.league).tier;
  return Math.round(42 + tier * 8 + new Rng(`strength:${seed}:${clubId}`).range(-4, 4)) + (NG.opponents[Math.min(NG.max, ng)] ?? 0);
}
const cache = /* @__PURE__ */ new Map();
const base = /* @__PURE__ */ new Map();
function baseList(data, clubId) {
  const k = `${data.seed}:${clubId}:${data.ngPlus ?? 0}`;
  if (!base.has(k)) {
    if (base.size > 200) base.clear();
    base.set(k, personalise(makeList(`${data.seed}:${clubId}`, null, clubStrength(clubId, data.seed, data.ngPlus ?? 0)).map((p) => ({ ...p, id: `${clubId}-${p.id}` })), `${data.seed}:${clubId}`));
  }
  return base.get(k);
}
function movesOf(data, clubId) {
  data.clubMoves ??= {};
  data.clubMoves[clubId] ??= { v: 0, out: [], in: [] };
  return data.clubMoves[clubId];
}
function changeClub(data, clubId, { out = [], add = [] }) {
  const m = movesOf(data, clubId);
  for (const id of out) {
    if (m.in.some((p) => p.id === id)) m.in = m.in.filter((p) => p.id !== id);
    else if (!m.out.includes(id)) m.out.push(id);
  }
  m.in.push(...add);
  m.v++;
}
function entry(data, clubId) {
  const mv = data.clubMoves?.[clubId];
  const k = `${data.seed}:${data.ngPlus ?? 0}:${clubId}:${mv ? `${mv.out.join()}|${mv.in.map((p) => p.id).join()}` : ""}`;
  let e = cache.get(k);
  if (!e) {
    const gen = baseList(data, clubId);
    const list = mv ? [...gen.filter((p) => !mv.out.includes(p.id)), ...mv.in] : gen;
    const sel = autoPick(list);
    const rating = Math.round(ROLES.reduce((t, r) => t + overallFor(byId(list, sel.roles[r.id]), r.id), 0) / ROLES.length * 10) / 10;
    e = { list, sel, rating };
    if (cache.size > 200) cache.clear();
    cache.set(k, e);
  }
  return e;
}
const clubListOf = (data, clubId) => entry(data, clubId).list;
const clubRating = (data, clubId) => entry(data, clubId).rating;
function clubSideOf(data, clubId) {
  const c = clubById(clubId);
  const e = entry(data, clubId);
  return sideFrom(e.list, e.sel, { id: c.id, name: c.name, colours: c.hex });
}
export {
  changeClub,
  clubListOf,
  clubRating,
  clubSideOf,
  clubStrength,
  movesOf
};
