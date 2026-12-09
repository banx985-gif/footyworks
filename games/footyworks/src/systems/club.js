import { seasonOf, whenText } from "./season.js";
import { financeOf } from "./finance.js";
import { founderById, regionById, colourById, templateById, symbolById, patternById, paletteById, GROUPS, FOUNDER_FLAG, START } from "../../data/setup.js";
import { staffById } from "../../data/staff.js";
import { leagueById } from "../../data/leagues.js";
import { RANK_RULES } from "../../data/promotion.js";
function newCampaign(setup, now = Date.now()) {
  const founder = founderById(setup.founder);
  if (!founder) throw new Error(`Unknown founder ${setup.founder}`);
  if (!colourById(setup.primary) || !colourById(setup.secondary)) throw new Error("Unknown club colour");
  if (setup.primary === setup.secondary) throw new Error("Club colours must differ");
  if (setup.third && !colourById(setup.third)) throw new Error("Unknown third colour");
  if (!String(setup.club ?? "").trim() || !String(setup.coach ?? "").trim()) throw new Error("A club needs a name and a coach");
  const data = {
    club: {
      name: setup.club.trim(),
      coach: setup.coach.trim(),
      region: regionById(setup.region).id,
      colours: { primary: setup.primary, secondary: setup.secondary, third: setup.third || null },
      crest: { template: templateById(setup.template).id, symbol: symbolById(setup.symbol).id },
      guernsey: { pattern: patternById(setup.pattern).id },
      accent: paletteById(setup.accent).id,
      founder: { id: founder.id, [FOUNDER_FLAG]: true },
      createdAt: now
    },
    seed: `footyworks-${now}`,
    date: { year: START.year, round: START.round, day: 1, progress: 0, speed: 1 },
    // Milestone 2: day of the year 1–336
    league: START.league,
    rank: START.rank,
    ladder: null,
    // ladder position: no season played yet
    playSec: 0,
    ngPlus: 0,
    grade: null
    // the Year-25 ending grade (Milestone 28: { grade, total, scores, year, ng, tokens } from src/systems/ngplus.js)
  };
  seasonOf(data);
  financeOf(data);
  return data;
}
function slotSummary(data) {
  const c = data.club;
  const f = founderById(c.founder.id);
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
    founderId: c.founder.id,
    founderName: f?.name ?? c.founder.id,
    founderGroup: f ? GROUPS[f.group].name : "",
    year: data.date.year,
    round: data.date.round,
    when: whenText(data.date.day ?? 1),
    // Milestone 2: 'Pre-season', 'Round 3', 'Finals Week 1', 'Off-season'…
    league: data.league,
    ladder: data.ladder ?? null,
    rank: data.rank ?? null,
    ngPlus: data.ngPlus ?? 0,
    playSec: data.playSec ?? 0,
    grade: data.grade?.grade ?? null
    // Milestone 28: the verdict's letter (data.grade is { grade, total, scores … })
  };
}
function validateCampaign(data) {
  const p = [];
  if (!data || typeof data !== "object") return ["no data"];
  if (!data.club?.name) p.push("club has no name");
  if (!data.club?.coach) p.push("club has no coach");
  if (!founderById(data.club?.founder?.id)) p.push("unknown founder");
  if (!data.club?.colours?.primary || !data.club?.colours?.secondary) p.push("club colours missing");
  if (!(data.date?.year >= 1)) p.push("bad date");
  if (data.date?.day != null && !(data.date.day >= 1 && data.date.day <= 336)) p.push("bad day of the year");
  if (Array.isArray(data.list) && data.list.length > 34) p.push("list over 34");
  if (data.draft && (!Array.isArray(data.draft.pool) || !Array.isArray(data.draft.made))) p.push("draft broken");
  if (data.league != null && !leagueById(data.league)) p.push("unknown league");
  if (data.rank != null && !RANK_RULES.ranks.includes(data.rank)) p.push("unknown Club Rank");
  for (const [role, h] of Object.entries(data.staff?.hired ?? {})) if (h && staffById(h.id)?.role !== role) p.push(`staff ${role} broken`);
  if (Array.isArray(data.list)) {
    const ids = data.list.map((x) => x?.id);
    if (ids.some((id) => !id)) p.push("a list player has no id");
    if (new Set(ids).size !== ids.length) p.push("a player is on the list twice");
    const fa = new Set((data.contracts?.freeAgents ?? []).map((x) => x.id));
    if (ids.some((id) => fa.has(id))) p.push("a player is both on the list and a free agent");
  }
  if (data.draft && Array.isArray(data.draft.made)) {
    const made = data.draft.made.map((m) => m.prospect).filter(Boolean);
    if (new Set(made).size !== made.length) p.push("a prospect drafted twice");
  }
  if (data.pending != null && !PENDING_KINDS.includes(data.pending.kind)) p.push("unknown pending moment");
  return p;
}
const PENDING_KINDS = ["round", "finals", "draft", "honours", "expo"];
const SAVE_MIGRATIONS = {};
const roundText = (round, when = null) => when || (round > 0 ? `Round ${round}` : "Pre-season");
const playTime = (sec) => {
  const m = Math.floor((sec ?? 0) / 60);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
};
export {
  PENDING_KINDS,
  SAVE_MIGRATIONS,
  newCampaign,
  playTime,
  roundText,
  slotSummary,
  validateCampaign
};
