import { GuideSystem } from "../../../../core/GuideSystem.js";
import { GUIDE_FACE } from "../../data/art.js";
import { CoachMark } from "../../../../core/ui/CoachMark.js";
import { UNLOCKS, START_STEPS, MATCH_STEPS, FOUNDER_WELCOME, FIRST_SEASON, FIRST_SEASON_TEXT as FS, TUTORIAL_TEXT as TT } from "../../data/unlock_tutorials.js";
import { HOW_TO_PLAY } from "../../data/help.js";
import { founderById, GROUPS as ROLE_GROUPS } from "../../data/setup.js";
import { STAFF_RULES } from "../../data/staff.js";
import { PLAYER } from "../../data/leagues.js";
import { ladderOf } from "../systems/league.js";
const GROUPS = [...START_STEPS.map((g) => ({ ...g })), ...UNLOCKS.map((u) => ({ id: u.id, title: u.title, steps: u.steps, area: u.area, event: `unlock:${u.id}` }))];
const MATCH_GROUPS = MATCH_STEPS.map((g) => ({ ...g, match: true }));
const explainOnly = (p) => p === "sheet" || p === "card" || p.startsWith("see:");
function tutorialSteps(groups = GROUPS) {
  const out = [];
  for (const g of groups) {
    const ids = g.steps.map((_, i) => `${g.id}:${i}`);
    g.steps.forEach((s, i) => {
      out.push({
        id: ids[i],
        group: g.id,
        title: g.title,
        text: s.text,
        point: s.point,
        via: s.via ?? null,
        target: s.point === "sheet" || s.point === "card" ? null : s.point,
        trigger: i === 0 ? { event: g.event } : { after: ids[i - 1] },
        advance: explainOnly(s.point) ? { next: true } : { tap: true },
        pendingOk: !!g.pendingOk,
        when: s.point.startsWith("see:") && !s.point.startsWith("see:m:") ? "hud" : void 0,
        block: true,
        restartAt: ids[0],
        skipAlso: ids.slice(i + 1)
      });
    });
  }
  return out;
}
function fillWords(text, d) {
  if (!text || !text.includes("{") || !d) return text;
  const f = founderById(d.club?.founder?.id);
  const words = {
    club: d.club?.name ?? "your club",
    coach: d.club?.coach ?? "",
    founder: f?.name ?? "your Founder",
    group: f ? ROLE_GROUPS[f.group]?.name ?? "" : "",
    perk: f?.perk?.text ?? ""
  };
  words.founderLine = f ? (FOUNDER_WELCOME[f.id] ?? "").replace(/\{(\w+)\}/g, (_, k) => words[k] ?? "") : "";
  return text.replace(/\{(\w+)\}/g, (_, k) => words[k] ?? "");
}
function goalDone(d, id) {
  const r = d.records ?? {};
  if (id === "team") return !!d.firstSeason?.sawTeam;
  if (id === "practice") return (r.practiceMatches ?? 0) >= 1;
  if (id === "staff") return Object.values(d.staff?.hired ?? {}).some((h) => h && !STAFF_RULES.start.includes(h.id));
  if (id === "win") return (r.wins ?? 0) >= 1;
  if (id === "played" || id === "season") {
    if ((r.seasonsCompleted ?? 0) >= 1) return true;
    const row = d.season ? ladderOf(d).find((x) => x.club === PLAYER) : null;
    return id === "played" ? (row?.played ?? 0) >= 1 : (row?.played ?? 0) >= 14;
  }
  return false;
}
function createTutorials({ bus, layout, assets, router, sheet, dialog, clubScreen, matchScreen = null, calendar, settings, run, onSaveSoon = () => {
} }) {
  const data = () => run()?.data ?? null;
  const STEPS = tutorialSteps();
  const MSTEPS = tutorialSteps(MATCH_GROUPS);
  let pauseOwn = false;
  let scrolledFor = null;
  const onClub = () => router.currentName === "club" && !clubScreen.placing;
  const onMatch = () => router.currentName === "match" && !!matchScreen?.match;
  const quiet = () => settings.get("showHints") === false;
  const busy = (s) => dialog.active || !!data()?.pending && !s?.pendingOk || clubScreen.toasts?.showing?.length > 0;
  const fill = (text) => fillWords(text, data());
  function sheetBtn(bid) {
    if (scrolledFor !== bid) {
      scrolledFor = bid;
      sheet.scrollTo?.(bid);
    }
    return sheet.buttonRect(bid);
  }
  const rowRect = (id) => sheetBtn(`menu:${id}`);
  const hudRect = (id) => clubScreen.rectOf(id === "hint" ? "hint" : id);
  function place(step) {
    const p = step?.point ?? "";
    if (step && MSTEPS.includes(step)) {
      if (!onMatch()) return null;
      const id = p.replace(/^see:/, "").replace(/^m:/, "");
      const r = matchScreen.rectOf(id);
      return r ? { rect: r, fallback: false } : null;
    }
    if (!onClub()) return null;
    if (p === "sheet") return sheet.active && sheet.t >= 0.3 ? { rect: sheet.rect(), fallback: false } : null;
    if (p === "card") return sheet.active ? null : { rect: null, fallback: false };
    if (p.startsWith("row:")) {
      if (sheet.active) return sheet.t >= 0.3 && rowRect(p.slice(4)) ? { rect: rowRect(p.slice(4)), fallback: false } : null;
      const g = GROUPS.find((x) => x.id === step.group);
      const r = g?.area ? clubScreen.rectOf(g.area) : null;
      return r ? { rect: r, fallback: true } : null;
    }
    if (p.startsWith("btn:")) {
      const via = step.via ?? [];
      if (sheet.active) {
        if (sheet.t < 0.3) return null;
        const r = sheetBtn(p.slice(4));
        if (r) return { rect: r, fallback: false };
        for (const v of via) if (v.startsWith("row:") && rowRect(v.slice(4))) return { rect: rowRect(v.slice(4)), fallback: true };
        return null;
      }
      for (const v of via) {
        const r = v.startsWith("bar:") ? clubScreen.rectOf(v.slice(4)) : v === "hint" ? hudRect("hint") : null;
        if (r) return { rect: r, fallback: true };
      }
      return null;
    }
    if (sheet.active) return null;
    if (p.startsWith("bar:")) return clubScreen.rectOf(p.slice(4)) ? { rect: clubScreen.rectOf(p.slice(4)), fallback: false } : null;
    if (p.startsWith("hud:") || p.startsWith("see:")) {
      const r = hudRect(p.slice(4));
      return r ? { rect: r, fallback: false } : null;
    }
    return null;
  }
  const guide = new GuideSystem({
    steps: STEPS,
    bus,
    targetRect: () => place(guide.current)?.rect ?? null,
    screen: () => router.currentName,
    canShow: () => {
      const s = guide.current;
      if (!s || quiet() || busy(s) || !onClub()) return false;
      return !!place(s);
    },
    // a 'see:' step for something this layout doesn't have (no Help button…) is passed over, not waited for forever
    applies: (s) => router.currentName !== "club" || !!hudRect(s.point.slice(4)),
    pause: () => {
      if (calendar.paused) return false;
      calendar.togglePause();
      pauseOwn = true;
      return true;
    },
    resume: () => {
      if (pauseOwn && calendar.paused) calendar.togglePause();
      pauseOwn = false;
    }
  });
  const matchGuide = new GuideSystem({
    steps: MSTEPS,
    bus,
    targetRect: () => place(matchGuide.current)?.rect ?? null,
    screen: () => router.currentName,
    canShow: () => {
      const s = matchGuide.current;
      if (!s || quiet() || dialog.active || !onMatch()) return false;
      return !!place(s);
    },
    pause: () => {
      if (!matchScreen) return false;
      matchScreen.hold = true;
      return true;
    },
    resume: () => {
      if (matchScreen) matchScreen.hold = false;
    }
  });
  const coach = new CoachMark({ layout, assets, face: { key: GUIDE_FACE.key, crop: GUIDE_FACE.crop }, finger: { key: "ui_tut_finger", tip: [0.1, 0.87], size: 170 }, labels: { next: "Got it", skip: TT.skip, skipTour: TT.skip, tapHere: TT.tapHere } });
  const guideNow = () => router.currentName === "match" ? matchGuide : guide;
  bus.on("season:day", ({ events }) => {
    for (const e of events ?? []) {
      if (e.kind === "unlock") bus.emit(`unlock:${e.id}`, {});
      if (e.kind === "matchDay" && data()?.pending?.kind === "round" && !guide.state.events.includes("tut:matchday")) bus.emit("tut:matchday", {});
    }
  });
  bus.on("guide:change", () => {
    const d = data();
    if (d) {
      d.tutorials = guide.serialize();
      d.matchTutorials = matchGuide.serialize();
      onSaveSoon();
    }
  });
  bus.on("guide:done", ({ step, skipped }) => {
    if (!skipped && step?.group === "start" && step.point === "sheet" && sheet.active) sheet.close();
  });
  const shownNow = (g = guideNow()) => g.active && g.shownId === g.current?.id;
  let goalT = 0;
  function checkGoals(dt) {
    const d = data();
    const fs = d?.firstSeason;
    if (!fs || fs.finished) return;
    if (sheet.active && sheet.menu?.std === "selection" && !fs.sawTeam) fs.sawTeam = true;
    if ((goalT += dt) < 0.5) return;
    if (guide.current) return;
    goalT = 0;
    let changed = false;
    for (const g of FIRST_SEASON) {
      if (fs.done.includes(g.id) || !goalDone(d, g.id)) continue;
      fs.done.push(g.id);
      changed = true;
      const next = FIRST_SEASON.find((x) => !fs.done.includes(x.id) && !goalDone(d, x.id));
      clubScreen.notes?.post({ kind: "season", title: FS.toast, body: `${g.text.replace(/ \(.*\)$/, "")}. ${next ? FS.next(next.text) : FS.allDone}`, toast: true });
    }
    if (fs.done.length >= FIRST_SEASON.length) fs.finished = true;
    if (changed) onSaveSoon();
  }
  function update(dt) {
    coach.update(dt);
    if (!data()) return;
    checkGoals(dt);
    const s = guide.current;
    if (s?.point === "sheet" && guide.shownId === s.id && !sheet.active) guide.complete(false);
    if (!s?.point?.startsWith("row:") && !s?.point?.startsWith("btn:")) scrolledFor = null;
    if (router.currentName === "match") matchGuide.update();
    else guide.update();
  }
  function render(ctx) {
    const g = guideNow();
    if (!shownNow(g)) return;
    const s = g.current;
    const at = place(s);
    if (!at) return;
    const text = fill(s.text);
    coach.render(ctx, { ...s, text: at.fallback ? `Tap here to open it again. ${text}` : text }, at.rect, { block: true, next: explainOnly(s.point), style: "tour" });
  }
  const layer = {
    get active() {
      return shownNow();
    },
    handleInput(hook, p) {
      const g = guideNow();
      const s = g.current;
      const where = hook === "onTap" ? coach.hit(p) : null;
      if (where === "skipTour" || where === "skip") {
        if (performance.now() - g.shownAt < 300) return true;
        g.skipGroup(s.group);
        return true;
      }
      if (where === "target" && place(s)?.fallback) return false;
      if (where === "target" && explainOnly(s.point)) return true;
      return g.handleInput(hook, p, where);
    },
    onBack() {
      if (!shownNow()) return false;
      const g = guideNow();
      g.skipGroup(g.current.group);
      return true;
    }
  };
  function load(d) {
    pauseOwn = false;
    if (!d) {
      matchGuide.load({ off: false });
      return guide.load({ off: false });
    }
    if (!d.unlocks) {
      guide.load({ done: STEPS.map((s) => s.id), seen: [], events: [], off: false });
      matchGuide.load({ done: MSTEPS.map((s) => s.id), seen: [], events: [], off: false });
      return;
    }
    d.firstSeason ??= { done: [], sawTeam: false };
    guide.load(d.tutorials ?? null);
    matchGuide.load(d.matchTutorials ?? null);
    if (!guide.state.events.includes("tut:start")) bus.emit("tut:start", {});
  }
  const allGroups = () => [...GROUPS.map((g) => ({ g, guide })), ...MATCH_GROUPS.map((g) => ({ g, guide: matchGuide }))];
  const seenGroups = () => allGroups().filter(({ g, guide: gd }) => g.steps.some((_, i) => gd.state.seen.includes(`${g.id}:${i}`))).map(({ g }) => g);
  function replay(id) {
    sheet.close();
    const m = MATCH_GROUPS.find((g2) => g2.id === id);
    const gd = m ? matchGuide : guide;
    const g = m ?? GROUPS.find((x) => x.id === id);
    if (!g || !gd.state.events.includes(g.event)) return false;
    gd.restartGroup(id);
    return true;
  }
  function firstSeason() {
    const d = data();
    if (!d?.firstSeason) return null;
    return FIRST_SEASON.map((g) => ({ ...g, done: d.firstSeason.done.includes(g.id) || goalDone(d, g.id) }));
  }
  let howPage = null;
  function howToMenu() {
    const page = HOW_TO_PLAY.find((p) => p.id === howPage);
    if (page)
      return {
        title: page.title,
        subtitle: TT.howTo,
        std: "howto",
        sections: [{ lines: page.lines.map((t) => ({ text: t })) }, { columns: 1, buttons: [{ id: "how:back", label: "‹ All pages", onTap: () => howPage = null }] }]
      };
    return { title: TT.howTo, subtitle: TT.howToSub, std: "howto", sections: [{ columns: 1, buttons: HOW_TO_PLAY.map((p) => ({ id: `how:${p.id}`, label: p.title, sub: p.lines[0], onTap: () => howPage = p.id })) }] };
  }
  const openHowTo = () => {
    howPage = null;
    sheet.open(() => howToMenu());
  };
  function helpMenu() {
    const seen = seenGroups();
    const goals = firstSeason();
    const sections = [{ columns: 1, buttons: [{ id: "tut:howto", label: TT.howTo, sub: TT.howToSub, onTap: () => openHowTo() }] }];
    if (goals) sections.push({ title: FS.title, lines: goals.map((g) => ({ text: `${g.done ? "✓" : "○"} ${g.text}`, color: g.done ? void 0 : void 0 })) });
    sections.push(
      seen.length ? { title: "Seen so far", columns: 1, buttons: seen.map((g) => ({ id: `tut:replay:${g.id}`, label: g.title, sub: g.match ? "Shows again in your next match" : fill(g.steps[0].text), onTap: () => replay(g.id) })) } : { title: "Seen so far", lines: [{ text: "None yet. A tutorial shows each time something new opens." }] }
    );
    return { title: TT.helpTitle, subtitle: TT.helpLine, std: "tutorials", sections };
  }
  return {
    guide,
    matchGuide,
    coach,
    update,
    render,
    layer,
    groups: GROUPS,
    matchGroups: MATCH_GROUPS,
    seenGroups,
    replay,
    load,
    helpMenu,
    howToMenu,
    openHowTo,
    firstSeason,
    fill,
    place,
    get showing() {
      return shownNow();
    }
  };
}
export {
  GROUPS,
  MATCH_GROUPS,
  createTutorials,
  fillWords,
  goalDone,
  tutorialSteps
};
