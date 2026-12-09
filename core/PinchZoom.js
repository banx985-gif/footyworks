class PinchZoom {
  constructor(camera) {
    this.camera = camera;
    this.points = /* @__PURE__ */ new Map();
    this.last = null;
  }
  get active() {
    return this.points.size >= 2;
  }
  down(id, x, y) {
    this.points.set(id, { x, y });
    this.last = this.active ? this._measure() : null;
  }
  move(id, x, y) {
    const p = this.points.get(id);
    if (!p) return this.active;
    p.x = x;
    p.y = y;
    if (!this.active) return false;
    const m = this._measure();
    if (this.last && this.last.dist > 1) {
      this.camera.zoomBy(m.dist / this.last.dist, m.mx, m.my);
      this.camera.panBy(this.last.mx - m.mx, this.last.my - m.my);
    }
    this.last = m;
    return true;
  }
  up(id) {
    this.points.delete(id);
    this.last = this.active ? this._measure() : null;
  }
  _measure() {
    const [a, b] = [...this.points.values()];
    return { dist: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  }
}
export {
  PinchZoom
};
