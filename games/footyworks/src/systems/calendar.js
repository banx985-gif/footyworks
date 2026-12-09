import { Clock } from "../../../../core/Clock.js";
import { CALENDAR, SPEED_UNLOCK } from "../../data/calendar.js";
import { seasonOf, enterDay, newYear } from "./season.js";
import { financeOf, financeDay } from "./finance.js";
import { matchDay, pendingOf, commitQuick } from "./matchday.js";
import { draftNight, autoDraft, ageUp } from "./draft.js";
import { contractsDay, newContractYear } from "./contracts.js";
import { declineYear } from "./development.js";
import { refreshNamed } from "./named.js";
import { trainingDay } from "./week.js";
import { facilitiesDay } from "./facilities.js";
import { researchDay } from "./research.js";
import { promotionYear, rankDay } from "./promotion.js";
import { cupDay } from "./competitions.js";
import { eclipseDay, secretDay } from "./secrets.js";
import { endingTurn } from "./ngplus.js";
import { coolYear } from "./rivalry.js";
import { itemFansDay, itemTrainingWeek, itemsYear } from "./items.js";
import { sponsorsDay } from "./sponsors.js";
import { honoursDay, finishHonours, chooseExpo } from "./awards.js";
import { EXPO_RULES } from "../../data/awards.js";
import { unlocksDay } from "./unlocks.js";
const RANKS = ["E", "D", "C", "B", "A", "S"];
const rankAtLeast = (rank, want) => RANKS.indexOf(rank ?? "E") >= RANKS.indexOf(want);
function speedUnlocked(data, s) {
  if (s === 0 || s === 1) return true;
  const r = data?.records ?? {};
  if (s === 2) return (r.seasonsCompleted ?? 0) >= 1;
  if (s === 4) return (r.premierships ?? 0) >= 1 || rankAtLeast(data?.rank, "C");
  return false;
}
function createCalendar({ bus = null, run = () => null } = {}) {
  const clock = new Clock({ bus: null, daysPerMonth: CALENDAR.daysPerMonth, monthsPerYear: CALENDAR.monthsPerYear, secondsPerDay: CALENDAR.secondsPerDay, speeds: CALENDAR.speeds });
  const data = () => run()?.data ?? null;
  clock.speedAllowed = (s) => speedUnlocked(data(), s);
  let held = false;
  let boundTo = null;
  function bind() {
    const d = data();
    boundTo = d;
    if (!d) return;
    seasonOf(d);
    financeOf(d);
    const day = d.date.day;
    clock.year = d.date.year;
    clock.month = Math.floor((day - 1) / CALENDAR.daysPerMonth) + 1;
    clock.day = (day - 1) % CALENDAR.daysPerMonth + 1;
    clock.totalDays = (d.date.year - 1) * CALENDAR.daysPerYear + day - 1;
    clock.dayProgress = d.date.progress ?? 0;
    clock.lastSpeed = clock.usableSpeed(d.date.lastSpeed ?? 1) || 1;
    clock.speed = clock.usableSpeed(d.date.speed ?? 1);
  }
  const dayOfYear = () => (clock.month - 1) * CALENDAR.daysPerMonth + clock.day;
  function nextDay() {
    const d = data();
    const before = clock.year;
    const turn = [];
    clock.advanceDay();
    if (!d) return [];
    if (clock.year !== before) {
      turn.push(...endingTurn(d, clock.year));
      refreshNamed(d);
      ageUp(d);
      newContractYear(d);
      declineYear(d);
      turn.push(...promotionYear(d, clock.year));
      coolYear(d);
      itemsYear(d, clock.year);
      newYear(d, clock.year);
      bus?.emit("season:year", { year: clock.year });
    }
    const events = [...turn, ...enterDay(d, dayOfYear())];
    events.push(...financeDay(d, dayOfYear()));
    const grew = trainingDay(d, dayOfYear());
    events.push(...itemTrainingWeek(d, dayOfYear(), grew?.length ?? 0), ...itemFansDay(d, dayOfYear()));
    events.push(...sponsorsDay(d, dayOfYear()));
    events.push(...matchDay(d, dayOfYear()));
    events.push(...draftNight(d, dayOfYear()));
    events.push(...contractsDay(d, dayOfYear()));
    events.push(...facilitiesDay(d));
    events.push(...researchDay(d));
    events.push(...cupDay(d, dayOfYear()));
    events.push(...eclipseDay(d, dayOfYear()));
    secretDay(d, dayOfYear());
    events.push(...honoursDay(d, dayOfYear()));
    events.push(...rankDay(d));
    events.push(...unlocksDay(d, dayOfYear(), events));
    bus?.emit("season:day", { year: clock.year, day: dayOfYear(), events });
    return events;
  }
  function store() {
    const d = data();
    if (!d) return;
    d.date.progress = clock.dayProgress;
    d.date.speed = clock.speed;
    d.date.lastSpeed = clock.lastSpeed;
  }
  function quickResult() {
    if (data()?.pending?.kind === "honours" || data()?.pending?.kind === "expo") {
      const lines2 = data().pending.kind === "honours" ? finishHonours(data()) : chooseExpo(data(), EXPO_RULES.auto).lines ?? [];
      bus?.emit("season:result", { lines: lines2 });
      return lines2;
    }
    if (data()?.pending?.kind === "draft") {
      const got = autoDraft(data());
      const lines2 = [{ kind: "draftDone", names: got.map((p) => p.name) }];
      bus?.emit("season:result", { lines: lines2 });
      return lines2;
    }
    const r = commitQuick(data());
    const lines = r?.lines ?? [];
    bus?.emit("season:result", { lines });
    return lines;
  }
  const cal = {
    quickResult,
    clock,
    bind,
    get dayOfYear() {
      return dayOfYear();
    },
    get year() {
      return clock.year;
    },
    get speed() {
      return clock.speed;
    },
    get paused() {
      return clock.paused;
    },
    get held() {
      return held;
    },
    hold(on) {
      held = !!on;
    },
    lockedLine: (s) => SPEED_UNLOCK[s]?.line ?? "",
    update(dt) {
      if (data() !== boundTo) bind();
      if (held || clock.paused || !(dt > 0) || !data()) return;
      if (pendingOf(data())) return;
      clock.dayProgress += dt * clock.speed / clock.secondsPerDay;
      while (clock.dayProgress >= 1) {
        clock.dayProgress -= 1;
        nextDay();
        if (pendingOf(data())) {
          clock.dayProgress = 0;
          break;
        }
      }
      store();
    },
    setSpeed(s) {
      if (s !== 0 && !clock.canUseSpeed(s)) return { ok: false, why: cal.lockedLine(s) };
      clock.setSpeed(s);
      store();
      bus?.emit("clock:speed", { speed: clock.speed });
      return { ok: true };
    },
    togglePause() {
      clock.togglePause();
      store();
      bus?.emit("clock:speed", { speed: clock.speed });
    },
    // Whole days at once (debug skips and the tests); returns every happening on the way.
    skipDays(n) {
      if (data() !== boundTo) bind();
      const all = [];
      for (let i = 0; i < n; i++) {
        if (pendingOf(data())) all.push(...quickResult());
        all.push(...nextDay());
      }
      store();
      return all;
    }
  };
  return cal;
}
export {
  createCalendar,
  rankAtLeast,
  speedUnlocked
};
