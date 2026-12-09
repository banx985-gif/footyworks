import { stationSheet } from "../../../../core/ui/StationSheet.js";
import { menuSheet } from "../../../../core/ui/MenuSheet.js";
import { STATIONS, AREAS, COACH, FACILITY_LEVELS, stationById, areaById, MENU_ICON } from "../../data/grounds.js";
import { COACH_CARD } from "../ui/groundsArt.js";
import { markVisited, groundsOf } from "../systems/grounds.js";
import { fixtureSheet, calendarSheet } from "./compete.js";
import { createSelection } from "./selection.js";
import { createFinance } from "./finance.js";
import { createDraft } from "./draft.js";
import { createListCentre } from "./listCentre.js";
import { createNamed } from "./named.js";
import { createStaff } from "./staff.js";
import { createFacilities } from "./facilities.js";
import { createResearch } from "./research.js";
import { createPlans } from "./plans.js";
import { createItems } from "./items.js";
import { createSponsors } from "./sponsors.js";
import { createHonours } from "./honours.js";
import { createHall } from "./hall.js";
import { createAbilities } from "./abilities.js";
import { createRecords } from "./records.js";
import { createStore } from "./store.js";
import { createSecretsArchive } from "./secrets.js";
import { createSecretBook } from "../systems/secrets.js";
import { createAchievementBook } from "../systems/achievements.js";
import { isUnlocked, lockedLine } from "../systems/unlocks.js";
import { promotionSheet } from "./promotion.js";
import { competitionsSheet } from "./competitions.js";
import { stationOf, stationsOf } from "../systems/facilities.js";
import { createDevelopment } from "./development.js";
import { matchDaySheet, ladderSheet, finalsSheet } from "./leagueSheets.js";
import { matchPending } from "../systems/matchday.js";
import { blocked } from "../systems/finance.js";
const listNames = (got) => (got ?? []).map((p) => p.name);
function createStationRoutes({ sheet, dialog, run, coach, onSettings, onLeave, onSaveSoon = () => {
}, bus = null, onMatch = () => {
}, onPlayMatch = () => {
}, onQuickResult = () => {
}, onDrill = () => {
}, achievements = null, secrets = null, account = () => null, onNewGamePlus = null, money = () => null, adConsent = null, onSaveNow = null }) {
  const saveNow = onSaveNow ?? onSaveSoon;
  const history = [];
  const data = () => run()?.data ?? null;
  const selection = createSelection({ run, onSaveSoon, dialog });
  const finance = createFinance({ run, onSaveSoon, dialog });
  const listCentre = createListCentre({ run, onSaveSoon: saveNow, dialog });
  const named = createNamed({ run, dialog });
  const staff = createStaff({ run, onSaveSoon, dialog });
  const development = createDevelopment({ run, onSaveSoon, dialog, onDrill });
  const facilities = createFacilities({ run, onSaveSoon, dialog, bus, sheet, openStation: (id) => route(id, "build") });
  const research = createResearch({ run, onSaveSoon, dialog });
  const plans = createPlans({ run, onSaveSoon, dialog });
  const items = createItems({ run, onSaveSoon, dialog });
  const sponsors = createSponsors({ run, onSaveSoon, dialog });
  const hall = createHall({ run, onSaveSoon, dialog });
  const abilities = createAbilities({ run, onSaveSoon, dialog });
  const book = achievements ?? createAchievementBook({ account: {}, run });
  const records = createRecords({ run, book, onSaveSoon, dialog, account, onNewGamePlus });
  const store = createStore({ money, consent: adConsent, dialog, onSaveSoon, run, refresh: () => sheet.active && sheet.refresh?.() });
  const secretBook = secrets ?? createSecretBook({ account: {}, run });
  const secretsArchive = createSecretsArchive({ run, book: secretBook, dialog, onSaveSoon });
  const honours = createHonours({ run, onSaveSoon, dialog, onLines: (lines) => bus?.emit("season:result", { lines }), close: () => sheet.close() });
  const stationAt = (id) => data() ? stationOf(data(), id) : stationById(id);
  const builtStations = () => data() ? stationsOf(data()) : STATIONS;
  const draft = createDraft({
    run,
    onSaveSoon: saveNow,
    dialog,
    onDone: (got) => {
      sheet.close();
      bus?.emit("season:result", { lines: [{ kind: "draftDone", names: listNames(got) }] });
    }
  });
  function stationMenu(id) {
    const s = stationAt(id);
    if (!s) return { title: "Not built", std: "station", sections: [] };
    const c = coach();
    const here = c && c.stop === id && c.phase === "work";
    const coming = c && c.stop === id && c.phase === "walk";
    const now = here ? `Coach ${c.name}: ${c.doing}.` : coming ? `Coach ${c.name} is on the way.` : "Quiet for now.";
    return stationSheet({
      title: s.name,
      line: s.line,
      art: s.art,
      now: [now],
      main: [...s.play ? [{ id: `act:${s.play.id}`, label: s.play.label, sub: s.play.sub, onTap: () => route(s.play.id, `station:${s.id}`) }] : [], ...s.action ? [s.action.locked ? { id: `act:${s.action.id}`, label: s.action.label, sub: s.action.locked, locked: true } : { id: `act:${s.action.id}`, label: s.action.label, sub: s.action.sub, onTap: () => route(s.action.id, `station:${s.id}`) }] : []],
      // Milestone 15: the real level, the next one, Upgrade · Move · Sell
      upgrade: (() => {
        const u = facilities.upgradePart(id) ?? { lines: [`Level 1 of ${FACILITY_LEVELS}`, s.effect] };
        if (data() && blocked(data(), "facility")) u.lines.push("Building is on hold: the club is in Emergency Credit.");
        return u;
      })(),
      help: () => dialog.show({ title: s.name, body: `${s.line} ${s.effect} Tap the art on the grounds, or find it in the Menu: both open this same sheet.`, buttons: [{ id: "ok", label: "OK" }] })
    });
  }
  function coachMenu() {
    const c = coach();
    return stationSheet({
      title: `Coach ${c?.name ?? ""}`.trim(),
      line: `${COACH.role} · that's you`,
      art: COACH_CARD,
      now: [c ? `${c.doing}.` : ""],
      more: [{ id: "coach:find", label: "Show me on the grounds", onTap: () => bus?.emit("grounds:focusCoach") }]
    });
  }
  function row(r) {
    const s = stationAt(r.id);
    if (s) return { id: s.id, label: s.name, line: s.line, icon: s.art };
    if (r.id === "coach") return { id: "coach", label: `Coach ${coach()?.name ?? ""}`.trim(), line: "You, out on the grounds.", icon: COACH_CARD };
    return { id: r.id, label: r.label, line: r.line, icon: r.icon ?? null };
  }
  const lockedOf = new Map(AREAS.flatMap((a) => a.rows.filter((r) => r.locked).map((r) => [r.id, r.locked])));
  const state = (id) => lockedOf.has(id) ? { locked: lockedOf.get(id) } : data() && !isUnlocked(data(), id) ? { locked: lockedLine(id) } : {};
  function areaMenu(areaId) {
    const a = areaById(areaId);
    return menuSheet({ title: a.label, subtitle: a.line, art: a.icon, groups: [{ title: a.label, rows: a.rows.map(row) }], open: (id) => route(id, `area:${areaId}`), state });
  }
  function mainMenu() {
    const grounds = { title: "Club Grounds", rows: [...builtStations().map((s) => row({ id: s.id })), row({ id: "coach" })] };
    const areas = AREAS.map((a) => ({ title: a.label, rows: a.rows.filter((r) => !stationById(r.id) && r.id !== "coach").map(row) }));
    return menuSheet({ title: "Menu", subtitle: "Every screen in plain words", art: MENU_ICON, groups: [grounds, ...areas], open: (id) => route(id, "menu"), state });
  }
  function route(id, from = "code") {
    let built = null;
    if (data() && !isUnlocked(data(), id) && /^(area:|menu|station:|hint)/.test(from)) return void dialog.show({ title: "Not open yet", body: `${lockedLine(id)}.`, buttons: [{ id: "ok", label: "OK" }] });
    if (stationAt(id)) {
      Object.assign(facilities.state, { sell: null, note: null });
      sheet.open(() => stationMenu(id));
      const d = data();
      if (d && markVisited(d, id)) onSaveSoon();
      built = "station";
    } else if (id === "coach") {
      sheet.open(coachMenu);
      built = "coach";
    } else if (areaById(id)) {
      sheet.open(() => areaMenu(id));
      built = "area";
    } else if (id === "menu") {
      sheet.open(mainMenu);
      const d = data();
      if (d && !groundsOf(d).menuOpened) {
        groundsOf(d).menuOpened = true;
        onSaveSoon();
      }
      built = "menu";
    } else if (id === "fixture" || id === "calendar") {
      const d = data();
      if (d) {
        const ok = [{ id: "ok", label: "OK" }];
        sheet.open(
          () => id === "fixture" ? fixtureSheet(d, d.club.name, { help: () => dialog.show({ title: "Fixture", body: "Eight clubs, 14 rounds: you meet every club twice, once at home and once away. The top four play finals. Results arrive with the match engine.", buttons: ok }) }) : calendarSheet(d, { help: () => dialog.show({ title: "Calendar", body: "A year is 12 months of 28 days (336 days). Each day takes 3.5 seconds at 1×. Pause any time from the top bar.", buttons: ok }) })
        );
        built = id;
      }
    } else if (id === "selection") {
      if (data()) {
        selection.pick = null;
        selection.player = null;
        sheet.open(() => selection.menu());
        built = "selection";
      }
    } else if (id === "matchday" || id === "ladder" || id === "finals") {
      const d = data();
      if (d && (id !== "matchday" || matchPending(d))) {
        const ok = [{ id: "ok", label: "OK" }];
        const mine = d.club.name;
        const helpOf = (title, body) => () => dialog.show({ title, body, buttons: ok });
        sheet.open(
          () => id === "matchday" ? matchDaySheet(d, { mine, onPlay: () => {
            sheet.close();
            onPlayMatch();
          }, onQuick: () => {
            sheet.close();
            onQuickResult();
          }, help: helpOf("Match day", "Play the match at the oval (Watch, Coach or Play: the result counts), or take a quick result worked out from the two lists. The calendar waits until the match is decided.") }) : id === "ladder" ? ladderSheet(d, mine, { help: helpOf("Ladder", "Eight clubs, 14 rounds. A win is 4 points, a draw 2. Level on points, percentage decides. The top four play the finals.") }) : finalsSheet(d, mine, { help: helpOf("Finals", "Week 1: 1st v 2nd (Qualifying) and 3rd v 4th (Elimination). Week 2: the Qualifying loser v the Elimination winner. Week 3: the Grand Final. A drawn final goes to extra time.") })
        );
        built = id;
      }
    } else if (id === "training" || id === "reserves") {
      if (data()) {
        development.state.player = null;
        sheet.open(() => id === "training" ? development.menu() : development.reservesMenu());
        built = id;
      }
    } else if (id === "staff") {
      if (data()) {
        Object.assign(staff.state, { confirm: null, note: null });
        sheet.open(() => staff.menu());
        built = "staff";
      }
    } else if (id === "research") {
      if (data()) {
        research.state.note = null;
        sheet.open(() => research.menu());
        built = "research";
      }
    } else if (id === "promotion") {
      if (data()) {
        sheet.open(() => promotionSheet(data(), { onBuild: () => route("build", "promotion"), help: () => dialog?.show({ buttons: [{ id: "ok", label: "OK" }], title: "Moving up", body: "Win the premiership of your league to be invited up. The move needs the licence of the next league: a Club Rank and some facilities at a level. If the licence is not met yet, the invitation stays open for one more season and a grant helps build. Club Rank comes from Club Points: results, finals, facility levels and research." }) }));
        built = "promotion";
      }
    } else if (id === "competitions") {
      if (data()) {
        sheet.open(() => competitionsSheet(data(), { help: () => dialog?.show({ buttons: [{ id: "ok", label: "OK" }], title: "Cups & trophies", body: "Besides your league there are cups through the year. Each has its own way in: a premiership, a top-two finish, a Club Rank or star players. Cup ties are played as quick results on their day. Big games against the same club build heat, and enough heat makes a new rival." }) }));
        built = "competitions";
      }
    } else if (id === "plans") {
      if (data()) {
        plans.state.note = null;
        sheet.open(() => plans.menu());
        built = "plans";
      }
    } else if (id === "build") {
      if (data()) {
        Object.assign(facilities.state, { sell: null, note: null });
        sheet.open(() => facilities.menu());
        built = "build";
      }
    } else if (id === "named") {
      if (data()) {
        sheet.open(() => named.menu());
        built = "named";
      }
    } else if (id === "contracts") {
      if (data()) {
        Object.assign(listCentre.state, { club: null, give: [], get: [], talk: null, delist: null, note: null });
        sheet.open(() => listCentre.menu());
        built = "contracts";
      }
    } else if (id === "draft") {
      if (data()) {
        sheet.open(() => draft.menu());
        built = "draft";
      }
    } else if (id === "abilities") {
      Object.assign(abilities.state, { confirm: null, note: null, player: null });
      sheet.open(() => abilities.menu());
      built = "abilities";
    } else if (id === "records") {
      if (data()) {
        Object.assign(records.state, { confirm: null, choosing: false, note: null, legacy: null });
        book.markSeen();
        sheet.open(() => records.menu());
        built = "records";
      }
    } else if (id === "store") {
      Object.assign(store.state, { note: null, pick: null });
      sheet.open(() => store.menu());
      built = "store";
    } else if (id === "secrets") {
      if (data()) {
        Object.assign(secretsArchive.state, { open: null, note: null });
        sheet.open(() => secretsArchive.menu());
        built = "secrets";
      }
    } else if (id === "hall") {
      if (data()) {
        Object.assign(hall.state, { confirm: null, note: null });
        sheet.open(() => hall.menu());
        built = "hall";
      }
    } else if (id === "honours") {
      if (data()) {
        honours.state.shown = 0;
        sheet.open(() => honours.menu());
        built = "honours";
      }
    } else if (id === "items" || id === "sponsors") {
      if (data()) {
        if (id === "items") Object.assign(items.state, { pick: null, sell: null, note: null });
        else Object.assign(sponsors.state, { confirm: null, note: null });
        sheet.open(() => id === "items" ? items.menu() : sponsors.menu());
        built = id;
      }
    } else if (id === "finance") {
      if (data()) {
        sheet.open(() => finance.menu());
        built = "finance";
      }
    } else if (id === "match") {
      sheet.close();
      if (data()) onMatch();
      built = "match";
    } else if (id === "settings") {
      sheet.close();
      onSettings();
      built = "settings";
    } else if (id === "leave") {
      sheet.close();
      onLeave();
      built = "leave";
    }
    const rec = { id, from, built, title: sheet.menu?.title ?? null, std: sheet.menu?.std ?? (sheet.menu?.menuSheet ? "menu" : null) };
    history.push(rec);
    if (history.length > 50) history.shift();
    return rec;
  }
  return { route, history, stationMenu, coachMenu, areaMenu, mainMenu, selection, finance, draft, listCentre, development, named, staff, facilities, research, plans, items, sponsors, honours, hall, abilities, records, store, achievements: book, secretsArchive, secrets: secretBook };
}
export {
  createStationRoutes
};
