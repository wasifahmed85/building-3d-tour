import * as THREE from 'three';

/**
 * Washroom: toilet cubicles with partitions, vanity basins with mirrors,
 * tiled walls and an extract vent. Layout driven by room.washroom
 * { cubicles: 'west'|'east', basins: 'west'|'east'|'north' }.
 */
export function buildWashroom(ctx, room, r, world) {
  const { M } = ctx;
  const [x0, z0, x1, z1] = r;
  const cfg = room.washroom;
  const t = 0.075;

  // tiled cladding on the cubicle wall and basin wall
  const clad = (side) => {
    if (side === 'west') ctx.box(M.wallTile, 0.02, 2.4, z1 - z0 - 0.2, x0 + t + 0.01, 1.2, (z0 + z1) / 2, { cast: false });
    if (side === 'east') ctx.box(M.wallTile, 0.02, 2.4, z1 - z0 - 0.2, x1 - t - 0.01, 1.2, (z0 + z1) / 2, { cast: false });
    if (side === 'north') ctx.box(M.wallTile, x1 - x0 - 0.2, 2.4, 0.02, (x0 + x1) / 2, 1.2, z0 + t + 0.01, { cast: false });
  };
  clad(cfg.cubicles);
  clad(cfg.basins);

  // cubicles along a west/east wall
  const depth = 1.45;
  const width = 1.25;
  const n = Math.min(3, Math.floor((z1 - z0 - 0.4) / width));
  const west = cfg.cubicles === 'west';
  const wallX = west ? x0 + t : x1 - t;
  const frontX = west ? wallX + depth : wallX - depth;
  const zs = z0 + 0.2;
  for (let i = 0; i <= n; i++) {
    const z = zs + i * width;
    ctx.box(M.white, depth, 2.0, 0.04, (wallX + frontX) / 2, 1.15, z);
    ctx.solid((wallX + frontX) / 2, z, depth, 0.05, 2.15);
  }
  for (let i = 0; i < n; i++) {
    const zc = zs + (i + 0.5) * width;
    // front panel with ajar door
    ctx.box(M.white, 0.04, 2.0, 0.22, frontX, 1.15, zc - width / 2 + 0.13);
    ctx.box(M.white, 0.04, 0.2, width, frontX, 2.05, zc);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.8, width - 0.3), M.white);
    const pivot = new THREE.Group();
    pivot.position.set(frontX, ctx.y + 0.15, zc - width / 2 + 0.24);
    door.position.set(0, 0.9, (width - 0.3) / 2);
    pivot.rotation.y = (west ? 1 : -1) * 0.55;
    pivot.add(door);
    door.castShadow = true;
    ctx.group.add(pivot);
    ctx.place('toilet', wallX + (west ? 0.35 : -0.35), zc, west ? Math.PI / 2 : -Math.PI / 2);
  }

  // basins + mirrors
  const nb = 2;
  for (let i = 0; i < nb; i++) {
    let x;
    let z;
    let rot;
    let mx;
    let mz;
    if (cfg.basins === 'north') {
      x = Math.max(frontX + 0.9, (x0 + x1) / 2 + 0.3) + i * 0.75;
      z = z0 + t + 0.25;
      rot = 0;
      mx = x; mz = z0 + t + 0.012;
    } else {
      const east = cfg.basins === 'east';
      x = east ? x1 - t - 0.25 : x0 + t + 0.25;
      z = z0 + 1.2 + i * 0.8;
      rot = east ? -Math.PI / 2 : Math.PI / 2;
      mx = east ? x1 - t - 0.012 : x0 + t + 0.012; mz = z;
    }
    ctx.place('washBasin', x, z, rot);
    ctx.solid(x, z, 0.6, 0.6, 0.9, 0, rot);
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.9), M.mirror);
    mirror.position.set(mx, ctx.y + 1.55, mz);
    mirror.rotation.y = rot;
    ctx.group.add(mirror);
  }
  // extract vent
  const ceil = world.ctx(ctx.level, `ceil${ctx.level}`);
  ceil.box(M.white, 0.35, 0.02, 0.35, (x0 + x1) / 2 + 0.6, 2.97, (z0 + z1) / 2, { cast: false });
  ceil.box(M.black, 0.25, 0.006, 0.25, (x0 + x1) / 2 + 0.6, 2.958, (z0 + z1) / 2, { cast: false });
}
