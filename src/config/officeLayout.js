/**
 * 8th-floor office layout — traced from the supplied furniture layout plan
 * ("PROPOSED OFFICE INTERIOR DESIGN AT JAMUNA FUTURE PARK GATE").
 *
 * Coordinates are blueprint PIXELS (see buildingConfig.js → SCALE).
 * Edit a rectangle / wall / door here and the 3D floor, collisions, minimap,
 * labels and location tracking all update together.
 *
 * Owner annotations on the plan are applied:
 *   - the red-boxed PR TEAM + "CEO" cell is one PR Team Room
 *   - the north-east corner is the CEO Room
 */

// ---------------------------------------------------------------- rooms
// floor: carpet | wood | tile | marble | raised | stone
export const ROOMS = [
  { id: 'lobby8', name: 'Lift Lobby — 8th Floor', rect: [320, 170, 440, 200], floor: 'marble', zone: 'Entrance' },
  { id: 'alcove8', name: 'Lift Lobby — 8th Floor', rect: [415, 125, 440, 170], floor: 'marble', zone: 'Entrance', label: false },
  {
    id: 'reception', name: 'Reception', rect: [320, 200, 440, 252], floor: 'wood', builder: 'reception',
    info: 'MakTech reception — wood-slat feature wall with backlit brand sign, white desk with LED underglow, and lounge seating.'
  },
  {
    id: 'playground', name: 'Playground', rect: [250, 190, 320, 252], floor: 'wood', builder: 'playground',
    info: 'Recreation corner between Reception and the Sales / Workstation side.'
  },
  {
    id: 'sales', name: 'Sales Department', rect: [45, 190, 250, 252], floor: 'carpet', builder: 'sales', capacity: 16,
    labelText: 'Sales Department — 16 Employees',
    info: 'Sales Dept. Room — 16 workstations (as drawn on the layout plan) with a live sales dashboard.'
  },
  {
    id: 'workstation', name: 'Workstation Area', rect: [45, 120, 320, 190], floor: 'carpet', builder: 'workstation', capacity: 39,
    labelText: 'Workstation Area — 39 Seats', info: 'Open workstation area — 39 seats in rows along both walls, with a walkway down the middle.'
  },
  {
    id: 'business', name: 'Business Dept. Room', rect: [45, 62, 160, 120], floor: 'carpet', builder: 'team',
    teamSeats: 3, info: 'Business Department room.'
  },
  {
    id: 'meetingNorth', name: 'Meeting Room (North)', rect: [160, 62, 235, 120], floor: 'wood', builder: 'smallMeeting',
    info: 'Small meeting room for 6.'
  },
  {
    id: 'washroomN', name: 'Washroom', rect: [235, 62, 320, 128], floor: 'tile', builder: 'washroom',
    washroom: { cubicles: 'west', basins: 'east' }
  },
  {
    id: 'pantry', name: 'Pantry Area', rect: [228, 252, 318, 325], floor: 'wood', builder: 'pantry', capacity: 12,
    labelText: 'Pantry Area — 12 Seats', info: 'Pantry / dining area with 12 seats.'
  },
  {
    id: 'kitchen', name: 'Kitchen', rect: [228, 325, 285, 405], floor: 'tile', builder: 'kitchen',
    info: 'Office kitchen: sink, refrigerator, microwave, tea & coffee station, storage.'
  },
  { id: 'store', name: 'Store Room', rect: [228, 405, 285, 462], floor: 'tile', builder: 'store' },
  { id: 'pray', name: 'Female Prayer Room', rect: [285, 325, 380, 375], floor: 'carpet', builder: 'pray' },
  { id: 'core2', name: 'Fire Stair & Service Core', rect: [285, 375, 380, 462], floor: 'stone', solid: true },
  {
    id: 'meeting', name: 'Meeting Room', rect: [318, 252, 440, 325], floor: 'wood', builder: 'meeting', capacity: 18,
    labelText: 'Meeting Room — 18 Seats',
    info: 'MakTech conference room: white modular table, mesh chairs, projector screen and frosted glass privacy strips.'
  },
  {
    id: 'server', name: 'Server Room', rect: [380, 325, 440, 388], floor: 'raised', builder: 'server',
    info: 'Server Room — Restricted Area. Racks, network cabinets and precision cooling.'
  },
  {
    id: 'washroomM', name: 'Male Washroom', rect: [380, 388, 440, 430], floor: 'tile', builder: 'washroom',
    washroom: { cubicles: 'west', basins: 'north' }
  },
  { id: 'mt', name: 'M.T. Room', rect: [380, 430, 440, 462], floor: 'tile', builder: 'store' },
  {
    id: 'operations', name: 'Operations Area', rect: [440, 125, 765, 415], floor: 'carpet', builder: 'operations', capacity: 120,
    labelText: 'Operations Department — 120 Employees',
    info: 'MakTech open-plan Operations — red carpet aisle, yellow trellis ceiling, 120 workstations in bench blocks.'
  },
  { id: 'booths', name: 'Mobile Booths', rect: [440, 415, 465, 462], floor: 'carpet', builder: 'booths', label: false },
  // ---- side rooms of Operations: three on the north side, three on the south side
  {
    id: 'femaleWash', name: 'Female Washroom', rect: [415, 62, 490, 125], floor: 'tile', builder: 'washroom',
    washroom: { cubicles: 'east', basins: 'west' }
  },
  {
    id: 'makteck', name: 'MAKTECH Innovative Director Room', rect: [490, 62, 535, 125], floor: 'wood', builder: 'director',
    side: 'north', info: 'MAKTECH Innovative Director room (north side of Operations).'
  },
  {
    id: 'prTeam', name: 'PR Team Room', rect: [535, 62, 645, 125], floor: 'carpet', builder: 'team', teamSeats: 4,
    side: 'north', info: 'PR Team room (north side of Operations).'
  },
  {
    id: 'ceo', name: 'CEO Room', rect: [645, 62, 765, 125], floor: 'wood', builder: 'ceo',
    side: 'north', info: 'CEO office — blue carpet, lit shelving wall, dual monitors and lounge corner.'
  },
  {
    id: 'opDirector', name: 'Operation Director Room', rect: [465, 415, 530, 462], floor: 'wood', builder: 'director',
    side: 'south', info: 'Operation Director room (south side of Operations).'
  },
  {
    id: 'bizDev', name: 'Business Development Room', rect: [530, 415, 640, 462], floor: 'carpet', builder: 'team',
    teamSeats: 3, teamOffset: 0.8, side: 'south', info: 'Business Development room (south side of Operations).'
  },
  {
    id: 'finance', name: 'Finance & BD Director Room', rect: [640, 415, 765, 462], floor: 'wood', builder: 'dualDirector',
    side: 'south', info: 'Finance Director and Business Development Director (south side of Operations).'
  },
];

