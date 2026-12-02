import * as THREE from 'three';
import { PLAYER } from '../config/buildingConfig.js';
import { CollisionController } from './CollisionController.js';

const CAM = {
  height: 1.55, // orbit pivot above the feet (upper chest)
  distance: 3.1,
  minDistance: 0.55,
  shoulder: 0.32, // slight over-the-shoulder offset
  minPitch: -1.05,
  maxPitch: 0.45,
  mouse: 0.0036, // radians per pixel at sensitivity 1 (raw, unaccelerated input needs a higher base)
};

/**
 * Third-person player: Rapier capsule + animated character + follow camera.
 *
 * Latency rules (the camera must never feel "behind" the mouse):
 *  - mouse deltas are applied to yaw/pitch immediately in the event handler,
 *  - the camera is placed from the current yaw/pitch every frame with no lag,
 *  - only the collision pull-in / release distance is eased.
 * Movement is camera-relative, frame-rate independent and stops crisply.
 */
export class PlayerController {
  constructor({ camera, domElement, physics }) {
    this.camera = camera;
    this.dom = domElement;
    this.physics = physics;
    this.body = new CollisionController(physics, PLAYER);
    this.character = null;
    this.keys = new Set();
    this.velocity = new THREE.Vector2();
    this.feet = new THREE.Vector3();
    this.enabled = false;
    this.frozen = false;
    this.camYaw = 0;
    this.camPitch = -0.28;
    this.sensitivity = 1;
    this.camDist = CAM.distance;
    this.touchMove = new THREE.Vector2();
    this.autopilot = null;
    this.lookTarget = null;
    this.faceTarget = null; // {x, z} the standing visitor turns towards (the receptionist while she speaks)
    this.speed = 0;
    this.moveDir = new THREE.Vector2(0, 1);
    this.locked = false;
    this.onLock = null;
    this.onUnlock = null;
    // reused temporaries (no per-frame allocation → no GC hitches)
    this._v = new THREE.Vector3();
    this._pivot = new THREE.Vector3();
    this._target = new THREE.Vector2();
    this._fwd = new THREE.Vector2();
    this._right = new THREE.Vector2();
    this._ray = new physics.R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
    // the camera may look through glass partitions instead of being pushed in by them
    this._camFilter = (c) => !physics.cameraIgnore.has(c.handle);

    addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());

    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === this.dom;
      if (this.locked && !was) this.onLock?.();
      if (!this.locked && was) this.onUnlock?.();
    });
    document.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      // browsers occasionally report a huge bogus delta on lock/unlock — ignore it
      if (Math.abs(e.movementX) > 350 || Math.abs(e.movementY) > 350) return;
      this.addLook(e.movementX * CAM.mouse * this.sensitivity, e.movementY * CAM.mouse * this.sensitivity);
    });
    // drag-to-look works even without pointer lock
    let drag = null;
    this.dom.addEventListener('pointerdown', (e) => {
      if (this.locked || e.pointerType === 'touch') return;
      drag = { x: e.clientX, y: e.clientY };
    });
    addEventListener('pointerup', () => { drag = null; });
    addEventListener('pointermove', (e) => {
      if (!drag || this.locked) return;
      this.addLook((e.clientX - drag.x) * CAM.mouse * 1.4, (e.clientY - drag.y) * CAM.mouse * 1.4);
      drag.x = e.clientX;
      drag.y = e.clientY;
    });
  }

  attachCharacter(character, scene) {
    this.character = character;
    scene.add(character.object);
  }

  lock() {
    if (('ontouchstart' in window) && !matchMedia('(pointer:fine)').matches) return;
    if (document.pointerLockElement === this.dom) return;
    // raw (unaccelerated) input where supported — lowest latency
    let p;
    try { p = this.dom.requestPointerLock({ unadjustedMovement: true }); } catch { p = null; }
    if (p?.catch) p.catch(() => this.dom.requestPointerLock()?.catch?.(() => {}));
  }

  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }

  /** camera yaw (0 = looking towards −Z) */
  get yaw() { return this.camYaw; }

  setLook(yaw, pitch = -0.28) {
    this.camYaw = yaw;
    this.camPitch = THREE.MathUtils.clamp(pitch, CAM.minPitch, CAM.maxPitch);
  }

  addLook(dYaw, dPitch) {
    this.camYaw -= dYaw;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch - dPitch, CAM.minPitch, CAM.maxPitch);
  }

  teleport(x, y, z, yaw = null) {
    this.body.setFeet(x, y + 0.05, z);
    this.feet.set(x, y + 0.05, z);
    this.velocity.set(0, 0);
    this.speed = 0;
    if (yaw !== null) {
      this.setLook(yaw, this.camPitch);
      this.moveDir.set(-Math.sin(yaw), -Math.cos(yaw));
      this.character?.setHeading(Math.atan2(this.moveDir.x, this.moveDir.y));
    }
    this.camDist = CAM.distance;
    this.updateCamera(1);
  }

  setFeet(x, y, z) {
    this.body.setFeet(x, y, z);
    this.feet.set(x, y, z);
  }

  freeze(on) { this.frozen = on; this.velocity.set(0, 0); }

  /**
   * A moving body (a door leaf swinging round, a walking NPC) can end up wedged into the capsule, and the
   * character controller will not move out of that by itself. Ease the visitor a few centimetres clear of it.
   * @returns {boolean} whether there was something to get clear of
   */
  unwedge(dist = 0.12) {
    const cc = this.body.cc;
    let nx = 0;
    let nz = 0;
    for (let i = 0; i < cc.numComputedCollisions(); i++) {
      const c = cc.computedCollision(i);
      const b = c.collider?.parent();
      if (!b?.isKinematic()) continue;
      nx += c.normal1.x;
      nz += c.normal1.z;
    }
    const L = Math.hypot(nx, nz);
    if (L < 0.1) return false;
    this.setFeet(this.feet.x + (nx / L) * dist, this.feet.y, this.feet.z + (nz / L) * dist);
    return true;
  }

  readInput() {
    const k = this.keys;
    let x = this.touchMove.x;
    let y = this.touchMove.y;
    if (k.has('KeyW') || k.has('ArrowUp')) y += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) y -= 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; } // diagonal normalisation
    return [x, y];
  }

  /** before the physics step */
  update(dt) {
    const target = this._target.set(0, 0);
    let run = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    if (this.enabled && !this.frozen) {
      if (this.autopilot) {
        target.set(this.autopilot.x - this.feet.x, this.autopilot.z - this.feet.z);
        const dist = target.length();
        // ease in only at a real stop; route corners are walked through at full pace
        if (dist > 0.05) target.multiplyScalar((this.autopilot.through ? 1 : Math.min(1, dist / 0.6)) / dist);
        else target.set(0, 0);
        run = false;
        // camera drifts behind the walking direction during the tour
        if (dist > 0.3) this.turnCameraTowards(Math.atan2(-target.x, -target.y), dt, 2.2);
      } else {
        const [ix, iy] = this.readInput();
        const fwd = this._fwd.set(-Math.sin(this.camYaw), -Math.cos(this.camYaw));
        const right = this._right.set(-fwd.y, fwd.x);
        target.set(fwd.x * iy + right.x * ix, fwd.y * iy + right.y * ix);
      }
      if (this.lookTarget !== null) this.turnCameraTowards(this.lookTarget, dt, 3);
      target.multiplyScalar(run ? PLAYER.runSpeed : PLAYER.walkSpeed);
    }
    // responsive acceleration, crisp stop (no drifting after release)
    const rate = target.lengthSq() > 0 ? 12 : 18;
    this.velocity.lerp(target, 1 - Math.exp(-dt * rate));
    if (target.lengthSq() === 0 && this.velocity.lengthSq() < 0.01) this.velocity.set(0, 0);
    if (this.frozen) return;
    this.body.move(this.velocity.x * dt, this.velocity.y * dt, dt, PLAYER.gravity);
  }

  turnCameraTowards(yaw, dt, rate) {
    let d = yaw - this.camYaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.camYaw += d * (1 - Math.exp(-dt * rate));
  }

  /** after the physics step */
  postStep(dt) {
    const f = this.body.feet();
    const dx = f.x - this.feet.x;
    const dz = f.z - this.feet.z;
    this.feet.set(f.x, f.y, f.z);
    const measured = Math.hypot(dx, dz) / Math.max(dt, 1e-4);
    // animation speed follows real movement (walking into a wall → idle, not moonwalk)
    this.speed += (Math.min(measured, PLAYER.runSpeed * 1.1) - this.speed) * (1 - Math.exp(-dt * 12));
    if (this.velocity.lengthSq() > 0.04) this.moveDir.set(this.velocity.x, this.velocity.y).normalize();
    if (this.character) {
      const moving = this.velocity.lengthSq() > 0.04;
      // standing and talking to someone: turn the body to face them (and keep facing them afterwards)
      if (!moving && this.faceTarget) {
        const fx = this.faceTarget.x - this.feet.x;
        const fz = this.faceTarget.z - this.feet.z;
        const L = Math.hypot(fx, fz);
        if (L > 0.2) this.moveDir.set(fx / L, fz / L);
      }
      const turn = moving || !!this.faceTarget;
      this.character.update(dt, this.speed, turn ? this.moveDir.x : null, turn ? this.moveDir.y : null, this.feet);
    }
    this.updateCamera(dt);
  }

  /** Follow camera with wall collision (Rapier ray cast against the level colliders) */
  updateCamera(dt) {
    const cp = Math.cos(this.camPitch);
    const fx = -Math.sin(this.camYaw) * cp;
    const fy = Math.sin(this.camPitch);
    const fz = -Math.cos(this.camYaw) * cp;
    const rx = Math.cos(this.camYaw);
    const rz = -Math.sin(this.camYaw);
    const pivot = this._pivot.set(this.feet.x + rx * CAM.shoulder, this.feet.y + CAM.height, this.feet.z + rz * CAM.shoulder);

    // collision: cast from the pivot back towards the desired camera position
    let allowed = CAM.distance;
    const ray = this._ray;
    ray.origin.x = pivot.x; ray.origin.y = pivot.y; ray.origin.z = pivot.z;
    ray.dir.x = -fx; ray.dir.y = -fy; ray.dir.z = -fz;
    const hit = this.physics.world.castRay(ray, CAM.distance + 0.3, true, undefined, undefined, undefined, this.body.body, this._camFilter);
    if (hit) {
      const toi = hit.timeOfImpact ?? hit.toi;
      allowed = Math.max(CAM.minDistance, toi - 0.3);
    }
    // pull in instantly (never show the inside of a wall), ease back out
    if (allowed < this.camDist) this.camDist = allowed;
    else this.camDist += (allowed - this.camDist) * (1 - Math.exp(-dt * 5));

    this.camera.position.set(pivot.x - fx * this.camDist, pivot.y - fy * this.camDist, pivot.z - fz * this.camDist);
    this.camera.lookAt(pivot.x + fx, pivot.y + fy, pivot.z + fz);
    // hide the character when the camera is squeezed into it
    if (this.character) this.character.object.visible = this.camDist > 0.75;
  }
}
