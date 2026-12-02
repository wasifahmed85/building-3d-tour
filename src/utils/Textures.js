import * as THREE from 'three';

/**
 * Procedural PBR texture set (colour + normal maps) painted on canvases at start-up.
 * Each texture covers `size` metres of world space; geometry uses world-space UVs
 * (see Batcher.worldUV) so patterns tile seamlessly across walls and floors.
 */

let seed = 1337;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function grain(ctx, w, h, amount, mono = true) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += mono ? n : (rand() - 0.5) * amount;
    d[i + 2] += mono ? n : (rand() - 0.5) * amount;
  }
  ctx.putImageData(img, 0, 0);
}

function tex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  return t;
}

/** Sobel normal map from a greyscale height canvas */
function normalMap(hc, strength = 2) {
  const w = hc.width;
  const h = hc.height;
  const src = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const [c, ctx] = canvas(w, h);
  const out = ctx.createImageData(w, h);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
      const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      out.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      out.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      out.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      out.data[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  return tex(c, false);
}

/** Grid of tiles/panels with grout. Returns {map, normalMap} */
function tiles({ size = 512, cols, rows, base, vary = 10, grout = '#9a9a9a', groutW = 3, noise = 10, bevel = true }) {
  const [c, ctx] = canvas(size);
  const [hc, hctx] = canvas(size);
  hctx.fillStyle = '#000';
  hctx.fillRect(0, 0, size, size);
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, size, size);
  const tw = size / cols;
  const th = size / rows;
  const b = new THREE.Color(base);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const v = (rand() - 0.5) * vary / 255;
      ctx.fillStyle = `rgb(${(b.r + v) * 255},${(b.g + v) * 255},${(b.b + v) * 255})`;
      ctx.fillRect(x * tw + groutW / 2, y * th + groutW / 2, tw - groutW, th - groutW);
      hctx.fillStyle = '#fff';
      hctx.fillRect(x * tw + groutW, y * th + groutW, tw - groutW * 2, th - groutW * 2);
    }
  }
  grain(ctx, size, size, noise);
  if (bevel) hctx.filter = 'blur(1px)';
  return { map: tex(c), normalMap: normalMap(hc, 3) };
}

