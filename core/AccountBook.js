class AccountBook {
  constructor({ name = "book", bus = null } = {}) {
    this.name = name;
    this.bus = bus;
    this.pages = [];
    this.ids = /* @__PURE__ */ new Set();
  }
  add(page) {
    if (!page || page.id == null || this.ids.has(page.id)) return false;
    const copy = JSON.parse(JSON.stringify(page));
    this.pages.push(copy);
    this.ids.add(copy.id);
    this.bus?.emit("book:page", { book: this.name, page: copy });
    return true;
  }
  merge(pages = []) {
    let n = 0;
    for (const p of pages ?? []) if (this.add(p)) n++;
    return n;
  }
  get(id) {
    return this.pages.find((p) => p.id === id) ?? null;
  }
  has(id) {
    return this.ids.has(id);
  }
  get list() {
    return this.pages;
  }
  get count() {
    return this.pages.length;
  }
  serialize() {
    return { pages: JSON.parse(JSON.stringify(this.pages)) };
  }
  load(data) {
    if (!data || !Array.isArray(data.pages)) return false;
    for (const p of data.pages) {
      if (!p || p.id == null || this.ids.has(p.id)) continue;
      this.pages.push(JSON.parse(JSON.stringify(p)));
      this.ids.add(p.id);
    }
    return true;
  }
}
export {
  AccountBook
};
