import * as THREE from 'three';
import { OPERATIONS } from '../config/officeLayout.js';
import { px, pz } from '../config/buildingConfig.js';
import { deskCluster } from './common.js';
import { emit } from '../utils/events.js';

/**
 * Operations Area — MakTech open-plan floor:
 * desk columns, red central carpet runner, yellow trellis ceiling, wall fans.
 */
export function buildOperations(ctx, room, r, world) {
  const { M } = ctx;
  const [x0, z0, x1, z1] = r;
  const dw = OPERATIONS.deskWidth;
  let seats = 0;
  const blocks = [];
  for (const colPx of OPERATIONS.columnsPx) {
    const cx = px(colPx);
    for (const blk of OPERATIONS.blocks) {
      const len = blk.perSide * dw;
      const cz = pz(blk.y0) + len / 2;
      seats += deskCluster(ctx, { cx, cz, rot: Math.PI / 2, perSide: blk.perSide, deskW: dw });
      blocks.push({ cx, cz, len });
    }
    // planter capping each north block
    const nb = OPERATIONS.blocks[0];
    const endZ = pz(nb.y0) + nb.perSide * dw + 0.45;
    ctx.place('planterBox', cx, endZ, 0, { scale: [1.2, 1, 1] });
    ctx.solid(cx, endZ, 2.4, 0.6, 0.6);
  }

  // red carpet runner down the central aisle (matches real MakTech ops photos)
  const runnerX0 = px(OPERATIONS.columnsPx[1]) - 1.1;
  const runnerX1 = px(OPERATIONS.columnsPx[2]) + 1.1;
  if (M.carpetRed) {
    ctx.plane(M.carpetRed, runnerX0, z0 + 0.4, runnerX1, z1 - 0.4, 0.011);
    // dark stripe edges
    ctx.plane(M.black, runnerX0 - 0.08, z0 + 0.4, runnerX0, z1 - 0.4, 0.012);
    ctx.plane(M.black, runnerX1, z0 + 0.4, runnerX1 + 0.08, z1 - 0.4, 0.012);
  }

  // yellow slatted trellis + spot cans along the aisle (signature ceiling feature)
  const ceil = world.ctx(ctx.level, `ceil${ctx.level}`);
  const aisleX = (runnerX0 + runnerX1) / 2;
  for (let i = 0; i < 6; i++) {
    const az = z0 + 2.2 + i * ((z1 - z0 - 4) / 5);
    const len = 2.4;
    const wid = runnerX1 - runnerX0 - 0.2;
    // outer frame
    ceil.box(M.yellowSlat ?? M.cableYellow, wid, 0.06, len, aisleX, 2.78, az, { cast: false });
    // slat ribs
    for (let s = 0; s < 7; s++) {
      const sx = aisleX - wid / 2 + 0.18 + s * ((wid - 0.36) / 6);
      ceil.box(M.yellowSlat ?? M.cableYellow, 0.06, 0.08, len - 0.1, sx, 2.72, az, { cast: false });
    }
    // recessed can lights
    for (const dz of [-0.55, 0.55]) {
      ceil.box(M.black, 0.18, 0.04, 0.18, aisleX, 2.68, az + dz, { cast: false });
      ceil.box(M.ledWarm, 0.12, 0.02, 0.12, aisleX, 2.66, az + dz, { cast: false });
    }
  }

  // long black pendant bars over desk rows
  const aisles = OPERATIONS.columnsPx.slice(0, -1).map((c, i) => (px(c) + px(OPERATIONS.columnsPx[i + 1])) / 2);
  for (const ax of [px(OPERATIONS.columnsPx[0]) - 3.0, ...aisles, px(OPERATIONS.columnsPx[3]) + 3.0]) {
    for (const az of [8.4, 13.2, 18.5, 22.6]) {
      ceil.box(M.black, 2.4, 0.04, 0.08, ax, 2.55, az, { cast: false });
      ceil.box(M.ledWarm, 2.2, 0.02, 0.04, ax, 2.53, az, { cast: false });
    }
  }

  // ceiling cassette air-conditioners between the desk columns
  for (const ax of [px(OPERATIONS.columnsPx[0]) - 3.0, ...aisles]) {
    for (const az of [8.4, 13.2, 22.6]) {
      ceil.box(M.white, 0.84, 0.05, 0.84, ax, 2.975, az, { cast: false });
      ceil.box(M.black, 0.5, 0.01, 0.5, ax, 2.948, az, { cast: false });
      ceil.box(M.skirting, 0.78, 0.008, 0.06, ax, 2.947, az - 0.36, { cast: false });
      ceil.box(M.skirting, 0.78, 0.008, 0.06, ax, 2.947, az + 0.36, { cast: false });
    }
  }

  // presentation / dashboard screens on the west wall (ops briefings)
  ctx.place('tv', x0 + 0.12, 7.5, Math.PI / 2, { y: 1.65, scale: [1.5, 1.5, 1.5] });
  ctx.place('tv', x0 + 0.12, 15.0, Math.PI / 2, { y: 1.65, scale: [1.2, 1.2, 1.2] });
  ctx.place('cabinet', x0 + 0.3, 24.0, Math.PI / 2, { scale: [0.8, 1, 1] });
  ctx.solid(x0 + 0.3, 24.0, 0.5, 1.3, 0.8);
  for (const [x, z] of [[x1 - 0.5, z0 + 0.5], [x1 - 0.5, z1 - 0.5], [x0 + 0.5, z0 + 0.6], [x1 - 0.5, 18.6]]) {
    ctx.place('plant', x, z, x + z);
    ctx.solid(x, z, 0.5, 0.5, 1.2);
  }
  // wall AC / oscillating fans along east glazing (as in photos)
  for (const z of [9, 15, 22]) ctx.place('acUnit', x1 - 0.3, z, -Math.PI / 2, { y: 2.6 });

  world.stats.operations = seats;
  world.operationsBlocks = blocks;
  world.interactions.add({
    id: 'inspect:operations',
    position: new THREE.Vector3(x0 + 2.0, ctx.y + 1.2, 18.6),
    radius: 2.4,
    needsFacing: false,
    prompt: 'Press E for Operations Area info',
    action: () => emit('room:inspect', { ...room, info: `${room.info} (${seats} workstations modelled.)` }),
  });
}
