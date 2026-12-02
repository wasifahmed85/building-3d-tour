import * as THREE from 'three';
import { COMPANY_NAME } from '../config/buildingConfig.js';
import { makeSign } from '../utils/Labels.js';
import { emit } from '../utils/events.js';

/** Official MakTech logo on the reception feature wall (black bg keyed out). */
function makeBrandSign() {
  const w = 3.4;
  const h = 0.78;
  const g = new THREE.Group();
  g.name = 'sign';

  const img = new Image();
  img.onload = () => {
    const pad = 24;
    const c = document.createElement('canvas');
    c.width = img.width + pad * 2;
    c.height = img.height + pad * 2;
    const ctx2 = c.getContext('2d');
    ctx2.drawImage(img, pad, pad);
    const data = ctx2.getImageData(0, 0, c.width, c.height);
    const px = data.data;
    for (let i = 0; i < px.length; i += 4) {
      // key out near-black so wood slats show through
      if (px[i] < 28 && px[i + 1] < 28 && px[i + 2] < 28) px[i + 3] = 0;
    }
    ctx2.putImageData(data, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const logo = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    logo.name = 'sign';
    logo.renderOrder = 5;
    g.add(logo);
  };
  img.src = `${import.meta.env.BASE_URL}maktech-logo.png`;
  return g;
}

/** Reception: MakTech wood-slat feature wall, lit brand sign, white desk with LED underglow. */
export function buildReception(ctx, room, r, world) {
  const { M } = ctx;
  const [x0, z0, x1, z1] = r;
  // counter facing the office entrance (north) — white face + wood side like the real desk
  const dx = x1 - 2.8;
  ctx.place('receptionDesk', dx, z1 - 1.05, Math.PI);
  ctx.solid(dx, z1 - 1.05, 3.35, 0.8, 1.12);
  // (the receptionist stands behind the desk at dx - 0.5, so only one chair is placed)
  ctx.place('chair', dx + 0.55, z1 - 0.35, Math.PI - 0.15);
  const seat = ctx.solid(dx + 0.55, z1 - 0.35, 0.5, 0.5, 1.0); // keeps the receptionist's route out of the chair
  world.physics.cameraIgnore.add(seat.handle);

  // warm reddish carpet strip in front of the desk (matches real reception floor)
  if (M.carpetRed) {
    ctx.plane(M.carpetRed, x0 + 0.4, z0 + 0.3, x1 - 0.4, z1 - 0.15, 0.01);
  }

  // vertical wood-slat feature wall + cove LED (real MakTech reception)
  const wallX = dx - 0.2;
  const wallZ = z1 - 0.08;
  ctx.box(M.slats, 5.4, 2.85, 0.06, wallX, 1.425, wallZ);
  ctx.box(M.ledWarm, 5.4, 0.04, 0.05, wallX, 2.88, wallZ - 0.04, { cast: false });

  // official maktech logo on the slat wall — MUST use ctx.y (floor height)
  const brand = makeBrandSign();
  brand.position.set(wallX, ctx.y + 1.95, wallZ - 0.045);
  brand.rotation.y = Math.PI;
  ctx.add(brand);

  // lounge seating along the lobby glass
  ctx.place('sofa', x0 + 2.0, z0 + 0.6, 0);
  ctx.solid(x0 + 2.0, z0 + 0.6, 1.8, 0.85, 0.8);
  ctx.place('armchair', x0 + 0.65, z0 + 2.0, Math.PI / 2);
  ctx.place('roundTable', x0 + 2.0, z0 + 1.7, 0, { scale: [0.75, 0.6, 0.75] });
  ctx.solid(x0 + 2.0, z0 + 1.7, 0.7, 0.7, 0.45);
  ctx.place('plant', x0 + 0.4, z1 - 0.4, 3);
  ctx.place('plant', x1 - 0.45, z1 - 0.35, 5);
  ctx.solid(x1 - 0.45, z1 - 0.35, 0.5, 0.5, 1.2);

  // wayfinding signs
  const way = makeSign(['◄  Operations          Sales · Pantry · Kitchen  ►'], { width: 3.8, height: 0.32, bg: '#15191f', accent: '#e84e23' });
  way.position.set((x0 + x1) / 2, ctx.y + 2.6, z0 + 0.9);
  way.rotation.y = Math.PI;
  ctx.add(way);
  const meet = makeSign(['Meeting Room  ▼'], { width: 1.4, height: 0.26, bg: '#15191f', accent: '#e84e23' });
  meet.position.set(x0 + 1.9, ctx.y + 2.6, z1 - 0.15);
  meet.rotation.y = Math.PI;
  ctx.add(meet);

  world.interactions.add({
    id: 'inspect:reception',
    position: new THREE.Vector3(dx, ctx.y + 1.1, z1 - 1.6),
    radius: 2.2,
    prompt: 'Press E to Inspect Reception',
    action: () => emit('room:inspect', room),
  });
}

/** Lift lobby on the 8th floor (outside the glass office entrance) */
export function buildLobby8(ctx, room, r) {
  const [x0, z0, x1, z1] = r;
  if (room.id === 'alcove8') {
    ctx.place('plant', (x0 + x1) / 2, z0 + 0.6, 1);
    ctx.solid((x0 + x1) / 2, z0 + 0.6, 0.5, 0.5, 1.2);
    return;
  }
  const welcome = makeSign([COMPANY_NAME], { width: 2.4, height: 0.36, bg: '#15191f', accent: '#e84e23', sub: null });
  welcome.position.set(25.1, ctx.y + 2.62, z1 - 0.06);
  welcome.rotation.y = Math.PI;
  ctx.add(welcome);
  const lift = makeSign(['8TH FLOOR — MAKTECH'], { width: 2.0, height: 0.28, bg: '#8a5a1a' });
  lift.position.set(x0 + 0.08, ctx.y + 2.4, (z0 + z1) / 2);
  lift.rotation.y = Math.PI / 2;
  ctx.add(lift);
  ctx.place('plant', x0 + 0.4, z1 - 0.4, 2);
}

/** Playground / recreation corner */
export function buildPlayground(ctx, room, r) {
  const { M } = ctx;
  const [x0, z0, x1, z1] = r;
  ctx.plane(M.felt, x0 + 0.6, z1 - 2.2, x1 - 0.6, z1 - 0.2, 0.012);
  ctx.place('foosball', (x0 + x1) / 2, z1 - 1.1, 0);
  ctx.solid((x0 + x1) / 2, z1 - 1.1, 1.45, 0.8, 0.95);
  ctx.place('armchair', x0 + 0.8, z0 + 1.0, Math.PI * 0.75);
  ctx.place('armchair', x1 - 0.8, z0 + 1.0, -Math.PI * 0.75);
  ctx.place('plant', x1 - 0.4, z1 - 0.4, 7);
}
