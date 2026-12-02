import * as THREE from 'three';
import { AvatarLibrary, nodeName, rotateBoneWorld, moveBoneWorld, tintOutfit } from './AvatarLibrary.js';
import { emit } from '../utils/events.js';

const UP = new THREE.Vector3(0, 1, 0);
const X = new THREE.Vector3(1, 0, 0);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const damp = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
const _q = new THREE.Quaternion();
const _v = new THREE.Vector3();

const MODEL = { id: 'business-female-01', file: 'business-female-01', gender: 'f', height: 1.68, suit: '#5c1826' }; // burgundy blazer — stands out from the team
const CLIP_FILES = { idle: 'f_idle_neutral_01', talk: 'f_gestic_talk_neutral_01', wave: 'f_wave_01', thoughtful: 'f_gestic_thoughtful_01', walk: 'f_walk_neutral_01' };
const WALK_SPEED = 1.2; // m/s while guiding
const FOLLOW_FAR = 4.6; // wait for the visitor when they fall this far behind
const FOLLOW_OK = 3.0; // …and carry on when they are this close again
const PERSONAL = 0.9; // she never walks closer than this to the visitor (metres)

/** length of a route from (x, z) through its waypoints */
function pathLength(x, z, path) {
  let len = 0;
  for (const p of path) { len += Math.hypot(p.x - x, p.z - z); x = p.x; z = p.z; }
  return len;
}

/** vowel openness 0..1 for lip-sync (Latin letters and Bangla vowel signs) */
function openness(ch) {
  if (!ch) return 0;
  if ('aoAOআঅঔওো'.includes(ch) || 'া ো'.includes(ch)) return 1;
  if ('eEuUএউুূেঐ'.includes(ch)) return 0.72;
  if ('iIইিীঈ'.includes(ch)) return 0.5;
  if (/\s|[.,!?;:—-]/.test(ch)) return 0;
  return 0.28;
}

/**
 * The virtual receptionist: a rigged, animated AI-assistant avatar that
 *  - stands behind the reception desk and turns (body + head) towards the visitor,
 *  - greets with a wave, talks with gestures and lip movement while she "speaks",
 *  - walks the visitor to real rooms along a path found on the actual collision geometry.
 */
export class Receptionist {
  /**
   * @param {{scene, physics, nav:import('../navigation/NavGrid.js').NavGrid, doors, floorY:number, post:{x,z,yaw}, zone:number[], baseUrl:string}} o
   */
  constructor(o) {
    Object.assign(this, o);
    this.library = new AvatarLibrary();
    this.state = 'post';
    this.x = o.post.x;
    this.z = o.post.z;
    this.heading = o.post.yaw;
    this.path = [];
    this.dest = null;
    this.speed = 0;
    this.w = { idle: 1, walk: 0, talk: 0, wave: 0, thoughtful: 0 };
    this.headYaw = 0;
    this.speech = null;
    this.waveT = 0;
    this.thinkT = 0;
    this.visitorInZone = false;
    this.greeted = false;
    this.blink = { next: 2, t: -1 };
    this.jaw = { v: 0 };
    this.stuck = { t: 0, x: this.x, z: this.z };
    this.callbacks = {};
    this.lookTarget = null;
  }

  async init() {
    const L = this.library;
    const tpl = await L.loadTemplate({ id: MODEL.id, url: `${this.baseUrl}models/npc/${MODEL.file}.glb`, gender: 'f', height: MODEL.height });
    tintOutfit(tpl, MODEL.suit);
    this.tpl = tpl;
    this.clips = {};
    for (const [name, file] of Object.entries(CLIP_FILES)) {
      const clip = await L.loadClip('f', name, `${this.baseUrl}models/anims/${file}.glb`);
      L.alignClip(tpl, clip);
      this.clips[name] = clip;
    }
    this.groundSpeed = L.measureGroundSpeed(tpl, this.clips.walk) || 1;

    this.inst = tpl.clone();
    this.inst.traverse((o) => { if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = true; } });
    this.holder = new THREE.Group();
    this.holder.add(this.inst);
    this.holder.position.set(this.x, this.floorY, this.z);
    this.holder.rotation.y = this.heading;
    this.scene.add(this.holder);

