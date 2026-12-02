import { BUILDING, CORE, px, pz, rectPx, levelY } from '../config/buildingConfig.js';
import { ROOMS, WALLS } from '../config/officeLayout.js';
import { FOOTPRINT_RECTS, STAIR_VOID, SHAFT_RECT } from '../environment/Building.js';
import { subtract } from '../utils/rects.js';
import { buildCeiling } from './common.js';
import { buildReception, buildLobby8, buildPlayground } from './Reception.js';
import { buildSales, buildWorkstation } from './SalesRoom.js';
import { buildKitchen, buildPantry, buildStore, buildPray } from './Kitchen.js';
import { buildOperations } from './OperationsRoom.js';
import { buildDirector, buildDualDirector, buildCEO, buildTeam, buildSmallMeeting, buildBooths } from './SideRooms.js';
import { buildMeeting } from './MeetingRoom.js';
import { buildServer } from './ServerRoom.js';
import { buildWashroom } from './Washroom.js';

const BUILDERS = {
  reception: buildReception,
  playground: buildPlayground,
  sales: buildSales,
  workstation: buildWorkstation,
  team: buildTeam,
  smallMeeting: buildSmallMeeting,
  washroom: buildWashroom,
  pantry: buildPantry,
  kitchen: buildKitchen,
  store: buildStore,
  pray: buildPray,
  meeting: buildMeeting,
  server: buildServer,
  operations: buildOperations,
  booths: buildBooths,
  director: buildDirector,
  dualDirector: buildDualDirector,
  ceo: buildCEO,
};

/**
 * Builds the 8th floor from config/officeLayout.js:
 * floor finishes → walls & doors → ceilings & lights → room fit-outs → labels.
 */
export function buildOfficeFloor(world) {
  const level = BUILDING.officeLevel;
  const ctx = world.ctx(level, `int${level}`);
  const { M } = world;
  const floorMat = { carpet: M.carpet, wood: M.wood, tile: M.tile, marble: M.marble, raised: M.raised, stone: M.stoneFloor };
  const coreRect = [CORE.x0, 0, CORE.x1, CORE.z1];

  // base finish (carpet) + per-room finishes
  for (const r of subtract(FOOTPRINT_RECTS, [coreRect])) ctx.plane(M.carpet, r[0], r[1], r[2], r[3], 0.004);
  for (const room of ROOMS) {
    if (room.floor === 'carpet') continue;
    const [x0, z0, x1, z1] = rectPx(room.rect);
    ctx.plane(floorMat[room.floor] ?? M.carpet, x0, z0, x1, z1, 0.008);
  }

  // walls & doors
  for (const w of WALLS) {
    const a = [px(w.from[0]), pz(w.from[1])];
    const b = [px(w.to[0]), pz(w.to[1])];
    const horiz = w.from[1] === w.to[1];
    const doors = (w.doors ?? []).map((d) => ({ ...d, at: horiz ? px(d.at) : pz(d.at) }));
    ctx.wall(a, b, { kind: w.kind, doors });
  }

  // solid service core (fire stair) — closed box
  for (const room of ROOMS.filter((r) => r.solid)) {
    const [x0, z0, x1, z1] = rectPx(room.rect);
    ctx.box(M.concrete, x1 - x0 - 0.1, 0.04, z1 - z0 - 0.1, (x0 + x1) / 2, BUILDING.ceilingHeight - 0.02, (z0 + z1) / 2);
  }

  // suspended ceiling with LED panels (not over the core / service core)
  const solidRects = ROOMS.filter((r) => r.solid).map((r) => rectPx(r.rect));
  buildCeiling(world, level, subtract(FOOTPRINT_RECTS, [coreRect, ...solidRects]));

  // room fit-outs + registry + labels
  for (const room of ROOMS) {
    const r = rectPx(room.rect);
    world.addRoom(level, { id: room.id, name: room.name, x0: r[0], z0: r[1], x1: r[2], z1: r[3], info: room.info, floor: room.floor, side: room.side });
    if (room.id === 'lobby8' || room.id === 'alcove8') buildLobby8(ctx, room, r, world);
    BUILDERS[room.builder]?.(ctx, room, r, world);
    if (room.label !== false && !room.solid) {
      const w = r[2] - r[0];
      ctx.label(room.labelText ?? room.name, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, { scale: w < 5 ? 0.7 : 1 });
    }
  }
}

export { STAIR_VOID, SHAFT_RECT };
