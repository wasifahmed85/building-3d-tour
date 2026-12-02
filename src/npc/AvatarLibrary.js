import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

const UP = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();

/** sanitised glTF node name ("Bip01 Pelvis" → "Bip01_Pelvis") */
export const nodeName = (n) => THREE.PropertyBinding.sanitizeNodeName(n);

/**
 * World-space rotation of one bone: local' = P⁻¹ · R · P · local (P = parent's world rotation).
 * `q` is the world rotation to apply.
 */
export function rotateBoneWorld(bone, q) {
  bone.parent.updateWorldMatrix(true, false);
  bone.parent.getWorldQuaternion(_q);
  _q2.copy(_q).invert();
  bone.quaternion.premultiply(_q).premultiply(q).premultiply(_q2);
  bone.updateMatrixWorld(true);
}

/** Give a bone an absolute world rotation */
export function setBoneWorldQuat(bone, worldQ) {
  bone.parent.updateWorldMatrix(true, false);
  bone.parent.getWorldQuaternion(_q);
  bone.quaternion.copy(_q.invert().multiply(worldQ));
  bone.updateMatrixWorld(true);
}

/** Move a bone by a world-space delta */
export function moveBoneWorld(bone, delta) {
  bone.parent.updateWorldMatrix(true, false);
  bone.getWorldPosition(_a).add(delta);
  bone.position.copy(bone.parent.worldToLocal(_a));
  bone.updateMatrixWorld(true);
}

/**
 * Re-colour the dark suit cloth on a person's body texture (the pack dresses almost everyone in black).
 * Only near-neutral dark pixels change; shirts, skin and hair keep their colours, and the cloth keeps
 * its folds because each pixel is scaled by its brightness relative to the average cloth brightness.
 * @param {AvatarTemplate} tpl  @param {string} hex outfit colour (sRGB)
 */
export function tintOutfit(tpl, hex) {
  // canvas pixels are sRGB, so use the hex value directly (THREE.Color would convert it to linear)
  const h = parseInt(hex.slice(1), 16);
  const [tr, tg, tb] = [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  for (const sm of tpl.skinned) {
    const mat = [].concat(sm.material)[0];
    const img = mat.map?.image;
    if (!/_body$/i.test(mat.name) || !img) continue;
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const data = g.getImageData(0, 0, c.width, c.height);
    const d = data.data;
    const cloth = (i) => {
      const r = d[i], gg = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, gg, b);
      // dark, grey-ish, not a warm (skin) tone, and not the empty black between UV islands
      return mx > 6 && mx < 80 && mx - Math.min(r, gg, b) < 22 && r - b < 16;
    };
    let sum = 0;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (cloth(i)) { sum += Math.max(d[i], d[i + 1], d[i + 2]); n++; }
    if (n < 500) continue;
    const ref = sum / n;
    for (let i = 0; i < d.length; i += 4) {
      if (!cloth(i)) continue;
      // folds kept, but the weave noise of the dark original is softened so it doesn't read as a pattern
      const k = 1 + (Math.min(1.7, Math.max(d[i], d[i + 1], d[i + 2]) / ref) - 1) * 0.6;
      d[i] = Math.min(255, tr * k);
      d[i + 1] = Math.min(255, tg * k);
      d[i + 2] = Math.min(255, tb * k);
    }
    g.putImageData(data, 0, 0);
    const tex = mat.map.clone();
    tex.image = c;
    tex.needsUpdate = true;
    mat.map = tex;
    mat.needsUpdate = true;
  }
}

/**
 * One loaded person, normalised to: facing +Z, feet on y = 0, a chosen height.
 * Never animated directly — it is cloned for working poses and for live avatars.
 */
export class AvatarTemplate {
  constructor(id, gender, root, skinned, height) {
    this.id = id;
    this.gender = gender;
    this.root = root;
    this.skinned = skinned; // all SkinnedMesh parts (body, head, hair…)
    this.skeleton = skinned[0].skeleton;
    this.height = height;
    this.basePose = new Map();
  }

  bone(name) { return this.root.getObjectByName(nodeName(name)); }

  /** Lowest / highest vertex of the skinned meshes in the current pose, in root-parent space */
  extentsY() {
    this.root.updateMatrixWorld(true);
    let min = Infinity;
    let max = -Infinity;
    for (const m of this.skinned) {
      const pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        _v.fromBufferAttribute(pos, i);
        m.applyBoneTransform(i, _v);
        _v.applyMatrix4(m.matrixWorld);
        if (_v.y < min) min = _v.y;
        if (_v.y > max) max = _v.y;
      }
    }
    return [min, max];
  }

  /** angle (about +Y) of the body's forward vector in the current pose, from the thigh positions */
  facing() {
    const lt = this.bone('Bip01 L Thigh').getWorldPosition(_a);
    const rt = this.bone('Bip01 R Thigh').getWorldPosition(_b);
    const left = _v.subVectors(lt, rt).setY(0).normalize();
    const fwd = _a.crossVectors(left, UP);
    return Math.atan2(fwd.x, fwd.z);
  }

  captureBasePose() {
    this.basePose.clear();
    this.root.traverse((o) => { if (o.isBone) this.basePose.set(o.name, { q: o.quaternion.clone(), p: o.position.clone() }); });
  }

  applyBasePose(root = this.root) {
    root.traverse((o) => {
      const b = o.isBone && this.basePose.get(o.name);
      if (b) { o.quaternion.copy(b.q); o.position.copy(b.p); }
    });
  }

  /** Independent copy (own skeleton / bones; geometry and materials are shared) */
  clone() { return SkeletonUtils.clone(this.root); }
}