    this.mixer = new THREE.AnimationMixer(this.inst);
    this.act = {};
    for (const [name, clip] of Object.entries(this.clips)) {
      const a = this.mixer.clipAction(clip);
      if (name === 'wave' || name === 'thoughtful') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      a.play();
      a.setEffectiveWeight(name === 'idle' ? 1 : 0);
      this.act[name] = a;
    }
    this.act.talk.time = Math.random() * 20;

    // bones the clips drive (my face layer must not accumulate on those)
    this.driven = new Set();
    for (const c of Object.values(this.clips)) for (const t of c.tracks) this.driven.add(t.name.split('.')[0]);
    const B = (n) => this.inst.getObjectByName(nodeName(n));
    this.bones = {
      neck: B('Bip01 Neck'), head: B('Bip01 Head'), jaw: B('Bip01 MJaw'), lip: B('Bip01 MBottomLip'),
      lidTL: B('Bip01 LEyeBlinkTop'), lidTR: B('Bip01 REyeBlinkTop'), lidBL: B('Bip01 LEyeBlinkBottom'), lidBR: B('Bip01 REyeBlinkBottom'),
    };
    this.rest = new Map();
    for (const b of Object.values(this.bones)) if (b) this.rest.set(b, { q: b.quaternion.clone(), p: b.position.clone() });
    this.calibrateFace();

    // collision body so the visitor cannot walk through her
    const k = this.physics.kinematic(this.x, this.floorY, this.z, [{ hx: 0.25, hy: 0.9, hz: 0.25, y: 0.9 }]);
    this.body = k.body;
    k.colliders.forEach((c) => this.physics.cameraIgnore.add(c.handle));

