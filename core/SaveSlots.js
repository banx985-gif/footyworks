import { SaveSlot } from "./SaveStore.js";
class SaveSlots {
  constructor({ adapter, keys, metaKey, version = 1, migrations = {}, rolling = 3, bus = null }) {
    this.adapter = adapter;
    this.keys = keys;
    this.metaKey = metaKey;
    this.slots = keys.map((key) => new SaveSlot({ adapter, key, version, migrations, rolling, bus }));
    this.savedAt = keys.map(() => null);
  }
  get count() {
    return this.slots.length;
  }
  slot(i) {
    return this.slots[i] ?? null;
  }
  async peek(i) {
    const s = this.slots[i];
    const reader = new SaveSlot({ adapter: this.adapter, key: s.key, version: s.version, migrations: s.migrations, rolling: s.rolling });
    try {
      const data = await reader.load();
      this.savedAt[i] = data ? reader.lastSavedAt ?? 0 : null;
      return data;
    } catch (err) {
      this.savedAt[i] = null;
      return { error: err.message ?? String(err) };
    }
  }
  async peekAll() {
    const out = [];
    for (let i = 0; i < this.slots.length; i++) out.push(await this.peek(i));
    return out;
  }
  async newest() {
    await this.peekAll();
    let best = -1;
    this.savedAt.forEach((t, i) => {
      if (t != null && (best < 0 || t > this.savedAt[best])) best = i;
    });
    return best;
  }
  async lastUsed() {
    try {
      const m = await this.adapter.get(this.metaKey);
      return typeof m?.lastSlot === "number" ? m.lastSlot : null;
    } catch {
      return null;
    }
  }
  async setLastUsed(i) {
    await this.adapter.set(this.metaKey, { lastSlot: i, at: Date.now() });
  }
  async firstEmpty() {
    for (let i = 0; i < this.slots.length; i++) if (!await this.slots[i].has()) return i;
    return -1;
  }
  async remove(i) {
    await this.slots[i].clear();
    if (await this.lastUsed() === i) await this.adapter.remove(this.metaKey);
  }
}
export {
  SaveSlots
};
