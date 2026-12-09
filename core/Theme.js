const THEME = {
  family: '"Nunito", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif',
  color: {
    // surfaces
    bg: "#D8BF98",
    // warm mid-tone behind everything
    bgDeep: "#C4A67B",
    // the edge of the world around the workshop
    panel: "#FFF5E2",
    // warm cream card
    panelAlt: "#F6E6C8",
    // a quieter cream (list stripes, inactive tabs)
    panelGood: "#E3F4DF",
    panelBad: "#FBE1DA",
    panelGold: "#FFF0C7",
    panelInfo: "#E1F2F7",
    panelDim: "#EADBBE",
    // locked / disabled cards
    stripe: "rgba(120,86,40,0.07)",
    sheet: "#FFF8EC",
    // bottom sheets
    // lines and text
    outline: "#3B332C",
    // graphite
    line: "#B59D7C",
    // soft divider / card edge
    text: "#2A241F",
    textMuted: "#6E6153",
    textFaint: "#9A8A76",
    textOnDark: "#FFF8EC",
    textOnAction: "#FFFFFF",
    // meaning
    action: "#F2862B",
    // orange: tap me
    actionDark: "#B85E14",
    progress: "#1597BF",
    // cyan: progress / information
    track: "#E5D4B4",
    // empty part of a bar
    good: "#2E8B57",
    gold: "#B87A00",
    warn: "#D98A00",
    bad: "#C8402F",
    purple: "#7650C4",
    // over the world
    chip: "rgba(52,42,33,0.86)",
    // name tags and small labels over the workshop (with textOnDark)
    overlay: "rgba(58,40,22,0.42)",
    // behind a bottom sheet or pop-up
    shade: "rgba(0,0,0,0.16)",
    // floor shadows
    glow: "rgba(255,214,120,0.55)"
  },
  size: { small: 28, body: 34, button: 38, heading: 44, title: 56, major: 64 },
  button: { minH: 110, radius: 24, lip: 8 },
  panel: { radius: 28, line: 4 }
};
let scale = 1;
function setTextScale(s) {
  scale = Math.max(1, Math.min(2, Number(s) || 1));
}
function textScale() {
  return scale;
}
function font(size = THEME.size.body, bold = false) {
  return `${bold ? "bold " : ""}${Math.round(Math.max(THEME.size.small, size) * scale)}px ${THEME.family}`;
}
function lineH(size = THEME.size.body, lead = 1.3) {
  return Math.round(Math.max(THEME.size.small, size) * scale * lead);
}
function tint(hex, t) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s) => Math.round((n >> s & 255) + (255 - (n >> s & 255)) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
function shade(hex, t) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s) => Math.round((n >> s & 255) * (1 - t));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
export {
  THEME,
  font,
  lineH,
  setTextScale,
  shade,
  textScale,
  tint
};
