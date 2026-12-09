import { THEME, font } from "../../../../core/Theme.js";
import { Camera } from "../../../../core/Camera.js";
import { IsoProjection } from "../../../../core/IsoProjection.js";
import { WorldGestures } from "../../../../core/WorldGestures.js";
import { createTopBar, topBarRect } from "../../../../core/ui/TopBar.js";
import { createBottomBar, BOTTOM_BAR_H } from "../../../../core/ui/BottomBar.js";
import { HintLine } from "../../../../core/ui/HintLine.js";
import { GRID, ISO, LOT_MARGIN, STATIONS as STATIONS_START, COACH, AREAS, HINTS, MENU_ICON } from "../../data/grounds.js";
import { START, paletteById, colourById } from "../../data/setup.js";
import { buildGrid, createCoach, groundsOf } from "../systems/grounds.js";
import { castOnGrounds } from "../systems/gods.js";
import { whenText, nextMatch, seasonOf } from "../systems/season.js";
import { NotificationSystem } from "../../../../core/NotificationSystem.js";
import { drawToasts, toastHeight } from "../../../../core/ui/Toast.js";
import { EVENT_LATER } from "../../data/calendar.js";
const TOAST_ICON = { premiers: "prop_12", injury: "prop_20", cup: "prop_13", news: "ui_footy_17", honours: "award_aw11", expo: "event_card_02", hall: "award_aw12", ability: "prop_18", item: "prop_17", plans: "ui_footy_22", research: "research_r01", sponsor: "ui_footy_15", ladder: "ui_footy_16" };
const PENDING_HONOURS = { honours: "Footy Honours Night: tap to watch (the calendar waits)", expo: "National Footy Expo: tap to choose (the calendar waits)" };
import { DRAFT_TEXT } from "../../data/draft.js";
import { leagueById, clubById } from "../../data/leagues.js";
import { balanceOf } from "../systems/finance.js";
import { money } from "../../data/finance.js";
import { drawLot, drawStation, drawStationTag, stationShape, pointInPoly, drawWalker, drawWalkerStandIn } from "../ui/groundsArt.js";
import { drawButton, hitRect } from "../../../../core/ui/Button.js";
import { stationsOf, facilitiesOf, checkSpot, build, moveFacility, itemOf, spotFor } from "../systems/facilities.js";
import { facilityById } from "../../data/facilities.js";
const C = THEME.color;
const HINT_H = 76;
function createGroundsScreen({ renderer, layout, assets, bus, backdrop, settings, run, route, onHelp, onBack, calendar, onSaveSoon = () => {
} }) {
  let grid = buildGrid();
  let STATIONS = STATIONS_START;
  let lotCols = GRID.cols;
  let seenLayout = -1;
  const stationById = (id) => STATIONS.find((s) => s.id === id) ?? null;
  const span = GRID.cols + GRID.rows;
  const iso = new IsoProjection({ tileSize: GRID.cell, halfW: ISO.halfW, halfH: ISO.halfH, originX: LOT_MARGIN.side + GRID.rows * ISO.halfW, originY: LOT_MARGIN.top });
  const worldW = LOT_MARGIN.side * 2 + span * ISO.halfW;
  const worldH = LOT_MARGIN.top + span * ISO.halfH + LOT_MARGIN.bottom;
  const camera = new Camera({ worldW, worldH });
  let active = false;
  let coach = null;
  let cast = [];
  let castKey = "";
  let coachSeen = null;
  let facing = { back: false, mirror: false };
  let t = 0;
  let focus = null;
  function fitCamera(first = false) {
    const f = renderer.full;
    camera.viewX = f.x;
    camera.viewY = f.y;
    camera.setView(f.w, f.h);
    camera.minZoom = Math.min(1, Math.max(0.3, f.w / worldW));
    camera.maxZoom = 2.2;
    camera.pixelScale = 0;
    if (first) {
      const lotW = span * ISO.halfW;
      camera.setZoom(Math.max(camera.minZoom, Math.min(camera.maxZoom, 1.2, f.w / (lotW * 0.92))));
      const c = iso.cellCenter(GRID.cols / 2 - 0.5, GRID.rows / 2 - 0.5);
      camera.centerOn(c.x, c.y - 30);
    } else camera.setZoom(camera.zoom);
  }
  bus.on("renderer:resize", () => active && fitCamera());
  bus.on("grounds:focusCoach", () => {
    if (!coach) return;
    const p = iso.toWorld(coach.agent.x, coach.agent.y);
    focus = { x: p.x, y: p.y - COACH.height / 2 };
  });
  const gestures = new WorldGestures({ camera, bus, isActive: () => active });
  const data = () => run()?.data ?? null;
  const worldOf = (cols) => ({ w: LOT_MARGIN.side * 2 + (cols + GRID.rows) * ISO.halfW, h: LOT_MARGIN.top + (cols + GRID.rows) * ISO.halfH + LOT_MARGIN.bottom });
  function syncLayout(force = false) {
    const d = data();
    if (!d) return;
    const lay = facilitiesOf(d);
    if (!force && lay.version === seenLayout) return;
    seenLayout = lay.version;
    STATIONS = stationsOf(d);
    grid = buildGrid(STATIONS, lay);
    lotCols = lay.viewExtent().cols;
    const w = worldOf(lotCols);
    camera.setWorld(w.w, w.h);
    if (coach || force) {
      const stop = coach?.stop;
      coach = createCoach({ grid, name: d.club.coach, stations: STATIONS, startAt: stop && stationById(stop) ? stop : COACH.start });
      coachSeen = null;
    }
    castKey = "";
  }
  function syncCast() {
    const d = data();
    if (!d || !grid) return;
    const who = castOnGrounds(d);
    const key = who.map((c) => c.id).join(",");
    if (key === castKey) return;
    castKey = key;
    cast = who.map((c, i) => ({ chibi: c.chibi, id: c.id, seen: null, facing: { back: false, mirror: false }, walker: createCoach({ grid, name: c.name, stations: STATIONS, cfg: { id: c.id, loop: c.loop, speed: COACH.speed * (0.85 + 0.06 * i), workSec: COACH.workSec + 1 + i % 3, height: COACH.height } }) }));
  }
  const showMenu = () => settings.get("showMenu") !== false;
  const showHints = () => settings.get("showHints") !== false;
  const clockView = {
    get paused() {
      return calendar.paused;
    },
    get speed() {
      return calendar.speed;
    },
    speeds: calendar.clock.speeds,
    get totalDays() {
      return calendar.clock.totalDays;
    },
    canUseSpeed: (s) => calendar.clock.canUseSpeed(s),
    togglePause: () => calendar.togglePause(),
    setSpeed: (s) => calendar.setSpeed(s),
    dateOf: () => ({ year: calendar.year, month: calendar.clock.month, day: calendar.clock.day })
  };
  const today = () => data()?.date.day ?? 1;
  const topBar = createTopBar({
    layout,
    assets,
    clock: clockView,
    home: true,
    showInbox: false,
    dateLabel: () => `Year ${data()?.date.year ?? 1} · Day ${today()} · ${whenText(today())}`,
    onLockedSpeed: (s) => toast(`${s}× is locked`, calendar.lockedLine(s)),
    // Milestone 7: the cash first (red in Emergency Credit; tap: Finance), then the league and Rank
    stats: () => {
      const cash = data() ? balanceOf(data()) : 0;
      return [
        { text: `${money(cash)} Cr`, color: cash < 0 ? C.bad : C.good, gap: 18 },
        { text: `${leagueById(data()?.league)?.short ?? START.leagueName} · Rank ${data()?.rank ?? "E"}` }
      ];
    },
    statsBad: () => !!data() && balanceOf(data()) < 0,
    onStats: () => route("finance", "topbar"),
    accent: () => paletteById(data()?.club.accent)?.hex ?? null,
    onHelp: () => onHelp()
  });
  const barItems = [...AREAS.map((a) => ({ id: a.id, label: a.label, icon: a.icon })), { id: "menu", label: "Menu", icon: MENU_ICON }];
  const bars = {
    full: createBottomBar({ layout, assets, items: barItems, open: (id) => route(id, "bar"), fitLabels: true }),
    noMenu: createBottomBar({ layout, assets, items: barItems.filter((b) => b.id !== "menu"), open: (id) => route(id, "bar"), fitLabels: true })
  };
  const bottomBar = () => showMenu() ? bars.full : bars.noMenu;
  const hintRect = () => {
    const r = topBarRect(layout);
    return { x: r.x + 8, y: r.y + r.h + 12, w: r.w - 16, h: HINT_H };
  };
  const visited = () => groundsOf(data() ?? {}).visited ?? [];
  const hint = new HintLine({
    rect: hintRect,
    quiet: () => !showHints() || !data(),
    rules: HINTS.map((h) => ({
      id: h.id,
      text: h.text,
      when: () => h.needsMenu ? showMenu() && !groundsOf(data()).menuOpened : !visited().includes(h.open),
      open: () => route(h.open, "hint")
    }))
  });
  hint.rules.unshift({
    id: "hint-match-day",
    when: () => !!data()?.pending,
    text: () => data()?.pending?.kind === "draft" ? DRAFT_TEXT.waiting : PENDING_HONOURS[data()?.pending?.kind] ?? `${data()?.pending?.name ?? "Match day"}: tap to play (the calendar waits)`,
    open: () => route(data()?.pending?.kind === "draft" ? "draft" : PENDING_HONOURS[data()?.pending?.kind] ? "honours" : "matchday", "hint")
  });
  hint.rules.push({
    id: "hint-next-match",
    when: () => !!data() && !!nextMatch(seasonOf(data()), today()),
    text: () => matchLine(nextMatch(seasonOf(data()), today())),
    open: () => route("fixture", "hint")
  });
  function matchLine(m) {
    if (!m) return "";
    const when = m.inDays === 0 ? "today" : m.inDays === 1 ? "tomorrow" : `in ${m.inDays} days`;
    if (m.kind === "finals") return `${m.name} ${when} (Day ${m.day})`;
    const opp = clubById(m.opponent)?.name ?? m.opponent;
    return `Round ${m.round} ${when}: ${m.home ? "home v" : "away at"} ${opp}`;
  }
  const notes = new NotificationSystem({ maxToasts: 1, toastQueueMax: 8, toastSec: 4 });
  const toast = (title, body, icon = null) => notes.post({ kind: "season", title, body, toast: true, icon });
  const toastRect = () => {
    const t2 = notes.toasts[0];
    if (!t2) return null;
    const h = hintRect();
    return { x: h.x, y: h.y + h.h + 12, w: h.w, h: toastHeight(t2) };
  };
  const DAY_TOASTS = ["result", "injury", "ladder", "news", "premiers", "squad", "grounds", "research", "plans", "rank", "promoted", "invite", "derby", "cup", "item", "sponsor", "honours", "expo", "hall", "unlock", "ability", "achievement", "secret", "ending"];
  function onDay({ events }) {
    if (!active) return;
    for (const e of events) {
      if (e.kind === "round" || e.kind === "finals") continue;
      else if (e.kind === "matchDay") route("matchday", "auto");
      else if (e.kind === "draftNight") route("draft", "auto");
      else if (e.kind === "honoursNight" || e.kind === "expoDay") route("honours", "auto");
      else if (DAY_TOASTS.includes(e.kind)) resultToast(e);
      else if (e.kind === "seasonDone") toast("The league season is over", calendar.clock.canUseSpeed(2) ? "2× speed is open now: tap 2× in the top bar." : "On to awards, trades and the draft.");
      else if (e.kind === "contracts") toast("Contracts", e.text);
      else if (e.kind === "money") toast(e.rescue ? "Rescue Committee" : "Club money", e.text);
      else if (e.kind === "event") {
        const later = EVENT_LATER[e.event.kind];
        toast(e.event.name, `${e.event.line}${later ? ` (The ${later} comes in a later update.)` : ""}`);
      }
    }
  }
  function resultToast(e) {
    if (e.kind === "draftDone") return toast("Draft done", e.names.length ? `Welcome to the club: ${e.names.join(", ")}.` : "No new players this year.", "prop_11");
    const title = { result: e.won ? "Win!" : e.won === false ? "Loss" : "Draw", injury: "Injury", ladder: "Ladder", news: "Finals", premiers: "PREMIERS!", squad: "Squad", grounds: "Club Grounds", research: "Research", plans: "Game plan", rank: "Club Rank", promoted: "Moving up!", invite: "Moving up", derby: "Derby", cup: "Cup", item: "Boot & Gear", sponsor: "Sponsors", honours: "Honours Night", expo: "Footy Expo", hall: "Hall of Fame", unlock: e.title, ability: "Abilities", achievement: "Achievement!", secret: e.clue ? "A rumour…" : "Secret!", ending: `The verdict: ${e.grade}` }[e.kind];
    toast(title, e.text, TOAST_ICON[e.kind] ?? null);
  }
  bus.on("season:result", ({ lines }) => active && lines.forEach(resultToast));
  bus.on("season:day", onDay);
  bus.on("season:year", ({ year }) => active && toast(`Year ${year} begins`, "A new fixture is out: Compete → Fixture."));
  const onToast = (p) => {
    const r = toastRect();
    return !!r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  };
  const onBars = (p) => topBar.contains(p) || bottomBar().contains(p) || hint.contains(p) || onToast(p);
  function coachRect() {
    if (!coach) return null;
    const p = iso.toWorld(coach.agent.x, coach.agent.y);
    const h = COACH.height;
    return { x: p.x - h * 0.3, y: p.y - h, w: h * 0.6, h: h * 1.05 };
  }
  function pickAt(sx, sy) {
    const w = camera.screenToWorld(sx, sy);
    const r = coachRect();
    if (r && w.x >= r.x && w.x <= r.x + r.w && w.y >= r.y && w.y <= r.y + r.h) return "coach";
    const order = [...STATIONS].sort((a, b) => depthOf(b) - depthOf(a));
    for (const s of order) if (pointInPoly(w, stationShape(iso, s))) return s.id;
    return null;
  }
  const depthOf = (s) => s.at.col + s.size.w / 2 + s.at.row + s.size.h / 2;
  function rectOf(id) {
    if (id === "menu" || AREAS.some((a) => a.id === id)) return bottomBar().buttonRect(id);
    if (id === "hint") return hint.current ? hintRect() : null;
    if (id === "help") return topBar.helpRect();
    if (id === "stats") return topBar.statsRect();
    if (id === "toast") return toastRect();
    if (id.startsWith("place:")) return placing ? placeRects()[id.slice(6)] ?? null : null;
    if (id === "pause" || /^speed\d$/.test(id)) return topBar.buttons().find((b) => b.id === id)?.rect ?? null;
    let pt = null;
    if (id.startsWith("cast:")) {
      const c = cast.find((x) => x.id === id.slice(5));
      if (!c) return null;
      const p2 = iso.toWorld(c.walker.agent.x, c.walker.agent.y);
      pt = { x: p2.x, y: p2.y - COACH.height * 0.5 };
    } else if (id === "coach") {
      const r = coachRect();
      if (r) pt = { x: r.x + r.w / 2, y: r.y + r.h * 0.55 };
    } else {
      const s = stationById(id);
      if (!s) return null;
      const c = iso.cellCenter(s.at.col + s.size.w / 2 - 0.5, s.at.row + s.size.h / 2 - 0.5);
      pt = { x: c.x, y: c.y - (s.kind === "oval" ? 0 : s.tall * 0.8) };
    }
    if (!pt) return null;
    const p = camera.worldToScreen(pt.x, pt.y);
    return { x: p.x - 10, y: p.y - 10, w: 20, h: 20 };
  }
  const screen = {
    camera,
    iso,
    get grid() {
      return grid;
    },
    get stations() {
      return STATIONS;
    },
    get placing() {
      return placing;
    },
    ghostTo: (col, row) => placing && ghostAt(col, row),
    hint,
    topBar,
    bottomBar,
    get coach() {
      return coach;
    },
    get cast() {
      return cast.map((c) => ({ id: c.id, chibi: c.chibi, doing: c.walker.doing, phase: c.walker.phase, x: c.walker.agent.x, y: c.walker.agent.y }));
    },
    get gestures() {
      return gestures;
    },
    pickAt,
    rectOf,
    notes,
    get toasts() {
      return { showing: notes.toasts.map((t2) => t2.entry.title), waiting: notes.toastWaiting.map((e) => e.title) };
    },
    enter() {
      active = true;
      const d = data();
      groundsOf(d ?? {});
      placing = null;
      coach = null;
      cast = [];
      castKey = "";
      if (d) syncLayout(true);
      coachSeen = null;
      t = 0;
      notes.reset();
      calendar.bind();
      fitCamera(true);
    },
    exit() {
      active = false;
      gestures.reset();
    },
    onBack() {
      onBack();
      return true;
    },
    onDown(p) {
      if (placing && onPlacePanel(p)) return;
      if (!onBars(p)) gestures.down(p);
    },
    onUp: (p) => gestures.up(p),
    onDragStart(p) {
      const c = placing ? cellAt(p.x, p.y) : null;
      if (c && c.col >= placing.col && c.col < placing.col + ghostSize().w && c.row >= placing.row && c.row < placing.row + ghostSize().h) {
        placing.grab = { dc: c.col - placing.col, dr: c.row - placing.row };
        return;
      }
      gestures.dragStart(p);
    },
    onDrag(p) {
      focus = null;
      if (placing?.grab) {
        const c = cellAt(p.x, p.y);
        if (c.col - placing.grab.dc !== placing.col || c.row - placing.grab.dr !== placing.row) ghostAt(c.col - placing.grab.dc, c.row - placing.grab.dr);
        return;
      }
      gestures.drag(p);
    },
    onDragEnd(p) {
      if (placing?.grab) return void (placing.grab = null);
      gestures.dragEnd(p);
    },
    onWheel: (p) => gestures.wheel(p),
    onTap(p) {
      if (onToast(p)) {
        notes.toasts.shift();
        return;
      }
      if (placing) {
        const r = placeRects();
        if (hitRect(p, r.turn)) return turnGhost();
        if (hitRect(p, r.ok)) return confirmPlace();
        if (hitRect(p, r.cancel)) return void (placing = null);
        if (onPlacePanel(p) || topBar.contains(p) || bottomBar().contains(p)) return;
        const c = cellAt(p.x, p.y);
        const sz = ghostSize();
        return void ghostAt(c.col - Math.floor(sz.w / 2), c.row - Math.floor(sz.h / 2));
      }
      if (topBar.handleTap(p)) return;
      if (hint.handleTap(p)) return;
      if (bottomBar().handleTap(p)) return;
      if (gestures.multiTouch) return;
      const id = pickAt(p.x, p.y);
      if (id) route(id, "art");
    },
    update(dt) {
      t += dt;
      calendar.update(dt);
      syncLayout();
      notes.update(dt);
      coach?.update(dt);
      syncCast();
      for (const c of cast) c.walker.update(dt);
      hint.update(dt);
      if (focus) {
        const k = Math.min(1, dt * 6);
        const cx = camera.x + camera.visibleW / 2;
        const cy = camera.y + camera.visibleH / 2;
        camera.centerOn(cx + (focus.x - cx) * k, cy + (focus.y - cy) * k);
        if (Math.hypot(focus.x - cx, focus.y - cy) < 4) focus = null;
      }
    },
    render(ctx) {
      const f = renderer.full;
      if (!backdrop?.draw(ctx, f, { shiftX: -camera.x * 0.06, shiftY: -camera.y * 0.04, focusY: 0.35 })) {
        ctx.fillStyle = C.bg;
        ctx.fillRect(f.x, f.y, f.w, f.h);
      }
      const d = data();
      if (!d) return;
      camera.apply(ctx);
      drawLot(ctx, iso, lotCols, assets);
      const shown = placing?.move ? STATIONS.filter((s) => s.id !== placing.id) : STATIONS;
      const items = shown.map((s) => ({ depth: s.kind === "oval" ? -1 : depthOf(s), draw: () => drawStation(ctx, assets, iso, s) }));
      if (coach) items.push({ depth: (coach.agent.x + coach.agent.y) / GRID.cell, draw: () => drawCoach(ctx, d) });
      for (const c of cast) items.push({ depth: (c.walker.agent.x + c.walker.agent.y) / GRID.cell, draw: () => drawCast(ctx, c) });
      items.sort((a, b) => a.depth - b.depth);
      for (const it of items) it.draw();
      for (const s of shown) drawStationTag(ctx, iso, s, camera.zoom);
      if (placing) drawGhost(ctx);
      camera.restore(ctx);
      topBar.render(ctx);
      hint.render(ctx);
      const tr = toastRect();
      const ic = notes.toasts[0]?.entry.icon;
      const drawIcon = ic && assets?.has(ic) ? (c, e, r) => assets.drawContained(c, e.icon, r) : null;
      if (tr) drawToasts(ctx, notes.toasts.slice(0, 1), { x: tr.x, y: tr.y, w: tr.w, life: notes.toastSec, drawIcon, moreText: (n) => `+${n} more waiting` });
      bottomBar().render(ctx);
      if (placing) drawPlacePanel(ctx);
    }
  };
  let placing = null;
  const PANEL_H = 214;
  bus.on("grounds:place", ({ id, move = false }) => {
    const d = data();
    if (!d || !facilityById(id)) return;
    syncLayout();
    const it = move ? itemOf(d, id) : null;
    if (move && !it) return;
    const at = it ? { col: it.col, row: it.row } : spotFor(d, id, 0) ?? { col: 1, row: 1 };
    placing = { id, move, col: at.col, row: at.row, rot: it?.rot ?? 0, res: null };
    ghostAt(at.col, at.row);
    const c = iso.cellCenter(at.col + ghostSize().w / 2 - 0.5, at.row + ghostSize().h / 2 - 0.5);
    focus = { x: c.x, y: c.y };
  });
  function cellAt(sx, sy) {
    const w = camera.screenToWorld(sx, sy);
    const pl = iso.toPlan(w.x, w.y);
    return { col: Math.floor(pl.x / GRID.cell), row: Math.floor(pl.y / GRID.cell) };
  }
  function ghostSize() {
    const f = facilityById(placing.id);
    return placing.rot ? { w: f.h, h: f.w } : { w: f.w, h: f.h };
  }
  function ghostAt(col, row) {
    const d = data();
    if (!placing || !d) return;
    placing.col = col;
    placing.row = row;
    const ignore = placing.move ? itemOf(d, placing.id)?.uid : null;
    placing.res = checkSpot(d, placing.id, col, row, placing.rot, ignore);
  }
  function turnGhost() {
    placing.rot = placing.rot ? 0 : 1;
    ghostAt(placing.col, placing.row);
  }
  function confirmPlace() {
    const d = data();
    if (!placing?.res?.ok || !d) return;
    const f = facilityById(placing.id);
    const r = placing.move ? moveFacility(d, placing.id, placing.col, placing.row, placing.rot) : build(d, placing.id, placing.col, placing.row, placing.rot);
    if (!r.ok) {
      placing.res = { ok: false, reason: r.why };
      return;
    }
    toast("Club Grounds", placing.move ? `The ${f.name} has moved.` : `The ${f.name} is built! Tap it for its level and upgrades.`);
    placing = null;
    onSaveSoon();
    syncLayout();
  }
  function placeRects() {
    const b = bottomBar().rect();
    const x = b.x + 12;
    const w = b.w - 24;
    const y = b.y - PANEL_H - 12;
    const bw = (w - 48) / 3;
    const by = y + PANEL_H - 96;
    return { panel: { x, y, w, h: PANEL_H }, turn: { x: x + 12, y: by, w: bw, h: 84 }, ok: { x: x + 24 + bw, y: by, w: bw, h: 84 }, cancel: { x: x + 36 + bw * 2, y: by, w: bw, h: 84 } };
  }
  const onPlacePanel = (p) => !!placing && hitRect(p, placeRects().panel);
  function drawPlacePanel(ctx) {
    const r = placeRects();
    const f = facilityById(placing.id);
    const ok = !!placing.res?.ok;
    ctx.save();
    ctx.fillStyle = C.panel;
    ctx.strokeStyle = C.outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(r.panel.x, r.panel.y, r.panel.w, r.panel.h, 22);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = C.text;
    ctx.font = font(36, true);
    const title = placing.move ? `Move: ${f.name}` : `Build: ${f.name} · ${money(f.cost)} Cr`;
    ctx.fillText(title, r.panel.x + 20, r.panel.y + 36, r.panel.w - 40);
    ctx.font = font(28);
    ctx.fillStyle = ok ? C.good : C.bad;
    ctx.fillText(ok ? "Drag it or tap the grounds to move it, then place it" : placing.res?.reason ?? "Not there", r.panel.x + 20, r.panel.y + 80, r.panel.w - 40);
    ctx.restore();
    drawButton(ctx, r.turn, "Turn", { accent: C.progress });
    drawButton(ctx, r.ok, placing.move ? "Move here" : "Build here", { disabled: !ok, accent: C.good });
    drawButton(ctx, r.cancel, "Cancel", { accent: C.progress });
  }
  function drawGhost(ctx) {
    const sz = ghostSize();
    const ok = !!placing.res?.ok;
    ctx.save();
    const pts = iso.outline(placing.col, placing.row, sz.w, sz.h);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (const q of pts.slice(1)) ctx.lineTo(q.x, q.y);
    ctx.closePath();
    ctx.fillStyle = ok ? "rgba(80,190,90,0.45)" : "rgba(220,70,60,0.45)";
    ctx.fill();
    ctx.strokeStyle = ok ? C.good : C.bad;
    ctx.lineWidth = 6;
    ctx.stroke();
    const f = facilityById(placing.id);
    ctx.globalAlpha = 0.6;
    drawStation(ctx, assets, iso, { ...f, at: { col: placing.col, row: placing.row }, size: sz, door: { col: placing.col + Math.floor(sz.w / 2), row: placing.row + sz.h } });
    ctx.restore();
  }
  function drawCast(ctx, c) {
    const a = c.walker.agent;
    const p = iso.toWorld(a.x, a.y);
    if (c.seen) {
      const dx = p.x - c.seen.x;
      const dy = p.y - c.seen.y;
      if (Math.abs(dx) + Math.abs(dy) > 0.5) c.facing = dy > 0 ? { back: false, mirror: dx > 0 } : { back: true, mirror: dx < 0 };
    }
    c.seen = { x: p.x, y: p.y };
    const walking = c.walker.phase === "walk";
    drawWalker(ctx, assets, c.chibi, { x: p.x, y: p.y, h: COACH.height, anim: walking ? "walk" : "work", back: walking && c.facing.back, mirror: c.facing.mirror, t: t + c.id.length });
  }
  function drawCoach(ctx, d) {
    const a = coach.agent;
    const p = iso.toWorld(a.x, a.y);
    if (coachSeen) {
      const dx = p.x - coachSeen.x;
      const dy = p.y - coachSeen.y;
      if (Math.abs(dx) + Math.abs(dy) > 0.5) {
        facing = dy > 0 ? { back: false, mirror: dx > 0 } : { back: true, mirror: dx < 0 };
      }
    }
    coachSeen = { x: p.x, y: p.y };
    const walking = coach.phase === "walk";
    const pose = { x: p.x, y: p.y, h: COACH.height, anim: walking ? "walk" : "work", back: walking && facing.back, mirror: facing.mirror, t };
    if (!drawWalker(ctx, assets, COACH.sheet, pose)) drawWalkerStandIn(ctx, { x: p.x, y: p.y, h: COACH.height, color: colourById(d.club.colours.primary)?.hex ?? C.progress });
  }
  return screen;
}
export {
  BOTTOM_BAR_H,
  createGroundsScreen
};
