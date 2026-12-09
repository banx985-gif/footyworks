const GRID = { cols: 16, rows: 14, cell: 100 };
const ISO = { halfW: 80, halfH: 46 };
const LOT_MARGIN = { side: 160, top: 420, bottom: 200 };
const PATHS = [
  { col: 0, row: 8, w: 16, h: 1 },
  { col: 10, row: 0, w: 1, h: 14 },
  { col: 0, row: 12, w: 16, h: 1 }
];
const STATIONS = [
  {
    id: "F01",
    name: "Main Oval",
    art: "facility_f01",
    at: { col: 1, row: 1 },
    size: { w: 9, h: 7 },
    door: { col: 5, row: 8 },
    tall: 16,
    kind: "oval",
    tint: "#5FB24E",
    line: "Home matches and team training.",
    effect: "Level 1: your team knows its home ground a little better.",
    action: { id: "train", label: "Train the squad", locked: "Training starts in a later update" },
    play: { id: "match", label: "Practice match", sub: "Watch an 18-a-side hit-out against your next opponent." },
    // Milestone 3
    work: "Running a drill on the Main Oval"
  },
  {
    id: "F02",
    name: "Clubrooms",
    art: "facility_f02",
    at: { col: 11, row: 2 },
    size: { w: 5, h: 4 },
    door: { col: 13, row: 6 },
    tall: 190,
    tint: "#C9874A",
    line: "Club morale and admin.",
    effect: "Level 1: staff morale up a little.",
    action: { id: "meeting", label: "Club meeting", locked: "Club meetings start in a later update" },
    work: "Catching up with the club in the Clubrooms"
  },
  {
    id: "F04",
    name: "Coach Office",
    art: "facility_f04",
    at: { col: 2, row: 10 },
    size: { w: 3, h: 2 },
    door: { col: 3, row: 12 },
    tall: 140,
    tint: "#4C86C6",
    line: "Tactics and team selection.",
    effect: "Level 1: game plans are learned a little faster.",
    play: { id: "selection", label: "Pick the team", sub: "Your 23 for the next match" },
    action: { id: "plans", label: "Game plans", sub: "Pick the plan, see its mastery stars" },
    // Milestone 17
    work: "Planning the week in the Coach Office"
  },
  {
    id: "F05",
    name: "Recruitment Desk",
    art: "facility_f05",
    at: { col: 6, row: 10 },
    size: { w: 3, h: 2 },
    door: { col: 7, row: 12 },
    tall: 130,
    tint: "#D9A13B",
    line: "Scouting and the draft.",
    effect: "Level 1: scouting ranges of ±8 on prospects.",
    play: { id: "draft", label: "Draft board", sub: "Prospects, scouting ranges and your picks" },
    // Milestone 10
    action: { id: "scout", label: "Scouting trips", locked: "Scouting trips come in a later update" },
    work: "Reading scouting notes at the Recruitment Desk"
  }
];
const STATION_IDS = STATIONS.map((s) => s.id);
const stationById = (id) => STATIONS.find((s) => s.id === id) ?? null;
const FACILITY_LEVELS = 3;
const COACH = {
  id: "coach",
  sheet: "chibi_24_orange_tracksuit",
  loop: ["F04", "F01", "F02", "F05"],
  start: "F04",
  speed: 170,
  // plan units a second (1.7 tiles)
  workSec: 4,
  height: 190,
  // the figure's height in world units (a person is a bit over one tile tall)
  role: "Head Coach"
};
const later = "Comes in a later update";
const AREAS = [
  {
    id: "team",
    label: "Team",
    icon: "ui_footy_12",
    line: "Selection, positions, contracts, trades and the draft.",
    rows: [
      { id: "F04" },
      { id: "F05" },
      { id: "selection", label: "Selection & positions", line: "Pick your 23 and set the positions.", icon: "ui_footy_12" },
      { id: "contracts", label: "Contracts & trades", line: "Trades (Days 197–224), re-signing, delisting and free agents (Days 232–252).", icon: "ui_footy_14" },
      { id: "draft", label: "Draft", line: "Prospects, scouting and your picks (Draft Night is Day 231).", icon: "ui_footy_13" },
      { id: "named", label: "Named players", line: "The 50 named players: yours, in the pools, and what the rest need.", icon: "ui_footy_13" }
      // Milestone 13
    ]
  },
  {
    id: "train",
    label: "Train",
    icon: "ui_footy_04",
    line: "Training, staff, recovery and the reserves.",
    rows: [
      { id: "F01" },
      { id: "training", label: "Training plan", line: "Choose what the squad works on each week.", icon: "ui_footy_04" },
      { id: "staff", label: "Support staff", line: "Hire coaches, recruiters and high-performance staff.", icon: "ui_footy_04" },
      // Milestone 14
      { id: "reserves", label: "Reserves", line: "Who is playing reserves and pushing for a game.", icon: "ui_footy_11" },
      { id: "items", label: "Boot & Gear", line: "Give items to players: a stat raised for good.", icon: "ui_footy_04" },
      // Milestone 21
      { id: "abilities", label: "Abilities", line: "Teach abilities; they grow with games played.", icon: "ui_footy_04" }
      // Milestone 24
    ]
  },
  {
    id: "develop",
    label: "Develop",
    icon: "ui_footy_22",
    line: "Research, facilities and game-plan mastery.",
    rows: [
      { id: "research", label: "Research", line: "Six branches of better training, tactics, recruiting and club ideas.", icon: "ui_footy_22" },
      // Milestone 16
      { id: "build", label: "Build & upgrade", line: "Add facilities, move or sell them, level them up to 3.", icon: "ui_footy_24" },
      // Milestone 15
      { id: "plans", label: "Game plans", line: "Learn game plans and earn mastery stars.", icon: "ui_footy_22" }
      // Milestone 17
    ]
  },
  {
    id: "compete",
    label: "Compete",
    icon: "ui_footy_16",
    line: "Fixture, ladder, finals, cups, rivals and awards.",
    rows: [
      { id: "fixture", label: "Fixture", line: "Who you play each round, home and away.", icon: "ui_footy_18" },
      { id: "match", label: "Practice match", line: "Watch an 18-a-side hit-out at the Main Oval.", icon: "ui_footy_18" },
      { id: "calendar", label: "Calendar", line: "The year: season, finals, awards, trades and the draft.", icon: null },
      { id: "ladder", label: "Ladder", line: "Where every club stands.", icon: "ui_footy_16" },
      { id: "finals", label: "Finals", line: "The top four and the premiership.", icon: "ui_footy_17" },
      { id: "promotion", label: "Moving up", line: "Club Rank, the licence for the next league, and your rival.", icon: "ui_footy_17" },
      // Milestone 18
      { id: "honours", label: "Honours & Expo", line: "Honours Night, the judges, the season’s awards and the Expo.", icon: "ui_footy_19" },
      // Milestone 22
      { id: "competitions", label: "Cups & trophies", line: "The cups this year, your trophy cabinet and your rivalries.", icon: "ui_footy_19" }
      // Milestone 20
    ]
  },
  {
    id: "club",
    label: "Club",
    icon: "ui_footy_24",
    line: "Finances, sponsors, fans, history and saving.",
    rows: [
      { id: "F02" },
      { id: "coach" },
      { id: "finance", label: "Finance", line: "Money in, money out, the salary cap and members.", icon: "ui_footy_15" },
      { id: "records", label: "Records & history", line: "Achievements, club records, the captain and every season.", icon: "ui_footy_19" },
      // Milestone 25 (the Premiership trophy icon)
      { id: "secrets", label: "Secrets", line: "Rumours, clues and the 66 secrets found.", icon: "ui_footy_20" },
      // Milestone 26
      { id: "hall", label: "Hall of Fame", line: "The club’s legends, mentors and Legacy Prospects.", icon: "ui_footy_20" },
      // Milestone 23
      { id: "sponsors", label: "Sponsors", line: "Offers, goals and rewards.", icon: "ui_footy_15" },
      // Milestone 21
      { id: "store", label: "Footy Store", line: "Footy Tokens, new colours, Remove Ads and the Supporter Pack.", icon: "ui_footy_15" },
      // Milestone 29
      { id: "settings", label: "Settings", line: "Sound, text size, the Menu button, hints…", icon: "series_ui_menu" },
      { id: "leave", label: "Save & Main Menu", line: "Your club is saved in its slot.", icon: null }
    ]
  }
];
const MENU_ICON = "series_ui_menu";
const areaById = (id) => AREAS.find((a) => a.id === id) ?? null;
const HINTS = [
  { id: "hint-F04", open: "F04", text: "Tap the Coach Office: your team is picked there" },
  { id: "hint-F01", open: "F01", text: "Tap the Main Oval: home games and training" },
  { id: "hint-F02", open: "F02", text: "Tap the Clubrooms: the heart of the club" },
  { id: "hint-F05", open: "F05", text: "Tap the Recruitment Desk: scouting and the draft" },
  { id: "hint-menu", open: "menu", text: "Tap Menu to see every screen in plain words", needsMenu: true }
];
const GROUNDS_ART = {
  // Milestone 15: all 35 facilities (facility_f01…f35, loaded once filed)
  ...Object.fromEntries(Array.from({ length: 35 }, (_, i) => `facility_f${String(i + 1).padStart(2, "0")}`).map((k) => [k, `assets/img_opt/facilities/${k}.webp`])),
  ...Object.fromEntries(["ui_footy_04", "ui_footy_11", "ui_footy_12", "ui_footy_13", "ui_footy_14", "ui_footy_15", "ui_footy_16", "ui_footy_17", "ui_footy_18", "ui_footy_22", "ui_footy_24"].map((k) => [k, `assets/img_opt/ui/${k}.webp`]))
};
export {
  AREAS,
  COACH,
  FACILITY_LEVELS,
  GRID,
  GROUNDS_ART,
  HINTS,
  ISO,
  LOT_MARGIN,
  MENU_ICON,
  PATHS,
  STATIONS,
  STATION_IDS,
  areaById,
  stationById
};
