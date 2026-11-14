import * as THREE from 'three';
import { box, C, mat, sphere } from './build';
import type { Collider, Room } from './types';

export function buildCharacter(o: { hoodie?: string; pants?: string; skin?: string; ghost?: boolean } = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const ghostMat = (c: string) =>
    new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.32, emissive: new THREE.Color('#9fd4ff'), emissiveIntensity: 0.6, depthWrite: false });
  const m = (c: string) => (o.ghost ? ghostMat(c) : mat(c));
  const hoodie = o.hoodie ?? C.accent;
  const pants = o.pants ?? C.ink;
  const skin = o.skin ?? '#d9a27e';

  const legL = new THREE.Group();
  const legR = new THREE.Group();
  legL.position.set(-0.11, 0.42, 0);
  legR.position.set(0.11, 0.42, 0);
  box(legL, 0.16, 0.42, 0.18, m(pants), 0, -0.42, 0);
  box(legR, 0.16, 0.42, 0.18, m(pants), 0, -0.42, 0);
  box(legL, 0.18, 0.08, 0.24, m('#f4f3ee'), 0, -0.42, 0.03);
  box(legR, 0.18, 0.08, 0.24, m('#f4f3ee'), 0, -0.42, 0.03);
  body.add(legL, legR);

  box(body, 0.48, 0.5, 0.3, m(hoodie), 0, 0.4, 0);
  // hood rim + pocket
  box(body, 0.5, 0.08, 0.32, m(o.ghost ? hoodie : C.accentDeep), 0, 0.86, 0);
  box(body, 0.26, 0.12, 0.02, m(o.ghost ? hoodie : C.accentDeep), 0, 0.5, 0.155);
  // visitor badge
  if (!o.ghost) box(body, 0.1, 0.13, 0.02, m(C.paper), 0.13, 0.66, 0.16);

  const armL = new THREE.Group();
  const armR = new THREE.Group();
  armL.position.set(-0.3, 0.84, 0);
  armR.position.set(0.3, 0.84, 0);
  box(armL, 0.13, 0.42, 0.15, m(hoodie), 0, -0.42, 0);
  box(armR, 0.13, 0.42, 0.15, m(hoodie), 0, -0.42, 0);
  sphere(armL, 0.065, m(skin), 0, -0.47, 0, { detail: 0 });
  sphere(armR, 0.065, m(skin), 0, -0.47, 0, { detail: 0 });
  body.add(armL, armR);

  const head = new THREE.Group();
  head.position.set(0, 0.92, 0);
  box(head, 0.36, 0.34, 0.34, m(skin), 0, 0, 0);
  box(head, 0.38, 0.12, 0.36, m('#2a1d16'), 0, 0.28, -0.01);
  box(head, 0.38, 0.18, 0.08, m('#2a1d16'), 0, 0.14, -0.16);
  if (!o.ghost) {
    box(head, 0.05, 0.06, 0.02, m(C.ink), -0.08, 0.15, 0.17);
    box(head, 0.05, 0.06, 0.02, m(C.ink), 0.08, 0.15, 0.17);
  }
  body.add(head);

  if (!o.ghost) {
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 16),
      new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.18, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;
    root.add(shadow);
  }
  root.traverse((ch) => {
    if ((ch as THREE.Mesh).isMesh) (ch as THREE.Mesh).castShadow = !o.ghost;
  });
  return { root, body, legL, legR, armL, armR, head };
}

export class Player {
  rig = buildCharacter();
  group = this.rig.root;
  pos = this.group.position;
  vel = new THREE.Vector3();
  facing = 0;
  walkT = 0;
  radius = 0.32;
  speed = 4.4;
  target: THREE.Vector3 | null = null;
  onArrive: (() => void) | null = null;
  moving = false;
  flashlight: THREE.SpotLight;

  constructor() {
    this.flashlight = new THREE.SpotLight('#fff3d6', 0, 11, 0.55, 0.5, 1.2);
    this.flashlight.position.set(0, 1.3, 0);
    this.flashlight.castShadow = false;
    this.group.add(this.flashlight);
    this.group.add(this.flashlight.target);
    this.flashlight.target.position.set(0, 0, 3);
  }

  update(dt: number, input: THREE.Vector2, room: Room, speedMul: number) {
    let dir = new THREE.Vector3();
    if (input.lengthSq() > 0) {
      this.target = null;
      this.onArrive = null;
      // screen-up = world (-1,-1), screen-right = world (1,-1)
      dir.set(input.x - input.y, 0, -input.x - input.y).normalize();
    } else if (this.target) {
      dir.subVectors(this.target, this.pos).setY(0);
      const dist = dir.length();
      if (dist < 0.15) {
        this.target = null;
        const cb = this.onArrive;
        this.onArrive = null;
        cb?.();
        dir.set(0, 0, 0);
      } else dir.normalize();
    }

    const sp = this.speed * speedMul;
    this.vel.lerp(dir.multiplyScalar(sp), Math.min(1, dt * 14));
    const step = this.vel.clone().multiplyScalar(dt);
    this.moveAxis(step.x, 0, room);
    this.moveAxis(0, step.z, room);

    const speed = this.vel.length();
    this.moving = speed > 0.3;
    if (this.moving) {
      const want = Math.atan2(this.vel.x, this.vel.z);
      let diff = want - this.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facing += diff * Math.min(1, dt * 14);
      this.walkT += dt * speed * 2.6;
    } else {
      this.walkT += (Math.round(this.walkT / Math.PI) * Math.PI - this.walkT) * Math.min(1, dt * 10);
    }
    this.group.rotation.y = this.facing;
    const s = Math.sin(this.walkT);
    this.rig.legL.rotation.x = s * 0.7;
    this.rig.legR.rotation.x = -s * 0.7;
    this.rig.armL.rotation.x = -s * 0.6;
    this.rig.armR.rotation.x = s * 0.6;
    this.rig.body.position.y = Math.abs(Math.cos(this.walkT)) * 0.06 * Math.min(1, speed);
    if (!this.moving) this.rig.body.position.y = Math.sin(performance.now() / 500) * 0.012;
  }

  private moveAxis(dx: number, dz: number, room: Room) {
    const nx = this.pos.x + dx;
    const nz = this.pos.z + dz;
    const r = this.radius;
    const b = room.bounds;
    if (nx - r < b.minX || nx + r > b.maxX || nz - r < b.minZ || nz + r > b.maxZ) {
      if (this.target) this.target = null;
      return;
    }
    for (const c of room.colliders) {
      if (hit(c, nx, nz, r)) {
        return;
      }
    }
    this.pos.x = nx;
    this.pos.z = nz;
  }
}

export function hit(c: Collider, x: number, z: number, r: number) {
  return x + r > c.x - c.w / 2 && x - r < c.x + c.w / 2 && z + r > c.z - c.d / 2 && z - r < c.z + c.d / 2;
}
