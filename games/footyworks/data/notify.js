const NOTIFY_KINDS = [
  {
    id: "matchDay",
    label: "Match day",
    note: "A round or a final within 3 game days, or a match waiting to be played",
    afterH: 1,
    open: "club",
    lines: [
      (o) => `${o} are waiting. Pick your 23, Coach!`,
      (o) => `Boots on: ${o} next. The rooms are buzzing.`,
      (o) => `The siren's not far off. ${o} are coming.`
    ]
  },
  {
    id: "nearlyDone",
    label: "Nearly done",
    note: "A facility upgrade finishing within 3 game days",
    afterH: 3,
    open: "build",
    lines: [
      (w) => `The ${w} is nearly finished. Come and see it open.`,
      (w) => `The builders are packing up at the ${w}. Pop in!`,
      (w) => `Nearly there: the ${w} is days away.`
    ]
  },
  {
    id: "rewards",
    label: "Rewards waiting",
    note: "A sponsor offer or items to hand out",
    afterH: 2,
    open: "club",
    lines: [
      (r) => r.sponsor ? "A sponsor wants a word, Coach." : `${r.what} waiting at the club.`,
      (r) => r.sponsor ? "There’s a sponsor deal on the table." : `Don’t keep them waiting: ${r.what} at the club.`,
      (r) => r.sponsor ? "A new sponsor rang the club. Have a look!" : `Hand them out: ${r.what} in the club room.`
    ]
  },
  {
    id: "bigNight",
    label: "Big nights",
    note: "Honours Night, the Expo, the trade window, Draft Night or the Year-25 ending is next",
    afterH: 4,
    open: "club",
    lines: [
      (w) => `${w} is nearly here. Don’t miss it!`,
      (w) => `The whole league is talking about ${w}.`,
      (w) => `Get ready, Coach: ${w} is close.`
    ]
  },
  {
    id: "comeBack",
    label: "Come back",
    note: "Once a day at your usual time",
    afterH: 24,
    open: "club",
    lines: [
      () => "The groundskeeper’s cut the oval. Training, Coach?",
      () => "The players are at the club, waiting for the coach.",
      () => "The members are asking about next week’s team."
    ]
  }
];
const NOTIFY_TEXT = {
  title: "FOOTYWORKS",
  group: "Notifications",
  master: "Notifications",
  masterLine: "Short reminders when something’s waiting at your club. At most 3 a day, never between 10 pm and 8 am. Nothing leaves this device.",
  blocked: "Notifications are blocked for FOOTYWORKS on this device: turn them on in the phone’s Settings → Apps → FOOTYWORKS → Notifications.",
  blockedWeb: "This browser has blocked notifications for this page (allow them in the browser’s site settings).",
  unsupported: "This browser can’t show notifications, so FOOTYWORKS skips them.",
  // the club's friendly question after the first win (never at first launch), then the phone's own (only on Yes please)
  askTitle: "Want a nudge now and then?",
  askBody: "First win on the board! Want a heads-up when a match is close, a facility is nearly done or Honours Night is on? A few a day at most, and never at night.",
  askAgainBody: "Promoted! Still happy without reminders? We can tell you when a match is close or Draft Night is on. A few a day at most, never at night.",
  yes: "Yes please",
  notNow: "Not now",
  channel: { id: "footyworks_reminders", name: "Club reminders", description: "Match days, facilities nearly done, rewards waiting and big nights" },
  items: (n) => `${n} item${n === 1 ? "" : "s"} to hand out`
};
const NOTIFY_RULES = { matchDays: 3, buildDays: 3, bigNightDays: 10, comeBackHour: 19 };
const NOTIFY_SETTING = { master: "notify", kind: (id) => `notify_${id}` };
const NOTIFY_DEFAULTS = { notify: true, notifyAsked: 0, ...Object.fromEntries(NOTIFY_KINDS.map((k) => [`notify_${k.id}`, true])) };
export {
  NOTIFY_DEFAULTS,
  NOTIFY_KINDS,
  NOTIFY_RULES,
  NOTIFY_SETTING,
  NOTIFY_TEXT
};
