import * as THREE from 'three';
import { nodeName, rotateBoneWorld, setBoneWorldQuat, moveBoneWorld } from './AvatarLibrary.js';

const DEG = Math.PI / 180;
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _q = new THREE.Quaternion();

/**
 * Seated-at-desk geometry in the CHAIR FRAME: origin on the floor at the chair centre,
 * +Z = the direction the person faces (towards the desk), +X = the person's left.
 * Numbers come from the office furniture models (chair seat top 0.51 m, keyboard row 0.55 m ahead,
 * desk top 0.75 m, mouse 0.30 m to the right of the keyboard centre).
 */
export const SEAT = {
  personX: 0.06, // sit slightly left of the chair centre so the right knee clears the drawer unit
  pelvisY: 0.63, // hip joint height: seat top (0.51) + half a thigh
  pelvisZ: -0.04, // clear of the backrest
  ankleForward: 0.4,
  hipHalf: 0.095,
  wristY: 0.82, // just above the keyboard (top at 0.77 m)
  leftWrist: new THREE.Vector3(0.1, 0.82, 0.43),
  rightWrist: new THREE.Vector3(-0.26, 0.82, 0.47), // on the mouse
};

const bone = (work, name) => work.getObjectByName(nodeName(name));
const worldPos = (b, out) => b.getWorldPosition(out);

/** rotate `bone` by the shortest arc so (child − bone) points at `target` */
function aimBone(b, child, target) {
  const from = worldPos(b, _a).clone();
  const cur = worldPos(child, _b).sub(from).normalize();
  const want = _c.copy(target).sub(from).normalize();
  _q.setFromUnitVectors(cur, want);
  rotateBoneWorld(b, _q);
}

/** analytic two-bone IK in world space with a pole (bend direction hint) */
function solveTwoBone(root, mid, end, target, pole) {
  const S = worldPos(root, new THREE.Vector3());
  const a = worldPos(mid, new THREE.Vector3()).distanceTo(S);
  const b = worldPos(end, new THREE.Vector3()).distanceTo(worldPos(mid, new THREE.Vector3()));
  const dir = target.clone().sub(S);
  const d = THREE.MathUtils.clamp(dir.length(), Math.abs(a - b) + 0.01, a + b - 0.01);
  const axis = dir.normalize();
  const x = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(a * a - x * x, 0));
  const perp = pole.clone().addScaledVector(axis, -pole.dot(axis)).normalize();
  const knee = S.clone().addScaledVector(axis, x).addScaledVector(perp, h);
  aimBone(root, mid, knee);
  aimBone(mid, end, S.clone().addScaledVector(axis, d));
}

