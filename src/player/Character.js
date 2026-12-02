import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { PLAYER } from '../config/buildingConfig.js';

const HEIGHT = 1.75;
const DEG = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
const mod1 = (x) => ((x % 1) + 1) % 1;

// reused scratch objects
const _p = new THREE.Quaternion();
const _pInv = new THREE.Quaternion();
const _r = new THREE.Quaternion();
const _v = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

/**
 * Third-person visitor avatar: idle / walk / run blended by ground speed.
 *
 * The model ships without animations, and the walk/run clips come from a rig whose
 * root is turned ~90° relative to this model's rest pose. So nothing is hard-coded:
 *  - the facing of the walk/run clips and their real ground speed are MEASURED at load,
 *  - the standing idle is built in the same orientation as the walk clip, with relaxed
 *    arms and a subtle breathing motion (the raw rest pose is a stiff A-pose that faces sideways).
 */
export class Character {
  /**
   * @param {string} url
   * @param {{ walk: string, run: string }} animUrls
   */
  async load(url, animUrls) {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(url);
    const root = gltf.scene;
    this.root = root;

    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = false;
      o.frustumCulled = false;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m) continue;
        for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
          const tex = m[key];
          if (!tex) continue;
          tex.anisotropy = 8;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.colorSpace = key === 'map' || key === 'emissiveMap' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          tex.needsUpdate = true;
        }
        if (/opacity|hair|lash|alpha/i.test(m.name || '') || m.transparent || m.alphaTest > 0) {
          m.transparent = true;
          m.depthWrite = false;
          m.side = THREE.DoubleSide;
        }
        m.needsUpdate = true;
      }
      if (o.isSkinnedMesh && (!this.skinned || o.skeleton.bones.length > this.skinned.skeleton.bones.length)) this.skinned = o;
    });
    if (!this.skinned) throw new Error('Character: no skinned mesh');

    this._fitToFloor();

    this.object = new THREE.Group();
    this.object.add(root);

    const walk = await this._loadClip(loader, animUrls.walk);
    const run = await this._loadClip(loader, animUrls.run);
    if (!walk || !run) throw new Error('Character: missing walk/run clips');
    walk.name = 'walk';
    run.name = 'run';
    this._stripRootMotion(walk);
    this._stripRootMotion(run);

    // ---- measure the clips (facing direction, true ground speed, foot phase)
    const wInfo = this._analyseGait(walk);
    const rInfo = this._analyseGait(run);
    this.faceOffset = -wInfo.facing; // rotation.y that makes the walking body face a heading
    this.walkSpeed = wInfo.groundSpeed || 1;
    this.runSpeed = rInfo.groundSpeed || 3;
    this.walkFront = wInfo.phaseFront;
    this.runFront = rInfo.phaseFront;

    // ---- natural standing pose, oriented like the walk clip
    const idle = this._makeStandingIdle(wInfo.facing);
    this.skinned.skeleton.pose(); // bones back to the rest pose before the mixer binds them

    this.mixer = new THREE.AnimationMixer(root);
    const clips = { idle, walk, run };
    this.actions = {};
    for (const n of ['idle', 'walk', 'run']) {
      const a = this.mixer.clipAction(clips[n]);
      a.play();
      a.setEffectiveWeight(n === 'idle' ? 1 : 0);
      this.actions[n] = a;
    }
    this.weights = { idle: 1, walk: 0, run: 0 };
    this.heading = this.faceOffset;
    this.mixer.update(0);
    return this;
  }

  /** Lowest / highest point of the real (skinned) mesh in the current pose, in the root's parent space */
  _extentsY() {
    const sk = this.skinned;
    this.root.updateMatrixWorld(true);
    sk.skeleton.update();
    const pos = sk.geometry.attributes.position;
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i);
      sk.applyBoneTransform(i, _v);
      _v.applyMatrix4(sk.matrixWorld);
      if (_v.y < min) min = _v.y;
      if (_v.y > max) max = _v.y;
    }
    return [min, max];
  }

  /**
   * Scale to HEIGHT and put the soles exactly on the floor. A Box3 of a skinned mesh does not
   * follow the skin (the shoes sat ~10 cm below the floor), so measure the actual vertices.
   */
  _fitToFloor() {
    const root = this.root;
    root.scale.setScalar(1);
    root.position.set(0, 0, 0);
    this.skinned.skeleton.pose();
    let [min, max] = this._extentsY();
    root.scale.setScalar(HEIGHT / Math.max(0.01, max - min));
    [min] = this._extentsY();
    root.position.y -= min;
    root.updateMatrixWorld(true);
  }

  bone(name) {
    return this.root.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name));
  }

  async _loadClip(loader, url) {
    const g = await loader.loadAsync(url);
    return g.animations[0]?.clone() ?? null;
  }

  /** Remove horizontal root motion so the physics capsule alone moves the character */
  _stripRootMotion(clip) {
    clip.tracks = clip.tracks.filter((t) => {
      if (/Footsteps/i.test(t.name)) return false;
      if (/\.position$/.test(t.name) && /(Bip01|RootNode|Hips)(\.|$)/i.test(t.name)) {
        if (t.values && t.getValueSize?.() === 3) {
          for (let i = 0; i < t.values.length; i += 3) {
            t.values[i] = 0;
            t.values[i + 2] = 0;
          }
          return true;
        }
        return false;
      }
      return true;
    });
  }

  /** Facing of the body in the pose currently applied (angle of its forward vector about +Y) */
  _facingNow() {
    const lt = this.bone('Bip01 L Thigh').getWorldPosition(_a);
    const rt = this.bone('Bip01 R Thigh').getWorldPosition(_b);
    const left = _v.subVectors(lt, rt).setY(0).normalize();
    const fwd = _a.crossVectors(left, UP);
    return Math.atan2(fwd.x, fwd.z);
  }

  /**
   * Sample a clip: average facing, ground speed of the planted feet and the phase at
   * which the left foot is furthest forward (to line walk and run up while blending).
   */
  _analyseGait(clip) {
    const root = this.root;
    this.skinned.skeleton.pose(); // always start from the rest pose, so every clip is measured the same way
    root.updateMatrixWorld(true);
    const mixer = new THREE.AnimationMixer(root);
    const action = mixer.clipAction(clip);
    action.play();
    const N = 240;
    const lf = this.bone('Bip01 L Foot');
    const rf = this.bone('Bip01 R Foot');
    const L = [];
    const R = [];
    let sx = 0;
    let sz = 0;
    for (let i = 0; i < N; i++) {
      mixer.setTime((clip.duration * i) / N);
      root.updateMatrixWorld(true);
      const f = this._facingNow();
      sx += Math.sin(f);
      sz += Math.cos(f);
      L.push(lf.getWorldPosition(new THREE.Vector3()));
      R.push(rf.getWorldPosition(new THREE.Vector3()));
    }
    action.stop();
    mixer.uncacheRoot(root);
    this.skinned.skeleton.pose();
    root.updateMatrixWorld(true);

    const facing = Math.atan2(sx, sz);
    const dirX = Math.sin(facing);
    const dirZ = Math.cos(facing);
    const along = (p) => p.x * dirX + p.z * dirZ;
    const dt = clip.duration / N;
    let total = 0;
    let count = 0;
    for (const P of [L, R]) {
      const minY = Math.min(...P.map((p) => p.y));
      for (let i = 1; i < N; i++) {
        // flat-foot stance only (a looser threshold also counts heel-strike / toe-off and underestimates)
        if (P[i].y < minY + 0.015 && P[i - 1].y < minY + 0.015) {
          total += -(along(P[i]) - along(P[i - 1])) / dt; // planted foot moves backwards relative to the body
          count++;
        }
      }
    }
    let front = -Infinity;
    let frontI = 0;
    L.forEach((p, i) => { const s = along(p); if (s > front) { front = s; frontI = i; } });
    return { facing, groundSpeed: count ? total / count : 0, phaseFront: frontI / N };
  }

  /** world-space rotation of one bone: local' = P⁻¹ · R · P · local */
  _rotate(bone, axis, angle) {
    bone.parent.updateWorldMatrix(true, false);
    bone.parent.getWorldQuaternion(_p);
    _pInv.copy(_p).invert();
    _r.setFromAxisAngle(axis, angle);
    bone.quaternion.premultiply(_p).premultiply(_r).premultiply(_pInv);
    bone.updateMatrixWorld(true);
  }

  /**
   * Relaxed standing pose: rest pose turned to face like the walk clip, arms lowered beside
   * the body with a slight bend at the elbow, plus a slow breathing / weight-shift loop.
   */
  _makeStandingIdle(walkFacing) {
    const root = this.root;
    const sk = this.skinned.skeleton;
    const B = (n) => this.bone(n);
    sk.pose();
    root.updateMatrixWorld(true);

    // 1) face the same way as the walk clip
    this._rotate(B('Bip01'), UP, walkFacing - this._facingNow());
    const f = this._facingNow();
    const fwd = new THREE.Vector3(Math.sin(f), 0, Math.cos(f));
    const left = new THREE.Vector3().crossVectors(UP, fwd);
    const pelvis = B('Bip01 Pelvis');

    // 2) arms hang beside the body (hand ~0.28 m from the centre line), hands slightly forward
    const handAt = (side) => B(`Bip01 ${side} Hand`).getWorldPosition(_v).sub(pelvis.getWorldPosition(_a));
    for (const side of ['L', 'R']) {
      const upper = B(`Bip01 ${side} UpperArm`);
      const q0 = upper.quaternion.clone();
      let best = 0;
      let bestErr = Infinity;
      for (let deg = -70; deg <= 70; deg += 1) {
        upper.quaternion.copy(q0);
        upper.updateMatrixWorld(true);
        this._rotate(upper, fwd, deg * DEG);
        const err = Math.abs(Math.abs(handAt(side).dot(left)) - 0.28);
        if (err < bestErr) { bestErr = err; best = deg; }
      }
      upper.quaternion.copy(q0);
      upper.updateMatrixWorld(true);
      this._rotate(upper, fwd, best * DEG);

      const fore = B(`Bip01 ${side} Forearm`);
      const f0 = fore.quaternion.clone();
      let bestE = 0;
      let errE = Infinity;
      for (let deg = -35; deg <= 35; deg += 1) {
        fore.quaternion.copy(f0);
        fore.updateMatrixWorld(true);
        this._rotate(fore, left, deg * DEG);
        const err = Math.abs(handAt(side).dot(fwd) - 0.07);
        if (err < errE) { errE = err; bestE = deg; }
      }
      fore.quaternion.copy(f0);
      fore.updateMatrixWorld(true);
      this._rotate(fore, left, bestE * DEG);
    }

    // 3) slow breathing + tiny weight shift (8 s loop, first key == last key)
    const animated = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'L Clavicle', 'R Clavicle'].map((n) => B(`Bip01 ${n}`));
    const base = animated.map((b) => b.quaternion.clone());
    const DUR = 8;
    const KEYS = 16;
    const times = [];
    const values = animated.map(() => []);
    for (let k = 0; k <= KEYS; k++) {
      const t = (DUR * k) / KEYS;
      animated.forEach((b, i) => { b.quaternion.copy(base[i]); });
      root.updateMatrixWorld(true);
      const breath = Math.sin((2 * Math.PI * t) / 4);
      const sway = Math.sin((2 * Math.PI * t) / DUR);
      this._rotate(B('Bip01 Pelvis'), fwd, 0.7 * DEG * sway);
      this._rotate(B('Bip01 Spine'), fwd, -0.4 * DEG * sway);
      this._rotate(B('Bip01 Spine1'), left, 0.6 * DEG * breath);
      this._rotate(B('Bip01 Spine2'), left, 0.8 * DEG * breath);
      this._rotate(B('Bip01 Neck'), left, -0.5 * DEG * breath);
      this._rotate(B('Bip01 Head'), left, -0.3 * DEG * breath);
      this._rotate(B('Bip01 L Clavicle'), fwd, 0.6 * DEG * breath);
      this._rotate(B('Bip01 R Clavicle'), fwd, -0.6 * DEG * breath);
      times.push(t);
      animated.forEach((b, i) => values[i].push(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w));
    }
    animated.forEach((b, i) => { b.quaternion.copy(base[i]); });
    root.updateMatrixWorld(true);

    const animatedNames = new Set(animated.map((b) => b.name));
    const tracks = [];
    sk.bones.forEach((bone) => {
      if (animatedNames.has(bone.name)) {
        const i = animated.findIndex((b) => b.name === bone.name);
        tracks.push(new THREE.QuaternionKeyframeTrack(`${bone.name}.quaternion`, times, values[i]));
      } else {
        const q = bone.quaternion;
        tracks.push(new THREE.QuaternionKeyframeTrack(`${bone.name}.quaternion`, [0, DUR], [q.x, q.y, q.z, q.w, q.x, q.y, q.z, q.w]));
      }
    });
    return new THREE.AnimationClip('idle', DUR, tracks);
  }

  /**
   * speed: current ground speed (m/s); dirX/dirZ: movement direction, or null when standing
   * (a standing character keeps facing the way it last moved).
   */
  update(dt, speed, dirX, dirZ, position) {
    this.object.position.copy(position);
    if (dirX !== null) {
      const target = Math.atan2(dirX, dirZ) + this.faceOffset;
      let d = target - this.heading;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.heading += d * (1 - Math.exp(-dt * 14));
    }
    this.object.rotation.y = this.heading;

    const w = { idle: 0, walk: 0, run: 0 };
    const ws = PLAYER.walkSpeed;
    const rs = PLAYER.runSpeed;
    if (speed < 0.05) w.idle = 1;
    else if (speed <= ws) { const k = speed / ws; w.idle = 1 - k; w.walk = k; }
    else if (speed < rs) { const k = (speed - ws) / (rs - ws); w.walk = 1 - k; w.run = k; }
    else w.run = 1;

    const blend = 1 - Math.exp(-dt * 10);
    for (const n of ['idle', 'walk', 'run']) {
      this.weights[n] += (w[n] - this.weights[n]) * blend;
      this.actions[n].setEffectiveWeight(this.weights[n]);
    }

    // playback rate follows the REAL ground speed → planted feet don't slide
    const moving = Math.max(speed, 0.3);
    const aw = this.actions.walk;
    const ar = this.actions.run;
    aw.timeScale = THREE.MathUtils.clamp(moving / this.walkSpeed, 0.5, 2.2);
    ar.timeScale = THREE.MathUtils.clamp(moving / this.runSpeed, 0.6, 1.8);
    if (this.weights.run > 0.01 && this.weights.walk > 0.01) {
      // keep the two gaits in the same step phase while cross-fading
      const wd = aw.getClip().duration;
      const rd = ar.getClip().duration;
      const phase = mod1((aw.time + dt * aw.timeScale) / wd - this.walkFront + this.runFront);
      ar.time = (((phase * rd - dt * ar.timeScale) % rd) + rd) % rd;
    }
    this.mixer.update(dt);
  }

  setHeading(yaw) { this.heading = yaw + this.faceOffset; }
}
