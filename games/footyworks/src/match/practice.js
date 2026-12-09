import { clubById } from "../../data/leagues.js";
import { colourById } from "../../data/setup.js";
import { seasonOf, nextMatch } from "../systems/season.js";
import { listOf, selectionOf, validate, autoPick, sideFrom } from "../systems/squad.js";
import { clubSideOf } from "../systems/clubs.js";
import { abilitiesOf, abilityFx } from "../systems/abilities.js";
import { clubStrength } from "../systems/clubs.js";
function practiceSides(data, n = 1, { opponent = null, title = null } = {}) {
  const season = seasonOf(data);
  const next = nextMatch(season, data.date.day);
  const oppId = opponent ?? (next?.kind === "round" ? next.opponent : season.clubs.find((c) => c !== "YOU"));
  const opp = clubById(oppId);
  const mine = data.club;
  const hex = (id, alt) => colourById(id)?.hex ?? alt;
  const seed = `${data.seed}:practice:${n}`;
  const list = listOf(data);
  let sel = selectionOf(data);
  if (!validate(list, sel).ok) sel = autoPick(list);
  const home = sideFrom(list, sel, { id: "YOU", name: mine.name, year: data.date.year, colours: [hex(mine.colours.primary, "#1F2E5C"), hex(mine.colours.secondary, "#E8B526")] });
  const away = clubSideOf(data, opp.id);
  for (const p of [...home.players, ...home.bench]) {
    const src = list.find((x) => x.id === p.id);
    if (src) {
      abilitiesOf(data, src);
      p.abx = abilityFx(src);
    }
  }
  return { sides: [home, away], seed, title: title ?? `Practice match v ${opp.name}` };
}
function leagueSides(data) {
  const p = data.pending;
  if (!p) return null;
  const o = practiceSides(data, 1, { opponent: p.opponent, title: `${p.name} ${p.home ? "v" : "at"} ${clubById(p.opponent)?.name ?? p.opponent}` });
  if (p.kind === "finals") o.sides[0].finals = true;
  return { ...o, seed: `${data.seed}:${data.date.year}:${p.kind}:${p.round ?? p.week}`, league: true };
}
export {
  clubStrength,
  leagueSides,
  practiceSides
};
