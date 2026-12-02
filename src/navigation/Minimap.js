import { FOOTPRINT } from '../environment/Building.js';
import { CORE, levelLabel } from '../config/buildingConfig.js';

/** North-up minimap that follows the visitor; draws the current floor from the layout data. */
export class Minimap {
  constructor(canvas, world) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.world = world;
    this.scale = 6.5; // px per metre (CSS px)
    this.target = null;
    this.resize();
  }

  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    // layout size, not the on-screen box (the page may be drawn rotated on a phone held upright)
    this.w = this.canvas.offsetWidth || 200;
    this.h = this.canvas.offsetHeight || 200;
    this.canvas.width = this.w * dpr;
    this.canvas.height = this.h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  zoom(f) { this.scale = Math.max(2.5, Math.min(14, this.scale * f)); }

  draw(feet, yaw, level, outdoor) {
    const c = this.ctx;
    const s = outdoor ? this.scale * 0.6 : this.scale;
    const ox = this.w / 2 - feet.x * s;
    const oz = this.h / 2 - feet.z * s;
    const X = (x) => ox + x * s;
    const Z = (z) => oz + z * s;
    c.clearRect(0, 0, this.w, this.h);
    c.fillStyle = 'rgba(9,14,20,0.78)';
    c.fillRect(0, 0, this.w, this.h);

    if (outdoor) {
      c.fillStyle = 'rgba(80,84,90,0.6)';
      c.fillRect(X(-300), Z(-27), 650 * s, 13 * s);
      c.fillStyle = 'rgba(160,156,150,0.25)';
      c.fillRect(X(-300), Z(-14), 650 * s, 6 * s);
    }

    // building outline
    c.beginPath();
    FOOTPRINT.forEach(([x, z], i) => (i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z))));
    c.closePath();
    c.fillStyle = 'rgba(255,255,255,0.05)';
    c.fill();
    c.strokeStyle = 'rgba(160,200,230,0.55)';
    c.lineWidth = 1.5;
    c.stroke();

    // rooms
    const rooms = this.world.rooms.filter((r) => r.level === level);
    c.font = '600 9px Inter, Segoe UI, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const r of rooms) {
      c.fillStyle = r.side ? 'rgba(47,211,192,0.08)' : 'rgba(255,255,255,0.035)';
      c.fillRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * s, (r.z1 - r.z0) * s);
    }
    // core
    c.fillStyle = 'rgba(255,190,90,0.18)';
    c.fillRect(X(CORE.x0), Z(0), (CORE.x1 - CORE.x0) * s, CORE.z1 * s);

    // walls
    for (const seg of this.world.mapSegments.get(level) ?? []) {
      c.strokeStyle = seg.kind === 'glass' ? 'rgba(110,210,255,0.8)' : 'rgba(235,240,245,0.85)';
      c.lineWidth = seg.kind === 'glass' ? 1.2 : 2;
      c.beginPath();
      c.moveTo(X(seg.a[0]), Z(seg.a[1]));
      c.lineTo(X(seg.b[0]), Z(seg.b[1]));
      c.stroke();
    }
    // labels
    if (!outdoor) {
      for (const r of rooms) {
        const w = (r.x1 - r.x0) * s;
        if (w < 34) continue;
        const name = r.name.replace(' Department', '').replace(' Room', '').replace(' — 8th Floor', '');
        c.fillStyle = 'rgba(255,255,255,0.55)';
        c.fillText(name.length > 16 ? `${name.slice(0, 15)}…` : name, X((r.x0 + r.x1) / 2), Z((r.z0 + r.z1) / 2));
      }
    }
    // tour target
    for (const m of this.markers ?? []) { // NPCs (receptionist)
      c.fillStyle = m.color ?? '#e84e23';
      c.strokeStyle = '#000';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(X(m.x), Z(m.z), 4.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    if (this.target) {
      c.fillStyle = '#ffb347';
      c.beginPath();
      c.arc(X(this.target.x), Z(this.target.z), 4, 0, Math.PI * 2);
      c.fill();
    }
    // player
    const px = this.w / 2;
    const pz = this.h / 2;
    const dx = -Math.sin(yaw);
    const dz = -Math.cos(yaw);
    const grad = c.createRadialGradient(px, pz, 2, px, pz, 42);
    grad.addColorStop(0, 'rgba(47,211,192,0.45)');
    grad.addColorStop(1, 'rgba(47,211,192,0)');
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(px, pz);
    const a = Math.atan2(dz, dx);
    c.arc(px, pz, 42, a - 0.55, a + 0.55);
    c.closePath();
    c.fill();
    c.fillStyle = '#e84e23';
    c.strokeStyle = '#06110f';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(px + dx * 8, pz + dz * 8);
    c.lineTo(px - dz * 5 - dx * 5, pz + dx * 5 - dz * 5);
    c.lineTo(px + dz * 5 - dx * 5, pz - dx * 5 - dz * 5);
    c.closePath();
    c.fill();
    c.stroke();
    // floor badge
    c.fillStyle = 'rgba(0,0,0,0.55)';
    c.fillRect(6, 6, 34, 20);
    c.fillStyle = '#fff';
    c.font = '700 12px Inter, Segoe UI, sans-serif';
    c.fillText(outdoor ? 'EXT' : levelLabel(level), 23, 16.5);
    c.fillStyle = 'rgba(255,255,255,0.6)';
    c.font = '700 10px Inter, Segoe UI, sans-serif';
    c.fillText('N', this.w - 14, 14);
  }
}
