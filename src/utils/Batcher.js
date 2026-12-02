import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Re-project UVs from world position so textures keep real-world scale everywhere. */
export function worldUV(geometry, size = 1) {
  const pos = geometry.attributes.position;
  const nor = geometry.attributes.normal;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const nz = Math.abs(nor.getZ(i));
    let u;
    let v;
    if (ny >= nx && ny >= nz) { u = pos.getX(i); v = pos.getZ(i); }
    else if (nx >= nz) { u = pos.getZ(i); v = pos.getY(i); }
    else { u = pos.getX(i); v = pos.getY(i); }
    uv.setXY(i, u / size, v / size);
  }
  uv.needsUpdate = true;
  return geometry;
}

/**
 * Collapse a group's direct mesh children into one mesh per material
 * (children listed in `keep` stay separate, e.g. animated door panels).
 */
export function mergeByMaterial(group, keep = []) {
  const buckets = new Map();
  for (const m of [...group.children]) {
    if (!m.isMesh || keep.includes(m)) continue;
    m.updateMatrix();
    const g = m.geometry.clone().applyMatrix4(m.matrix);
    if (!buckets.has(m.material)) buckets.set(m.material, { list: [], cast: m.castShadow });
    buckets.get(m.material).list.push(g.index ? g.toNonIndexed() : g);
    group.remove(m);
    m.geometry.dispose();
  }
  for (const [material, { list, cast }] of buckets) {
    const mesh = new THREE.Mesh(mergeGeometries(list, false), material);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

/**
 * Collects static architectural pieces and merges them into one mesh per material
 * (walls of a whole floor become a single draw call).
 */
export class Batcher {
  constructor() {
    this.buckets = new Map();
  }

  add(material, geometry, { cast = true, receive = true } = {}) {
    const key = `${material.uuid}|${cast}|${receive}`;
    if (!this.buckets.has(key)) this.buckets.set(key, { material, cast, receive, list: [] });
    this.buckets.get(key).list.push(geometry);
  }

  /** Axis-aligned box (optionally rotated about Y / X) with world-space UVs */
  box(material, w, h, d, x, y, z, opts = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (opts.rotX) g.rotateX(opts.rotX);
    if (opts.rotY) g.rotateY(opts.rotY);
    g.translate(x, y, z);
    if (opts.uv !== false) worldUV(g, opts.uvSize ?? material.userData.uvSize ?? 1);
    this.add(material, g, opts);
    return g;
  }

  /** Box from min/max corners */
  boxMinMax(material, x0, y0, z0, x1, y1, z1, opts) {
    return this.box(material, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0),
      (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, opts);
  }

  /** Horizontal plane facing up (or down when flip) */
  plane(material, x0, z0, x1, z1, y, opts = {}) {
    const g = new THREE.PlaneGeometry(Math.abs(x1 - x0), Math.abs(z1 - z0));
    g.rotateX(opts.flip ? Math.PI / 2 : -Math.PI / 2);
    g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    worldUV(g, opts.uvSize ?? material.userData.uvSize ?? 1);
    this.add(material, g, { cast: false, receive: true, ...opts });
    return g;
  }

  cylinder(material, r, h, x, y, z, opts = {}) {
    const g = new THREE.CylinderGeometry(r, opts.r2 ?? r, h, opts.seg ?? 16);
    if (opts.rotX) g.rotateX(opts.rotX);
    if (opts.rotZ) g.rotateZ(opts.rotZ);
    if (opts.rotY) g.rotateY(opts.rotY);
    g.translate(x, y, z);
    this.add(material, g, opts);
    return g;
  }

  flush(parent, name = 'batched') {
    const meshes = [];
    for (const { material, cast, receive, list } of this.buckets.values()) {
      if (!list.length) continue;
      const merged = mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)), false);
      list.forEach((g) => g.dispose());
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, material);
      mesh.name = name;
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      parent.add(mesh);
      meshes.push(mesh);
    }
    this.buckets.clear();
    return meshes;
  }
}
