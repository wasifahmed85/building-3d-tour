import * as THREE from 'three';
import { emit } from '../utils/events.js';
import { makeSign } from '../utils/Labels.js';

/** Server Room: rack rows with live LEDs, network cabinet, precision cooling, cable trays. */
export function buildServer(ctx, room, r, world) {
  const { M } = ctx;
  const [x0, z0, x1, z1] = r;
  const rowA = x0 + 0.07 + 0.55;
  for (let i = 0; i < 6; i++) ctx.place('serverRack', rowA, z0 + 0.65 + i * 0.6, Math.PI / 2);
  ctx.solid(rowA, z0 + 0.65 + 1.5, 1.08, 3.6, 2.0);
  const rowB = rowA + 2.1;
  for (let i = 0; i < 3; i++) ctx.place('serverRack', rowB, z1 - 1.75 + i * 0.6, -Math.PI / 2);
  ctx.solid(rowB, z1 - 1.15, 1.08, 1.8, 2.0);
  ctx.place('networkSwitch', rowB + 0.25, z0 + 1.6, -Math.PI / 2);
  ctx.solid(rowB + 0.25, z0 + 1.6, 0.6, 0.6, 1.2);
  ctx.place('crac', x1 - 0.75, z0 + 0.5, 0);
  ctx.solid(x1 - 0.75, z0 + 0.5, 1.2, 0.8, 2.0);

  // overhead cable trays + drops
  for (const x of [rowA, rowB]) {
    ctx.box(M.cableYellow, 0.3, 0.06, z1 - z0 - 0.6, x, 2.45, (z0 + z1) / 2);
    ctx.box(M.darkMetal, 0.02, 0.4, 0.02, x, 2.65, z0 + 0.6);
    ctx.box(M.darkMetal, 0.02, 0.4, 0.02, x, 2.65, z1 - 0.6);
  }
  ctx.box(M.cableYellow, rowB - rowA, 0.06, 0.3, (rowA + rowB) / 2, 2.45, z0 + 1.4);
  // cold-aisle light strip & fire extinguisher
  ctx.box(M.lightPanel, 0.2, 0.02, z1 - z0 - 1.0, (rowA + rowB) / 2, 2.93, (z0 + z1) / 2, { cast: false });
  ctx.cylinder(M.fireRed, 0.09, 0.55, x1 - 0.3, 0.3, z1 - 0.35, { seg: 16 });
  // floor grilles
  for (let i = 0; i < 3; i++) ctx.box(M.darkMetal, 0.58, 0.004, 0.58, (rowA + rowB) / 2, 0.012, z0 + 1.0 + i * 1.2, { cast: false });

  const warn = makeSign(['SERVER ROOM', 'RESTRICTED AREA'], { width: 0.9, height: 0.42, bg: '#7a1414' });
  warn.position.set(x1 + 0.08, ctx.y + 1.6, 21.25);
  warn.rotation.y = Math.PI / 2;
  ctx.group.add(warn);
  warn.position.y = ctx.y + 1.6;

  // red status beacon (pulsed in main loop)
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0x300000, emissive: 0xff2a2a, emissiveIntensity: 2 }));
  beacon.position.set(x1 + 0.1, ctx.y + 2.35, 22.05);
  ctx.group.add(beacon);
  world.animated.push((t) => { beacon.material.emissiveIntensity = 1 + Math.sin(t * 4) * 1.2; });

  world.interactions.add({
    id: 'inspect:server',
    position: new THREE.Vector3((rowA + rowB) / 2, ctx.y + 1.2, (z0 + z1) / 2),
    radius: 2.2,
    needsFacing: false,
    prompt: 'Server Room — Restricted Area · Press E for details',
    action: () => emit('room:inspect', room),
  });
}
