import * as THREE from 'three';
import { emit } from '../utils/events.js';

/**
 * Main Meeting Room — white modular conference table, mesh chairs,
 * frosted privacy strips on glass, projector screen wall (from real photos).
 */
export function buildMeeting(ctx, room, r, world) {
  const { M } = ctx;
  const [x0, z0, x1, z1] = r;
  const cx = (x0 + x1) / 2 + 0.2;
  const cz = (z0 + z1) / 2;

  // white conference table (photo: modular white top, not walnut)
  ctx.place('conferenceTable', cx, cz, 0, { scale: [1.15, 1, 1.15] });
  ctx.solid(cx, cz, 5.4, 1.5, 0.76);
  let seats = 0;
  for (let i = 0; i < 8; i++) {
    const x = cx + (i - 3.5) * 0.66;
    ctx.place('meetingChair', x, cz - 1.17, 0);
    ctx.place('meetingChair', x, cz + 1.17, Math.PI);
    seats += 2;
  }
  ctx.place('meetingChair', cx - 3.2, cz, Math.PI / 2);
  ctx.place('meetingChair', cx + 3.2, cz, -Math.PI / 2);
  seats += 2;

  // portable-style projector screen on the west wall
  ctx.box(M.white, 0.04, 1.9, 2.6, x0 + 0.14, 1.55, cz);
  ctx.box(M.aluminium, 0.05, 0.06, 2.7, x0 + 0.14, 2.52, cz);
  ctx.box(M.aluminium, 0.05, 0.06, 2.7, x0 + 0.14, 0.58, cz);
  // tripod feet hint
  ctx.box(M.black, 0.04, 1.4, 0.04, x0 + 0.2, 0.7, cz - 0.9);
  ctx.box(M.black, 0.04, 1.4, 0.04, x0 + 0.2, 0.7, cz + 0.9);

  // table projector
  ctx.box(M.white, 0.28, 0.12, 0.22, cx, 0.82, cz);
  ctx.box(M.black, 0.12, 0.04, 0.08, cx, 0.9, cz - 0.02);

  ctx.place('cabinet', x0 + 0.35, cz - 2.2, Math.PI / 2, { scale: [0.9, 0.8, 1] });
  ctx.solid(x0 + 0.35, cz - 2.2, 0.5, 1.4, 0.62);

  // frosted privacy strips on the east glass wall (vertical banding)
  for (let i = 0; i < 8; i++) {
    const zz = z0 + 0.35 + i * ((z1 - z0 - 0.7) / 7);
    ctx.box(M.frosted, 0.02, 2.4, 0.18, x1 - 0.08, 1.35, zz, { cast: false });
  }

  // acoustic panels on the south wall
  for (const dx of [-2.9, 2.9]) {
    ctx.box(M.felt, 2.2, 1.7, 0.05, cx + dx, 1.55, z1 - 0.1);
  }
  ctx.box(M.ledWarm, x1 - x0 - 0.6, 0.03, 0.06, (x0 + x1) / 2, 2.92, z1 - 0.12, { cast: false });
  ctx.box(M.ledWarm, 0.06, 0.03, z1 - z0 - 0.6, x0 + 0.12, 2.92, cz, { cast: false });
  // wall fan (photo detail)
  ctx.place('acUnit', x0 + 0.25, z0 + 0.5, Math.PI / 2, { y: 2.55 });
  ctx.place('plant', x1 - 0.45, z1 - 0.45, 4);
  ctx.place('plant', x0 + 0.45, z0 + 0.45, 9);
  world.stats.meeting = seats;

  world.interactions.add({
    id: 'inspect:meeting',
    position: new THREE.Vector3(cx - 1.5, ctx.y + 1.1, cz - 1.6),
    radius: 2.6,
    prompt: 'Press E to Inspect Meeting Room',
    action: () => emit('room:inspect', { ...room, info: `${room.info} ${seats} seats modelled.` }),
  });
}
