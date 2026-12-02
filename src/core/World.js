import * as THREE from 'three';
import { Batcher } from '../utils/Batcher.js';
import { makeLabel } from '../utils/Labels.js';
import { BUILDING, levelY } from '../config/buildingConfig.js';

/**
 * Shared build context. Geometry is grouped per "layer" (a building level or
 * 'exterior') so whole floors can be shown / hidden (overview cut-aways,
 * per-floor culling while walking).
 */
export class World {
  constructor({ scene, physics, assets, materials }) {
    this.scene = scene;
    this.physics = physics;
    this.assets = assets;
    this.M = materials;
    this.layers = new Map();
    this.rooms = []; // {level, id, name, x0,z0,x1,z1, info}
    this.labels = [];
    this.mapSegments = new Map(); // level -> [{a,b,kind}]
    this.doors = null; // DoorSystem (set by main)
    this.interactions = null;
  }

  layer(key) {
    if (!this.layers.has(key)) {
      const group = new THREE.Group();
      group.name = `layer:${key}`;
      this.scene.add(group);
      this.layers.set(key, { key, group, batch: new Batcher(), inst: this.assets.createInstancer() });
    }
    return this.layers.get(key);
  }

  ctx(level, key = level) {
    return new FloorContext(this, level, key);
  }

  addRoom(level, room) {
    this.rooms.push({ level, ...room });
  }

  finalize() {
    for (const { group, batch, inst } of this.layers.values()) {
      batch.flush(group);
      inst.flush(group);
    }
  }
}

export class FloorContext {
  constructor(world, level, key) {
    this.world = world;
    this.level = level;
    this.L = world.layer(key);
    this.y = levelY(level);
    this.M = world.M;
    this.physics = world.physics;
  }

  get group() { return this.L.group; }
  get batch() { return this.L.batch; }

  add(obj) { this.L.group.add(obj); return obj; }

  /** box with y relative to this level's floor */
  box(mat, w, h, d, x, y, z, opts) { return this.L.batch.box(mat, w, h, d, x, this.y + y, z, opts); }

  boxMM(mat, x0, y0, z0, x1, y1, z1, opts) {
    return this.L.batch.boxMinMax(mat, x0, this.y + y0, z0, x1, this.y + y1, z1, opts);
  }

  plane(mat, x0, z0, x1, z1, y = 0, opts) { return this.L.batch.plane(mat, x0, z0, x1, z1, this.y + y, opts); }

  cylinder(mat, r, h, x, y, z, opts) { return this.L.batch.cylinder(mat, r, h, x, this.y + y, z, opts); }

  place(name, x, z, rotY = 0, { y = 0, scale = null, color = null } = {}) {
    this.L.inst.place(name, x, this.y + y, z, rotY, scale, color);
    // a pot plant is a real obstacle: nobody walks through it (and the route planner sees it too)
    if (name === 'plant') this.solid(x, z, 0.5, 0.5, 1.2, y);
  }

  /** Static collider: footprint w × d centred on (x, z), height h from yRel */
  solid(x, z, w, d, h = 1, yRel = 0, rotY = 0) {
    return this.physics.box(x, this.y + yRel + h / 2, z, w / 2, h / 2, d / 2, rotY ? { y: rotY } : null);
  }

  solidMM(x0, z0, x1, z1, h = 1, yRel = 0) {
    return this.physics.boxMinMax(Math.min(x0, x1), this.y + yRel, Math.min(z0, z1), Math.max(x0, x1), this.y + yRel + h, Math.max(z0, z1));
  }

  label(text, x, z, { y = 2.35, sub = null, scale = 1 } = {}) {
    const s = makeLabel(text, { sub, scale });
    s.position.set(x, this.y + y, z);
    this.add(s);
    this.world.labels.push(s);
    return s;
  }

  mapSeg(a, b, kind) {
    const m = this.world.mapSegments;
    if (!m.has(this.level)) m.set(this.level, []);
    m.get(this.level).push({ a, b, kind });
  }

