import * as THREE from 'three';
import gsap from 'gsap';
import { levelY } from '../config/buildingConfig.js';
import { toast } from '../utils/events.js';
import { makeSign } from '../utils/Labels.js';
import { mergeByMaterial } from '../utils/Batcher.js';

const OPEN_ANGLE = THREE.MathUtils.degToRad(92);
/** Auto-open when the player is this close (metres, XZ). */
const AUTO_OPEN_DIST = 2.35;
/** Auto-close once the player is farther than this (metres, XZ). */
const AUTO_CLOSE_DIST = 3.6;
/** Hold open briefly after leaving range so you don't get clipped. */
const AUTO_CLOSE_DELAY = 0.85;

/**
 * Hinged doors: each leaf rotates around its hinge, its Rapier collider is a
 * kinematic body that follows the leaf, and the swing direction is chosen
 * away from the person opening it.
 *
 * Doors also auto open / close when the player walks near (gates & office doors).
 * Press E still works as a manual override.
 */
export class DoorSystem {
  constructor(world, interactions, getPlayerPos) {
    this.world = world;
    this.interactions = interactions;
    this.getPlayerPos = getPlayerPos;
    this.doors = new Map();
    this.actors = []; // extra position providers (NPCs) that also open/hold doors
    this._q = new THREE.Quaternion();
    this._e = new THREE.Euler();
    this._box = new THREE.Box3();
    this._tmp = new THREE.Vector3();
  }

  create(o) {
    const { M, physics } = this.world;
    const layer = this.world.layer(o.layerKey ?? o.level);
    const y = levelY(o.level);
    const type = o.type ?? 'wood';
    const double = type === 'glassDouble';
    const glassy = type.startsWith('glass');
    const thick = glassy ? 0.03 : 0.045;
    const leafW = double ? o.width / 2 : o.width;
    const hz = o.axis === 'x';
    const defs = double
      ? [{ off: -o.width / 2, base: hz ? 0 : -Math.PI / 2 }, { off: o.width / 2, base: hz ? Math.PI : Math.PI / 2 }]
      : o.hinge === 'right'
        ? [{ off: o.width / 2, base: hz ? Math.PI : Math.PI / 2 }]
        : [{ off: -o.width / 2, base: hz ? 0 : -Math.PI / 2 }];

    const door = {
      id: o.id, label: o.label, opts: o, open: false, busy: false, leaves: [], t: 0, level: o.level,
      auto: o.auto !== false, closeTimer: 0, manualHold: false,
    };
    for (const def of defs) {
      const pivot = new THREE.Group();
      pivot.position.set(hz ? o.x + def.off : o.x, y, hz ? o.z : o.z + def.off);
      pivot.rotation.y = def.base;
      const leaf = this.buildLeaf(type, leafW, o.height, thick, M);
      pivot.add(leaf);
      layer.group.add(pivot);
      const { body, colliders } = physics.kinematic(pivot.position.x, pivot.position.y, pivot.position.z, [
        { hx: leafW / 2, hy: o.height / 2, hz: 0.05, x: leafW / 2, y: o.height / 2, z: 0 },
      ]);
      if (glassy) colliders.forEach((c) => physics.cameraIgnore.add(c.handle));
      const leafObj = { pivot, body, base: def.base, sign: 1 };
      this.setAngle(leafObj, 0);
      door.leaves.push(leafObj);
    }

    // door sign
    if (o.label && o.sign !== false) {
      const sign = makeSign(o.label.length > 22 ? o.label.replace(' Room', '') : o.label, {
        width: 1.0, height: 0.18, bg: o.restricted ? '#7a1414' : '#1d232b',
      });
      const n = hz ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
      for (const s of [1, -1]) {
        const m = s === 1 ? sign : sign.clone();
        m.position.set(o.x + n.x * 0.09 * s, y + o.height + 0.22, o.z + n.z * 0.09 * s);
        m.rotation.y = hz ? (s === 1 ? 0 : Math.PI) : (s === 1 ? Math.PI / 2 : -Math.PI / 2);
        layer.group.add(m);
      }
    }

    door.center = new THREE.Vector3(o.x, y + 1.15, o.z);
    this.interactions.add({
      id: `door:${o.id}`,
      position: door.center,
      radius: 2.0,
      prompt: () => this.promptFor(door),
      action: () => this.toggle(door),
    });
    this.doors.set(o.id, door);
    return door;
  }

