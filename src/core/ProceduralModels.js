import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Lightweight furniture & fixture library built directly in Three.js
 * (no external model files). Every model is merged into one geometry per
 * material, so each model costs only 1–4 draw calls when instanced.
 *
 * Conventions: 1 unit = 1 m, origin on the floor at the footprint centre,
 * the model's "front" faces +Z.
 *
 * Shapes are written in a Z-up "plan" frame for readability:
 *   x = right, y = back (away from the front), z = up
 * and converted to Three.js (x, z, -y) when added.
 */

const mats = new Map();
function mat(name, color, rough = 0.6, metal = 0, extra = {}) {
  if (!mats.has(name)) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
    if (extra.transparent) { m.depthWrite = false; m.side = THREE.DoubleSide; }
    m.name = name;
    mats.set(name, m);
  }
  return mats.get(name);
}
const glow = (name, color, intensity = 2) => mat(name, 0x111111, 0.4, 0, { emissive: color, emissiveIntensity: intensity });

const P = () => ({
  oak: mat('Oak', 0xc9a27a, 0.55),
  walnut: mat('Walnut', 0x6b4a33, 0.5),
  white: mat('MatteWhite', 0xeeeeea, 0.45),
  alu: mat('Aluminium', 0xb9bcc0, 0.3, 1),
  steel: mat('Steel', 0xd0d3d6, 0.25, 1),
  black: mat('BlackPlastic', 0x1b1c1f, 0.45),
  graphite: mat('Graphite', 0x3a3d42, 0.5, 0.3),
  fabric: mat('FabricCharcoal', 0x2e3238, 0.9),
  fabricBlue: mat('FabricNavy', 0x28365a, 0.9),
  fabricGrey: mat('FabricGrey', 0x7c8088, 0.95),
  leather: mat('LeatherTan', 0x8a5a3a, 0.55),
  screen: mat('Screen', 0x0b0f16, 0.15, 0, { emissive: 0x3a6fb0, emissiveIntensity: 0.6 }),
  glass: mat('TintGlass', 0x9fb6c4, 0.05, 0, { transparent: true, opacity: 0.35 }),
  leaf: mat('Leaf', 0x3f7a3a, 0.75),
  leafDark: mat('LeafDark', 0x2d5a2b, 0.8),
  soil: mat('Soil', 0x3b2a1e, 1),
  ceramic: mat('Ceramic', 0xf4f4f2, 0.15),
  stone: mat('StoneTop', 0xdad6cf, 0.3),
  rubber: mat('Rubber', 0x111111, 0.9),
  kitchen: mat('KitchenWhite', 0xf1efe9, 0.35),
  quartz: mat('Quartz', 0x2c2c2e, 0.25),
});

/** Collects shapes for one model, grouped by material */
class Builder {
  constructor() { this.byMat = new Map(); }

  push(m, g) {
    if (!this.byMat.has(m)) this.byMat.set(m, []);
    this.byMat.get(m).push(g.index ? g.toNonIndexed() : g);
  }

  place(g, [x, y, z], rot) {
    if (rot) {
      g.rotateX(rot[0] || 0);
      g.rotateZ(-(rot[1] || 0)); // plan Y axis → three -Z
      g.rotateY(rot[2] || 0);
    }
    g.translate(x, z, -y);
    return g;
  }

  /** box: size [w(x), d(y), h(z)], centre [x, y, z] in plan frame; rot [rx, ry, rz] */
  box(size, loc, m, rot) {
    this.push(m, this.place(new THREE.BoxGeometry(size[0], size[2], size[1]), loc, rot));
  }

  /** vertical cylinder (axis = plan Z), or rotated via rot */
  cyl(r, h, loc, m, seg = 10, rot, r2 = r) {
    this.push(m, this.place(new THREE.CylinderGeometry(r2, r, h, seg), loc, rot));
  }

  /** low-poly blob for foliage, with deterministic jitter */
  blob(r, loc, m, scale = [1, 1, 1], seed = 1, jitter = 0.18) {
    const g = new THREE.IcosahedronGeometry(r, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 1 + Math.sin(i * 12.9898 + seed * 78.233) * jitter;
      p.setXYZ(i, p.getX(i) * k * scale[0], p.getY(i) * k * scale[2], p.getZ(i) * k * scale[1]);
    }
    g.computeVertexNormals();
    this.push(m, this.place(g, loc));
  }