  /**
   * Axis-aligned wall from a=[x,z] to b=[x,z] (metres) with optional door openings.
   * kind: solid | glass | display. Doors are created through the DoorSystem.
   */
  wall(a, b, { kind = 'solid', t, h = BUILDING.ceilingHeight, mat, doors = [], skirting = true, map = true } = {}) {
    const horiz = Math.abs(a[1] - b[1]) < 1e-6;
    const s0 = horiz ? Math.min(a[0], b[0]) : Math.min(a[1], b[1]);
    const s1 = horiz ? Math.max(a[0], b[0]) : Math.max(a[1], b[1]);
    const fixed = horiz ? a[1] : a[0];
    const glass = kind === 'glass';
    t = t ?? (glass ? 0.07 : 0.14);
    const wallMat = mat ?? (kind === 'display' ? this.M.slats : this.M.paint);
    if (map) this.mapSeg(a, b, kind);

    const at = (u, v) => (horiz ? [u, v] : [v, u]); // along-axis u, fixed v -> [x, z]
    const piece = (u0, u1, y0, y1, collide = true) => {
      const len = u1 - u0;
      if (len < 0.01 || y1 - y0 < 0.01) return;
      const [cx, cz] = at((u0 + u1) / 2, fixed);
      const w = horiz ? len : t;
      const d = horiz ? t : len;
      if (glass) {
        this.box(this.M.glass, horiz ? len : 0.012, y1 - y0, horiz ? 0.012 : len, cx, (y0 + y1) / 2, cz, { cast: false });
        const fr = (fy0, fy1) => this.box(this.M.aluminium, horiz ? len : 0.06, fy1 - fy0, horiz ? 0.06 : len, cx, (fy0 + fy1) / 2, cz);
        if (y0 < 0.01) fr(0, 0.07);
        fr(y1 - 0.05, y1);
        const posts = Math.max(1, Math.round(len / 1.25));
        for (let i = 0; i <= posts; i++) {
          const [px, pz] = at(u0 + (len * i) / posts, fixed);
          this.box(this.M.aluminium, 0.05, y1 - y0, 0.05, px, (y0 + y1) / 2, pz);
        }
        // frosted privacy band
        if (y0 < 0.01) this.box(this.M.frosted, horiz ? len : 0.016, 0.5, horiz ? 0.016 : len, cx, 1.25, cz, { cast: false });
      } else {
        this.box(wallMat, w, y1 - y0, d, cx, (y0 + y1) / 2, cz);
        if (skirting && y0 < 0.01) {
          this.box(this.M.skirting, horiz ? len : t + 0.02, 0.09, horiz ? t + 0.02 : len, cx, 0.045, cz, { cast: false });
        }
      }
      if (collide) {
        const c = this.solid(cx, cz, w, d, y1 - y0, y0);
        if (glass) this.physics.cameraIgnore.add(c.handle);
      }
    };

    const ops = doors.map((d) => {
      const w = d.w ?? (d.type === 'glassDouble' ? 1.8 : 0.95);
      return { ...d, w, h: d.h ?? 2.15 };
    }).sort((p, q) => p.at - q.at);

    let cur = s0;
    for (const d of ops) {
      const o0 = d.at - d.w / 2;
      const o1 = d.at + d.w / 2;
      piece(cur, o0, 0, h);
      piece(o0, o1, d.h, h, false);
      // door frame
      const frameMat = d.type === 'opening' ? this.M.steel
        : glass || d.type?.startsWith('glass') ? this.M.aluminium : this.M.darkMetal;
      for (const u of [o0, o1]) {
        const [fx, fz] = at(u, fixed);
        this.box(frameMat, horiz ? 0.05 : t + 0.03, d.h, horiz ? t + 0.03 : 0.05, fx, d.h / 2, fz);
      }
      const [hx, hz] = at(d.at, fixed);
      this.box(frameMat, horiz ? d.w + 0.1 : t + 0.03, 0.05, horiz ? t + 0.03 : d.w + 0.1, hx, d.h + 0.025, hz);
      if (d.type !== 'opening') this.world.doors?.create({
        ...d,
        level: this.level,
        layerKey: this.L.key,
        x: hx,
        z: hz,
        axis: horiz ? 'x' : 'z',
        width: d.w - 0.04,
        height: d.h - 0.02,
      });
      cur = o1;
    }
    piece(cur, s1, 0, h);
  }
}
