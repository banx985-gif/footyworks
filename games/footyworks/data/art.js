import { ART_HAVE } from "./art_have.js";
const ART_KINDS = [
  [/^player_chibi_|^special_chibi_|^staff_chibi_|^judge_chibi_|^mascot_chibi_|^fw_match_footballer_ref$/, null, 0],
  [/^player_portrait_/, "players", 640],
  [/^staff_portrait_/, "staff", 768],
  [/^special_portrait_/, "specials", 768],
  [/^judge_/, "judges", 768],
  [/^club_.*_crest$/, "crests", 320],
  [/^extra_/, "crests", 320],
  [/^guernsey_pattern_/, "guernseys", 400],
  [/^facility_f01$/, "facilities", 1254],
  // the Main Oval, the biggest thing on the grounds
  [/^facility_/, "facilities", 640],
  [/^research_/, "research", 256],
  [/^ability_/, "abilities", 256],
  [/^gameplan_/, "plans", 256],
  [/^competition_/, "competitions", 400],
  [/^award_/, "awards", 320],
  [/^sponsor_/, "sponsors", 320],
  [/^league_.*_emblem$/, "leagues", 400],
  [/^ui_footy_/, "ui", 256],
  [/^prop_0[23]$/, "props", 512],
  // the match posts: shown up to about 170 px tall
  [/^prop_/, "props", 256],
  [/^item_\d\d$/, "items", 256],
  // the series' shared items (GOALWORKS item_01–24, copied into _source/art/shared_items)
  [/^mascot_/, "mascots", 800],
  [/^match_oval_/, "ovals", 1536],
  [/^match_phone_oval_/, "ovals", 2400],
  // draw list §1: the portrait match ovals (full-screen backdrop size)
  [/^event_card_/, "events", 1536],
  [/^footyworks_bg_/, "brand", 3e3],
  [/^footyworks_app_icon$/, "brand", 512],
  [/^footyworks_title_logo$/, "brand", 1200],
  // draw list §5
  [/^series_ui_menu$/, "ui", 192],
  // the series' shared Menu icon (art/studio, 9 Dec)
  [/^ui_match_/, "ui", 400],
  // draw list §6: the match stick and buttons
  [/^crest_(shape|symbol)_/, "crests", 400],
  // draw list §4: the crest builder pieces (grey, coloured in code)
  [/^grounds_(tile|edge)_/, "grounds", 704]
  // draw list §3: the Club Grounds tiles
];
function artKind(name) {
  const k = ART_KINDS.find(([re]) => re.test(name));
  return k ? { folder: k[1], size: k[2] } : null;
}
function artSrc(name) {
  const k = typeof name === "string" ? artKind(name) : null;
  return k?.folder && ART_HAVE.has(name) ? `assets/img_opt/${k.folder}/${name}.webp` : null;
}
const FACE = { tall: { x: 0.2, y: 0, w: 0.6, h: 0.4 }, square: { x: 0.28, y: 0, w: 0.44, h: 0.44 } };
const faceOf = (name) => /^(staff_portrait|special_portrait|judge)_/.test(name) ? FACE.tall : FACE.square;
const GUIDE_FACE = { key: "staff_portrait_ac01", crop: { x: 0.27, y: 0.02, w: 0.46, h: 0.3067 } };
function crestKey(clubId) {
  if (!clubId || clubId === "YOU") return null;
  if (/eclipse/i.test(clubId)) return "extra_20";
  const k = `club_${String(clubId).toLowerCase()}_crest`;
  return artSrc(k) ? k : null;
}
const groundKey = (tier) => `match_oval_0${Math.max(1, Math.min(5, tier || 1))}`;
const leagueEmblem = (tier) => `league_l${Math.max(1, Math.min(5, tier || 1))}_emblem`;
const PHONE_OVAL = { cx: 0.5, cy: 0.5, rx: 0.362, ry: 0.39 };
const LOGO_CROP = { x: 0.045, y: 0.175, w: 0.91, h: 0.65 };
export {
  ART_KINDS,
  FACE,
  GUIDE_FACE,
  LOGO_CROP,
  PHONE_OVAL,
  artKind,
  artSrc,
  crestKey,
  faceOf,
  groundKey,
  leagueEmblem
};