  build() {
    const parts = [];
    for (const [material, list] of this.byMat) {
      const geometry = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      geometry.computeBoundingSphere();
      parts.push({ geometry, material });
    }
    return { parts };
  }
}

const MODELS = {
  desk(b, p) {
    b.box([1.2, 0.7, 0.028], [0, 0, 0.736], p.white);
    for (const sx of [-1, 1]) b.box([0.04, 0.62, 0.72], [sx * 0.57, 0, 0.36], p.graphite);
    b.box([1.1, 0.018, 0.36], [0, 0.31, 0.5], p.graphite);
    b.box([1.2, 0.03, 0.36], [0, 0.345, 0.93], p.fabricGrey);
    b.box([0.4, 0.5, 0.56], [0.32, 0.05, 0.3], p.white);
  },
  computer(b, p) {
    b.box([0.56, 0.025, 0.33], [0, 0.2, 1.05], p.black);
    b.box([0.535, 0.004, 0.3], [0, 0.186, 1.055], p.screen);
    b.box([0.05, 0.03, 0.17], [0, 0.225, 0.84], p.graphite);
    b.box([0.22, 0.16, 0.012], [0, 0.22, 0.756], p.graphite);
    b.box([0.44, 0.14, 0.018], [0, -0.07, 0.759], p.black);
  },
  chair(b, p) {
    b.box([0.56, 0.06, 0.03], [0, 0, 0.06], p.black);
    b.box([0.06, 0.56, 0.03], [0, 0, 0.06], p.black);
    b.cyl(0.025, 0.36, [0, 0, 0.26], p.alu, 6);
    b.box([0.5, 0.48, 0.08], [0, -0.02, 0.47], p.fabric);
    b.box([0.46, 0.05, 0.56], [0, 0.24, 0.86], p.fabric, [-0.14, 0, 0]);
    for (const sx of [-1, 1]) b.box([0.06, 0.26, 0.03], [sx * 0.25, 0, 0.69], p.black);
  },
  meetingChair(b, p) {
    for (const sx of [-1, 1]) {
      b.box([0.025, 0.5, 0.025], [sx * 0.22, 0, 0.012], p.steel);
      b.box([0.025, 0.025, 0.9], [sx * 0.22, 0.22, 0.45], p.steel);
    }
    b.box([0.5, 0.48, 0.07], [0, -0.01, 0.47], p.leather);
    b.box([0.48, 0.05, 0.42], [0, 0.24, 0.8], p.leather, [-0.1, 0, 0]);
  },
  cafeChair(b, p) {
    b.box([0.4, 0.4, 0.45], [0, 0, 0.225], p.black);
    b.box([0.44, 0.44, 0.03], [0, 0, 0.46], p.oak);
    b.box([0.42, 0.03, 0.3], [0, 0.2, 0.68], p.oak);
  },
  sofa(b, p) {
    b.box([1.8, 0.85, 0.4], [0, 0, 0.25], p.fabricBlue);
    b.box([1.8, 0.2, 0.42], [0, 0.32, 0.64], p.fabricBlue, [-0.14, 0, 0]);
    for (const sx of [-1, 1]) b.box([0.16, 0.85, 0.55], [sx * 0.82, 0, 0.32], p.fabricBlue);
  },
  armchair(b, p) {
    b.box([0.82, 0.8, 0.38], [0, 0, 0.24], p.leather);
    b.box([0.6, 0.18, 0.45], [0, 0.3, 0.62], p.leather, [-0.14, 0, 0]);
    for (const sx of [-1, 1]) b.box([0.13, 0.8, 0.5], [sx * 0.345, 0, 0.3], p.leather);
  },
  plant(b, p) {
    b.cyl(0.2, 0.48, [0, 0, 0.24], mat('PotConcrete', 0x9a9894, 0.85), 10, null, 0.24);
    b.blob(0.32, [0, 0, 0.95], p.leaf, [1, 1, 1.2], 1);
    b.blob(0.24, [0.1, 0.05, 1.3], p.leafDark, [1, 1, 1.2], 2);
  },
  bookshelf(b, p) {
    b.box([0.9, 0.35, 1.8], [0, 0.02, 0.9], p.walnut);
    const cols = [0x7a2e2e, 0x2e4a7a, 0xc9a23a, 0x2f6b4f];
    for (let l = 0; l < 4; l++) {
      b.box([0.8, 0.26, 0.26], [0, -0.06, 0.18 + l * 0.44], mat(`Books${l}`, cols[l], 0.7));
    }
  },
  cabinet(b, p) {
    b.box([1.6, 0.45, 0.74], [0, 0, 0.37], p.walnut);
    b.box([1.62, 0.47, 0.03], [0, 0, 0.755], p.stone);
  },
  filing(b, p) {
    b.box([0.45, 0.6, 1.1], [0, 0, 0.55], p.graphite);
  },
  execDesk(b, p) {
    b.box([1.8, 0.85, 0.04], [0, 0, 0.74], p.walnut);
    for (const sx of [-1, 1]) b.box([0.05, 0.8, 0.72], [sx * 0.86, 0, 0.36], p.walnut);
    b.box([1.7, 0.03, 0.5], [0, 0.38, 0.45], p.walnut);
    b.box([0.5, 1.0, 0.74], [1.12, 0.6, 0.37], p.walnut);
    b.box([0.56, 0.025, 0.33], [0, 0.22, 1.08], p.black);
    b.box([0.535, 0.004, 0.3], [0, 0.206, 1.085], p.screen);
  },
  conferenceTable(b, p) {
    // white modular top (MakTech meeting room) on dark pedestal legs
    const top = mat('ConfWhite', 0xf4f4f2, 0.35);
    b.push(top, b.place(new THREE.CylinderGeometry(1, 1, 0.05, 24).scale(2.4, 1, 0.7), [0, 0, 0.745]));
    b.box([0.12, 0.6, 0.7], [-1.3, 0, 0.36], p.graphite);
    b.box([0.12, 0.6, 0.7], [1.3, 0, 0.36], p.graphite);
  },
  roundTable(b, p) {
    b.cyl(0.45, 0.035, [0, 0, 0.74], p.stone, 16);
    b.cyl(0.04, 0.72, [0, 0, 0.36], p.black, 6);
    b.cyl(0.25, 0.02, [0, 0, 0.01], p.black, 12);
  },
  whiteboard(b, p) {
    b.box([1.8, 0.025, 1.0], [0, 0, 1.45], p.white);
    b.box([1.84, 0.03, 0.04], [0, 0, 1.96], p.alu);
    b.box([1.84, 0.07, 0.04], [0, -0.02, 0.94], p.alu);
  },
  tv(b, p) {
    b.box([1.65, 0.05, 0.95], [0, 0, 0], p.black);
    b.box([1.6, 0.004, 0.9], [0, -0.026, 0], mat('TVScreen', 0x0a1222, 0.1, 0, { emissive: 0x5a8fd6, emissiveIntensity: 1.2 }));
  },
  acUnit(b, p) {
    b.box([0.95, 0.22, 0.3], [0, 0, 0], p.white);
    b.box([0.85, 0.01, 0.04], [0, -0.112, -0.1], p.graphite);
  },
  lightPanel(b) {
    b.box([0.6, 0.6, 0.02], [0, 0, 0], mat('PanelFrame', 0xf2f2f2, 0.4));
    b.box([0.56, 0.56, 0.006], [0, 0, -0.011], glow('PanelLight', 0xfff6e8, 3));
  },
  phoneBooth(b, p) {
    const felt = mat('FeltGreen', 0x3f5f4a, 0.95);
    b.box([1.0, 1.0, 0.06], [0, 0, 0.03], p.graphite);
    b.box([1.0, 1.0, 0.08], [0, 0, 2.18], p.graphite);
    b.box([1.0, 0.05, 2.1], [0, 0.475, 1.1], felt);
    for (const sx of [-1, 1]) b.box([0.05, 1.0, 2.1], [sx * 0.475, 0, 1.1], felt);
    b.box([0.9, 0.02, 2.05], [0, -0.48, 1.1], p.glass);
    b.box([0.7, 0.4, 0.03], [0, 0.25, 1.05], p.oak);
  },
  serverRack(b) {
    b.box([0.6, 1.07, 2.0], [0, 0, 1.0], mat('RackBody', 0x15171a, 0.5, 0.6));
    b.box([0.56, 0.02, 1.92], [0, -0.54, 1.0], mat('RackMesh', 0x24272c, 0.35, 0.8));
    const leds = [glow('LedGreen', 0x2bff7a, 6), glow('LedBlue', 0x3aa8ff, 6), glow('LedAmber', 0xffb12b, 6)];
    for (let i = 0; i < 8; i++) b.box([0.2, 0.006, 0.012], [-0.1, -0.552, 0.25 + i * 0.21], leds[i % 3]);
  },
  networkSwitch(b) {
    b.box([0.6, 0.6, 1.2], [0, 0, 0.6], mat('RackBody', 0x15171a, 0.5, 0.6));
    for (let i = 0; i < 6; i++) b.box([0.5, 0.008, 0.05], [0, -0.302, 0.25 + i * 0.15], mat('CableBlue', 0x1c5fbf, 0.6));
  },
  crac(b, p) {
    b.box([1.2, 0.8, 2.0], [0, 0, 1.0], mat('CracBody', 0xe4e6e8, 0.45, 0.2));
    b.box([1.0, 0.01, 0.6], [0, -0.401, 1.5], p.graphite);
    b.box([0.3, 0.01, 0.18], [-0.3, -0.402, 0.75], glow('CracDisplay', 0x4fd2ff, 2));
  },
  fridge(b, p) {
    b.box([0.7, 0.7, 1.8], [0, 0, 0.9], p.steel);
    b.box([0.02, 0.03, 0.9], [0.28, -0.37, 1.1], p.alu);
  },
  microwave(b, p) {
    b.box([0.5, 0.38, 0.3], [0, 0, 0.15], p.black);
    b.box([0.32, 0.005, 0.2], [-0.06, -0.192, 0.15], p.graphite);
  },
  coffeeMachine(b, p) {
    b.box([0.3, 0.4, 0.42], [0, 0, 0.21], p.black);
    b.box([0.22, 0.12, 0.04], [0, -0.16, 0.36], p.steel);
  },
  waterDispenser(b, p) {
    b.box([0.32, 0.32, 1.0], [0, 0, 0.5], p.white);
    b.cyl(0.14, 0.42, [0, 0, 1.22], mat('BottleBlue', 0x7ab8e8, 0.05, 0, { transparent: true, opacity: 0.5 }), 10);
  },
  baseCabinet(b, p) {
    b.box([1.0, 0.6, 0.86], [0, 0, 0.43], p.kitchen);
    b.box([1.0, 0.62, 0.04], [0, -0.01, 0.88], p.quartz);
    b.box([0.012, 0.015, 0.7], [0, -0.31, 0.45], p.graphite);
  },
  sinkCabinet(b, p) {
    MODELS.baseCabinet(b, p);
    b.box([0.5, 0.4, 0.004], [0, -0.02, 0.902], p.steel);
    b.box([0.03, 0.2, 0.25], [0, 0.18, 1.02], p.steel);
  },
  wallCabinet(b) {
    b.box([1.0, 0.35, 0.7], [0, 0, 0.35], mat('KitchenOak', 0xb8946c, 0.5));
  },
  toilet(b, p) {
    b.cyl(0.19, 0.4, [0, -0.08, 0.2], p.ceramic, 10);
    b.box([0.42, 0.18, 0.4], [0, 0.22, 0.6], p.ceramic);
  },
  washBasin(b, p) {
    b.box([0.6, 0.5, 0.06], [0, 0, 0.84], mat('Marble', 0xe9e6e1, 0.2));
    b.box([0.58, 0.48, 0.5], [0, 0, 0.55], p.walnut);
    b.box([0.03, 0.15, 0.2], [0, 0.15, 0.97], p.steel);
  },
  receptionDesk(b, p) {
    // white front + wood-slat return (matches MakTech reception photo)
    b.box([3.2, 0.7, 1.08], [0, 0, 0.54], mat('RecepFront', 0xf5f4f0, 0.32));
    b.box([0.7, 0.72, 1.1], [1.55, 0, 0.55], p.oak);
    b.box([3.3, 0.36, 0.04], [0, -0.2, 1.1], p.quartz);
    b.box([3.18, 0.02, 1.0], [0, -0.36, 0.53], p.oak);
    b.box([3.2, 0.02, 0.025], [0, -0.37, 0.04], glow('LedStrip', 0xffd9a0, 4));
    b.box([0.56, 0.025, 0.33], [-0.55, 0.15, 1.05], p.black);
    b.box([0.56, 0.025, 0.33], [0.35, 0.15, 1.05], p.black);
  },
  foosball(b, p) {
    b.box([1.4, 0.75, 0.25], [0, 0, 0.85], p.walnut);
    b.box([1.3, 0.65, 0.01], [0, 0, 0.98], mat('Felt', 0x2f7a3a, 0.9));
    for (const sx of [-1, 1]) b.box([0.08, 0.7, 0.75], [sx * 0.6, 0, 0.375], p.walnut);
  },
  tableTennis(b) {
    b.box([2.74, 1.525, 0.03], [0, 0, 0.76], mat('TTBlue', 0x1f4f8f, 0.4));
    b.box([2.2, 1.2, 0.72], [0, 0, 0.37], mat('Black', 0x1b1c1f, 0.5));
  },
  prayerMat(b) {
    b.box([0.7, 1.2, 0.012], [0, 0, 0.006], mat('MatRed', 0x7a1f2b, 0.95));
    b.box([0.6, 0.25, 0.013], [0, 0.42, 0.007], mat('MatGold', 0xc9a23a, 0.8));
  },
  shelf(b, p) {
    b.box([1.2, 0.45, 1.9], [0, 0, 0.95], p.steel);
    const carton = mat('Carton', 0xb98d5a, 0.9);
    for (const z of [0.2, 0.65, 1.1, 1.55]) b.box([1.0, 0.36, 0.3], [0, -0.06, z], carton);
  },
  car(b, p) {
    const body = mat('CarPaint', 0xffffff, 0.3, 0.5);
    b.box([1.8, 4.4, 0.62], [0, 0, 0.58], body);
    b.box([1.6, 2.3, 0.5], [0, 0.25, 1.12], mat('CarGlass', 0x101820, 0.05, 0.3));
    for (const sx of [-1, 1]) for (const sy of [-1.35, 1.35]) {
      b.cyl(0.33, 0.24, [sx * 0.82, sy, 0.33], p.rubber, 8, [0, Math.PI / 2, 0]);
    }
  },
  tree(b) {
    b.cyl(0.14, 2.6, [0, 0, 1.3], mat('Bark', 0x5a4232, 0.95), 6, null, 0.09);
    b.blob(1.4, [0, 0, 3.4], mat('TreeLeaf', 0x4b7a35, 0.85), [1, 1, 0.85], 3, 0.22);
    b.blob(0.95, [0.6, -0.4, 4.2], mat('TreeLeaf2', 0x41702e, 0.85), [1, 1, 0.85], 5, 0.22);
  },
  streetLamp(b, p) {
    b.cyl(0.07, 5.5, [0, 0, 2.75], p.graphite, 6);
    b.box([0.06, 1.0, 0.06], [0, -0.45, 5.45], p.graphite);
    b.box([0.3, 0.6, 0.1], [0, -0.95, 5.4], p.graphite);
    b.box([0.24, 0.5, 0.01], [0, -0.95, 5.345], glow('LampGlow', 0xffe2b0, 6));
  },
  bench(b, p) {
    b.box([1.8, 0.5, 0.05], [0, 0, 0.45], p.oak);
    b.box([1.8, 0.05, 0.35], [0, 0.24, 0.72], p.oak);
    for (const sx of [-0.75, 0.75]) b.box([0.06, 0.5, 0.43], [sx, 0, 0.215], p.graphite);
  },
  planterBox(b) {
    b.box([2.0, 0.6, 0.5], [0, 0, 0.25], mat('PlanterGrey', 0x6c6e70, 0.8));
    b.box([1.9, 0.5, 0.25], [0, 0, 0.6], mat('Shrub', 0x3d6e33, 0.85));
  },
};

export const MODEL_NAMES = Object.keys(MODELS);

/** Build every model once (synchronous, a few milliseconds) */
export function buildProceduralModels() {
  const out = new Map();
  const p = P();
  for (const [name, fn] of Object.entries(MODELS)) {
    const b = new Builder();
    fn(b, p);
    out.set(name, b.build());
  }
  return out;
}
