import * as THREE from 'three';
import { createTextures } from './Textures.js';

/**
 * Shared PBR material library. Every surface in the procedural architecture uses
 * one of these (shared instances keep draw calls & GPU memory low).
 * userData.uvSize = metres covered by one texture repeat (used for world UVs).
 */
export function createMaterials() {
  const T = createTextures();

  const std = (opts, texSet, extra = {}) => {
    const m = new THREE.MeshStandardMaterial({
      ...(texSet ? { map: texSet.map } : {}),
      ...(texSet?.normalMap ? { normalMap: texSet.normalMap, normalScale: new THREE.Vector2(0.6, 0.6) } : {}),
      ...opts,
    });
    m.userData.uvSize = texSet?.size ?? 1;
    Object.assign(m.userData, extra);
    return m;
  };

  const M = {
    textures: T,
    // floors
    carpet: std({ roughness: 0.95 }, T.carpet),
    // MakTech ops aisle + reception floor accents (from real photos)
    carpetRed: std({ roughness: 0.95, color: 0xc43a3a }, T.carpet),
    carpetBlue: std({ roughness: 0.95, color: 0x4a6a9a }, T.carpet),
    wood: std({ roughness: 0.42, envMapIntensity: 0.8 }, T.wood),
    tile: std({ roughness: 0.25 }, T.tile),
    raised: std({ roughness: 0.4, metalness: 0.2 }, T.raised),
    marble: std({ roughness: 0.12, envMapIntensity: 1.1 }, T.marble),
    stoneFloor: std({ roughness: 0.6 }, T.stone),
    // walls
    paint: std({ roughness: 0.9 }, T.paint),
    paintAccent: std({ roughness: 0.85, color: 0x9fb3c1 }, T.paint),
    wallTile: std({ roughness: 0.18 }, T.wallTile),
    slats: std({ roughness: 0.55 }, T.slats),
    // yellow trellis / dropped ceiling feature over Operations aisle
    yellowSlat: new THREE.MeshStandardMaterial({ color: 0xd4a82a, roughness: 0.55 }),
    felt: std({ roughness: 1.0 }, T.felt),
    ceiling: std({ roughness: 0.95 }, T.ceiling),
    concrete: std({ roughness: 0.9 }, T.concrete),
    stone: std({ roughness: 0.7 }, T.stone),
    skirting: new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.6 }),
    // exterior
    asphalt: std({ roughness: 0.95 }, T.asphalt),
    pavers: std({ roughness: 0.85 }, T.pavers),
    grass: std({ roughness: 1.0 }, T.grass),
    facadePanel: std({ roughness: 0.4, metalness: 0.5, color: 0x9aa3ab }, T.facadePanel),
    blinds: std({ roughness: 0.8, color: 0x8a8f94 }, T.blinds),
    city: std({ roughness: 0.6, metalness: 0.2, emissive: 0xffffff, emissiveIntensity: 0.5, emissiveMap: T.city.emissiveMap }, T.city),
    roadLine: new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.7 }),
    curb: new THREE.MeshStandardMaterial({ color: 0x9c9a95, roughness: 0.8 }),
    // metals
    aluminium: new THREE.MeshStandardMaterial({ color: 0xb4b8bd, roughness: 0.3, metalness: 1.0 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.4, metalness: 0.8 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.22, metalness: 1.0 }),
    brushedSteel: new THREE.MeshStandardMaterial({ color: 0xaeb3b8, roughness: 0.35, metalness: 1.0 }),
    mirror: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.02, metalness: 1.0, envMapIntensity: 1.4 }),
    // doors
    doorWood: std({ roughness: 0.5, color: 0xb98a5e }, T.wood),
    doorSteel: new THREE.MeshStandardMaterial({ color: 0x6d737a, roughness: 0.45, metalness: 0.6 }),
    // glass
    glass: new THREE.MeshStandardMaterial({
      color: 0xdfeaf0, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.16,
      envMapIntensity: 1.2, side: THREE.DoubleSide, depthWrite: false,
    }),
    facadeGlass: new THREE.MeshStandardMaterial({
      color: 0x2c4250, roughness: 0.04, metalness: 0.55, transparent: true, opacity: 0.62,
      envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false,
    }),
    facadeGlassHighlight: new THREE.MeshStandardMaterial({
      color: 0xe84e23, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.45,
      emissive: 0xe84e23, emissiveIntensity: 0.55, side: THREE.DoubleSide, depthWrite: false,
    }),
    frosted: new THREE.MeshStandardMaterial({ color: 0xf2f4f5, roughness: 0.6, transparent: true, opacity: 0.85 }),
    // lights / accents
    lightPanel: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e2, emissiveIntensity: 2.2 }),
    accentGlow: new THREE.MeshStandardMaterial({ color: 0xe84e23, emissive: 0xe84e23, emissiveIntensity: 2.4 }),
    ledWarm: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd49a, emissiveIntensity: 3 }),
    cabLight: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2.4 }),
    black: new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.5 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf3f3f1, roughness: 0.5 }),
    fireRed: new THREE.MeshStandardMaterial({ color: 0xb01e1e, roughness: 0.4 }),
    cableYellow: new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.6, metalness: 0.4 }),
    greenery: new THREE.MeshStandardMaterial({ color: 0x3d6b33, roughness: 0.85 }),
  };
  for (const k of ['aluminium', 'darkMetal', 'steel', 'brushedSteel', 'skirting', 'black', 'white', 'roadLine', 'curb', 'yellowSlat']) {
    M[k].userData.uvSize = 1;
  }
  return M;
}