    this.mixer.update(0);
    this.tpl.root.updateMatrixWorld(true);
    return this;
  }

  /** Work out which way the jaw / eyelids have to move (rig-agnostic) */
  calibrateFace() {
    const { jaw, lip, lidTL, lidBL } = this.bones;
    this.jawSign = 1;
    this.inst.updateMatrixWorld(true);
    if (jaw && lip) {
      const r = this.rest.get(jaw);
      const y0 = lip.getWorldPosition(_v).y;
      rotateBoneWorld(jaw, _q.setFromAxisAngle(X.clone().applyQuaternion(this.holder.quaternion), 8 * Math.PI / 180));
      const y1 = lip.getWorldPosition(_v).y;
      this.jawSign = y1 < y0 ? 1 : -1;
      jaw.quaternion.copy(r.q);
      jaw.updateMatrixWorld(true);
    }
    // one eyelid travel in world units (about 0.4 % of height)
    this.lidTravel = MODEL.height * 0.0026;
    this.lidOk = !!(lidTL && lidBL);
  }

  // ----------------------------------------------------------------------------- public API
  on(name, fn) { this.callbacks[name] = fn; }
  emitCb(name, ...a) { this.callbacks[name]?.(...a); }

  get pos() { return _v.set(this.x, this.floorY, this.z); }
  get busy() { return this.state === 'leading' || this.state === 'waiting' || this.state === 'returning' || this.state === 'escort'; }

  /** Start "speaking" `text` (drives the talking gesture and mouth). Returns when finished. */
  say(text, { cps = 17, gesture = "talk" } = {}) {
    if (gesture === "wave") this.wave();
    this.endSpeech();
    const dur = Math.max(1.6, text.length / cps);
    return new Promise((resolve) => {
      this.speech = { text, t0: performance.now() / 1000, dur, idx: 0, gesture, resolve, external: false };
    });
  }

  /** Speech driven from outside (browser TTS): progress comes from boundary events */
  beginExternalSpeech(text, gesture = 'talk') {
    this.endSpeech();
    this.speech = { text, t0: performance.now() / 1000, dur: 1e9, idx: 0, gesture, resolve: () => {}, external: true };
  }

  setSpeechIndex(i) { if (this.speech) this.speech.idx = i; }

  endSpeech() {
    if (!this.speech) return;
    const s = this.speech;
    this.speech = null;
    s.resolve?.();
  }

  wave() { this.waveT = this.clips.wave.duration; this.act.wave.reset().play(); }
  think() { this.thinkT = this.clips.thoughtful.duration * 0.9; this.act.thoughtful.reset().play(); }

  /**
   * Walk to a destination point. Returns false when no walkable route exists.
   * @param {{x:number,z:number}} point
   */
  guideTo(point, id) {
    const path = this.nav.findPath(this.x, this.z, point.x, point.z, this.leaves());
    if (!path) return false;
    this.path = path;
    this.dest = { id, ...point };
    this.state = 'leading';
    this.stuck = { t: 0, x: this.x, z: this.z };
    return true;
  }

  returnToPost() {
    if (Math.hypot(this.x - this.post.x, this.z - this.post.z) < 0.25) { this.state = 'post'; return true; }
    const path = this.nav.findPath(this.x, this.z, this.post.x, this.post.z, this.leaves());
    if (!path) return false;
    this.path = path;
    this.dest = { id: 'post', x: this.post.x, z: this.post.z };
    this.state = 'returning';
    return true;
  }

  stopGuiding() {
    if (this.busy) { this.path = []; this.state = 'arrived'; this.dest = null; }
  }

  /**
   * Guided-tour companion: she walks with the visitor (a little ahead of them on the route) and
   * stands beside them at each stop. `target()` returns where she should be right now.
   * @param {() => ({x:number, z:number} | null)} target
   */
  escort(target) {
    this.escortTarget = target;
    this.escortSpeed = WALK_SPEED;
    this.escortReplan = 0;
    this.path = [];
    this.dest = null;
    this.state = 'escort';
  }

  endEscort() {
    if (this.state !== 'escort') return;
    this.escortTarget = null;
    this.path = [];
    this.state = 'arrived';
  }

  /**
   * A door just ahead of her on the way to (wx, wz) that has not finished opening. She waits in front of it —
   * walking on would take her straight through the glass leaf (she is moved kinematically, nothing stops her).
   */
  doorAhead(wx, wz) {
    for (const d of this.doors?.doors?.values() ?? []) {
      if (d.opts.locked || (d.open && !d.busy) || Math.abs(d.center.y - (this.floorY + 1.15)) > 2) continue;
      const dx = d.center.x - this.x;
      const dz = d.center.z - this.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 1.3 || dist < 0.15) continue;
      const L = Math.hypot(wx - this.x, wz - this.z) || 1;
      if ((dx * (wx - this.x) + dz * (wz - this.z)) / (dist * L) > 0.5) return true;
    }
    return false;
  }

  /** open door leaves near her, as obstacles for her routes (the walkable grid does not contain door leaves) */
  leaves() { return this.doors?.leafObstacles?.(this.x, this.z, 8) ?? []; }

  /** which doors near her stand open — a change means her route is planned again */
  doorState() {
    let s = '';
    for (const d of this.doors?.doors?.values() ?? []) {
      if (d.open && !d.busy && Math.hypot(d.center.x - this.x, d.center.z - this.z) < 8) s += d.id;
    }
    return s;
  }

  /** distance (m) from her to a point */
  distTo(x, z) { return Math.hypot(this.x - x, this.z - z); }

  // ----------------------------------------------------------------------------- per-frame
  /** @param {THREE.Vector3} visitor feet position */
  update(dt, visitor, camera) {
    const dx = visitor.x - this.x;
    const dz = visitor.z - this.z;
    const dist = Math.hypot(dx, dz);
    const toVisitor = Math.atan2(dx, dz);

    // reception zone enter / leave
    const [x0, z0, x1, z1] = this.zone;
    const inZone = visitor.x > x0 && visitor.x < x1 && visitor.z > z0 && visitor.z < z1 && Math.abs(visitor.y - this.floorY) < 1.5;
    if (inZone && !this.visitorInZone) this.emitCb('zoneEnter');
    if (!inZone && this.visitorInZone) this.emitCb('zoneLeave');
    this.visitorInZone = inZone;

    let moving = false;
    switch (this.state) {
      case 'post': case 'arrived': {
        // face the visitor when they are close; otherwise the post direction
        const want = this.state === 'post' && (!inZone && dist > 7) ? this.post.yaw : toVisitor;
        const diff = Math.abs(wrap(want - this.heading));
        if (diff > 0.6 || (this.speech && diff > 0.25)) this.heading += wrap(want - this.heading) * (1 - Math.exp(-4 * dt));
        break;
      }
      case 'leading': case 'returning': moving = this.followPath(dt, dist, toVisitor); break;
      case 'escort': moving = this.followEscort(dt, toVisitor, visitor); break;
      case 'waiting': {
        const want = toVisitor;
        this.heading += wrap(want - this.heading) * (1 - Math.exp(-5 * dt));
        if (dist < FOLLOW_OK) this.state = this.dest?.id === 'post' ? 'returning' : 'leading';
        break;
      }
      default: break;
    }
    if (this.state === 'returning' && !this.path.length) this.arrive();

    this.speed = damp(this.speed, moving ? (this.state === 'escort' ? this.escortSpeed : WALK_SPEED) : 0, 8, dt);
    this.updateSpeech(dt);
    this.updateAnimation(dt, moving);
    this.updateHead(dt, camera, dist, toVisitor, inZone);

    // transform + physics body
    this.holder.position.set(this.x, this.floorY, this.z);
    this.holder.rotation.y = this.heading;
    this.body.setNextKinematicTranslation({ x: this.x, y: this.floorY, z: this.z });
  }

  followPath(dt, dist, toVisitor) {
    const wp = this.path[0];
    if (!wp) { this.arrive(); return false; }
    // do not outrun the visitor
    if (this.state === 'leading' && dist > FOLLOW_FAR) { this.state = 'waiting'; return false; }
    if (this.doorAhead(wp.x, wp.z)) { this.stuck.t = 0; return false; } // let the door swing fully open first
    // a door near her has just opened: plan again so she walks between its leaves, not through them
    const ds = this.doorState();
    if (ds !== this.lastDoorState) {
      this.lastDoorState = ds;
      const p = this.nav.findPath(this.x, this.z, this.dest.x, this.dest.z, this.leaves());
      if (p?.length) { this.path = p; return true; }
    }
    const dx = wp.x - this.x;
    const dz = wp.z - this.z;
    const d = Math.hypot(dx, dz);
    const want = Math.atan2(dx, dz);
    this.heading += wrap(want - this.heading) * (1 - Math.exp(-7 * dt));
    const turnLeft = Math.abs(wrap(want - this.heading));
    const step = Math.min(d, WALK_SPEED * dt * (turnLeft > 0.9 ? 0.25 : 1));
    if (d < 0.12) { this.path.shift(); if (!this.path.length) this.arrive(); return !!this.path.length; }
    this.x += (dx / d) * step;
    this.z += (dz / d) * step;
    // stuck detection (e.g. the visitor is standing in the way)
    this.stuck.t += dt;
    if (this.stuck.t > 2) {
      if (Math.hypot(this.x - this.stuck.x, this.z - this.stuck.z) < 0.15) {
        const p = this.nav.findPath(this.x, this.z, this.dest.x, this.dest.z, this.leaves());
        if (p) this.path = p;
      }
      this.stuck = { t: 0, x: this.x, z: this.z };
    }
    return true;
  }

  /** companion walking: re-plan on the nav grid a few times a second, keep pace with the visitor */
  followEscort(dt, toVisitor, visitor) {
    // the visitor has come too close (walking past her, turning round): she takes a small step back, as people do
    const vx = this.x - visitor.x;
    const vz = this.z - visitor.z;
    const vd = Math.hypot(vx, vz);
    if (vd > 0.01 && vd < PERSONAL - 0.1 && !this.beingLetPast) {
      const s = Math.min(PERSONAL - vd, 1.0 * dt);
      const bx = this.x + (vx / vd) * s;
      const bz = this.z + (vz / vd) * s;
      if (this.nav.isWalkable(bx, bz)) {
        this.x = bx;
        this.z = bz;
        this.heading += wrap(toVisitor - this.heading) * (1 - Math.exp(-5 * dt));
        return false; // a small shuffle back, facing the visitor — not a walk cycle
      }
    }
    const t = this.escortTarget?.();
    const remaining = t ? Math.hypot(t.x - this.x, t.z - this.z) : 0;
    this.escortReplan -= dt;
    if (t && remaining > 0.3 && this.escortReplan <= 0) {
      this.escortReplan = 0.35;
      // walk round the visitor, never through (or into) them
      const leaves = this.leaves();
      let p = this.nav.findPath(this.x, this.z, t.x, t.z, [{ x: visitor.x, z: visitor.z, r: 1.0, w: 20 }, ...leaves]);
      // keeping clear of the visitor must never turn into a walk round a whole block of desks
      if (p && pathLength(this.x, this.z, p) > remaining * 1.6 + 2) p = this.nav.findPath(this.x, this.z, t.x, t.z, leaves) ?? p;
      this.path = p ?? [];
    }
    const wp = this.path[0];
    if (!t || remaining < 0.3 || !wp) {
      // standing beside the visitor: face them (she presents to them)
      this.atDoor = false;
      this.path = [];
      this.heading += wrap(toVisitor - this.heading) * (1 - Math.exp(-5 * dt));
      return false;
    }
    // walking pace (≈ the visitor's 1.4 m/s about a metre from her mark), a brisker step when she has fallen behind
    this.escortSpeed = THREE.MathUtils.clamp(0.9 + remaining * 0.6, 0.9, 1.7);
    this.atDoor = this.doorAhead(wp.x, wp.z);
    if (this.atDoor) return false; // let the door swing fully open first
    const dx = wp.x - this.x;
    const dz = wp.z - this.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.12) { this.path.shift(); return true; }
    const want = Math.atan2(dx, dz);
    this.heading += wrap(want - this.heading) * (1 - Math.exp(-7 * dt));
    const turnLeft = Math.abs(wrap(want - this.heading));
    const step = Math.min(d, this.escortSpeed * dt * (turnLeft > 0.9 ? 0.35 : 1));
    let mx = (dx / d) * step;
    let mz = (dz / d) * step;
    // personal space: she never steps closer than about a metre to the visitor — at that distance she goes
    // round them instead (the part of her step towards them is dropped)
    const rx = this.x - visitor.x;
    const rz = this.z - visitor.z;
    const rd = Math.hypot(rx, rz) || 1;
    const after = Math.hypot(rx + mx, rz + mz);
    // while the visitor stands aside to let her by (a narrow corridor) she may pass a little closer, as people do
    if (after < (this.beingLetPast ? 0.7 : PERSONAL)) {
      const inward = -(mx * rx + mz * rz) / rd;
      if (inward > 0) { mx += (rx / rd) * inward; mz += (rz / rd) * inward; }
      // little or nothing left of the step (the visitor is straight ahead): stand and wait — never walk on the spot
      if (Math.hypot(mx, mz) < step * 0.12 || !this.nav.isWalkable(this.x + mx, this.z + mz)) {
        this.blockedByVisitor = true;
        return false;
      }
    }
    this.blockedByVisitor = false;
    this.x += mx;
    this.z += mz;
    return true;
  }

  arrive() {
    const id = this.dest?.id;
    this.path = [];
    if (id === 'post') {
      this.state = 'post';
      this.dest = null;
      return;
    }
    this.state = 'arrived';
    this.dest = null;
    this.emitCb('arrived', id);
  }

  // ----------------------------------------------------------------------------- animation layers
  updateSpeech(dt) {
    const s = this.speech;
    if (!s) { this.jaw.v = damp(this.jaw.v, 0, 18, dt); return; }
    const t = performance.now() / 1000 - s.t0;
    if (!s.external) {
      s.idx = Math.floor((t / s.dur) * s.text.length);
      if (t >= s.dur) { this.endSpeech(); return; }
    }
    // syllable-ish rhythm on top of the letter shape
    const ch = s.text[Math.min(s.idx, s.text.length - 1)];
    const target = openness(ch) * (0.55 + 0.45 * Math.abs(Math.sin(t * 13)));
    this.jaw.v = damp(this.jaw.v, target, 22, dt);
  }

  updateAnimation(dt, moving) {
    const speaking = !!this.speech;
    if (this.waveT > 0) this.waveT -= dt;
    if (this.thinkT > 0) this.thinkT -= dt;
    const target = { idle: 0, walk: 0, talk: 0, wave: 0, thoughtful: 0 };
    if (moving || this.state === 'leading' || this.state === 'returning') target.walk = 1;
    else if (this.waveT > 0) target.wave = 1;
    else if (this.thinkT > 0) target.thoughtful = 1;
    else if (speaking) target.talk = 1;
    else target.idle = 1;
    if (this.state === 'waiting') { target.walk = 0; target.idle = 1; }
    for (const k of Object.keys(this.w)) {
      this.w[k] = damp(this.w[k], target[k], target[k] ? 7 : 6, dt);
      this.act[k].setEffectiveWeight(this.w[k]);
    }
    // keep the stride matched to the real ground speed (no foot sliding)
    this.act.walk.timeScale = THREE.MathUtils.clamp(Math.max(this.speed, 0.4) / this.groundSpeed, 0.5, 1.8);
    this.mixer.update(dt);
  }

  setBone(b, fn) {
    const r = this.rest.get(b);
    if (!r) return;
    if (!this.driven.has(b.name)) { b.quaternion.copy(r.q); b.position.copy(r.p); }
    fn(b, r);
  }

  updateHead(dt, camera, dist, toVisitor, inZone) {
    const { neck, head, jaw, lidTL, lidTR, lidBL, lidBR } = this.bones;
    this.holder.updateMatrixWorld(true);

    // look at the visitor (head + neck), clamped to a natural range; look ahead while walking
    let want = 0;
    const attentive = this.state === 'arrived' || this.state === 'waiting' || inZone || dist < 4.5 || this.speech;
    if (attentive) want = THREE.MathUtils.clamp(wrap(toVisitor - this.heading), -1.15, 1.15);
    // walking: eyes mostly on the way ahead, with a glance back at the visitor every few seconds — like a real guide
    const walking = this.state === 'leading' || this.state === 'returning' || (this.state === 'escort' && this.speed > 0.3);
    if (walking) want *= (performance.now() / 1000) % 4.5 < 1.1 ? 0.85 : 0.1;
    this.headYaw = damp(this.headYaw, want, 6, dt);
    if (neck && head) {
      rotateBoneWorld(neck, _q.setFromAxisAngle(UP, this.headYaw * 0.4));
      rotateBoneWorld(head, _q.setFromAxisAngle(UP, this.headYaw * 0.6));
      // slight nod while speaking
      if (this.speech) rotateBoneWorld(head, _q.setFromAxisAngle(X.clone().applyQuaternion(this.holder.quaternion), Math.sin(performance.now() / 420) * 0.025));
    }

    // mouth: emphasis on top of the clip's own talking motion
    if (jaw && this.jaw.v > 0.01) {
      rotateBoneWorld(jaw, _q.setFromAxisAngle(X.clone().applyQuaternion(this.holder.quaternion), this.jaw.v * 0.17 * this.jawSign));
    }

    // blinking
    if (this.lidOk) {
      this.blink.next -= dt;
      if (this.blink.next <= 0 && this.blink.t < 0) { this.blink.t = 0; this.blink.next = 2.2 + Math.random() * 3.6; }
      let k = 0;
      if (this.blink.t >= 0) {
        this.blink.t += dt / 0.17;
        k = Math.sin(Math.min(this.blink.t, 1) * Math.PI);
        if (this.blink.t >= 1) this.blink.t = -1;
      }
      if (k > 0.001) {
        const down = _v.set(0, -this.lidTravel * k, 0);
        const up = new THREE.Vector3(0, this.lidTravel * 0.45 * k, 0);
        for (const b of [lidTL, lidTR]) if (b) this.setBone(b, () => moveBoneWorld(b, down));
        for (const b of [lidBL, lidBR]) if (b) this.setBone(b, () => moveBoneWorld(b, up));
      } else {
        for (const b of [lidTL, lidTR, lidBL, lidBR]) if (b) this.setBone(b, (bb, r) => { bb.position.copy(r.p); });
      }
    }
  }

  dispose() {
    this.mixer?.stopAllAction();
    this.holder?.removeFromParent();
  }
}
