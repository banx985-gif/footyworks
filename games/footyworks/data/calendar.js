const CALENDAR = {
  daysPerMonth: 28,
  monthsPerYear: 12,
  daysPerYear: 336,
  secondsPerDay: 3.5,
  // at 1× (bible §3: slower than other Works games, so the week has room to breathe)
  speeds: [1, 2, 4]
};
const SPEED_UNLOCK = {
  2: { line: "2× opens after your first full league season." },
  4: { line: "4× opens after your first premiership or Club Rank C." }
};
const PERIODS = [
  { id: "preseason", name: "Pre-season", from: 1, to: 42, line: "Training, a practice match, the sponsor launch and the leadership group." },
  { id: "homeaway", name: "Home & away", from: 43, to: 140, line: "14 weekly rounds: every club twice, once home and once away." },
  { id: "finals", name: "Finals", from: 141, to: 161, line: "The top four play up to three weekly finals." },
  { id: "awards", name: "Awards", from: 162, to: 196, line: "Footy Honours Night (Day 168) and the National Footy Expo (Day 196)." },
  { id: "trade", name: "Trade window", from: 197, to: 230, line: "Trades and list changes (Days 197–224), then draft week." },
  { id: "draft", name: "Draft", from: 231, to: 231, line: "The three-round draft." },
  { id: "contracts", name: "Contracts", from: 232, to: 252, line: "Re-sign, delist and sign free agents." },
  { id: "offseason", name: "Off-season", from: 253, to: 336, line: "Facilities, training, rehab, events and the board review." }
];
const ROUNDS = 14;
const ROUND_DAY = (r) => 42 + 7 * r;
const FINALS_WEEKS = [
  { week: 1, day: 147, name: "Finals Week 1", games: ["Qualifying Final (1st v 2nd)", "Elimination Final (3rd v 4th)"] },
  { week: 2, day: 154, name: "Preliminary Final", games: ["Qualifying loser v Elimination winner"] },
  { week: 3, day: 161, name: "Grand Final", games: ["Qualifying winner v Preliminary winner"] }
];
const SELECTION_LOCK_DAYS = 1;
const EVENTS = [
  { id: "preseason", day: 1, kind: "period", name: "Pre-season starts", line: "Training, practice match, sponsor launch and the leadership group." },
  { id: "practice", day: 35, kind: "practice", name: "Practice match", line: "A hit-out before the season: Compete → Practice match." },
  { id: "season", day: 43, kind: "period", name: "Home & away season starts", line: "Round 1 is a week away." },
  { id: "finals", day: 141, kind: "period", name: "Finals month", line: "The top four play for the premiership." },
  { id: "honours", day: 168, kind: "honours", name: "Footy Honours Night", line: "Club of the Year and the season awards." },
  { id: "expo", day: 196, kind: "expo", name: "National Footy Expo / Draft Combine", line: "Scout prospects, meet sponsors or a skills showcase." },
  { id: "tradeOpen", day: 197, kind: "trade", name: "Trade window opens", line: "Trades and list changes until Day 224." },
  { id: "tradeClose", day: 224, kind: "trade", name: "Trade window closes", line: "Lists are set for the draft." },
  { id: "draft", day: 231, kind: "draft", name: "Draft Night", line: "Three rounds of picks." },
  { id: "contracts", day: 232, kind: "contracts", name: "Contracts open", line: "Re-sign, delist and free agents until Day 252." },
  { id: "offseason", day: 253, kind: "period", name: "Off-season", line: "Build, train, rehab and get ready." },
  { id: "board", day: 336, kind: "board", name: "Board review", line: "The board looks back on the year." }
];
const EVENT_LATER = { board: "board review" };
const periodAt = (day) => PERIODS.find((p) => day >= p.from && day <= p.to) ?? PERIODS[PERIODS.length - 1];
const monthDayOf = (day) => ({ month: Math.floor((day - 1) / CALENDAR.daysPerMonth) + 1, day: (day - 1) % CALENDAR.daysPerMonth + 1 });
const MONTH_NAMES = ["Month 1", "Month 2", "Month 3", "Month 4", "Month 5", "Month 6", "Month 7", "Month 8", "Month 9", "Month 10", "Month 11", "Month 12"];
export {
  CALENDAR,
  EVENTS,
  EVENT_LATER,
  FINALS_WEEKS,
  MONTH_NAMES,
  PERIODS,
  ROUNDS,
  ROUND_DAY,
  SELECTION_LOCK_DAYS,
  SPEED_UNLOCK,
  monthDayOf,
  periodAt
};
