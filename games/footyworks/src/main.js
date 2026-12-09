import { THEME, font, setTextScale } from "../../../core/Theme.js";
import { EventBus } from "../../../core/EventBus.js";
import { Renderer } from "../../../core/Renderer.js";
import { UiLayout } from "../../../core/UiLayout.js";
import { Input } from "../../../core/Input.js";
import { ScreenRouter } from "../../../core/ScreenRouter.js";
import { AssetManager } from "../../../core/AssetManager.js";
import { watchCanvasLoss } from "../../../core/CanvasLoss.js";
import { FixedStepLoop } from "../../../core/FixedStepLoop.js";
import { DebugOverlay } from "../../../core/DebugOverlay.js";
import { SystemBack } from "../../../core/SystemBack.js";
import { createStorageAdapter } from "../../../core/StorageAdapter.js";
import { DataValidator } from "../../../core/DataValidator.js";
import { TextPrompt } from "../../../core/ui/TextPrompt.js";
import { BottomSheet } from "../../../core/ui/BottomSheet.js";
import { Dialog } from "../../../core/ui/Modal.js";
import { setPressPoint, clearPress } from "../../../core/ui/Button.js";
import { Settings } from "../../../core/Settings.js";
import { FrameGovernor } from "../../../core/FrameGovernor.js";
import { Haptics } from "../../../core/Haptics.js";
import { settingsSheet } from "../../../core/ui/SettingsSheet.js";
import { NativeBridge } from "../../../core/NativeBridge.js";
import { createNotifications } from "./app/notify.js";
import { nativeProviders, setupNativeApp } from "./app/nativeApp.js";
import { APP_TEXT, PRIVACY_URL } from "../data/app.js";
import { createStudioSplash } from "../../../core/ui/StudioSplash.js";
import { createBackdrop } from "../../../core/ui/Backdrop.js";
import { enableSmoothArt, smoothContext } from "../../../core/SmoothArt.js";
import { SETTINGS, SETTINGS_DEFAULTS, SETTINGS_KEY, TEXT_SCALE, SETTINGS_TEXT } from "../data/settings.js";
import { STUDIO_LOGO, BACKDROPS, OPTIONAL_ART } from "../data/assets.js";
import { SAVE } from "../data/save.js";
import { validateSetup } from "../data/setup.js";
import { createCampaigns } from "./app/campaigns.js";
import { createGameSplashScreen, useWordmarkArt } from "./screens/GameSplashScreen.js";
import { createMenuScreen } from "./screens/MenuScreen.js";
import { createSlotsScreen } from "./screens/SlotsScreen.js";
import { createSetupScreen } from "./screens/SetupScreen.js";
import { createGroundsScreen } from "./screens/GroundsScreen.js";
import { createStationRoutes } from "./app/stations.js";
import { createDrillScreen } from "./screens/DrillScreen.js";
import { drillResult } from "./systems/development.js";
import { registerGroundsFallbacks } from "./ui/groundsArt.js";
import { registerItemArt } from "../../../core/ui/ItemArt.js";
import { ITEM_TYPES, ITEM_GROUPS, ITEM_RARITIES } from "../data/items.js";
import { GROUNDS_ART } from "../data/grounds.js";
import { lazyArt } from "./ui/art.js";
import { groundKey } from "../data/art.js";
import { leagueById } from "../data/leagues.js";
import { useGuernseyArt } from "./ui/clubArt.js";
import { paletteById } from "../data/setup.js";
import { createCalendar } from "./systems/calendar.js";
import { createAchievementBook } from "./systems/achievements.js";
import { createSecretBook } from "./systems/secrets.js";
import { createTutorials } from "./app/tutorials.js";
import { startUnlocks, openAll } from "./systems/unlocks.js";
import { startNg } from "./systems/ngplus.js";
import { readSignature } from "./signature.js";
import { SeriesMusic } from "../../../core/SeriesMusic.js";
import { AudioManager } from "../../../core/AudioManager.js";
import { MUSIC_BASE, MUSIC_TRACKS, MUSIC_MOODS, MUSIC_RULES, moodFor, AUDIO_BASE, AUDIO_MANIFEST, SOUNDS, SFX_MUSIC, MATCH_SOUNDS, LINE_SOUNDS, STORE_SOUND } from "../data/audio.js";
import { createMonetisation } from "./systems/monetisation.js";
import { SERVICES, PRODUCTS, FAKE_PRICES, AD_CONSENT_KEY } from "../data/monetisation.js";
import { FakeStoreProvider } from "../../../core/FakeStoreProvider.js";
import { AdConsent } from "../../../core/AdConsent.js";
globalThis.__banxSignature = readSignature();
import { createMatchScreen } from "./screens/MatchScreen.js";
import { practiceSides, leagueSides } from "./match/practice.js";
import { commitPlayed, matchPending } from "./systems/matchday.js";
import { currentPlan, engineOpts, planOpen, planStars, planWhy } from "./systems/plans.js";
import { counterOf } from "./systems/analysis.js";
import { PLANS } from "../data/plans.js";
import * as finance from "./systems/finance.js";
const COL = THEME.color;
enableSmoothArt();
const W = 1080;
const BASE_H = 1920;
const MAX_H = 2640;
const PARAMS = new URLSearchParams(window.location.search);
const DEBUG = PARAMS.get("debug") === "1";
const SAFE_PARAM = DEBUG ? PARAMS.get("safe") : null;
const FORCE_INSETS = { phone: { top: 47, bottom: 34, left: 0, right: 0 }, tablet: { top: 24, bottom: 20, left: 0, right: 0 }, android: { top: 24, bottom: 24, left: 0, right: 0 } }[SAFE_PARAM] ?? null;
const bus = new EventBus();
const nativeBridge = new NativeBridge();
const SHARP_DPR = { full: 3, low: 2 };
const renderer = new Renderer(document.getElementById("game"), { width: W, height: BASE_H, maxHeight: MAX_H, maxDpr: SHARP_DPR.full, bus, fill: true });
{
  const ctx = renderer.ctx;
  const fillRect = ctx.fillRect.bind(ctx);
  ctx.fillRect = (x, y, w, h) => {
    if (x <= 0 && x + w >= renderer.width) {
      const f = renderer.full;
      const x0 = Math.min(x, f.x);
      const x1 = Math.max(x + w, f.x + f.w);
      if (y <= 0 && y + h >= renderer.height) {
        const y0 = Math.min(y, f.y);
        return fillRect(x0, y0, x1 - x0, Math.max(y + h, f.y + f.h) - y0);
      }
      return fillRect(x0, y, x1 - x0, h);
    }
    return fillRect(x, y, w, h);
  };
}
const layout = new UiLayout(renderer, { forceInsets: FORCE_INSETS });
bus.on("renderer:resize", () => layout.refresh());
const input = new Input(renderer, bus);
const assets = lazyArt(new AssetManager({ bus }));
useGuernseyArt(assets);
useWordmarkArt(assets);
assets.sprites.maxUpscale = 1;
watchCanvasLoss(renderer.canvas ?? document.getElementById("game"));
assets.setPixelScale(renderer.pixelScale);
bus.on("renderer:resize", () => assets.setPixelScale(renderer.pixelScale));
const router = new ScreenRouter(bus, { roots: ["menu", "club"] });
const dialog = new Dialog({ layout, assets });
const sheet = new BottomSheet({ layout, assets });
const textPrompt = new TextPrompt({ renderer });
bus.on("screen:change", () => textPrompt.close());
bus.on("screen:change", () => sheet.close());
bus.on("renderer:resize", () => textPrompt.close());
bus.on("input:down", (p) => setPressPoint(p, renderer.pixelScale));
bus.on("input:up", () => clearPress());
bus.on("input:dragstart", () => clearPress());
const settings = new Settings({ key: SETTINGS_KEY, defaults: SETTINGS_DEFAULTS });
const govMode = () => settings.get("fpsMode") ?? "auto";
const governor = new FrameGovernor({ mode: govMode(), bus, capFps: true });
const haptics = new Haptics({ enabled: () => settings.get("haptics") !== false });
const still = () => settings.get("reducedFlashes") === true || settings.get("fpsMode") === "low";
const titleBackdrop = createBackdrop({ assets, ...BACKDROPS.title, reducedMotion: still });
const worldBackdrop = createBackdrop({ assets, ...BACKDROPS.world, reducedMotion: () => true, drift: null });
const music = new SeriesMusic({ basePath: MUSIC_BASE, tracks: MUSIC_TRACKS, moods: MUSIC_MOODS, fade: MUSIC_RULES.fade });
music.installUnlock(window);
music.installBackground(document);
const audio = new AudioManager({ bus, sounds: SOUNDS, music: SFX_MUSIC, basePath: AUDIO_BASE, fileList: () => fetch(AUDIO_MANIFEST, { cache: "no-cache" }).then((r) => r.ok ? r.json() : []).catch(() => []) });
audio.installUnlock();
function applySound() {
  const all = settings.get("muted") === true;
  music.setVolume((settings.get("music") ?? 75) / 100);
  music.setMuted(all || settings.get("musicMuted") === true);
  audio.setVolumes({ sfx: (settings.get("sfx") ?? 100) / 100, music: 0 });
  audio.setMuted(all || settings.get("sfxMuted") === true);
}
applySound();
settings.onChange(() => applySound());
const moodNow = () => moodFor({ screen: router.currentName, pendingKind: open?.data?.pending?.kind ?? null, year: open?.data?.date?.year ?? 1, graded: !!open?.data?.grade });
bus.on("match:event", ({ kind, ours }) => audio.play(kind === "goal" && !ours ? MATCH_SOUNDS.goalThem : MATCH_SOUNDS[kind]));
const lineSound = (list = []) => {
  for (const r of LINE_SOUNDS) if (list.some((l) => l?.kind === r.kind && (r.won == null || !!l.won === r.won))) return void audio.play(r.id);
};
bus.on("season:day", ({ events }) => open && lineSound(events));
bus.on("season:result", ({ lines }) => open && lineSound(lines));
bus.on("money:change", () => audio.play(STORE_SOUND));
let pruneT = 0;
let open = null;
const loop = new FixedStepLoop({
  stepHz: 60,
  bus,
  update: (dt) => {
    if (open && (router.currentName === "club" || router.currentName === "match")) open.data.playSec = (open.data.playSec ?? 0) + dt;
    if (saveSoonT >= 0 && (saveSoonT -= dt) < 0 && open) campaigns.save(open.n, open.data).catch((err) => console.warn("[FOOTYWORKS] save failed", err));
    if ((pruneT += dt) >= 5) {
      assets.sprites.prune(pruneT, 60);
      pruneT = 0;
    }
    router.update(dt);
    music.setMood(moodNow());
    music.update(dt);
    if (router.currentName === "club" || router.currentName === "match") tutorials?.update(dt);
    titleBackdrop.update(dt);
    dialog.update(dt);
    sheet.update(dt);
  },
  render: (alpha) => {
    const ctx = smoothContext(renderer.begin(COL.bg));
    router.render(ctx, alpha);
    sheet.render(ctx);
    if (router.currentName === "club" || router.currentName === "match") tutorials?.render(ctx);
    dialog.render(ctx);
    debug.compact = true;
    debug.render(ctx);
  }
});
loop.governor = governor;
const debug = new DebugOverlay({ loop, renderer, layout, input, bus, top: 16, maxLines: 3 });
bus.on("loop:pause", () => input.reset());
function applySettings() {
  setTextScale(TEXT_SCALE[settings.get("textSize")] ?? 1);
  if (governor.mode !== govMode()) governor.setMode(govMode());
  const dpr = govMode() === "low" ? SHARP_DPR.low : SHARP_DPR.full;
  if (renderer.maxDpr !== dpr) {
    renderer.maxDpr = dpr;
    renderer.resize();
  }
}
applySettings();
settings.onChange(() => applySettings());
router.modal = {
  get active() {
    return dialog.active;
  },
  onTap: (p) => dialog.onTap(p),
  onDown: (p) => dialog.onDown?.(p),
  onUp: (p) => dialog.onUp?.(p),
  onBack: () => dialog.onBack()
};
router.layers.push({
  get active() {
    return sheet.active;
  },
  handleInput: (hook, p) => sheet.handleInput(hook, p),
  onBack: () => sheet.onBack()
});
const back = () => router.back();
const systemBack = nativeBridge.isNative ? null : new SystemBack({ onBack: back });
bus.on("input:up", () => systemBack?.rearm());
let campaigns = null;
let account = {};
async function prepareSaves() {
  const adapter = await createStorageAdapter({ dbName: SAVE.dbName, prefix: SAVE.localPrefix });
  campaigns = createCampaigns({ adapter, save: SAVE, bus });
  if (DEBUG && PARAMS.get("reset") === "1") for (const n of campaigns.slots.numbers()) await campaigns.slots.remove(n);
  await campaigns.refresh();
  account = await campaigns.slots.loadAccount();
  if (DEBUG && PARAMS.get("reset") === "1") {
    delete account.achievements;
    delete account.secrets;
    delete account.money;
  }
  money.load();
  achievements.load(account);
  settings.attachStore(adapter, "settings");
  if (DEBUG) {
    const r = validateSetup(new DataValidator()).report();
    debug.log(r.ok ? `setup lists: ${r.counts.checks} checks passed` : `setup data: ${r.errors.join("; ")}`);
    if (!r.ok) console.error("[FOOTYWORKS] setup data", r.errors);
  }
}
const cards = () => campaigns?.cards ?? [];
const CLUB_KEY = "footyworks:club";
function rememberClub(n) {
  try {
    if (n) sessionStorage.setItem(CLUB_KEY, String(n));
    else sessionStorage.removeItem(CLUB_KEY);
  } catch {
  }
}
function clubToResume() {
  try {
    const n = Number(sessionStorage.getItem(CLUB_KEY));
    return n && campaigns?.card(n)?.summary ? n : null;
  } catch {
    return null;
  }
}
async function playSlot(n) {
  let data = null;
  try {
    data = await campaigns.open(n);
  } catch (err) {
    console.warn("[FOOTYWORKS] could not load slot", n, err);
  }
  if (!data) {
    debug.log(`slot ${n}: nothing to load`);
    await campaigns.refresh();
    router.go("slots", { mode: "browse" });
    return;
  }
  open = { n, data };
  rememberClub(n);
  tutorials.load(data);
  debug.log(`slot ${n} opened: ${data.club.name}`);
  router.go("club");
}
async function startClub(n, setup) {
  await campaigns.refresh();
  const old = campaigns.card(n);
  const write = async () => {
    const data = await campaigns.start(n, setup);
    if (!(DEBUG && window.__fwOpenAll)) startUnlocks(data);
    open = { n, data };
    tutorials.load(data);
    saveSoon();
    rememberClub(n);
    debug.log(`new club in slot ${n}: ${setup.club}, founder ${setup.founder}`);
    router.go("club");
  };
  if (old && !old.empty) {
    const was = old.summary ? `"${old.summary.club}" (Year ${old.summary.year})` : "a save that can’t be read";
    dialog.confirm({ title: `Replace Slot ${n}?`, body: `Slot ${n} holds ${was}. Starting "${setup.club}" here replaces it for good. Your account progress is kept.`, yes: "Replace", danger: true, onYes: write });
    return;
  }
  await write();
}
async function newGamePlus({ legacyId = null } = {}) {
  if (!open) return;
  const parent = open.data;
  const made = startNg(parent, { legacyId });
  if (!made.ok) return dialog.show({ title: "New Game+", body: made.why, buttons: [{ id: "ok", label: "OK" }] });
  await campaigns.refresh();
  const n = campaigns.firstEmpty();
  if (n == null) return dialog.show({ title: "No empty slot", body: `New Game+ starts in an empty slot so "${parent.club.name}" is never replaced. All 4 slots are full: delete one you no longer need (Menu → Slots), then come back here.`, buttons: [{ id: "ok", label: "OK" }] });
  await campaigns.save(open.n, parent).catch((err) => console.warn("[FOOTYWORKS] save failed", err));
  dialog.confirm({
    title: `New Game+ ${made.ngPlus} in Slot ${n}?`,
    body: `A new "${parent.club.name}" starts in Slot ${n} at New Game+ ${made.ngPlus}. Slot ${open.n} keeps this club as it is.${made.lines.length ? ` ${made.lines.join(" ")}` : ""}`,
    yes: "Start",
    onYes: async () => {
      const child = made.data;
      if (!(DEBUG && window.__fwOpenAll)) startUnlocks(child);
      await campaigns.startWith(n, child);
      account.ngBest = Math.max(account.ngBest ?? 0, made.ngPlus);
      campaigns.slots.saveAccount(account).catch((err) => console.warn("[FOOTYWORKS] account save failed", err));
      open = { n, data: child };
      tutorials.load(child);
      saveSoon();
      rememberClub(n);
      debug.log(`New Game+ ${made.ngPlus} in slot ${n} (parent slot kept)`);
      router.go("club");
    }
  });
}
function deleteSlot(n) {
  const name = campaigns.card(n)?.summary?.club;
  dialog.confirm({
    title: `Delete Slot ${n}?`,
    body: name ? `"${name}" will be gone for good. This can't be undone.` : "This save will be gone for good.",
    yes: "Delete",
    danger: true,
    onYes: async () => {
      await campaigns.remove(n);
      if (open?.n === n) open = null;
      debug.log(`slot ${n} deleted`);
    }
  });
}
function newGame() {
  const n = campaigns.firstEmpty();
  if (n != null) router.go("setup", { slot: n });
  else router.go("slots", { mode: "new", note: "All 4 slots are full. Pick one to replace." });
}
function setupFor(n) {
  router.go("setup", { slot: n, replacing: campaigns.card(n)?.summary ?? null });
}
async function leaveClub() {
  saveSoonT = -1;
  if (open) await campaigns.save(open.n, open.data).catch((err) => console.warn("[FOOTYWORKS] save failed", err));
  rememberClub(null);
  open = null;
  router.go("menu");
}
function openSettings() {
  const ok = [{ id: "ok", label: "OK", accent: COL.progress }];
  sheet.open(
    () => settingsSheet({
      settings,
      list: notify ? notify.settingsList(SETTINGS) : SETTINGS,
      // Milestone 35: says when the phone has blocked notifications
      text: SETTINGS_TEXT,
      // Milestone 31: with a club open, Help also replays any tutorial (the tutorial standard)
      onHelp: () => dialog.show({ title: SETTINGS_TEXT.help, body: SETTINGS_TEXT.helpBody, buttons: open ? [{ id: "howto", label: "How to play", onTap: () => tutorials.openHowTo() }, { id: "tutorials", label: "Tutorials", onTap: () => sheet.open(() => tutorials.helpMenu()) }, ...ok] : ok }),
      // Milestone 35: the full privacy page (in the app, the published copy; on the web, the one beside the game)
      onLegal: () => dialog.show({ title: SETTINGS_TEXT.legal, body: SETTINGS_TEXT.legalBody, buttons: [{ id: "privacy", label: APP_TEXT.privacyPage, onTap: () => nativeBridge.openUrl(nativeBridge.isNative ? PRIVACY_URL : "privacy.html") }, ...ok] }),
      onCredits: () => dialog.show({ title: SETTINGS_TEXT.credits, body: SETTINGS_TEXT.creditsBody, art: STUDIO_LOGO.key, buttons: ok })
    })
  );
}
const menuScreen = createMenuScreen({
  renderer,
  layout,
  backdrop: titleBackdrop,
  continueInfo: () => {
    const n = campaigns?.last;
    return n ? { n, summary: campaigns.card(n).summary } : null;
  },
  onContinue: (n) => playSlot(n),
  onSlots: () => router.go("slots", { mode: "browse" }),
  onNewGame: () => newGame(),
  onSettings: () => openSettings()
});
const slotsScreen = createSlotsScreen({ layout, assets, cards, last: () => campaigns?.last ?? null, onBack: () => router.go("menu"), onPlay: (n) => playSlot(n), onDelete: (n) => deleteSlot(n), onNewInSlot: (n) => setupFor(n) });
const setupScreen = createSetupScreen({
  layout,
  assets,
  textPrompt,
  onBack: () => {
    const to = router.backTarget;
    router.go(to?.name ?? "menu", to?.params ?? {});
  },
  onStart: (n, setup) => startClub(n, setup)
});
registerGroundsFallbacks(assets, { accent: () => paletteById(open?.data.club.accent)?.hex ?? COL.progress });
registerItemArt(assets, { types: ITEM_TYPES, groups: ITEM_GROUPS, rarities: ITEM_RARITIES });
let saveSoonT = -1;
const saveSoon = () => {
  if (saveSoonT < 0) saveSoonT = 1;
};
let lastSave = null;
const saveNow = (why = "now") => {
  saveSoonT = -1;
  if (!open || !campaigns) return Promise.resolve(false);
  const o = open;
  lastSave = { why, at: Date.now(), n: o.n };
  return campaigns.save(o.n, o.data).then(() => true, (err) => (console.warn("[FOOTYWORKS] save failed", err), false));
};
const CRITICAL_DAY = /* @__PURE__ */ new Set(["draft", "draftDone", "premiers", "promoted", "contracts", "honours", "expo", "result", "ending", "cup", "rank"]);
const toBackground = () => {
  if (open) saveNow("background");
};
document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && toBackground());
window.addEventListener("pagehide", toBackground);
document.addEventListener("pause", toBackground);
const calendar = createCalendar({ bus, run: () => open });
bus.on("season:day", ({ day, events }) => {
  if (events.some((e) => CRITICAL_DAY.has(e.kind))) saveNow("day");
  else if (events.length || day % 7 === 1) saveSoon();
});
const achievements = createAchievementBook({ account: () => account, run: () => open, bus, onAccount: (a) => campaigns?.slots.saveAccount(a).catch((err) => console.warn("[FOOTYWORKS] account save failed", err)) });
const checkAchievements = () => {
  const lines = achievements.check();
  if (!lines.length) return;
  saveSoon();
  setTimeout(() => bus.emit("season:result", { lines }), 0);
};
bus.on("season:day", checkAchievements);
bus.on("season:result", checkAchievements);
const secrets = createSecretBook({ account: () => account, run: () => open, bus, onAccount: (a) => campaigns?.slots.saveAccount(a).catch((err) => console.warn("[FOOTYWORKS] account save failed", err)) });
const checkSecretBook = () => {
  const lines = secrets.check();
  if (!lines.length) return;
  saveSoon();
  setTimeout(() => bus.emit("season:result", { lines }), 0);
};
bus.on("season:day", checkSecretBook);
bus.on("season:day", ({ events }) => {
  const e = events?.find((x) => x.kind === "ending");
  if (!e || !campaigns) return;
  account.prestigeTokens = (account.prestigeTokens ?? 0) + (e.tokens ?? 0);
  account.ngBest = Math.max(account.ngBest ?? 0, open?.data?.ngPlus ?? 0);
  campaigns.slots.saveAccount(account).catch((err) => console.warn("[FOOTYWORKS] account save failed", err));
  saveSoon();
});
bus.on("season:result", checkSecretBook);
const matchScreen = createMatchScreen({
  renderer,
  layout,
  settings,
  dialog,
  bus,
  assets,
  onLeave: (res) => {
    if (open && res) {
      open.data.records.practiceMatches = (open.data.records.practiceMatches ?? 0) + 1;
      saveSoon();
    }
    router.go("club", {}, { replace: true });
  }
});
function planOpts(data, opponent = matchPending(data)?.opponent ?? null) {
  const eo = engineOpts(data);
  const c = opponent ? counterOf(data, opponent).pct : 0;
  return {
    plan: { ...data.matchPlan ?? {}, plan: currentPlan(data) },
    ...eo,
    execution: eo.execution * (1 - c / 100),
    planList: PLANS.map((g) => ({ id: g.id, name: g.name, open: planOpen(data, g.id), why: planWhy(data, g.id), stars: planStars(data, g.id) }))
  };
}
function startLeagueMatch() {
  if (!matchPending(open?.data)) return;
  const o = leagueSides(open.data);
  matchScreen.open({
    ...o,
    ground: groundKey(leagueById(open.data.league ?? "country")?.tier),
    ...planOpts(open.data),
    onPlan: (plan) => {
      if (!open) return;
      open.data.matchPlan = plan;
      saveSoon();
    },
    onDone: (res) => {
      if (!open || !res) return;
      const r = commitPlayed(open.data, res);
      setTimeout(() => bus.emit("season:result", { lines: r?.lines ?? [] }), 0);
      saveNow("match");
    }
  });
  router.go("match");
}
function quickLeagueResult() {
  if (!open?.data.pending) return;
  calendar.quickResult();
  saveNow("match");
}
function startPractice() {
  if (!open) return;
  const o = practiceSides(open.data, (open.data.records?.practiceMatches ?? 0) + 1);
  matchScreen.open({
    ...o,
    ground: groundKey(leagueById(open.data.league ?? "country")?.tier),
    ...planOpts(open.data, null),
    onPlan: (plan) => {
      if (!open) return;
      open.data.matchPlan = plan;
      saveSoon();
    }
  });
  router.go("match");
}
const drillScreen = createDrillScreen({ renderer, layout, onLeave: () => router.go("club", {}, { replace: true }) });
function startDrill(id) {
  if (!open) return;
  sheet.close();
  drillScreen.open(id, (stars) => {
    const r = open ? drillResult(open.data, id, stars) : null;
    saveSoon();
    return r;
  });
  router.go("drill");
}
const SERVICES_ON = SERVICES.enabled && PARAMS.get("services") !== "0";
const fakeStore = DEBUG && SERVICES_ON ? new FakeStoreProvider({ products: Object.fromEntries(Object.entries(PRODUCTS).map(([k, p]) => [k, { price: FAKE_PRICES[k], title: p.name, kind: p.kind }])) }) : null;
const adConsent = new AdConsent({ key: AD_CONSENT_KEY });
const native = nativeProviders({ bridge: nativeBridge, consent: adConsent });
const money = createMonetisation({
  bus,
  account: () => account,
  run: () => open,
  provider: fakeStore ?? native?.storeProvider ?? null,
  adProvider: fakeStore ?? native?.adProvider ?? null,
  enabled: SERVICES_ON,
  busy: () => router.currentName !== "club" ? "Only on the grounds." : matchPending(open?.data) ? "After the match." : open?.data?.pending ? "After what’s on now." : null
});
bus.on("money:change", () => campaigns?.slots.saveAccount(account).catch((err) => console.warn("[FOOTYWORKS] account save failed", err)));
const stations = createStationRoutes({ sheet, dialog, bus, run: () => open, coach: () => clubScreen.coach, onSettings: () => openSettings(), onLeave: () => leaveClub(), onSaveSoon: saveSoon, onMatch: () => startPractice(), onPlayMatch: () => startLeagueMatch(), onQuickResult: () => quickLeagueResult(), onDrill: (id) => startDrill(id), achievements, secrets, account: () => account, onNewGamePlus: (opts) => newGamePlus(opts), money: () => money, adConsent, onSaveNow: () => saveNow("sheet") });
const clubScreen = createGroundsScreen({
  onSaveSoon: () => saveSoon(),
  // Milestone 15: a facility built or moved on the grounds
  renderer,
  layout,
  assets,
  bus,
  backdrop: worldBackdrop,
  settings,
  run: () => open,
  route: (id, from) => stations.route(id, from),
  onHelp: () => dialog.show({ title: "The Club Grounds", body: "This is your club. Tap a building to open it, or use the bar at the bottom: Team, Train, Develop, Compete and Club, plus Menu for every screen in plain words. Drag to look around; pinch or scroll to zoom. The year runs in the top bar: Pause any time; each day is 3.5 seconds at 1×. Compete → Fixture shows who you play. New things open as the year goes on, each with a short tutorial.", buttons: [{ id: "howto", label: "How to play", onTap: () => tutorials.openHowTo() }, { id: "tutorials", label: "Tutorials", onTap: () => sheet.open(() => tutorials.helpMenu()) }, { id: "ok", label: "OK", accent: COL.progress }] }),
  onBack: () => leaveClub(),
  calendar
});
const tutorials = createTutorials({ bus, layout, assets, router, sheet, dialog, clubScreen, matchScreen, calendar, settings, run: () => open, onSaveSoon: () => saveSoon() });
router.layers.unshift(tutorials.layer);
const totalWins = (d) => Object.values(d?.records?.years ?? {}).reduce((t, y) => t + (y.w ?? 0), 0);
const notify = createNotifications({
  bridge: nativeBridge,
  settings,
  dialog,
  router,
  run: () => open,
  playSlot: (n) => playSlot(n),
  route: (id) => stations.route(id),
  // (debug only: the older browser tests start a fully open club and are not asked; m35_browser covers the question)
  free: () => !(DEBUG && window.__fwOpenAll) && router.currentName === "club" && !dialog.active && !sheet.active && !tutorials.showing && !tutorials.guide.current && !open?.data?.pending,
  wins: () => totalWins(open?.data),
  promoted: () => (open?.data?.league ?? "country") !== "country",
  color: COL
});
const gameSplash = createGameSplashScreen({ renderer, layout, backdrop: titleBackdrop, onDone: () => router.go("menu", {}, { replace: true }) });
let booted = false;
const booting = prepareSaves().catch((err) => console.warn("[FOOTYWORKS] saves unavailable", err)).then(() => booted = true);
const splashScreen = createStudioSplash({
  renderer,
  assets,
  key: STUDIO_LOGO.key,
  seconds: 1.5,
  prepare: () => assets.loadImage(STUDIO_LOGO.key, STUDIO_LOGO.src).finally(() => {
    titleBackdrop.load();
    setTimeout(() => {
      worldBackdrop.load();
      for (const [k, src] of Object.entries({ ...OPTIONAL_ART, ...GROUNDS_ART })) if (!k.startsWith("facility_")) assets.loadOptional(k, src);
    }, 1200);
  }),
  drawNext: (ctx) => gameSplash.render(ctx),
  onDone: () => booting.then(() => {
    const n = clubToResume();
    if (n) playSlot(n);
    else router.go("splash", {}, { replace: true });
  })
});
const app = setupNativeApp({ bridge: nativeBridge, providers: native, consent: adConsent, dialog, onBack: back, onBackground: toBackground, isRunning: () => router.currentName === "club" && !calendar.paused });
router.register("boot", splashScreen).register("splash", gameSplash).register("menu", menuScreen).register("slots", slotsScreen).register("setup", setupScreen).register("club", clubScreen).register("match", matchScreen).register("drill", drillScreen);
if (DEBUG) {
  window.__fw = { calendar, finance, matchScreen, drillScreen, startDrill, startPractice, startLeagueMatch, quickLeagueResult, debug, bus, renderer, layout, input, loop, router, assets, sheet, dialog, systemBack, textPrompt, settings, governor, haptics, splashScreen, gameSplash, titleBackdrop, worldBackdrop, menuScreen, slotsScreen, setupScreen, clubScreen, stations, tutorials, achievements, secrets, money, fakeStore, adConsent, music, audio, saveNow, notify, nativeBridge, nativeApp: app, get lastSave() {
    return lastSave;
  }, unlockAll: () => {
    if (open) {
      openAll(open.data);
      tutorials.load(open.data);
      tutorials.guide.turnOff();
      tutorials.matchGuide.turnOff();
    }
  }, playSlot, startClub, deleteSlot, newGame, newGamePlus, openSettings, leaveClub, booting, get booted() {
    return booted;
  }, get account() {
    return account;
  }, get campaigns() {
    return campaigns;
  }, get open() {
    return open;
  } };
}
router.go("boot");
loop.start();