export function createTextures() {
  const T = {};

  // ---- carpet tiles (0.5 m modules, quarter-turned for a woven look)
  {
    const s = 512;
    const [c, ctx] = canvas(s);
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 2; x++) {
        const shade = 0.92 + rand() * 0.12;
        ctx.fillStyle = `rgb(${88 * shade},${96 * shade},${108 * shade})`;
        ctx.fillRect(x * 256, y * 256, 256, 256);
        ctx.strokeStyle = 'rgba(0,0,0,0.08)';
        for (let i = 0; i < 256; i += 4) {
          ctx.beginPath();
          if ((x + y) % 2) { ctx.moveTo(x * 256 + i, y * 256); ctx.lineTo(x * 256 + i, y * 256 + 256); }
          else { ctx.moveTo(x * 256, y * 256 + i); ctx.lineTo(x * 256 + 256, y * 256 + i); }
          ctx.stroke();
        }
      }
    }
    grain(ctx, s, s, 34, false);
    T.carpet = { map: tex(c), size: 1.0 };
  }

  // ---- oak plank floor
  {
    const s = 1024;
    const [c, ctx] = canvas(s);
    const [hc, hctx] = canvas(s);
    hctx.fillStyle = '#fff';
    hctx.fillRect(0, 0, s, s);
    const plankW = s / 10;
    for (let i = 0; i < 10; i++) {
      let y = -rand() * s;
      while (y < s) {
        const len = s * (0.35 + rand() * 0.4);
        const tone = 0.85 + rand() * 0.25;
        ctx.fillStyle = `rgb(${196 * tone},${158 * tone},${116 * tone})`;
        ctx.fillRect(i * plankW, y, plankW, len);
        for (let g = 0; g < 14; g++) {
          ctx.strokeStyle = `rgba(90,60,30,${0.05 + rand() * 0.08})`;
          ctx.lineWidth = 1 + rand() * 2;
          const gx = i * plankW + rand() * plankW;
          ctx.beginPath();
          ctx.moveTo(gx, y);
          ctx.bezierCurveTo(gx + rand() * 6 - 3, y + len * 0.3, gx + rand() * 6 - 3, y + len * 0.6, gx, y + len);
          ctx.stroke();
        }
        hctx.fillStyle = '#000';
        hctx.fillRect(i * plankW, y, plankW, 2);
        y += len;
      }
      hctx.fillStyle = '#000';
      hctx.fillRect(i * plankW, 0, 2, s);
    }
    grain(ctx, s, s, 10);
    T.wood = { map: tex(c), normalMap: normalMap(hc, 2), size: 2.0 };
  }

  T.tile = { ...tiles({ cols: 2, rows: 2, base: '#d9d4cb', grout: '#a9a49b', vary: 8, noise: 8 }), size: 1.2 };
  T.wallTile = { ...tiles({ cols: 2, rows: 4, base: '#f2f2f0', grout: '#c8c8c4', vary: 4, noise: 4 }), size: 0.6 };
  T.raised = { ...tiles({ cols: 2, rows: 2, base: '#b9bdc2', grout: '#5d6166', vary: 10, noise: 14, groutW: 4 }), size: 1.2 };
  T.pavers = { ...tiles({ cols: 4, rows: 8, base: '#a7a39c', grout: '#7d7a74', vary: 22, noise: 18 }), size: 1.6 };
  T.ceiling = { ...tiles({ cols: 2, rows: 2, base: '#f4f4f2', grout: '#d8d8d6', vary: 2, noise: 6, groutW: 4 }), size: 1.2 };
  T.facadePanel = { ...tiles({ cols: 1, rows: 1, base: '#8d949b', grout: '#3a3f44', vary: 0, noise: 6, groutW: 6 }), size: 1.5 };

  // ---- polished marble with veins
  {
    const s = 1024;
    const [c, ctx] = canvas(s);
    ctx.fillStyle = '#e9e6e1';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 26; i++) {
      ctx.strokeStyle = `rgba(120,115,110,${0.08 + rand() * 0.18})`;
      ctx.lineWidth = 0.6 + rand() * 2.4;
      ctx.beginPath();
      let x = rand() * s;
      let y = rand() * s;
      ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        const nx = x + (rand() - 0.3) * 300;
        const ny = y + (rand() - 0.5) * 220;
        ctx.quadraticCurveTo(x + (rand() - 0.5) * 120, y + (rand() - 0.5) * 120, nx, ny);
        x = nx; y = ny;
      }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(160,156,150,0.9)';
    ctx.fillRect(0, 0, s, 2);
    ctx.fillRect(0, 0, 2, s);
    ctx.fillRect(0, s / 2, s, 2);
    ctx.fillRect(s / 2, 0, 2, s);
    grain(ctx, s, s, 6);
    T.marble = { map: tex(c), size: 2.0 };
  }

  // ---- painted plaster
  {
    const s = 256;
    const [c, ctx] = canvas(s);
    ctx.fillStyle = '#ecebe7';
    ctx.fillRect(0, 0, s, s);
    grain(ctx, s, s, 7);
    T.paint = { map: tex(c), size: 1.5 };
  }

  // ---- concrete / asphalt / grass
  const noisy = (color, amount, size, specks) => {
    const s = 512;
    const [c, ctx] = canvas(s);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < specks; i++) {
      ctx.fillStyle = `rgba(${rand() > 0.5 ? '255,255,255' : '0,0,0'},${rand() * 0.06})`;
      const r = 2 + rand() * 30;
      ctx.beginPath();
      ctx.arc(rand() * s, rand() * s, r, 0, Math.PI * 2);
      ctx.fill();
    }
    grain(ctx, s, s, amount);
    return { map: tex(c), size };
  };
  T.concrete = noisy('#a3a19c', 18, 4, 400);
  T.asphalt = noisy('#3b3c3e', 26, 6, 600);
  T.grass = noisy('#4d6b35', 40, 5, 900);
  T.stone = noisy('#cbbfa9', 14, 2.5, 200);

  // ---- vertical walnut slats (feature walls)
  {
    const s = 512;
    const [c, ctx] = canvas(s);
    const [hc, hctx] = canvas(s);
    ctx.fillStyle = '#2a1d14';
    ctx.fillRect(0, 0, s, s);
    hctx.fillStyle = '#000';
    hctx.fillRect(0, 0, s, s);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const tone = 0.9 + rand() * 0.2;
      ctx.fillStyle = `rgb(${120 * tone},${82 * tone},${54 * tone})`;
      ctx.fillRect(i * (s / n) + 6, 0, s / n - 12, s);
      hctx.fillStyle = '#fff';
      hctx.fillRect(i * (s / n) + 8, 0, s / n - 16, s);
    }
    grain(ctx, s, s, 12);
    T.slats = { map: tex(c), normalMap: normalMap(hc, 4), size: 1.0 };
  }

  // ---- acoustic felt panels
  {
    const s = 512;
    const [c, ctx] = canvas(s);
    const [hc, hctx] = canvas(s);
    hctx.fillStyle = '#000';
    hctx.fillRect(0, 0, s, s);
    const cols = ['#4b5e6e', '#5d6f7d', '#3f4f5c'];
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < 2; x++) {
        ctx.fillStyle = cols[(x + y * 2) % 3];
        ctx.fillRect(x * 256 + 4, y * 256 + 4, 248, 248);
        hctx.fillStyle = '#fff';
        hctx.fillRect(x * 256 + 8, y * 256 + 8, 240, 240);
      }
    }
    grain(ctx, s, s, 30, false);
    T.felt = { map: tex(c), normalMap: normalMap(hc, 3), size: 1.2 };
  }

  // ---- window blinds (unmodelled floors seen from outside)
  {
    const [c, ctx] = canvas(64, 256);
    for (let y = 0; y < 256; y += 8) {
      ctx.fillStyle = '#d8d6cf';
      ctx.fillRect(0, y, 64, 6);
      ctx.fillStyle = '#a7a59f';
      ctx.fillRect(0, y + 6, 64, 2);
    }
    T.blinds = { map: tex(c), size: 2.0 };
  }

  // ---- city facade windows (surrounding buildings); emissive map lights random windows
  {
    // 512 px = 12 m: 6 bays of 2 m × 4 storeys of 3 m
    const [c, ctx] = canvas(512);
    const [e, ectx] = canvas(512);
    ctx.fillStyle = '#8a8c8f';
    ctx.fillRect(0, 0, 512, 512);
    ectx.fillStyle = '#000';
    ectx.fillRect(0, 0, 512, 512);
    const bw = 512 / 6;
    const bh = 512 / 4;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 6; x++) {
        const lit = rand() > 0.6;
        ctx.fillStyle = lit ? '#c9c2ae' : `rgb(${45 + rand() * 30},${58 + rand() * 30},${70 + rand() * 30})`;
        ctx.fillRect(x * bw + 8, y * bh + 26, bw - 16, bh - 40);
        if (lit) {
          ectx.fillStyle = `rgba(255,225,170,${0.25 + rand() * 0.45})`;
          ectx.fillRect(x * bw + 8, y * bh + 26, bw - 16, bh - 40);
        }
      }
    }
    grain(ctx, 512, 512, 10);
    T.city = { map: tex(c), emissiveMap: tex(e), size: 12 };
  }

  return T;
}

