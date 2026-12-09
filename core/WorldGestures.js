import { PinchZoom } from "./PinchZoom.js";
class WorldGestures {
  constructor({ camera, bus, isActive = () => true, wheelStep = 1.1 }) {
    this.camera = camera;
    this.pinch = new PinchZoom(camera);
    this.wheelStep = wheelStep;
    this.dragId = null;
    this.multiTouch = false;
    bus.on("input:move", (p) => {
      if (isActive() && this.pinch.points.has(p.id)) this.pinch.move(p.id, p.x, p.y);
    });
    bus.on("loop:pause", () => this.reset());
  }
  // Fingers currently down on the world.
  get fingers() {
    return this.pinch.points.size;
  }
  get pinching() {
    return this.pinch.active;
  }
  owns(id) {
    return this.pinch.points.has(id);
  }
  reset() {
    this.pinch.points.clear();
    this.pinch.last = null;
    this.camera.endDrag();
    this.dragId = null;
  }
  down(p) {
    this.pinch.down(p.id, p.x, p.y);
    if (this.pinch.points.size === 1) this.multiTouch = false;
    if (this.pinch.active) {
      this.multiTouch = true;
      this.camera.endDrag();
      this.dragId = null;
    }
  }
  up(p) {
    this.pinch.up(p.id);
    if (p.id === this.dragId) {
      this.camera.endDrag();
      this.dragId = null;
    }
  }
  // Returns true when this drag started a pan.
  dragStart(p) {
    if (this.pinch.active || this.dragId !== null || !this.pinch.points.has(p.id)) return false;
    this.dragId = p.id;
    this.camera.beginDrag(p.startX, p.startY);
    this.camera.dragTo(p.x, p.y);
    return true;
  }
  drag(p) {
    if (this.pinch.active || !this.pinch.points.has(p.id)) return;
    if (this.dragId === null) {
      this.dragId = p.id;
      this.camera.beginDrag(p.x, p.y);
    }
    if (p.id === this.dragId) this.camera.dragTo(p.x, p.y);
  }
  dragEnd(p) {
    if (!p.cancelled) return;
    this.up(p);
  }
  wheel(p) {
    this.camera.zoomBy(p.deltaY > 0 ? 1 / this.wheelStep : this.wheelStep, p.x, p.y);
  }
}
export {
  WorldGestures
};
