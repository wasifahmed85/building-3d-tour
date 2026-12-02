import * as THREE from 'three';
import { worldUV } from '../utils/Batcher.js';

/**
 * Street-level surroundings: road, pavements, entrance plaza, landscaping,
 * street furniture, parked cars and a ring of neighbouring buildings.
 * (Provisional context — replace with real site references when available.)
 */
export function buildExterior(world) {
  const ctx = world.ctx(0, 'exterior');
  const { M } = world;
  const b = ctx.batch;

  // ground collider (everything outside walks on y = 0)
  world.physics.box(27, -0.5, 15, 400, 0.5, 400);

  // grass, road, pavements, plaza
  b.plane(M.grass, -300, -300, 350, 330, -0.03);
  b.plane(M.asphalt, -300, -27, 350, -14, -0.01);
  b.plane(M.pavers, -300, -14, 350, -8, 0.0);
  b.plane(M.pavers, -8, -8, 62, 38, 0.002);
  b.plane(M.asphalt, -300, -60, 350, -49, -0.01); // far street
  for (let x = -290; x < 340; x += 6) b.box(M.roadLine, 3, 0.01, 0.15, x, 0.0, -20.5, { cast: false });
  b.box(M.roadLine, 650, 0.01, 0.12, 25, 0.0, -26.2, { cast: false });
  b.box(M.roadLine, 650, 0.01, 0.12, 25, 0.0, -14.8, { cast: false });
  b.box(M.curb, 650, 0.15, 0.25, 25, 0.075, -14.1, { cast: false });
  // zebra crossing in front of the entrance
  for (let i = 0; i < 8; i++) b.box(M.roadLine, 3.2, 0.012, 0.5, 30, 0.0, -15.6 - i * 1.4, { cast: false });

  // planting beds & trees
  const trees = [];
  for (let x = -40; x <= 100; x += 10) if (x < 22 || x > 38) trees.push([x, -12.6]);
  for (let z = 4; z <= 34; z += 9) { trees.push([-5, z]); trees.push([59, z]); }
  for (let x = 16; x <= 52; x += 9) trees.push([x, 35]);
  trees.forEach(([x, z], i) => {
    ctx.place('tree', x, z, i * 1.7, { scale: [0.9 + (i % 3) * 0.12, 0.9 + (i % 4) * 0.1, 0.9 + (i % 3) * 0.12] });
    b.box(M.concrete, 1.6, 0.18, 1.6, x, 0.09, z, { cast: false });
    world.physics.box(x, 1, z, 0.25, 1, 0.25);
  });
  for (const x of [8, 18, 42, 52]) {
    ctx.place('planterBox', x, -4.2, 0);
    world.physics.box(x, 0.25, -4.2, 1.0, 0.25, 0.3);
  }

  // street lamps & benches
  for (let x = -36; x <= 100; x += 18) {
    ctx.place('streetLamp', x, -13.6, Math.PI);
    world.physics.box(x, 1, -13.6, 0.12, 1, 0.12);
  }
  for (const x of [5, 15, 45, 55]) {
    ctx.place('bench', x, -10.5, Math.PI);
    world.physics.box(x, 0.4, -10.5, 0.9, 0.4, 0.3);
  }
  // bollards protecting the entrance
  for (let i = 0; i < 8; i++) b.cylinder(M.darkMetal, 0.09, 0.9, 25 + i * 1.45, 0.45, -7.6, { seg: 12 });

  // parked & passing cars (static) — colour per instance
  const carCols = [0xe9e9e9, 0x1d2a44, 0x7b1d1d, 0x2b2b2b, 0xb7b9bc, 0x35506b, 0xc7b38a];
  const cars = [[-30, -16.2, 1], [-18, -16.2, 1], [8, -16.2, 1], [52, -16.2, 1], [64, -16.2, 1], [-5, -24.5, -1], [40, -24.5, -1], [88, -24.5, -1]];
  cars.forEach(([x, z, d], i) => {
    ctx.place('car', x, z, d > 0 ? Math.PI / 2 : -Math.PI / 2, { color: carCols[i % carCols.length] });
    world.physics.box(x, 0.8, z, 2.3, 0.8, 0.95);
  });

  // neighbouring buildings (simple massing with window texture)
  const blocks = [
    [-70, -72, 30, 24, 38], [-32, -74, 28, 26, 24], [5, -76, 26, 26, 46], [40, -72, 30, 22, 30], [78, -74, 26, 26, 52],
    [116, -70, 30, 24, 28], [-72, 10, 26, 34, 30], [-70, 55, 30, 30, 20], [118, 0, 30, 30, 42], [120, 48, 28, 32, 24],
    [-20, 92, 34, 26, 26], [25, 98, 30, 30, 40], [72, 92, 30, 26, 22], [-110, -20, 30, 30, 18], [160, -30, 30, 30, 36],
  ];
  const cityGroup = ctx.group;
  for (const [x, z, w, d, h] of blocks) {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, h / 2, z);
    worldUV(g, M.city.userData.uvSize);
    const m = new THREE.Mesh(g, M.city);
    m.castShadow = false;
    m.receiveShadow = true;
    cityGroup.add(m);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.8, d + 0.6), M.facadePanel);
    cap.position.set(x, h + 0.4, z);
    cityGroup.add(cap);
  }
}
