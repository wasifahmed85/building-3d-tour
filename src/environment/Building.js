import * as THREE from 'three';
import { BUILDING, CORE, px, pz, levelY } from '../config/buildingConfig.js';
import { subtract } from '../utils/rects.js';
import { makeLabel, makeSign } from '../utils/Labels.js';

const H = BUILDING.floorHeight;
export const FOOTPRINT = BUILDING.footprintPx.map(([x, y]) => [px(x), pz(y)]);
// The L-shaped outline as two rectangles
export const FOOTPRINT_RECTS = [
  [FOOTPRINT[0][0], FOOTPRINT[0][1], FOOTPRINT[1][0], FOOTPRINT[4][1]],
  [FOOTPRINT[4][0], FOOTPRINT[4][1], FOOTPRINT[2][0], FOOTPRINT[2][1]],
];
export const BUILDING_CENTER = new THREE.Vector3(
  (FOOTPRINT[0][0] + FOOTPRINT[1][0]) / 2, 0, (FOOTPRINT[0][1] + FOOTPRINT[2][1]) / 2,
);

export const SHAFT_RECT = [CORE.shaft.x0, CORE.shaft.z0, CORE.shaft.x1, CORE.shaft.z1];
export const STAIR_VOID = [CORE.stair.x0, CORE.stair.z0, CORE.stair.x1, CORE.stair.zLanding];