  buildLeaf(type, w, h, thick, M) {
    const g = new THREE.Group();
    const add = (mat, sx, sy, sz, x, yy, z = 0, cast = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
      m.position.set(x, yy, z);
      m.castShadow = cast;
      m.receiveShadow = true;
      g.add(m);
      return m;
    };
    if (type.startsWith('glass')) {
      add(M.glass, w - 0.04, h - 0.04, 0.012, w / 2, h / 2, 0, false);
      add(M.aluminium, w, 0.05, thick, w / 2, 0.025);
      add(M.aluminium, w, 0.05, thick, w / 2, h - 0.025);
      add(M.aluminium, 0.05, h, thick, 0.025, h / 2);
      add(M.aluminium, 0.05, h, thick, w - 0.025, h / 2);
      add(M.frosted, w - 0.06, 0.12, 0.016, w / 2, 1.3, 0, false);
      add(M.steel, 0.03, 0.9, 0.03, w - 0.12, 1.05, 0.05);
      add(M.steel, 0.03, 0.9, 0.03, w - 0.12, 1.05, -0.05);
    } else {
      const mat = type === 'steel' ? M.doorSteel : M.doorWood;
      add(mat, w - 0.01, h, thick, w / 2, h / 2);
      add(M.steel, 0.14, 0.025, 0.07, w - 0.12, 1.02, 0);
      add(M.steel, 0.025, 0.025, 0.1, w - 0.07, 1.02, 0);
      if (type === 'steel') add(M.black, 0.3, 0.3, thick + 0.004, w / 2, 1.5, 0, false);
    }
    return mergeByMaterial(g);
  }

  promptFor(door) {
    const o = door.opts;
    if (o.locked) return `${o.label ?? 'Door'} — Locked`;
    if (door.open) return door.auto ? `${o.label ?? 'Door'} — Auto · Press E to Close` : 'Press E to Close';
    if (o.prompt) return o.prompt;
    if (o.restricted) return `${o.label} — Restricted Area · approaches open automatically`;
    return door.auto ? `${o.label ?? 'Door'} — Auto open` : 'Press E to Open';
  }

  setAngle(leaf, a) {
    leaf.pivot.rotation.y = leaf.base + a;
    this._e.set(0, leaf.base + a, 0);
    this._q.setFromEuler(this._e);
    leaf.body.setNextKinematicRotation({ x: this._q.x, y: this._q.y, z: this._q.z, w: this._q.w });
  }

  toggle(door, fromPos) {
    if (door.opts.locked) {
      toast(`${door.opts.label ?? 'This door'} is locked for the virtual tour.`, 'warn');
      return;
    }
    if (door.open) {
      door.manualHold = false;
      this.close(door);
    } else {
      door.manualHold = true; // keep open until player walks away / presses E again
      this.open(door, fromPos);
    }
  }

  open(door, fromPos = this.getPlayerPos()) {
    if (door.open || door.busy || door.opts.locked) return;
    if (door.opts.restricted) toast(`${door.opts.label} — Restricted Area. Preview access for the virtual tour.`, 'warn', 4200);
    const n = door.opts.axis === 'x' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    const side = Math.sign(new THREE.Vector3().subVectors(fromPos, door.center).dot(n)) || 1;
    for (const leaf of door.leaves) {
      const d = new THREE.Vector3(-Math.sin(leaf.base), 0, -Math.cos(leaf.base));
      leaf.sign = -Math.sign(d.dot(n) || 1) * side;
    }
    door.open = true;
    door.closeTimer = 0;
    this.animate(door, 1);
  }

