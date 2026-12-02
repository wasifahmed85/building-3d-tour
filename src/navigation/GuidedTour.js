import { PLAYER, levelY } from '../config/buildingConfig.js';
import { emit } from '../utils/events.js';
import { locationById } from '../knowledge/locations.js';

const frame = () => new Promise((r) => requestAnimationFrame(r));
class TourAbort extends Error {}

/** shortest distance from point (px, pz) to the segment (ax, az)–(bx, bz) */
function segDist(ax, az, bx, bz, px, pz) {
  const vx = bx - ax;
  const vz = bz - az;
  const L2 = vx * vx + vz * vz;
  const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / L2)) : 0;
  return Math.hypot(ax + vx * t - px, az + vz * t - pz);
}
const LEAD = 2.0; // metres she walks ahead of the visitor — she leads, the visitor follows, never on her heels
const FOLLOW_GAP = 1.3; // the visitor keeps at least this far behind her along the way

/**
 * Guided tour of the 8th-floor office. Movement is performed by the
 * player's own physics controller (autopilot), so the camera never passes
 * through walls; doors are opened as the guide reaches them.
 */
export class GuidedTour {
  constructor({ player, doors, minimap, narrate, route, guide, nav, walkNav, roomAt }) {
    this.roomAt = roomAt ?? (() => null);
    this.getWalkNav = walkNav ?? nav ?? (() => null); // visitor-sized walkable grid
    this.narrate = narrate; // (step) => Promise resolved when the spoken line has finished
    this.route = route; // (x, z) => walkable waypoints from the visitor's position
    this.getGuide = guide ?? (() => null); // the receptionist, who walks the tour with the visitor
    this.getNav = nav ?? (() => null);
    this.walkPts = null; // the route currently being walked (she keeps a little ahead on it)
    this.walkIdx = 0;
    this.presentAt = null; // where she stands while presenting a stop
    this.player = player;
    this.doors = doors;
    this.minimap = minimap;
    this.active = false;
    this.paused = false;
    this.index = -1;
    this.steps = this.defineSteps();
  }

