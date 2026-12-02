/**
 * Shared interior building blocks: ceilings with light grids, workstation
 * clusters, wall-mounted items. Used by every floor builder.
 */

/** Suspended ceiling over rects + instanced LED panels on a grid */
export function buildCeiling(world, level, rects, { height = 3.0, spacing = 2.4, lights = true, skip = [] } = {}) {
  const ctx = world.ctx(level, `ceil${level}`);
  for (const r of rects) {
    ctx.box(world.M.ceiling, r[2] - r[0], 0.04, r[3] - r[1], (r[0] + r[2]) / 2, height + 0.02, (r[1] + r[3]) / 2, { cast: false });
    if (!lights) continue;
    for (let x = r[0] + spacing / 2; x < r[2] - 0.3; x += spacing) {
      for (let z = r[1] + spacing / 2; z < r[3] - 0.3; z += spacing) {
        if (skip.some((s) => x > s[0] && x < s[2] && z > s[1] && z < s[3])) continue;
        ctx.place('lightPanel', x, z, 0, { y: height - 0.012 });
      }
    }
  }
  return ctx;
}

/** local (u along row, v across) -> world, rotated by rot about Y (Three.js convention) */
export function local(cx, cz, rot, u, v) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return [cx + u * c + v * s, cz - u * s + v * c];
}

/**
 * Back-to-back bench cluster: perSide desks on each side of a spine.
 * rot = 0 → rows run along X; rot = PI/2 → rows run along Z.
 * Returns the number of seats.
 */
export function deskCluster(ctx, { cx, cz, rot = 0, perSide, deskW = 1.2, sides = 2, computers = true, collide = true }) {
  const depth = 0.72; // small gap so the two privacy screens don't overlap
  const sx = deskW / 1.2;
  let seats = 0;
  const sideList = sides === 2 ? [1, -1] : [1];
  for (const side of sideList) {
    for (let i = 0; i < perSide; i++) {
      const u = (i - (perSide - 1) / 2) * deskW;
      const v = side * depth / 2;
      const [x, z] = local(cx, cz, rot, u, sides === 2 ? v : 0);
      const face = rot + (side === 1 ? 0 : Math.PI); // desk front (user side) points away from spine
      ctx.place('desk', x, z, face, { scale: [sx, 1, 1] });
      if (computers) ctx.place('computer', x, z, face);
      const [chx, chz] = local(cx, cz, rot, u + (i % 2 ? 0.05 : -0.05), (sides === 2 ? v : 0) + side * 0.62);
      const chairRot = face + Math.PI + (((i * 7) % 5) - 2) * 0.08;
      ctx.place('chair', chx, chz, chairRot);
      (ctx.world.seats ??= []).push({ x: chx, z: chz, rot: chairRot, level: ctx.level });
      const col = ctx.solid(chx, chz, 0.5, 0.5, 1.0);
      ctx.world.physics.cameraIgnore.add(col.handle);
      seats++;
    }
  }
  if (collide) {
    const len = perSide * deskW;
    const d = sides === 2 ? depth * 2 : depth;
    ctx.solid(cx, cz, rot % Math.PI === 0 ? len : d, rot % Math.PI === 0 ? d : len, 0.76);
  }
  return seats;
}

/** Wall-mounted object helper: n = inward normal of the wall ('n','s','e','w') */
export function wallRot(facing) {
  // model front (+Z) should point in `facing` direction
  return { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[facing];
}
