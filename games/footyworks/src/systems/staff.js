import { STAFF, STAFF_ROLES, STAFF_RULES, staffById, roleById } from "../../data/staff.js";
import { namedState } from "./named.js";
const RANKS = ["E", "D", "C", "B", "A", "S"];
const rankAtLeast = (rank, want) => RANKS.indexOf(rank ?? "E") >= RANKS.indexOf(want);
const YOUTH = /* @__PURE__ */ new Set(["youthXp", "youthGrowth"]);
function staffOf(data) {
  data.staff ??= {};
  const s = data.staff;
  s.hired ??= {};
  for (const id of STAFF_RULES.start) {
    const st = staffById(id);
    if (!(st.role in s.hired)) s.hired[st.role] = { id, matches: 0, since: data.date?.year ?? 1 };
  }
  return s;
}
const hiredOf = (data, role) => {
  const h = staffOf(data).hired[role];
  return h ? { ...h, staff: staffById(h.id) } : null;
};
function levelOf(entry) {
  const m = entry?.matches ?? 0;
  return STAFF_RULES.levelMatches.reduce((lv, need, i) => m >= need ? i + 1 : lv, 1);
}
const multOf = (entry) => STAFF_RULES.levelMult[levelOf(entry) - 1];
function staffPct(data, key, p = null) {
  if (!data) return 0;
  if (YOUTH.has(key) && !(p && (p.age ?? 24) <= STAFF_RULES.youthAge)) return 0;
  let pct = 0;
  for (const h of Object.values(staffOf(data).hired)) {
    if (!h) continue;
    const st = staffById(h.id);
    if (st?.effect.live && st.effect.key === key) pct += st.effect.pct * multOf(h);
  }
  return pct;
}
const staffMult = (data, key, p = null) => 1 + staffPct(data, key, p) / 100;
function eligibleStaff(data, s) {
  const e = s.eligibility;
  if (e.kind === "start") return true;
  if (e.kind === "league") return namedState(data).bestTier >= e.tier;
  if (e.kind === "rank") return rankAtLeast(data.rank, e.rank);
  return false;
}
const LEAGUE = ["", "Country League", "Regional League", "State League", "National Championship", "Premier Australian League"];
function needOfStaff(data, s) {
  const e = s.eligibility;
  if (e.kind === "start") return "Available from the start.";
  if (e.kind === "league") return `Reach the ${LEAGUE[e.tier]}.`;
  if (e.kind === "rank") return `Club Rank ${e.rank}.`;
  return "Locked: found through a secret.";
}
const wageOf = (s) => STAFF_RULES.wage[s.tier] ?? 0;
const signingOf = (s) => wageOf(s) * STAFF_RULES.signingMonths;
function staffWagesMonthly(data) {
  return Object.values(staffOf(data).hired).reduce((t, h) => t + (h ? wageOf(staffById(h.id) ?? { tier: "standard" }) : 0), 0);
}
function hire(data, id, pay = null, moneyScale = 1) {
  const s = staffById(id);
  if (!s) return { ok: false, why: "Unknown staff" };
  const now = hiredOf(data, s.role);
  if (now?.id === id) return { ok: false, why: `${s.name} already works here` };
  if (!eligibleStaff(data, s)) return { ok: false, why: needOfStaff(data, s) };
  const fee = Math.round(signingOf(s) * moneyScale);
  pay?.(fee, `Hired ${s.name} (${roleById(s.role).label})`);
  staffOf(data).hired[s.role] = { id, matches: 0, since: data.date?.year ?? 1 };
  return { ok: true, fee, left: now?.staff?.name ?? null };
}
function staffMatch(data) {
  const out = [];
  for (const h of Object.values(staffOf(data).hired)) {
    if (!h) continue;
    const before = levelOf(h);
    h.matches = (h.matches ?? 0) + 1;
    const after = levelOf(h);
    if (after > before) out.push({ kind: "squad", text: `${staffById(h.id).name} (${roleById(staffById(h.id).role).label}) reached level ${after}: their effect is stronger.` });
  }
  return out;
}
function staffRows(data) {
  return STAFF_ROLES.map((r) => {
    const h = hiredOf(data, r.id);
    return {
      role: r,
      hired: h,
      level: levelOf(h),
      candidates: STAFF.filter((s) => s.role === r.id).map((s) => ({ s, hired: h?.id === s.id, eligible: eligibleStaff(data, s), need: needOfStaff(data, s) }))
    };
  });
}
function checkStaff() {
  const errors = [];
  if (STAFF.length !== 25) errors.push(`${STAFF.length} staff, not 25`);
  if (new Set(STAFF.map((s) => s.id)).size !== STAFF.length) errors.push("duplicate ids");
  for (const r of STAFF_ROLES) {
    const inR = STAFF.filter((s) => s.role === r.id);
    if (inR.map((s) => s.tier).join() !== "standard,rare,elite,legendary,secret") errors.push(`${r.id}: tiers`);
  }
  for (const s of STAFF) {
    if (["legendary", "secret"].includes(s.tier) !== (s.eligibility.kind === "secret")) errors.push(`${s.id}: Legendary / Secret must be secret-locked`);
    if (s.portrait !== `assets/img_opt/staff/staff_portrait_${s.id.toLowerCase()}.webp`) errors.push(`${s.id}: portrait`);
    if (!/^chibi_\d\d_/.test(s.chibi.base)) errors.push(`${s.id}: chibi`);
    if (s.effect.live && !(s.effect.pct > 0)) errors.push(`${s.id}: a live effect needs a number`);
    if (!s.effect.live && !s.effect.later) errors.push(`${s.id}: say which system it waits for`);
  }
  for (const id of STAFF_RULES.start) if (staffById(id)?.eligibility.kind !== "start") errors.push(`${id}: not a start hire`);
  return errors;
}
export {
  checkStaff,
  eligibleStaff,
  hire,
  hiredOf,
  levelOf,
  multOf,
  needOfStaff,
  signingOf,
  staffMatch,
  staffMult,
  staffOf,
  staffPct,
  staffRows,
  staffWagesMonthly,
  wageOf
};
