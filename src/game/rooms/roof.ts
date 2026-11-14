import * as THREE from 'three';
import { audio } from '../audio';
import { FLOOR_NO, store } from '../store';
import { box, Bursts, C, cyl, label, liftDoor, ownMat, shell, sphere } from '../engine/build';
import type { Engine } from '../engine/Engine';
import type { Room } from '../engine/types';

function windowsTexture(lit = 0.4, warm = '#ffd27a') {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#10161c';
  ctx.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 124; y += 10)
    for (let x = 4; x < 60; x += 10) {
      ctx.fillStyle = Math.random() < lit ? warm : '#1c2630';
      ctx.fillRect(x, y, 6, 6);
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  return t;
}
export { windowsTexture };

export function roof(engine: Engine): Room {
  const group = new THREE.Group();
  const W = 16;
  const D = 16;
  shell(group, { w: W, d: D, floor: '#59605c', floor2: '#525955', wall: '#777', tile: 2, noWalls: true, slab: '#2a2f2d' });
  box(group, W + 0.6, 0.5, 0.3, '#6f7772', 0, 0, -D / 2 - 0.15);
  box(group, 0.3, 0.5, D + 0.6, '#6f7772', -W / 2 - 0.15, 0, 0);
  box(group, W + 0.6, 0.3, 0.3, '#6f7772', 0, 0, D / 2 + 0.15, { cast: false });
  box(group, 0.3, 0.3, D + 0.6, '#6f7772', W / 2 + 0.15, 0, 0, { cast: false });
  // building body below the roof, with windows
  const bodyTex = windowsTexture(0.45);
  bodyTex.wrapS = bodyTex.wrapT = THREE.RepeatWrapping;
  bodyTex.repeat.set(3, 6);
  const bodyMat = new THREE.MeshStandardMaterial({ map: bodyTex, emissive: new THREE.Color('#ffffff'), emissiveMap: bodyTex, emissiveIntensity: 0.8 });
  const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(W, 40, D), bodyMat);
  bodyMesh.position.y = -20.9;
  group.add(bodyMesh);

  // the city below
  const city = new THREE.Group();
  group.add(city);
  const cityTex = windowsTexture(0.35);
  const cityMat = new THREE.MeshStandardMaterial({ map: cityTex, emissive: new THREE.Color('#ffffff'), emissiveMap: cityTex, emissiveIntensity: 0.9 });
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 18 + Math.random() * 40;
    const w = 3 + Math.random() * 5;
    const h = 20 + Math.random() * 30;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), cityMat);
    m.position.set(Math.cos(a) * r, -h / 2 - 2 - Math.random() * 14, Math.sin(a) * r);
    city.add(m);
  }

  const hemi = new THREE.HemisphereLight('#6a7fc0', '#1a1420', 0.9);
  group.add(hemi);
  const key = new THREE.DirectionalLight('#b9c8ff', 0.9);
  key.position.set(8, 14, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
  group.add(key);

  // stars
  {
    const n = 600;
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 40 + Math.random() * 40;
      p[i * 3] = Math.cos(a) * r - 25;
      p[i * 3 + 1] = 5 + Math.random() * 45;
      p[i * 3 + 2] = Math.sin(a) * r - 25;
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    group.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 0.14 })));
  }
  sphere(group, 2.4, new THREE.MeshBasicMaterial({ color: '#f1f3ff', toneMapped: false }), -30, 18, -34, { detail: 2, cast: false });

  // HVAC units, water tank, masts
  box(group, 2.2, 1.2, 1.6, '#8a918d', -5.6, 0, 5.2, { metalness: 0.5 });
  cyl(group, 0.5, 0.5, 0.1, '#333', -5.6, 1.2, 5.2, { seg: 12 });
  const fan = box(group, 0.9, 0.04, 0.12, '#222', -5.6, 1.32, 5.2);
  box(group, 2.2, 1.2, 1.6, '#8a918d', -5.6, 0, 3.2, { metalness: 0.5 });
  const tank = new THREE.Group();
  tank.position.set(-5.4, 0, -5.4);
  group.add(tank);
  [-0.8, 0.8].forEach((x) => [-0.8, 0.8].forEach((z) => box(tank, 0.12, 2, 0.12, '#3a2a20', x, 0, z)));
  cyl(tank, 1.2, 1.2, 2.0, C.wood, 0, 2, 0, { seg: 14 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.8, 14), ownMat('#3a2a20'));
  cone.position.set(0, 4.4, 0);
  tank.add(cone);
  const masts: THREE.Mesh[] = [];
  [
    [6.6, -6.6],
    [-6.6, 6.6],
  ].forEach(([x, z]) => {
    cyl(group, 0.05, 0.08, 5, '#444', x, 0, z, { seg: 6 });
    masts.push(sphere(group, 0.12, ownMat('#ff2a1a', { emissive: '#ff2a1a', emissiveIntensity: 3 }), x, 5.05, z));
  });

  // lift kiosk
  box(group, 3.2, 4.0, 1.4, '#8a918d', 3.6, 0, -6.6);
  box(group, 3.4, 0.2, 1.6, C.ink, 3.6, 4.0, -6.6);
  const lift = liftDoor(group, 3.6, -5.9, FLOOR_NO.roof);

  // the dish
  const dishG = new THREE.Group();
  dishG.position.set(0.6, 0, 0.4);
  group.add(dishG);
  cyl(dishG, 1.1, 1.3, 0.4, '#4a524e', 0, 0, 0, { seg: 10 });
  cyl(dishG, 0.2, 0.25, 1.6, '#6f7772', 0, 0.4, 0, { seg: 8, metalness: 0.6 });
  const yoke = new THREE.Group();
  yoke.position.y = 2.0;
  dishG.add(yoke);
  const tilt = new THREE.Group();
  yoke.add(tilt);
  const dishMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.8, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.32),
    ownMat('#e6ebe8', { metalness: 0.4, roughness: 0.35, side: THREE.DoubleSide }),
  );
  dishMesh.rotation.x = Math.PI;
  dishMesh.position.y = 1.7;
  tilt.add(dishMesh);
  const feed = cyl(tilt, 0.03, 0.03, 1.3, '#444', 0, 0.2, 0, { seg: 4 });
  void feed;
  const emitter = sphere(tilt, 0.14, ownMat('#7dffc8', { emissive: '#7dffc8', emissiveIntensity: 0.2 }), 0, 1.5, 0);
  tilt.rotation.x = 1.1; // slumped, pointing at the floor
  // sockets for the parts
  const sockets: THREE.Mesh[] = [];
  const socketPos = [
    [-0.9, 0.42, 0.7],
    [0.9, 0.42, 0.7],
    [-0.9, 0.42, -0.7],
    [0.9, 0.42, -0.7],
  ];
  socketPos.forEach(([x, y, z]) => {
    const s = sphere(dishG, 0.16, ownMat('#ff6a3d', { emissive: '#ff6a3d', emissiveIntensity: 1.5 }), x, y, z);
    sockets.push(s);
  });
  const dishLabel = label('BROKEN TRANSMITTER', { size: 0.28, bg: '#2a0f0b', color: '#ff8a64', tracking: 0.2 });
  dishLabel.position.set(0, 4.6, 0);
  dishG.add(dishLabel);

  // beam + sky message
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 1.6, 40, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: '#7dffc8', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }),
  );
  beam.position.y = 20;
  tilt.add(beam);
  const sky = label('WHAT SHOULD WE BUILD NEXT?', { size: 1.4, bg: null, color: '#f7f7ef', serif: true, weight: 400, tracking: 0.0 });
  sky.position.set(-3, 9, -3);
  (sky.material as THREE.SpriteMaterial).opacity = 0;
  group.add(sky);

  // exit / helipad
  const pad = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24), ownMat('#3a403c'));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(5.2, 0.02, 4.6);
  group.add(pad);
  const padRing = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.5, 32), new THREE.MeshBasicMaterial({ color: C.accent, toneMapped: false }));
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.set(5.2, 0.03, 4.6);
  group.add(padRing);
  const padLabel = label('EXIT ↑ END THE TOUR', { size: 0.26, bg: C.accent, color: '#fff', tracking: 0.15 });
  padLabel.position.set(5.2, 1.6, 4.6);
  group.add(padLabel);

  const bursts = new Bursts(group);
  let activated = store.get().progress.dishFixed;
  let actT = activated ? 10 : 0;

  const onDish = () => {
    activated = true;
    actT = 0;
    audio.sfx('boom');
    audio.sfx('success');
    store.ui({ shake: 0.3 });
    setTimeout(() => store.ui({ shake: 0 }), 900);
    bursts.emit(new THREE.Vector3(0.6, 2.5, 0.4), 60, { color: '#7dffc8', size: 0.08, speed: 4, emissive: true, grav: 3, life: 1.6 });
    setTimeout(() => store.open({ kind: 'contact' }), 3200);
  };

  const room: Room = {
    id: 'roof',
    floorLabel: FLOOR_NO.roof,
    group,
    bounds: { minX: -W / 2 + 0.4, maxX: W / 2 - 0.4, minZ: -D / 2 + 0.4, maxZ: D / 2 - 0.4 },
    colliders: [
      { x: 0.6, z: 0.4, w: 2.6, d: 2.6 },
      { x: -5.6, z: 4.2, w: 2.3, d: 3.8 },
      { x: -5.4, z: -5.4, w: 2.0, d: 2.0 },
      { x: 3.6, z: -6.6, w: 3.2, d: 1.4 },
    ],
    interactables: [
      {
        id: 'lift',
        pos: new THREE.Vector3(3.6, 0, -5.1),
        height: 3.7,
        label: 'Call the lift',
        action: () => store.open({ kind: 'lift' }),
      },
      {
        id: 'dish',
        pos: new THREE.Vector3(0.6, 0, 2.2),
        height: 4.2,
        radius: 2.2,
        label: () => (activated ? 'Transmit a message' : 'Repair the satellite dish'),
        action: () => {
          audio.sfx('open');
          store.open({ kind: activated ? 'contact' : 'dish' });
        },
      },
      {
        id: 'exit',
        pos: new THREE.Vector3(5.2, 0, 4.6),
        height: 2,
        label: 'End the Grand Tour (roll credits)',
        action: () => engine.goTo('finale'),
      },
    ],
    spawn: { x: 3.6, z: -4.4 },
    bg: '#0a1024',
    fog: { color: '#0a1024', near: 60, far: 140 },
    zoom: 7.4,
    ambience: ['wind'],
    enter() {
      window.addEventListener('tb:dish', onDish);
    },
    exit() {
      window.removeEventListener('tb:dish', onDish);
    },
    update(dt, t) {
      fan.rotation.y = t * 8;
      masts.forEach((m, i) => (m.visible = Math.floor(t * 1.2 + i * 0.5) % 2 === 0));
      city.rotation.y = t * 0.004;
      const parts = store.get().progress.parts;
      const order = ['cable', 'whisk', 'circuit', 'shell'] as const;
      sockets.forEach((s, i) => {
        const filled = activated || parts.includes(order[i]);
        const m = s.material as THREE.MeshStandardMaterial;
        m.color.set(filled && activated ? '#7dffc8' : '#ff6a3d');
        m.emissive.set(filled && activated ? '#7dffc8' : '#ff6a3d');
        m.emissiveIntensity = 1 + Math.sin(t * 4 + i) * 0.6;
      });
      if (activated) {
        actT += dt;
        const k = Math.min(1, actT / 2.5);
        const ease = 1 - Math.pow(1 - k, 3);
        tilt.rotation.x = 1.1 * (1 - ease) - 0.55 * ease;
        yoke.rotation.y = ease * 0.8 + Math.sin(t * 0.3) * 0.05 * ease;
        (beam.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (k - 0.6) * 1.2) * (0.35 + Math.sin(t * 6) * 0.05);
        (emitter.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.2 + ease * 4;
        (sky.material as THREE.SpriteMaterial).opacity = Math.max(0, Math.min(1, (actT - 1.5) / 1.5));
        sky.position.y = 9 + Math.sin(t * 0.8) * 0.2;
        dishLabel.visible = false;
      } else {
        tilt.rotation.x = 1.1 + Math.sin(t * 7) * 0.01;
        if (Math.random() < dt * 2) bursts.emit(new THREE.Vector3(0.6, 2.2, 0.8), 4, { color: '#ffd27a', size: 0.035, speed: 2, emissive: true, grav: 8, life: 0.4 });
      }
      padRing.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
      lift.button.scale.setScalar(1 + Math.sin(t * 3) * 0.15);
      bursts.update(dt);
    },
  };
  return room;
}