  defineSteps() {
    const look = (x, z) => this.lookAt(x, z);
    // Every stop gives only WHERE to go: walk() finds the shortest free route on the floor plan from wherever the
    // visitor is (doors open automatically on the way), so there are no hand-drawn detours.
    // (lx, lz): what will be shown there — her place beside the visitor is chosen before setting off, so she can head
    // straight for it while the visitor follows
    const go = (x, z, lx, lz) => this.walk([[x, z]], lx === undefined ? null : { x: lx, z: lz });
    // a stop in front of a private room: walk there, turn to the room, she introduces it
    const view = (id) => {
      const loc = locationById(id);
      return {
        title: loc.name.en, loc: id, text: loc.intro.en, dest: loc.point,
        run: async () => {
          await go(loc.point.x, loc.point.z, loc.look.x, loc.look.z);
          await look(loc.look.x, loc.look.z);
          await this.wait(300);
        },
      };
    };
    return [
      { title: 'Reception', dest: { x: 26.3, z: 12.35 }, text: 'Reception counter, visitor lounge and the company display wall.', say: 'greeting',
        run: async () => {
          const f = this.player.feet;
          // only a visitor who is not on the office floor yet is brought to the entrance; everyone else walks from where they stand
          if (Math.abs(f.y - levelY(PLAYER.spawn.level)) > 1) {
            this.player.teleport(PLAYER.spawn.x, levelY(PLAYER.spawn.level), PLAYER.spawn.z, PLAYER.spawn.yaw);
            await this.wait(600);
          }
          await this.open('d-office');
          await go(26.3, 12.35, 26.3, 13.9); // right in front of the receptionist
          await look(26.3, 13.9); // face her across the desk
        } },
      { title: 'Operations Area', dest: { x: 36.8, z: 18.9 }, loc: 'operations', text: 'The main open-plan Operations Area — 120 workstations.',
        run: async () => {
          await go(36.8, 18.9, 50, 18.9); // the main aisle, clear of the glass entrance partition, looking down the room
          await look(50, 18.9);
          await this.wait(400);
        } },
      // the private rooms around Operations — each one viewed through its glass front from the corridor, each one introduced
      view('view-opDirector'),
      view('view-bizDev'),
      view('view-finance'),
      view('view-ceo'),
      view('view-prTeam'),
      view('view-makteck'),
      { title: 'Meeting Room', dest: { x: 22.5, z: 15.3 }, loc: 'meeting', text: 'Behind Reception: the 18-seat Meeting Room.',
        run: async () => {
          await go(22.5, 15.3, 26, 17.2);
          await look(26, 17.2);
          await this.wait(400);
        } },
      { title: 'Sales Department', dest: { x: 13.7, z: 11.95 }, loc: 'sales', text: 'The other side of Reception: the Sales Department — 16 workstations.',
        run: async () => {
          await go(13.7, 11.95, 8, 11.9);
          await look(8, 11.9);
          await this.wait(400);
        } },
      { title: 'Workstation Area', dest: { x: 17.4, z: 7 }, loc: 'workstation', text: 'The open Workstation Area — 39 workstations.',
        run: async () => {
          await go(17.4, 7.0, 8, 7);
          await look(8, 7);
          await this.wait(400);
        } },
      { title: 'Pantry Area', dest: { x: 19.4, z: 15.2 }, loc: 'pantry', text: 'The Pantry Area — dining space with 12 seats.',
        run: async () => {
          await go(19.4, 15.2, 15, 17);
          await look(15, 17);
          await this.wait(400);
        } },
      { title: 'Kitchen Area', dest: { x: 16.2, z: 21.1 }, loc: 'kitchen', text: 'The office Kitchen, next to the Pantry. End of the guided tour.',
        outro: { en: 'That brings us to the end of our tour. Thank you for visiting MAKTECH — feel free to look around or ask me anything.', bn: 'এখানেই আমাদের ট্যুর শেষ। MAKTECH-এ আসার জন্য ধন্যবাদ — ইচ্ছেমতো ঘুরে দেখুন বা আমাকে যেকোনো কিছু জিজ্ঞাসা করুন।' },
        run: async () => {
          await go(16.2, 21.1, 16.2, 24);
          await look(16.2, 24);
          await this.wait(400);
        } },
    ];
  }

  // ------------------------------------------------------------ primitives
  check() {
    if (!this.active) throw new TourAbort();
  }

  async wait(ms) {
    let t = 0;
    let last = performance.now();
    while (t < ms) {
      await frame();
      this.check();
      const now = performance.now();
      if (!this.paused) t += now - last;
      last = now;
    }
  }

  async lookAt(x, z) {
    const f = this.player.feet;
    this.player.lookTarget = Math.atan2(-(x - f.x), -(z - f.z));
    this.lastLook = { x, z };
    this.presentAt = this.finalSpot ?? this.presenterSpot(x, z);
    this.finalSpot = null;
    await this.wait(700);
  }

  // ------------------------------------------------------------ the receptionist as tour companion
  get guide() {
    const g = this.getGuide();
    return g?.state === 'escort' ? g : null;
  }

  startEscort() {
    const g = this.getGuide();
    if (!g || g.state === 'escort') return;
    g.escort(() => this.companionTarget());
  }

  /** the point `dist` metres ahead of the visitor along the route being walked, with the walking direction there */
  pointAlong(dist) {
    const pts = this.walkPts;
    const f = this.player.feet;
    let px = f.x;
    let pz = f.z;
    let left = dist;
    let dx = 0;
    let dz = 0;
    for (let i = this.walkIdx; i < (pts?.length ?? 0); i++) {
      const [x, z] = pts[i];
      const d = Math.hypot(x - px, z - pz);
      if (d > 1e-3) { dx = (x - px) / d; dz = (z - pz) / d; }
      if (d >= left) return { x: px + dx * left, z: pz + dz * left, dx, dz, left: 0 };
      left -= d;
      px = x;
      pz = z;
    }
    return { x: px, z: pz, dx, dz, left };
  }