/** Pose `work` (a clone of the template, facing +Z, standing) into the seated pose. */
export function buildSeatedPose(work) {
  const B = (n) => bone(work, n);
  work.updateMatrixWorld(true);
  const pelvis = B('Bip01 Pelvis');
  const feet = { L: B('Bip01 L Foot'), R: B('Bip01 R Foot') };
  const footQ = { L: feet.L.getWorldQuaternion(new THREE.Quaternion()), R: feet.R.getWorldQuaternion(new THREE.Quaternion()) };
  const ankleH = worldPos(feet.L, new THREE.Vector3()).y;

  // 1) hips down onto the seat
  const target = new THREE.Vector3(SEAT.personX, SEAT.pelvisY, SEAT.pelvisZ);
  moveBoneWorld(B('Bip01'), target.sub(worldPos(pelvis, new THREE.Vector3())));

  // 2) relaxed forward lean of the back, head looking at the screen.
  //    NB: in this rig the thighs are children of Bip01_Spine, so the back is leaned BEFORE the legs are solved.
  const pitch = (name, deg) => rotateBoneWorld(B(name), _q.setFromAxisAngle(X, deg * DEG));
  pitch('Bip01 Spine', 4);
  pitch('Bip01 Spine1', 3);
  pitch('Bip01 Spine2', 2);
  pitch('Bip01 Neck', -2);
  pitch('Bip01 Head', 3);

  // 3) legs: thighs forward, knees bent, feet flat on the floor
  for (const [s, sx] of [['L', 1], ['R', -1]]) {
    const ankle = new THREE.Vector3(SEAT.personX + sx * SEAT.hipHalf, ankleH, SEAT.pelvisZ + SEAT.ankleForward);
    solveTwoBone(B(`Bip01 ${s} Thigh`), B(`Bip01 ${s} Calf`), feet[s], ankle, new THREE.Vector3(sx * 0.05, 0.25, 1));
    setBoneWorldQuat(feet[s], footQ[s]);
  }

  // 4) arms: left hand on the keyboard, right hand on the mouse, palms down
  for (const [s, sx, wrist] of [['L', 1, SEAT.leftWrist], ['R', -1, SEAT.rightWrist]]) {
    const upper = B(`Bip01 ${s} UpperArm`);
    const fore = B(`Bip01 ${s} Forearm`);
    const hand = B(`Bip01 ${s} Hand`);
    solveTwoBone(upper, fore, hand, wrist.clone(), new THREE.Vector3(sx * 0.35, -1, -0.25));
    // palm down: twist the hand about the finger axis until the thumb is level and points to the middle
    const mid = B(`Bip01 ${s} Finger2`);
    const thumb = B(`Bip01 ${s} Finger0`);
    const axis = worldPos(mid, new THREE.Vector3()).sub(worldPos(hand, new THREE.Vector3())).normalize();
    const base = hand.quaternion.clone();
    let best = 0;
    let bestCost = Infinity;
    for (let deg = -180; deg < 180; deg += 6) {
      hand.quaternion.copy(base);
      rotateBoneWorld(hand, _q.setFromAxisAngle(axis, deg * DEG));
      const t = worldPos(thumb, new THREE.Vector3()).sub(worldPos(hand, new THREE.Vector3()));
      t.addScaledVector(axis, -t.dot(axis)); // component across the hand
      const cost = Math.abs(t.y) * 2 + (t.x * -sx > 0 ? 0 : 1); // level + towards the body centre-line
      if (cost < bestCost) { bestCost = cost; best = deg; }
    }
    hand.quaternion.copy(base);
    rotateBoneWorld(hand, _q.setFromAxisAngle(axis, best * DEG));
  }
  work.updateMatrixWorld(true);
  return { ankleH };
}

// ------------------------------------------------------------------------ animation
function rng32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const smooth = (x) => x * x * (3 - 2 * x);

/** 0..1 envelope made of random "on" intervals with soft edges; always 0 at both ends (loop-safe) */
function bursts(rand, D, onMin, onMax, offMin, offMax, startOn = 0.0) {
  const iv = [];
  let t = 0.6 + rand() * offMax * 0.5;
  while (t < D - 1.2) {
    const len = onMin + rand() * (onMax - onMin);
    if (t + len > D - 0.8) break;
    iv.push([t, t + len]);
    t += len + offMin + rand() * (offMax - offMin);
  }
  return (time) => {
    let v = 0;
    for (const [a, b] of iv) {
      const r = Math.min(smooth(THREE.MathUtils.clamp((time - a) / 0.25, 0, 1)), smooth(THREE.MathUtils.clamp((b - time) / 0.3, 0, 1)));
      v = Math.max(v, r);
    }
    return Math.max(v, startOn);
  };
}

/** smooth periodic wander (sum of sines whose periods divide the loop length) */
function wander(rand, D, amp, maxHarm = 6) {
  const parts = [];
  for (let i = 0; i < 3; i++) parts.push({ k: 1 + Math.floor(rand() * maxHarm), ph: rand() * Math.PI * 2, a: 0.4 + rand() * 0.6 });
  const norm = parts.reduce((s, p) => s + p.a, 0);
  return (t) => (amp * parts.reduce((s, p) => s + p.a * Math.sin((2 * Math.PI * p.k * t) / D + p.ph), 0)) / norm;
}

