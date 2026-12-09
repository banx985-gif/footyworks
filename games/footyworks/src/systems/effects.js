import { facPct } from "./facilities.js";
import { resPct } from "./research.js";
import { sponsorById } from "../../data/sponsors.js";
import { godPct } from "./gods.js";
const perkPct = (data, key) => (data?.sponsors?.signed ?? []).reduce((t, d) => {
  const p = sponsorById(d.id)?.perk;
  return t + (p && p.key === key ? p.value : 0);
}, 0);
const boostPct = (data, key) => facPct(data, key) + resPct(data, key) + perkPct(data, key) + godPct(data, key);
const boostMult = (data, key) => 1 + boostPct(data, key) / 100;
export {
  boostMult,
  boostPct,
  perkPct
};
