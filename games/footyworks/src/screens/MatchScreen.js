import { THEME, font } from "../../../../core/Theme.js";
import { crestKey } from "../../data/art.js";
import { drawButton, hitRect } from "../../../../core/ui/Button.js";
import { text, panel } from "../../../../core/ui/Kit.js";
import { createMatch } from "../match/MatchWorld.js";
import { createMoments } from "../match/moments.js";
import { COACH_OPTIONS, BENCH_OPTIONS, GAME_PLANS, cleanPlan } from "../../data/coach.js";
import { planById } from "../../data/plans.js";
import { fitOf, ROLE_POSITION } from "../../data/positions.js";
import { TIME, FIELD } from "../../data/match.js";
import { createControls, drawSetShotMeter } from "../ui/matchControls.js";
import { makeView, SQ, drawOvalStandIn, drawPostsStandIn, drawFootballerStandIn, drawBallStandIn, coloursClash } from "../ui/matchArt.js";
const C = THEME.color;
const S = THEME.size;
const TOP_H = 210;
const BOT_H = 130;
const BREAK_NAMES = ["Quarter time", "Half time", "Three-quarter time"];
const START_NAMES = ["Start the second quarter", "Start the second half", "Start the last quarter"];
const MODE_NAMES = { watch: "Watch", coach: "Coach", play: "Play" };
const EVENT_ICON = { mark: "ui_footy_07", spoil: "ui_footy_08", tackle: "ui_footy_09", free: "ui_footy_06" };
const EVENT_TEXT = {
  goal: (n, t) => `GOAL! ${n} (${t})`,
  behind: (n, t, e) => e.rushed ? `Rushed behind (${t})` : `Behind: ${n} (${t})`,
  mark: (n, t) => `Mark: ${n} (${t})`,
  tackle: (n, t) => `Tackle: ${n} (${t})`,
  free: (n, t) => `Free kick: ${n} (${t})`,
  spoil: (n, t) => `Spoiled by ${n} (${t})`,
  outOnFull: (n, t) => `Out on the full: free kick (${t})`
};
function createMatchScreen({ renderer, layout, settings, dialog, onLeave, bus = null, assets = null }) {
  let m = null;
  let opts = null;
  let speed = 1;
  let paused = false;
  let camera = "overview";
  let camAt = { x: 0, y: 0, s: 0 };
  let shakeT = 0;
  const SHAKE = { time: 0.35, low: 0.25, normal: 0.55 };
  const shakeAmp = () => {
    const k = settings.get("screenShake") ?? "normal";
    if (k === "off" || settings.get("reducedFlashes") === true || settings.get("fpsMode") === "low") return 0;
    return (SHAKE[k] ?? SHAKE.normal) * Math.max(0, shakeT / SHAKE.time);
  };
  let banner = null;
  let fps = { frames: 0, t: 0, value: 0, worst: 0, last: 0 };
  let clash = false;
  let marker = false;
  let mode = "watch";
  let modeMenu = false;
  let moments = null;
  let prompt = null;
  let momentPrev = null;
  let seenNo = 0;
  let coachTab = "plan";
  let active = false;
  let hold = false;
  let told = { brk: -1, prompt: null, done: false };
  const CTRL_H = 470;
  const ctrlArea = () => {
    const b = botRect();
    return { x: sr().x, y: b.y - CTRL_H - 6, w: sr().w, h: CTRL_H };
  };
  const controls = createControls({
    area: ctrlArea,
    assets,
    leftHanded: () => settings.get("leftHanded") === true,
    onAction: (id, what) => {
      if (!m || mode !== "play" || paused || m.done) return;
      const c = m.control;
      if (id === "stick") {
        const v = controls.toField(controls.stickVector);
        c.move(v.x, v.y);
      } else if (id === "kick") what === "down" ? c.kickDown() : c.kickUp();
      else if (id === "sprint") c.sprint(what === "down");
      else if (what === "down" && id === "handball") c.handball();
      else if (what === "down" && id === "contest") c.contest();
      else if (what === "down" && id === "switch") c.switchPlayer();
    }
  });
  bus?.on("input:move", (p) => active && mode === "play" && controls.move(p));
  function setMode(next, { player = null, moment = false } = {}) {
    if (next === true || next === false) next = next ? "play" : "watch";
    if (!MODE_NAMES[next]) return;
    if (!moment) momentPrev = null;
    mode = next;
    modeMenu = false;
    controls.reset();
    if (!m) return;
    m.setPlay(mode === "play", { team: 0, player, assist: settings.get("aimAssist") ?? "normal", autoSwitch: settings.get("autoSwitch") ?? "normal", setShotAssist: settings.get("setShotAssist") === true });
    if (mode === "play") speed = 1;
    if (mode === "play") m.usedPlay = true;
  }
  const breakWaiting = () => !!m && m.phase === "break" && !m.breakGo;
  const coachArea = () => ctrlArea();
  const TABS = [
    { id: "plan", label: "Tactics" },
    { id: "gameplan", label: "Game plan" },
    { id: "bench", label: "Bench" },
    { id: "matchups", label: "Matchups" }
  ];
  function tabRects() {
    const a = coachArea();
    const w = Math.min(196, (a.w - 56 - 30) / TABS.length);
    return TABS.map((t, i) => ({ id: `tab:${t.id}`, tab: t.id, label: t.label, rect: { x: a.x + 28 + i * (w + 10), y: a.y + 14, w, h: 62 } }));
  }
  function benchFor(b) {
    let best = null;
    for (const p of m.players) {
      if (p.team !== 0 || m.ball.holder === p || p.setShot > 0) continue;
      if (fitOf(b.positions, p.role).penalty < -6) continue;
      if (!best || p.fatigue > best.fatigue) best = p;
    }
    return best;
  }
  function threats() {
    const score = (p) => p.kick + p.contest + p.iq + p.athletic * 0.5;
    return m.players.filter((p) => p.team === 1 && p.line !== "def" && !p.ruck).sort((a, b) => score(b) - score(a)).slice(0, 3);
  }
  function taggersFor(t) {
    const fwd = t.line === "fwd";
    const score = (p) => fwd ? p.contest + p.iq : p.athletic + p.contest;
    return m.players.filter((p) => p.team === 0 && (fwd ? p.line === "def" : p.line === "mid" && !p.ruck)).sort((a, b) => score(b) - score(a)).slice(0, 4);
  }
  const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);
  const planList = () => opts?.planList ?? GAME_PLANS.map((g) => ({ id: g.id, name: g.name, open: g.id === "GP01", stars: 1, why: null }));
  function gamePlanRects() {
    const a = coachArea();
    const out = [];
    const list = planList();
    const rows = Math.ceil(list.length / 2);
    const top = a.y + 86;
    const rowH = Math.min(96, (a.h - 96 - 150) / rows);
    const w = (a.w - 56 - 10) / 2;
    list.forEach((g, i) => {
      const rect = { x: a.x + 28 + i % 2 * (w + 10), y: top + Math.floor(i / 2) * rowH, w, h: rowH - 10 };
      if (g.open) out.push({ id: `coach:plan:${g.id}`, opt: "plan", val: g.id, label: `${g.name} ${stars(g.stars)}`, rect });
      else out.push({ id: `coach:plan:${g.id}`, shut: g, label: `${g.name} (locked)`, locked: true, rect });
    });
    const cur = list.find((g) => g.id === m.plans[0].plan);
    const y = top + rows * rowH + 6;
    if (cur && cur.stars >= 5 && planById(cur.id).advanced) chipRow(out, { id: "adv", label: planById(cur.id).advanced.name, options: [{ id: "off", label: "Off" }, { id: "on", label: "On" }] }, y, 64, a);
    return out;
  }
  function coachRects() {
    if (coachTab === "gameplan") return gamePlanRects();
    if (coachTab === "bench") return benchRects();
    if (coachTab === "matchups") return tagRects();
    const a = coachArea();
    const out = [];
    const rowH = (a.h - 128) / COACH_OPTIONS.length;
    const left = a.x + 28;
    const chipX = a.x + a.w * 0.4;
    const chipW = a.w * 0.6 - 28;
    COACH_OPTIONS.forEach((o, i) => {
      const y = a.y + 84 + i * rowH;
      const n = o.options.length;
      const gap = 10;
      const w = (chipW - gap * (n - 1)) / n;
      o.options.forEach((c, j) => out.push({ id: `coach:${o.id}:${c.id}`, opt: o.id, val: c.id, label: c.label, rect: { x: chipX + j * (w + gap), y: y + 6, w, h: rowH - 14 } }));
      out.push({ id: `label:${o.id}`, label: o.label, rect: { x: left, y: y + 6, w: chipX - left - 10, h: rowH - 14 } });
    });
    return out;
  }
  function chipRow(out, o, y, h, a) {
    const chipX = a.x + a.w * 0.4;
    const chipW = a.w * 0.6 - 28;
    const n = o.options.length;
    const w = (chipW - 10 * (n - 1)) / n;
    o.options.forEach((c, j) => out.push({ id: `coach:${o.id}:${c.id}`, opt: o.id, val: c.id, label: c.label, rect: { x: chipX + j * (w + 10), y, w, h } }));
    out.push({ id: `label:${o.id}`, label: o.label, rect: { x: a.x + 28, y, w: chipX - a.x - 38, h } });
  }
  function benchRects() {
    const a = coachArea();
    const out = [];
    BENCH_OPTIONS.forEach((o, i) => chipRow(out, o, a.y + 86 + i * 66, 56, a));
    const top = a.y + 86 + BENCH_OPTIONS.length * 66 + 4;
    const rowH = (a.y + a.h - 10 - top) / 5;
    m.teams[0].bench.forEach((b, i) => {
      const off = benchFor(b);
      const y = top + i * rowH;
      out.push({ id: `benchinfo:${i}`, label: `${b.name} · ${b.positions?.[0] ?? ""} · tired ${Math.round(b.fatigue)}`, rect: { x: a.x + 28, y, w: a.w * 0.4, h: rowH - 6 } });
      out.push({ id: `bench:${i}`, bench: b, off, label: off ? `On for ${off.name} (${Math.round(off.fatigue)})` : "No spot fits", locked: !off, rect: { x: a.x + a.w * 0.4 + 10, y, w: a.w * 0.6 - 38, h: rowH - 6 } });
    });
    return out;
  }
  function tagRects() {
    const a = coachArea();
    const out = [];
    const list = threats();
    const rowH = (a.h - 96) / 3;
    list.forEach((t, i) => {
      const y = a.y + 86 + i * rowH;
      const tag = m.teams[0].tags.find((x) => x.on === t.id);
      const by = tag ? m.players.find((p) => p.id === tag.by) ?? m.teams[0].bench.find((p) => p.id === tag.by) : null;
      out.push({ id: `taginfo:${i}`, label: `Their ${t.name} (${ROLE_POSITION[t.role]})`, rect: { x: a.x + 28, y, w: a.w * 0.4, h: rowH - 12 } });
      out.push({ id: `tag:${i}`, threat: t, label: by ? `Tagged by ${by.name}` : "No tag: tap to set", rect: { x: a.x + a.w * 0.4 + 10, y, w: a.w * 0.6 - 38, h: rowH - 12 } });
    });
    return out;
  }
  function cycleTag(t) {
    const cands = taggersFor(t);
    const tag = m.teams[0].tags.find((x) => x.on === t.id);
    const i = tag ? cands.findIndex((p) => p.id === tag.by) : -1;
    const next = cands[i + 1] ?? null;
    if (tag) m.setTag(0, tag.by, null);
    if (next) {
      if (!m.setTag(0, next.id, t.id)) banner = { text: "Three tags at most", t: 1.6 };
    }
  }
  const skipRect = () => {
    const a = ctrlArea();
    const w = 330;
    return mode === "coach" ? { x: a.x + a.w - w - 24, y: a.y + 14, w, h: 62 } : { x: a.x + a.w - w - 24, y: a.y + a.h - 86, w, h: 72 };
  };
  function modeChips() {
    const b = buttons().find((x) => x.id === "mode")?.rect;
    if (!b) return [];
    const w = Math.max(b.w, 230);
    return ["watch", "coach", "play"].map((id, i) => ({ id: `mode:${id}`, mode: id, label: MODE_NAMES[id], rect: { x: Math.min(b.x, sr().x + sr().w - w - 8), y: b.y - 20 - (3 - i) * 100, w, h: 88 } }));
  }
  const promptH = 470;
  function promptButtons() {
    const r = centreCard(null, promptH);
    const w = (r.w - 100) / 2;
    return [
      { id: "moment:yes", label: "Play it", rect: { x: r.x + 40, y: r.y + r.h - 140, w, h: 110 } },
      { id: "moment:no", label: "Let the AI play", rect: { x: r.x + 60 + w, y: r.y + r.h - 140, w, h: 110 } }
    ];
  }
  const breakH = 760;
  function breakButtons() {
    const r = centreCard(null, breakH);
    const w = (r.w - 100) / 2;
    const list = [{ id: "break:go", label: START_NAMES[m.quarter - 1] ?? "Start", rect: { x: r.x + 60 + w, y: r.y + r.h - 140, w, h: 110 } }];
    list.push({ id: "break:coach", label: mode === "coach" ? "Coach is open" : "Coach", locked: mode === "coach", rect: { x: r.x + 40, y: r.y + r.h - 140, w, h: 110 } });
    return list;
  }
  function choosePlan(opt, val) {
    if (!m) return;
    const plan = m.setPlan(0, { [opt]: val });
    opts?.onPlan?.(cleanPlan(plan));
  }
  function skipToBreak() {
    if (!m || m.done || mode === "play") return;
    let n = 0;
    const dt = 1 / 40;
    while (!m.done && !breakWaiting() && n++ < 4e4) m.step(dt);
    prompt = null;
    seenNo = m.eventNo;
    banner = { text: m.done ? "Skipped to full time" : `Skipped to ${(BREAK_NAMES[m.quarter - 1] ?? "the break").toLowerCase()}`, t: 2 };
  }
  const sr = () => layout.safeRect;
  const topRect = () => ({ x: sr().x + 16, y: sr().y + 12, w: sr().w - 32, h: TOP_H });
  const botRect = () => ({ x: sr().x + 16, y: sr().y + sr().h - BOT_H - 12, w: sr().w - 32, h: BOT_H });
  function buttons() {
    const r = botRect();
    const list = [
      { id: "pause", label: paused ? "Play" : "Pause", w: 1.25 },
      { id: "speed1", label: "1×", w: 0.8, active: !paused && speed === 1 },
      { id: "speed2", label: "2×", w: 0.8, active: !paused && speed === 2, locked: mode === "play" },
      { id: "mode", label: MODE_NAMES[mode], w: 1.1, active: modeMenu },
      { id: "camera", label: mode === "play" ? "Player" : camera === "overview" ? "Overview" : "Follow", w: 1.3 },
      { id: "leave", label: m?.done ? "Done" : "Leave", w: 1.1 }
    ];
    const total = list.reduce((t, b) => t + b.w, 0);
    const gap = 12;
    const unit = (r.w - 16 - gap * (list.length - 1)) / total;
    let x = r.x + 8;
    return list.map((b) => {
      const rr = { x, y: r.y + 10, w: b.w * unit, h: r.h - 20 };
      x += rr.w + gap;
      return { ...b, rect: rr };
    });
  }
  const fieldArea = () => {
    const f = renderer.full;
    const top = topRect().y + TOP_H + 10;
    const bot = mode === "play" ? ctrlArea().y + CTRL_H * 0.45 : mode === "coach" ? ctrlArea().y - 6 : botRect().y - 10;
    return { x: f.x, y: top, w: f.w, h: bot - top };
  };
  function view() {
    const a = fieldArea();
    const byW = (a.w - 24) / (FIELD.halfWidth * 2 + 8);
    const sq = Math.max(SQ * 0.9, Math.min(1.3, (a.h - 24) / ((FIELD.halfLength * 2 + 10) * byW)));
    const fit = Math.min(byW, (a.h - 24) / ((FIELD.halfLength * 2 + 10) * sq));
    let s = fit;
    let cx = 0;
    let cy = 0;
    const follow = mode === "play" ? m?.user.player : camera === "ball" ? m?.ball : null;
    if (follow && m) {
      s = fit * (mode === "play" ? 2.3 : 2.1);
      cx = follow.x + (mode === "play" ? m.teams[0].dir * 8 : 0);
      cy = follow.y;
      const maxX = Math.max(0, FIELD.halfLength + 6 - a.h / 2 / (s * sq));
      const maxY = Math.max(0, FIELD.halfWidth + 6 - a.w / 2 / s);
      cx = Math.max(-maxX, Math.min(maxX, cx));
      cy = Math.max(-maxY, Math.min(maxY, cy));
    }
    if (!camAt.s) camAt = { x: cx, y: cy, s };
    return { want: { x: cx, y: cy, s }, area: a, sq };
  }
  const screen = {
    get match() {
      return m;
    },
    get speed() {
      return speed;
    },
    get paused() {
      return paused;
    },
    get camera() {
      return camera;
    },
    get mode() {
      return mode;
    },
    controls,
    setMode,
    get moments() {
      return moments;
    },
    get prompt() {
      return prompt;
    },
    get modeMenu() {
      return modeMenu;
    },
    skipToBreak,
    get coachTab() {
      return coachTab;
    },
    get banner() {
      return banner?.text ?? null;
    },
    // a rect for the browser tests: bar buttons, mode chips, Coach chips, skip, prompt and break buttons
    shakeNow: () => shakeAmp(),
    // (tests)
    get hold() {
      return hold;
    },
    set hold(v) {
      hold = !!v;
    },
    rectOf(id) {
      if (id === "score") return m ? topRect() : null;
      if (id === "skip") return mode === "play" ? null : skipRect();
      if (id === "done") return m?.done ? doneRect() : null;
      if (id.startsWith("mode:")) return modeChips().find((c) => c.id === id)?.rect ?? null;
      if (id.startsWith("coach:") || id.startsWith("bench:") || id.startsWith("tag:")) return mode === "coach" ? coachRects().find((c) => c.id === id)?.rect ?? null : null;
      if (id.startsWith("tab:")) return mode === "coach" ? tabRects().find((c) => c.id === id)?.rect ?? null : null;
      if (id.startsWith("moment:")) return prompt ? promptButtons().find((c) => c.id === id)?.rect ?? null : null;
      if (id.startsWith("break:")) return breakWaiting() ? breakButtons().find((c) => c.id === id)?.rect ?? null : null;
      return buttons().find((b) => b.id === id)?.rect ?? null;
    },
    controlRect: (id) => controls.buttonRect(id),
    get clash() {
      return { clash, marker };
    },
    get fps() {
      return fps;
    },
    buttons,
    buttonRect: (id) => buttons().find((b) => b.id === id)?.rect ?? null,
    open(o) {
      opts = o;
      if (o.ground) assets?.has(o.ground);
      m = createMatch({ sides: o.sides, seed: o.seed, plans: [cleanPlan(o.plan), null], holdBreaks: true, mastery: [o.mastery ?? null, null], execution: [o.execution ?? 1, 1], settleMult: [o.settleMult ?? 1, 1] });
      moments = createMoments(m, { team: 0 });
      prompt = null;
      momentPrev = null;
      modeMenu = false;
      seenNo = 0;
      speed = 1;
      paused = false;
      camera = settings.get("matchCamera") === "ball" ? "ball" : "overview";
      mode = "watch";
      controls.reset();
      camAt = { x: 0, y: 0, s: 0 };
      banner = { text: `${o.title ?? "Practice match"}: first bounce`, t: 2.5 };
      hold = false;
      told = { brk: -1, prompt: null, done: false };
      bus?.emit("match:opened", { title: o.title ?? "Practice match" });
      fps = { frames: 0, t: 0, value: 0, worst: 0, last: 0 };
      clash = coloursClash(o.sides[0].colours[0], o.sides[1].colours[0]);
      marker = clash && settings.get("colourClash") !== false;
    },
    enter() {
      active = true;
    },
    exit() {
      active = false;
      controls.reset();
    },
    onDown(p) {
      if (mode === "play" && m && !m.done && !prompt && !breakWaiting() && !modeMenu && controls.contains(p)) controls.down(p);
    },
    onUp(p) {
      controls.up(p);
    },
    onBack() {
      leave();
      return true;
    },
    onTap(p) {
      if (!m) return;
      if (m.done) {
        const done = doneRect();
        if (hitRect(p, done)) return finish();
      }
      if (prompt) {
        const pb = promptButtons().find((x) => hitRect(p, x.rect));
        if (pb) answerMoment(pb.id === "moment:yes");
        return;
      }
      if (modeMenu) {
        const c = modeChips().find((x) => hitRect(p, x.rect));
        modeMenu = false;
        if (c) setMode(c.mode);
        return;
      }
      if (breakWaiting()) {
        const bb = breakButtons().find((x) => hitRect(p, x.rect));
        if (bb?.id === "break:go") return m.resumeBreak();
        if (bb?.id === "break:coach" && !bb.locked) return setMode("coach");
      }
      if (mode === "coach") {
        const tb = tabRects().find((x) => hitRect(p, x.rect));
        if (tb) return coachTab = tb.tab;
        const c = coachRects().find((x) => (x.opt || x.bench || x.threat || x.shut) && hitRect(p, x.rect));
        if (c?.shut) return banner = { text: `${c.shut.name}: ${c.shut.why ?? "locked"}`, t: 2.2 };
        if (c?.opt === "plan" && c.val !== m.plans[0].plan) {
          choosePlan("plan", c.val);
          if (m.time < m.settleUntil[0]) banner = { text: `${planById(c.val).name}: settling in for ${Math.round(m.settleUntil[0] - m.time)} s`, t: 2 };
          return;
        }
        if (c?.opt) return choosePlan(c.opt, c.val);
        if (c?.bench && c.off) {
          if (m.interchange(0, c.off, c.bench)) banner = { text: `${c.bench.name} on for ${c.off.name}`, t: 1.8 };
          return;
        }
        if (c?.threat) return cycleTag(c.threat);
      }
      if (mode !== "play" && !m.done && !breakWaiting() && hitRect(p, skipRect())) return skipToBreak();
      const b = buttons().find((x) => hitRect(p, x.rect));
      if (!b) return;
      if (b.locked) return;
      if (b.id === "pause") paused = !paused;
      else if (b.id === "speed1" || b.id === "speed2") {
        speed = b.id === "speed1" ? 1 : 2;
        paused = false;
      } else if (b.id === "camera") {
        if (mode !== "play") camera = camera === "overview" ? "ball" : "overview";
      } else if (b.id === "mode") modeMenu = !modeMenu;
      else if (b.id === "leave") leave();
    },
    update(dt) {
      if (!m) return;
      if (!paused && !hold && !m.done && !prompt) m.step(dt * speed * TIME.timeScale);
      if (moments.active) {
        if (moments.over() && momentPrev) {
          const back = momentPrev;
          setMode(back);
          banner = { text: `Key Moment over: back to ${MODE_NAMES[back]}`, t: 2 };
        }
      } else if (!prompt && !paused && mode !== "play" && settings.get("keyMoments") !== false) {
        const mo = moments.check();
        if (mo) {
          prompt = mo;
          modeMenu = false;
        }
      }
      const fresh = Math.min(5, m.eventNo - seenNo, m.events.length);
      for (let i = m.events.length - fresh; i < m.events.length; i++) {
        const e = m.events[i];
        if (e.kind === "goal") shakeT = SHAKE.time;
        if (e.kind === "goal" || e.kind === "behind" || e.kind === "mark" || e.kind === "siren" || e.kind === "bounce") bus?.emit("match:event", { kind: e.kind, ours: e.team === 0 });
        const f = EVENT_TEXT[e.kind];
        if (!f) continue;
        const pl = e.player ? m.players.find((p) => p.id === e.player) : null;
        const t = m.teams[e.team]?.short ?? "";
        banner = { text: f(pl?.name ?? "", t, e), t: e.kind === "goal" ? 3 : 1.6, goal: e.kind === "goal", icon: EVENT_ICON[e.kind] ?? null };
      }
      seenNo = m.eventNo;
      if (breakWaiting() && told.brk !== m.quarter) {
        told.brk = m.quarter;
        bus?.emit("match:break", { quarter: m.quarter });
      }
      if (prompt && told.prompt !== prompt) {
        told.prompt = prompt;
        bus?.emit("match:prompt", {});
      }
      if (m.done && !told.done) {
        told.done = true;
        bus?.emit("match:fulltime", {});
      }
      if (banner && (banner.t -= dt) <= 0) banner = null;
      shakeT = Math.max(0, shakeT - dt);
      const v = view();
      const k = Math.min(1, dt * 4);
      camAt.x += (v.want.x - camAt.x) * k;
      camAt.y += (v.want.y - camAt.y) * k;
      camAt.s += (v.want.s - camAt.s) * k;
    },
    render(ctx) {
      const f = renderer.full;
      const now = performance.now();
      if (fps.last) {
        const ft = now - fps.last;
        fps.frames++;
        fps.t += ft;
        if (fps.frames > 30) fps.worst = Math.max(fps.worst, ft);
        if (fps.t >= 1e3) {
          fps.value = fps.frames * 1e3 / fps.t;
          fps.sample = { frames: fps.frames, ms: fps.t };
          fps.frames = 0;
          fps.t = 0;
        }
      }
      fps.last = now;
      ctx.fillStyle = "#4F8A3C";
      ctx.fillRect(f.x, f.y, f.w, f.h);
      if (!m) return;
      if ((m.done || m.phase === "break") && opts?.ground && assets?.has(opts.ground)) {
        drawGround(ctx, f);
        drawTop(ctx);
        drawBottom(ctx);
        if (m.phase === "break") drawBreak(ctx);
        if (m.done) drawResult(ctx);
        if (prompt) drawPrompt(ctx);
        return;
      }
      const a = fieldArea();
      const vv = view();
      const amp = shakeAmp();
      const jx = amp ? Math.sin(performance.now() / 23) * amp : 0;
      const jy = amp ? Math.cos(performance.now() / 31) * amp : 0;
      const vw = makeView({ cx: a.x + a.w / 2, cy: a.y + a.h / 2, s: camAt.s || vv.want.s, camX: camAt.x + jx, camY: camAt.y + jy, sq: vv.sq });
      drawOvalStandIn(ctx, vw, { assets, key: opts?.ground?.replace("match_oval_", "match_phone_oval_") });
      drawPostsStandIn(ctx, vw, 1, assets);
      const h = Math.max(44, 3.1 * vw.s);
      const order = [...m.players].sort((p, q) => q.x - p.x);
      const ballDrawn = { done: false };
      for (const p of order) {
        if (!ballDrawn.done && m.ball.x > p.x) {
          drawBallStandIn(ctx, vw, m.ball, assets);
          ballDrawn.done = true;
        }
        const pt = vw.toScreen(p.x, p.y);
        const t = m.teams[p.team];
        const away = clash && p.team === 1;
        const me = mode === "play" && m.user.player === p;
        drawFootballerStandIn(ctx, pt.x, pt.y, h, { main: away ? "#F7F7F2" : t.colours[0], second: away ? t.colours[0] : t.colours[1], num: p.num, ring: me ? "#2EC4F0" : m.ball.holder === p ? "#FFE15A" : null, clash: marker && away, faceLeft: p.vy < 0 });
        if (me) drawYouMark(ctx, pt.x, pt.y - h * 1.15, h);
      }
      if (!ballDrawn.done) drawBallStandIn(ctx, vw, m.ball, assets);
      drawPostsStandIn(ctx, vw, -1, assets);
      drawTop(ctx);
      if (mode === "play" && !m.done && !breakWaiting()) {
        const u = m.user;
        if (m.ball.holder === u.player && u.player?.setShot > 0) {
          const a2 = ctrlArea();
          drawSetShotMeter(ctx, { x: a2.x + 60, y: a2.y - 150, w: a2.w - 120, h: 130 }, m.meterValue(), m.meterWindow());
        }
        controls.render(ctx, m);
      }
      if (mode === "coach" && !m.done) drawCoach(ctx);
      if (mode !== "play" && !m.done && !breakWaiting()) drawButton(ctx, skipRect(), "Skip to the break", { accent: C.progress, font: font(S.small, true) });
      drawBottom(ctx);
      if (m.phase === "break") drawBreak(ctx);
      if (m.done) drawResult(ctx);
      if (prompt) drawPrompt(ctx);
      if (modeMenu) for (const c of modeChips()) drawButton(ctx, c.rect, c.label, { accent: c.mode === "play" ? C.action : c.mode === "coach" ? C.purple ?? C.progress : C.good, active: c.mode === mode, font: font(S.button, true) });
    }
  };
  function drawTop(ctx) {
    const r = topRect();
    panel(ctx, r, { fill: C.sheet, stroke: C.outline, lineWidth: 4, radius: 28 });
    const half = (r.w - 260) / 2;
    for (const t of [0, 1]) {
      const tm = m.teams[t];
      const x = t === 0 ? r.x + 20 : r.x + r.w - 20 - half;
      const crest = crestKey(tm.id);
      let tx = x + 34;
      if (crest && assets?.has(crest)) {
        assets.drawContained(ctx, crest, { x: x - 4, y: r.y + 14, w: 84, h: 84 });
        tx = x + 88;
      } else {
        ctx.fillStyle = tm.colours[0];
        ctx.fillRect(x, r.y + 22, 14, 70);
        ctx.fillStyle = tm.colours[1];
        ctx.fillRect(x + 14, r.y + 22, 8, 70);
      }
      text(ctx, tm.short, tx, r.y + 20, { size: S.body, bold: true, maxWidth: half - (tx - x) - 6 });
      text(ctx, m.scoreText(t), tx, r.y + 62, { size: S.heading, bold: true, color: C.actionDark, maxWidth: half - (tx - x) - 6 });
    }
    const label = m.done ? "Full time" : m.phase === "break" ? BREAK_NAMES[m.quarter - 1] ?? "Break" : m.clockText;
    text(ctx, label, r.x + r.w / 2, r.y + 36, { size: S.body, bold: true, align: "center", maxWidth: 240 });
    const att = m.teams[0].dir > 0 ? 0 : 1;
    text(ctx, `${m.teams[att].short} kick ↑`, r.x + r.w / 2, r.y + 84, { size: S.small, color: C.textMuted, align: "center", maxWidth: 250 });
    const line = banner?.text ?? (m.phase === "stoppage" ? "Ball-up" : m.ball.holder ? `${m.ball.holder.name} (${m.teams[m.ball.holder.team].short})` : "");
    if (line) {
      const br = { x: r.x + 20, y: r.y + r.h - 70, w: r.w - 40, h: 56 };
      panel(ctx, br, { fill: banner?.goal ? C.panelGold : C.panelAlt, stroke: banner?.goal ? C.action : C.line, lineWidth: 3, radius: 22 });
      const ic = banner?.icon && assets?.has(banner.icon) ? banner.icon : null;
      if (ic) assets.drawContained(ctx, ic, { x: br.x + 10, y: br.y + 4, w: br.h - 8, h: br.h - 8 });
      text(ctx, line, br.x + br.w / 2, br.y + br.h / 2, { size: S.small, bold: !!banner, align: "center", baseline: "middle", maxWidth: br.w - (ic ? 2 * br.h + 10 : 30) });
    }
  }
  function drawYouMark(ctx, x, y, h) {
    ctx.fillStyle = "#2EC4F0";
    ctx.strokeStyle = C.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - h * 0.22, y - h * 0.26);
    ctx.lineTo(x + h * 0.22, y - h * 0.26);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  function drawBottom(ctx) {
    const r = botRect();
    panel(ctx, r, { fill: C.sheet, stroke: C.outline, lineWidth: 4, radius: 28 });
    for (const b of buttons()) drawButton(ctx, b.rect, b.label, { accent: b.id === "leave" ? C.textMuted : b.id === "pause" ? C.action : b.id === "mode" ? C.good : C.progress, active: !!b.active, locked: !!b.locked, font: font(S.button, true) });
  }
  function drawGround(ctx, f) {
    const ar = assets.aspect(opts.ground);
    if (f.h > f.w) {
      const w = Math.max(f.h, f.w * ar);
      const h = w / ar;
      ctx.save();
      ctx.translate(f.x + f.w / 2, f.y + f.h / 2);
      ctx.rotate(-Math.PI / 2);
      assets.draw(ctx, opts.ground, -w / 2, -h / 2, w, h);
      ctx.restore();
    } else {
      const w = Math.max(f.w, f.h * ar);
      const h = w / ar;
      assets.draw(ctx, opts.ground, f.x + (f.w - w) / 2, f.y + (f.h - h) / 2, w, h);
    }
    ctx.fillStyle = "rgba(20, 28, 20, 0.28)";
    ctx.fillRect(f.x, f.y, f.w, f.h);
  }
  function centreCard(ctx, h) {
    const a = fieldArea();
    const w = Math.min(a.w - 60, 900);
    return { x: a.x + (a.w - w) / 2, y: a.y + (a.h - h) / 2, w, h };
  }
  function drawBreak(ctx) {
    if (!breakWaiting()) {
      const r2 = centreCard(ctx, 230);
      panel(ctx, r2, { fill: C.panel, stroke: C.outline, lineWidth: 4, radius: 28 });
      text(ctx, BREAK_NAMES[m.quarter - 1] ?? "Break", r2.x + r2.w / 2, r2.y + 30, { size: S.heading, bold: true, align: "center" });
      text(ctx, "The teams swap ends.", r2.x + r2.w / 2, r2.y + 120, { size: S.small, color: C.textMuted, align: "center" });
      return;
    }
    const r = centreCard(ctx, breakH);
    panel(ctx, r, { fill: C.panel, stroke: C.outline, lineWidth: 4, radius: 28 });
    text(ctx, BREAK_NAMES[m.quarter - 1] ?? "Break", r.x + r.w / 2, r.y + 26, { size: S.heading, bold: true, align: "center" });
    const cols = m.quarterScores.length;
    const nameW = r.w * 0.34;
    const colW = (r.w - 80 - nameW) / (cols + 0.4);
    let y = r.y + 112;
    for (let q = 0; q < cols; q++) text(ctx, `Q${q + 1}`, r.x + 40 + nameW + colW * (q + 0.5), y, { size: S.small, bold: true, color: C.textMuted, align: "center" });
    y += 48;
    for (const t of [0, 1]) {
      text(ctx, m.teams[t].short, r.x + 40, y, { size: S.body, bold: true, maxWidth: nameW - 10 });
      for (let q = 0; q < cols; q++) text(ctx, String(m.quarterScores[q][t]), r.x + 40 + nameW + colW * (q + 0.5), y, { size: S.body, bold: q === cols - 1, align: "center" });
      y += 56;
    }
    y += 14;
    const rows = [
      ["Disposals", (st) => st.kicks + st.handballs],
      ["Inside 50s", (st) => st.inside50],
      ["Clearances", (st) => st.clearances],
      ["Marks", (st) => st.marks],
      ["Tackles", (st) => st.tackles]
    ];
    for (const [label, f] of rows) {
      const a = f(m.teams[0].stats);
      const b = f(m.teams[1].stats);
      text(ctx, String(a), r.x + 60, y, { size: S.small, bold: a > b });
      text(ctx, label, r.x + r.w / 2, y, { size: S.small, color: C.textMuted, align: "center" });
      text(ctx, String(b), r.x + r.w - 60, y, { size: S.small, bold: b > a, align: "right" });
      y += 46;
    }
    text(ctx, "The teams swap ends.", r.x + r.w / 2, y + 6, { size: S.small, color: C.textMuted, align: "center" });
    for (const b of breakButtons()) drawButton(ctx, b.rect, b.label, { accent: b.id === "break:go" ? C.action : C.progress, locked: !!b.locked, font: font(S.button, true) });
  }
  function drawCoach(ctx) {
    const a = coachArea();
    panel(ctx, { x: a.x + 12, y: a.y, w: a.w - 24, h: a.h }, { fill: C.sheet, stroke: C.outline, lineWidth: 4, radius: 28 });
    const plan = planById(m.plans[0].plan);
    const mine = planList().find((g) => g.id === plan.id);
    for (const t of tabRects()) drawButton(ctx, t.rect, t.label, { accent: C.purple ?? C.progress, active: coachTab === t.tab, font: font(S.small, true) });
    if (coachTab === "plan") text(ctx, `Game plan: ${plan.name} ${stars(mine?.stars ?? 1)} (Game plan tab)`, a.x + a.w / 2, a.y + a.h - 6, { size: S.small, color: C.textMuted, align: "center", baseline: "bottom", maxWidth: a.w - 60 });
    if (coachTab === "gameplan") {
      const settling = m.time < m.settleUntil[0];
      const adv = m.plans[0].adv === "on" && (mine?.stars ?? 0) >= 5 && plan.advanced ? ` + ${plan.advanced.name}` : "";
      const line = settling ? `${plan.name}${adv}: settling in (80%) for ${Math.ceil(m.settleUntil[0] - m.time)} s` : `${plan.name}${adv}: ${plan.line}`;
      text(ctx, line, a.x + a.w / 2, a.y + a.h - 6, { size: S.small, color: C.textMuted, align: "center", baseline: "bottom", maxWidth: a.w - 60 });
    }
    for (const c of coachRects()) {
      if (c.bench || c.threat) {
        drawButton(ctx, c.rect, c.label, { accent: c.threat ? C.bad : C.good, locked: !!c.locked, font: font(S.small, true) });
        continue;
      }
      if (!c.opt) {
        text(ctx, c.label, c.rect.x, c.rect.y + c.rect.h / 2, { size: S.small, bold: true, baseline: "middle", maxWidth: c.rect.w });
        continue;
      }
      if (c.shut) {
        drawButton(ctx, c.rect, c.label, { accent: C.progress, locked: true, font: font(S.small, true) });
        continue;
      }
      drawButton(ctx, c.rect, c.label, { accent: C.progress, active: m.plans[0][c.opt] === c.val, font: font(S.small, true) });
    }
  }
  function drawPrompt(ctx) {
    const r = centreCard(ctx, promptH);
    panel(ctx, r, { fill: C.panelGold ?? C.panel, stroke: C.action, lineWidth: 5, radius: 28 });
    text(ctx, "Key Moment", r.x + r.w / 2, r.y + 26, { size: S.small, bold: true, color: C.textMuted, align: "center" });
    text(ctx, prompt.title, r.x + r.w / 2, r.y + 70, { size: S.heading, bold: true, align: "center", maxWidth: r.w - 40 });
    text(ctx, prompt.line, r.x + r.w / 2, r.y + 170, { size: S.body, align: "center", maxWidth: r.w - 60 });
    text(ctx, "Settings → Key Moment prompts turns these off.", r.x + r.w / 2, r.y + 240, { size: S.small, color: C.textMuted, align: "center", maxWidth: r.w - 60 });
    for (const b of promptButtons()) drawButton(ctx, b.rect, b.label, { accent: b.id === "moment:yes" ? C.action : C.textMuted, font: font(S.button, true) });
  }
  function answerMoment(yes) {
    const mo = prompt;
    prompt = null;
    if (!mo) return;
    moments.answer(mo, yes);
    if (yes) {
      const prev = mode;
      setMode("play", { player: mo.player, moment: true });
      momentPrev = prev;
      banner = { text: `Key Moment: ${mo.title}`, t: 2 };
    }
  }
  const resultH = 640;
  const doneRect = () => {
    const r = centreCard(null, resultH);
    return { x: r.x + 40, y: r.y + r.h - 150, w: r.w - 80, h: 120 };
  };
  function drawResult(ctx) {
    const r = centreCard(ctx, resultH);
    panel(ctx, r, { fill: C.panel, stroke: C.outline, lineWidth: 4, radius: 28 });
    const res = m.result();
    const head = res.winner == null ? "A draw!" : `${m.teams[res.winner].name} by ${res.margin}`;
    text(ctx, "Full time", r.x + r.w / 2, r.y + 26, { size: S.body, bold: true, color: C.textMuted, align: "center" });
    text(ctx, head, r.x + r.w / 2, r.y + 76, { size: S.heading, bold: true, align: "center", maxWidth: r.w - 40 });
    let y = r.y + 150;
    for (const t of [0, 1]) {
      text(ctx, `${m.teams[t].short}  ${m.scoreText(t)}`, r.x + 40, y, { size: S.body, bold: true, maxWidth: r.w - 80 });
      y += 52;
      const kickers = res.players.filter((p) => p.team === t && p.stats.goals).sort((a, b) => b.stats.goals - a.stats.goals);
      const gk = kickers.slice(0, 4).map((p) => `${p.name} ${p.stats.goals}`).join(", ") || "none";
      const best = res.players.filter((p) => p.team === t).sort((a, b) => b.disposals - a.disposals)[0];
      text(ctx, `Goals: ${gk}`, r.x + 40, y, { size: S.small, color: C.textMuted, maxWidth: r.w - 80 });
      y += 42;
      text(ctx, `Most disposals: ${best.name} ${best.disposals} · Marks ${res.teams[t].stats.marks} · Tackles ${res.teams[t].stats.tackles}`, r.x + 40, y, { size: S.small, color: C.textMuted, maxWidth: r.w - 80 });
      y += 66;
    }
    drawButton(ctx, doneRect(), "Back to the club", { accent: C.action, font: font(S.button, true) });
  }
  function leave() {
    if (m?.done) return finish();
    paused = true;
    if (opts?.league) {
      dialog.confirm({
        title: "Finish the match quickly?",
        body: "This match counts. The rest is played out at once and the result goes on the ladder.",
        yes: "Finish it",
        onYes: () => {
          let n = 0;
          while (!m.done && n++ < 2e5) {
            if (breakWaiting()) m.resumeBreak();
            m.step(1 / 30);
          }
          finish();
        },
        onNo: () => paused = false
      });
      return;
    }
    dialog.confirm({
      title: "Leave the match?",
      body: "This practice match won’t count for anything. You can play another from the Main Oval.",
      yes: "Leave",
      onYes: () => onLeave(null),
      onNo: () => paused = false
    });
  }
  function finish() {
    const res = { ...m.result(), usedPlay: !!m.usedPlay };
    opts?.onDone?.(res);
    onLeave(res);
  }
  return screen;
}
export {
  createMatchScreen
};
