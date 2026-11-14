import * as THREE from 'three';
import { audio } from '../audio';
import { store } from '../store';
import { box, Bursts, C, canvasPanel, cyl, label, lamp, liftDoor, mat, plant, rug, shell, sphere } from '../engine/build';
import type { Engine } from '../engine/Engine';
import type { Room } from '../engine/types';

export function rainWindow(parent: THREE.Object3D, w: number, h: number, o: { night?: boolean } = {}) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grd = ctx.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, o.night === false ? '#7aa3b5' : '#0f2230');
  grd.addColorStop(1, o.night === false ? '#b9cfd6' : '#1f3c4e');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 128, 256);
  // distant city lights
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(255,${180 + Math.random() * 60},120,${0.25 + Math.random() * 0.4})`;
    ctx.fillRect(Math.random() * 128, 140 + Math.random() * 116, 2, 2);
  }
  ctx.strokeStyle = 'rgba(200,225,255,0.45)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 2, y + 10 + Math.random() * 14);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(w / 2, 1);
  const m = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: new THREE.Color(0.75, 0.8, 0.9) });
  const g = new THREE.Group();
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  pane.position.y = h / 2;
  g.add(pane);
  // frame
  const f = mat(C.ink);
  const bar = (bw: number, bh: number, x: number, y: number) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.1), f);
    b.position.set(x, y, 0.03);
    g.add(b);
  };
  bar(w + 0.16, 0.12, 0, 0);
  bar(w + 0.16, 0.12, 0, h);
  bar(0.12, h, -w / 2, h / 2);
  bar(0.12, h, w / 2, h / 2);
  for (let i = 1; i < Math.round(w / 1.2); i++) bar(0.06, h, -w / 2 + (i * w) / Math.round(w / 1.2), h / 2);
  bar(w, 0.06, 0, h * 0.62);
  parent.add(g);
  return { group: g, tex, mat: m };
}

export function lobby(engine: Engine): Room {
  const group = new THREE.Group();
  const W = 18;
  const D = 14;
  shell(group, { w: W, d: D, floor: '#e7e2d6', floor2: '#d8d1c1', wall: '#2f4a4c', wallTrim: C.ink, tile: 1, wallH: 4.6 });

  // wainscot on walls
  box(group, 0.05, 1.3, D, '#3e5c5d', -W / 2 + 0.02, 0, 0, { cast: false });
  box(group, W, 1.3, 0.05, '#3e5c5d', 0, 0, -D / 2 + 0.02, { cast: false });
  box(group, 0.08, 0.06, D, C.brass, -W / 2 + 0.04, 1.3, 0, { cast: false, metalness: 0.6 });
  box(group, W, 0.06, 0.08, C.brass, 0, 1.3, -D / 2 + 0.04, { cast: false, metalness: 0.6 });

  // lights
  const hemi = new THREE.HemisphereLight('#9fb8c8', '#3a2c22', 0.9);
  group.add(hemi);
  const moon = new THREE.DirectionalLight('#b9d0ff', 1.2);
  moon.position.set(7, 15, 9);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 40 });
  moon.shadow.bias = -0.0006;
  group.add(moon);
  const warm = new THREE.PointLight('#ffb070', 14, 12, 1.4);
  warm.position.set(-4, 3.2, -4);
  group.add(warm);

  // windows with rain
  const windows = [
    rainWindow(group, 5.6, 2.9),
    rainWindow(group, 2.6, 2.9),
    rainWindow(group, 4, 2.9),
  ];
  windows[0].group.position.set(-5.2, 1.35, -D / 2 + 0.03);
  windows[1].group.position.set(7.1, 1.35, -D / 2 + 0.03);
  windows[2].group.position.set(-W / 2 + 0.03, 1.35, 4.2);
  windows[2].group.rotation.y = Math.PI / 2;

  // Big wall sign
  const sign = label('THE GRAND TOUR', { size: 0.5, bg: null, color: '#f7f7ef', serif: true, weight: 400, tracking: 0.04 });
  sign.position.set(-0.3, 3.35, -D / 2 + 0.4);
  group.add(sign);

  // lift
  const lift = liftDoor(group, 3, -D / 2, 'L');

  // reception desk
  const desk = new THREE.Group();
  desk.position.set(-4.2, 0, -4.6);
  group.add(desk);
  box(desk, 4.4, 1.1, 1.1, C.wood, 0, 0, 0);
  box(desk, 4.6, 0.1, 1.3, C.ink, 0, 1.1, 0);
  box(desk, 4.42, 0.12, 0.02, C.brass, 0, 0.75, 0.56, { metalness: 0.6 });
  box(desk, 1.1, 1.1, 2.2, C.wood, 2.2, 0, 0.55);
  box(desk, 1.3, 0.1, 2.4, C.ink, 2.2, 1.1, 0.55);
  const deskLabel = label('RECEPTION', { size: 0.26, bg: null, color: C.brass, tracking: 0.3 });
  deskLabel.position.set(0, 0.45, 0.62);
  desk.add(deskLabel);
  // guestbook
  const book = new THREE.Group();
  book.position.set(1.3, 1.2, 0.15);
  book.rotation.y = -0.3;
  desk.add(book);
  box(book, 0.7, 0.06, 0.5, '#7b2f2f', 0, 0, 0);
  box(book, 0.66, 0.03, 0.46, C.paper, 0, 0.06, 0);
  cyl(book, 0.015, 0.015, 0.4, C.ink, 0.3, 0.07, 0.15, { seg: 6 }).rotation.z = 1.3;
  // desk bell + lamp glow
  sphere(desk, 0.12, C.brass, -1.4, 1.2, 0.2, { metalness: 0.8, roughness: 0.2 });
  // monitor on desk (back to camera)
  box(desk, 0.8, 0.5, 0.06, C.ink, -0.6, 1.3, -0.1);

  // Robot concierge
  const robot = new THREE.Group();
  robot.position.set(-4.4, 0, -5.9);
  group.add(robot);
  cyl(robot, 0.35, 0.45, 1.0, '#c8cfcb', 0, 0, 0, { metalness: 0.4, roughness: 0.4 });
  box(robot, 0.7, 0.55, 0.5, '#d9dfdc', 0, 1.0, 0, { metalness: 0.3, roughness: 0.4 });
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0);
  robot.add(head);
  box(head, 0.8, 0.6, 0.6, '#e6ebe8', 0, 0, 0, { metalness: 0.3, roughness: 0.35 });
  const face = canvasPanel(0.66, 0.44, 256, () => undefined, { emissive: true });
  face.mesh.position.set(0, 0.3, 0.305);
  head.add(face.mesh);
  const drawFace = (blink: boolean, happy = false) =>
    face.redraw((ctx, w, h) => {
      ctx.fillStyle = '#0c1416';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#7dffc8';
      if (blink) {
        ctx.fillRect(w * 0.24, h * 0.5, w * 0.16, h * 0.05);
        ctx.fillRect(w * 0.6, h * 0.5, w * 0.16, h * 0.05);
      } else {
        ctx.beginPath();
        ctx.arc(w * 0.32, h * 0.48, h * 0.13, 0, Math.PI * 2);
        ctx.arc(w * 0.68, h * 0.48, h * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#7dffc8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      if (happy) ctx.arc(w * 0.5, h * 0.66, w * 0.1, 0.15 * Math.PI, 0.85 * Math.PI);
      else {
        ctx.moveTo(w * 0.42, h * 0.8);
        ctx.lineTo(w * 0.58, h * 0.8);
      }
      ctx.stroke();
    });
  drawFace(false);
  // glasses
  const gl = mat(C.ink);
  [-0.17, 0.17].forEach((x) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 6, 18), gl);
    ring.position.set(x, 0.31, 0.33);
    head.add(ring);
  });
  box(head, 0.12, 0.025, 0.02, C.ink, 0, 0.32, 0.33);
  // antenna
  cyl(head, 0.015, 0.015, 0.3, C.ink, 0, 0.6, 0);
  const bulb = sphere(head, 0.06, C.accent, 0, 0.92, 0, { emissive: C.accent, emissiveIntensity: 3 });
  // arms
  box(robot, 0.14, 0.5, 0.14, '#c8cfcb', -0.45, 0.8, 0.05);
  box(robot, 0.14, 0.5, 0.14, '#c8cfcb', 0.45, 0.8, 0.05);
  const nameTag = label('CONCIERGE', { size: 0.22, bg: C.accent, color: '#fff', tracking: 0.2 });
  nameTag.position.set(0, 1.25, 0.3);
  robot.add(nameTag);

  // mailboxes on left wall
  const mb = new THREE.Group();
  mb.position.set(-W / 2 + 0.25, 1.0, 0.6);
  group.add(mb);
  box(mb, 0.45, 1.6, 2.4, C.brass, 0, 0, 0, { metalness: 0.55, roughness: 0.35 });
  const flags: THREE.Mesh[] = [];
  const posts = engine.data.posts.slice(0, 6);
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 3; c++) {
      const i = r * 3 + c;
      const z = -0.8 + c * 0.8;
      const y = 0.95 - r * 0.72;
      box(mb, 0.06, 0.55, 0.65, '#a98720', 0.24, y - 0.27, z, { metalness: 0.6, roughness: 0.3 });
      box(mb, 0.04, 0.04, 0.3, C.ink, 0.28, y - 0.08, z);
      if (i < posts.length) {
        const fl = box(mb, 0.04, 0.3, 0.06, C.accent, 0.3, y - 0.2, z + 0.3, { emissive: C.accent, emissiveIntensity: 0.6 });
        flags.push(fl);
      }
    }
  const mbLabel = label('MAIL', { size: 0.3, bg: C.ink, color: C.brass, tracking: 0.3 });
  mbLabel.position.set(0.3, 1.95, 0);
  mb.add(mbLabel);

  // noticeboard
  const nb = canvasPanel(2.2, 1.4, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b48a5a';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 800; i++) {
      ctx.fillStyle = `rgba(80,50,20,${Math.random() * 0.25})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
    }
    const notes = [
      ['#fcfcf9', 'THIS WEEK', 0.08, 0.12],
      ['#ffd27a', 'git log', 0.52, 0.1],
      ['#cfe8d8', 'commits', 0.18, 0.56],
      ['#f9c3a9', 'live from GitHub', 0.55, 0.55],
    ] as const;
    notes.forEach(([col, t, x, y], i) => {
      ctx.save();
      ctx.translate(x * w, y * h);
      ctx.rotate((i % 2 ? 1 : -1) * 0.05);
      ctx.fillStyle = col;
      ctx.fillRect(0, 0, w * 0.38, h * 0.34);
      ctx.fillStyle = '#1d292b';
      ctx.font = `800 ${h * 0.07}px Inter, sans-serif`;
      ctx.fillText(t, w * 0.03, h * 0.11);
      for (let l = 0; l < 3; l++) ctx.fillRect(w * 0.03, h * (0.16 + l * 0.05), w * (0.18 + Math.random() * 0.12), 4);
      ctx.fillStyle = '#c0392b';
      ctx.beginPath();
      ctx.arc(w * 0.19, 6, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  });
  nb.mesh.position.set(-W / 2 + 0.06, 2.4, -2.6);
  nb.mesh.rotation.y = Math.PI / 2;
  group.add(nb.mesh);
  box(group, 0.08, 1.56, 2.36, C.wood, -W / 2 + 0.02, 1.62, -2.6);

  // lounge
  rug(group, 5.2, 3.6, '#b65631', 2.2, 2.6, '#e9d7b8');
  const sofa = new THREE.Group();
  sofa.position.set(2.2, 0, 5.0);
  group.add(sofa);
  box(sofa, 3.4, 0.5, 1.0, '#2f4a4c', 0, 0, 0);
  box(sofa, 3.4, 0.6, 0.3, '#2f4a4c', 0, 0.5, 0.35);
  box(sofa, 0.3, 0.75, 1.0, '#26393b', -1.7, 0, 0);
  box(sofa, 0.3, 0.75, 1.0, '#26393b', 1.7, 0, 0);
  box(sofa, 0.7, 0.4, 0.15, C.accent, -0.8, 0.5, 0.15, { ry: 0.2 });
  box(group, 1.6, 0.42, 0.9, C.wood, 2.2, 0, 2.6);
  box(group, 1.7, 0.06, 1.0, C.ink, 2.2, 0.42, 2.6);
  cyl(group, 0.1, 0.08, 0.22, C.paper, 2.5, 0.48, 2.5, { seg: 10 });
  lamp(group, 4.6, 5.2, '#ffcf8a', 5);
  lamp(group, -7.8, -5.8, '#ffcf8a', 4);
  plant(group, -7.9, 6.0, 1.1, '#2f4a4c');
  plant(group, 8.0, 1.0, 0.9, C.accent);

  // THE plant (waterable)
  const magic = new THREE.Group();
  magic.position.set(6.6, 0, -5.6);
  group.add(magic);
  cyl(magic, 0.42, 0.32, 0.7, '#e8e2d2', 0, 0, 0, { seg: 10 });
  cyl(magic, 0.44, 0.44, 0.06, C.accent, 0, 0.6, 0, { seg: 10 });
  const sprout = new THREE.Group();
  sprout.position.y = 0.66;
  magic.add(sprout);
  const stem = cyl(sprout, 0.05, 0.07, 1, '#4f8a4f', 0, 0, 0, { seg: 6 });
  const leaves: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const l = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 4), mat(i % 2 ? '#5c9a68' : '#3f7a55'));
    l.castShadow = true;
    sprout.add(l);
    leaves.push(l);
  }
  const plantTag = label('THIRSTY', { size: 0.26, bg: '#2f4a4c', color: '#cfe8d8', tracking: 0.25 });
  plantTag.position.set(0, 2.2, 0);
  magic.add(plantTag);
  const hole = box(group, 1.4, 0.05, 1.4, '#0d1517', 6.6, 4.62, -5.6, { cast: false });
  hole.visible = false;
  const bursts = new Bursts(group);

  const layoutPlant = (n: number, grownAll: boolean) => {
    const h = grownAll ? 5.2 : 0.35 + n * 0.32;
    stem.scale.set(1, h, 1);
    leaves.forEach((l, i) => {
      const a = i * 2.4;
      const y = ((i + 1) / leaves.length) * h * 0.92;
      l.position.set(Math.cos(a) * 0.18, y, Math.sin(a) * 0.18);
      l.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9);
      l.visible = y < h;
      l.scale.setScalar(grownAll ? 1.4 : 0.6 + n * 0.12);
    });
    hole.visible = grownAll;
    plantTag.visible = !grownAll;
  };
  layoutPlant(store.get().progress.plantWater, store.get().progress.plantWater >= 5);

  // floor title decal
  const decal = canvasPanel(3.2, 1.0, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(29,41,43,0.0)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f2e3c7';
    ctx.font = `400 ${h * 0.52}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Lobby', w / 2, h * 0.5);
  }, { transparent: true });
  decal.mesh.rotation.x = -Math.PI / 2;
  decal.mesh.rotation.z = Math.PI / 4;
  decal.mesh.position.set(2.2, 0.05, 2.6);
  group.add(decal.mesh);

  let blinkT = 0;
  let flash = 0;
  let nextFlash = 6 + Math.random() * 10;

  const room: Room = {
    id: 'lobby',
    floorLabel: 'L',
    group,
    bounds: { minX: -W / 2 + 0.3, maxX: W / 2 - 0.2, minZ: -D / 2 + 0.3, maxZ: D / 2 - 0.2 },
    colliders: [
      { x: -4.2, z: -4.6, w: 4.6, d: 1.3 },
      { x: -2.0, z: -4.05, w: 1.3, d: 2.4 },
      { x: -4.4, z: -5.9, w: 1, d: 1 },
      { x: -W / 2 + 0.3, z: 0.6, w: 0.7, d: 2.6 },
      { x: 2.2, z: 5.0, w: 3.8, d: 1.2 },
      { x: 2.2, z: 2.6, w: 1.7, d: 1.0 },
      { x: 6.6, z: -5.6, w: 0.9, d: 0.9 },
      { x: 4.6, z: 5.2, w: 0.5, d: 0.5 },
      { x: -7.8, z: -5.8, w: 0.5, d: 0.5 },
      { x: -7.9, z: 6.0, w: 0.8, d: 0.8 },
      { x: 8.0, z: 1.0, w: 0.7, d: 0.7 },
    ],
    interactables: [
      {
        id: 'lift',
        pos: new THREE.Vector3(3, 0, -6.1),
        height: 3.7,
        label: 'Call the lift',
        action: () => {
          audio.sfx('open');
          store.open({ kind: 'lift' });
        },
      },
      {
        id: 'concierge',
        pos: new THREE.Vector3(-4.6, 0, -3.5),
        height: 2.7,
        label: 'Talk to the concierge',
        action: () => {
          audio.sfx('open');
          const n = Object.keys(store.get().progress.stamps).length;
          store.open({
            kind: 'message',
            title: n === 0 ? 'Welcome to The Grand Tour.' : n >= 6 ? 'Every floor is lit.' : 'Back again?',
            body:
              n === 0
                ? "I'm the concierge. Technically I'm Anbu, but pocket-sized and wearing his glasses. Here's your visitor pass. Each floor is a room built from his work, and finishing a room stamps your keycard and unlocks the next floor on the lift.\n\nStart with the Server Room. Production is down. Again.\n\nThe mailboxes hold his articles, the noticeboard shows what he pushed this week, and the plant looks very thirsty.\n\nIn a hurry? Press R at any time for the Recruiter Express. I won't be offended. Much."
                : n >= 6
                  ? 'The roof is open. Something up there is missing a few parts, and you have been collecting them all along.'
                  : `Your keycard has ${n} of 6 stamps. The lift will take you to every floor you've unlocked. If you're stuck, the menu (Esc) has an express pass.`,
          });
          drawFace(false, true);
          setTimeout(() => drawFace(false), 2500);
        },
      },
      {
        id: 'guestbook',
        pos: new THREE.Vector3(-2.2, 0, -3.0),
        height: 1.8,
        label: 'Sign the guestbook',
        action: () => {
          audio.sfx('open');
          store.open({ kind: 'guestbook' });
        },
      },
      {
        id: 'mail',
        pos: new THREE.Vector3(-W / 2 + 1.2, 0, 0.6),
        height: 3.2,
        label: () => `Check the mailboxes (${engine.data.posts.length - store.get().progress.mailsRead.length} unread)`,
        action: () => {
          audio.sfx('open');
          store.open({ kind: 'mail' });
        },
      },
      {
        id: 'notice',
        pos: new THREE.Vector3(-W / 2 + 1.2, 0, -2.6),
        height: 3.4,
        label: 'Read the noticeboard',
        action: () => {
          audio.sfx('open');
          store.open({ kind: 'notice' });
        },
      },
      {
        id: 'plant',
        pos: new THREE.Vector3(6.6, 0, -4.6),
        height: 2.6,
        label: () => {
          const n = store.get().progress.plantWater;
          return n >= 5 ? 'Climb the vine (shortcut to the Rooftop Lab)' : `Water the plant (${n}/5)`;
        },
        action: () => {
          const n = store.get().progress.plantWater;
          if (n >= 5) {
            store.unlock('lab');
            engine.goTo('lab');
            return;
          }
          audio.sfx('water');
          const next = n + 1;
          store.progress({ plantWater: next });
          bursts.emit(new THREE.Vector3(6.6, 1.2, -5.6), 14, { color: '#7cc7ff', size: 0.05, speed: 1.2, up: 1.4, grav: 6, life: 0.8 });
          layoutPlant(next, next >= 5);
          if (next >= 5) {
            audio.sfx('boom');
            store.ui({ shake: 0.25 });
            setTimeout(() => store.ui({ shake: 0 }), 700);
            bursts.emit(new THREE.Vector3(6.6, 4.5, -5.6), 30, { color: '#d8d1c1', size: 0.12, speed: 2.5, grav: 5, life: 1.5 });
            store.unlock('lab');
            store.achieve('plant');
            store.toast('The plant broke through the ceiling', 'A secret shortcut to the Rooftop Lab is open.', '🌱');
          } else {
            store.toast(['Glug.', 'It perks up.', 'A new leaf!', 'It is getting… big.'][n] ?? 'Glug.', undefined, '💧');
          }
        },
      },
    ],
    spawn: { x: 0.5, z: 1.2 },
    bg: '#0f1a1c',
    zoom: 7,
    ambience: ['rain'],
    update(dt, t) {
      windows.forEach((w) => (w.tex.offset.y -= dt * 0.9));
      blinkT -= dt;
      if (blinkT < 0) {
        drawFace(true);
        setTimeout(() => drawFace(false), 140);
        blinkT = 2 + Math.random() * 4;
      }
      bulb.scale.setScalar(1 + Math.sin(t * 4) * 0.2);
      // concierge watches the player
      const p = engine.player.pos;
      const want = Math.atan2(p.x - robot.position.x, p.z - robot.position.z);
      head.rotation.y += (THREE.MathUtils.clamp(want, -1.1, 1.1) - head.rotation.y) * Math.min(1, dt * 4);
      // mailbox flags
      const read = store.get().progress.mailsRead;
      flags.forEach((f, i) => {
        const isRead = read.includes(engine.data.posts[i]?.slug);
        f.rotation.x += ((isRead ? -1.4 : 0) - f.rotation.x) * Math.min(1, dt * 6);
      });
      // plant sway
      sprout.rotation.z = Math.sin(t * 1.3) * 0.04;
      // lightning
      nextFlash -= dt;
      if (nextFlash < 0) {
        flash = 1;
        nextFlash = 8 + Math.random() * 14;
      }
      flash = Math.max(0, flash - dt * 3);
      const f = flash > 0.6 || (flash > 0.2 && flash < 0.35) ? flash : 0;
      hemi.intensity = 0.9 + f * 2.5;
      windows.forEach((w) => w.mat.color.setScalar(0.8 + f * 1.5));
      lift.button.scale.setScalar(1 + Math.sin(t * 3) * 0.15);
      bursts.update(dt);
    },
  };
  return room;
}
