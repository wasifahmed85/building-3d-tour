import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';

const OVERHEAD = new THREE.Vector3(0.18, 1, 0.12).normalize();

/**
 * Scene, sky, image-based lighting and the sun.
 * Indoors the key light is moved overhead (simulating the ceiling lighting
 * grid) so furniture gets soft contact shadows instead of sun patches.
 */
export class SceneManager {
  constructor(renderer) {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xc9d6e2, 120, 520);

    // ---- physical sky
    const sky = new Sky();
    sky.scale.setScalar(4000);
    const u = sky.material.uniforms;
    u.turbidity.value = 4;
    u.rayleigh.value = 1.4;
    u.mieCoefficient.value = 0.004;
    u.mieDirectionalG.value = 0.82;
    this.sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 48), THREE.MathUtils.degToRad(155));
    u.sunPosition.value.copy(this.sunDir);
    this.sky = sky;

    // ---- environment map from the sky (reflections on glass, metal, polished floors)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.add(sky.clone());
    const groundCol = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x6b6a64, side: THREE.BackSide }));
    envScene.add(groundCol);
    // soft ceiling-light strips so interior metals/floors pick up highlights
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(60, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
      p.position.set(-150 + i * 60, 120, 0);
      p.rotation.x = Math.PI / 2;
      envScene.add(p);
    }
    this.envMap = pmrem.fromScene(envScene, 0.02).texture;
    this.scene.environment = this.envMap;
    this.scene.environmentIntensity = 0.85;
    this.scene.add(sky);
    this.scene.background = null;

    // ---- lights
    this.hemi = new THREE.HemisphereLight(0xdfe9f5, 0x8a8170, 0.55);
    this.scene.add(this.hemi);

    const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    const cam = sun.shadow.camera;
    cam.left = -32; cam.right = 32; cam.top = 32; cam.bottom = -32;
    cam.near = 1; cam.far = 220;
    this.sun = sun;
    this.scene.add(sun, sun.target);

    this.indoorBlend = 0;
    this.focus = new THREE.Vector3(27, 0, 15);
    this.wide = false;
  }

  /** Called every frame. indoor: 0 (outside) … 1 (inside) */
  update(focus, indoor, dt) {
    this.indoorBlend += (indoor - this.indoorBlend) * Math.min(1, dt * 2.5);
    const k = this.indoorBlend;
    this.focus.copy(focus);
    const cam = this.sun.shadow.camera;
    const extent = this.wide ? 70 : 26;
    if (cam.right !== extent) {
      cam.left = -extent; cam.right = extent; cam.top = extent; cam.bottom = -extent;
      cam.updateProjectionMatrix();
    }
    // outdoor sun direction blended towards an overhead "ceiling light" key indoors
    const dir = (this._dir ??= new THREE.Vector3()).copy(this.sunDir).lerp(OVERHEAD, k).normalize();
    // snap the shadow camera to texel grid to avoid shimmering
    const texel = (extent * 2) / this.sun.shadow.mapSize.x;
    const fx = Math.round(focus.x / texel) * texel;
    const fz = Math.round(focus.z / texel) * texel;
    this.sun.target.position.set(fx, focus.y, fz);
    this.sun.position.set(fx, focus.y, fz).addScaledVector(dir, 100);
    this.sun.intensity = THREE.MathUtils.lerp(2.6, 1.35, k);
    this.sun.color.setHex(k > 0.5 ? 0xfff6ea : 0xfff1dc);
    this.hemi.intensity = THREE.MathUtils.lerp(0.55, 0.62, k);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.85, 0.6, k);
  }
}
