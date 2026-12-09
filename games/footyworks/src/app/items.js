import { THEME } from "../../../../core/Theme.js";
import { itemIcon } from "../../../../core/ui/ItemArt.js";
import { ITEM_RULES, ITEM_RARITIES, ITEM_SOURCES, groupById, itemTypeById } from "../../data/items.js";
import { money } from "../../data/finance.js";
import { itemsOf, itemName, preview, give, sell, lovesText, pointsLeft, statName, tierCapOf } from "../systems/items.js";
import { listOf } from "../systems/squad.js";
const C = THEME.color;
const LIKE = { love: "loves it", dislike: "not keen" };
function createItems({ run, onSaveSoon = () => {
}, dialog = null }) {
  const data = () => run()?.data ?? null;
  const st = { pick: null, sell: null, note: null };
  const say = (title, body) => dialog?.show({ title, body, buttons: [{ id: "ok", label: "OK" }] });
  const statLine = (t) => t.stat === "weakest" ? "their weakest stat" : t.stat === "primary" ? "their best stat" : statName(t.stat);
  function pickSections(d, it) {
    const t = itemTypeById(it.type);
    const g = groupById(t.group);
    const list = listOf(d).map((p) => ({ p, pv: preview(d, it.uid, p.id) })).sort((a, b) => (b.pv.gain ?? 0) - (a.pv.gain ?? 0) || (a.p.num ?? 0) - (b.p.num ?? 0));
    return [
      {
        title: itemName(it),
        lines: [
          { text: `${g.name}: raises ${statLine(t)} by ${ITEM_RARITIES[it.rarity].gain} (×${ITEM_RULES.loveMult} if loved, ×${ITEM_RULES.dislikeMult} if not keen).`, color: C.actionDark },
          { text: `From: ${ITEM_SOURCES[it.source]?.name ?? "the club"}. Sells for ${money(ITEM_RARITIES[it.rarity].sell)}.`, color: C.textMuted }
        ]
      },
      ...st.note ? [{ lines: [{ text: st.note, color: C.actionDark }] }] : [],
      {
        title: "Give to",
        columns: 2,
        buttons: list.map(({ p, pv }) => ({
          id: `items:give:${p.id}`,
          label: `${p.name}`,
          sub: pv.ok ? `+${pv.gain} ${statName(pv.stat)} (${p[pv.stat]} → ${p[pv.stat] + pv.gain})${pv.like ? `, ${LIKE[pv.like]}` : ""}${pv.capped ? " · capped" : ""}` : pv.why,
          locked: !pv.ok,
          accent: pv.like === "love" ? C.good : void 0,
          onTap: () => {
            const r = give(d, it.uid, p.id);
            onSaveSoon();
            if (!r.ok && r.why) return say("Not now", r.why);
            st.pick = null;
            st.note = `${p.name}: +${r.gain} ${statName(r.stat)} from the ${itemName(it)}${r.like === "love" ? ". They love it!" : "."}`;
          }
        }))
      },
      {
        buttons: [
          { id: "items:back", label: "Back to the room", onTap: () => (st.pick = null, st.sell = null) },
          {
            id: "items:sell",
            label: st.sell === it.uid ? `Tap again to sell for ${money(ITEM_RARITIES[it.rarity].sell)}` : "Sell it",
            accent: st.sell === it.uid ? C.bad : void 0,
            onTap: () => {
              if (st.sell !== it.uid) return void (st.sell = it.uid);
              const v = sell(d, it.uid);
              onSaveSoon();
              st.sell = null;
              st.pick = null;
              st.note = `Sold the ${itemName(it)} for ${money(v)}.`;
            }
          }
        ],
        columns: 2
      }
    ];
  }
  function menu() {
    const d = data();
    if (!d) return { title: ITEM_RULES.storeName, std: "items", sections: [] };
    const I = itemsOf(d);
    const it = st.pick ? I.sys.get(st.pick) : null;
    if (st.pick && !it) st.pick = null;
    let sections;
    if (it) sections = pickSections(d, it);
    else {
      sections = [];
      if (st.note) sections.push({ lines: [{ text: st.note, color: C.actionDark }] });
      sections.push(
        I.count ? {
          title: `Items (${I.count} of ${I.max})`,
          columns: 2,
          buttons: I.inventory.map((x) => {
            const t = itemTypeById(x.type);
            return { id: `items:pick:${x.uid}`, icon: itemIcon(x.type, x.rarity), label: itemName(x), sub: `${groupById(t.group).name}: +${ITEM_RARITIES[x.rarity].gain} ${statLine(t)}`, onTap: () => (st.pick = x.uid, st.note = null, st.sell = null) };
          })
        } : { title: `Items (0 of ${I.max})`, lines: [{ text: "No items yet. Wins, great training weeks, fans, cup prizes and sponsors bring them.", color: C.textMuted }] }
      );
      sections.push({
        title: "How items work",
        lines: [
          { text: `An item raises one stat for good and is used up. Up to ${ITEM_RULES.periodCap} item points a player each year; no stat past ${tierCapOf(d)} in this league.`, color: C.textMuted },
          { text: "Each player loves one or two kinds of item (×1.5) and may not be keen on one (×0.5). A loved item lifts their morale too.", color: C.textMuted },
          { text: `The Boot & Gear Room holds ${ITEM_RULES.inventoryBase} items, more with each level. When it is full, new items go to the juniors.`, color: C.textMuted }
        ]
      });
      const log = (d.items?.log ?? []).slice(-5).reverse();
      if (log.length) sections.push({ title: "Lately", lines: log.map((e) => ({ text: `Year ${e.year ?? "?"}, Day ${e.day}: ${e.text}`, color: e.full ? C.bad : void 0 })) });
    }
    return {
      title: ITEM_RULES.storeName,
      subtitle: `${I.count} of ${I.max} items · tier cap ${tierCapOf(d)}`,
      art: "prop_16",
      std: "items",
      help: dialog ? () => say(ITEM_RULES.storeName, "Items are never bought: they come from wins, great training weeks, fans, cup prizes and sponsor goals. Tap an item, then a player: you see the exact gain before you give it. Players love some kinds of item and are not keen on others; their likes show on each row.") : null,
      sections
    };
  }
  return { menu, state: st, lovesText: (id) => lovesText(data(), id), pointsLeft: (id) => pointsLeft(data(), id) };
}
export {
  createItems
};
