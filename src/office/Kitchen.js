/** Kitchen, Pantry (dining), Store and Female Prayer Room */

export function buildKitchen(ctx, room, r) {
  const { M } = ctx;
  const [x0, z0, x1, z1] = r;
  const wallX = x1 - 0.07;
  const cx = wallX - 0.3;
  const runs = [z0 + 1.25, z0 + 2.25, z0 + 3.25, z0 + 4.25];
  runs.forEach((z, i) => {
    ctx.place(i === 2 ? 'sinkCabinet' : 'baseCabinet', cx, z, -Math.PI / 2);
    ctx.place('wallCabinet', wallX - 0.175, z, -Math.PI / 2, { y: 1.5 });
  });
  ctx.solid(cx, z0 + 2.75, 0.62, 4.0, 0.92);
  // splashback tiles
  ctx.box(M.wallTile, 0.02, 0.6, 4.0, wallX - 0.01, 1.2, z0 + 2.75, { cast: false });
  ctx.box(M.ledWarm, 0.04, 0.02, 3.8, wallX - 0.3, 1.47, z0 + 2.75, { cast: false });
  ctx.place('microwave', cx, runs[0], -Math.PI / 2, { y: 0.9 });
  ctx.place('coffeeMachine', cx, runs[1] - 0.2, -Math.PI / 2, { y: 0.9 });
  ctx.place('coffeeMachine', cx, runs[1] + 0.25, -Math.PI / 2, { y: 0.9, scale: [0.8, 0.8, 0.8] });
  ctx.place('fridge', wallX - 0.36, z1 - 0.5, -Math.PI / 2);
  ctx.solid(wallX - 0.36, z1 - 0.5, 0.72, 0.72, 1.8);
  // west side: water dispenser + storage shelves
  ctx.place('waterDispenser', x0 + 0.35, z0 + 0.6, Math.PI / 2);
  ctx.solid(x0 + 0.35, z0 + 0.6, 0.35, 0.35, 1.3);
  ctx.place('shelf', x0 + 0.35, z0 + 3.3, Math.PI / 2);
  ctx.place('shelf', x0 + 0.35, z0 + 4.6, Math.PI / 2);
  ctx.solid(x0 + 0.35, z0 + 3.95, 0.48, 2.5, 1.9);
  // small tea table
  ctx.place('roundTable', x0 + 1.7, z0 + 2.0, 0, { scale: [0.8, 1, 0.8] });
  ctx.place('cafeChair', x0 + 1.7, z0 + 1.35, 0);
  ctx.place('cafeChair', x0 + 1.7, z0 + 2.65, Math.PI);
  ctx.solid(x0 + 1.7, z0 + 2.0, 0.75, 0.75, 0.75);
}

export function buildPantry(ctx, room, r) {
  const { M } = ctx;
  const [x0, z0, x1] = r;
  const tables = [[14.9, 16.0], [17.4, 16.0], [14.9, 18.4]];
  let seats = 0;
  for (const [x, z] of tables) {
    ctx.place('roundTable', x, z, 0);
    ctx.solid(x, z, 0.85, 0.85, 0.75);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      ctx.place('cafeChair', x + Math.sin(a) * 0.72, z + Math.cos(a) * 0.72, a + Math.PI);
      seats++;
    }
    ctx.cylinder(M.darkMetal, 0.006, 0.9, x, 2.55, z, { seg: 6 });
    ctx.cylinder(M.black, 0.18, 0.2, x, 2.0, z, { r2: 0.28, seg: 24 });
    ctx.cylinder(M.ledWarm, 0.26, 0.01, x, 1.9, z, { seg: 24, cast: false });
  }
  // coffee counter against the meeting-room wall
  const wallX = x1 - 0.07;
  for (const z of [z0 + 0.8, z0 + 1.8, z0 + 2.8]) {
    ctx.place('baseCabinet', wallX - 0.3, z, -Math.PI / 2);
    ctx.place('wallCabinet', wallX - 0.175, z, -Math.PI / 2, { y: 1.5 });
  }
  ctx.solid(wallX - 0.3, z0 + 1.8, 0.62, 3.0, 0.92);
  ctx.place('coffeeMachine', wallX - 0.3, z0 + 0.7, -Math.PI / 2, { y: 0.9 });
  ctx.place('microwave', wallX - 0.3, z0 + 1.8, -Math.PI / 2, { y: 0.9 });
  ctx.place('waterDispenser', wallX - 0.25, z0 + 3.8, -Math.PI / 2);
  ctx.solid(wallX - 0.25, z0 + 3.8, 0.35, 0.35, 1.3);
  ctx.place('plant', x0 + 0.4, z0 + 0.45, 2);
  ctx.world.stats.pantry = seats;
}

export function buildStore(ctx, room, r) {
  const [x0, z0, x1, z1] = r;
  const w = x1 - x0;
  if (w > 3) {
    ctx.place('shelf', x0 + 0.35, z0 + 1.2, Math.PI / 2);
    ctx.place('shelf', x0 + 0.35, z0 + 2.5, Math.PI / 2);
    ctx.place('shelf', x1 - 0.35, z0 + 1.2, -Math.PI / 2);
    ctx.place('shelf', x1 - 0.35, z0 + 2.5, -Math.PI / 2);
    ctx.solid(x0 + 0.35, z0 + 1.85, 0.48, 2.6, 1.9);
    ctx.solid(x1 - 0.35, z0 + 1.85, 0.48, 2.6, 1.9);
  } else {
    ctx.place('networkSwitch', x0 + 0.5, z1 - 0.45, Math.PI);
    ctx.place('filing', x0 + 1.3, z1 - 0.4, Math.PI);
  }
}

export function buildPray(ctx, room, r) {
  const { M } = ctx;
  const [x0, z0, x1, z1] = r;
  ctx.plane(M.felt, x0 + 1.0, z0 + 0.35, x1 - 0.3, z1 - 0.3, 0.01);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      ctx.place('prayerMat', x0 + 1.8 + i * 1.45, z0 + 0.8 + j * 0.85, Math.PI / 2, { y: 0.012 });
    }
  }
  ctx.place('shelf', x0 + 0.35, z1 - 1.0, Math.PI / 2, { scale: [0.8, 0.5, 1] });
  ctx.box(M.ledWarm, 0.04, 0.03, 3.0, x1 - 0.1, 2.7, (z0 + z1) / 2, { cast: false });
}
