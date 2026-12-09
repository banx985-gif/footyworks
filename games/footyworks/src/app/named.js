import { THEME } from "../../../../core/Theme.js";
import { GROUPS } from "../../data/setup.js";
import { namedRows } from "../systems/named.js";
import { faceOf } from "../../data/art.js";
const C = THEME.color;
const SHORT = { yours: () => "Yours", elsewhere: () => "Elsewhere", pool: (r) => r.n.age <= 20 ? "In the draft" : "Free agent", gone: () => "Gone", later: () => "Not yet", locked: () => "Locked" };
const COLOUR = { yours: C.good, elsewhere: C.actionDark, pool: C.progress, gone: C.textMuted, later: C.textMuted, locked: C.textMuted };
function createNamed({ run, dialog = null }) {
  const data = () => run()?.data ?? null;
  const say = (title, body) => dialog?.show({ title, body, buttons: [{ id: "ok", label: "OK" }] });
  function menu() {
    const d = data();
    if (!d) return { title: "Named players", std: "named", sections: [] };
    const rows = namedRows(d);
    const mine = rows.filter((r) => r.state === "yours").length;
    const pool = rows.filter((r) => r.state === "pool").length;
    return {
      title: "Named players",
      subtitle: `${mine} of 50 yours · ${pool} in this year's pools`,
      art: "ui_footy_13",
      std: "named",
      help: dialog ? () => say("Named players", "Fifty named players, ten in each role group. They join the draft (20 and under) or the free agents (older) once your club has earned them: the first year, a league reached, a Grand Final, or Club Rank and a club record. Once any club recruits one, they are gone from the pools. Legendary and Secret players are found through secrets.") : null,
      tabs: Object.values(GROUPS).map((g) => ({
        id: g.id,
        label: g.short,
        sections: [
          { lines: [{ text: g.name, color: C.textMuted }] },
          {
            columns: 1,
            buttons: rows.filter((r) => r.n.group === g.id).map((r) => {
              const hidden = r.state === "locked";
              return {
                id: `named:${r.n.id}`,
                label: `${r.n.name} · ${r.tier.label} · ${r.n.position}`,
                sub: `${r.n.trait} · ${r.line}`,
                cost: SHORT[r.state](r),
                icon: hidden ? null : r.n.art,
                iconCrop: hidden ? null : faceOf(r.n.art),
                accent: r.state === "yours" ? C.good : COLOUR[r.state] === C.progress ? C.progress : void 0,
                onTap: () => !hidden && dialog?.show({ title: r.n.name, body: `${r.tier.label} · ${r.n.position} · age ${r.n.age}
${r.n.trait}
${r.line}`, art: r.n.art, buttons: [{ id: "ok", label: "OK" }] })
              };
            })
          }
        ]
      }))
    };
  }
  return { menu };
}
export {
  createNamed
};
