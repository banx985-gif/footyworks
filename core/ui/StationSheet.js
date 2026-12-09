import { THEME } from "../Theme.js";
const C = THEME.color;
function stationSheet({ title, line = "", art = null, badge = null, tag = null, accent = null, now = [], main = [], more = [], body = [], upgrade = null, help = null, text = {} }) {
  const T = { now: "Now", upgrade: "Upgrade", ...text };
  const sections = [];
  const nowLines = (now ?? []).filter((l) => l && (typeof l === "string" ? l.trim() : l.text));
  if (nowLines.length) sections.push({ title: T.now, lines: nowLines.map((l) => typeof l === "string" ? { text: l, color: C.actionDark } : l), std: "now" });
  const mains = (main ?? []).filter(Boolean).slice(0, 3);
  if (mains.length) sections.push({ columns: 1, buttons: mains.map((b) => ({ accent: C.action, ...b })), std: "main" });
  const mores = (more ?? []).filter(Boolean);
  if (mores.length) sections.push({ columns: mores.length === 1 ? 1 : 2, buttons: mores.map((b) => ({ accent: C.progress, ...b })), std: "more" });
  for (const s of body ?? []) if (s) sections.push(s);
  if (upgrade) {
    const lines = (upgrade.lines ?? []).filter(Boolean);
    const buttons = (upgrade.buttons ?? []).filter(Boolean);
    if (lines.length || buttons.length) sections.push({ title: T.upgrade, lines, columns: 1, buttons, std: "upgrade" });
    for (const s of upgrade.sections ?? []) if (s) sections.push(s);
  }
  return { title, subtitle: line, art, badge, tag, accent, help, sections, std: "station" };
}
const isStationSheet = (menu) => menu?.std === "station";
export {
  isStationSheet,
  stationSheet
};