const VARIANTS = [
  { name: 'typing', D: 16, kbd: 0.78, mouse: 0.2, look: 1 },
  { name: 'mouse', D: 19, kbd: 0.3, mouse: 0.8, look: 1.2 },
  { name: 'read', D: 23, kbd: 0.15, mouse: 0.15, look: 0.7 },
];

/**
 * Build the three looping desk-work clips for a posed `work` clone.
 * Every bone gets a track (static ones with two keys), so a fresh clone that plays a clip
 * ends up in exactly the seated pose.
 */
export function makeSeatedClips(work, seed = 1) {
  const bones = [];
  work.traverse((o) => { if (o.isBone) bones.push(o); });
  const base = new Map(bones.map((b) => [b.name, b.quaternion.clone()]));
  const B = (n) => bone(work, n);

  // parent-space versions of the three world axes, evaluated in the seated pose
  const axes = new Map();
  const axesFor = (b) => {
    if (!axes.has(b.name)) {
      b.parent.updateWorldMatrix(true, false);
      const inv = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
      axes.set(b.name, { x: X.clone().applyQuaternion(inv), y: Y.clone().applyQuaternion(inv), z: Z.clone().applyQuaternion(inv) });
    }
    return axes.get(b.name);
  };

  const named = (n) => B(n);
  // Bip01_Spine also carries the thighs, so it is never animated (it would make the knees bob)
  const spine = ['Bip01 Spine1', 'Bip01 Spine2'].map(named);
  const neck = named('Bip01 Neck');
  const head = named('Bip01 Head');
  const sides = ['L', 'R'];
  const arm = {};
  const fingers = {};
  for (const s of sides) {
    arm[s] = { upper: named(`Bip01 ${s} UpperArm`), fore: named(`Bip01 ${s} Forearm`), hand: named(`Bip01 ${s} Hand`), clav: named(`Bip01 ${s} Clavicle`) };
    fingers[s] = [1, 2, 3, 4].flatMap((n) => [named(`Bip01 ${s} Finger${n}`), named(`Bip01 ${s} Finger${n}1`)]);
  }
  const animated = [...spine, neck, head, ...sides.flatMap((s) => [arm[s].upper, arm[s].fore, arm[s].hand, arm[s].clav, ...fingers[s]])];
  for (const b of animated) axesFor(b);

  const clips = [];
  VARIANTS.forEach((V, vi) => {
    const rand = rng32(seed * 1013 + vi * 7919);
    const D = V.D;
    const STEP = 0.08;
    const N = Math.round(D / STEP);
    const times = Array.from({ length: N + 1 }, (_, i) => (i * D) / N);
    const out = new Map(animated.map((b) => [b.name, []]));

    // slow signals (periodic)
    const breath = (t) => Math.sin((2 * Math.PI * t) / D * Math.round(D / 4.2));
    const headYaw = wander(rand, D, 7 * V.look);
    const headPitch = wander(rand, D, 3.5);
    const spineSway = wander(rand, D, 1.2, 3);
    const kbdBurst = bursts(rand, D, 1.2, 3.4, 0.8, 3.2);
    const mouseBurst = bursts(rand, D, 0.8, 2.6, 1, 4.5);
    const leanEvents = bursts(rand, D, 1.4, 2.6, 5, 9);
    const lookAway = bursts(rand, D, 1.6, 2.8, 6, 12);
    const lookDir = rand() < 0.5 ? 1 : -1;
    const clickAt = Array.from({ length: 3 }, () => 1 + rand() * (D - 2));
    const jitter = () => rand() * 2 - 1;
    const fingerRand = fingers.L.map(() => rand());

    for (let i = 0; i <= N; i++) {
      const t = times[i];
      const wrap = i === N; // last key must equal the first
      const kb = kbdBurst(t) * V.kbd;
      const ms = mouseBurst(t) * V.mouse;
      const lean = leanEvents(t) * (vi === 2 ? 1.6 : 1);
      const away = lookAway(t);
      const rot = (b, aX, aY, aZ) => {
        const ax = axes.get(b.name);
        const q = new THREE.Quaternion();
        const tmp = new THREE.Quaternion();
        if (aX) q.multiply(tmp.setFromAxisAngle(ax.x, aX * DEG));
        if (aY) q.multiply(tmp.setFromAxisAngle(ax.y, aY * DEG));
        if (aZ) q.multiply(tmp.setFromAxisAngle(ax.z, aZ * DEG));
        return q.multiply(base.get(b.name)).clone();
      };
      const push = (b, aX = 0, aY = 0, aZ = 0) => {
        const q = wrap ? out.get(b.name)[0] : rot(b, aX, aY, aZ);
        out.get(b.name).push(q);
      };
      const J = wrap ? 0 : 1; // jitter disabled on the closing key

      // back: breathing, sway, posture shifts (lean back 6° / forward 4°)
      const pitchTotal = breath(t) * 0.7 + lean * -5 * (vi === 1 ? 0.5 : 1);
      push(spine[0], pitchTotal * 0.55 + kb * -0.6, spineSway(t) * 0.6);
      push(spine[1], pitchTotal * 0.55, spineSway(t) * 0.6);
      // neck / head: look around the screen, glance away sometimes, nod
      push(neck, headPitch(t) * 0.4 - lean * -2, (headYaw(t) + away * 28 * lookDir) * 0.35);
      push(head, headPitch(t) * 0.6 + breath(t) * -0.3 + kb * 1.5, (headYaw(t) + away * 28 * lookDir) * 0.65, away * 3 * lookDir);

      for (const s of sides) {
        const isKbd = s === 'L';
        const act = isKbd ? kb : kb * 0.15 + ms; // right hand rests on the mouse
        const A = arm[s];
        const clickNow = !isKbd && clickAt.some((c) => Math.abs(t - c) < STEP * 0.9) ? 1 : 0;
        // shoulders & arms: tiny typing motion / mouse sliding / resting weight
        push(A.clav, breath(t) * 0.5 * (isKbd ? 1 : -1) * 0.3);
        push(A.upper, act * J * jitter() * 0.8 + lean * 3, isKbd ? 0 : Math.sin((2 * Math.PI * 3 * t) / D) * ms * 4, 0);
        push(A.fore, act * J * jitter() * 1.6 - lean * 2, isKbd ? 0 : Math.sin((2 * Math.PI * 5 * t) / D + 1) * ms * 5, 0);
        push(A.hand, act * J * jitter() * 4 + (isKbd ? 0 : 2), isKbd ? 0 : Math.sin((2 * Math.PI * 4 * t) / D) * ms * 3, 0);
        // fingers: curl randomly while typing; right index clicks the mouse
        fingers[s].forEach((f, fi) => {
          const base1 = fi % 2 === 0;
          const typing = isKbd ? kb : kb * 0.25;
          const rest = base1 ? 8 : 14;
          let curl = rest + typing * J * (base1 ? 14 : 20) * (0.3 + 0.7 * Math.abs(jitter()) * (0.5 + fingerRand[fi]));
          if (!isKbd && fi < 2 && clickNow) curl += base1 ? 8 : 12;
          push(f, curl - rest);
        });
      }
    }

    const tracks = [];
    for (const b of bones) {
      const arr = out.get(b.name);
      if (arr) {
        const values = new Float32Array(arr.length * 4);
        arr.forEach((q, i) => q.toArray(values, i * 4));
        tracks.push(new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, times, values));
      } else {
        const q = base.get(b.name);
        tracks.push(new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, [0, D], [q.x, q.y, q.z, q.w, q.x, q.y, q.z, q.w]));
      }
    }
    const root = work.getObjectByName('Bip01');
    tracks.push(new THREE.VectorKeyframeTrack('Bip01.position', [0, D], [...root.position.toArray(), ...root.position.toArray()]));
    clips.push(new THREE.AnimationClip(`seated_${V.name}`, D, tracks));
  });
  return clips;
}
