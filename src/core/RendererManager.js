import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { viewW, viewH } from '../ui/Orientation.js';

// crowd: share of desks that show a seated employee; shadowEvery: re-render the shadow map every N frames (static scene, moving camera)
export const QUALITY_PRESETS = {
  low: { crowd: 0.6, crowdLive: 8, pixelRatio: 0.85, shadows: false, shadowSize: 1024, shadowEvery: 4, ao: false, bloom: false, msaa: 0 },
  medium: { crowd: 0.8, crowdLive: 11, pixelRatio: 1.0, shadows: true, shadowSize: 1024, shadowEvery: 3, ao: false, bloom: false, msaa: 0 },
  high: { crowd: 0.9, crowdLive: 14, pixelRatio: 1.25, shadows: true, shadowSize: 2048, shadowEvery: 1, ao: true, bloom: true, msaa: 4 },
  ultra: { crowd: 0.9, crowdLive: 16, pixelRatio: 2.0, shadows: true, shadowSize: 4096, shadowEvery: 1, ao: true, bloom: true, msaa: 4 },
};
export const QUALITY_ORDER = ['low', 'medium', 'high', 'ultra'];

/** GPU name as reported by WebGL (e.g. "ANGLE (Intel, Intel(R) UHD Graphics 730 …)") */
export function gpuName() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    return (ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl?.getParameter(gl.RENDERER)) || '';
  } catch { return ''; }
}

/** Pick a preset from the actual graphics hardware (integrated GPUs get lighter settings) */
export function detectQuality() {
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1 && innerWidth < 1100;
  if (mobile) return 'low';
  const gpu = gpuName();
  if (/UHD|HD Graphics|SwiftShader|llvmpipe|Basic Render|Mali|Adreno|PowerVR/i.test(gpu)) return 'low';
  if (/Iris|Radeon\(TM\) Graphics|Radeon Graphics|Vega|Apple M1|Intel/i.test(gpu)) return 'medium';
  if (/RTX|RX [5-9]\d{3}|Apple M[2-9]/i.test(gpu)) return 'high';
  return 'medium';
}

export class RendererManager {
  constructor(container) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', stencil: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.8;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(viewW(), viewH());
    container.appendChild(this.renderer.domElement);
    this.domElement = this.renderer.domElement;
    this.quality = null;
    this.composer = null;
  }

  setup(scene, camera, qualityName, sun) {
    this.scene = scene;
    this.camera = camera;
    this.sun = sun;
    this.applyQuality(qualityName);
  }

  /**
   * Apply a preset. Only a change of shadows on/off needs shader recompilation;
   * that is the expensive part (≈1 s freeze), so it is done only when it really
   * changes and only on an explicit user action — never automatically.
   */
  applyQuality(name) {
    const q = QUALITY_PRESETS[name] ?? QUALITY_PRESETS.medium;
    const shadowsChanged = this.quality ? this.quality.shadows !== q.shadows : false;
    this.qualityName = name;
    this.quality = q;
    this.resolutionScale = 1;
    this.applyPixelRatio();
    this.renderer.shadowMap.enabled = q.shadows;
    if (this.sun) {
      this.sun.castShadow = q.shadows;
      if (this.sun.shadow.mapSize.x !== q.shadowSize) {
        this.sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
        this.sun.shadow.map?.dispose();
        this.sun.shadow.map = null;
      }
    }
    if (shadowsChanged) this.scene?.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
    this.buildComposer();
  }

  applyPixelRatio() {
    const base = Math.min(window.devicePixelRatio || 1, this.quality.pixelRatio);
    this.renderer.setPixelRatio(base * this.resolutionScale);
    this.composer?.setSize(viewW(), viewH());
  }

  /** Dynamic resolution: cheap, no shader work — used to hold the frame rate */
  setResolutionScale(s) {
    s = Math.max(0.6, Math.min(1, s));
    if (Math.abs(s - this.resolutionScale) < 0.02) return false;
    this.resolutionScale = s;
    this.applyPixelRatio();
    return true;
  }

  buildComposer() {
    this.composer?.dispose();
    this.composer = null;
    const q = this.quality;
    if (!q.ao && !q.bloom) return;
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2()).max(new THREE.Vector2(64, 64));
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: q.msaa });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    if (q.ao) {
      const ao = new GTAOPass(this.scene, this.camera, size.x, size.y);
      ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.2, scale: 1.0, samples: 12 });
      ao.blendIntensity = 0.85;
      this.ao = ao;
      this.composer.addPass(ao);
    }
    if (q.bloom) {
      this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.16, 0.45, 0.96);
      this.composer.addPass(this.bloom);
    }
    this.composer.addPass(new OutputPass());
  }

  setCamera(camera) {
    this.camera = camera;
    this.buildComposer();
  }

  resize() {
    this.renderer.setSize(viewW(), viewH());
    if (this.composer) {
      this.composer.setSize(viewW(), viewH());
    }
  }

  render() {
    if (viewW() < 2 || viewH() < 2) return; // hidden tab / zero-size canvas
    // throttle shadow-map updates on lighter presets
    this.frame = (this.frame ?? 0) + 1;
    const sm = this.renderer.shadowMap;
    sm.autoUpdate = false;
    sm.needsUpdate = this.frame % (this.quality?.shadowEvery ?? 1) === 0;
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }
}
