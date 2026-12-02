/**
 * Walkable-area grid for NPC path finding, built from the SAME Rapier colliders the visitor collides with
 * (walls, glass, furniture, seated colleagues). Doors are ignored on purpose — they are kinematic bodies
 * that open for whoever walks up to them.
 *
 * The receptionist therefore can never be routed through anything the visitor cannot walk through.
 */

/** shortest distance from point p to segment a–b */
function segDist(a, b, p) {
  const vx = b.x - a.x;
  const vz = b.z - a.z;
  const L2 = vx * vx + vz * vz;
  const t = L2 ? Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.z - a.z) * vz) / L2)) : 0;
  return Math.hypot(a.x + vx * t - p.x, a.z + vz * t - p.z);
}

export class NavGrid {
  /**
   * @param {import('../core/Physics.js').Physics} physics
   * @param {{x0:number,z0:number,x1:number,z1:number,y:number,cell?:number,radius?:number}} o
   */
  constructor(physics, o) {
    this.physics = physics;
    this.cell = o.cell ?? 0.2;
    this.x0 = o.x0;
    this.z0 = o.z0;
    this.w = Math.ceil((o.x1 - o.x0) / this.cell);
    this.h = Math.ceil((o.z1 - o.z0) / this.cell);
    this.y = o.y;
    this.radius = o.radius ?? 0.3;
    this.blocked = new Uint8Array(this.w * this.h);
  }

  build() {
    const { R, world } = this.physics;
    const shape = new R.Cylinder(0.65, this.radius); // half-height, radius — tall enough to hit furniture, below the ceiling
    const rot = { x: 0, y: 0, z: 0, w: 1 };
    const predicate = (c) => !c.parent(); // static level geometry only (doors, people & the visitor are kinematic bodies)
    let blocked = 0;
    for (let j = 0; j < this.h; j++) {
      for (let i = 0; i < this.w; i++) {
        const pos = { x: this.x0 + (i + 0.5) * this.cell, y: this.y + 0.85, z: this.z0 + (j + 0.5) * this.cell };
        let hit = false;
        world.intersectionsWithShape(pos, rot, shape, () => { hit = true; return false; }, undefined, undefined, undefined, undefined, predicate);
        if (hit) { this.blocked[j * this.w + i] = 1; blocked++; }
      }
    }
    this.blockedCount = blocked;
    return this;
  }

  /** Mark a rectangle walkable. Used for known-good strips the discrete grid cannot resolve (e.g. the corridor behind the reception desk). */
  carveFree(x0, z0, x1, z1) {
    const [i0, j0] = this.toCell(x0, z0);
    const [i1, j1] = this.toCell(x1, z1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (this.inside(i, j)) this.blocked[j * this.w + i] = 0;
  }

  toCell(x, z) { return [Math.floor((x - this.x0) / this.cell), Math.floor((z - this.z0) / this.cell)]; }
  toWorld(i, j) { return { x: this.x0 + (i + 0.5) * this.cell, z: this.z0 + (j + 0.5) * this.cell }; }
  inside(i, j) { return i >= 0 && j >= 0 && i < this.w && j < this.h; }
  free(i, j) { return this.inside(i, j) && !this.blocked[j * this.w + i]; }
  isWalkable(x, z) { const [i, j] = this.toCell(x, z); return this.free(i, j); }

  /** nearest free cell to (x,z), searching outwards (≤ maxR metres) */
  nearestFree(x, z, maxR = 1.2) {
    const [ci, cj] = this.toCell(x, z);
    if (this.free(ci, cj)) return [ci, cj];
    const R = Math.ceil(maxR / this.cell);
    for (let r = 1; r <= R; r++) {
      let best = null;
      let bd = Infinity;
      for (let dj = -r; dj <= r; dj++) {
        for (let di = -r; di <= r; di++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
          if (!this.free(ci + di, cj + dj)) continue;
          const d = di * di + dj * dj;
          if (d < bd) { bd = d; best = [ci + di, cj + dj]; }
        }
      }
      if (best) return best;
    }
    return null;
  }

  /** straight line between two world points free of obstacles? */
  lineFree(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az);
    const steps = Math.ceil(d / (this.cell * 0.5));
    for (let s = 0; s <= steps; s++) {
      const t = steps ? s / steps : 0;
      if (!this.isWalkable(ax + (bx - ax) * t, az + (bz - az) * t)) return false;
    }
    return true;
  }

