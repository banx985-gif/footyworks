const START_OPEN = ["F01", "F02", "F04", "F05", "coach", "selection", "training", "fixture", "calendar", "finance", "settings", "leave"];
const UNLOCKS = [
  {
    id: "staff",
    area: "train",
    when: { day: 8 },
    locked: "Opens in Week 2",
    title: "Support staff unlocked",
    toast: "Hire coaches, a recruiter and high-performance staff: Train → Support staff.",
    steps: [
      { point: "bar:train", text: "Support staff are here. Tap Train." },
      { point: "row:staff", text: "Tap Support staff." },
      { art: "staff_portrait_hc01", point: "sheet", text: "Each hire helps one part of the club: training, recruiting or keeping players fit. Wages come out every month, so start with one." }
    ]
  },
  {
    id: "plans",
    area: "develop",
    when: { day: 15 },
    locked: "Opens in Week 3",
    title: "Game plans unlocked",
    toast: "Choose how the team plays: Develop → Game plans.",
    steps: [
      { point: "bar:develop", text: "Game plans are here. Tap Develop." },
      { point: "row:plans", text: "Tap Game plans." },
      { art: "gameplan_gp01", point: "sheet", text: "Balanced is ready now. Research opens new plans, and every match played with a plan earns its mastery stars." }
    ]
  },
  {
    id: "match",
    area: "compete",
    when: { day: 29 },
    locked: "Opens in Week 5, before the practice match",
    title: "Practice match unlocked",
    toast: "A hit-out before the season: Compete → Practice match.",
    steps: [
      { point: "bar:compete", text: "Your first hit-out is ready. Tap Compete." },
      { point: "row:match", text: "Tap Practice match to watch an 18-a-side game at the Main Oval. Nothing is at stake." }
    ]
  },
  {
    id: "ladder",
    area: "compete",
    when: { day: 50 },
    locked: "Opens after Round 1",
    title: "Ladder unlocked",
    toast: "Round 1 is done. See where every club stands: Compete → Ladder.",
    steps: [
      { point: "bar:compete", text: "Round 1 is done. Tap Compete." },
      { art: "league_l1_emblem", point: "row:ladder", text: "Tap Ladder: 4 points a win, and the top four play finals." }
    ]
  },
  {
    id: "reserves",
    area: "train",
    when: { day: 57 },
    locked: "Opens after Round 2",
    title: "Reserves unlocked",
    toast: "Players outside your 23 play reserves: Train → Reserves.",
    steps: [
      { point: "bar:train", text: "Tap Train." },
      { point: "row:reserves", text: "Tap Reserves: players outside your 23 play here and push for a game. Good form earns a call-up." }
    ]
  },
  {
    id: "sponsors",
    area: "club",
    when: { any: [{ wins: 1 }, { day: 85 }] },
    locked: "Opens after your first win",
    title: "Sponsors unlocked",
    toast: "Your first win brings the sponsors: Club → Sponsors.",
    steps: [
      { point: "bar:club", text: "Sponsors are calling. Tap Club." },
      { point: "row:sponsors", text: "Tap Sponsors." },
      { art: "sponsor_sp01", point: "sheet", text: "Each sponsor pays a fee now and a reward if you meet their goal. New offers come on Day 1 every year; more sponsors open as you win and rank up." }
    ]
  },
  {
    id: "research",
    area: "develop",
    when: { day: 64 },
    locked: "Opens after Round 3",
    title: "Research unlocked",
    toast: "Better training, tactics and club ideas: Develop → Research.",
    steps: [
      { point: "bar:develop", text: "Research is open. Tap Develop." },
      { point: "row:research", text: "Tap Research." },
      { art: "research_r01", point: "sheet", text: "Pick an idea to work on. It takes a few days, and each one done opens the next in its branch: new plans, better training, smarter recruiting." }
    ]
  },
  {
    id: "build",
    area: "develop",
    when: { day: 78 },
    locked: "Opens after Round 5",
    title: "Build & upgrade unlocked",
    toast: "Add facilities and level them up: Develop → Build & upgrade.",
    steps: [
      { point: "bar:develop", text: "You can build now. Tap Develop." },
      { point: "row:build", text: "Tap Build & upgrade." },
      { art: "facility_f06", point: "sheet", text: "Each facility helps one thing: training, recovery, fans or money. Level them up to 3. More land comes as your Club Rank goes up." }
    ]
  },
  {
    id: "items",
    area: "train",
    when: { any: [{ event: "item", from: 22 }, { day: 99 }] },
    locked: "Opens when you earn your first item",
    title: "Boot & Gear unlocked",
    toast: "Items raise a player’s stat for good: Train → Boot & Gear.",
    steps: [
      { point: "bar:train", text: "You have gear to hand out. Tap Train." },
      { point: "row:items", text: "Tap Boot & Gear." },
      { art: "prop_16", point: "sheet", text: "Give an item to a player and a stat goes up for good. Items a position loves give more. You earn them from wins, sponsors, cups and fans." }
    ]
  },
  {
    id: "competitions",
    area: "compete",
    when: { any: [{ event: "cup", from: 43 }, { event: "invite", from: 43 }, { day: 113 }] },
    locked: "Opens with your first cup",
    title: "Cups & trophies unlocked",
    toast: "Cups, your trophy cabinet and your rivals: Compete → Cups & trophies.",
    steps: [
      { point: "bar:compete", text: "The cups are on. Tap Compete." },
      { art: "competition_c06", point: "row:competitions", text: "Tap Cups & trophies: the cups this year, your trophy cabinet and your rivals." }
    ]
  },
  {
    id: "abilities",
    area: "train",
    when: { day: 92 },
    locked: "Opens after Round 7",
    title: "Abilities unlocked",
    toast: "Teach your players abilities: Train → Abilities.",
    steps: [
      { point: "bar:train", text: "Abilities are open. Tap Train." },
      { point: "row:abilities", text: "Tap Abilities." },
      { art: "ability_ab01", point: "sheet", text: "Some players start with a trait. Teach up to two more each; with games played and a better stat they grow into Rare and then Elite." }
    ]
  },
  {
    id: "finals",
    area: "compete",
    when: { day: 141 },
    locked: "Opens in finals month (Day 141)",
    title: "Finals unlocked",
    toast: "The top four play for the premiership: Compete → Finals.",
    steps: [
      { point: "bar:compete", text: "Finals month. Tap Compete." },
      { art: "event_card_04", point: "row:finals", text: "Tap Finals: the top four, three weeks, one premiership." }
    ]
  },
  {
    id: "promotion",
    area: "compete",
    when: { day: 162 },
    locked: "Opens after the finals",
    title: "Moving up unlocked",
    toast: "Club Rank, the next league’s licence and your rival: Compete → Moving up.",
    steps: [
      { point: "bar:compete", text: "The season is over. Tap Compete." },
      { point: "row:promotion", text: "Tap Moving up." },
      { art: "league_l2_emblem", point: "sheet", text: "Wins, members, awards and money raise your Club Rank. Meet the licence and you move up a league at the end of the year." }
    ]
  },
  {
    id: "honours",
    area: "compete",
    when: { day: 168 },
    locked: "Opens on Honours Night (Day 168)",
    title: "Honours & Expo unlocked",
    toast: "The judges’ scores, the awards and the Expo: Compete → Honours & Expo.",
    steps: [
      { point: "bar:compete", text: "Honours Night is done. Tap Compete." },
      { art: "event_card_01", point: "row:honours", text: "Tap Honours & Expo to look back at the judges, the awards and your Expo choices." }
    ]
  },
  {
    id: "contracts",
    area: "team",
    when: { day: 197 },
    locked: "Opens with the trade window (Day 197)",
    title: "Contracts & trades unlocked",
    toast: "The trade window is open: Team → Contracts & trades.",
    steps: [
      { point: "bar:team", text: "The trade window is open. Tap Team." },
      { point: "row:contracts", text: "Tap Contracts & trades." },
      { point: "sheet", text: "Trade players until Day 224. From Day 232 you re-sign, delist and sign free agents. Keep the list under the salary cap." }
    ]
  },
  {
    id: "draft",
    area: "team",
    when: { day: 204 },
    locked: "Opens before Draft Night (Day 231)",
    title: "Draft unlocked",
    toast: "The prospects are out: Team → Draft.",
    steps: [
      { point: "bar:team", text: "The draft class is out. Tap Team." },
      { point: "row:draft", text: "Tap Draft." },
      { art: "event_card_03", point: "sheet", text: "Scout the prospects and rank them. Draft Night is Day 231: three rounds, and you pick when your turn comes." }
    ]
  },
  {
    id: "named",
    area: "team",
    when: { day: 211 },
    locked: "Opens before Draft Night",
    title: "Named players unlocked",
    toast: "The 50 named players: Team → Named players.",
    steps: [
      { point: "bar:team", text: "Tap Team." },
      { point: "row:named", text: "Tap Named players: 50 special players turn up in the draft, trades and free agency. See what each one needs." }
    ]
  },
  {
    id: "records",
    area: "club",
    when: { any: [{ wins: 1 }, { day: 71 }] },
    locked: "Opens after your first win",
    title: "Records & history unlocked",
    toast: "Achievements, club records and every season: Club → Records & history.",
    steps: [
      { point: "bar:club", text: "Your first win is in the book. Tap Club." },
      { art: "award_aw01", point: "row:records", text: "Tap Records & history: 40 achievements to earn (each pays once), the club’s records, your captain, and every season." }
    ]
  },
  {
    id: "secrets",
    area: "club",
    when: { day: 162 },
    locked: "Opens after the first Grand Final (Day 161)",
    title: "Secrets unlocked",
    toast: "66 secrets are hidden in the game: Club → Secrets.",
    steps: [
      { point: "bar:club", text: "The first season is nearly done, and people are whispering. Tap Club." },
      { point: "row:secrets", text: "Tap Secrets: 66 hidden secrets. A rumour turns up a third of the way to one, a clearer clue at two thirds, and the exact recipe once found." }
    ]
  },
  {
    id: "hall",
    area: "club",
    when: { day: 233 },
    locked: "Opens after the first retirements (Day 232)",
    title: "Hall of Fame unlocked",
    toast: "Your club’s legends and mentors: Club → Hall of Fame.",
    steps: [
      { point: "bar:club", text: "Players have retired. Tap Club." },
      { art: "award_aw12", point: "row:hall", text: "Tap Hall of Fame: 200 games (or a great career) puts a player in for good, and a legend can come back to coach." }
    ]
  },
  {
    id: "store",
    // Milestone 29
    area: "club",
    when: { any: [{ wins: 3 }, { day: 120 }] },
    locked: "Opens after your third win",
    title: "Footy Store unlocked",
    toast: "Footy Tokens and new looks: Club → Footy Store.",
    steps: [
      { point: "bar:club", text: "Three wins in. Tap Club." },
      { point: "row:store", text: "Tap Footy Store. Footy Tokens come from each Club Rank rise (and an optional ad). They buy small things only: a fresh free-agent list, new sponsor goals, new colours or a new guernsey. Never players, picks, wins or secrets. Everything in it is optional." }
    ]
  },
  {
    id: "ngplus",
    // Milestone 28: no row of its own; it lives in Club → Records → Verdict
    area: null,
    when: { grade: true },
    locked: "Opens with the Year-25 verdict",
    title: "New Game+ unlocked",
    toast: "Twenty-five years done. See the verdict and start New Game+: Club → Records → Verdict.",
    steps: [
      { point: "bar:club", text: "Twenty-five years are done and the verdict is in. Tap Club." },
      { point: "row:records", text: "Tap Records & history, then the Verdict tab." },
      { point: "sheet", text: "The Verdict tab grades the club on nine things. Start New Game+ there: a new club in an empty slot, with a Legacy Prospect from your Hall of Fame and tougher rivals. This club stays as it is, and you can keep playing it." }
    ]
  }
];
const START_STEPS = [
  {
    id: "start",
    title: "Your first week",
    event: "tut:start",
    steps: [
      { point: "card", text: "Welcome to {club}, Coach {coach}. {founderLine}" },
      { point: "bar:team", text: "First, your team for Round 1. Tap Team." },
      { point: "row:selection", text: "Tap Selection & positions." },
      { point: "btn:sel:auto", via: ["bar:team", "row:selection"], text: "Tap Auto-pick: the coach puts the best 23 in the right spots. Use it again any time injuries hit." },
      { point: "sheet", text: "A green tick means the team is legal: 18 on the oval and 5 on the bench. Tap any spot to swap someone in. Close the sheet when you are happy." },
      { point: "see:stats", text: "This is the club’s money. Wages come out every month; crowds, members and sponsors bring it in. Tap it any time for Finance." },
      { point: "see:help", text: "The ? is Help: How to play, your first-season goals, and every tutorial to watch again." },
      { point: "hud:speed1", text: "Your year runs by itself, a day every few seconds. Tap 1× to start it; Pause stops it any time." }
    ]
  },
  {
    // the first league match: the match-day card opens by itself on Round 1's day
    id: "matchday",
    title: "Your first league match",
    event: "tut:matchday",
    pendingOk: true,
    steps: [{ point: "btn:md:play", via: ["hint"], text: "Round 1! Tap Play the match to see it at the oval. (Quick result gives you the score straight away, when you are in a hurry.)" }]
  }
];
const FOUNDER_WELCOME = {
  KD01: "Tom Weller, your Founder, holds the key defence together: {perk} Back him and the backline grows faster.",
  RD01: "Bailey Shore, your Founder, turns defence into attack: {perk} Your rebounders learn quicker with him there.",
  MF01: "Noah Banks, your Founder, wins the ball at the stoppages: {perk} Midfielders around him improve faster.",
  RU01: "Ben Tallis, your Founder, owns the centre bounce: {perk} Rucks and utilities grow faster with him.",
  FW01: "Leo Grant, your Founder, kicks the goals: {perk} Your forwards learn quicker alongside him."
};
const MATCH_STEPS = [
  {
    id: "m-open",
    title: "Your first match",
    event: "match:opened",
    steps: [
      { point: "see:m:score", text: "The score: goals.behinds, then the total. A goal is 6 points, a behind 1. Four quarters; the clock counts each one down." },
      { point: "see:m:mode", text: "Mode: Watch it, Coach it (tactics and the bench while it plays) or Play it (take the footballer nearest the ball). The match carries on the same whichever you pick." },
      { point: "see:m:skip", text: "Skip to the break jumps to the next quarter break. 2× plays it faster." }
    ]
  },
  {
    id: "m-break",
    title: "Quarter breaks",
    event: "match:break",
    steps: [
      { point: "see:m:break:coach", text: "A quarter break. Coach opens tactics and the bench for the next quarter." },
      { point: "m:break:go", text: "Tap here to play on." }
    ]
  },
  {
    id: "m-moment",
    title: "Key Moments",
    event: "match:prompt",
    steps: [{ point: "see:m:moment:yes", text: "A Key Moment! Play it to take that footballer yourself, or let the AI play it. Settings → Key Moment prompts turns these off." }]
  },
  {
    id: "m-done",
    title: "Full time",
    event: "match:fulltime",
    steps: [{ point: "m:done", text: "Full time! Tap here to go back to your club. A league result goes on the ladder." }]
  }
];
const FIRST_SEASON = [
  { id: "team", text: "Pick your 23 (Team → Selection & positions)" },
  { id: "staff", text: "Hire a support staff member (Train, from Week 2)" },
  { id: "practice", text: "Play the practice match (Compete, from Week 5)" },
  { id: "played", text: "Play Round 1 (the match-day card opens by itself)" },
  { id: "win", text: "Win a league match" },
  { id: "season", text: "Finish the 14 rounds: the top four play the finals" }
];
const FIRST_SEASON_TEXT = {
  title: "Your first season",
  toast: "First season ✓",
  next: (t) => `Next: ${t}`,
  allDone: "All done: your first season is in the books."
};
const TUTORIAL_TEXT = {
  skip: "Skip",
  tapHere: "Tap where the finger points",
  helpTitle: "Tutorials",
  helpLine: "Watch any tutorial again.",
  howTo: "How to play",
  howToSub: "Every screen, number and meter in plain words"
};
export {
  FIRST_SEASON,
  FIRST_SEASON_TEXT,
  FOUNDER_WELCOME,
  MATCH_STEPS,
  START_OPEN,
  START_STEPS,
  TUTORIAL_TEXT,
  UNLOCKS
};
