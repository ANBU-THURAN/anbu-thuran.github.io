import * as THREE from 'three';
import { audio } from '../audio';
import { FLOOR_NO, hasPart, store } from '../store';
import { box, Bursts, C, canvasPanel, cyl, label, liftDoor, mat, ownMat, pickupGlow, plant, rug, shell, sphere } from '../engine/build';
import type { Engine } from '../engine/Engine';
import type { Room } from '../engine/types';

const JAR_COLORS = ['#dd784b', '#c9a227', '#3f6f6a', '#8f3f4f', '#5b6f8f', '#7a9a5c', '#b65631', '#e8c9a0'];

export function kitchen(engine: Engine): Room {
  const group = new THREE.Group();
  const W = 14;
  const D = 12;
  shell(group, { w: W, d: D, floor: '#efe2cc', floor2: '#dfcaa8', wall: '#e9dcc3', wallTrim: '#8a5a3b', tile: 0.8, wallH: 4.2 });

  // backsplash tiles
  const splash = canvasPanel(10, 1.1, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#f7f3ea';
    ctx.fillRect(0, 0, w, h);
    const s = h / 4;
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < w / s; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#e6efe9' : '#f7f3ea';
        ctx.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
      }
  });
  splash.mesh.position.set(-1, 1.5, -D / 2 + 0.02);
  group.add(splash.mesh);

  const hemi = new THREE.HemisphereLight('#fff1dc', '#6b4a33', 1.0);
  group.add(hemi);
  const key = new THREE.DirectionalLight('#ffe2b8', 1.4);
  key.position.set(7, 14, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
  group.add(key);

  // counters along the back-right wall
  const cz = -D / 2 + 0.55;
  box(group, 10.5, 0.95, 1.0, C.wood, -1.25, 0, cz);
  box(group, 10.7, 0.08, 1.1, '#f2efe7', -1.25, 0.95, cz);
  for (let i = 0; i < 9; i++) {
    box(group, 1.05, 0.8, 0.02, '#9a6845', -5.9 + i * 1.16, 0.08, cz + 0.51);
    box(group, 0.3, 0.04, 0.03, C.brass, -5.9 + i * 1.16, 0.75, cz + 0.53, { metalness: 0.7 });
  }
  // stove + pot
  const stoveX = -1.5;
  box(group, 1.6, 0.04, 0.9, '#20292b', stoveX, 1.02, cz);
  const burner = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.36, 20), new THREE.MeshBasicMaterial({ color: '#ff6a2a', toneMapped: false }));
  burner.rotation.x = -Math.PI / 2;
  burner.position.set(stoveX, 1.07, cz);
  group.add(burner);
  const pot = new THREE.Group();
  pot.position.set(stoveX, 1.08, cz);
  group.add(pot);
  cyl(pot, 0.5, 0.42, 0.62, '#9aa5a3', 0, 0, 0, { seg: 18, metalness: 0.7, roughness: 0.3 });
  const soupMat = ownMat('#e8913f', { emissive: '#dd784b', emissiveIntensity: 0.5 });
  const soup = cyl(pot, 0.46, 0.46, 0.03, soupMat, 0, 0.55, 0, { seg: 18 });
  box(pot, 0.36, 0.06, 0.08, C.ink, 0.62, 0.48, 0);
  box(pot, 0.36, 0.06, 0.08, C.ink, -0.62, 0.48, 0);
  const potLight = new THREE.PointLight('#ff8a3a', 4, 4, 1.6);
  potLight.position.set(stoveX, 1.3, cz + 0.4);
  group.add(potLight);
  // hood
  box(group, 1.8, 0.5, 1.0, '#c7ccc9', stoveX, 3.1, cz - 0.05, { metalness: 0.5, roughness: 0.4 });
  box(group, 0.5, 0.8, 0.5, '#c7ccc9', stoveX, 3.6, cz - 0.25, { metalness: 0.5, roughness: 0.4 });
  const potLabel = label('THE POT', { size: 0.28, bg: C.accent, color: '#fff', tracking: 0.25 });
  potLabel.position.set(stoveX, 2.4, cz);
  group.add(potLabel);

  // wall shelves with jars (ingredients)
  const shelf = (x: number, y: number, z: number, len: number, alongX: boolean) => {
    box(group, alongX ? len : 0.4, 0.06, alongX ? 0.4 : len, C.wood, x, y, z);
    const n = Math.floor(len / 0.34);
    for (let i = 0; i < n; i++) {
      const off = -len / 2 + 0.2 + i * 0.34;
      const h = 0.25 + ((i * 7) % 4) * 0.06;
      const jx = alongX ? x + off : x;
      const jz = alongX ? z : z + off;
      cyl(group, 0.12, 0.12, h, mat(JAR_COLORS[(i * 3 + Math.round(y * 5)) % JAR_COLORS.length], { opacity: 0.85, roughness: 0.3 }), jx, y + 0.06, jz, { seg: 10 });
      cyl(group, 0.13, 0.13, 0.05, '#3b2a20', jx, y + 0.06 + h, jz, { seg: 10 });
    }
  };
  shelf(-4.4, 2.0, -D / 2 + 0.22, 3.2, true);
  shelf(-4.4, 2.7, -D / 2 + 0.22, 3.2, true);
  shelf(2.2, 2.0, -D / 2 + 0.22, 2.6, true);
  shelf(-W / 2 + 0.22, 1.7, 1.2, 3.4, false);
  shelf(-W / 2 + 0.22, 2.4, 1.2, 3.4, false);
  shelf(-W / 2 + 0.22, 3.1, 1.2, 3.4, false);
  const pantry = label('PANTRY · SKILLS', { size: 0.26, bg: C.ink, color: '#ffd29a', tracking: 0.2 });
  pantry.position.set(-W / 2 + 0.4, 3.75, 1.2);
  group.add(pantry);

  // fridge
  const fridge = new THREE.Group();
  fridge.position.set(-W / 2 + 0.6, 0, -3.4);
  group.add(fridge);
  box(fridge, 1.1, 2.9, 1.1, '#cfe3dc', 0, 0, 0, { roughness: 0.4 });
  box(fridge, 0.02, 1.2, 1.0, '#a8c2b9', 0.56, 1.65, 0);
  box(fridge, 0.06, 0.6, 0.06, '#7f948d', 0.6, 1.8, 0.35);
  box(fridge, 0.06, 0.5, 0.06, '#7f948d', 0.6, 0.9, 0.35);
  // fridge magnets
  ['#dd784b', '#c9a227', '#3f6f6a'].forEach((c, i) => box(fridge, 0.03, 0.16, 0.16, c, 0.57, 2.2 + i * 0.12, -0.3 + i * 0.2));

  // island with recipe book
  const island = new THREE.Group();
  island.position.set(1.4, 0, 0.6);
  group.add(island);
  box(island, 3.2, 0.95, 1.4, '#3f6f6a', 0, 0, 0);
  box(island, 3.4, 0.08, 1.6, '#f2efe7', 0, 0.95, 0);
  const book = new THREE.Group();
  book.position.set(-0.7, 1.04, 0);
  book.rotation.y = 0.2;
  island.add(book);
  box(book, 0.5, 0.05, 0.7, '#7b2f2f', -0.26, 0, 0, { ry: 0.08 });
  box(book, 0.5, 0.05, 0.7, '#7b2f2f', 0.26, 0, 0, { ry: -0.08 });
  box(book, 0.46, 0.04, 0.64, C.paper, -0.25, 0.05, 0, { ry: 0.08 });
  box(book, 0.46, 0.04, 0.64, C.paper, 0.25, 0.05, 0, { ry: -0.08 });
  const bookLabel = label('RECIPE BOOK', { size: 0.24, bg: '#7b2f2f', color: '#fff', tracking: 0.2 });
  bookLabel.position.set(-0.7, 1.8, 0);
  island.add(bookLabel);
  box(island, 0.8, 0.05, 0.5, C.woodLight, 0.6, 1.0, 0.1);
  // plate (appears on success)
  const plate = new THREE.Group();
  plate.position.set(0.6, 1.06, 0.1);
  island.add(plate);
  cyl(plate, 0.34, 0.3, 0.04, '#ffffff', 0, 0, 0, { seg: 20 });
  const dish = sphere(plate, 0.2, ownMat('#dd784b', { emissive: '#dd784b', emissiveIntensity: 0.4 }), 0, 0.12, 0, { detail: 1 });
  dish.scale.y = 0.6;
  plate.visible = false;

  // whisk on the island
  const whisk = new THREE.Group();
  whisk.position.set(2.2, 1.0, 0.95);
  group.add(whisk);
  cyl(whisk, 0.03, 0.03, 0.35, C.wood, 0, 0, 0, { seg: 6 }).rotation.z = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 4, 12), mat('#c7ccc9', { metalness: 0.8, roughness: 0.2 }));
    loop.scale.set(1.7, 1, 1);
    loop.position.set(0.32, 0.03, 0);
    loop.rotation.x = (i / 4) * Math.PI;
    whisk.add(loop);
  }
  whisk.rotation.y = 0.5;
  const whiskRing = pickupGlow(group, 2.4, 0, 1.9);

  // drawer with the screwdriver
  const drawer = box(group, 1.05, 0.25, 0.1, '#b07a52', 3.4, 0.62, cz + 0.55);

  // pendant lamps
  [0.4, 2.4].forEach((x) => {
    cyl(group, 0.01, 0.01, 1.2, C.ink, x, 3.0, 0.6, { seg: 4 });
    cyl(group, 0.32, 0.12, 0.3, C.accent, x, 2.75, 0.6, { seg: 12, emissive: '#ffb070', emissiveIntensity: 0.3 });
    const l = new THREE.PointLight('#ffcf8a', 2.5, 5, 1.6);
    l.position.set(x, 2.6, 0.6);
    group.add(l);
  });

  rug(group, 2.6, 1.4, '#b65631', 1.4, 3.4, '#f2e3c7');
  plant(group, 6.2, -5.2, 1, '#3f6f6a');
  plant(group, -6.2, 5.2, 0.9, C.accent);
  // stools
  [0.4, 1.4, 2.4].forEach((x) => {
    cyl(group, 0.04, 0.04, 0.7, C.ink, x, 0, 1.75, { seg: 6 });
    cyl(group, 0.24, 0.24, 0.08, C.accent, x, 0.7, 1.75, { seg: 12 });
  });

  const lift = liftDoor(group, 5.4, -D / 2, FLOOR_NO.kitchen);
  const bursts = new Bursts(group);
  const potTop = new THREE.Vector3(stoveX, 1.75, cz);

  const onEvent = (e: Event) => {
    const d = (e as CustomEvent).detail as { kind: 'fail' | 'success'; color?: string };
    if (d.kind === 'fail') {
      bursts.emit(potTop, 40, { color: '#2b2b2b', size: 0.2, speed: 1.6, up: 1.6, life: 2.2, grow: 1.2, opacity: 0.8 });
      bursts.emit(potTop, 14, { color: '#ff6a2a', size: 0.06, speed: 3, emissive: true, grav: 6, life: 0.7 });
      store.ui({ shake: 0.12 });
      setTimeout(() => store.ui({ shake: 0 }), 400);
    } else {
      bursts.emit(potTop, 50, { color: '#ffd29a', size: 0.06, speed: 3.5, emissive: true, grav: 4, life: 1.4 });
      plate.visible = true;
      (dish.material as THREE.MeshStandardMaterial).color.set(d.color ?? C.accent);
      (dish.material as THREE.MeshStandardMaterial).emissive.set(d.color ?? C.accent);
    }
  };

  let steamT = 0;
  const room: Room = {
    id: 'kitchen',
    floorLabel: FLOOR_NO.kitchen,
    group,
    bounds: { minX: -W / 2 + 0.3, maxX: W / 2 - 0.2, minZ: -D / 2 + 0.3, maxZ: D / 2 - 0.2 },
    colliders: [
      { x: -1.25, z: cz, w: 10.7, d: 1.1 },
      { x: -W / 2 + 0.6, z: -3.4, w: 1.2, d: 1.2 },
      { x: 1.4, z: 0.6, w: 3.4, d: 1.6 },
      { x: 6.2, z: -5.2, w: 0.8, d: 0.8 },
      { x: -6.2, z: 5.2, w: 0.8, d: 0.8 },
      { x: -W / 2 + 0.25, z: 1.2, w: 0.5, d: 3.4 },
    ],
    interactables: [
      {
        id: 'lift',
        pos: new THREE.Vector3(5.4, 0, -5.1),
        height: 3.7,
        label: 'Call the lift',
        action: () => store.open({ kind: 'lift' }),
      },
      {
        id: 'pot',
        pos: new THREE.Vector3(stoveX, 0, cz + 1.1),
        height: 2.9,
        label: 'Cook something (open the pantry)',
        action: () => {
          audio.sfx('open');
          store.open({ kind: 'kitchen' });
        },
      },
      {
        id: 'book',
        pos: new THREE.Vector3(0.7, 0, 1.8),
        height: 2.4,
        label: 'Read the recipe book',
        action: () => {
          audio.sfx('open');
          store.open({ kind: 'kitchen' });
        },
      },
      {
        id: 'whisk',
        pos: new THREE.Vector3(2.4, 0, 1.9),
        height: 1.6,
        label: 'Pocket the whisk',
        enabled: () => !hasPart('whisk'),
        action: () => {
          store.addPart('whisk');
          audio.sfx('pickup');
          store.toast('Picked up: a whisk', 'Surely this will be useful for something technical.', '🥄');
        },
      },
      {
        id: 'drawer',
        pos: new THREE.Vector3(3.4, 0, cz + 1.1),
        height: 1.4,
        label: () => (store.get().progress.tools.includes('screwdriver') ? 'An empty drawer' : 'Open the drawer'),
        action: () => {
          if (store.get().progress.tools.includes('screwdriver')) {
            store.toast('Just crumbs and a rubber band.', undefined, '🗄');
            return;
          }
          store.addTool('screwdriver');
          audio.sfx('pickup');
          drawer.position.z += 0.35;
          store.toast('Found: a screwdriver', 'Something upstairs looked broken.', '🪛');
        },
      },
      {
        id: 'fridge',
        pos: new THREE.Vector3(-W / 2 + 1.7, 0, -3.4),
        height: 3.2,
        label: 'Open the fridge',
        action: () =>
          store.open({
            kind: 'message',
            title: 'The fridge hums.',
            body: 'Inside: a jar labelled “Java (since forever)”, a carton of Spring Boot, a suspicious amount of Elastic Search, and a sticky note: “Agents need structure, not just prompts.”\n\nThe real ingredients are in the pantry by the pot.',
          }),
      },
    ],
    spawn: { x: 4.6, z: -3.8 },
    bg: '#1b1410',
    zoom: 6.6,
    exposure: 1.0,
    enter() {
      window.addEventListener('tb:kitchen', onEvent);
      if (store.get().ui.started) audio.loop('hum');
    },
    exit() {
      window.removeEventListener('tb:kitchen', onEvent);
      audio.stop('hum');
    },
    update(dt, t) {
      steamT -= dt;
      if (steamT < 0) {
        steamT = 0.18;
        bursts.emit(potTop, 1, { color: '#ffffff', size: 0.1, speed: 0.3, up: 0.8, life: 1.8, grow: 0.8, opacity: 0.35 });
      }
      soup.position.y = 0.55 + Math.sin(t * 3) * 0.015;
      soupMat.emissiveIntensity = 0.4 + Math.sin(t * 5) * 0.15;
      potLight.intensity = 3.5 + Math.sin(t * 13) * 0.6;
      (burner.material as THREE.MeshBasicMaterial).color.setHSL(0.05, 1, 0.5 + Math.sin(t * 9) * 0.05);
      whisk.visible = !hasPart('whisk');
      whiskRing.visible = whisk.visible;
      whiskRing.scale.setScalar(1 + Math.sin(t * 3) * 0.1);
      plate.rotation.y = t * 0.5;
      lift.button.scale.setScalar(1 + Math.sin(t * 3) * 0.15);
      bursts.update(dt);
    },
  };
  return room;
}
