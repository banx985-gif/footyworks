const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const tone = (m, t, d, wave = "triangle", v = 1, extra = {}) => ({ wave, f: hz(m), t, d, v, ...extra });
const sweep = (f, f2, t, d, wave = "sine", v = 1, extra = {}) => ({ wave, f, f2, t, d, v, ...extra });
const arp = (notes, step, len, wave = "triangle", v = 1, from = 0) => notes.map((m, i) => tone(m, from + i * step, len, wave, v));
const noise = (t, d, lp, v = 1, extra = {}) => ({ wave: "noise", t, d, lp, v, ...extra });
const S = (group, layers, extra = {}) => ({ group, recipe: { layers, gain: extra.gain ?? 0.4, echo: extra.echo }, volume: extra.volume ?? 1 });
const ROOM = { delay: 0.12, feedback: 0.3, mix: 0.22 };
const STADIUM = { delay: 0.2, feedback: 0.35, mix: 0.3 };
const MUSIC_BASE = "assets/audio/music/";
const MUSIC_TRACKS = {
  plans: "banx_sim_beats_little_big_plans.mp3",
  clocked: "banx_sim_beats_clocked_in.mp3",
  coffee: "banx_sim_beats_coffee_break_crew.mp3",
  neon: "banx_sim_beats_neon_workbench.mp3",
  after: "banx_sim_beats_after_hours.mp3"
};
const MUSIC_MOODS = {
  title: ["plans", "clocked"],
  // title, menus, slots, new club set-up
  play: ["clocked", "coffee"],
  // the Club Grounds, Years 1–14
  late: ["clocked", "coffee", "after"],
  // the Club Grounds from Year 15 (late game)
  match: ["neon", "coffee"],
  // matches, drills, Draft Night
  ceremony: ["after", "plans"]
  // Honours Night, the Expo, the Year-25 verdict and after
};
const MUSIC_RULES = { lateFromYear: 15, fade: 3 };
function moodFor({ screen, pendingKind = null, year = 1, graded = false }) {
  if (screen === "match" || screen === "drill") return "match";
  if (screen !== "club") return "title";
  if (pendingKind === "draft") return "match";
  if (pendingKind === "honours" || pendingKind === "expo" || graded) return "ceremony";
  return year >= MUSIC_RULES.lateFromYear ? "late" : "play";
}
const AUDIO_BASE = "assets/audio/";
const AUDIO_MANIFEST = "assets/audio/manifest.json";
const SOUNDS = {
  sfx_ui: S("ui", [sweep(820, 1100, 0, 0.04, "sine")], { gain: 0.16 }),
  sfx_bounce: S("competition", [sweep(2600, 2500, 0, 0.5, "sine", 0.8, { vib: { rate: 28, depth: 0.6 } }), noise(0, 0.5, 3e3, 0.2)], { gain: 0.2 }),
  // the umpire's whistle at a bounce
  sfx_goal: S("competition", [noise(0, 1.6, 1400, 0.9, { a: 0.15 }), ...arp([67, 72, 76, 79], 0.08, 0.3, "triangle", 0.5)], { gain: 0.42, echo: STADIUM }),
  // the crowd roars
  sfx_goal_them: S("competition", [noise(0, 0.9, 700, 0.6, { a: 0.1 }), tone(55, 0.05, 0.5, "sine", 0.3)], { gain: 0.25 }),
  // a groan from the home crowd
  sfx_behind: S("competition", [noise(0, 0.6, 900, 0.5, { a: 0.08 })], { gain: 0.22 }),
  // a murmur
  sfx_mark: S("workshop", [noise(0, 0.05, 1800, 0.8, { a: 2e-3 }), tone(52, 0, 0.08, "sine", 0.6)], { gain: 0.24 }),
  // ball into hands
  sfx_siren: S("competition", [sweep(392, 523, 0, 0.5, "saw", 0.5, { lp: 1600 }), tone(72, 0.5, 1.4, "saw", 0.5, { lp: 1600 }), sweep(523, 300, 1.9, 0.6, "saw", 0.4, { lp: 1400 })], { gain: 0.24, echo: STADIUM }),
  sfx_win: S("progression", [...arp([67, 72, 76, 79, 84], 0.09, 0.3, "triangle", 0.7), noise(0, 1.4, 1500, 0.5, { a: 0.2 })], { gain: 0.4, echo: ROOM }),
  sfx_loss: S("progression", [tone(64, 0, 0.3, "sine", 0.6), tone(60, 0.3, 0.6, "sine", 0.5)], { gain: 0.22 }),
  sfx_rank: S("progression", arp([65, 69, 72, 77], 0.08, 0.25, "triangle", 0.7), { gain: 0.36, echo: ROOM }),
  sfx_premiers: S("competition", [...arp([60, 64, 67, 72, 76, 79, 84], 0.09, 0.4, "triangle", 0.7), noise(0, 2.2, 1600, 0.6, { a: 0.3 })], { gain: 0.45, echo: STADIUM }),
  sfx_award: S("competition", [...arp([67, 72, 76, 79], 0.1, 0.25, "triangle", 0.7), tone(84, 0.4, 0.8, "sine", 0.6)], { gain: 0.4, echo: ROOM }),
  sfx_secret: S("competition", [...arp([72, 76, 79, 83, 88], 0.07, 0.3, "sine", 0.6), tone(91, 0.4, 0.9, "sine", 0.4)], { gain: 0.34, echo: ROOM }),
  sfx_item: S("economy", arp([76, 79, 84], 0.07, 0.2, "triangle", 0.7), { gain: 0.3 }),
  sfx_money: S("economy", [tone(81, 0, 0.08, "triangle", 0.8), tone(88, 0.08, 0.25, "triangle", 0.8)], { gain: 0.28 }),
  sfx_unlock: S("progression", [sweep(500, 900, 0, 0.15, "sine", 0.7), tone(83, 0.14, 0.3, "triangle", 0.6)], { gain: 0.3 })
};
const SFX_MUSIC = {};
const MATCH_SOUNDS = { bounce: "sfx_bounce", goal: "sfx_goal", goalThem: "sfx_goal_them", behind: "sfx_behind", mark: "sfx_mark", siren: "sfx_siren" };
const LINE_SOUNDS = [
  { kind: "premiers", id: "sfx_premiers" },
  { kind: "promoted", id: "sfx_premiers" },
  { kind: "secret", id: "sfx_secret" },
  { kind: "honours", id: "sfx_award" },
  { kind: "rank", id: "sfx_rank" },
  { kind: "result", won: true, id: "sfx_win" },
  { kind: "result", won: false, id: "sfx_loss" },
  { kind: "item", id: "sfx_item" },
  { kind: "sponsor", id: "sfx_money" }
];
const STORE_SOUND = "sfx_money";
const UNLOCK_SOUND = "sfx_unlock";
export {
  AUDIO_BASE,
  AUDIO_MANIFEST,
  LINE_SOUNDS,
  MATCH_SOUNDS,
  MUSIC_BASE,
  MUSIC_MOODS,
  MUSIC_RULES,
  MUSIC_TRACKS,
  SFX_MUSIC,
  SOUNDS,
  STORE_SOUND,
  UNLOCK_SOUND,
  moodFor
};