// ---------------------------------------------------------------- walls & doors
// Walls are axis-aligned: from/to in blueprint px. kind: solid | glass | display
// door.type: wood | glass | glassDouble | steel ; door.at = px position along the wall
export const WALLS = [
  // north strip (west of core)
  {
    from: [45, 120], to: [235, 120], kind: 'solid', doors: [
      { id: 'd-business', at: 112, type: 'wood', label: 'Business Dept. Room' },
      { id: 'd-meetingN', at: 202, type: 'glass', label: 'Meeting Room (North)' },
    ]
  },
  { from: [160, 62], to: [160, 120], kind: 'solid' },
  { from: [235, 62], to: [235, 128], kind: 'solid' },
  { from: [235, 128], to: [320, 128], kind: 'solid', doors: [{ id: 'd-washN', at: 290, type: 'wood', label: 'Washroom' }] },

  // lift lobby & office entrance
  { from: [320, 170], to: [320, 200], kind: 'solid' },
  {
    from: [320, 200], to: [440, 200], kind: 'glass', doors: [
      { id: 'd-office', at: 380, type: 'glassDouble', w: 1.8, label: 'Office Entrance', prompt: 'Office gate — opens automatically' },
    ]
  },
  { from: [440, 125], to: [440, 200], kind: 'display' },

  // north side rooms of Operations
  { from: [415, 125], to: [490, 125], kind: 'solid', doors: [{ id: 'd-femaleWash', at: 455, type: 'wood', label: 'Female Washroom' }] },
  {
    from: [490, 125], to: [765, 125], kind: 'glass', doors: [
      { id: 'd-makteck', at: 512, type: 'glass', label: 'MAKTECH Innovative Director Room' },
      { id: 'd-prTeam', at: 590, type: 'glassDouble', w: 1.6, label: 'PR Team Room' },
      { id: 'd-ceo', at: 670, type: 'glass', label: 'CEO Room' },
    ]
  },
  { from: [490, 62], to: [490, 125], kind: 'solid' },
  { from: [535, 62], to: [535, 125], kind: 'solid' },
  { from: [645, 62], to: [645, 125], kind: 'solid' },

  // Sales room (glass front to the playground)
  { from: [45, 190], to: [250, 190], kind: 'glass' },
  { from: [250, 190], to: [250, 252], kind: 'glass', doors: [{ id: 'd-sales', at: 221, type: 'glass', label: 'Sales Department' }] },
  { from: [228, 252], to: [250, 252], kind: 'solid' },

  // Reception / Operations / Meeting
  {
    from: [440, 200], to: [440, 252], kind: 'glass', doors: [
      { id: 'd-ops', at: 226, type: 'glassDouble', w: 1.8, label: 'Operations Area' },
    ]
  },
  { from: [318, 252], to: [440, 252], kind: 'solid', doors: [{ id: 'd-meeting', at: 345, type: 'glass', label: 'Meeting Room' }] },
  { from: [318, 252], to: [318, 325], kind: 'solid' },
  { from: [440, 252], to: [440, 325], kind: 'glass' },

  // pantry / kitchen / prayer / store
  {
    from: [228, 325], to: [440, 325], kind: 'solid', doors: [
      { id: 'd-kitchen', at: 261, type: 'wood', label: 'Kitchen' },
      { id: 'd-pray', at: 305, type: 'wood', label: 'Female Prayer Room' },
    ]
  },
  { from: [285, 325], to: [285, 462], kind: 'solid' },
  { from: [228, 405], to: [285, 405], kind: 'solid', doors: [{ id: 'd-store', at: 256, type: 'wood', label: 'Store Room' }] },
  { from: [285, 375], to: [380, 375], kind: 'solid' },

  // server / washroom / M.T. spine (corridor entrances from the Operations side)
  { from: [380, 325], to: [380, 462], kind: 'solid' },
  { from: [380, 388], to: [440, 388], kind: 'solid' },
  { from: [380, 430], to: [440, 430], kind: 'solid' },
  {
    from: [440, 325], to: [440, 462], kind: 'solid', doors: [
      { id: 'd-server', at: 356, type: 'steel', label: 'Server Room', restricted: true },
      { id: 'd-washM', at: 409, type: 'wood', label: 'Male Washroom' },
      { id: 'd-mt', at: 446, type: 'steel', label: 'M.T. Room', locked: true },
    ]
  },

  // south side rooms of Operations
  {
    from: [465, 415], to: [765, 415], kind: 'glass', doors: [
      { id: 'd-opDir', at: 497, type: 'glass', label: 'Operation Director Room' },
      { id: 'd-bizDev', at: 560, type: 'glassDouble', w: 1.6, label: 'Business Development Room' },
      { id: 'd-finance', at: 702, type: 'glass', label: 'Finance & BD Director Room' },
    ]
  },
  { from: [465, 415], to: [465, 462], kind: 'glass' },
  { from: [530, 415], to: [530, 462], kind: 'solid' },
  { from: [640, 415], to: [640, 462], kind: 'solid' },
];

