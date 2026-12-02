import { BUILDING, CORE, ordinal, levelName } from '../config/buildingConfig.js';
import { FOOTPRINT_RECTS } from '../environment/Building.js';
import { contains } from '../utils/rects.js';

/** Works out which floor / room the visitor is in (for HUD, minimap, footsteps). */
export class NavigationSystem {
  constructor(world) {
    this.world = world;
    this.current = { level: 0, name: 'Outside', outdoor: true };
  }

  levelAt(y) {
    return Math.max(0, Math.min(BUILDING.storeys - 1, Math.floor((y + 0.9) / BUILDING.floorHeight)));
  }

  locate(feet) {
    const level = this.levelAt(feet.y);
    const inside = FOOTPRINT_RECTS.some((r) => contains(r, feet.x, feet.z, -0.05));
    let res;
    if (!inside) {
      res = { level: 0, name: 'Outside — Entrance Plaza', outdoor: true, floor: 'outside' };
    } else if (contains([CORE.shaft.x0, CORE.shaft.z0 - 0.3, CORE.shaft.x1, CORE.z1], feet.x, feet.z)) {
      res = { level, name: 'Lift', floor: 'hard' };
    } else if (contains([CORE.x0, 0, CORE.divX, CORE.z1], feet.x, feet.z)) {
      res = { level, name: `Stairwell — ${ordinal(level)} floor`, floor: 'stairs' };
    } else {
      const candidates = this.world.rooms.filter((r) => r.level === level && contains([r.x0, r.z0, r.x1, r.z1], feet.x, feet.z));
      candidates.sort((a, b) => (a.x1 - a.x0) * (a.z1 - a.z0) - (b.x1 - b.x0) * (b.z1 - b.z0));
      const room = candidates[0];
      if (room) res = { level, name: room.name, room, floor: room.floor ?? 'hard' };
      else res = { level, name: level === BUILDING.officeLevel ? 'Office Corridor' : levelName(level), floor: 'hard' };
    }
    this.current = res;
    return res;
  }

  surface() {
    const f = this.current.floor;
    if (f === 'carpet') return 'carpet';
    if (f === 'outside') return 'outside';
    if (f === 'stairs') return 'stairs';
    return 'hard';
  }
}
