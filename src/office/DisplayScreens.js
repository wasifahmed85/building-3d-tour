import * as THREE from 'three';
import { px, pz, levelY, BUILDING } from '../config/buildingConfig.js';
import { COMPANY } from '../knowledge/company.js';
import { SERVICE_GROUPS } from '../knowledge/services.js';
import { emit } from '../utils/events.js';

/**
 * Interactive digital displays on the office TVs. Content comes from /knowledge only:
 * a services directory, MAKTECH contact details, and a pointer to the published case studies.
 * (No client dashboards or project metrics are shown.)
 */
const OPS_X = px(440) + 0.12;
const SALES_Z = pz(252) - 0.35;

const SCREENS = [
  { id: 'services', x: OPS_X, z: 7.5, rot: Math.PI / 2, y: 1.65, s: 1.5, panel: 'services', prompt: { en: 'Press E — explore MAKTECH services', bn: 'E চাপুন — MAKTECH-এর সার্ভিস দেখুন' } },
  { id: 'contact', x: OPS_X, z: 15.0, rot: Math.PI / 2, y: 1.65, s: 1.2, panel: 'company', prompt: { en: 'Press E — contact details', bn: 'E চাপুন — যোগাযোগের তথ্য' } },
  { id: 'cases', x: 7.3, z: SALES_Z, rot: Math.PI, y: 1.55, s: 1.2, panel: 'portfolio', prompt: { en: 'Press E — projects & case studies', bn: 'E চাপুন — প্রজেক্ট ও কেস স্টাডি' } },
];

function draw(canvas, id, lang, logo) {
  const c = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const bn = lang === 'bn';
  c.fillStyle = '#0b0b0d';
  c.fillRect(0, 0, W, H);
  const g = c.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, 'rgba(232,78,35,0.22)');
  g.addColorStop(1, 'rgba(232,78,35,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#e84e23';
  c.fillRect(0, 0, 14, H);
  c.fillStyle = '#fff';
  c.textBaseline = 'top';
  if (logo) { const lh = 64; c.drawImage(logo, 54, 36, (logo.width / logo.height) * lh, lh); } else { c.font = '800 54px Inter, sans-serif'; c.fillText('MAKTECH', 54, 40); }
  const line = (txt, y, size, color = '#fff', weight = 600) => { c.font = `${weight} ${size}px Inter, "Noto Sans Bengali", sans-serif`; c.fillStyle = color; c.fillText(txt, 54, y); };
  if (id === 'services') {
    line(bn ? 'আমাদের সার্ভিস' : 'Our services', 130, 44, '#fff', 800);
    SERVICE_GROUPS.forEach((gp, i) => line(`•  ${bn ? gp.name.bn : gp.name.en}`, 200 + i * 52, 34, '#e9e9ec', 500));
    line(bn ? 'দেখতে E চাপুন' : 'Press E to explore', H - 70, 28, '#ff8a5e', 700);
  } else if (id === 'contact') {
    line(bn ? 'যোগাযোগ' : 'Get in touch', 130, 44, '#fff', 800);
    line(COMPANY.email, 215, 34, '#e9e9ec');
    line(COMPANY.phone, 268, 34, '#e9e9ec');
    line('maktechgroup.com', 321, 34, '#ff8a5e', 700);
    line(bn ? 'ঢাকা, বাংলাদেশ' : 'Dhaka, Bangladesh', 400, 30, '#a8a8ae', 500);
  } else {
    line(bn ? 'প্রজেক্ট ও কেস স্টাডি' : 'Projects & case studies', 130, 40, '#fff', 800);
    line(bn ? 'আমাদের ওয়েবসাইটে প্রকাশিত' : 'Published on our website', 200, 32, '#e9e9ec', 500);
    line('maktechgroup.com/case-study', 255, 30, '#ff8a5e', 700);
    line(bn ? 'দেখতে E চাপুন' : 'Press E for details', H - 70, 28, '#ff8a5e', 700);
  }
}

export function buildDisplayScreens(world, getLang) {
  const level = BUILDING.officeLevel;
  const floor = levelY(level);
  const ctx = world.ctx(level, `int${level}`);
  const logo = new Image();
  const items = [];
  logo.src = `${import.meta.env.BASE_URL}maktech-logo.png`;
  for (const sc of SCREENS) {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 450;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.6 * sc.s, 0.9 * sc.s), mat);
    mesh.position.set(sc.x + Math.sin(sc.rot) * 0.032 * sc.s, floor + sc.y, sc.z + Math.cos(sc.rot) * 0.032 * sc.s);
    mesh.rotation.y = sc.rot;
    mesh.name = 'display';
    ctx.add(mesh);
    const redraw = () => { draw(canvas, sc.id, getLang(), logo.complete && logo.naturalWidth ? logo : null); tex.needsUpdate = true; };
    logo.addEventListener('load', redraw);
    redraw();
    items.push({ sc, redraw });
    world.interactions.add({
      id: `display:${sc.id}`,
      position: new THREE.Vector3(sc.x + Math.sin(sc.rot) * 1.3, floor + 1.2, sc.z + Math.cos(sc.rot) * 1.3),
      radius: 2.4,
      needsFacing: true,
      prompt: () => sc.prompt[getLang()] ?? sc.prompt.en,
      action: () => emit('panel:open', { panel: sc.panel }),
    });
  }
  return { redrawAll: () => items.forEach((i) => i.redraw()) };
}