  /**
   * Where she should be: she always goes first. While walking she keeps a few paces ahead of the visitor on
   * the way; for the last stretch she heads straight for her place beside the stop (chosen before setting off),
   * so she is standing there before the visitor arrives — they never meet head-on.
   */
  companionTarget() {
    if (this.yieldAt && performance.now() < this.yieldUntil) return this.yieldAt;
    if (this.presentAt) return this.presentAt;
    if (!this.walkPts) return null;
    const nav = this.getNav();
    const q = this.pointAlong(LEAD);
    if (q.left > 0 && this.finalSpot) return this.finalSpot;
    if (!q.left) return { x: q.x, z: q.z };
    const px = q.x;
    const pz = q.z;
    const dx = q.dx;
    const dz = q.dz;
    const left = q.left;
    // route ends sooner: carry on past its end if the floor is free there, so she never stands on the visitor's spot
    const ex = px + dx * Math.max(left, 1.8); // well clear of the spot where the visitor will stop
    const ez = pz + dz * Math.max(left, 1.8);
    if (nav?.lineFree(px, pz, ex, ez)) return { x: ex, z: ez };
    // blocked ahead (a closed door, a wall): step aside next to the end of the route instead
    for (const [a, s] of [[0, 0.9], [0, -0.9], [-0.5, 0.9], [-0.5, -0.9]]) {
      const cx = px + dx * a - dz * s;
      const cz = pz + dz * a + dx * s;
      if (nav?.isWalkable(cx, cz) && nav.lineFree(px, pz, cx, cz)) return { x: cx, z: cz };
    }
    return null; // stay where she is
  }

  /** within reach of a door's swinging leaves (about one leaf length from its centre) */
  nearDoor(x, z) {
    for (const d of this.doors.doors?.values() ?? []) {
      const reach = (d.opts?.w ?? 0.95) / (d.leaves?.length || 1) + 0.45;
      if (Math.hypot(d.center.x - x, d.center.z - z) < reach) return true;
    }
    return false;
  }

  /** a free spot in front of the visitor (standing at `from`), off to one side, from where she presents the view at (x, z) */
  presenterSpot(x, z, from = this.player.feet, visitorThere = true) {
    const nav = this.getNav();
    if (!nav) return null;
    const f = from;
    const L = Math.hypot(x - f.x, z - f.z) || 1;
    const dx = (x - f.x) / L;
    const dz = (z - f.z) / L;
    const here = this.roomAt(f.x, f.z);
    const g = this.getGuide();
    // Candidates all round the visitor at conversation distance (close enough to talk, not in their face).
    // Best: front-left / front-right (she is in the picture, facing the visitor), on the side she is already on,
    // and never one she could only reach by squeezing past the visitor (e.g. along a narrow corridor).
    // the way the tour goes on from here: standing on that side, she is already in front when they set off again
    // (otherwise she would first have to get past the visitor — impossible in a narrow corridor)
    let onX = 0;
    let onZ = 0;
    if (this.nextDest) {
      const route = this.getWalkNav()?.findPath(f.x, f.z, this.nextDest.x, this.nextDest.z);
      let px = f.x;
      let pz = f.z;
      let left = 2;
      for (const p of route ?? []) {
        const d = Math.hypot(p.x - px, p.z - pz);
        if (d >= left) { px += ((p.x - px) / d) * left; pz += ((p.z - pz) / d) * left; left = 0; break; }
        left -= d;
        px = p.x;
        pz = p.z;
      }
      const L = Math.hypot(px - f.x, pz - f.z);
      if (L > 0.3) { onX = (px - f.x) / L; onZ = (pz - f.z) / L; }
    }
    let best = null;
    let bestScore = Infinity;
    for (const [i, ang] of [40, 55, 30, 70, 90, 110, 135, 160, 180].entries()) {
      for (const r of [1.8, 1.6, 1.4]) {
        for (const sgn of [1, -1]) {
          const a = (ang * sgn * Math.PI) / 180;
          const ux = dx * Math.cos(a) - dz * Math.sin(a);
          const uz = dz * Math.cos(a) + dx * Math.sin(a);
          const cx = f.x + ux * r;
          const cz = f.z + uz * r;
          // same room as the visitor — never through a doorway into the room being shown
          if (!nav.isWalkable(cx, cz) || !nav.lineFree(f.x, f.z, cx, cz) || this.roomAt(cx, cz) !== here) continue;
          if (this.nearDoor(cx, cz)) continue; // never where a door leaf swings
          let score = i * 0.6 - (ux * onX + uz * onZ) * 3;
          if (g) {
            score += Math.hypot(cx - g.x, cz - g.z) * 0.3;
            // would have to pass right by the visitor (only matters when the visitor is already standing there —
            // chosen before setting off, she arrives first)
            if (visitorThere && segDist(g.x, g.z, cx, cz, f.x, f.z) < 0.9) score += 20;
          }
          if (score < bestScore) { bestScore = score; best = { x: cx, z: cz }; }
        }
      }
    }
    return best; // null: nowhere suitable, she stays where she is
  }

