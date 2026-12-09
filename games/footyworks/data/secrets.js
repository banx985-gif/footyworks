import { godById } from "./gods.js";
const S = (id, name, kind, conditions, clues, reward, ng = 0) => ({ id, name, kind, conditions, clues, reward, ng });
const C = (key, need, text) => ({ key, need, text });
const NG = (n) => C("ngLevel", n, `New Game+ ${n}`);
const REC = (id, name) => C(`recruited:${id}`, 1, `${name} recruited (any club, any run)`);
const SECRET_RULES = {
  clueAt: [1 / 3, 2 / 3],
  // the rumour, then the clearer clue
  maxNg: 3,
  // New Game+ goes up to 3 (bible §34)
  // engine scale (the bible's number → this engine's)
  tackles: 35,
  // bible 100
  efficiency: 72,
  // bible 80%
  reboundWin: 25,
  // bible 80 rebound possessions
  midDisposals: 25,
  // bible 30 disposals
  breakout: 85,
  // bible "90-equivalent overall"
  elite: 80
  // "Elite" (as in M25)
};
const SECRETS = [
  // --- Players (Legendary 09s, Secret 10s) ------------------------------------------------------------------------------
  S(
    "SEC-PLY-01",
    "Dane Iron",
    "player",
    [C("keyFwdHeldWins", 8, "Win 8 matches with the other side’s full forward goalless"), C("finalUnder50", 1, "Win a final holding the other side under 50 points")],
    ["An iron-grey defender was seen standing on the goal line long after training.", "He asks how many times your backs kept the big forward quiet."],
    { player: "KD09" }
  ),
  S(
    "SEC-PLY-02",
    "Atlas Crowe",
    "player",
    [NG(1), C("runWinsUnder60", 12, "12 wins in one run allowing under 60 points"), REC("KD09", "Dane Iron")],
    ["A shadow of a full back guards an empty goal in the park every night.", "They say Atlas only plays behind Dane Iron’s old number."],
    { player: "KD10" },
    1
  ),
  S(
    "SEC-PLY-03",
    "Rex Vale",
    "player",
    [C("reboundScores", 30, "30 rebound-50 chains that end in a score"), C("flagTier", 3, "Win the State League flag (C03) or higher")],
    ["Someone keeps chalking arrows from your back 50 all the way to the other end.", "A rebounding half back wants to see the ball go end to end."],
    { player: "RD09" }
  ),
  S(
    "SEC-PLY-04",
    "Jet Black",
    "player",
    [NG(1), C("reboundWins", 10, `10 wins with ${SECRET_RULES.reboundWin}+ rebound-50s (engine scale)`), REC("RD09", "Rex Vale")],
    ["A blur in black ran out of your defensive 50 and never came back.", "Jet follows Rex Vale wherever he played."],
    { player: "RD10" },
    1
  ),
  S(
    "SEC-PLY-05",
    "Jaxon Crown",
    "player",
    [C("midBigGames", 10, `One midfielder: 10 matches with ${SECRET_RULES.midDisposals}+ disposals and 5+ clearances (engine scale)`), C("flagTier", 4, "Win the National Championship (C04) or higher")],
    ["A crown was carved into the centre square overnight.", "He wants a midfielder who lives at the stoppages."],
    { player: "MF09" }
  ),
  S(
    "SEC-PLY-06",
    "Orion Rush",
    "player",
    [NG(2), C("win3qtDown", 5, "Win 5 matches after trailing at three-quarter time"), REC("MF09", "Jaxon Crown")],
    ["Stars over the oval in the last quarter, every time you come back.", "Orion runs with Jaxon Crown’s old crew."],
    { player: "MF10" },
    2
  ),
  S(
    "SEC-PLY-07",
    "Brock Titan",
    "player",
    [C("ruckHitouts", 500, "One ruck: 500 hit-outs for your clubs (account)"), C("ruckOfYear", 1, "Win Ruck of the Year")],
    ["Something huge touched the top of the goal posts.", "A giant wants to meet the ruck who wins every bounce."],
    { player: "RU09" }
  ),
  S(
    "SEC-PLY-08",
    "Goliath Finn",
    "player",
    [NG(2), C("centreClearanceWins", 10, "Win the centre clearances by 10+ in 10 matches"), REC("RU09", "Brock Titan")],
    ["The centre circle cracked down the middle.", "Goliath only comes for a club that had Brock Titan."],
    { player: "RU10" },
    2
  ),
  S(
    "SEC-PLY-09",
    "Jace Legend",
    "player",
    [C("seasonGoals", 70, "One player kicks 70 goals in a season"), C("leadingGoalkicker", 1, "Win the Leading Goalkicker award")],
    ["The goal umpire kept a flag raised after the crowd went home.", "A full forward wants a club where somebody kicks 70."],
    { player: "FW09" }
  ),
  S(
    "SEC-PLY-10",
    "Phoenix Ray",
    "player",
    [NG(2), C("finalGoals8", 1, "One player kicks 8+ goals in a final"), REC("FW09", "Jace Legend")],
    ["Fire on the goal square after a final.", "Phoenix only rises where Jace Legend played."],
    { player: "FW10" },
    2
  ),
  // --- Match feats ------------------------------------------------------------------------------------------------------
  S(
    "SEC-MAT-01",
    "After the Siren Hero",
    "match",
    [C("sirenWins", 1, "Win with a score after the final siren")],
    ["The siren went, but the kicker didn’t hurry.", "A win that came after the game was over."],
    { unlock: "Ice Veins training trait", item: "rare" }
  ),
  S(
    "SEC-MAT-02",
    "Thirty Down",
    "match",
    [C("win3qtDown30", 1, "Win after trailing by 30+ at three-quarter time")],
    ["The scoreboard said it was over at the last break.", "Thirty points down with a quarter to go."],
    { record: "Comeback of the club", item: "elite" }
  ),
  S(
    "SEC-MAT-03",
    "One-Point Heartstopper",
    "match",
    [C("onePointWins", 3, "Win 3 matches by exactly 1 point in one run")],
    ["The cardiologist has your club’s fixture on the fridge.", "One point. Three times."],
    { boost: { key: "closeGame", pct: 3, text: "Close Game composure" } }
  ),
  S(
    "SEC-MAT-04",
    "Century Club",
    "match",
    [C("centuryNoPlay", 1, "Win by 100+ points without using Play mode")],
    ["The scoreboard ran out of numbers while the coach sat still.", "A hundred-point win, with your hands off the controls."],
    { boost: { key: "reputation", pct: 5, text: "Powerhouse reputation" } }
  ),
  S(
    "SEC-MAT-05",
    "No Goal Quarter",
    "match",
    [C("noGoalWins", 1, "Win holding the other side goalless all four quarters")],
    ["The other goal umpire never moved his hands.", "Not one goal against, all day."],
    { boost: { key: "mastery:GP05", pct: 10, text: "Defensive Wall mastery boost" } }
  ),
  S(
    "SEC-MAT-06",
    "Goal Rush",
    "match",
    [C("quarterGoals", 10, "Kick 10 goals in a single quarter")],
    ["The scoreboard operator asked for a break mid-quarter.", "Ten goals before the next siren."],
    { item: "elite" }
  ),
  S(
    "SEC-MAT-07",
    "Marking Party",
    "match",
    [C("contestedMarks", 25, "Take 25+ contested marks in one match")],
    ["Hands everywhere above the pack.", "Twenty-five grabs with an opponent in the contest."],
    { boost: { key: "mastery:GP07", pct: 10, text: "Tall Timber mastery boost" } }
  ),
  S(
    "SEC-MAT-08",
    "Pressure Cooker",
    "match",
    [C("tackles", SECRET_RULES.tackles, `Lay ${SECRET_RULES.tackles}+ tackles in one match (engine scale)`)],
    ["The other side couldn’t breathe.", "Tackle after tackle after tackle."],
    { boost: { key: "mastery:GP02", pct: 10, text: "Pressure Footy mastery boost" } }
  ),
  S(
    "SEC-MAT-09",
    "Clearance Smash",
    "match",
    [C("clearanceMargin", 25, "Win the clearances by 25+ in one match")],
    ["Every stoppage went one way.", "Twenty-five more clearances than them."],
    { boost: { key: "mastery:GP04", pct: 10, text: "Contested Kings mastery boost" } }
  ),
  S(
    "SEC-MAT-10",
    "Kick-to-Kick",
    "match",
    [C("efficiencyWin", SECRET_RULES.efficiency, `Win with ${SECRET_RULES.efficiency}%+ of your disposals reaching a teammate (engine scale)`)],
    ["It looked like a training drill, but it was a match.", "Nearly every kick found a teammate."],
    { unlock: "Clean Ball club trait" }
  ),
  S(
    "SEC-MAT-11",
    "Young Five",
    "match",
    [C("youngFiveWins", 1, "Win with five players aged 20 or under in the starting 18")],
    ["The rooms smelled of school bags.", "Five kids in the starting side, and a win."],
    { boost: { key: "youthXp", pct: 5, text: "Youth culture boost" } }
  ),
  S(
    "SEC-MAT-12",
    "Captain Out",
    "match",
    [C("captainOutFinals", 1, "Win a final with your captain out injured or suspended")],
    ["The armband sat on the bench, but the team still won.", "A final won without the captain."],
    { boost: { key: "leadership", pct: 5, text: "Leadership depth bonus" } }
  ),
  // --- Season and finals ------------------------------------------------------------------------------------------------
  S(
    "SEC-SEA-01",
    "Perfect Home",
    "season",
    [C("perfectHome", 1, "Win every home match in one league season")],
    ["Nobody leaves your ground happy.", "Every home game, all season."],
    { boost: { key: "homeEdge", pct: 5, text: "Fortress Ground bonus" } }
  ),
  S(
    "SEC-SEA-02",
    "Road Warriors",
    "season",
    [C("perfectAway", 1, "Win every away match in one league season")],
    ["The bus driver is the happiest person at the club.", "Every away game, all season."],
    { boost: { key: "travel", pct: 10, text: "Travel resilience bonus" } }
  ),
  S(
    "SEC-SEA-03",
    "From Fourth",
    "season",
    [C("fromFourth", 1, "Finish 4th and win the premiership")],
    ["The long way round.", "Fourth on the ladder, first at the end."],
    { unlock: "Finals Belief trait" }
  ),
  S(
    "SEC-SEA-04",
    "Wooden to Winners",
    "season",
    [C("woodenToWinners", 1, "Finish last, then win a premiership within the next 3 seasons")],
    ["The wooden spoon is still on the trophy shelf. For now.", "From last to the flag in three seasons."],
    { boost: { key: "reputation", pct: 5, text: "Rebuild prestige bonus" } }
  ),
  S(
    "SEC-SEA-05",
    "Grand Final Redemption",
    "season",
    [C("gfRedemption", 1, "Lose a Grand Final, then win the same league’s flag the next season")],
    ["Someone keeps last year’s Grand Final on replay.", "Lose it, then win it the next year."],
    { record: "Redemption history badge" }
  ),
  S(
    "SEC-SEA-06",
    "Three Flags",
    "season",
    [C("threeIn5", 1, "Win three premierships in five seasons")],
    ["The flagpole is getting crowded.", "Three flags inside five years."],
    { boost: { key: "reputation", pct: 3, text: "Dynasty prestige +3" } }
  ),
  S(
    "SEC-SEA-07",
    "No Losses",
    "season",
    [C("unbeatenHomeAway", 1, "Complete the 14 home-and-away rounds unbeaten")],
    ["Fourteen rounds and no losses on the board.", "Unbeaten through the home and away."],
    { clue: "an Elite sponsor" }
  ),
  S(
    "SEC-SEA-08",
    "Finals Fortress",
    "season",
    [C("finalsWinsAccount", 10, "Win 10 finals across all your clubs (account)")],
    ["September feels like home.", "Ten finals won, across every club you’ve coached."],
    { clue: "a Legendary coach" }
  ),
  S(
    "SEC-SEA-09",
    "Premiership Defence",
    "season",
    [C("premierBackToBack", 1, "Win back-to-back Premier Australian League flags")],
    ["The cup never left the building.", "Two Premier flags in a row."],
    { unlock: "C10 bonus seeding" }
  ),
  S(
    "SEC-SEA-10",
    "Three-Peat",
    "season",
    [C("premierThreePeat", 1, "Win three Premier Australian League flags in a row")],
    ["A word the commentators only whisper.", "Three Premier flags in a row."],
    { award: "AW12" }
  ),
  // --- Draft and development --------------------------------------------------------------------------------------------
  S(
    "SEC-DRF-01",
    "Pick 30 Gem",
    "draft",
    [C("pick30Elite", 1, `Draft a player at pick 30 or later who reaches ${SECRET_RULES.elite} overall`)],
    ["The scouts laughed at that pick.", "Pick 30 or later, and now an Elite player."],
    { boost: { key: "scout", pct: 10, text: "Late Pick scouting bonus" } }
  ),
  S(
    "SEC-DRF-02",
    "Mature Master",
    "draft",
    [C("matureBF", 1, "Bring in a player aged 25+ (not through the draft) who later wins the club Best & Fairest")],
    ["Old legs, new tricks.", "A 25-year-old recruit who became your best player."],
    { boost: { key: "matureAge", pct: 10, text: "Mature-age recruitment boost" } }
  ),
  S(
    "SEC-DRF-03",
    "No Trade Year",
    "draft",
    [C("noTradeFlag", 1, "Win a premiership in a season with no incoming trades")],
    ["Nobody new, and nobody better.", "A flag with the list you already had."],
    { boost: { key: "development", pct: 5, text: "Development prestige" } }
  ),
  S(
    "SEC-DRF-04",
    "Draft Core",
    "draft",
    [C("draftCoreFlag", 1, "Win a premiership with 12 players you drafted in the 23")],
    ["The draft board is framed in the rooms.", "Twelve of your own draftees in a premiership side."],
    { boost: { key: "reputation", pct: 5, text: "Academy reputation" } }
  ),
  S(
    "SEC-DRF-05",
    "Position Flip",
    "draft",
    [C("positionFlip", 1, `A drafted player reaches ${SECRET_RULES.elite} overall having learned a position he wasn’t drafted for`)],
    ["A forward in the backline, and nobody can get past.", "An Elite player in a position he learned at your club."],
    { boost: { key: "positionXp", pct: 10, text: "Position-learning mastery" } }
  ),
  S(
    "SEC-DRF-06",
    "Breakout",
    "draft",
    [C("breakout", 1, `A player drafted after the first round reaches ${SECRET_RULES.breakout} overall (engine scale)`)],
    ["Nobody saw it coming.", "A late draftee playing like a superstar."],
    { item: "legendary" }
  ),
  S(
    "SEC-DRF-07",
    "Three From One Draft",
    "draft",
    [C("threeFromOneDraft", 1, "Three players from one draft class reach 100 club games")],
    ["A class photo hangs in the corridor.", "Three from the same draft, 100 games each."],
    { record: "Golden Class history" }
  ),
  S(
    "SEC-DRF-08",
    "Legacy Bloodline",
    "draft",
    [C("legacyElite", 1, `A Legacy Prospect reaches ${SECRET_RULES.elite} overall`)],
    ["The family name is back on the board.", "A Legacy Prospect who became Elite."],
    { boost: { key: "legacy", pct: 10, text: "Legacy Development prestige" } }
  ),
  // --- Club -------------------------------------------------------------------------------------------------------------
  S(
    "SEC-CLB-01",
    "Legends Wing",
    "club",
    [C("hallMembers", 5, "5 players in the Hall of Fame"), C("premierships", 5, "5 premierships")],
    ["The Hall of Fame is running out of wall.", "Five legends and five flags."],
    { facility: "F34" }
  ),
  S(
    "SEC-CLB-02",
    "Divine Pavilion",
    "club",
    [REC("GOD1", "Bolt"), REC("GOD2", "Jinx"), REC("GOD3", "Zip"), REC("GOD4", "Kaching")],
    ["Four strange footprints by the oval gate.", "Four gods want a place of their own."],
    { facility: "F35" },
    1
  ),
  S(
    "SEC-CLB-03",
    "Home Fortress",
    "club",
    [C("fullHouses", 1, "Fill the Main Oval to its normal capacity"), C("homeStreak", 20, "Win 20 home matches in a row")],
    ["The turnstiles are wearing out.", "A full house and twenty home wins in a row."],
    { unlock: "Home-ground prestige skin" }
  ),
  S(
    "SEC-CLB-04",
    "Complete Club",
    "club",
    [C("facilitiesL3", 33, "All 33 normal facilities at level 3"), C("researchDone", 36, "All 36 research done")],
    ["There’s nothing left to build.", "Every facility at level 3 and every research done."],
    { record: "Club Excellence" }
  ),
  S(
    "SEC-CLB-05",
    "Member Army",
    "club",
    [C("maxMemberSeasons", 3, "3 seasons in a row at the top membership tier of your league")],
    ["The members’ queue goes round the block.", "Three years at the top membership tier."],
    { boost: { key: "fans", pct: 20, text: "Fan item reward multiplier" } }
  ),
  S(
    "SEC-CLB-06",
    "Five-Star Plans",
    "club",
    [C("plans5", 8, "5-star mastery on all 8 game plans")],
    ["The whiteboard has every plan on it, starred.", "Five stars on all eight plans."],
    { unlock: "Adaptive Football prestige trait" }
  ),
  // --- Rivals and sponsors ----------------------------------------------------------------------------------------------
  S(
    "SEC-RIV-01",
    "Eclipse Football Club",
    "rival",
    [C("finalsWinsVs:RV05", 2, "Beat RV05 twice in finals"), C("finalsWinsVs:RV06", 2, "Beat RV06 twice in finals"), C("finalsWinsVs:RV07", 2, "Beat RV07 twice in finals"), C("rankS", 1, "Club Rank S (the club’s prestige)"), C("secretsFound", 35, "Discover 35 secrets")],
    ["A club with no ground and no colours sent you a fixture.", "Eclipse plays only those who’ve beaten the Premier powers."],
    { rival: "RV08" }
  ),
  S(
    "SEC-RIV-02",
    "Derby Heat",
    "rival",
    [C("derbyStreak", 5, "Beat your first rival (RV01) five times in a row")],
    ["The local pub has your colours on the wall now.", "Five derby wins in a row."],
    { boost: { key: "derbyCrowd", pct: 10, text: "Derby history + crowd boost" } }
  ),
  S(
    "SEC-RIV-03",
    "Finals Nemesis",
    "rival",
    [C("gfNemesis", 1, "Meet the same club in 3 Grand Finals, 1–1 before the third")],
    ["Them again.", "The third Grand Final against the same club, one each."],
    { unlock: "Special rivalry final event" }
  ),
  S(
    "SEC-SPN-01",
    "Legacy Athletic",
    "sponsor",
    [C("homeGrownPremier", 1, "Win the Premier flag (C05) with 8 players you drafted in the 23"), C("sponsorGoalsAccount", 20, "Meet 20 sponsor goals (account)")],
    ["A sponsor that only backs clubs that grow their own.", "Your own draftees, a Premier flag, and sponsors who trust you."],
    { sponsor: "SP09" }
  ),
  S(
    "SEC-SPN-02",
    "Pantheon Sports",
    "sponsor",
    [C("godsRecruited", 4, "Four Works Gods recruited"), C("sponsorDone:SP09", 1, "Meet a Legacy Athletic goal")],
    ["A sponsor that signs gods.", "Four gods and Legacy Athletic’s trust."],
    { sponsor: "SP10" }
  ),
  // --- History ----------------------------------------------------------------------------------------------------------
  S(
    "SEC-HIS-01",
    "One Club Champion",
    "history",
    [C("oneClubChampion", 1, "One player (not a God) spends 18 years at your club and plays 250 games")],
    ["He’s been here longer than the grandstand.", "Eighteen years and 250 games, one club."],
    { unlock: "One Club Heart signature" }
  ),
  S(
    "SEC-HIS-02",
    "Captain Forever",
    "history",
    [C("captainForever", 1, "The same captain through 3 promotions and a Premier flag")],
    ["The armband has never changed hands.", "One captain from the bush to the Premier flag."],
    { unlock: "Captain Courageous evolution" }
  ),
  S(
    "SEC-HIS-03",
    "From Paddock to Premier",
    "history",
    [C("bestTier", 5, "Reach the Premier Australian League (L5) with the club you founded")],
    ["The old paddock is a stadium now.", "From the Country League to the Premier League."],
    { unlock: "Heritage club cosmetic" }
  ),
  S(
    "SEC-HIS-04",
    "Player to Coach",
    "history",
    [C("legendMentor", 1, "A 200-game Hall of Famer comes back to coach (the line mentor)")],
    ["A legend was seen at training with a whistle.", "A 200-game Hall of Famer back as a coach."],
    { boost: { key: "mentor", pct: 2, text: "Legend Mentor bonus" } }
  ),
  S(
    "SEC-HIS-05",
    "Twenty-Five Years",
    "history",
    [C("yearsDone", 25, "Finish Year 25"), C("solvent", 1, "With cash in the bank"), C("premierFlags", 1, "A Premier flag"), C("hallMembers", 4, "4 Hall of Famers")],
    ["A quarter of a century.", "Twenty-five years, solvent, a Premier flag and four legends."],
    { tokens: 3, record: "Ending grade bonus" }
  ),
  // --- CEO Banx ---------------------------------------------------------------------------------------------------------
  S(
    "SEC-BANX-01",
    "CEO Banx",
    "ceo",
    [C("bestTier", 5, "Reach the Premier Australian League"), C("solvent", 1, "Positive cash"), C("sponsorGoalsAccount", 25, "25 sponsor goals (account)"), C("facLevel:F29", 3, "Sponsor Lounge at level 3"), C("facLevel:F33", 1, "Hall of Fame built"), C("noEmergency", 1, "No Emergency Credit")],
    ["A sharp-suited figure watched from the Sponsor Lounge.", "The CEO only backs a Premier club with its books in order."],
    { ceo: "BANX" }
  ),
  // --- Works Gods (they arrive with Milestone 27) -----------------------------------------------------------------------
  S(
    "SEC-GOD-01",
    "Bolt — God of Tinkering",
    "god",
    [NG(1), C("researchDone", 36, "All 36 research done"), C("facilitiesL3Range:F13-F26", 14, "Training and medical facilities F13–F26 at level 3"), C("cupNoSerious:C08", 1, "Win the C08 cup without a serious injury")],
    ["Someone fixed the scoreboard overnight and left a brass cog.", "Brass cogs in the gym, the physio room and the Ruck Pit."],
    { god: "GOD1" },
    1
  ),
  S(
    "SEC-GOD-02",
    "Jinx — God of Luck",
    "god",
    [NG(1), C("closeWins", 5, "Win 5 matches by 6 points or fewer"), C("finalOnePoint", 1, "Win a final by 1 point"), C("secretPlayers", 1, "Recruit a Secret player")],
    ["A cat sat on the goal post during the close one.", "The cat winked when the ball hit the post and went through."],
    { god: "GOD2" },
    1
  ),
  S(
    "SEC-GOD-03",
    "Zip — God of Speed",
    "god",
    [NG(1), C("planWins:GP06", 10, "Win 10 matches with Running Side"), C("eliteRunners", 3, "3 players with an Elite running ability"), C("planStars:GP06", 5, "5-star Running Side mastery")],
    ["A golden streak lapped the oval before the warm-up finished.", "Something faster than your wingers is watching."],
    { god: "GOD3" },
    1
  ),
  S(
    "SEC-GOD-04",
    "Kaching — God of Fortune",
    "god",
    [NG(1), C("profitAtCap", 1, "A profitable season at 95%+ of the salary cap"), C("sponsorGoalsAccount", 30, "30 sponsor goals (account)"), C("maxMemberSeasons", 1, "The top membership tier of your league")],
    ["Gold coins in the canteen till that nobody put there.", "The money god loves a full cap and a profit."],
    { god: "GOD4" },
    1
  ),
  S(
    "SEC-GOD-05",
    "Havoc — God of Chaos",
    "god",
    [NG(2), REC("GOD1", "Bolt"), REC("GOD2", "Jinx"), REC("GOD3", "Zip"), REC("GOD4", "Kaching"), C("facLevel:F35", 1, "Divine Pavilion built"), C("beatEclipse", 1, "Beat Eclipse FC"), C("cup:C12", 1, "Win the Pantheon Cup (C12)")],
    ["The four gods won’t talk about the fifth.", "Chaos comes last, after the other four."],
    { god: "GOD5" },
    2
  ),
  // --- New Game+ --------------------------------------------------------------------------------------------------------
  S(
    "SEC-NGP-01",
    "Back to the Bush",
    "ngplus",
    [NG(1), C("bushFlag", 1, "Win the Country flag (C01) with only players who joined in the Country League")],
    ["The old paddock remembers.", "A Country flag with players who came up the hard way."],
    { tokens: 2, unlock: "Heritage guernsey" },
    1
  ),
  S(
    "SEC-NGP-02",
    "Legacy Captain",
    "ngplus",
    [NG(1), C("legacyCaptainCup:C08", 1, "Win the C08 cup with a Legacy player as captain")],
    ["The armband fits the family.", "A Legacy player captains a cup winner."],
    { unlock: "Legacy Captain signature" },
    1
  ),
  S(
    "SEC-NGP-03",
    "Perfect Dynasty",
    "ngplus",
    [NG(2), C("facilitiesL3", 33, "All 33 normal facilities at level 3"), C("researchDone", 36, "All 36 research done"), C("secretsFound", 50, "Discover 50 secrets"), C("premierBackToBack", 1, "Back-to-back Premier flags")],
    ["Everything, all at once.", "Every facility, every research, fifty secrets and two Premier flags in a row."],
    { tokens: 4, unlock: "Prestige club complex cosmetic" },
    2
  ),
  S(
    "SEC-NGP-04",
    "Immortal Club",
    "ngplus",
    [NG(3), C("cup:C12", 1, "Win the Pantheon Cup (C12)"), C("godsRecruited", 5, "All five Works Gods recruited"), C("ceoPresent", 1, "CEO Banx at the club"), C("secretsFound", 65, "Discover every other secret")],
    ["The last secret.", "Everything else first."],
    { ending: "True FOOTYWORKS ending" },
    3
  )
];
const secretById = (id) => SECRETS.find((s) => s.id === id) ?? null;
const REWARD_KINDS = {
  player: { live: true, text: (r) => `${r.player} can be recruited (Named players)` },
  sponsor: { live: true, text: (r) => `${r.sponsor} offers a deal (Sponsors)` },
  rival: { live: true, text: (r) => `${r.rival} Eclipse FC appears` },
  facility: { live: true, text: (r) => `${r.facility} can be built` },
  award: { live: true, text: () => "the Dynasty Honour (and again with each three-peat)" },
  // Milestone 28
  item: { live: true, text: (r) => `${/^[aeiou]/i.test(r.item) ? "an" : "a"} ${r.item[0].toUpperCase()}${r.item.slice(1)} item` },
  tokens: { live: true, text: (r) => `${r.tokens} Prestige Tokens` },
  // Milestone 28 (spent in a later update)
  boost: { live: false, text: (r) => r.boost.text, later: "the Secret rewards pass" },
  unlock: { live: false, text: (r) => r.unlock, later: "the Secret rewards pass" },
  record: { live: true, text: (r) => `${r.record} (club record)` },
  clue: { live: true, text: (r) => `a clue to ${r.clue}` },
  god: { live: true, text: (r) => `${godById(r.god)?.name ?? r.god}, ${godById(r.god)?.title ?? "a Works God"}, arrives` },
  // Milestone 27
  ceo: { live: true, text: () => "CEO Banx joins the club as president" },
  // Milestone 27
  ending: { live: true, text: (r) => r.ending }
  // Milestone 28
};
const SECRETS_TEXT = {
  title: "Secrets",
  help: "There are 66 secrets. Each one starts as a rumour: when you get about a third of the way there, a clue appears here, and a clearer one at two thirds. Once found, the exact recipe shows for good, for every club you coach. Some need New Game+ or the Works Gods."
};
export {
  REWARD_KINDS,
  SECRETS,
  SECRETS_TEXT,
  SECRET_RULES,
  secretById
};
