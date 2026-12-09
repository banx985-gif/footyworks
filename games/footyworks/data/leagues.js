const LEAGUES = [
  { id: "L1", key: "country", short: "Country", name: "Country League", tier: 1 },
  { id: "L2", key: "regional", short: "Regional", name: "Regional League", tier: 2 },
  { id: "L3", key: "state", short: "State", name: "State League", tier: 3 },
  { id: "L4", key: "national", short: "National", name: "National Championship", tier: 4 },
  { id: "L5", key: "premier", short: "Premier", name: "Premier Australian League", tier: 5 }
];
const CLUB_COLOUR_HEX = {
  navy: "#1F2E5C",
  gold: "#E8B526",
  rust: "#B5532A",
  cream: "#F2E6C8",
  forest: "#2E5E3A",
  white: "#F7F7F2",
  sand: "#D9C08A",
  charcoal: "#3A3D42",
  teal: "#1E8C8C",
  maroon: "#7A1F33",
  silver: "#B9BEC4",
  green: "#2F8F46",
  orange: "#EE7B22",
  copper: "#B86B3A",
  blue: "#2E6FD0",
  aqua: "#2DB8C8",
  black: "#1B1B1D",
  red: "#D23A33",
  brown: "#6E4A2D",
  sky: "#7EC4EC",
  coral: "#F07A63",
  "dark green": "#1F4A2C",
  tan: "#C9A47A",
  slate: "#5F6F7D",
  yellow: "#F4D23A",
  purple: "#6B3FA0",
  steel: "#6F8496",
  plum: "#7D3A6B",
  "royal blue": "#2747B5",
  ochre: "#C98A2A"
};
const club = (id, name, home, colours, identity) => {
  const [a, b] = colours.split("/");
  return { id, name, home, colours: [a, b], hex: [CLUB_COLOUR_HEX[a], CLUB_COLOUR_HEX[b]], identity, league: `L${"CRSNP".indexOf(id[0]) + 1}` };
};
const CLUBS = [
  club("CL01", "Wattle Creek Wombats", "Wattle Creek", "navy/gold", "balanced"),
  club("CL02", "Redgum Roos", "Redgum", "rust/cream", "contested"),
  club("CL03", "Ironbark Owls", "Ironbark", "forest/white", "defensive"),
  club("CL04", "Saltbush Dingoes", "Saltbush", "sand/charcoal", "running"),
  club("CL05", "Murray Flats Pelicans", "Murray Flats", "teal/cream", "wide"),
  club("CL06", "Granite Ridge Rams", "Granite Ridge", "maroon/silver", "physical"),
  club("CL07", "Karri Vale Kookas", "Karri Vale", "green/orange", "fast"),
  club("CL08", "Copper Plains Emus", "Copper Plains", "copper/blue", "direct"),
  club("RL01", "South Coast Sharks", "South Coast", "aqua/black", "pressure"),
  club("RL02", "Riverland Foxes", "Riverland", "red/gold", "counter"),
  club("RL03", "Wheatbelt Hawks", "Wheatbelt", "brown/sky", "aerial"),
  club("RL04", "Goldfields Miners", "Goldfields", "gold/charcoal", "contested"),
  club("RL05", "Highland Stags", "Highland", "green/silver", "defensive"),
  club("RL06", "Coral Coast Rays", "Coral Coast", "coral/navy", "speed"),
  club("RL07", "Capital District Crows", "Capital District", "black/blue", "smart"),
  club("RL08", "Forest Country Bears", "Forest Country", "dark green/tan", "power"),
  club("SL01", "Westport Waves", "Westport", "blue/white", "rebound"),
  club("SL02", "Southern Cross Suns", "Southern Cross", "orange/navy", "running"),
  club("SL03", "North Harbour Seals", "North Harbour", "slate/aqua", "defensive"),
  club("SL04", "Central City Sparks", "Central City", "yellow/black", "speed"),
  club("SL05", "Eastgate Bulls", "Eastgate", "red/cream", "physical"),
  club("SL06", "Bayside Gulls", "Bayside", "sky/charcoal", "wide"),
  club("SL07", "Hilltown Wolves", "Hilltown", "purple/silver", "pressure"),
  club("SL08", "Lakeside Swans", "Lakeside", "white/blue", "possession"),
  club("NC01", "Swan Metro Steel", "Swan Metro", "steel/blue", "contested"),
  club("NC02", "Harbour City Mariners", "Harbour City", "navy/aqua", "balanced"),
  club("NC03", "Sunstate Fire", "Sunstate", "red/yellow", "attack"),
  club("NC04", "Southern Metro Saints", "Southern Metro", "white/plum", "defensive"),
  club("NC05", "Top End Crocs", "Top End", "green/gold", "physical"),
  club("NC06", "Island State Devils", "Island State", "black/red", "pressure"),
  club("NC07", "Capital Territory Comets", "Capital Territory", "blue/silver", "speed"),
  club("NC08", "River City Engines", "River City", "orange/charcoal", "running"),
  club("PL01", "Ironhaven Forge", "Ironhaven", "charcoal/orange", "contested"),
  club("PL02", "Harbour Kings", "Harbour", "royal blue/gold", "balanced"),
  club("PL03", "Southern Forge", "Southern", "red/black", "pressure"),
  club("PL04", "Capital Comets", "Capital", "silver/navy", "speed"),
  club("PL05", "Sun Coast Cyclones", "Sun Coast", "teal/yellow", "running"),
  club("PL06", "Red Centre Storm", "Red Centre", "ochre/black", "physical"),
  club("PL07", "Western Outriders", "Western", "purple/gold", "rebound"),
  club("PL08", "Northern Breakers", "Northern", "aqua/red", "attack")
];
const clubById = (id) => CLUBS.find((c) => c.id === id) ?? null;
const leagueById = (id) => LEAGUES.find((l) => l.id === id || l.key === id) ?? null;
const clubsInLeague = (id) => CLUBS.filter((c) => c.league === id);
const shortName = (name) => String(name).trim().split(/\s+/).slice(-1)[0];
const STANDS_ASIDE = { L1: "CL08", L2: "RL08", L3: "SL08", L4: "NC08", L5: "PL08" };
const PLAYER = "YOU";
function opponentsIn(leagueId) {
  return clubsInLeague(leagueId).filter((c) => c.id !== STANDS_ASIDE[leagueId]).map((c) => c.id);
}
export {
  CLUBS,
  CLUB_COLOUR_HEX,
  LEAGUES,
  PLAYER,
  STANDS_ASIDE,
  clubById,
  clubsInLeague,
  leagueById,
  opponentsIn,
  shortName
};