  /**
   * She goes first: the visitor sets off / carries on only while she is a little way ahead on the route (or
   * already standing at her place beside the stop, clear of the visitor's way). While she still has to get
   * past, the visitor steps to the side of the way to let her through (`this.letPass`).
   */
  waitForGuide() {
    const g = this.guide;
    let hold = false;
    this.letPass = null;
    if (g) {
      const f = this.player.feet;
      const yielding = this.yieldAt && performance.now() < this.yieldUntil;
      const atHerPlace = this.finalSpot && g.distTo(this.finalSpot.x, this.finalSpot.z) < 0.6;
      const ahead = this.aheadOnRoute(g);
      hold = g.distTo(f.x, f.z) > 4.5 || (!atHerPlace && !yielding && ahead < FOLLOW_GAP);
      // one step aside, chosen once (not a slow drift sideways) — the visitor then waits there until she is past
      if (hold && g.distTo(f.x, f.z) < 2.6 && (ahead < 0.6 || g.blockedByVisitor)) this.letPass = this.passSpot ??= this.passingPlace(g);
      g.beingLetPast = !!this.letPass;
    }
    if (!hold) { this.holdSince = 0; this.passSpot = null; return false; }
    this.holdSince ||= performance.now();
    return performance.now() - this.holdSince < 6000; // never a stand-off: if she cannot get past, the visitor goes on
  }

