import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildProceduralModels } from './ProceduralModels.js';

// Models that should not cast shadows (thin, emissive, ceiling-mounted, or small and
// numerous — chairs/PCs would double the shadow-pass cost for little visual gain)
const NO_SHADOW = new Set(['lightPanel', 'prayerMat', 'acUnit', 'tv', 'computer', 'chair', 'cafeChair', 'meetingChair',
  'microwave', 'coffeeMachine', 'toilet', 'washBasin', 'whiteboard']);

export class AssetManager {
  constructor() {
    this.models = new Map();
  }

  /** Furniture is generated in code (ProceduralModels.js) — nothing to download */
  async loadAll(onProgress) {
    this.models = buildProceduralModels();
    onProgress?.(1, 'furniture');
  }

  /** Clone of a model as a normal (non-instanced) group — for animated / unique items */
  clone(name) {
    const group = new THREE.Group();
    for (const { geometry, material } of this.models.get(name).parts) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = !NO_SHADOW.has(name);
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }

  createInstancer() {
    return new Instancer(this);
  }
}

/**
 * Collects furniture placements for one layer. Static furniture is baked into
 * ONE mesh per material (desks, chairs, cabinets… all together), which keeps
 * the number of draw calls tiny — on integrated GPUs the per-object CPU cost,
 * not triangle count, is what limits smoothness. Tinted items (cars) stay instanced.
 */
export class Instancer {
  constructor(assets) {
    this.assets = assets;
    this.placements = new Map();
  }

  place(name, x, y, z, rotY = 0, scale = null, color = null) {
    const key = color ? `${name}|tinted` : name;
    if (!this.placements.has(key)) this.placements.set(key, []);
    this.placements.get(key).push({ x, y, z, rotY, scale, color });
  }

  flush(parent) {
    const dummy = new THREE.Object3D();
    const meshes = [];
    const baked = new Map(); // material|cast -> {material, cast, list}
    for (const [key, list] of this.placements) {
      if (key.endsWith('|tinted')) continue;
      const model = this.assets.models.get(key);
      if (!model) { console.warn('missing model', key); continue; }
      for (const { geometry, material } of model.parts) {
        const cast = !NO_SHADOW.has(key) && !material.transparent;
        const bk = `${material.uuid}|${cast}`;
        if (!baked.has(bk)) baked.set(bk, { material, cast, list: [] });
        for (const p of list) {
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(0, p.rotY, 0);
          if (p.scale) dummy.scale.set(p.scale[0], p.scale[1], p.scale[2]);
          else dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          baked.get(bk).list.push(geometry.clone().applyMatrix4(dummy.matrix));
        }
      }
    }
    for (const { material, cast, list } of baked.values()) {
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.name = 'furniture';
      parent.add(mesh);
      meshes.push(mesh);
    }
    for (const [key, list] of this.placements) {
      if (!key.endsWith('|tinted')) continue;
      const name = key.split('|')[0];
      const model = this.assets.models.get(name);
      if (!model) { console.warn('missing model', name); continue; }
      for (const { geometry, material } of model.parts) {
        const im = new THREE.InstancedMesh(geometry, material, list.length);
        list.forEach((p, i) => {
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(0, p.rotY, 0);
          if (p.scale) dummy.scale.set(p.scale[0], p.scale[1], p.scale[2]);
          else dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          im.setMatrixAt(i, dummy.matrix);
          if (p.color) im.setColorAt(i, new THREE.Color(p.color));
        });
        if (list.some((p) => p.color)) {
          list.forEach((p, i) => { if (!p.color) im.setColorAt(i, new THREE.Color(0xffffff)); });
        }
        im.instanceMatrix.needsUpdate = true;
        im.castShadow = !NO_SHADOW.has(name) && !material.transparent;
        im.receiveShadow = true;
        im.name = `inst:${name}`;
        im.computeBoundingSphere();
        parent.add(im);
        meshes.push(im);
      }
    }
    this.placements.clear();
    return meshes;
  }
}
