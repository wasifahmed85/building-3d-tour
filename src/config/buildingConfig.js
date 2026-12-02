/**
 * Building-wide configuration (provisional — no measured drawings were supplied).
 *
 * All plan coordinates are traced from the supplied 8th-floor furniture layout
 * (public/blueprint-8th-floor.webp) in *blueprint pixels* and converted to metres
 * with SCALE. Change SCALE / ORIGIN_PX to re-fit the whole building at once.
 *
 * World axes: +X = east (blueprint right), +Z = south (blueprint down), +Y = up.
 * The street and main entrance are on the north side (Z < 0).
 */
export const SCALE = 0.075; // metres per blueprint pixel (estimated from desk & door sizes)
export const ORIGIN_PX = [45, 62]; // blueprint pixel that maps to world (0, 0)

export const px = (x) => +((x - ORIGIN_PX[0]) * SCALE).toFixed(4);
export const pz = (y) => +((y - ORIGIN_PX[1]) * SCALE).toFixed(4);
export const rectPx = ([x0, y0, x1, y1]) => [px(x0), pz(y0), px(x1), pz(y1)];

export const BUILDING = {
  storeys: 9,
  levelLabels: ['G', '1', '2', '3', '4', '5', '6', '7', '8'],
  floorHeight: 3.6,
  slabThickness: 0.25,
  ceilingHeight: 3.0,
  lobbyCeilingHeight: 3.3,
  officeLevel: 8,
  liftStopLevel: 6,
  // Building outline (blueprint px) — L-shaped, notch at the south-west corner.
  footprintPx: [
    [45, 62], [765, 62], [765, 462], [228, 462], [228, 252], [45, 252],
  ],
  // Main entrance opening on the north facade (metres along X).
  entrance: { x0: 28.4, x1: 31.6, height: 2.6 },
};

export const levelY = (level) => level * BUILDING.floorHeight;
export const levelLabel = (level) => BUILDING.levelLabels[level] ?? String(level);
export const levelName = (level) => (level === 0 ? 'Ground Floor' : `${ordinal(level)} Floor`);

export function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/**
 * Vertical core (stairwell + passenger lift), traced from "STAIR" / "LIFT" on the blueprint.
 * Shared by every level of the building.
 */
const coreX0 = px(320);
const coreX1 = px(415);
const coreZ1 = pz(170);
const divX = px(370);

export const CORE = {
  x0: coreX0,
  x1: coreX1,
  z1: coreZ1, // south face of the core (lift + stair doors open here)
  divX, // wall between stairwell and lift shaft
  wall: 0.2,
  stair: {
    x0: coreX0 + 0.1,
    x1: divX - 0.1,
    z0: 0.2,
    zMid: 2.5, // north end of flights / start of half landing
    zLanding: 6.3, // south end of flights / start of floor landing
    z1: coreZ1 - 0.1,
    dividerX: [(coreX0 + divX) / 2 - 0.1, (coreX0 + divX) / 2 + 0.1],
    doorX: (divX - 0.1 + (coreX0 + divX) / 2 + 0.1) / 2,
    doorWidth: 1.0,
    steps: 12,
    fromLevel: 6,
    toLevel: 8,
  },
  shaft: {
    x0: divX + 0.1,
    x1: coreX1 - 0.1,
    z0: 5.1,
    z1: coreZ1 - 0.1,
    doorWidth: 1.2,
    doorHeight: 2.3,
  },
};
CORE.shaft.cx = (CORE.shaft.x0 + CORE.shaft.x1) / 2;
CORE.shaft.cz = (CORE.shaft.z0 + CORE.shaft.z1) / 2;
CORE.cab = { w: 2.5, d: 2.45, h: 2.6 };

/** Floors the passenger lift serves on the visitor route. Others are shown but disabled. */
export const ELEVATOR = {
  servedLevels: [0, 6],
  decorativeLandings: [8],
  speed: 3.2, // m/s cruise
};

/** Player / physics tuning */
export const PLAYER = {
  radius: 0.28,
  halfHeight: 0.55,
  eyeHeight: 1.62,
  walkSpeed: 1.4, // natural office walk (m/s) — the walk clip plays at ~1.4x, no foot sliding
  runSpeed: 3.2,
  gravity: 18,
  spawn: { x: 25.1, level: 8, z: 11.0, yaw: Math.PI }, // just inside the 8th-floor entrance gate, facing in
};

/** Real company branding (matches reception wall signage). */
export const COMPANY_NAME = 'maktech';
/** @deprecated use COMPANY_NAME */
export const COMPANY_NAME_PLACEHOLDER = COMPANY_NAME;
