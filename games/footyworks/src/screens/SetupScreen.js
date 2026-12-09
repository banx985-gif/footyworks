import { THEME, font } from "../../../../core/Theme.js";
import { ScrollPanel } from "../../../../core/ui/ScrollPanel.js";
import { drawButton, hitRect, isPressed } from "../../../../core/ui/Button.js";
import { card, text, para } from "../../../../core/ui/Kit.js";
import { pickName, pickIndex } from "../../../../core/NamePicker.js";
import {
  FOUNDERS,
  GROUPS,
  COLOURS,
  HOME_REGIONS,
  CREST_TEMPLATES,
  CREST_SYMBOLS,
  GUERNSEY_PATTERNS,
  PALETTES,
  NICKNAMES,
  CLUB_NAMES,
  COACH_FIRST,
  COACH_LAST,
  NAME_MAX,
  founderById,
  colourById,
  regionById,
  templateById,
  symbolById,
  patternById,
  paletteById
} from "../../data/setup.js";
import { drawFounder, drawCrest, drawGuernsey } from "../ui/clubArt.js";
const C = THEME.color;
const S = THEME.size;
const PAD = 32;
const defaultSetup = () => ({ club: "", coach: "", region: HOME_REGIONS[0].id, primary: "navy", secondary: "gold", third: null, template: CREST_TEMPLATES[0].id, symbol: CREST_SYMBOLS[0].id, pattern: GUERNSEY_PATTERNS[0].id, accent: PALETTES[0].id, founder: FOUNDERS[0].id });
function randomClubName(regionId, not = null, random = Math.random) {
  for (let i = 0; i < 8; i++) {
    const name = random() < 0.8 ? `${pickName(regionById(regionId).towns, { random })} ${pickName(NICKNAMES, { random })}` : pickName(CLUB_NAMES, { random });
    if (name !== not && name.length <= NAME_MAX.club) return name;
  }
  return pickName(CLUB_NAMES, { not, random });
}
const randomCoachName = (not = null, random = Math.random) => {
  for (let i = 0; i < 8; i++) {
    const n = `${pickName(COACH_FIRST, { random })} ${pickName(COACH_LAST, { random })}`;
    if (n !== not) return n;
  }
  return `${COACH_FIRST[0]} ${COACH_LAST[0]}`;
};
function createSetupScreen({ layout, assets, textPrompt, onBack, onStart }) {
  let slot = 1;
  let replacing = null;
  let setup = defaultSetup();
  let confirming = false;
  const headerRect = () => {
    const sr = layout.safeRect;
    return { x: sr.x + 24, y: sr.y + 24, w: 220, h: 110 };
  };
  const bottomRect = () => layout.anchor("bottom", layout.safeRect.w - 64, THEME.button.minH + 20, 24);
  const panelRect = () => {
    const h = headerRect();
    const sr = layout.safeRect;
    const y = h.y + h.h + 20;
    return { x: sr.x + 16, y, w: sr.w - 32, h: bottomRect().y - 16 - y };
  };
  const scroll = new ScrollPanel({ getRect: panelRect });
  const missing = () => [!setup.club.trim() && "a club name", !setup.coach.trim() && "the coach's name"].filter(Boolean);
  const indexOf = (list, id) => list.findIndex((x) => x.id === id);
  const pickFrom = (list, id) => list[pickIndex(list.length, { not: indexOf(list, id) })].id;
  const setColour = (which, id) => {
    for (const other of ["primary", "secondary", "third"]) if (other !== which && setup[other] === id) setup[other] = other === "third" ? null : setup[which];
    setup[which] = id;
  };
  const random = {
    region: () => setup.region = pickFrom(HOME_REGIONS, setup.region),
    club: () => setup.club = randomClubName(setup.region, setup.club),
    coach: () => setup.coach = randomCoachName(setup.coach),
    colours: () => {
      const ids = COLOURS.map((c2) => c2.id);
      const a = pickFrom(COLOURS, setup.primary);
      let b = a;
      while (b === a) b = ids[pickIndex(ids.length)];
      let c = null;
      if (Math.random() < 0.5) {
        c = a;
        while (c === a || c === b) c = ids[pickIndex(ids.length)];
      }
      Object.assign(setup, { primary: a, secondary: b, third: c });
    },
    crest: () => {
      setup.template = pickFrom(CREST_TEMPLATES, setup.template);
      setup.symbol = pickFrom(CREST_SYMBOLS, setup.symbol);
    },
    guernsey: () => setup.pattern = pickFrom(GUERNSEY_PATTERNS, setup.pattern),
    accent: () => setup.accent = pickFrom(PALETTES, setup.accent),
    founder: () => setup.founder = pickFrom(FOUNDERS, setup.founder)
  };
  const randomiseAll = () => Object.values(random).forEach((fn) => fn());
  const crestOf = (over = {}) => ({ template: setup.template, symbol: setup.symbol, primary: setup.primary, secondary: setup.secondary, ...over });
  const guernseyOf = (over = {}) => ({ look: patternById(setup.pattern).look, primary: setup.primary, secondary: setup.secondary, third: setup.third, ...over });
  function pass(ctx, tap, rects = null) {
    const w = panelRect().w;
    const cw = w - PAD * 2;
    let y = PAD;
    let hit = null;
    const box = (r, fn, id) => {
      if (rects && id) rects[id] = r;
      if (tap && !hit && hitRect(tap, r)) hit = fn;
    };
    const heading = (n, label, sub = null) => {
      if (ctx) {
        text(ctx, `${n}. ${label}`, PAD, y, { size: S.heading, bold: true, maxWidth: sub ? cw * 0.55 : cw });
        if (sub) text(ctx, sub, PAD + cw - 270, y + 10, { size: S.small, color: C.textMuted, align: "right", maxWidth: cw * 0.3 });
      }
      y += 66;
    };
    const smallRandom = (id, fn) => {
      const r = { x: PAD + cw - 250, y: y - 66 - 22, w: 250, h: THEME.button.minH };
      if (ctx) drawButton(ctx, r, "Random", { accent: C.progress, font: font(S.small, true) });
      box(r, fn, id);
      y += 36;
    };
    const pressedVeil = (r) => {
      if (!isPressed(ctx, r)) return;
      ctx.fillStyle = "rgba(40, 30, 20, 0.16)";
      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, r.h, 20);
      ctx.fill();
    };
    const grid = (items, cols, tileH, isOn, onPick, idPrefix, draw) => {
      const gap = 14;
      const tw = (cw - gap * (cols - 1)) / cols;
      items.forEach((it, i) => {
        const r = { x: PAD + i % cols * (tw + gap), y: y + Math.floor(i / cols) * (tileH + gap), w: tw, h: tileH };
        if (ctx) {
          draw(r, it, isOn(it));
          pressedVeil(r);
        }
        box(r, () => onPick(it), `${idPrefix}:${it.id}`);
      });
      y += Math.ceil(items.length / cols) * (tileH + gap);
    };
    const field = (id, n, label, value, placeholder, max) => {
      heading(n, label);
      const f = { x: PAD, y, w: cw - 270, h: 110 };
      const rnd = { x: PAD + cw - 250, y, w: 250, h: 110 };
      if (ctx) {
        ctx.fillStyle = C.sheet;
        ctx.strokeStyle = value.trim() ? C.outline : C.action;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(f.x, f.y, f.w, f.h, 22);
        ctx.fill();
        ctx.stroke();
        text(ctx, value || placeholder, f.x + 28, f.y + f.h / 2, { size: S.heading, bold: !!value, color: value ? C.text : C.textFaint, baseline: "middle", maxWidth: f.w - 56 });
        drawButton(ctx, rnd, "Random", { accent: C.progress });
      }
      box(f, () => edit(id, f, max, placeholder), id);
      box(rnd, random[id], `${id}Random`);
      y += 110 + 20;
    };
    field("club", 1, "Club Name", setup.club, "Tap to name your club", NAME_MAX.club);
    y += 16;
    field("coach", 2, "Coach Name", setup.coach, "Tap to type your name", NAME_MAX.coach);
    if (ctx) text(ctx, `Coach ${setup.coach.trim() || "…"} — ${setup.club.trim() || "…"}`, PAD, y, { size: S.body, color: C.actionDark, bold: true, maxWidth: cw });
    y += 80;
    heading(3, "Home Region", "flavour only");
    smallRandom("regionRandom", random.region);
    grid(HOME_REGIONS, 2, THEME.button.minH, (a) => a.id === setup.region, (a) => setup.region = a.id, "region", (r, a, on) => {
      card(ctx, r, on ? "selected" : "normal", { radius: 20 });
      text(ctx, a.name, r.x + r.w / 2, r.y + r.h / 2, { size: S.body, bold: true, align: "center", baseline: "middle", color: on ? C.good : C.text, maxWidth: r.w - 20 });
    });
    if (ctx) para(ctx, regionById(setup.region).line, PAD, y + 4, cw, { size: S.small, color: C.textMuted });
    y += 90;
    heading(4, "Club Colours", "cosmetic only");
    smallRandom("coloursRandom", random.colours);
    for (const which of ["primary", "secondary", "third"]) {
      const label = which === "primary" ? "Main" : which === "secondary" ? "Second" : "Third (guernsey trim)";
      const cur = setup[which] ? colourById(setup[which]).name : "None";
      if (ctx) text(ctx, `${label} · ${cur}`, PAD, y, { size: S.small, bold: true, color: C.textMuted });
      y += 44;
      const items = which === "third" ? [{ id: null, name: "None" }, ...COLOURS] : COLOURS;
      grid(items, which === "third" ? 7 : 6, THEME.button.minH, (c) => setup[which] === c.id, (c) => c.id === null ? setup.third = null : setColour(which, c.id), which, (r, c, on) => {
        if (c.id === null) {
          card(ctx, r, on ? "selected" : "normal", { radius: 20 });
          text(ctx, "None", r.x + r.w / 2, r.y + r.h / 2, { size: S.small, bold: true, align: "center", baseline: "middle", color: on ? C.good : C.textMuted, maxWidth: r.w - 10 });
          return;
        }
        ctx.fillStyle = c.hex;
        ctx.strokeStyle = C.outline;
        ctx.lineWidth = on ? 8 : 3;
        ctx.beginPath();
        ctx.roundRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12, 20);
        ctx.fill();
        ctx.stroke();
        if (on) text(ctx, "✓", r.x + r.w / 2, r.y + r.h / 2 + 2, { size: 52, bold: true, color: c.ink, align: "center", baseline: "middle" });
      });
      y += 10;
    }
    const pv = 280;
    if (ctx) {
      const pr = { x: PAD, y, w: cw, h: pv };
      card(ctx, pr, "info");
      drawCrest(ctx, { x: pr.x + cw * 0.18 - 100, y: pr.y + 20, w: 200, h: pv - 40 }, crestOf());
      drawGuernsey(ctx, { x: pr.x + cw * 0.5 - 110, y: pr.y + 20, w: 220, h: pv - 40 }, guernseyOf());
      text(ctx, setup.club.trim() || "Your Club", pr.x + cw * 0.83, pr.y + pv / 2 - 24, { size: S.small, bold: true, align: "center", baseline: "middle", maxWidth: cw * 0.3 });
      text(ctx, regionById(setup.region).name, pr.x + cw * 0.83, pr.y + pv / 2 + 20, { size: S.small, color: C.textMuted, align: "center", baseline: "middle", maxWidth: cw * 0.3 });
    }
    y += pv + 30;
    heading(5, "Crest", "template + symbol");
    smallRandom("crestRandom", random.crest);
    grid(CREST_TEMPLATES, 4, 170, (t) => t.id === setup.template, (t) => setup.template = t.id, "template", (r, t, on) => {
      card(ctx, r, on ? "selected" : "normal", { radius: 20 });
      drawCrest(ctx, { x: r.x + 14, y: r.y + 12, w: r.w - 28, h: r.h - 24 }, crestOf({ template: t.id }));
    });
    if (ctx) text(ctx, `Template · ${templateById(setup.template).name}`, PAD, y, { size: S.small, bold: true, color: C.textMuted });
    y += 54;
    grid(CREST_SYMBOLS, 5, 130, (s) => s.id === setup.symbol, (s) => setup.symbol = s.id, "symbol", (r, s, on) => {
      card(ctx, r, on ? "selected" : "normal", { radius: 20 });
      drawCrest(ctx, { x: r.x + 8, y: r.y + 6, w: r.w - 16, h: r.h - 12 }, crestOf({ template: "round", symbol: s.id }));
    });
    if (ctx) text(ctx, `Symbol · ${symbolById(setup.symbol).name}`, PAD, y, { size: S.small, bold: true, color: C.textMuted });
    y += 70;
    heading(6, "Guernsey", `${GUERNSEY_PATTERNS.length} patterns`);
    smallRandom("guernseyRandom", random.guernsey);
    grid(GUERNSEY_PATTERNS, 5, 170, (p) => p.id === setup.pattern, (p) => setup.pattern = p.id, "pattern", (r, p, on) => {
      card(ctx, r, on ? "selected" : "normal", { radius: 20 });
      drawGuernsey(ctx, { x: r.x + 12, y: r.y + 12, w: r.w - 24, h: r.h - 24 }, guernseyOf({ look: p.look }));
    });
    if (ctx) text(ctx, `Pattern · ${patternById(setup.pattern).name}`, PAD, y, { size: S.small, bold: true, color: C.textMuted });
    y += 70;
    heading(7, "UI Accent", "menus and cards");
    smallRandom("accentRandom", random.accent);
    grid(PALETTES, 3, THEME.button.minH, (p) => p.id === setup.accent, (p) => setup.accent = p.id, "accent", (r, p, on) => {
      ctx.fillStyle = p.light;
      ctx.strokeStyle = on ? p.dark : C.line;
      ctx.lineWidth = on ? 8 : 3;
      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, r.h, 20);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = p.hex;
      ctx.beginPath();
      ctx.arc(r.x + 46, r.y + r.h / 2, 24, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `${on ? "✓ " : ""}${p.name}`, r.x + 82, r.y + r.h / 2, { size: S.small, bold: true, color: p.dark, baseline: "middle", maxWidth: r.w - 92 });
    });
    y += 30;
    heading(8, "Choose Founder", "perk lasts the whole run");
    smallRandom("founderRandom", random.founder);
    for (const f of FOUNDERS) {
      const on = setup.founder === f.id;
      const tw = cw - 230 - 40;
      const perkH = para(null, f.perk.text, 0, 0, tw, { size: S.small });
      const h = Math.max(240, 190 + perkH);
      const r = { x: PAD, y, w: cw, h };
      if (ctx) {
        card(ctx, r, on ? "selected" : "normal");
        drawFounder(ctx, assets, { x: r.x + 20, y: r.y + 20, w: 200, h: 200 }, f, on ? C.good : null);
        const tx = r.x + 250;
        let ty = r.y + 24;
        text(ctx, f.name, tx, ty, { size: S.heading, bold: true, maxWidth: tw - 170 });
        if (on) text(ctx, "✓ Founder", r.x + r.w - 24, ty + 6, { size: S.small, bold: true, color: C.good, align: "right" });
        ty += 56;
        text(ctx, `${GROUPS[f.group].name} · ${f.trait}`, tx, ty, { size: S.body, color: C.textMuted, maxWidth: tw });
        ty += 50;
        para(ctx, f.perk.text, tx, ty, tw, { size: S.small, color: C.purple });
        pressedVeil(r);
      }
      box(r, () => setup.founder = f.id, `founder:${f.id}`);
      y += h + 20;
    }
    y += 20;
    const all = { x: PAD, y, w: cw, h: 130 };
    if (ctx) drawButton(ctx, all, "RANDOMISE ALL", { accent: C.purple, font: font(S.button, true) });
    box(all, randomiseAll, "randomAll");
    y += 130 + 16;
    if (ctx) text(ctx, "Fills every field. You can still change any of them.", PAD + cw / 2, y, { size: S.small, color: C.textMuted, align: "center", maxWidth: cw });
    y += 50;
    return { height: y + PAD, hit };
  }
  function edit(id, fieldContent, max, placeholder) {
    const pr = panelRect();
    const rect = { x: pr.x + fieldContent.x, y: pr.y + fieldContent.y - scroll.scrollY, w: fieldContent.w, h: fieldContent.h };
    textPrompt.open({ rect, value: setup[id], maxLength: max, placeholder, onDone: (v) => setup[id] = v.trim().slice(0, max) });
  }
  const confirmLayout = () => {
    const sr = layout.safeRect;
    const w = Math.min(sr.w - 48, 1e3);
    const h = Math.min(sr.h - 80, 1340);
    const x = sr.x + (sr.w - w) / 2;
    const y = sr.y + (sr.h - h) / 2;
    const start = { x: x + 40, y: y + h - 40 - 130, w: w - 80, h: 130 };
    const change = { x: x + 40, y: start.y - 24 - 110, w: w - 80, h: 110 };
    return { box: { x, y, w, h }, start, change };
  };
  function drawConfirm(ctx) {
    const L = confirmLayout();
    const b = L.box;
    const sr = layout.safeRect;
    ctx.fillStyle = C.overlay;
    ctx.fillRect(sr.x - 2e3, sr.y - 2e3, sr.w + 4e3, sr.h + 4e3);
    card(ctx, b, "gold");
    const f = founderById(setup.founder);
    const k = Math.min(1, (L.change.y - b.y) / 980);
    let y = b.y + 32 * k;
    text(ctx, "Ready to found your club?", b.x + b.w / 2, y, { size: S.title, bold: true, align: "center", maxWidth: b.w - 60 });
    y += 84 * k;
    const bh = 220 * k;
    drawCrest(ctx, { x: b.x + b.w * 0.3 - bh * 0.45, y, w: bh * 0.9, h: bh }, crestOf());
    drawGuernsey(ctx, { x: b.x + b.w * 0.66 - bh * 0.45, y, w: bh * 0.9, h: bh }, guernseyOf());
    y += bh + 24 * k;
    const ps = 180 * k;
    drawFounder(ctx, assets, { x: b.x + 40, y, w: ps, h: ps }, f, paletteById(setup.accent).hex);
    const tx = b.x + 40 + ps + 30;
    const tw = b.x + b.w - 40 - tx;
    const cols = [setup.primary, setup.secondary, setup.third].filter(Boolean).map((id) => colourById(id).name).join(" / ");
    const rows = [
      ["Club", setup.club],
      ["Coach", setup.coach],
      ["Home Region", regionById(setup.region).name],
      ["Colours", cols],
      ["Crest", `${templateById(setup.template).name} · ${symbolById(setup.symbol).name}`],
      ["Guernsey", patternById(setup.pattern).name],
      ["UI Accent", paletteById(setup.accent).name],
      ["Founder", `${f.name} (${GROUPS[f.group].short})`]
    ];
    let ry = y;
    for (const [key, v] of rows) {
      text(ctx, key, tx, ry, { size: S.small, color: C.textMuted });
      text(ctx, v, tx + tw, ry - 4, { size: S.body, bold: true, align: "right", maxWidth: tw - 210 });
      ry += 46 * k;
    }
    y = Math.max(ry, y + ps) + 20 * k;
    text(ctx, `Founder perk · ${f.trait}`, b.x + 40, y, { size: S.body, bold: true, color: C.purple, maxWidth: b.w - 80 });
    y += 48 * k;
    y += para(ctx, f.perk.text, b.x + 40, y, b.w - 80, { size: S.small });
    if (replacing) {
      y += 12;
      text(ctx, `Replaces Slot ${slot}: ${replacing.club} (Year ${replacing.year})`, b.x + 40, y, { size: S.small, bold: true, color: C.bad, maxWidth: b.w - 80 });
    }
    drawButton(ctx, L.change, "Change something", { accent: C.progress });
    drawButton(ctx, L.start, "START CLUB", { accent: paletteById(setup.accent).hex, font: font(48, true) });
  }
  const screen = {
    get setup() {
      return setup;
    },
    get slot() {
      return slot;
    },
    get confirming() {
      return confirming;
    },
    get ready() {
      return missing().length === 0;
    },
    randomiseAll,
    enter(params = {}) {
      slot = params.slot ?? 1;
      replacing = params.replacing ?? null;
      confirming = false;
      setup = defaultSetup();
      scroll.scrollY = 0;
    },
    exit() {
      textPrompt.close();
    },
    onBack() {
      if (confirming) {
        confirming = false;
        return true;
      }
      onBack();
      return true;
    },
    onDragStart(p) {
      if (!confirming) scroll.beginDrag(p);
    },
    onDrag(p) {
      if (!confirming) scroll.drag(p);
    },
    onDragEnd(p) {
      scroll.endDrag(p);
    },
    onUp(p) {
      scroll.endDrag(p);
    },
    onWheel(p) {
      if (confirming) return;
      scroll.scrollY += p.deltaY ?? p.dy ?? 0;
      scroll.clamp();
    },
    onTap(p) {
      if (confirming) {
        const L = confirmLayout();
        if (hitRect(p, L.start)) {
          confirming = false;
          onStart(slot, { ...setup, club: setup.club.trim(), coach: setup.coach.trim() });
        } else if (hitRect(p, L.change) || !hitRect(p, L.box)) confirming = false;
        return;
      }
      if (hitRect(p, headerRect())) return void onBack();
      if (hitRect(p, bottomRect())) {
        if (screen.ready) {
          textPrompt.close();
          confirming = true;
        }
        return;
      }
      if (!scroll.contains(p)) return;
      pass(null, scroll.toContent(p)).hit?.();
    },
    render(ctx) {
      const hr = headerRect();
      const sr = layout.safeRect;
      drawButton(ctx, hr, "‹ Back", { accent: C.progress });
      text(ctx, "Club Setup", sr.x + sr.w / 2 + 60, hr.y + hr.h / 2 - 20, { size: S.title, bold: true, align: "center", baseline: "middle" });
      const sub = replacing ? `Campaign slot ${slot} · replaces ${replacing.club}` : `Campaign slot ${slot}`;
      text(ctx, sub, sr.x + sr.w / 2 + 60, hr.y + hr.h / 2 + 34, { size: S.small, bold: !!replacing, color: replacing ? C.bad : C.textMuted, align: "center", baseline: "middle", maxWidth: sr.w - 320 });
      const r = panelRect();
      ctx.fillStyle = C.panel;
      ctx.strokeStyle = C.outline;
      ctx.lineWidth = THEME.panel.line;
      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, r.h, THEME.panel.radius);
      ctx.fill();
      ctx.stroke();
      scroll.begin(ctx);
      scroll.contentHeight = pass(ctx, null).height;
      scroll.end(ctx);
      const miss = missing();
      drawButton(ctx, bottomRect(), miss.length ? `Needs ${miss.join(" and ")}` : "Review and start", { disabled: miss.length > 0, font: font(miss.length ? S.body : S.button, true) });
      if (confirming) drawConfirm(ctx);
    }
  };
  screen.rectOf = (what) => {
    if (what === "review") return bottomRect();
    if (what === "start" || what === "change") return confirmLayout()[what];
    const rects = {};
    scroll.contentHeight = pass(null, null, rects).height;
    const r = rects[what];
    const pr = panelRect();
    return r ? { x: pr.x + r.x, y: pr.y + r.y - scroll.scrollY, w: r.w, h: r.h } : null;
  };
  screen.scrollTo = (what) => {
    const rects = {};
    scroll.contentHeight = pass(null, null, rects).height;
    const r = rects[what];
    if (r) {
      scroll.scrollY = r.y - 40;
      scroll.clamp();
    }
  };
  return screen;
}
export {
  createSetupScreen,
  defaultSetup,
  randomClubName,
  randomCoachName
};
