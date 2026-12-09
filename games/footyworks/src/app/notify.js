import { NOTIFY_KINDS, NOTIFY_TEXT, NOTIFY_RULES, NOTIFY_SETTING } from "../../data/notify.js";
import { LocalNotify, planNotifications } from "../../../../core/LocalNotify.js";
import { clubById } from "../../data/leagues.js";
import { EVENTS } from "../../data/calendar.js";
import { ENDING } from "../../data/ngplus.js";
import { seasonOf, nextMatch } from "../systems/season.js";
import { matchPending } from "../systems/matchday.js";
import { facilitiesOf } from "../systems/facilities.js";
import { facilityById } from "../../data/facilities.js";
import { offersOf } from "../systems/sponsors.js";
import { itemsOf } from "../systems/items.js";
import { CALENDAR } from "../../data/calendar.js";
const KIND = Object.fromEntries(NOTIFY_KINDS.map((k) => [k.id, k]));
const HOUR = 36e5;
const DAY = 24 * HOUR;
const lineOf = (kind, now, arg) => {
  const lines = KIND[kind].lines;
  return lines[Math.floor(now / DAY) % lines.length](arg);
};
const safe = (fn) => {
  try {
    return fn();
  } catch {
    return null;
  }
};
const BIG = { honours: "Footy Honours Night", expo: "the National Footy Expo", tradeOpen: "the trade window", draft: "Draft Night" };
function snapshotOf(data) {
  if (!data?.date) return null;
  const today = data.date.day;
  const match = safe(() => {
    const p = matchPending(data);
    if (p) return { days: 0, opponent: clubById(p.opponent)?.name ?? "your opponents" };
    const m = nextMatch(seasonOf(data), today);
    if (!m || m.inDays > NOTIFY_RULES.matchDays) return null;
    if (m.kind === "round" && !m.opponent) return null;
    return { days: m.inDays, opponent: m.opponent ? clubById(m.opponent)?.name ?? "your opponents" : m.name };
  });
  const build = safe(() => {
    const fs = facilitiesOf(data);
    const abs = ((data.date.year ?? 1) - 1) * CALENDAR.daysPerYear + today;
    const list = fs.placed.map((p) => ({ p, up: fs.upgradePending(p.uid) })).filter((x) => x.up && x.up.doneDay - abs >= 0 && x.up.doneDay - abs <= NOTIFY_RULES.buildDays).sort((a, b) => a.up.doneDay - b.up.doneDay);
    return list.length ? { days: list[0].up.doneDay - abs, name: facilityById(list[0].p.def)?.name ?? "new facility" } : null;
  });
  const rewards = safe(() => {
    if ((offersOf(data) ?? []).length) return { sponsor: true, what: "a sponsor" };
    const n = itemsOf(data).inventory?.length ?? 0;
    return n > 0 ? { sponsor: false, what: NOTIFY_TEXT.items(n) } : null;
  });
  const bigNight = safe(() => {
    const ahead = (day) => day - today >= 0 && day - today <= NOTIFY_RULES.bigNightDays;
    if ((data.date.year ?? 1) === ENDING.year && ahead(CALENDAR.daysPerYear)) return { name: "the Year-25 verdict" };
    const e = EVENTS.filter((x) => BIG[x.id] && ahead(x.day)).sort((a, b) => a.day - b.day)[0];
    return e ? { name: BIG[e.id] } : null;
  });
  return { match, build, rewards, bigNight };
}
function comeBackAt(now, usualHour = NOTIFY_RULES.comeBackHour) {
  const d = new Date(now);
  d.setDate(d.getDate() + 1);
  d.setHours(Number.isFinite(usualHour) ? usualHour : NOTIFY_RULES.comeBackHour, 0, 0, 0);
  return d.getTime();
}
function wantedNotes(snap, { now = Date.now(), slot = 1, usualHour = null } = {}) {
  if (!snap) return [];
  const out = [];
  const add = (kind, arg, extra = {}, at = now + KIND[kind].afterH * HOUR) => out.push({ kind, at, title: NOTIFY_TEXT.title, body: lineOf(kind, now, arg), open: { screen: KIND[kind].open, slot, ...extra } });
  if (snap.match) add("matchDay", snap.match.opponent);
  if (snap.build) add("nearlyDone", snap.build.name);
  if (snap.rewards) add("rewards", snap.rewards, { screen: snap.rewards.sponsor ? "sponsors" : "items" });
  if (snap.bigNight) add("bigNight", snap.bigNight.name);
  add("comeBack", null, {}, comeBackAt(now, usualHour));
  return out;
}
function createNotifications({ bridge = null, settings, dialog, router, run, playSlot, route, free, wins, promoted, color = {} }) {
  const notifier = new LocalNotify({ bridge, kinds: NOTIFY_KINDS.map((k) => k.id), channel: NOTIFY_TEXT.channel, icon: bridge?.isNative ? null : "assets/branding/pwa/icon-192.png" });
  let permission = "unsupported";
  const refresh = () => notifier.permission().then((p) => permission = p).catch(() => {
  });
  refresh();
  const on = (kind) => !!settings.get(NOTIFY_SETTING.master) && !!settings.get(NOTIFY_SETTING.kind(kind));
  let last = [];
  async function schedule() {
    const o = run();
    if (!settings.get(NOTIFY_SETTING.master) || !o) {
      last = [];
      await notifier.cancelAll();
      return last;
    }
    last = await notifier.schedule(planNotifications(wantedNotes(snapshotOf(o.data), { slot: o.n, usualHour: (/* @__PURE__ */ new Date()).getHours() }), { enabled: on }));
    return last;
  }
  const left = () => schedule().catch(() => {
  });
  function back() {
    notifier.cancelAll().catch(() => {
    });
    refresh();
  }
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" ? left() : back());
  document.addEventListener("pause", left);
  document.addEventListener("resume", back);
  back();
  settings.onChange?.((id, v) => {
    if (id === NOTIFY_SETTING.master && !v) notifier.cancelAll().catch(() => {
    });
    else if (typeof id === "string" && id.startsWith("notify_") && id !== "notifyAsked" && !v) notifier.cancel(id.slice("notify_".length)).catch(() => {
    });
  });
  let waiting = null;
  function openFrom(info) {
    const want = info?.open;
    if (!want?.slot) return;
    const where = router.currentName;
    if (!["menu", "club", "slots"].includes(where) || dialog.active) {
      waiting = info;
      return;
    }
    waiting = null;
    const go = () => setTimeout(() => router.currentName === "club" && want.screen !== "club" && route(want.screen), 300);
    if (run()?.n === want.slot && where === "club") return go();
    Promise.resolve(playSlot(want.slot)).then(go);
  }
  notifier.onOpen(openFrom);
  {
    const q = new URLSearchParams(window.location.search);
    if (q.get("open")) waiting = { open: { screen: q.get("open"), slot: Number(q.get("slot")) || 1 } };
  }
  async function ask(which) {
    const p = await notifier.permission();
    if (p !== "prompt") return settings.set("notifyAsked", 2);
    dialog.show({
      title: NOTIFY_TEXT.askTitle,
      body: which === "again" ? NOTIFY_TEXT.askAgainBody : NOTIFY_TEXT.askBody,
      buttons: [
        {
          id: "yes",
          label: NOTIFY_TEXT.yes,
          accent: color.good,
          onTap: () => {
            settings.set("notifyAsked", 2);
            settings.set(NOTIFY_SETTING.master, true);
            notifier.request().then(refresh);
          }
        },
        { id: "later", label: NOTIFY_TEXT.notNow, accent: color.progress, onTap: () => settings.set("notifyAsked", which === "again" ? 2 : 1) }
      ]
    });
  }
  let asking = false;
  const timer = setInterval(() => {
    if (waiting && (router.currentName === "menu" || free())) return openFrom(waiting);
    if (asking || !run() || !free()) return;
    const asked = settings.get("notifyAsked") ?? 0;
    const which = asked === 0 && wins() > 0 ? "first" : asked === 1 && promoted() ? "again" : null;
    if (!which) return;
    asking = true;
    ask(which).finally(() => asking = false);
  }, 700);
  const statusLine = () => permission === "denied" ? bridge?.isNative ? NOTIFY_TEXT.blocked : NOTIFY_TEXT.blockedWeb : permission === "unsupported" ? NOTIFY_TEXT.unsupported : null;
  const settingsList = (list) => {
    const s = statusLine();
    return list.map((d) => d.id === NOTIFY_SETTING.master && s ? { ...d, line: `${d.line} ${s}` } : d);
  };
  return { notifier, schedule, left, back, open: openFrom, ask, settingsList, stop: () => clearInterval(timer), get permission() {
    return permission;
  }, get last() {
    return last;
  } };
}
export {
  comeBackAt,
  createNotifications,
  snapshotOf,
  wantedNotes
};
