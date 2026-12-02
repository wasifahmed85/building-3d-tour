import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';
import { viewW, viewH } from '../ui/Orientation.js';

/**
 * Owns the perspective camera and the two camera modes:
 *  - 'fps'      first-person (driven by PlayerController)
 *  - 'overview' orbiting building overview (OrbitControls)
 *  - 'intro'    slow cinematic orbit behind the welcome screen
 */
export class CameraManager {
  constructor(domElement) {
    this.camera = new THREE.PerspectiveCamera(70, viewW() / viewH(), 0.05, 2000);
    this.camera.position.set(-20, 18, -55);
    this.mode = 'intro';
    this.orbit = new OrbitControls(this.camera, domElement);
    this.orbit.enabled = false;
    this.orbit.enableDamping = true;
    this.orbit.dampingFactor = 0.08;
    this.orbit.minDistance = 12;
    this.orbit.maxDistance = 140;
    this.orbit.maxPolarAngle = Math.PI * 0.49;
    this.orbit.target.set(27, 14, 15);
    this.introAngle = -2.2;
  }

  setMode(mode) {
    this.mode = mode;
    this.orbit.enabled = mode === 'overview';
    this.camera.fov = mode === 'play' ? 62 : 50;
    this.camera.updateProjectionMatrix();
  }

  /** Smoothly fly the overview camera to look at a given level */
  focusLevel(levelY) {
    const t = this.orbit.target;
    gsap.to(t, { y: levelY + 1, duration: 1.2, ease: 'power2.inOut' });
    const dir = this.camera.position.clone().sub(t).normalize();
    const dist = 62;
    const to = new THREE.Vector3(27, levelY + 1, 15).addScaledVector(dir, dist);
    to.y = Math.max(to.y, levelY + 26);
    gsap.to(this.camera.position, { x: to.x, y: to.y, z: to.z, duration: 1.2, ease: 'power2.inOut' });
  }

  update(dt) {
    if (this.mode === 'intro') {
      this.introAngle += dt * 0.05;
      const r = 46;
      this.camera.position.set(27 + Math.cos(this.introAngle) * r, 58 + Math.sin(this.introAngle * 0.7) * 4, 15 + Math.sin(this.introAngle) * r);
      this.camera.lookAt(27, 28.8, 15);
    } else if (this.mode === 'overview') {
      this.orbit.update();
    }
  }

  resize() {
    this.camera.aspect = viewW() / viewH();
    this.camera.updateProjectionMatrix();
  }
}
