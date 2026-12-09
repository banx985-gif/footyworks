class Selection {
  constructor(bus = null, { minHitSize = 72, boundsOf = null, depthOf = null } = {}) {
    this.bus = bus;
    this.boundsOf = boundsOf;
    this.depthOf = depthOf;
    this.minHitSize = minHitSize;
    this.items = [];
    this.selected = null;
  }
  add(item) {
    if (!this.items.includes(item)) this.items.push(item);
    return item;
  }
  remove(item) {
    this.items = this.items.filter((i) => i !== item);
    if (this.selected === item) this.select(null);
  }
  hits(item, wx, wy) {
    if (item.selectable === false) return false;
    if (item.hitTest) return item.hitTest(wx, wy);
    const b = this.boundsOf ? this.boundsOf(item) : item.getBounds();
    const padX = Math.max(0, (this.minHitSize - b.w) / 2);
    const padY = Math.max(0, (this.minHitSize - b.h) / 2);
    return wx >= b.x - padX && wx <= b.x + b.w + padX && wy >= b.y - padY && wy <= b.y + b.h + padY;
  }
  // Top-most item under the point, or null.
  pick(wx, wy) {
    let best = null;
    let bestY = -Infinity;
    for (const item of this.items) {
      if (!this.hits(item, wx, wy)) continue;
      const y = this.depthOf ? this.depthOf(item) : item.sortY ?? 0;
      if (y >= bestY) {
        best = item;
        bestY = y;
      }
    }
    return best;
  }
  // Select whatever is under the point; empty space clears the selection.
  handleTap(wx, wy) {
    const item = this.pick(wx, wy);
    this.select(item);
    return item;
  }
  select(item) {
    if (item === this.selected) return;
    const previous = this.selected;
    this.selected = item;
    this.bus?.emit("selection:change", { selected: item, previous });
  }
  clear() {
    this.select(null);
  }
}
export {
  Selection
};
