import { deskCluster } from './common.js';

/**
 * Enclosed rooms around Operations (3 north + 3 south) and other cellular
 * offices. `side` tells which wall the door is on ('north' rooms have their
 * door on the south wall, facing Operations, and vice versa).
 */

function doorIsSouth(room) {
  return room.side !== 'south';
}

/** Executive desk set: occupant sits with their back to the window */
function execSet(ctx, cx, r, doorSouth) {
  const [, z0, , z1] = r;
  if (doorSouth) {
    const dz = z0 + 1.75;
    ctx.place('execDesk', cx, dz, Math.PI);
    ctx.place('chair', cx, dz - 0.75, 0);
    ctx.place('meetingChair', cx - 0.5, dz + 0.85, Math.PI + 0.15);
    ctx.place('meetingChair', cx + 0.5, dz + 0.85, Math.PI - 0.15);
    ctx.solid(cx, dz, 1.8, 0.85, 0.76);
    ctx.solid(cx - 1.12, dz + 0.6, 0.5, 1.0, 0.76);
  } else {
    const dz = z1 - 1.75;
    ctx.place('execDesk', cx, dz, 0);
    ctx.place('chair', cx, dz + 0.75, Math.PI);
    ctx.place('meetingChair', cx - 0.5, dz - 0.85, 0.15);
    ctx.place('meetingChair', cx + 0.5, dz - 0.85, -0.15);
    ctx.solid(cx, dz, 1.8, 0.85, 0.76);
    ctx.solid(cx + 1.12, dz - 0.6, 0.5, 1.0, 0.76);
  }
}

export function buildDirector(ctx, room, r) {
  const [x0, z0, x1, z1] = r;
  const south = doorIsSouth(room);
  execSet(ctx, (x0 + x1) / 2 + (south ? 0.3 : -0.3), r, south);
  ctx.place('bookshelf', x1 - 0.25, south ? z0 + 0.6 : z1 - 0.6, -Math.PI / 2);
  ctx.solid(x1 - 0.25, south ? z0 + 0.6 : z1 - 0.6, 0.38, 0.92, 1.8);
  ctx.place('plant', x0 + 0.4, south ? z1 - 0.5 : z0 + 0.5, 3);
}

export function buildDualDirector(ctx, room, r) {
  const [x0, , x1] = r;
  const south = doorIsSouth(room);
  execSet(ctx, x0 + 2.0, r, south);
  execSet(ctx, x1 - 2.5, r, south);
  ctx.place('plant', (x0 + x1) / 2 - 0.2, south ? r[1] + 0.5 : r[3] - 0.5, 1);
}

export function buildCEO(ctx, room, r) {
  const { M } = ctx;
  const [x0, z0, x1, z1] = r;
  const cx = (x0 + x1) / 2;
  execSet(ctx, cx, r, true);

  // blue carpet under the desk zone (matches CEO office photo)
  if (M.carpetBlue) {
    ctx.plane(M.carpetBlue, x0 + 0.15, z0 + 0.15, x1 - 0.15, z1 - 0.15, 0.01);
  }

  // geometric wood feature panel on the north wall
  ctx.box(M.slats, 2.4, 2.6, 0.05, cx - 2.4, 1.35, z0 + 0.08);
  // lit shelving / cabinetry backdrop behind the desk
  ctx.box(M.slats, 3.2, 0.9, 0.4, cx + 1.2, 0.45, z0 + 0.35);
  ctx.box(M.skirting, 3.2, 1.4, 0.38, cx + 1.2, 1.75, z0 + 0.35);
  for (const dx of [-1.0, 0, 1.0]) {
    ctx.box(M.ledWarm, 0.9, 0.03, 0.3, cx + 1.2 + dx, 1.05, z0 + 0.4, { cast: false });
    ctx.box(M.wood, 0.85, 0.02, 0.32, cx + 1.2 + dx, 1.4, z0 + 0.42);
  }

  // lounge corner
  ctx.place('sofa', x1 - 0.55, (z0 + z1) / 2, -Math.PI / 2);
  ctx.solid(x1 - 0.55, (z0 + z1) / 2, 0.85, 1.8, 0.8);
  ctx.place('armchair', x1 - 2.1, z1 - 0.8, Math.PI * 0.8);
  ctx.place('roundTable', x1 - 1.6, (z0 + z1) / 2, 0, { scale: [0.7, 0.6, 0.7] });
  ctx.solid(x1 - 1.6, (z0 + z1) / 2, 0.65, 0.65, 0.45);
  ctx.place('bookshelf', x0 + 0.25, z0 + 1.0, Math.PI / 2);
  ctx.place('bookshelf', x0 + 0.25, z0 + 1.95, Math.PI / 2);
  ctx.solid(x0 + 0.25, z0 + 1.475, 0.38, 1.9, 1.8);
  ctx.place('plant', x0 + 0.45, z1 - 0.5, 5);
  // dual monitors on desk (photo)
  ctx.place('tv', cx - 0.35, z0 + 1.55, Math.PI, { y: 1.05, scale: [0.55, 0.55, 0.55] });
  ctx.place('tv', cx + 0.45, z0 + 1.55, Math.PI, { y: 1.05, scale: [0.45, 0.55, 0.45] });
  ctx.place('acUnit', x1 - 0.35, z0 + 1.2, -Math.PI / 2, { y: 2.55 });
}

export function buildTeam(ctx, room, r) {
  const [x0, z0, x1, z1] = r;
  const south = doorIsSouth(room);
  const cz = south ? z0 + 1.95 : z1 - 1.85;
  const cx = (x0 + x1) / 2 + (room.teamOffset ?? 0);
  const seats = deskCluster(ctx, { cx, cz, rot: 0, perSide: room.teamSeats ?? 3, deskW: 1.2 });
  ctx.place('bookshelf', x0 + 0.25, south ? z1 - 0.8 : z0 + 0.8, Math.PI / 2);
  ctx.solid(x0 + 0.25, south ? z1 - 0.8 : z0 + 0.8, 0.38, 0.92, 1.8);
  ctx.place('plant', x1 - 0.45, south ? z1 - 0.5 : z0 + 0.5, 2);
  ctx.world.stats[room.id] = seats;
}

export function buildSmallMeeting(ctx, room, r) {
  const [x0, z0, x1] = r;
  const cx = (x0 + x1) / 2;
  const cz = z0 + 1.9;
  ctx.place('conferenceTable', cx, cz, 0, { scale: [0.55, 1, 0.75] });
  ctx.solid(cx, cz, 2.6, 1.0, 0.76);
  for (const dx of [-0.8, 0, 0.8]) {
    ctx.place('meetingChair', cx + dx, cz - 0.85, 0);
    ctx.place('meetingChair', cx + dx, cz + 0.85, Math.PI);
  }
  ctx.place('tv', x0 + 0.12, cz, Math.PI / 2, { y: 1.5 });
  ctx.place('plant', x1 - 0.4, z0 + 0.4, 6);
}

export function buildBooths(ctx, room, r) {
  const [, z0, x1] = r;
  for (const z of [z0 + 0.6, z0 + 1.75]) {
    ctx.place('phoneBooth', x1 - 0.55, z, -Math.PI / 2);
    ctx.solid(x1 - 0.55, z, 1.0, 1.0, 2.2);
  }
}
