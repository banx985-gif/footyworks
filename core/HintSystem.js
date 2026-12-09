class HintSystem {
  constructor({ rules = [], check = () => false, post = () => {
  }, quiet = () => false } = {}) {
    this.rules = rules;
    this.check = check;
    this.post = post;
    this.quiet = quiet;
    this.reset();
  }
  reset() {
    this.fired = [];
  }
  has(id) {
    return this.fired.includes(id);
  }
  evaluate() {
    if (this.quiet()) return null;
    for (const rule of this.rules) {
      if (this.has(rule.id)) continue;
      let hit = false;
      try {
        hit = !!this.check(rule);
      } catch {
        hit = false;
      }
      if (!hit) continue;
      this.fired.push(rule.id);
      this.post(rule);
      return rule;
    }
    return null;
  }
  serialize() {
    return { fired: [...this.fired] };
  }
  load(data) {
    this.reset();
    if (Array.isArray(data?.fired)) this.fired = data.fired.filter((id) => this.rules.some((r) => r.id === id));
  }
}
export {
  HintSystem
};
