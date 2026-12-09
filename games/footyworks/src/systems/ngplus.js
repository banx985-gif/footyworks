import { ENDING, GRADE_BANDS, CATEGORIES, NG } from "../../data/ngplus.js";
import { FACILITIES } from "../../data/facilities.js";
import { TIER_MEMBERS } from "../../data/finance.js";
import { DRAFT } from "../../data/draft.js";
import { SECOND, positionById } from "../../data/positions.js";
import { MENTOR_RULES } from "../../data/legacy.js";
import { GOD_IDS, godById } from "../../data/gods.js";
import { Rng } from "../../../../core/Rng.js";
import { newCampaign } from "./club.js";
import { listOf, overall, makePlayer } from "./squad.js";
import { nameFor } from "./players.js";
import { hallOf } from "./legacy.js";
import { recordsOf } from "./achievements.js";
import { doneCount } from "./research.js";
import { facLevel } from "./facilities.js";
import { sponsorsOf } from "./sponsors.js";
import { balanceOf, membersOf } from "./finance.js";
import { tierOf as memberTier } from "../../data/finance.js";
import { arriveGod } from "./gods.js";
const year = (data) => data.date?.year ?? 1;
const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));
const NORMAL = FACILITIES.filter((f) => Number(f.id.slice(1)) <= 33).map((f) => f.id);
const lineOf = (pos) => pos === "RK" ? "ruck" : positionById(pos)?.line ?? "mid";
const gradeOf = (total) => GRADE_BANDS.find((b) => total < b.below).grade;
const oppBonus = (data) => NG.opponents[Math.min(NG.max, data?.ngPlus ?? 0)] ?? 0;
function gradeRun(data) {
  const r = recordsOf(data);
  const list = listOf(data).filter((p) => !p.god && p.fit !== "retired");
  const yrs = Object.values(r.years ?? {});
  const top4 = yrs.filter((t) => t.ladder && t.ladder <= 4).length;
  const finalsWins = yrs.reduce((t, y) => t + (y.finalsWins ?? 0), 0);
  const h = hallOf(data);
  const sp = sponsorsOf(data).history ?? [];
  const found = (data.secretsFound ?? []).length;
  const scores = {
    climb: clamp(((r.bestTier ?? 1) - 1) * 15 + Math.min(40, (r.premiershipYears ?? []).length * 5)),
    finals: clamp(top4 * 4 + finalsWins * 2),
    development: clamp(list.filter((p) => overall(p) >= 75).length * 8),
    draft: clamp(list.filter((p) => p.drafted && overall(p) >= 70).length * 10),
    legacy: clamp(h.members.length * 15 + h.legacy.length * 10),
    club: clamp(NORMAL.filter((id) => facLevel(data, id) >= 3).length / NORMAL.length * 50 + doneCount(data) / 36 * 50),
    money: clamp((balanceOf(data) > 0 ? 40 : 0) + sp.filter((x) => x.met).length * 3),
    culture: clamp(memberTier(membersOf(data)).index / (TIER_MEMBERS.length - 1) * 80 + Math.min(20, r.fullHouses ?? 0)),
    discovery: clamp(found * 3)
  };
  const bonus = (data.secretsFound ?? []).includes(ENDING.hisSecret) ? ENDING.hisBonus : 0;
  const total = Math.min(100, Math.round(CATEGORIES.reduce((t, c) => t + scores[c.id], 0) / CATEGORIES.length) + bonus);
  return { grade: gradeOf(total), total, scores, bonus };
}
function endingTurn(data, toYear) {
  const out = [];
  if (toYear === ENDING.year + 1 && !data.grade) {
    const g = gradeRun(data);
    data.grade = { ...g, year: ENDING.year, ng: data.ngPlus ?? 0, tokens: NG.tokens[g.grade] ?? 0 };
    out.push({ kind: "ending", grade: g.grade, tokens: data.grade.tokens, text: `Twenty-five years: the verdict is ${g.grade} (${g.total} of 100). Club → Records → Verdict.${(data.ngPlus ?? 0) < NG.max ? " New Game+ is open." : ""}` });
  }
  if ((data.secretsFound ?? []).includes("SEC-SEA-10")) {
    const r = recordsOf(data);
    const last = toYear - 1;
    const ys = new Set((r.premiershipYears ?? []).filter((y) => (r.years?.[y]?.league ?? "country") === "premier"));
    if (ys.has(last) && ys.has(last - 1) && ys.has(last - 2) && !(r.awards ?? []).some((a) => a.id === "AW12" && a.year === last)) {
      r.awards = [...r.awards ?? [], { id: "AW12", year: last, players: [] }];
      out.push({ kind: "honours", text: `Dynasty Honour: three Premier flags in a row (to Year ${last}).` });
    }
  }
  return out;
}
function canStartNg(data) {
  const n = data?.ngPlus ?? 0;
  if (!data?.grade) return { ok: false, why: "New Game+ opens with the Year-25 verdict", next: n + 1 };
  if (n >= NG.max) return { ok: false, why: "New Game+ 3 is the last", next: n };
  return { ok: true, next: n + 1 };
}
const ngCandidates = (data) => [...hallOf(data).members].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
function setupOf(data) {
  const c = data.club;
  return {
    club: c.name,
    coach: c.coach,
    region: c.region,
    primary: c.colours.primary,
    secondary: c.colours.secondary,
    third: c.colours.third ?? null,
    template: c.crest.template,
    symbol: c.crest.symbol,
    pattern: c.guernsey.pattern,
    accent: c.accent,
    founder: c.founder.id
  };
}
function legacyProspect(child, m, rng) {
  const list = listOf(child);
  const nums = new Set(list.map((x) => x.num));
  let num = 1;
  while (nums.has(num)) num++;
  const pos = m.positions?.[0] ?? "UT";
  const p = makePlayer(rng, { id: `NG${child.ngPlus}-L1`, num, positions: [pos, SECOND[pos] ?? null], strength: 50 });
  p.name = nameFor(rng, new Set(list.map((x) => x.name)));
  p.age = NG.prospectAge[0] + Math.floor(rng.next() * (NG.prospectAge[1] - NG.prospectAge[0] + 1));
  p.morale = DRAFT.rookieMorale;
  p.dev = { pot: NG.prospectPot, late: false, legacy: 5 };
  p.legacy = { of: m.name, id: m.id, ng: child.ngPlus };
  p.salary = DRAFT.rookieSalary[0];
  p.contract = { years: 3, role: "dev" };
  p.joined = 1;
  list.push(p);
  return p;
}
function startNg(parent, { legacyId = null, mentorId = null, now = Date.now() } = {}) {
  const can = canStartNg(parent);
  if (!can.ok) return { ok: false, why: can.why };
  const n = can.next;
  const hall = hallOf(parent);
  const pick = (id) => hall.members.find((m) => m.id === id) ?? null;
  const legacy = n >= NG.legacyFrom ? pick(legacyId) ?? ngCandidates(parent)[0] ?? null : null;
  const mentor = n >= NG.mentorFrom ? pick(mentorId) ?? ngCandidates(parent).find((m) => m.id !== legacy?.id) ?? legacy : null;
  const child = newCampaign(setupOf(parent), now);
  if (child.seed === parent.seed) child.seed = `${parent.seed}+${n}`;
  child.ngPlus = n;
  child.parent = { seed: parent.seed, ngPlus: parent.ngPlus ?? 0, club: parent.club.name, grade: parent.grade?.grade ?? null, year: year(parent) };
  child.secretsFound = [...parent.secretsFound ?? []];
  const h = hallOf(child);
  h.members = hall.members.map((m) => ({ ...m, positions: [...m.positions ?? []], awards: [...m.awards ?? []], legacyDone: true, carried: true }));
  const r = recordsOf(child);
  const pr = recordsOf(parent);
  r.pastRuns = [...pr.pastRuns ?? [], { club: parent.club.name, ngPlus: parent.ngPlus ?? 0, grade: parent.grade?.grade ?? null, total: parent.grade?.total ?? null, premierships: (pr.premiershipYears ?? []).length, bestTier: pr.bestTier ?? 1, years: year(parent) }];
  const rng = new Rng(`ngplus:${child.seed}`);
  const lines = [];
  if (legacy) {
    const p = legacyProspect(child, legacy, rng);
    h.legacy = [{ year: 1, of: legacy.name, prospect: p.id, name: p.name, ng: n }];
    lines.push(`${p.name}, ${legacy.name}’s Legacy Prospect, joins the list.`);
  }
  if (mentor) {
    const line = lineOf(mentor.positions?.[0]);
    h.mentor = { id: mentor.id, name: mentor.name, line, from: 1, until: MENTOR_RULES.years, legacy: true };
    lines.push(`${mentor.name} is the Legacy mentor for the ${MENTOR_RULES.lines[line]}.`);
  }
  const gods = GOD_IDS.filter((id) => listOf(parent).some((p) => p.god === id));
  const came = gods.filter((id) => arriveGod(child, id, new Set(gods)).ok).map((id) => godById(id).name);
  if (came.length) lines.push(`${came.length > 1 ? `${came.slice(0, -1).join(", ")} and ${came.at(-1)} follow` : `${came[0]} follows`} the club.`);
  if (parent.ceo) child.ceo = { since: 1 };
  return { ok: true, data: child, ngPlus: n, legacy: legacy?.id ?? null, mentor: mentor?.id ?? null, lines };
}
function checkNgPlus() {
  const errors = [];
  if (CATEGORIES.length !== 9) errors.push("bible §35: nine categories");
  if (GRADE_BANDS.map((b) => b.grade).join(",") !== "C,B,A,S,S+") errors.push("bible §35: C / B / A / S / S+");
  if (NG.max !== 3 || NG.opponents.length !== 4) errors.push("bible §34: NG+1–3");
  for (let i = 1; i < NG.opponents.length; i++) if (!(NG.opponents[i] > NG.opponents[i - 1])) errors.push("opponents get stronger each level");
  for (const b of GRADE_BANDS) if (!(b.grade in NG.tokens)) errors.push(`tokens for ${b.grade}`);
  return { ok: !errors.length, errors };
}
export {
  canStartNg,
  checkNgPlus,
  endingTurn,
  gradeOf,
  gradeRun,
  ngCandidates,
  oppBonus,
  setupOf,
  startNg
};