export function edges() {
  return FOOTPRINT.map((a, i) => {
    const b = FOOTPRINT[(i + 1) % FOOTPRINT.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    return { a, b, dir: [dx / len, dz / len], n: [dz / len, -dx / len], len, horiz: Math.abs(dz) < 1e-6, i };
  });
}

/** Slab holes per level (lift shaft everywhere above G; stair void on the climbing floors) */
export function slabHoles(level) {
  const holes = [];
  if (level >= 1) holes.push(SHAFT_RECT);
  if (level === 7 || level === 8) holes.push(STAIR_VOID);
  return holes;
}

/**
 * Nine-storey shell: slabs, curtain wall, spandrels, aluminium fins, roof,
 * perimeter collisions and the main entrance.
 */
export function buildBuilding(world, { levels = [BUILDING.officeLevel, BUILDING.storeys] } = {}) {
  const { M, physics } = world;
  const E = edges();
  const entrance = BUILDING.entrance;

  for (const L of levels) {
    const ctx = world.ctx(L, L === BUILDING.storeys ? 'roof' : `shell${L}`);
    const b = ctx.batch;
    const y = levelY(L);

    // ---- slab
    if (L >= 1) {
      const rects = subtract(FOOTPRINT_RECTS, slabHoles(L));
      for (const r of rects) {
        b.boxMinMax(M.concrete, r[0], y - BUILDING.slabThickness, r[1], r[2], y, r[3], { cast: false });
        if (L === 6 || L === 8 || L === BUILDING.storeys) {
          physics.boxMinMax(r[0], y - BUILDING.slabThickness, r[1], r[2], y, r[3]);
        }
      }
    }

    if (L === BUILDING.storeys) {
      buildRoof(ctx, E);
      continue;
    }

    for (const e of E) {
      const runs = L === 0 && e.i === 0
        ? [[0, entrance.x0 - e.a[0]], [entrance.x1 - e.a[0], e.len]]
        : [[0, e.len]];
      const along = (s, off = 0) => [e.a[0] + e.dir[0] * s + e.n[0] * off, e.a[1] + e.dir[1] * s + e.n[1] * off];
      const piece = (mat, s0, s1, y0, y1, thick, off = 0, opts) => {
        const [cx, cz] = along((s0 + s1) / 2, off);
        const l = s1 - s0;
        b.box(mat, e.horiz ? l : thick, y1 - y0, e.horiz ? thick : l, cx, (y0 + y1) / 2, cz, opts);
      };

      // spandrel band at this floor (covers slab edge, gives an interior sill)
      if (L >= 1) piece(M.facadePanel, 0, e.len, y - 0.3, y + 0.55, 0.34, 0, { cast: false });
      else piece(M.stone, 0, e.len, 0, 0.06, 0.4, 0.05, { cast: false });

      // curtain wall glass
      const g0 = L === 0 ? 0.06 : y + 0.55;
      const g1 = y + H - 0.3;
      for (const [s0, s1] of runs) piece(M.facadeGlass, s0, s1, L === 0 ? g0 : g0, g1, 0.025, 0, { cast: false });
      if (L === 0 && e.i === 0) {
        // transom glass above the entrance doors
        piece(M.facadeGlass, entrance.x0 - e.a[0], entrance.x1 - e.a[0], entrance.height, g1, 0.025, 0, { cast: false });
      }

      // vertical aluminium fins every 1.5 m
      const n = Math.round(e.len / 1.5);
      for (let k = 0; k <= n; k++) {
        const s = (e.len * k) / n;
        const [fx, fz] = along(s, 0.12);
        const inGap = L === 0 && e.i === 0 && fx > entrance.x0 - 0.1 && fx < entrance.x1 + 0.1;
        if (inGap) continue;
        const mat = L === 0 && k % 3 === 0 ? M.stone : M.aluminium;
        const w = L === 0 && k % 3 === 0 ? 0.45 : 0.07;
        b.box(mat, e.horiz ? w : 0.24, H, e.horiz ? 0.24 : w, fx, y + H / 2, fz, { cast: L !== 0 });
      }

      // closed blinds behind glass on floors that are not part of the visitor route
      const blinds = L >= 1 && L !== BUILDING.officeLevel;
      if (blinds) piece(M.blinds, 0, e.len, y + 0.55, y + 3.0, 0.02, -0.35, { cast: false });
      if (L === 0 && e.i !== 0) piece(M.blinds, 0, e.len, 0.4, 3.0, 0.02, -0.35, { cast: false });
      if (L === 0 && e.i === 0) {
        // ground floor: lobby is glazed, the remaining shopfronts have blinds
        piece(M.blinds, 0, 15.5, 0.4, 3.0, 0.02, -0.35, { cast: false });
        piece(M.blinds, 40.5, e.len, 0.4, 3.0, 0.02, -0.35, { cast: false });
      }

      // 8th floor highlight: glowing band
      if (L === BUILDING.officeLevel) {
        piece(M.accentGlow, 0, e.len, y + 0.5, y + 0.58, 0.04, 0.2, { cast: false });
        piece(M.accentGlow, 0, e.len, y + H - 0.36, y + H - 0.3, 0.04, 0.2, { cast: false });
      }
    }
  }

  // ---- perimeter collisions for the modelled storeys
  for (const L of levels) {
    if (L === BUILDING.storeys) continue;
    const y0 = levelY(L);
    for (const e of E) {
      const cx = (e.a[0] + e.b[0]) / 2;
      const cz = (e.a[1] + e.b[1]) / 2;
      physics.box(cx, y0 + H / 2, cz, e.horiz ? e.len / 2 : 0.15, H / 2 + 0.6, e.horiz ? 0.15 : e.len / 2);
    }
    // ceiling plane: keeps the third-person camera below the ceiling
    for (const r of FOOTPRINT_RECTS) physics.boxMinMax(r[0], y0 + BUILDING.ceilingHeight - 0.02, r[1], r[2], y0 + BUILDING.ceilingHeight + 0.1, r[3]);
  }
  if (levels.includes(0)) buildEntrance(world);
  return { edges: E };
}

function buildRoof(ctx, E) {
  const { M } = ctx;
  const y = ctx.y;
  for (const e of E) {
    const [cx, cz] = [(e.a[0] + e.b[0]) / 2 - e.n[0] * 0.1, (e.a[1] + e.b[1]) / 2 - e.n[1] * 0.1];
    ctx.batch.box(M.facadePanel, e.horiz ? e.len : 0.3, 1.2, e.horiz ? 0.3 : e.len, cx, y + 0.6, cz);
    ctx.batch.box(M.aluminium, e.horiz ? e.len : 0.36, 0.06, e.horiz ? 0.36 : e.len, cx, y + 1.22, cz);
  }
  // lift overrun, stair head-house, plant
  ctx.batch.boxMinMax(M.concrete, CORE.x0, y, 0.2, CORE.x1, y + 3.4, CORE.z1);
  ctx.batch.boxMinMax(M.darkMetal, 34, y, 6, 40, y + 1.8, 10);
  ctx.batch.boxMinMax(M.darkMetal, 42, y, 6, 46, y + 1.8, 10);
  ctx.batch.cylinder(M.white, 1.4, 2.6, 10, y + 1.3, 6, { seg: 24 });
  for (let i = 0; i < 6; i++) ctx.batch.boxMinMax(M.brushedSteel, 20 + i * 4, y, 18, 22.4 + i * 4, y + 1.2, 20.5);
}

function buildEntrance(world) {
  const { M } = world;
  const ctx = world.ctx(0, 'shell0');
  const e = BUILDING.entrance;
  const cx = (e.x0 + e.x1) / 2;
  // canopy
  ctx.box(M.facadePanel, 9, 0.28, 3.6, cx, 3.35, -1.8);
  ctx.box(M.ledWarm, 8.6, 0.02, 0.06, cx, 3.2, -3.5, { cast: false });
  for (let i = 0; i < 5; i++) ctx.box(M.ledWarm, 0.18, 0.02, 0.18, cx - 3.2 + i * 1.6, 3.2, -1.8, { cast: false });
  // stone portal
  for (const x of [e.x0 - 0.45, e.x1 + 0.45]) {
    ctx.box(M.stone, 0.8, 3.3, 0.7, x, 1.65, -0.2);
    world.physics.box(x, 1.65, -0.2, 0.4, 1.65, 0.35);
  }
  // entrance mat & doors
  ctx.box(M.black, 3.4, 0.01, 2.2, cx, 0.006, -1.2, { cast: false });
  world.doors.create({
    id: 'd-main', label: 'Main Entrance', type: 'glassDouble', level: 0, layerKey: 'shell0',
    x: cx, z: 0, axis: 'x', width: e.x1 - e.x0 - 0.1, height: e.height - 0.05, sign: false,
    prompt: 'Main entrance — opens automatically',
  });
  const sign = makeSign('maktech', { width: 3.2, height: 0.4, bg: '#15191f', accent: '#e84e23' });
  sign.position.set(cx, 3.0, -0.3);
  sign.rotation.y = Math.PI;
  ctx.add(sign);
  // street-facing office marker
  const lab = makeLabel('maktech — 8th Floor', { scale: 4.5, sub: 'Lift to 6th · Stairs to 8th', accent: '#e84e23' });
  lab.position.set(cx, levelY(8) + 1.8, -3.2);
  world.layer('exterior').group.add(lab);
  world.officeMarker = lab;
}
