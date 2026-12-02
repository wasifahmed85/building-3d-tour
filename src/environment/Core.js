import { BUILDING, CORE } from '../config/buildingConfig.js';
import { buildLanding } from './Elevator.js';
import { makeSign } from '../utils/Labels.js';

/**
 * Stair + lift core on the 8th floor. The walkthrough starts at the office
 * entrance, so the stair door is closed and the lift doors are decorative.
 */
export function buildCoreLevel(world, level) {
  const { M, physics } = world;
  const ctx = world.ctx(level, `shell${level}`);
  const h = BUILDING.floorHeight - BUILDING.slabThickness;
  ctx.wall([CORE.x0, 0.2], [CORE.x0, CORE.z1], { h });
  ctx.wall([CORE.x1, 0.2], [CORE.x1, CORE.z1], { h });
  ctx.wall([CORE.divX, 0.2], [CORE.divX, CORE.z1], { h });
  ctx.wall([CORE.divX, CORE.shaft.z0 - 0.1], [CORE.x1, CORE.shaft.z0 - 0.1], { h, map: false });
  ctx.wall([CORE.x0, CORE.z1], [CORE.x1, CORE.z1], {
    h,
    mat: M.stone,
    doors: [
      { id: `d-stair-${level}`, at: CORE.stair.doorX, w: CORE.stair.doorWidth + 0.05, type: 'steel', label: 'Staircase', locked: true, hinge: 'right' },
      { at: CORE.shaft.cx, w: CORE.shaft.doorWidth + 0.12, h: CORE.shaft.doorHeight, type: 'opening' },
    ],
  });
  // closed lift landing doors (decorative)
  const land = buildLanding(M, level);
  land.display.userData.draw(String(level), 0);
  ctx.add(land.group);
  physics.box(CORE.shaft.cx, ctx.y + CORE.shaft.doorHeight / 2, CORE.z1, CORE.shaft.doorWidth / 2 + 0.05, CORE.shaft.doorHeight / 2, 0.06);
  const lift = makeSign(['LIFT  ·  8TH FLOOR'], { width: 1.6, height: 0.3, bg: '#15191f', accent: '#e84e23' });
  lift.position.set(CORE.shaft.cx, ctx.y + 2.75, CORE.z1 + 0.1);
  ctx.add(lift);
}
