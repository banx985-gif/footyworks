import { FOUNDERS, GUERNSEY_PATTERNS } from "./setup.js";
const STUDIO_LOGO = { key: "studioLogo", src: "assets/branding/banx_gamex_logo.png" };
const BACKDROPS = {
  title: { key: "footyworks_bg_title", src: "assets/img_opt/brand/footyworks_bg_title.webp" },
  // 2400 × 2400, no text
  world: { key: "footyworks_bg_world", src: "assets/img_opt/brand/footyworks_bg_world.webp" }
  // 3000 × 2000
};
const OPTIONAL_ART = Object.fromEntries([
  ...FOUNDERS.map((f) => [f.art, f.portrait]),
  ...GUERNSEY_PATTERNS.map((p) => [p.art, p.src]),
  ["ui_tut_finger", "assets/img_opt/ui/ui_tut_finger.webp"]
  // Aaron's white-glove tutorial finger (8 Dec; tools/footyworks-ui.mjs)
]);
export {
  BACKDROPS,
  OPTIONAL_ART,
  STUDIO_LOGO
};
