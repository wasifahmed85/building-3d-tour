import * as THREE from 'three';
import { AvatarLibrary, tintOutfit } from './AvatarLibrary.js';
import { buildSeatedPose, makeSeatedClips } from './SeatedPose.js';
import { ROLES, roleById } from '../knowledge/roles.js';
import { emit } from '../utils/events.js';

/**
 * Seated employees.
 *
 * Rendering strategy (≈170 people on an integrated GPU):
 *  - FAR: every person is baked once into a static mesh (skinning applied at load). All models share
 *    ONE texture atlas, so a whole region of the office costs 2 draw calls (skin/clothes + hair cut-outs).
 *    A per-vertex `aHide` attribute lets a person disappear from the baked mesh without rebuilding it.
 *  - NEAR: the closest few people (≤ 14, within 9 m) are swapped for fully animated skinned avatars that
 *    play looping typing / mouse / reading clips with their own phase and speed, so nobody moves in sync.
 *  - Animation is skipped for avatars behind the camera and halved beyond 6 m.
 * No names, photos or identities are shown — only role CATEGORIES (see knowledge/roles.js).
 */

// `suit`: office-wear colour replacing the pack's black cloth, so the team doesn't look uniform
export const NPC_MODELS = [
  { id: 'business-female-04', gender: 'f', height: 1.66, suit: '#2f4f86' }, // navy blue
  { id: 'business-male-03', gender: 'm', height: 1.78, suit: '#5f666e' }, // mid grey
  { id: 'business-male-05', gender: 'm', height: 1.74, suit: '#24384f' }, // dark navy
  { id: 'female-adult-06', gender: 'f', height: 1.64 }, // already in colour
  { id: 'female-adult-10', gender: 'f', height: 1.62, suit: '#a08060' }, // camel
  { id: 'male-adult-11', gender: 'm', height: 1.76, suit: '#4d6580' }, // slate blue
  { id: 'male-adult-13', gender: 'm', height: 1.8, suit: '#8a929c' }, // light grey
  { id: 'male-adult-18', gender: 'm', height: 1.72, suit: '#5e4a3a' }, // brown
];

const CHUNK = 9; // metres per baked region
const TILE = 256; // atlas tile size
const LIVE_IN = 9;
const LIVE_OUT = 12.5;
const LIVE_MAX = 14;
const PER_MODEL = 2;

const ROLE_WEIGHTS = { frontend: 14, backend: 14, fullstack: 16, laravel: 10, cms: 8, mobile: 8, uiux: 10, qa: 6, marketing: 8, pm: 6 };

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Make a material read the per-vertex `aHide` attribute (1 → the vertex collapses → person disappears) */
function hideable(mat, key) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aHide;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed *= (1.0 - aHide);');
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

export class EmployeeCrowd {
  /**
   * @param {{world, scene, interactions, floorY:number, getLang:()=>string, baseUrl:string}} o
   */
  constructor(o) {
    Object.assign(this, o);
    this.library = new AvatarLibrary();
    this.persons = [];
    this.live = [];
    this.chunks = new Map();
    this.timer = 0;
    this.enabled = true;
    this.occupancy = 0.9;
    this.liveMax = LIVE_MAX;
    this.stats = { persons: 0, visible: 0, live: 0, triangles: 0, chunks: 0 };
    this._v = new THREE.Vector3();
    this._fwd = new THREE.Vector3();
  }

  // ---------------------------------------------------------------------------------- load
  async init(seats, onProgress) {
    const L = this.library;
    onProgress?.(0.05, 'people');
    const tpls = await Promise.all(NPC_MODELS.map((m) => L.loadTemplate({ id: m.id, url: `${this.baseUrl}models/npc/${m.id}.glb`, gender: m.gender, height: m.height })));
    tpls.forEach((tpl, i) => NPC_MODELS[i].suit && tintOutfit(tpl, NPC_MODELS[i].suit));
    this.models = tpls.map((tpl, i) => {
      const work = tpl.clone();
      const holder = new THREE.Group();
      holder.add(work);
      holder.updateMatrixWorld(true);
      buildSeatedPose(work);
      const clips = makeSeatedClips(work, 11 + i * 31);
      return { tpl, work, clips, baked: null, poolFree: [] };
    });
    onProgress?.(0.4, 'atlas');
    this.buildAtlas();
    for (const m of this.models) m.baked = this.bake(m);
    onProgress?.(0.6, 'placing');
    this.placePersons(seats);
    this.buildChunks();
    this.buildPool();
    this.registerHotspots();
    for (const m of this.models) { m.work.removeFromParent(); } // working clones are no longer needed
    this.setOccupancy(this.occupancy);
    this.stats.persons = this.persons.length;
    onProgress?.(1, 'done');
  }

