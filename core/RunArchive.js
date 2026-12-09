class RunArchive {
  constructor({ max = 3 } = {}) {
    this.max = max;
    this.entries = [];
  }
  add(summary) {
    const copy = JSON.parse(JSON.stringify(summary));
    this.entries = [copy, ...this.entries.filter((e) => !copy.runId || e.runId !== copy.runId)].slice(0, this.max);
    return copy;
  }
  get list() {
    return this.entries;
  }
  get latest() {
    return this.entries[0] ?? null;
  }
  best(score) {
    return this.entries.reduce((b, e) => !b || score(e) > score(b) ? e : b, null);
  }
  serialize() {
    return JSON.parse(JSON.stringify(this.entries));
  }
  load(data) {
    this.entries = Array.isArray(data) ? JSON.parse(JSON.stringify(data)).slice(0, this.max) : [];
  }
}
export {
  RunArchive
};