/** Canvas texture with centred text (signage, labels, screens) */
export function textTexture(lines, {
  w = 1024, h = 256, bg = 'rgba(0,0,0,0)', color = '#ffffff', font = '600 72px Inter, Segoe UI, sans-serif',
  sub = null, subFont = '400 40px Inter, Segoe UI, sans-serif', subColor = '#cfd8e3', align = 'center', radius = 0,
  border = null,
} = {}) {
  const [c, ctx] = canvas(w, h);
  if (bg) {
    ctx.fillStyle = bg;
    if (radius) {
      ctx.beginPath();
      ctx.roundRect(4, 4, w - 8, h - 8, radius);
      ctx.fill();
      if (border) { ctx.strokeStyle = border; ctx.lineWidth = 4; ctx.stroke(); }
    } else ctx.fillRect(0, 0, w, h);
  }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const x = align === 'center' ? w / 2 : align === 'left' ? 40 : w - 40;
  const list = Array.isArray(lines) ? lines : [lines];
  const total = list.length + (sub ? 0.8 : 0);
  list.forEach((line, i) => {
    ctx.font = font;
    ctx.fillText(line, x, h / 2 + (i - (total - 1) / 2) * (h / (total + 0.6)));
  });
  if (sub) {
    ctx.font = subFont;
    ctx.fillStyle = subColor;
    ctx.fillText(sub, x, h / 2 + (list.length - (total - 1) / 2) * (h / (total + 0.6)) - 6);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