  close(door) {
    if (!door.open || door.busy) return;
    door.open = false;
    door.manualHold = false;
    door.closeTimer = 0;
    this.animate(door, 0);
  }

  animate(door, target) {
    door.busy = true;
    gsap.killTweensOf(door);
    gsap.to(door, {
      t: target,
      duration: 0.85,
      ease: 'power2.inOut',
      onUpdate: () => door.leaves.forEach((l) => this.setAngle(l, l.sign * door.t * OPEN_ANGLE)),
      onComplete: () => { door.busy = false; },
    });
  }

  get(id) { return this.doors.get(id); }

  /**
   * Open (or opening) door leaves within `range` metres of (x, z), as points for route planning to keep clear
   * of: the walkable grid only knows walls and furniture, and an open leaf sticks out about a metre into the room.
   * A closed door is left out — it is a doorway to wait at, not something to walk round.
   * @returns {{x:number, z:number, r:number, w:number}[]}
   */
  leafObstacles(x, z, range = 12) {
    const pts = [];
    for (const d of this.doors.values()) {
      if (!(d.open || d.busy) || (d.t ?? 0) < 0.15 || Math.hypot(d.center.x - x, d.center.z - z) > range) continue;
      for (const l of d.leaves) {
        const b = this._box.setFromObject(l.pivot);
        const alongX = b.max.x - b.min.x > b.max.z - b.min.z;
        for (let t = 0; t <= 1.001; t += 0.2) {
          pts.push({
            x: alongX ? b.min.x + (b.max.x - b.min.x) * t : (b.min.x + b.max.x) / 2,
            z: alongX ? (b.min.z + b.max.z) / 2 : b.min.z + (b.max.z - b.min.z) * t,
            r: 0.5,
            w: 400, // practically a wall: only crossed if there is no other way at all
          });
        }
      }
    }
    return pts;
  }

  /** used by the guided tour */
  openById(id, fromPos) {
    const d = this.doors.get(id);
    if (d && !d.open) this.open(d, fromPos);
  }

  /**
   * Proximity auto open / close — call every frame while walking.
   * Same floor only; locked doors stay shut.
   */
  update(dt) {
    const pos = this.getPlayerPos();
    if (!pos) return;
    const py = pos.y;
    // everyone who can walk through a door: the visitor plus NPCs (e.g. the receptionist while guiding)
    const actors = [pos];
    for (const fn of this.actors) { const p = fn(); if (p) actors.push(p); }
    for (const door of this.doors.values()) {
      if (!door.auto || door.opts.locked) continue;
      // only consider doors near the player's floor
      if (Math.abs(door.center.y - (py + 1.15)) > 2.8) continue;
      let dist = Infinity;
      let nearest = pos;
      for (const a of actors) {
        const d = Math.hypot(a.x - door.center.x, a.z - door.center.z);
        if (d < dist) { dist = d; nearest = a; }
      }

      if (dist < AUTO_OPEN_DIST) {
        door.closeTimer = 0;
        // the leaves swing away from the visitor whenever they are near — never into the visitor's way
        // (an NPC on the other side must not swing them into the corridor the visitor is walking along)
        const nearVisitor = Math.hypot(pos.x - door.center.x, pos.z - door.center.z) < AUTO_OPEN_DIST + 1.5;
        if (!door.open && !door.busy) this.open(door, nearVisitor ? pos : nearest);
      } else if (door.open && !door.busy && dist > AUTO_CLOSE_DIST) {
        if (door.manualHold && dist < AUTO_CLOSE_DIST + 1.5) continue;
        door.closeTimer += dt;
        if (door.closeTimer >= AUTO_CLOSE_DELAY) this.close(door);
      } else {
        door.closeTimer = 0;
      }
    }
  }
}
