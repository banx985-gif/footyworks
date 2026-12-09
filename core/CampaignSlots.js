import { SaveSlot } from "./SaveStore.js";
class CampaignSlots {
  constructor({ adapter, count = 4, prefix = "slot", version = 1, migrations = {}, describe = () => ({}), bus = null, accountKey = "account", validate = null, refuseNewer = false, accountVersion = 1, accountMigrations = {}, accountValidate = null, quarantineAccount = false }) {
    this.adapter = adapter;
    this.count = count;
    this.prefix = prefix;
    this.version = version;
    this.migrations = migrations;
    this.describe = describe;
    this.bus = bus;
    this.validate = validate;
    this.refuseNewer = refuseNewer;
    this.quarantineAccount = quarantineAccount;
    this.accountProblem = null;
    this.slots = /* @__PURE__ */ new Map();
    this.account = new SaveSlot({ adapter, key: accountKey, version: accountVersion, migrations: accountMigrations, validate: accountValidate, refuseNewer, bus });
    this.lastKey = `${prefix}last`;
  }
  summaryKey(n) {
    this._check(n);
    return `${this.prefix}${n}:summary`;
  }
  async create(n, { data, summary }) {
    await this.save(n, data);
    await this.writeSummary(n, summary);
    await this.setLastUsed(n);
    this.bus?.emit("slots:created", { n });
  }
  writeSummary(n, summary) {
    return this.adapter.set(this.summaryKey(n), { summary, savedAt: Date.now() });
  }
  async summaries() {
    const out = [];
    for (const n of this.numbers()) {
      try {
        const rec = await this.adapter.get(this.summaryKey(n));
        if (rec?.summary) {
          out.push({ n, empty: false, summary: rec.summary, savedAt: rec.savedAt ?? null, error: null });
          continue;
        }
        const s = this.slot(n);
        if (!await s.has()) {
          out.push({ n, empty: true, summary: null, savedAt: null, error: null });
          continue;
        }
        const data = await s.load();
        out.push(data ? { n, empty: false, summary: this.describe(data), savedAt: s.lastSavedAt, error: null } : { n, empty: true, summary: null, savedAt: null, error: null });
      } catch (err) {
        out.push({ n, empty: false, summary: null, savedAt: null, error: err.message ?? String(err) });
      }
    }
    return out;
  }
  async lastUsed() {
    try {
      const m = await this.adapter.get(this.lastKey);
      return Number.isInteger(m?.n) && m.n >= 1 && m.n <= this.count ? m.n : null;
    } catch {
      return null;
    }
  }
  setLastUsed(n) {
    this._check(n);
    return this.adapter.set(this.lastKey, { n, at: Date.now() });
  }
  numbers() {
    return Array.from({ length: this.count }, (_, i) => i + 1);
  }
  _check(n) {
    if (!Number.isInteger(n) || n < 1 || n > this.count) throw new Error(`No save slot ${n}`);
  }
  slot(n) {
    this._check(n);
    if (!this.slots.has(n)) this.slots.set(n, new SaveSlot({ adapter: this.adapter, key: `${this.prefix}${n}`, version: this.version, migrations: this.migrations, bus: this.bus, validate: this.validate, refuseNewer: this.refuseNewer }));
    return this.slots.get(n);
  }
  async list({ onSlot = null } = {}) {
    const out = [];
    for (const n of this.numbers()) {
      const s = this.slot(n);
      onSlot?.(n);
      try {
        const data = await s.load();
        out.push(data ? { n, empty: false, summary: this.describe(data), savedAt: s.lastSavedAt, error: null, fallback: !!s.lastLoad?.fallback } : { n, empty: true, summary: null, savedAt: null, error: null });
      } catch (err) {
        out.push({ n, empty: false, summary: null, savedAt: null, error: err.message, newer: !!err.newer, damaged: s.lastLoad?.damaged ?? [] });
      }
    }
    return out;
  }
  quarantine(n) {
    return this.slot(n).quarantine();
  }
  async restore(n, raw) {
    const record = await this.slot(n).importRecord(raw);
    this.bus?.emit("slots:restored", { n });
    return record;
  }
  save(n, data) {
    return this.slot(n).save(data);
  }
  load(n) {
    return this.slot(n).load();
  }
  async remove(n) {
    await this.slot(n).clear();
    await this.adapter.remove(this.summaryKey(n));
    if (await this.lastUsed() === n) await this.adapter.remove(this.lastKey);
    this.bus?.emit("slots:removed", { n });
  }
  async latest() {
    const good = (await this.list()).filter((s) => !s.empty && !s.error);
    if (!good.length) return null;
    return good.sort((a, b) => (b.savedAt ?? 0) - (a.savedAt ?? 0))[0].n;
  }
  async firstEmpty(except = []) {
    for (const n of this.numbers()) {
      if (except.includes(n)) continue;
      if (!await this.slot(n).has()) return n;
    }
    return null;
  }
  async loadAccount() {
    try {
      return await this.account.load() ?? {};
    } catch (err) {
      if (!this.quarantineAccount) return {};
      if (err.newer) {
        this.accountProblem ??= { error: err.message, newer: true, quarantinedTo: null, at: Date.now() };
        return {};
      }
      const quarantinedTo = await this.account.quarantine();
      await this.account.clear();
      this.accountProblem = { error: err.message, newer: false, quarantinedTo, at: Date.now() };
      this.bus?.emit("slots:accountDamaged", this.accountProblem);
      return {};
    }
  }
  saveAccount(data) {
    return this.account.save(data);
  }
  async adoptLegacy({ key, into = 1, convert = (d) => d, marker = `adopted:${key}` }) {
    const acc = await this.loadAccount();
    if (acc[marker]) return { adopted: false, why: "done before" };
    const old = new SaveSlot({ adapter: this.adapter, key, version: this.version, migrations: this.migrations });
    let data = null;
    try {
      data = await old.load();
    } catch (err) {
      return { adopted: false, why: err.message };
    }
    let adopted = false;
    if (data && !await this.slot(into).has()) {
      await this.save(into, convert(data));
      adopted = true;
    }
    await this.saveAccount({ ...acc, [marker]: { at: Date.now(), into: adopted ? into : null } });
    return { adopted, why: data ? adopted ? null : "slot not empty" : "no old save" };
  }
}
export {
  CampaignSlots
};
