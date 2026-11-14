import * as THREE from 'three';
import { store } from '../store';
import type { Engine } from '../engine/Engine';
import type { Room } from '../engine/types';
import { windowsTexture } from './roof';

// The camera pulls out of the building, up through the clouds, until hundreds
// of buildings float over an enormous planet. One window lights up. Yours.
export function finale(engine: Engine): Room {
  const group = new THREE.Group();
  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 2000);

  group.add(new THREE.HemisphereLight('#8aa0ff', '#100810', 0.8));
  const sun = new THREE.DirectionalLight('#ffe2c0', 2.2);
  sun.position.set(-200, 120, 80);
  group.add(sun);

  // planet
  const planetGeo = new THREE.IcosahedronGeometry(260, 5);
  const colors: number[] = [];
  const pos = planetGeo.attributes.position;
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 260;
    const n = Math.sin(pos.getX(i) * 0.03) * Math.cos(pos.getZ(i) * 0.025) + Math.sin(pos.getY(i) * 0.05) * 0.5;
    if (n > 0.35) c.set('#3f6f6a');
    else if (n > 0.1) c.set('#6f8f5a');
    else c.set('#1f3c5e');
    if (Math.abs(y) > 0.985) c.set('#e9ede8');
    colors.push(c.r, c.g, c.b);
  }
  planetGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const planet = new THREE.Mesh(planetGeo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }));
  planet.position.set(0, -330, 0);
  group.add(planet);
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(275, 48, 24),
    new THREE.MeshBasicMaterial({ color: '#dd784b', transparent: true, opacity: 0.12, side: THREE.BackSide, depthWrite: false }),
  );
  atmo.position.copy(planet.position);
  group.add(atmo);

  // hundreds of floating buildings
  const tex = windowsTexture(0.3, '#ffcf8a');
  const bmat = new THREE.MeshStandardMaterial({ map: tex, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.7, roughness: 0.8 });
  const N = 420;
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bmat, N);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 30 + Math.pow(Math.random(), 0.7) * 220;
    p.set(Math.cos(a) * r, -40 + Math.random() * 50 - r * 0.15, Math.sin(a) * r);
    const w = 3 + Math.random() * 4;
    s.set(w, 8 + Math.random() * 18, w);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * Math.PI);
    m.compose(p, q, s);
    inst.setMatrixAt(i, m);
  }
  group.add(inst);

  // yours
  const yours = new THREE.Group();
  yours.position.set(0, 0, 0);
  group.add(yours);
  const ytex = windowsTexture(0.15, '#ffcf8a');
  const ymat = new THREE.MeshStandardMaterial({ map: ytex, emissive: new THREE.Color('#ffffff'), emissiveMap: ytex, emissiveIntensity: 0.5 });
  const ybody = new THREE.Mesh(new THREE.BoxGeometry(5, 18, 5), ymat);
  ybody.position.y = -9;
  yours.add(ybody);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ color: '#000000', toneMapped: false }));
  win.position.set(0.6, -3.6, 2.51);
  yours.add(win);
  const winLight = new THREE.PointLight('#ff9a5c', 0, 12, 1.5);
  winLight.position.set(0.6, -3.6, 4);
  yours.add(winLight);

  // clouds
  const clouds: THREE.Mesh[] = [];
  const cmat = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, flatShading: true, depthWrite: false });
  for (let i = 0; i < 60; i++) {
    const cl = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + Math.random() * 6, 0), cmat);
    const a = Math.random() * Math.PI * 2;
    const r = 8 + Math.random() * 90;
    cl.position.set(Math.cos(a) * r, 6 + Math.random() * 30, Math.sin(a) * r);
    cl.scale.y = 0.4;
    group.add(cl);
    clouds.push(cl);
  }

  const stars = new THREE.BufferGeometry();
  const sp = new Float32Array(2000 * 3);
  for (let i = 0; i < 2000; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(900);
    if (v.y < -100) v.y = -v.y;
    sp.set([v.x, v.y, v.z], i * 3);
  }
  stars.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  group.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: '#ffffff', size: 1.4, sizeAttenuation: true })));

  let t0 = 0;
  let rolled = false;
  const room: Room = {
    id: 'finale',
    floorLabel: '∞',
    group,
    bounds: { minX: -1, maxX: 1, minZ: -1, maxZ: 1 },
    colliders: [],
    interactables: [],
    spawn: { x: 0, z: 0 },
    bg: '#050814',
    fog: { color: '#050814', near: 300, far: 1400 },
    camera: cam,
    hidePlayer: true,
    noInput: true,
    exposure: 1.0,
    enter() {
      t0 = performance.now();
      rolled = false;
      store.ui({ banner: null });
    },
    update(dt, t) {
      const k = Math.min(1, (performance.now() - t0) / 14000);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      // from the window, up through the clouds, out to orbit
      const dist = 9 + e * 520;
      const height = 0 + e * 300;
      const ang = 0.6 + e * 0.9;
      cam.position.set(Math.sin(ang) * dist, height - 3, Math.cos(ang) * dist);
      cam.lookAt(new THREE.Vector3(0, -3.6 - e * 60, 0));
      clouds.forEach((cl, i) => (cl.position.x += Math.sin(i) * dt * 0.6));
      planet.rotation.y = t * 0.01;
      inst.rotation.y = t * 0.006;
      // one window lights up
      const lit = Math.max(0, Math.min(1, ((performance.now() - t0) / 1000 - 4) / 2));
      (win.material as THREE.MeshBasicMaterial).color.setRGB(lit * 2.2, lit * 1.1, lit * 0.5);
      winLight.intensity = lit * 30;
      win.scale.setScalar(1 + e * 14);
      if (!rolled && performance.now() - t0 > 9000) {
        rolled = true;
        store.ui({ credits: true });
        store.achieve('credits');
      }
    },
  };
  return room;
}
