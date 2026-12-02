import * as THREE from 'three';
import { textTexture } from './Textures.js';

/** Floating room label (sprite). Hidden behind walls via depth test. */
export function makeLabel(text, { sub = null, scale = 1, accent = '#e84e23' } = {}) {
  const w = 1024;
  const h = sub ? 300 : 200;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.font = '600 76px Inter, Segoe UI, sans-serif';
  const tw = Math.min(w - 40, Math.max(ctx.measureText(text).width, sub ? 500 : 0) + 120);
  const x0 = (w - tw) / 2;
  ctx.fillStyle = 'rgba(12,18,26,0.78)';
  ctx.beginPath();
  ctx.roundRect(x0, 10, tw, h - 20, 36);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(x0 + 36, h - 26, tw - 72, 5);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, sub ? 105 : h / 2);
  if (sub) {
    ctx.font = '400 50px Inter, Segoe UI, sans-serif';
    ctx.fillStyle = '#b9c7d6';
    ctx.fillText(sub, w / 2, 200);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const s = new THREE.Sprite(mat);
  const aspect = w / h;
  s.scale.set(1.6 * aspect * 0.5 * scale, 1.6 * 0.5 * scale, 1);
  s.renderOrder = 10;
  s.userData.isLabel = true;
  return s;
}

/** Flat sign panel (mesh) for walls & doors */
export function makeSign(lines, { width = 1.2, height = 0.3, bg = '#1d232b', color = '#ffffff', sub = null, accent = null } = {}) {
  const tex = textTexture(lines, {
    w: 1024, h: Math.round(1024 * (height / width)), bg, color, sub,
    font: `600 ${Math.round(1024 * (height / width) * (sub ? 0.32 : 0.45))}px Inter, Segoe UI, sans-serif`,
    subFont: `400 ${Math.round(1024 * (height / width) * 0.2)}px Inter, Segoe UI, sans-serif`,
  });
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.name = 'sign';
  if (accent) {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.02), new THREE.MeshBasicMaterial({ color: accent }));
    bar.position.set(0, -height / 2 + 0.01, 0.001);
    mesh.add(bar);
  }
  return mesh;
}
