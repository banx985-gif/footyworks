class FounderPerks {
  constructor({ founders = [] } = {}) {
    this.founders = founders;
    this.byId = Object.fromEntries(founders.map((d) => [d.id, d]));
    this.reset();
  }
  reset() {
    this.id = null;
    this.pastRuns = [];
    this.legacy = false;
  }
  set(id, { pastRuns = [], legacy = false } = {}) {
    this.id = this.byId[id] ? id : null;
    this.pastRuns = this.id ? pastRuns.map((r) => ({ ...r })) : [];
    this.legacy = !!(this.id && legacy);
    return this.def;
  }
  get def() {
    return this.id ? this.byId[this.id] : null;
  }
  total(key) {
    let t = 0;
    for (const e of this.def?.effects ?? []) if (e.key === key) t += e.value;
    return t;
  }
  team(fallback = []) {
    return this.def?.team ? [...this.def.team] : [...fallback];
  }
  history({ careers, today = 0, daysPerYear = 1, projects = 0, competitions = 0, ending = false } = {}) {
    if (!this.id) return null;
    const rec = careers?.get(this.id) ?? null;
    const days = careers ? careers.daysEmployed(this.id, today) : 0;
    const employed = !!careers?.isCurrent(this.id);
    return {
      id: this.id,
      employed,
      continuous: employed && (rec?.stints.length ?? 0) === 1 && rec.stints[0].from === 0,
      // never left since day 1
      days,
      years: Math.floor(days / daysPerYear),
      projects,
      competitions,
      ending: !!ending,
      legacy: this.legacy,
      pastRuns: this.pastRuns.map((r) => ({ ...r }))
    };
  }
  carry(snapshot, legacyPicked = false) {
    if (!this.id) return null;
    return { id: this.id, legacy: !!legacyPicked, pastRuns: [...this.pastRuns, { ...snapshot }] };
  }
  serialize() {
    return this.id ? { id: this.id, legacy: this.legacy, pastRuns: this.pastRuns.map((r) => ({ ...r })) } : null;
  }
  load(data) {
    this.reset();
    if (data?.id) this.set(data.id, { pastRuns: data.pastRuns ?? [], legacy: data.legacy });
  }
}
export {
  FounderPerks
};
