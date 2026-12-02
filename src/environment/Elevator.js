import * as THREE from 'three';
import { CORE, levelY } from '../config/buildingConfig.js';

/** Canvas-backed LED display (floor indicator) */
export function makeDisplay(w = 0.34, h = 0.16) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 120;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1.6 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.userData.draw = (label, dir) => {
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#05080b';
    ctx.fillRect(0, 0, 256, 120);
    ctx.fillStyle = '#ff9a3c';
    ctx.font = '700 84px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 150, 64);
    if (dir) {
      ctx.font = '700 60px sans-serif';
      ctx.fillText(dir > 0 ? '▲' : '▼', 52, 62);
    }
    tex.needsUpdate = true;
  };
  return mesh;
}

/** Landing doors + call button + indicator for one floor. */
export function buildLanding(M, level) {
  const g = new THREE.Group();
  const y = levelY(level);
  const dw = CORE.shaft.doorWidth;
  const z = CORE.z1;
  const doors = [-1, 1].map((s) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(dw / 2, CORE.shaft.doorHeight, 0.04), M.brushedSteel);
    m.position.set(CORE.shaft.cx + s * dw / 4, y + CORE.shaft.doorHeight / 2, z);
    m.userData.closedX = m.position.x;
    m.userData.openX = CORE.shaft.cx + s * (dw / 4 + dw / 2 - 0.02);
    m.castShadow = true;
    g.add(m);
    return m;
  });
  const display = makeDisplay();
  display.position.set(CORE.shaft.cx, y + CORE.shaft.doorHeight + 0.22, z + 0.09);
  g.add(display);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.02), M.steel);
  plate.position.set(CORE.shaft.cx + dw / 2 + 0.35, y + 1.15, z + 0.08);
  g.add(plate);
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.015, 20),
    new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xe84e23, emissiveIntensity: 0.45 }));
  btn.rotation.x = Math.PI / 2;
  btn.position.set(plate.position.x, y + 1.15, z + 0.095);
  g.add(btn);
  // sill
  const sill = new THREE.Mesh(new THREE.BoxGeometry(dw + 0.1, 0.012, 0.3), M.steel);
  sill.position.set(CORE.shaft.cx, y + 0.006, z - 0.05);
  g.add(sill);
  return { group: g, doors, display, button: btn, buttonPos: btn.position.clone() };
}