  /**
   * A* with octile distance, no corner cutting, then line-of-sight "string pulling".
   * `avoid` ({x, z, r} or a list of them) makes the route keep clear of things the grid does not
   * contain — a person standing there, an open door leaf — where it can (a strong extra cost, not a wall:
   * in a doorway the route may still have to pass close by).
   * @returns {{x:number,z:number}[]|null} world waypoints (excluding the start)
   */
  findPath(ax, az, bx, bz, avoidIn = null) {
    const avoid = avoidIn ? [].concat(avoidIn) : null;
    const s = this.nearestFree(ax, az);
    const g = this.nearestFree(bx, bz);
    if (!s || !g) return null;
    const W = this.w;
    const idx = (i, j) => j * W + i;
    const gi = idx(g[0], g[1]);
    const N = this.w * this.h;
    const gScore = new Float32Array(N).fill(Infinity);
    const came = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    // binary min-heap on f
    const heap = [];
    const push = (n, f) => { heap.push([f, n]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0]; const last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1; const r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top[1]; };
    const heur = (i, j) => { const dx = Math.abs(i - g[0]); const dz = Math.abs(j - g[1]); return Math.max(dx, dz) + 0.4142 * Math.min(dx, dz); };
    const si = idx(s[0], s[1]);
    gScore[si] = 0;
    push(si, heur(s[0], s[1]));
    const D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
    let found = false;
    while (heap.length) {
      const n = pop();
      if (closed[n]) continue;
      closed[n] = 1;
      if (n === gi) { found = true; break; }
      const ci = n % W;
      const cj = (n / W) | 0;
      for (const [di, dj, c] of D) {
        const ni = ci + di;
        const nj = cj + dj;
        if (!this.free(ni, nj)) continue;
        if (di && dj && (!this.free(ci + di, cj) || !this.free(ci, cj + dj))) continue; // no corner cutting
        const nn = idx(ni, nj);
        if (closed[nn]) continue;
        let ng = gScore[n] + c;
        if (avoid) {
          const p = this.toWorld(ni, nj);
          for (const a of avoid) {
            const d = Math.hypot(p.x - a.x, p.z - a.z);
            if (d < a.r) ng += (a.w ?? 30) * (1 - d / a.r); // dearer the closer: if it must pass, it passes at the edge
          }
        }
        if (ng < gScore[nn]) { gScore[nn] = ng; came[nn] = n; push(nn, ng + heur(ni, nj)); }
      }
    }
    if (!found) return null;
    const cells = [];
    for (let n = gi; n !== -1; n = came[n]) cells.push(this.toWorld(n % W, (n / W) | 0));
    cells.reverse();
    // string pulling
    const out = [];
    let anchor = cells[0];
    let k = 1;
    while (k < cells.length) {
      let far = k;
      for (let m = cells.length - 1; m > k; m--) {
        const c = cells[m];
        if (this.lineFree(anchor.x, anchor.z, c.x, c.z) && (!avoid || avoid.every((a) => segDist(anchor, c, a) >= a.r))) { far = m; break; }
      }
      out.push(cells[far]);
      anchor = cells[far];
      k = far + 1;
    }
    return out;
  }

  /** debug: ASCII render of a region */
  ascii(x0, z0, x1, z1, step = 1) {
    const rows = [];
    for (let z = z0; z < z1; z += this.cell * step) {
      let row = '';
      for (let x = x0; x < x1; x += this.cell * step) row += this.isWalkable(x, z) ? '.' : '#';
      rows.push(row);
    }
    return rows.join('\n');
  }
}