// ---------------------------------------------------------------- operations layout
export const OPERATIONS = {
  columnsPx: [505, 575, 645, 715],
  blocks: [
    { y0: 145, perSide: 10 }, // north block
    { y0: 328, perSide: 5 }, // south block (after the cross aisle)
  ],
  deskWidth: 1.1,
};

// ---------------------------------------------------------------- teleport / menu destinations (metres)
// in visiting order — the same order as the Guided Tour
export const DESTINATIONS = [
  { id: 'lobby8', name: 'Office Entrance (start)', level: 8, x: 25.1, z: 11.0, yaw: Math.PI },
  { id: 'reception', name: 'Reception', level: 8, x: 26.3, z: 12.3, yaw: Math.PI }, // at the counter, facing the receptionist
  { id: 'operations', name: 'Operations Area', level: 8, x: 36.8, z: 18.9, yaw: -Math.PI / 2 }, // main aisle, clear of the glass entrance
  { id: 'opDirector', name: 'Operation Director Room', level: 8, x: 33.9, z: 27.2, yaw: Math.PI },
  { id: 'bizDev', name: 'Business Development Room', level: 8, x: 38.7, z: 27.2, yaw: Math.PI },
  { id: 'finance', name: 'Finance & BD Director Room', level: 8, x: 49.3, z: 27.2, yaw: Math.PI },
  { id: 'ceo', name: 'CEO Room', level: 8, x: 46.9, z: 3.6, yaw: -0.6 },
  { id: 'prTeam', name: 'PR Team Room', level: 8, x: 40.9, z: 3.9, yaw: 0 },
  { id: 'makteck', name: 'MAKTECH Innovative Director Room', level: 8, x: 35.1, z: 3.6, yaw: 0 },
  { id: 'meeting', name: 'Meeting Room', level: 8, x: 22.6, z: 15.6, yaw: Math.PI + 0.7 },
  { id: 'sales', name: 'Sales Department', level: 8, x: 13.8, z: 11.9, yaw: Math.PI / 2 },
  { id: 'workstation', name: 'Workstation Area', level: 8, x: 17.6, z: 7.3, yaw: Math.PI / 2 },
  { id: 'pantry', name: 'Pantry Area', level: 8, x: 18.8, z: 14.9, yaw: Math.PI / 2 + 0.4 },
  { id: 'kitchen', name: 'Kitchen', level: 8, x: 15.9, z: 21.2, yaw: Math.PI },
  // not on the tour route
  { id: 'server', name: 'Server Room (preview)', level: 8, x: 28.4, z: 22.05, yaw: Math.PI / 2 },
  { id: 'washroom', name: 'Male Washroom', level: 8, x: 28.6, z: 26.0, yaw: Math.PI / 2 },
];