export class AvatarLibrary {
  constructor() {
    this.loader = new GLTFLoader();
    this.loader.setMeshoptDecoder(MeshoptDecoder);
    this.templates = new Map();
    this.clips = { f: {}, m: {} };
  }

  /** Load one person and normalise it. */
  async loadTemplate({ id, url, gender, height }) {
    const gltf = await this.loader.loadAsync(url);
    const root = gltf.scene;
    const skinned = [];
    root.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      skinned.push(o);
      o.frustumCulled = false;
      o.castShadow = false; // far too many people to shadow-cast; the office is ceiling-lit
      o.receiveShadow = false;
      for (const m of [].concat(o.material)) {
        for (const k of ['map', 'normalMap']) {
          const t = m[k];
          if (!t) continue;
          t.anisotropy = 4;
          t.colorSpace = k === 'map' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        }
        m.envMapIntensity = 0.55;
        if (m.alphaTest > 0 || /opacity/i.test(m.name)) { m.transparent = false; m.alphaTest = Math.max(m.alphaTest, 0.4); m.side = THREE.DoubleSide; }
      }
    });
    if (!skinned.length) throw new Error(`No skinned mesh in ${url}`);
    const tpl = new AvatarTemplate(id, gender, root, skinned, height);

    // scale to the target height and stand on y = 0 (measured on the real skinned vertices)
    skinned[0].skeleton.pose();
    root.scale.setScalar(1);
    root.position.set(0, 0, 0);
    let [min, max] = tpl.extentsY();
    root.scale.setScalar(height / Math.max(0.01, max - min));
    [min, max] = tpl.extentsY();
    root.position.y -= min;
    root.updateMatrixWorld(true);

    // face +Z (the pack's rest pose faces −X)
    const bip = tpl.bone('Bip01');
    rotateBoneWorld(bip, new THREE.Quaternion().setFromAxisAngle(UP, -tpl.facing()));
    tpl.captureBasePose();
    this.templates.set(id, tpl);
    return tpl;
  }

  /** Skeleton-only animation file → AnimationClip with horizontal root motion removed */
  async loadClip(gender, name, url) {
    const g = await this.loader.loadAsync(url);
    const clip = g.animations[0].clone();
    clip.name = name;
    clip.tracks = clip.tracks.filter((t) => {
      if (/Footsteps/i.test(t.name)) return false;
      if (/^Bip01\.position$/.test(t.name)) {
        for (let i = 0; i < t.values.length; i += 3) { t.values[i] = 0; t.values[i + 2] = 0; }
      }
      return true;
    });
    this.clips[gender][name] = clip;
    return clip;
  }

  get(id) { return this.templates.get(id); }

  /**
   * Re-orient a clip so its body faces +Z like the templates (the pack's clips differ by ~90° from
   * the rest pose and from each other), and measure its real ground speed.
   * Returns { facing, groundSpeed }.
   */
  alignClip(tpl, clip) {
    const root = tpl.root;
    const mixer = new THREE.AnimationMixer(root);
    const action = mixer.clipAction(clip);
    action.play();
    const N = 48;
    let sx = 0;
    let sz = 0;
    for (let i = 0; i < N; i++) {
      mixer.setTime((clip.duration * i) / N);
      root.updateMatrixWorld(true);
      const f = tpl.facing();
      sx += Math.sin(f);
      sz += Math.cos(f);
    }
    const facing = Math.atan2(sx, sz);
    action.stop();
    mixer.uncacheRoot(root);
    tpl.applyBasePose();
    root.updateMatrixWorld(true);

    // rotate the root-bone orientation track by −facing about Y
    const track = clip.tracks.find((t) => t.name === 'Bip01.quaternion');
    if (track && Math.abs(facing) > 0.005) {
      const r = new THREE.Quaternion().setFromAxisAngle(UP, -facing);
      const q = new THREE.Quaternion();
      for (let i = 0; i < track.values.length; i += 4) {
        q.fromArray(track.values, i).premultiply(r).toArray(track.values, i);
      }
    }
    return { facing };
  }

  /** Ground speed (m/s) of the planted feet in a locomotion clip, after alignment */
  measureGroundSpeed(tpl, clip) {
    const root = tpl.root;
    const mixer = new THREE.AnimationMixer(root);
    const action = mixer.clipAction(clip);
    action.play();
    const N = 240;
    const lf = tpl.bone('Bip01 L Foot');
    const rf = tpl.bone('Bip01 R Foot');
    const L = [];
    const R = [];
    for (let i = 0; i < N; i++) {
      mixer.setTime((clip.duration * i) / N);
      root.updateMatrixWorld(true);
      L.push(lf.getWorldPosition(new THREE.Vector3()));
      R.push(rf.getWorldPosition(new THREE.Vector3()));
    }
    action.stop();
    mixer.uncacheRoot(root);
    tpl.applyBasePose();
    root.updateMatrixWorld(true);
    const dt = clip.duration / N;
    let total = 0;
    let count = 0;
    for (const P of [L, R]) {
      const minY = Math.min(...P.map((p) => p.y));
      for (let i = 1; i < N; i++) {
        if (P[i].y < minY + 0.015 && P[i - 1].y < minY + 0.015) { total += -(P[i].z - P[i - 1].z) / dt; count++; }
      }
    }
    return count ? total / count : 0;
  }
}
