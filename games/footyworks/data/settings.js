import { seriesSettings, SERIES_SETTINGS_DEFAULTS, TEXT_SCALE } from "../../../core/SeriesSettings.js";
import { NOTIFY_KINDS, NOTIFY_TEXT, NOTIFY_DEFAULTS } from "./notify.js";
const onOff = [{ id: false, label: "Off" }, { id: true, label: "On" }];
const lmh = [{ id: "low", label: "Low" }, { id: "normal", label: "Normal" }, { id: "high", label: "High" }];
const SETTINGS = seriesSettings({
  extras: [
    { id: "matchCamera", label: "Match camera", group: "Match", options: [{ id: "overview", label: "Overview" }, { id: "ball", label: "Follow Ball" }, { id: "controlled", label: "Follow Controlled" }], line: "Where the camera looks during a match." },
    { id: "keyMoments", label: "Key Moment prompts", group: "Match", options: onOff, line: "Offers to jump in for a big moment while you Watch or Coach." },
    { id: "leftHanded", label: "Left-handed controls", group: "Match", options: onOff, line: "Puts the action buttons on the left in Play." },
    { id: "aimAssist", label: "Aim assist", group: "Match", options: [{ id: "off", label: "Off" }, ...lmh], line: "Helps kicks and handballs find a teammate." },
    { id: "autoSwitch", label: "Auto-switch", group: "Match", options: lmh, line: "How eagerly control jumps to the player nearest the ball." },
    { id: "setShotAssist", label: "Set-shot timing assist", group: "Match", options: onOff, line: "A wider sweet spot on the set-shot meter." },
    { id: "colourClash", label: "Colour-clash indicator", group: "Match", options: onOff, line: "Marks each team when the two guernseys look alike." },
    // Milestone 35: one main switch and one per kind (data/notify.js); switching one off cancels any already waiting
    { id: "notify", label: NOTIFY_TEXT.master, group: NOTIFY_TEXT.group, options: onOff, line: NOTIFY_TEXT.masterLine },
    ...NOTIFY_KINDS.map((k) => ({ id: `notify_${k.id}`, label: k.label, group: NOTIFY_TEXT.group, options: onOff, line: k.note }))
  ]
});
const SETTINGS_DEFAULTS = { ...SERIES_SETTINGS_DEFAULTS, matchCamera: "overview", keyMoments: true, leftHanded: false, aimAssist: "normal", autoSwitch: "normal", setShotAssist: false, colourClash: true, ...NOTIFY_DEFAULTS };
const SETTINGS_KEY = "footyworks:settings";
const SETTINGS_TEXT = {
  title: "Settings",
  subtitle: "This device · every club",
  helpGroup: "Help and about",
  help: "Help / tutorial replay",
  helpLine: "How to run the club, and every tutorial to watch again.",
  helpBody: "Start a club from New Game or an empty campaign slot: name the club and yourself, pick a home region, crest, guernsey and accent, choose your Founder player, then START CLUB. Each of the four slots is its own club. On the Club Grounds, tap a building or use the bottom bar and Menu; both open the same screens.",
  legal: "Privacy & legal",
  legalLine: "How your clubs are kept",
  legalBody: "FOOTYWORKS keeps your clubs on this device. It has no account and collects no personal data of its own. In the phone app, optional reward ads come from Google AdMob (which may use your phone’s advertising ID) and purchases go through Google Play; reminders, if you allow them, are made on this device. Every club, player and person in it is fictional.",
  credits: "Credits",
  creditsLine: "The people behind FOOTYWORKS",
  creditsBody: "FOOTYWORKS — a Canvas Management Series game by Aaron (Banx Games). Art and design: Aaron. Music: Banx Sim Beats by Banx Games. The Works Gods: Bolt, Jinx, Zip, Kaching and Havoc. Thanks for playing!"
};
export {
  SETTINGS,
  SETTINGS_DEFAULTS,
  SETTINGS_KEY,
  SETTINGS_TEXT,
  TEXT_SCALE
};
