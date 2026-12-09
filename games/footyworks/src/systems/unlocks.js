import { UNLOCKS, START_OPEN } from "../../data/unlock_tutorials.js";
const UNLOCK_BY_ID = Object.fromEntries(UNLOCKS.map((u) => [u.id, u]));
const kindsOf = (w) => w?.any ? w.any.flatMap(kindsOf) : w?.event ? [w.event] : [];
const EVENT_KINDS = new Set(UNLOCKS.flatMap((u) => kindsOf(u.when)));
function isUnlocked(data, id) {
  const u = data?.unlocks;
  if (!u || !UNLOCK_BY_ID[id]) return true;
  return u.open.includes(id);
}
const lockedLine = (id) => UNLOCK_BY_ID[id]?.locked ?? null;
function startUnlocks(data) {
  data.unlocks = { open: [], at: {}, seen: [] };
  return data.unlocks;
}
function openAll(data) {
  data.unlocks = { open: UNLOCKS.map((u) => u.id), at: { ...data.unlocks?.at ?? {} } };
  return data.unlocks;
}
function met(data, when, day, events = []) {
  if (!when) return true;
  if (when.any) return when.any.some((w) => met(data, w, day, events));
  const year = data.date?.year ?? 1;
  if (when.grade) return !!data.grade;
  if (when.day != null) return year > 1 || day >= when.day;
  if (when.wins != null) return (data.records?.wins ?? 0) >= when.wins;
  if (when.event) return (data.unlocks?.seen ?? []).includes(when.event) && (when.from == null || year > 1 || day >= when.from);
  return false;
}
function unlocksDay(data, day, events = []) {
  const u = data.unlocks;
  if (!u) return [];
  u.seen ??= [];
  for (const e of events) if (EVENT_KINDS.has(e.kind) && !u.seen.includes(e.kind)) u.seen.push(e.kind);
  const out = [];
  for (const x of UNLOCKS) {
    if (u.open.includes(x.id) || !met(data, x.when, day, events)) continue;
    u.open.push(x.id);
    u.at[x.id] = `Y${data.date?.year ?? 1} D${day}`;
    out.push({ kind: "unlock", id: x.id, title: x.title, text: x.toast });
    if (out.length >= 2) break;
  }
  return out;
}
function checkUnlocks(areas) {
  const errors = [];
  const seen = /* @__PURE__ */ new Set();
  for (const u of UNLOCKS) {
    if (seen.has(u.id)) errors.push(`${u.id} twice`);
    seen.add(u.id);
    if (START_OPEN.includes(u.id)) errors.push(`${u.id} is open from the start and an unlock`);
    if (!u.locked || !u.title || !u.toast || !u.steps?.length) errors.push(`${u.id}: reason, toast and steps`);
    for (const s of u.steps ?? []) if (!/^(bar|row|hud):\w+$|^sheet$/.test(s.point) || !s.text) errors.push(`${u.id}: step ${s.point}`);
    if (u.area && !(u.steps ?? []).some((s) => s.point === `row:${u.id}`)) errors.push(`${u.id}: no step points at its row`);
  }
  for (const a of areas ?? []) for (const r of a.rows) if (!START_OPEN.includes(r.id) && !seen.has(r.id)) errors.push(`row ${r.id} has no unlock`);
  return { ok: !errors.length, errors };
}
export {
  UNLOCK_BY_ID,
  checkUnlocks,
  isUnlocked,
  lockedLine,
  met,
  openAll,
  startUnlocks,
  unlocksDay
};
