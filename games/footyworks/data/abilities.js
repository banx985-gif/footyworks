const TIERS = ["standard", "rare", "elite", "legendary", "secret"];
const TIER_NAMES = { standard: "Standard", rare: "Rare", elite: "Elite", legendary: "Legendary", secret: "Secret" };
const TIER_STRENGTH = { standard: 0.06, rare: 0.1, elite: 0.16, legendary: 0.22, secret: 0.26 };
const ROWS = [
  ["AB01", "Clean Kick", "standard", "kick", "kick error under light pressure −8%", { calmErr: 0.92 }],
  ["AB02", "First Hands", "standard", "hands", "ground-ball pickup / handball release +8%", { ground: 1.08, handErr: 0.92 }],
  ["AB03", "Closing Fist", "standard", "contest", "spoil timing window +8%", { spoil: 1.08 }],
  ["AB04", "Two-Way Runner", "standard", "athletic", "transition stamina cost −8%", { fatigue: 0.92 }],
  ["AB05", "Goal Sneak", "standard", "kick", "snap accuracy +8%", { snapSd: 0.92 }],
  ["AB06", "Body First", "standard", "contest", "body-position contest +8%", { mark: 3 }],
  ["AB07", "Quick Exit", "standard", "iq", "defensive rebound decision speed +8%", { defKick: 0.92 }],
  ["AB08", "Tap Down", "standard", "contest", "basic hit-out accuracy +8%", { ruck: 3 }],
  ["AB09", "Lead Up", "standard", "athletic", "lead timing +8%", { lead: 3 }],
  ["AB10", "Calm Ball", "standard", "iq", "pressure disposal penalty −8%", { pressErr: 0.92 }],
  ["AB11", "Spoil King", "rare", "contest", "spoil success +12%", { spoil: 1.12 }],
  ["AB12", "Intercept Read", "rare", "iq", "intercept positioning +12%", { intercept: 5 }],
  ["AB13", "Laser Exit", "rare", "kick", "kick efficiency from defensive half +12%", { defKick: 0.88 }],
  ["AB14", "Clearance Nose", "rare", "iq", "clearance positioning +12%", { ground: 1.12 }],
  ["AB15", "Long Runner", "rare", "athletic", "sprint / fatigue efficiency +12%", { fatigue: 0.88 }],
  ["AB16", "Centre Tap", "rare", "contest", "centre hit-out to advantage +12%", { centre: 5 }],
  ["AB17", "Snap Sense", "rare", "kick", "running / snap goal accuracy +12%", { snapSd: 0.88 }],
  ["AB18", "Strong Lead", "rare", "athletic", "lead mark success +12%", { lead: 5 }],
  ["AB19", "Hard Ball", "rare", "hands", "contested possession +12%", { ground: 1.12 }],
  ["AB20", "Set Shot", "rare", "kick", "set-shot pressure penalty −15%", { setSd: 0.85 }],
  ["AB21", "Lockdown", "elite", "contest", "direct opponent output −8% when matched", { oppMark: 3 }],
  ["AB22", "Rebound Engine", "elite", "athletic", "chain speed +10% after intercept", { chain: 0.9 }],
  ["AB23", "Clearance Beast", "elite", "hands", "stoppage win contribution +15%", { ground: 1.15, centre: 2 }],
  ["AB24", "Running Machine", "elite", "athletic", "fatigue drain −15%", { fatigue: 0.85 }],
  ["AB25", "Ruck Monster", "elite", "contest", "ruck contests +15%", { ruck: 6 }],
  ["AB26", "Everywhere", "elite", "iq", "secondary-position penalty halved", { everywhere: 0.5 }],
  ["AB27", "Electric Pocket", "elite", "kick", "crumb / snap actions +15%", { snapSd: 0.85, ground: 1.08 }],
  ["AB28", "Clunk Everything", "elite", "contest", "contested marking +15%", { mark: 6 }],
  ["AB29", "Captain Courageous", "elite", "iq", "nearby morale / composure floor +5", { team: { composure: 0.95 } }],
  ["AB30", "Big Game Player", "elite", "kick", "effective stats +5% in finals", { finals: 5 }],
  ["AB31", "Iron Curtain", "legendary", "contest", "key-opponent marking / contest −12%", { oppMark: 5, spoil: 1.06 }],
  ["AB32", "Golden Rebound", "legendary", "kick", "first rebound chain each quarter gets +12% execution", { rebound1: 0.88 }],
  ["AB33", "Midfield Maestro", "legendary", "iq", "team clearance IQ +6% while on field", { team: { clearance: 0.03 } }],
  ["AB34", "Sky King", "legendary", "contest", "marking / ruck reach +12%", { mark: 5, ruck: 5 }],
  ["AB35", "Ice Cold Set Shot", "legendary", "kick", "set-shot pressure penalty capped at 4%", { setSd: 0.8 }],
  ["AB36", "Nothing Past", "secret", "contest", "first defensive contest loss each quarter rerolls once", { reroll: 1 }],
  ["AB37", "Slingshot", "secret", "athletic", "after intercept, running / kick speed +15% for chain", { chain: 0.85, intercept: 2 }],
  ["AB38", "Fourth Quarter Freak", "secret", "athletic", "effective ATH / IQ +12% in final quarter", { q4: 12 }],
  ["AB39", "Tap God", "secret", "contest", "one centre hit-out per quarter becomes to-advantage if physically reachable", { tapGod: 1 }],
  ["AB40", "Impossible Goal", "secret", "kick", "perfectly timed difficult shot gains +15% goal-conversion ceiling", { hardShot: 0.85 }]
];
const ABILITIES = ROWS.map(([id, name, tier, stat, effect, fx]) => ({ id, name, tier, stat, effect, fx }));
const abilityById = (id) => ABILITIES.find((a) => a.id === id) ?? null;
const EVOLUTIONS = [
  ["AB01", "AB20", "AB30"],
  // Clean Kick → Set Shot → Big Game Player
  ["AB02", "AB19", "AB23"],
  // First Hands → Hard Ball → Clearance Beast
  ["AB03", "AB11", "AB21"],
  // Closing Fist → Spoil King → Lockdown
  ["AB04", "AB15", "AB24"],
  // Two-Way Runner → Long Runner → Running Machine
  ["AB05", "AB17", "AB27"],
  // Goal Sneak → Snap Sense → Electric Pocket
  ["AB06", "AB12", "AB28"],
  // Body First → Intercept Read → Clunk Everything
  ["AB07", "AB13", "AB22"],
  // Quick Exit → Laser Exit → Rebound Engine
  ["AB08", "AB16", "AB25"],
  // Tap Down → Centre Tap → Ruck Monster
  ["AB09", "AB18", "AB26"],
  // Lead Up → Strong Lead → Everywhere
  ["AB10", "AB14", "AB29"]
  // Calm Ball → Clearance Nose → Captain Courageous
];
const ABILITY_RULES = {
  learnedMax: 2,
  innateChance: 0.3,
  // a new player's chance of an innate trait (Standard; a Rare one a fifth of the time)
  innateRare: 0.2,
  teachCost: 8e3,
  // Credits × the league tier, to teach a Standard ability
  teachPerYear: 3,
  // the club's teaching sessions each year (+1 per support staff coach, see staff)
  teachStat: 50,
  // the ability's stat must be at least this to learn it
  evolve: { rare: { games: 40, stat: 65 }, elite: { games: 80, stat: 75 } },
  // club games since learning, and the stat
  // the innate trait a line leans to (draws from these Standards first)
  lineLeans: { def: ["AB03", "AB06", "AB07", "AB10"], mid: ["AB02", "AB04", "AB10", "AB01"], fwd: ["AB05", "AB09", "AB01", "AB06"], ruck: ["AB08", "AB06", "AB02"] }
};
const TRAIT_ABILITY = {
  "Strong Hands": "AB28",
  "Exit Kick": "AB13",
  "General Down Back": "AB12",
  "Run and Carry": "AB15",
  "Closing Speed": "AB15",
  "Switch Kick": "AB13",
  "Overlap Run": "AB04",
  Interceptor: "AB12",
  "Clean Hands": "AB02",
  "Big Reach": "AB08",
  "Plug a Hole": "AB26",
  "Pack Mark": "AB28",
  "Body Work": "AB06",
  "Ground Ball": "AB19"
};
export {
  ABILITIES,
  ABILITY_RULES,
  EVOLUTIONS,
  TIERS,
  TIER_NAMES,
  TIER_STRENGTH,
  TRAIT_ABILITY,
  abilityById
};
