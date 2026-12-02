import { px, pz } from '../config/buildingConfig.js';
import { deskCluster } from './common.js';

/** Sales Dept. Room — 16 workstations in two bench clusters, dashboard screen, storage. */
export function buildSales(ctx, room, r) {
  const [x0, z0, x1, z1] = r;
  const cz = (z0 + z1) / 2;
  let seats = 0;
  for (const cxPx of [100, 185]) {
    seats += deskCluster(ctx, { cx: px(cxPx), cz, rot: 0, perSide: room.capacity / 4, deskW: 1.2 });
  }
  // live sales dashboard on a stand
  ctx.place('tv', 7.3, z1 - 0.35, Math.PI, { y: 1.55, scale: [1.2, 1.2, 1.2] });
  ctx.box(ctx.M.darkMetal, 0.08, 1.2, 0.08, 7.3, 0.6, z1 - 0.3);
  ctx.box(ctx.M.darkMetal, 0.9, 0.04, 0.5, 7.3, 0.02, z1 - 0.3);
  ctx.solid(7.3, z1 - 0.3, 0.9, 0.5, 1.6);
  ctx.place('whiteboard', x1 - 0.45, z1 - 0.9, -Math.PI / 2 - 0.25);
  for (let i = 0; i < 3; i++) {
    ctx.place('filing', 0.6 + i * 0.5, z1 - 0.45, Math.PI);
  }
  ctx.solid(1.1, z1 - 0.45, 1.5, 0.6, 1.1);
  ctx.place('plant', x0 + 0.45, z0 + 0.45, 1);
  ctx.place('plant', x1 - 0.5, z0 + 0.5, 4);
  ctx.world.stats.sales = seats;
}

/**
 * Open Workstation Area — 39 seats. Desks line both long walls with a wide walkway down the middle, so the
 * Business Dept. room, the north Meeting Room and the washroom (doors in the north wall) open straight off it.
 */
export function buildWorkstation(ctx, room) {
  const W = 0.72; // desk width
  const northWall = pz(120); // north wall west of the washroom block…
  const northWallEast = pz(128); // …and in front of it
  const southWall = pz(190); // glass front of the Sales room
  const doorGap = 0.8; // half the clear width kept in front of each north door
  const doors = [px(112), px(202), px(290)]; // Business Dept., Meeting Room (North), Washroom
  let seats = 0;

  /** one row of desks against a wall, from x0 to x1 (desks only where they fit whole), chairs facing the wall */
  const row = (x0, x1, deskZ, chairsSouth) => {
    const n = Math.floor((x1 - x0) / W + 1e-6);
    if (n < 1) return;
    const cx = x0 + (n * W) / 2;
    seats += deskCluster(ctx, { cx, cz: deskZ, rot: chairsSouth ? 0 : Math.PI, perSide: n, deskW: W, sides: 1 });
  };

  // north side: rows between the doors (each door keeps a clear way in from the walkway)
  const nz = northWall + 0.42;
  const nzEast = northWallEast + 0.42;
  row(1.3, doors[0] - doorGap, nz, true);
  row(doors[0] + doorGap, doors[1] - doorGap, nz, true);
  row(doors[1] + doorGap, px(235) - 0.15, nz, true);
  row(px(235) + 0.15, doors[2] - doorGap, nzEast, true);

  // south side: along the Sales glass only — east of it the way in from the Playground stays wide open
  const sz = southWall - 0.46;
  row(1.3, px(250) - 0.35, sz, false);

  // three desks on the west end wall, facing it
  for (const z of [5.9, 6.95, 8.0]) {
    seats += deskCluster(ctx, { cx: 0.45, cz: z, rot: Math.PI / 2, perSide: 1, deskW: 1.0, sides: 1 });
  }

  ctx.place('plant', 0.5, northWall + 0.45, 2); // north-west corner, out of everyone's way
  ctx.place('waterDispenser', 20.25, 7.4, -Math.PI / 2);
  ctx.solid(20.25, 7.4, 0.35, 0.35, 1.3);
  ctx.world.stats.workstation = seats;
}