  // ---------------------------------------------------------------------------------- atlas
  buildAtlas() {
    const tiles = new Map(); // texture uuid -> {x, y}
    const list = [];
    for (const m of this.models) {
      for (const sm of m.tpl.skinned) {
        const tex = [].concat(sm.material)[0].map;
        if (tex && !tiles.has(tex.uuid)) { tiles.set(tex.uuid, null); list.push(tex); }
      }
    }
    const cols = 8;
    const rows = Math.ceil(list.length / cols);
    const W = cols * TILE;
    const H = Math.max(1, rows) * TILE;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const PAD = 6;
    list.forEach((tex, i) => {
      const x = (i % cols) * TILE;
      const y = Math.floor(i / cols) * TILE;
      // outer ring: the image stretched over the whole tile (so mip-mapping never samples a neighbour),
      // then the real image inset by PAD
      ctx.drawImage(tex.image, x, y, TILE, TILE);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + PAD, y + PAD, TILE - PAD * 2, TILE - PAD * 2);
      ctx.clip();
      ctx.clearRect(x, y, TILE, TILE);
      ctx.drawImage(tex.image, x + PAD, y + PAD, TILE - PAD * 2, TILE - PAD * 2);
      ctx.restore();
      tiles.set(tex.uuid, { x: x + PAD, y: y + PAD, w: TILE - PAD * 2, h: TILE - PAD * 2 });
    });
    const atlas = new THREE.CanvasTexture(canvas);
    atlas.flipY = false;
    atlas.colorSpace = THREE.SRGBColorSpace;
    atlas.anisotropy = 4;
    atlas.generateMipmaps = true;
    atlas.minFilter = THREE.LinearMipmapLinearFilter;
    this.atlas = { texture: atlas, tiles, W, H };
    this.matBody = hideable(new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.85, metalness: 0, envMapIntensity: 0.5 }), 'crowd-body');
    this.matHair = hideable(new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.9, metalness: 0, alphaTest: 0.4, side: THREE.DoubleSide, envMapIntensity: 0.4 }), 'crowd-hair');
  }

  // ---------------------------------------------------------------------------------- bake
  /** Apply the skin once and store the result (chair frame, atlas UVs) for every part of a model */
  bake(model) {
    const work = model.work;
    work.parent.updateMatrixWorld(true);
    work.updateMatrixWorld(true);
    const parts = [];
    const skins = [];
    work.traverse((o) => { if (o.isSkinnedMesh) skins.push(o); });
    const M = new THREE.Matrix4();
    const tmp = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    const idx4 = new THREE.Vector4();
    const w4 = new THREE.Vector4();
    for (const sm of skins) {
      const g = sm.geometry;
      const count = g.attributes.position.count;
      const mat = [].concat(sm.material)[0];
      const tile = this.atlas.tiles.get(mat.map?.uuid) ?? { x: 0, y: 0, w: TILE, h: TILE };
      const pos = new Float32Array(count * 3);
      const nor = new Float32Array(count * 3);
      const uv = new Float32Array(count * 2);
      const skel = sm.skeleton;
      const boneM = skel.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, skel.boneInverses[i]));
      const bindInv = sm.bindMatrixInverse;
      for (let i = 0; i < count; i++) {
        idx4.fromBufferAttribute(g.attributes.skinIndex, i);
        w4.fromBufferAttribute(g.attributes.skinWeight, i);
        M.elements.fill(0);
        for (let k = 0; k < 4; k++) {
          const w = w4.getComponent(k);
          if (!w) continue;
          const e = boneM[idx4.getComponent(k)].elements;
          for (let j = 0; j < 16; j++) M.elements[j] += w * e[j];
        }
        // object → bind space → skinned → object → world (chair frame)
        tmp.copy(bindInv).multiply(M).multiply(sm.bindMatrix).premultiply(sm.matrixWorld);
        p.fromBufferAttribute(g.attributes.position, i).applyMatrix4(tmp);
        n.fromBufferAttribute(g.attributes.normal, i).transformDirection(tmp);
        pos.set([p.x, p.y, p.z], i * 3);
        nor.set([n.x, n.y, n.z], i * 3);
        const u = g.attributes.uv.getX(i);
        const v = g.attributes.uv.getY(i);
        uv[i * 2] = (tile.x + (u - Math.floor(u)) * tile.w) / this.atlas.W;
        uv[i * 2 + 1] = (tile.y + (v - Math.floor(v)) * tile.h) / this.atlas.H;
      }
      const index = Uint32Array.from(g.index.array);
      parts.push({ pos, nor, uv, index, hair: mat.alphaTest > 0 || /opacity/i.test(mat.name) });
    }
    return parts;
  }

  // ---------------------------------------------------------------------------------- people
  placePersons(seats) {
    const weights = ROLES.map((r) => ROLE_WEIGHTS[r.id] ?? 5);
    const total = weights.reduce((s, w) => s + w, 0);
    seats.forEach((seat, i) => {
      const r = rng(i * 7919 + 17);
      const model = Math.floor(r() * this.models.length);
      let pick = r() * total;
      let role = ROLES[0];
      for (let k = 0; k < ROLES.length; k++) { pick -= weights[k]; if (pick <= 0) { role = ROLES[k]; break; } }
      const yaw = seat.rot + (r() - 0.5) * 0.34; // each person sits a little differently
      this.persons.push({
        i, seat, model, role, yaw,
        x: seat.x + (r() - 0.5) * 0.05, z: seat.z + (r() - 0.5) * 0.05,
        rank: r(), // 0..1: persons with rank ≥ occupancy are hidden (vacant seats / low-end devices)
        variant: Math.floor(r() * 3), phase: r(), speed: 0.88 + r() * 0.24,
        flags: 0, // bit 1: vacant/culled, bit 2: shown by a live avatar
        live: null,
      });
    });
  }

  buildChunks() {
    const byChunk = new Map();
    for (const p of this.persons) {
      const key = `${Math.floor(p.x / CHUNK)},${Math.floor(p.z / CHUNK)}`;
      if (!byChunk.has(key)) byChunk.set(key, []);
      byChunk.get(key).push(p);
      p.chunkKey = key;
    }
    let tris = 0;
    for (const [key, list] of byChunk) {
      const kinds = { body: [], hair: [] };
      // sizes
      const size = { body: { v: 0, i: 0 }, hair: { v: 0, i: 0 } };
      for (const p of list) {
        for (const part of this.models[p.model].baked) {
          const k = part.hair ? 'hair' : 'body';
          size[k].v += part.pos.length / 3;
          size[k].i += part.index.length;
        }
      }
      const arrays = {};
      for (const k of ['body', 'hair']) {
        arrays[k] = {
          pos: new Float32Array(size[k].v * 3), nor: new Float32Array(size[k].v * 3), uv: new Float32Array(size[k].v * 2),
          hide: new Float32Array(size[k].v), index: new Uint32Array(size[k].i), v: 0, i: 0,
        };
      }
      for (const p of list) {
        const c = Math.cos(p.yaw);
        const s = Math.sin(p.yaw);
        p.range = { body: [arrays.body.v, 0], hair: [arrays.hair.v, 0] };
        for (const part of this.models[p.model].baked) {
          const k = part.hair ? 'hair' : 'body';
          const A = arrays[k];
          const n = part.pos.length / 3;
          for (let j = 0; j < n; j++) {
            const x = part.pos[j * 3];
            const y = part.pos[j * 3 + 1];
            const z = part.pos[j * 3 + 2];
            const o = (A.v + j) * 3;
            A.pos[o] = x * c + z * s + p.x;
            A.pos[o + 1] = y + this.floorY;
            A.pos[o + 2] = -x * s + z * c + p.z;
            const nx = part.nor[j * 3];
            const nz = part.nor[j * 3 + 2];
            A.nor[o] = nx * c + nz * s;
            A.nor[o + 1] = part.nor[j * 3 + 1];
            A.nor[o + 2] = -nx * s + nz * c;
          }
          A.uv.set(part.uv, A.v * 2);
          for (let j = 0; j < part.index.length; j++) A.index[A.i + j] = part.index[j] + A.v;
          A.v += n;
          A.i += part.index.length;
          p.range[k][1] += n;
          tris += part.index.length / 3;
        }
      }
      const chunk = { key, body: null, hair: null };
      for (const k of ['body', 'hair']) {
        const A = arrays[k];
        if (!A.v) continue;
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(A.pos, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(A.nor, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(A.uv, 2));
        const hide = new THREE.BufferAttribute(A.hide, 1);
        hide.setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute('aHide', hide);
        geo.setIndex(new THREE.BufferAttribute(A.index, 1));
        geo.computeBoundingSphere();
        const mesh = new THREE.Mesh(geo, k === 'body' ? this.matBody : this.matHair);
        mesh.matrixAutoUpdate = false;
        mesh.name = `crowd:${key}:${k}`;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.userData.isCrowd = true;
        this.scene.add(mesh);
        chunk[k] = mesh;
      }
      for (const p of list) p.chunk = chunk;
      this.chunks.set(key, chunk);
    }
    this.stats.chunks = this.chunks.size;
    this.stats.triangles = tris;
  }

  setHidden(p, bit, on) {
    const was = p.flags;
    p.flags = on ? p.flags | bit : p.flags & ~bit;
    if (was === p.flags) return;
    const v = p.flags ? 1 : 0;
    for (const k of ['body', 'hair']) {
      const mesh = p.chunk?.[k];
      if (!mesh) continue;
      const [start, count] = p.range[k];
      if (!count) continue;
      const attr = mesh.geometry.getAttribute('aHide');
      attr.array.fill(v, start, start + count);
      attr.addUpdateRange(start, count);
      attr.needsUpdate = true;
    }
  }

  /** 0..1 — share of seats that show a person (the rest look vacant). Used by the graphics presets. */
  setOccupancy(f, liveMax = this.liveMax) {
    this.occupancy = f;
    this.liveMax = liveMax;
    let visible = 0;
    for (const p of this.persons) {
      this.setHidden(p, 1, p.rank >= f);
      if (p.rank < f) visible++;
    }
    this.stats.visible = visible;
  }

  setVisible(on) {
    this.enabled = on;
    for (const c of this.chunks.values()) { if (c.body) c.body.visible = on; if (c.hair) c.hair.visible = on; }
    for (const a of this.live) if (!on) a.holder.visible = false;
  }

  // ---------------------------------------------------------------------------------- live pool
  buildPool() {
    this.models.forEach((m, mi) => {
      for (let k = 0; k < PER_MODEL; k++) {
        const inst = m.tpl.clone();
        inst.traverse((o) => { if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = false; } });
        const holder = new THREE.Group();
        holder.add(inst);
        holder.visible = false;
        this.scene.add(holder);
        const mixer = new THREE.AnimationMixer(inst);
        const actions = m.clips.map((c) => mixer.clipAction(c));
        const av = { model: mi, holder, inst, mixer, actions, person: null, acc: 0 };
        m.poolFree.push(av);
        this.live.push(av);
      }
    });
  }

  assign(av, p) {
    av.person = p;
    p.live = av;
    av.holder.position.set(p.x, this.floorY, p.z);
    av.holder.rotation.y = p.yaw;
    av.holder.visible = this.enabled;
    av.actions.forEach((a) => a.stop());
    const act = av.actions[p.variant];
    act.reset();
    act.time = p.phase * act.getClip().duration;
    act.timeScale = p.speed;
    act.setEffectiveWeight(1);
    act.play();
    av.mixer.update(0);
    av.acc = 0;
    this.setHidden(p, 2, true);
  }

  release(av) {
    const p = av.person;
    if (!p) return;
    p.live = null;
    av.person = null;
    av.holder.visible = false;
    this.setHidden(p, 2, false);
  }

  /** @param {THREE.Vector3} focus the visitor's position; @param {THREE.Camera} camera */
  update(dt, focus, camera) {
    if (!this.enabled) return;
    this.timer += dt;
    if (this.timer > 0.25) { this.timer = 0; this.reselect(focus); }
    camera.getWorldDirection(this._fwd);
    for (const av of this.live) {
      const p = av.person;
      if (!p) continue;
      const dx = p.x - camera.position.x;
      const dz = p.z - camera.position.z;
      const d = Math.hypot(dx, dz);
      // animation level-of-detail: skip people behind the camera, half-rate beyond 6 m
      if (d > 2.5 && (dx * this._fwd.x + dz * this._fwd.z) / d < -0.25) { av.acc = 0; continue; }
      av.acc += dt;
      if (d > 6 && (av.skip = !av.skip)) continue;
      av.mixer.update(av.acc);
      av.acc = 0;
    }
  }

  reselect(focus) {
    const cand = [];
    for (const p of this.persons) {
      if (p.flags & 1) continue;
      const d = Math.hypot(p.x - focus.x, p.z - focus.z);
      if (d < (p.live ? LIVE_OUT : LIVE_IN)) cand.push([d, p]);
    }
    cand.sort((a, b) => a[0] - b[0]);
    const keep = new Set();
    let n = 0;
    for (const [, p] of cand) {
      if (n >= this.liveMax) break;
      if (p.live) { keep.add(p); n++; continue; }
      const free = this.models[p.model].poolFree.find((a) => !a.person);
      if (!free) continue;
      this.assign(free, p);
      keep.add(p);
      n++;
    }
    for (const av of this.live) if (av.person && !keep.has(av.person)) this.release(av);
    this.stats.live = n;
  }

  // ---------------------------------------------------------------------------------- hotspots
  registerHotspots() {
    for (const p of this.persons) {
      const pos = new THREE.Vector3(p.x, this.floorY + 1.15, p.z);
      this.interactions.add({
        id: `npc:${p.i}`,
        position: pos,
        radius: 1.9,
        needsFacing: true,
        enabled: () => this.enabled && !(p.flags & 1),
        prompt: () => {
          const lang = this.getLang();
          const who = p.employee ? p.employee.name : (lang === 'bn' ? p.role.name.bn : p.role.name.en);
          return lang === 'bn' ? `E চাপুন — ${who}` : `Press E — ${who}`;
        },
        action: () => (p.employee ? emit('panel:open', { panel: 'employee', id: p.employee.id }) : emit('panel:open', { panel: 'role', id: p.role.id })),
      });
    }
  }

  /** Attach published, authorised employee records to seats (explicit seat number first, then first free seats). */
  setRoster(list) {
    for (const p of this.persons) p.employee = null;
    const used = new Set();
    const give = (e, i) => {
      const p = this.persons[i];
      p.employee = e; used.add(i);
      p.rank = Math.min(p.rank, 0.001); // a named colleague is always at the desk
      const r = ROLES.find((x) => x.id === e.roleId);
      if (r) p.role = r;
    };
    for (const e of list) if (Number.isInteger(e.seat) && this.persons[e.seat]) give(e, e.seat);
    let k = 0;
    for (const e of list) {
      if (Number.isInteger(e.seat) && this.persons[e.seat]) continue;
      while (k < this.persons.length && used.has(k)) k++;
      if (k >= this.persons.length) break;
      give(e, k);
    }
    if (this.occupancy !== undefined) this.setOccupancy(this.occupancy, this.liveMax);
  }

  dispose() {
    for (const c of this.chunks.values()) for (const k of ['body', 'hair']) { c[k]?.geometry.dispose(); c[k]?.removeFromParent(); }
    this.atlas?.texture.dispose();
    for (const a of this.live) { a.mixer.stopAllAction(); a.holder.removeFromParent(); }
  }
}

export { roleById };