  /** a spot just to the side of the way, away from her, where the visitor stands aside to let her by */
  passingPlace(g) {
    const nav = this.getWalkNav();
    const f = this.player.feet;
    const t = this.companionTarget();
    if (!nav || !t) return null;
    // the step that takes the visitor furthest from the line she is walking along (never into her way)
    const clearance = (x, z) => segDist(g.x, g.z, t.x, t.z, x, z);
    let best = null;
    let bestClear = clearance(f.x, f.z) + 0.15;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      for (const s of [0.7, 0.5]) {
        const cx = f.x + Math.cos(a) * s;
        const cz = f.z + Math.sin(a) * s;
        if (!nav.isWalkable(cx, cz) || !nav.lineFree(f.x, f.z, cx, cz) || this.nearDoor(cx, cz)) continue;
        const c = clearance(cx, cz);
        if (c > bestClear) { bestClear = c; best = [cx, cz]; }
      }
    }
    return best;
  }

  /** how far (m) she is ahead of the visitor along the route being walked (negative: behind) */
  aheadOnRoute(g) {
    const f = this.player.feet;
    const pts = [[f.x, f.z], ...(this.walkPts?.slice(this.walkIdx) ?? [])];
    let best = Infinity;
    let at = 0;
    let len = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1];
      const [bx, bz] = pts[i];
      const vx = bx - ax;
      const vz = bz - az;
      const L = Math.hypot(vx, vz);
      const t = L ? Math.max(0, Math.min(1, ((g.x - ax) * vx + (g.z - az) * vz) / (L * L))) : 0;
      const d = Math.hypot(ax + vx * t - g.x, az + vz * t - g.z);
      if (d < best) { best = d; at = len + t * L; }
      len += L;
    }
    if (pts.length < 2) return g.distTo(f.x, f.z);
    // behind the visitor's back counts as behind
    if (at === 0) {
      const [bx, bz] = pts[1];
      if ((g.x - f.x) * (bx - f.x) + (g.z - f.z) * (bz - f.z) < 0) return -g.distTo(f.x, f.z);
    }
    return at;
  }

  /**
   * A conversation, not a lecture to someone's back: the visitor turns to face her while she speaks
   * (she already turns to the visitor), and the camera looks at her over the visitor's shoulder.
   */
  faceGuide() {
    const g = this.getGuide();
    if (!g) return;
    const f = this.player.feet;
    if (Math.hypot(g.x - f.x, g.z - f.z) < 0.3) return;
    this.player.faceTarget = { x: g.x, z: g.z };
    // a two-shot: the camera turns part of the way from her towards the room being shown, so both people
    // are in the picture facing each other (straight behind the visitor, the visitor would hide her)
    const toHer = Math.atan2(-(g.x - f.x), -(g.z - f.z));
    let off = 0.6;
    if (this.lastLook) {
      const toRoom = Math.atan2(-(this.lastLook.x - f.x), -(this.lastLook.z - f.z));
      const d = Math.atan2(Math.sin(toRoom - toHer), Math.cos(toRoom - toHer));
      off = (Math.sign(d) || 1) * 0.6;
    }
    this.player.lookTarget = toHer + off;
  }

  /** before she speaks at a stop, let her reach her place beside the visitor (at most a few seconds) */
  async guideInPlace() {
    const g = this.guide;
    const p = this.presentAt;
    if (!g || !p) return;
    const t0 = performance.now();
    while (g.distTo(p.x, p.z) > 0.45 && performance.now() - t0 < 5000) { await frame(); this.check(); }
  }

  async open(id) {
    this.check();
    this.doors.openById(id, this.player.feet.clone());
    // walk through only once the leaves have swung fully open (a leaf still moving can catch the visitor)
    const d = this.doors.get(id);
    const t0 = performance.now();
    await this.wait(300);
    while (d?.busy && performance.now() - t0 < 1500) { await frame(); this.check(); }
  }

  /** open door leaves near the visitor — the route keeps clear of them (see DoorSystem.leafObstacles) */
  doorLeafPoints() {
    const f = this.player.feet;
    return this.doors.leafObstacles?.(f.x, f.z, 8) ?? [];
  }

  /** which doors near the visitor stand open — when this changes, the route is planned again */
  doorState() {
    const f = this.player.feet;
    let s = '';
    for (const d of this.doors.doors?.values() ?? []) {
      if (d.open && !d.busy && Math.hypot(d.center.x - f.x, d.center.z - f.z) < 8) s += d.id;
    }
    return s;
  }

  /** walkable route (visitor-sized clearance) from where the visitor stands to (x, z), ending exactly there */
  plan(x, z) {
    const avoid = this.doorLeafPoints();
    // keep clear of where she will be standing at the stop: the visitor never walks into her place
    if (this.guide && this.finalSpot) avoid.push({ x: this.finalSpot.x, z: this.finalSpot.z, r: 1.0, w: 60 });
    const r = this.route?.(x, z, avoid);
    if (!r?.length) return [[x, z]];
    r[r.length - 1] = [x, z];
    return r;
  }

  /**
   * Stuck against something (a door leaf, a chair, the receptionist): step aside — left or right of the
   * blocked direction, whichever side is free — instead of pushing through it.
   */
  sidestep(tx, tz) {
    const nav = this.getWalkNav();
    const f = this.player.feet;
    const L = Math.hypot(tx - f.x, tz - f.z) || 1;
    const dx = (tx - f.x) / L;
    const dz = (tz - f.z) / L;
    this.sideSign = -(this.sideSign || 1); // alternate sides on repeated attempts
    for (const s of [this.sideSign, -this.sideSign]) {
      for (const [side, back] of [[0.6, 0], [0.6, 0.3], [0.9, 0.2]]) {
        const cx = f.x - dz * side * s - dx * back;
        const cz = f.z + dx * side * s - dz * back;
        if (!nav || (nav.isWalkable(cx, cz) && nav.lineFree(f.x, f.z, cx, cz))) return [cx, cz];
      }
    }
    return null;
  }

  /**
   * The visitor is blocked by the receptionist herself (e.g. in a narrow corridor): she makes way —
   * to the side if there is room, otherwise further along the way the visitor is going.
   */
  makeWay(tx, tz) {
    const g = this.guide;
    const nav = this.getNav();
    const f = this.player.feet;
    if (!g || !nav) return false;
    const L = Math.hypot(tx - f.x, tz - f.z) || 1;
    const dx = (tx - f.x) / L;
    const dz = (tz - f.z) / L;
    // she counts as "in the way" when she is close, or a little further but right in front (e.g. outside a doorway)
    const gd = g.distTo(f.x, f.z);
    const inFront = ((g.x - f.x) * dx + (g.z - f.z) * dz) / (gd || 1) > 0.6;
    if (gd > 1.2 && !(inFront && gd < 2.0)) return false;
    for (const [side, ahead] of [[0.9, 0], [-0.9, 0], [0.9, 0.6], [-0.9, 0.6], [0, 1.6], [0, 2.4]]) {
      const cx = g.x - dz * side + dx * ahead;
      const cz = g.z + dx * side + dz * ahead;
      if (nav.isWalkable(cx, cz) && Math.hypot(cx - f.x, cz - f.z) > 1.5 && this.roomAt(cx, cz) === this.roomAt(g.x, g.z)) {
        this.yieldAt = { x: cx, z: cz };
        this.yieldUntil = performance.now() + 2500;
        return true;
      }
    }
    return false;
  }

  /** a door just ahead of the visitor that is still swinging open (or about to): wait a moment in front of it */
  doorOpening(tx, tz) {
    const f = this.player.feet;
    let waiting = false;
    for (const d of this.doors.doors?.values() ?? []) {
      if (d.opts.locked || (d.open && !d.busy) || Math.abs(d.center.y - (f.y + 1.15)) > 2) continue;
      const dx = d.center.x - f.x;
      const dz = d.center.z - f.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 1.4 || dist < 0.2) continue;
      const L = Math.hypot(tx - f.x, tz - f.z) || 1;
      if ((dx * (tx - f.x) + dz * (tz - f.z)) / (dist * L) > 0.5) waiting = true;
    }
    if (!waiting) { this.doorWaitSince = 0; return false; }
    this.doorWaitSince ||= performance.now();
    return performance.now() - this.doorWaitSince < 3000; // never stand there for ever
  }

  async walk(points, look = null) {
    this.presentAt = null;
    this.player.faceTarget = null;
    // her place at the next stop, decided now so she can go straight there ahead of the visitor
    const [ex, ez] = points[points.length - 1];
    this.finalSpot = look && this.getGuide() ? this.presenterSpot(look.x, look.z, { x: ex, z: ez }, false) : null;
    for (let i = 0; i < points.length; i++) {
      const [x, z] = points[i];
      this.check();
      this.minimap.target = { x, z };
      this.player.lookTarget = null;
      // follow a route found on the real collision geometry, never a straight line through furniture or a door frame
      let sub = this.plan(x, z);
      let k = 0;
      let best = Infinity;
      let lastProgress = performance.now();
      let attempts = 0;
      let replanAfterSide = false;
      let yields = 0;
      let unwedges = 0;
      const remaining = () => [...sub.slice(k), ...points.slice(i + 1)];
      this.walkPts = remaining();
      this.walkIdx = 0;
      let doors = this.doorState();
      for (;;) {
        await frame();
        this.check();
        // a door on the way has just swung open: plan again so the route goes between its leaves, not into them
        const ds = this.doorState();
        if (ds !== doors) { doors = ds; sub = this.plan(x, z); k = 0; replanAfterSide = false; this.walkPts = remaining(); }
        const [tx, tz] = sub[k];
        if (this.paused || this.waitForGuide() || this.doorOpening(tx, tz)) {
          // waiting — or stepping aside to let her past
          this.player.autopilot = !this.paused && this.letPass ? { x: this.letPass[0], z: this.letPass[1] } : null;
          lastProgress = performance.now();
          continue;
        }
        this.player.autopilot = { x: tx, z: tz, through: k < sub.length - 1 || i < points.length - 1 };
        const f = this.player.feet;
        const d = Math.hypot(tx - f.x, tz - f.z);
        // route corners are followed closely — cutting them is exactly how a door leaf or a desk corner gets clipped
        if (d < (k === sub.length - 1 ? 0.3 : 0.22)) {
          k++;
          if (k >= sub.length) break;
          if (replanAfterSide) { replanAfterSide = false; sub = this.plan(x, z); k = 0; } // fresh route from the side step
          best = Infinity;
          lastProgress = performance.now();
          this.walkPts = remaining();
          continue;
        }
        if (d < best - 0.08) { best = d; lastProgress = performance.now(); }
        if (performance.now() - lastProgress > 800) {
          // close enough to the final spot of this stop — don't shove for the last few centimetres
          if (i === points.length - 1 && k === sub.length - 1 && d < 0.9) break;
          // she is in the way: she moves aside and the visitor carries on
          if (yields < 3 && this.makeWay(tx, tz)) { yields++; lastProgress = performance.now(); continue; }
          // wedged against a door leaf that swung round: ease clear of it, then carry on along the route
          if (unwedges < 3 && this.player.unwedge?.()) { unwedges++; lastProgress = performance.now(); continue; }
          attempts++;
          if (attempts <= 4) {
            // go round: a step to the free side, then a fresh route from there
            const side = this.sidestep(tx, tz);
            sub = side ? [side, [x, z]] : this.plan(x, z);
            replanAfterSide = !!side;
          } else {
            // truly boxed in (very rare): only now place the visitor at the next free point of the route
            this.player.teleport(tx, f.y + 0.4, tz);
            sub = this.plan(x, z);
          }
          k = 0;
          best = Infinity;
          lastProgress = performance.now();
          this.walkPts = remaining();
        }
      }
    }
    this.player.autopilot = null;
    this.minimap.target = null;
    this.walkIdx = points.length; // route done: she carries on just past its end
    const g = this.getGuide();
    if (g) g.beingLetPast = false;
  }

  /** The receptionist narrates the stop; the tour stays here until she has finished, then gives a short moment to look around. */
  async narrateStep(step) {
    if (!this.narrate) return;
    await this.guideInPlace();
    this.faceGuide();
    let done = false;
    this.narrate(step).then(() => { done = true; }, () => { done = true; });
    while (!done) { await frame(); this.check(); }
    await this.wait(400);
  }

  // ------------------------------------------------------------ control
  async start(fromIndex = 0) {
    if (this.active || this.starting) return;
    // a tour that was just stopped must finish unwinding first, or two tours would drive the visitor at once
    this.starting = true;
    await this.running;
    this.starting = false;
    let done;
    this.running = new Promise((r) => { done = r; });
    try { await this.run(fromIndex); } finally { done(); }
  }

  async run(fromIndex) {
    this.active = true;
    this.paused = false;
    emit('tour:start', { steps: this.steps });
    try {
      for (let i = fromIndex; i < this.steps.length; i++) {
        this.index = i;
        emit('tour:step', { index: i, step: this.steps[i], total: this.steps.length });
        if (i > 0) this.startEscort(); // she greets from behind the desk, then comes along
        this.nextDest = this.steps[i + 1]?.dest ?? null; // she stands on the side the tour goes on from
        await this.steps[i].run();
        await this.narrateStep(this.steps[i]);
      }
      emit('tour:complete');
    } catch (e) {
      if (!(e instanceof TourAbort)) console.error(e);
    } finally {
      this.active = false;
      this.player.autopilot = null;
      this.player.lookTarget = null;
      this.player.faceTarget = null;
      this.minimap.target = null;
      this.walkPts = null;
      this.presentAt = null;
      this.getGuide()?.endEscort(); // she stays with the visitor; she returns to the desk once they walk off
      emit('tour:end', { index: this.index });
    }
  }

  togglePause() {
    this.paused = !this.paused;
    if (this.paused) this.player.autopilot = null;
    emit('tour:paused', { paused: this.paused });
  }

  stop() {
    this.active = false;
  }
}

