import * as THREE from 'three';

/**
 * Registry of "Press E" interactables. Each frame the closest item in front of
 * the player (and on the same floor) becomes the active one.
 */
export class InteractionManager {
  constructor() {
    this.items = [];
    this.current = null;
    this._v = new THREE.Vector3();
    this._d = new THREE.Vector3(); // reused every frame (avoids GC pauses)
  }

  /** item: { id, position:Vector3, radius, prompt: string|fn, action: fn, enabled?: fn, needsFacing? } */
  add(item) {
    this.items.push({ radius: 1.8, needsFacing: true, ...item });
    return item;
  }

  update(eye, viewDir) {
    let best = null;
    let bestScore = Infinity;
    for (const it of this.items) {
      if (it.enabled && !it.enabled()) continue;
      const p = typeof it.position === 'function' ? it.position() : it.position;
      const dy = Math.abs(p.y - eye.y);
      if (dy > 1.7) continue;
      this._v.subVectors(p, eye);
      this._v.y = 0;
      const dist = this._v.length();
      if (dist > it.radius) continue;
      let facing = 1;
      if (dist > 0.25) {
        this._v.normalize();
        facing = this._v.dot(this._d.set(viewDir.x, 0, viewDir.z).normalize());
        if (it.needsFacing && facing < 0.35) continue;
      }
      const score = dist - facing * 0.6 - (it.bias ?? 0); // bias: lets people / displays win over background hotspots
      if (score < bestScore) { bestScore = score; best = it; }
    }
    this.current = best;
    if (!best) return null;
    return typeof best.prompt === 'function' ? best.prompt() : best.prompt;
  }

  trigger() {
    if (this.current) this.current.action();
  }
}
