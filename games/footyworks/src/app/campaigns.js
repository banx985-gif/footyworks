import { CampaignSlots } from "../../../../core/CampaignSlots.js";
import { newCampaign, slotSummary, SAVE_MIGRATIONS, validateCampaign } from "../systems/club.js";
function createCampaigns({ adapter, save, bus = null }) {
  const slots = new CampaignSlots({ adapter, count: save.count, prefix: save.prefix, accountKey: save.accountKey, version: save.version, migrations: SAVE_MIGRATIONS, describe: slotSummary, bus, validate: validateCampaign, refuseNewer: true, quarantineAccount: true });
  let cards = slots.numbers().map((n) => ({ n, empty: true, summary: null, error: null }));
  let last = null;
  return {
    slots,
    get cards() {
      return cards;
    },
    // Continue: the last-used slot when it still holds a club, else none.
    get last() {
      return last != null && cards[last - 1]?.summary ? last : null;
    },
    card: (n) => cards[n - 1] ?? null,
    async refresh() {
      cards = await slots.summaries();
      last = await slots.lastUsed();
      return cards;
    },
    firstEmpty() {
      return cards.find((c) => c.empty)?.n ?? null;
    },
    // START CLUB: the summary record and a new campaign save into slot n (replacing what was there).
    async start(n, setup) {
      const data = newCampaign(setup);
      await slots.create(n, { data, summary: slotSummary(data) });
      await this.refresh();
      return data;
    },
    // Milestone 28: New Game+ — a ready-made campaign (the child) into slot n; the parent's slot is never written here
    async startWith(n, data) {
      await slots.create(n, { data, summary: slotSummary(data) });
      await this.refresh();
      return data;
    },
    async open(n) {
      const data = await slots.load(n);
      if (data) await slots.setLastUsed(n);
      last = data ? n : last;
      return data;
    },
    // The open campaign's save (later milestones' autosave): its run save, then its summary record.
    async save(n, data) {
      await slots.save(n, data);
      await slots.writeSummary(n, slotSummary(data));
      const c = cards[n - 1];
      if (c) cards[n - 1] = { ...c, empty: false, summary: slotSummary(data) };
    },
    async remove(n) {
      await slots.remove(n);
      await this.refresh();
    }
  };
}
export {
  createCampaigns
};
