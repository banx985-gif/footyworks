const NAME_MAX = { club: 26, coach: 20 };
const GROUPS = {
  KD: { id: "KD", name: "Key Defender", short: "KD", colour: "#2F5D9E" },
  RD: { id: "RD", name: "Rebounding Defender", short: "RD", colour: "#1597BF" },
  MF: { id: "MF", name: "Midfielder", short: "MF", colour: "#2E8B57" },
  RU: { id: "RU", name: "Ruck & Utility", short: "RU", colour: "#7650C4" },
  FW: { id: "FW", name: "Forward", short: "FW", colour: "#C8402F" }
};
const FOUNDERS = [
  { id: "KD01", name: "Tom Weller", group: "KD", trait: "Closing Fist", perk: { name: "Founder: Key Defence", text: "+5% Key Defender development; +3% defensive-line familiarity.", effects: [{ key: "devPct", group: "KD", value: 5, live: false }, { key: "familiarityPct", line: "defence", value: 3, live: false }] } },
  { id: "RD01", name: "Bailey Shore", group: "RD", trait: "Quick Exit", perk: { name: "Founder: Rebound", text: "+5% Rebound development; +3% transition familiarity.", effects: [{ key: "devPct", group: "RD", value: 5, live: false }, { key: "familiarityPct", line: "transition", value: 3, live: false }] } },
  { id: "MF01", name: "Noah Banks", group: "MF", trait: "First Hands", perk: { name: "Founder: Midfield", text: "+5% midfield development; +3% stoppage familiarity.", effects: [{ key: "devPct", group: "MF", value: 5, live: false }, { key: "familiarityPct", line: "stoppage", value: 3, live: false }] } },
  { id: "RU01", name: "Ben Tallis", group: "RU", trait: "Tap Down", perk: { name: "Founder: Ruck", text: "+5% ruck/utility development; +3% centre-bounce familiarity.", effects: [{ key: "devPct", group: "RU", value: 5, live: false }, { key: "familiarityPct", line: "centreBounce", value: 3, live: false }] } },
  { id: "FW01", name: "Leo Grant", group: "FW", trait: "Goal Sneak", perk: { name: "Founder: Forward Line", text: "+5% forward development; +3% forward-line familiarity.", effects: [{ key: "devPct", group: "FW", value: 5, live: false }, { key: "familiarityPct", line: "forward", value: 3, live: false }] } }
].map((f) => ({ ...f, art: `player_portrait_${f.id.toLowerCase()}`, portrait: `assets/img_opt/players/player_portrait_${f.id.toLowerCase()}.webp` }));
const founderById = (id) => FOUNDERS.find((f) => f.id === id) ?? null;
const FOUNDER_FLAG = "founder";
const HOME_REGIONS = [
  { id: "coast", name: "Surf Coast", line: "Sea air, sandy ovals and a southerly at three-quarter time.", towns: ["Paperbark Bay", "Banksia Point", "Gull Rock", "Cuttlefish Cove", "Saltwater Heads"] },
  { id: "wheat", name: "Wheatbelt", line: "Silos on the horizon and a crowd on the car bonnets.", towns: ["Mallee Springs", "Quandong Flat", "Silo Junction", "Gidgee Downs", "Haybale Creek"] },
  { id: "river", name: "River Flats", line: "Gum trees by the boundary and floods every other winter.", towns: ["Yarrow Bend", "Coolabah Hill", "Myall Creek", "Billabong Crossing", "Redbank Weir"] },
  { id: "high", name: "High Country", line: "Frosty mornings, steep wings and the best pies in the state.", towns: ["Snowgum Gap", "Brumby Ridge", "Alpine Flat", "Kurrajong Peak", "Tallowood"] },
  { id: "gold", name: "Goldfields", line: "Red dirt, old mines and a club that has outlived three towns.", towns: ["Nugget Hill", "Quartz Creek", "Ironstone", "Lucky Gully", "Assay Flat"] },
  { id: "north", name: "Tropic North", line: "Wet-season footy and a cyclone-proof grandstand.", towns: ["Mangrove Point", "Barra Creek", "Frangipani Beach", "Monsoon Flat", "Pandanus Bay"] },
  { id: "forest", name: "Forest Hills", line: "Tall timber, misty ovals and a woodchop at half-time.", towns: ["Jarrah Ridge", "Boronia Vale", "Lilly Pilly Glen", "Bellbird Creek", "Fernhollow"] },
  { id: "bay", name: "Bayside Suburbs", line: "Train-line rivals and a canteen that never runs out of chips.", towns: ["Pier Street", "Jetty Road", "Tram Junction", "Seawall Park", "Harbour Lane"] }
];
const regionById = (id) => HOME_REGIONS.find((r) => r.id === id) ?? HOME_REGIONS[0];
const NICKNAMES = ["Bandicoots", "Galahs", "Possums", "Quolls", "Goannas", "Numbats", "Echidnas", "Cockatoos", "Lorikeets", "Bilbies", "Drovers", "Shearers", "Rovers", "Rangers", "Diggers", "Stingers", "Thunder", "Platypus", "Kestrels", "Bluetongues"];
const CLUB_NAMES = ["Dusty Boots FC", "Back Pocket United", "Boundary Line FC", "Long Bomb Rovers", "Goal Square Rangers", "Centre Square FC", "Siren Song FC", "Wing Paddock Club", "Half Back Flankers", "Bounce Down FC"];
const NOT_AFL = /\b(adelaide|brisbane|carlton|collingwood|essendon|fremantle|geelong|gold coast|gws|greater western|hawthorn|melbourne|north melbourne|port adelaide|richmond|st kilda|sydney|west coast|western bulldogs|footscray|crows|lions|blues|magpies|bombers|dockers|cats|suns|giants|hawks|demons|kangaroos|roos|power|tigers|saints|swans|eagles|bulldogs|afl)\b/i;
const COACH_FIRST = ["Aaron", "Kylie", "Dazza", "Mel", "Robbo", "Shaz", "Jono", "Bec", "Macca", "Tash", "Stevo", "Jess", "Gaz", "Nat", "Sully", "Kirra", "Benno", "Lou", "Tez", "Ange"];
const COACH_LAST = ["Dawson", "Kelly", "Morris", "Nguyen", "Hart", "O'Brien", "Walsh", "Patel", "Cooper", "Rossi", "Fraser", "Singh", "Barker", "Lowe", "Tran", "Hughes", "McRae", "Bishop", "Jones", "Ward"];
const COLOURS = [
  { id: "white", name: "White", hex: "#F7F4EC", ink: "#2A241F" },
  { id: "black", name: "Black", hex: "#24211F", ink: "#FFFFFF" },
  { id: "navy", name: "Navy", hex: "#1E2F5E", ink: "#FFFFFF" },
  { id: "royal", name: "Royal Blue", hex: "#2459C4", ink: "#FFFFFF" },
  { id: "sky", name: "Sky Blue", hex: "#62B6E8", ink: "#1E2F5E" },
  { id: "teal", name: "Teal", hex: "#139A8E", ink: "#FFFFFF" },
  { id: "green", name: "Bottle Green", hex: "#1F7A3A", ink: "#FFFFFF" },
  { id: "gold", name: "Gold", hex: "#F2B705", ink: "#2A241F" },
  { id: "orange", name: "Orange", hex: "#F07A1E", ink: "#FFFFFF" },
  { id: "red", name: "Red", hex: "#D0312D", ink: "#FFFFFF" },
  { id: "maroon", name: "Maroon", hex: "#7A1E32", ink: "#FFFFFF" },
  { id: "purple", name: "Purple", hex: "#5B3A9E", ink: "#FFFFFF" }
];
const colourById = (id) => COLOURS.find((c) => c.id === id) ?? null;
const CREST_TEMPLATES = [
  { id: "shield", name: "Shield" },
  { id: "round", name: "Roundel" },
  { id: "diamond", name: "Diamond" },
  { id: "banner", name: "Banner" },
  { id: "hex", name: "Hexagon" },
  { id: "oval", name: "Oval" },
  { id: "heater", name: "Pointed Shield" },
  { id: "square", name: "Square Badge" }
];
const CREST_SYMBOLS = [
  { id: "ball", name: "Footy" },
  { id: "star", name: "Star" },
  { id: "sun", name: "Rising Sun" },
  { id: "wave", name: "Wave" },
  { id: "peak", name: "Mountain" },
  { id: "leaf", name: "Gum Leaf" },
  { id: "bolt", name: "Lightning" },
  { id: "cross", name: "Southern Stars" },
  { id: "chevron", name: "Chevron" },
  { id: "posts", name: "Goal Posts" }
];
const templateById = (id) => CREST_TEMPLATES.find((t) => t.id === id) ?? CREST_TEMPLATES[0];
const symbolById = (id) => CREST_SYMBOLS.find((s) => s.id === id) ?? CREST_SYMBOLS[0];
const GUERNSEY_PATTERNS = [
  ["solid", "Solid panel"],
  ["wideStripe", "Wide centre stripe"],
  ["narrowStripe", "Narrow centre stripe"],
  ["doubleVertical", "Double vertical"],
  ["sash", "Diagonal sash"],
  ["offsetSash", "Offset sash"],
  ["yoke", "Upper yoke"],
  ["shoulders", "Shoulder blocks"],
  ["sides", "Side panels"],
  ["split", "Split body"],
  ["chevron", "Chevron"],
  ["doubleChevron", "Double chevron"],
  ["lowerBand", "Lower band"],
  ["upperBand", "Upper band"],
  ["angular", "Angular panels"],
  ["hoops", "Heritage hoops"]
  // 9 Dec: Aaron's 16th pattern
].map(([look, name], i) => {
  const n = String(i + 1).padStart(2, "0");
  return { id: `gp${n}`, name, look, art: `guernsey_pattern_${n}`, src: `assets/img_opt/guernseys/guernsey_pattern_${n}.webp` };
});
const patternById = (id) => GUERNSEY_PATTERNS.find((p) => p.id === id) ?? GUERNSEY_PATTERNS[0];
const PALETTES = [
  { id: "oval", name: "Oval Green", hex: "#2E8B3E", light: "#DDF1DF", dark: "#1D5A28" },
  { id: "siren", name: "Siren Red", hex: "#D0412F", light: "#FBE1DA", dark: "#8E2618" },
  { id: "southern", name: "Southern Blue", hex: "#2459C4", light: "#DDE7FA", dark: "#173B84" },
  { id: "wattle", name: "Wattle Gold", hex: "#D9A10B", light: "#FBF0D0", dark: "#7F5E05" },
  { id: "dusk", name: "Dusk Purple", hex: "#6B46B8", light: "#E8E0F7", dark: "#432A7A" },
  { id: "bay", name: "Bay Teal", hex: "#139A8E", light: "#D7F1EE", dark: "#0C6159" }
];
const paletteById = (id) => PALETTES.find((p) => p.id === id) ?? PALETTES[0];
const START = { league: "country", leagueName: "Country League", rank: "E", year: 1, round: 0 };
function validateSetup(v) {
  v.check(FOUNDERS.length === 5, "there must be five Founders");
  v.uniqueIds("founder", FOUNDERS);
  const groups = new Set(Object.keys(GROUPS));
  for (const f of FOUNDERS) {
    v.ref(`founder ${f.id}`, "group", f.group, groups);
    v.check(f.name && f.trait && f.perk?.text && f.perk.effects.every((e) => e.live === false), `founder ${f.id} needs a name, trait and perk (not live yet)`);
    v.check(f.portrait === `assets/img_opt/players/${f.art}.webp`, `founder ${f.id} portrait path`);
  }
  v.check(new Set(FOUNDERS.map((f) => f.group)).size === groups.size, "one Founder per role group");
  v.check(HOME_REGIONS.length >= 6, "six or more Home Regions");
  v.uniqueIds("region", HOME_REGIONS);
  const towns = HOME_REGIONS.flatMap((r) => r.towns);
  v.check(new Set(towns).size === towns.length, "region towns must be unique");
  const names = [...towns, ...NICKNAMES, ...CLUB_NAMES];
  for (const n of names) v.check(!NOT_AFL.test(n), `"${n}" looks like an AFL club name`);
  const shortest = Math.min(...NICKNAMES.map((n) => n.length));
  v.check(towns.every((t) => t.length + 1 + shortest <= NAME_MAX.club) && CLUB_NAMES.every((n) => n.length <= NAME_MAX.club), `random club names must fit ${NAME_MAX.club} letters`);
  const coachLongest = Math.max(...COACH_FIRST.map((n) => n.length)) + 1 + Math.max(...COACH_LAST.map((n) => n.length));
  v.check(coachLongest <= NAME_MAX.coach, `random coach names must fit ${NAME_MAX.coach} letters`);
  v.check(COLOURS.length >= 8, "eight or more club colours");
  v.uniqueIds("colour", COLOURS);
  for (const c of COLOURS) v.check(/^#[0-9A-F]{6}$/i.test(c.hex) && /^#[0-9A-F]{6}$/i.test(c.ink), `colour ${c.id} hex / ink`);
  v.uniqueIds("crest template", CREST_TEMPLATES);
  v.uniqueIds("crest symbol", CREST_SYMBOLS);
  v.check(GUERNSEY_PATTERNS.length === 16, "sixteen guernsey patterns (art list Batch 3, with heritage hoops)");
  v.uniqueIds("guernsey pattern", GUERNSEY_PATTERNS);
  v.check(PALETTES.length === 6, "six UI accent palettes");
  v.uniqueIds("palette", PALETTES);
  for (const p of PALETTES) v.check(["hex", "light", "dark"].every((k) => /^#[0-9A-F]{6}$/i.test(p[k])), `palette ${p.id} colours`);
  return v;
}
export {
  CLUB_NAMES,
  COACH_FIRST,
  COACH_LAST,
  COLOURS,
  CREST_SYMBOLS,
  CREST_TEMPLATES,
  FOUNDERS,
  FOUNDER_FLAG,
  GROUPS,
  GUERNSEY_PATTERNS,
  HOME_REGIONS,
  NAME_MAX,
  NICKNAMES,
  NOT_AFL,
  PALETTES,
  START,
  colourById,
  founderById,
  paletteById,
  patternById,
  regionById,
  symbolById,
  templateById,
  validateSetup
};
