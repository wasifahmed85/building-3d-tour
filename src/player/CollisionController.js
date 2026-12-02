/**
 * Rapier kinematic character controller: capsule body, slope limits,
 * auto-step, snap-to-ground and gravity integration.
 */
export class CollisionController {
  constructor(physics, { radius, halfHeight }) {
    const R = physics.R;
    this.physics = physics;
    this.radius = radius;
    this.halfHeight = halfHeight;
    this.centerOffset = halfHeight + radius; // feet -> capsule centre
    this.body = physics.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 5, 0));
    this.collider = physics.world.createCollider(R.ColliderDesc.capsule(halfHeight, radius), this.body);
    const cc = physics.world.createCharacterController(0.02);
    cc.setUp({ x: 0, y: 1, z: 0 });
    cc.setMaxSlopeClimbAngle((50 * Math.PI) / 180);
    cc.setMinSlopeSlideAngle((60 * Math.PI) / 180);
    cc.enableAutostep(0.3, 0.12, true);
    cc.enableSnapToGround(0.4);
    cc.setSlideEnabled(true);
    cc.setApplyImpulsesToDynamicBodies(false);
    this.cc = cc;
    this.vy = 0;
    this.grounded = false;
  }

  /** move by horizontal displacement (dx, dz) this frame, applying gravity */
  move(dx, dz, dt, gravity) {
    this.vy -= gravity * dt;
    if (this.vy < -30) this.vy = -30;
    const desired = { x: dx, y: this.vy * dt, z: dz };
    this.cc.computeColliderMovement(this.collider, desired);
    const m = this.cc.computedMovement();
    this.grounded = this.cc.computedGrounded();
    if (this.grounded && this.vy < 0) this.vy = -1.0;
    const t = this.body.translation();
    this.body.setNextKinematicTranslation({ x: t.x + m.x, y: t.y + m.y, z: t.z + m.z });
    return m;
  }

  setFeet(x, y, z) {
    const p = { x, y: y + this.centerOffset, z };
    this.body.setTranslation(p, true);
    this.body.setNextKinematicTranslation(p);
    this.vy = 0;
  }

  feet() {
    const t = this.body.translation();
    return { x: t.x, y: t.y - this.centerOffset, z: t.z };
  }
}
