import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';

/** Thin wrapper around a Rapier3D world: static colliders, kinematic bodies. */
export class Physics {
  async init() {
    await RAPIER.init();
    this.R = RAPIER;
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.colliderCount = 0;
    this.cameraIgnore = new Set(); // collider handles the follow camera may pass through (glass)
  }

  /** Static box collider. rot = THREE.Euler/quaternion-compatible {x,y,z} in radians */
  box(cx, cy, cz, hx, hy, hz, rot = null) {
    const desc = this.R.ColliderDesc.cuboid(Math.max(hx, 0.005), Math.max(hy, 0.005), Math.max(hz, 0.005)).setTranslation(cx, cy, cz);
    if (rot) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot.x || 0, rot.y || 0, rot.z || 0));
      desc.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
    }
    this.colliderCount++;
    return this.world.createCollider(desc);
  }

  boxMinMax(x0, y0, z0, x1, y1, z1) {
    return this.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2,
      Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2);
  }

  /** Kinematic body with attached cuboid colliders: [{hx,hy,hz, x,y,z}] in body space */
  kinematic(x, y, z, shapes) {
    const body = this.world.createRigidBody(this.R.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y, z));
    const colliders = shapes.map((s) => this.world.createCollider(
      this.R.ColliderDesc.cuboid(s.hx, s.hy, s.hz).setTranslation(s.x || 0, s.y || 0, s.z || 0), body,
    ));
    return { body, colliders };
  }

  step(dt) {
    this.world.timestep = dt;
    this.world.step();
  }
}
