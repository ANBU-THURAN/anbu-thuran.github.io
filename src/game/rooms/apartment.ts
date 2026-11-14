import * as THREE from 'three';
import { audio } from '../audio';
import { FLOOR_NO, store } from '../store';
import { box, C, canvasPanel, cyl, label, lamp, liftDoor, ownMat, plant, rug, shell, sphere } from '../engine/build';
import type { Engine } from '../engine/Engine';
import type { Room } from '../engine/types';
import { skyForHour } from './lab';

export function markApartmentUsed(id: string) {
  const used = store.get().progress.apartmentUsed;
  if (used.includes(id)) return;
  const next = [...used, id];
  store.progress({ apartmentUsed: next });
  if (next.length >= 3) store.stamp('apartment');
}

export function apartment(engine: Engine): Room {
  const group = new THREE.Group();
  const W = 14;
  const D = 12;
  shell(group, { w: W, d: D, floor: '#b98a5e', floor2: '#a97b50', wall: '#efe6d6', wallTrim: '#8a5a3b', tile: 0.7, wallH: 4.2 });
  // accent wall section
  box(group, 0.05, 4.2, 5, '#2f4a4c', -W / 2 + 0.02, 0, 2.6, { cast: false });

  const hour = new Date().getHours();
  const sky = skyForHour(hour);
  const hemi = new THREE.HemisphereLight('#ffe9cc', '#4a3020', 0.75);
  group.add(hemi);
  const key = new THREE.DirectionalLight(sky.night ? '#b9c8ff' : '#fff1d6', sky.night ? 0.5 : 1.2);
  key.position.set(7, 14, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
  group.add(key);

  // big window with a time-of-day skyline
  const win = canvasPanel(4.2, 2.4, 768, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, sky.bg);
    g.addColorStop(1, sky.night ? '#2a3a6a' : '#ffe2c0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    if (sky.night)
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = `rgba(255,255,255,${Math.random()})`;
        ctx.fillRect(Math.random() * w, Math.random() * h * 0.5, 2, 2);
      }
    ctx.fillStyle = sky.night ? '#f1f3ff' : '#fff6d6';
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.22, h * 0.08, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 18; i++) {
      const bw = w * (0.04 + Math.random() * 0.06);
      const bh = h * (0.25 + Math.random() * 0.45);
      const x = (i / 18) * w + Math.random() * 10;
      ctx.fillStyle = sky.night ? '#141a2e' : '#7c8a96';
      ctx.fillRect(x, h - bh, bw, bh);
      for (let k = 0; k < 14; k++) {
        ctx.fillStyle = sky.night ? (Math.random() < 0.5 ? '#ffd27a' : '#1d2440') : 'rgba(255,255,255,0.35)';
        ctx.fillRect(x + 4 + (k % 3) * (bw / 3.2), h - bh + 8 + Math.floor(k / 3) * 14, 5, 7);
      }
    }
  }, { emissive: true });
  win.mesh.position.set(1.5, 2.2, -D / 2 + 0.03);
  group.add(win.mesh);
  [-2.1, 2.1].forEach((dx) => box(group, 0.12, 2.6, 0.12, '#8a5a3b', 1.5 + dx, 0.9, -D / 2 + 0.06));
  box(group, 4.4, 0.12, 0.14, '#8a5a3b', 1.5, 0.9, -D / 2 + 0.06);
  box(group, 4.4, 0.12, 0.14, '#8a5a3b', 1.5, 3.4, -D / 2 + 0.06);
  box(group, 0.08, 2.4, 0.1, '#8a5a3b', 1.5, 1.0, -D / 2 + 0.06);
  box(group, 4.6, 0.1, 0.4, '#8a5a3b', 1.5, 0.86, -D / 2 + 0.2);
  const winLight = new THREE.PointLight(sky.night ? '#9fb4ff' : '#fff1d6', 6, 8, 1.4);
  winLight.position.set(1.5, 2.2, -D / 2 + 1.2);
  group.add(winLight);

  // bookshelf on the left wall (it swings open)
  const shelfPivot = new THREE.Group();
  shelfPivot.position.set(-W / 2 + 0.3, 0, -3.6);
  group.add(shelfPivot);
  const shelf = new THREE.Group();
  shelf.position.set(0, 0, 1.2);
  shelfPivot.add(shelf);
  box(shelf, 0.6, 3.2, 2.4, C.wood, 0.0, 0, 0);
  for (let i = 0; i < 4; i++) box(shelf, 0.56, 0.06, 2.3, C.woodLight, 0.04, 0.5 + i * 0.7, 0);
  const pal = ['#dd784b', '#3f6f6a', '#c9a227', '#5b6f8f', '#8f3f4f', '#e8c9a0', '#2f4a4c', '#b65631'];
  for (let r = 0; r < 4; r++) {
    let z = -1.05;
    while (z < 1.0) {
      const t = 0.08 + Math.random() * 0.08;
      const h = 0.4 + Math.random() * 0.2;
      box(shelf, 0.42, h, t, pal[Math.floor(Math.random() * pal.length)], 0.08, 0.56 + r * 0.7, z + t / 2, { ry: Math.random() < 0.1 ? 0.2 : 0 });
      z += t + 0.01;
    }
  }
  // hidden room behind the shelf
  const secretGlow = new THREE.PointLight('#ff9a5c', 0, 5, 1.4);
  secretGlow.position.set(-W / 2 + 0.6, 1.6, -2.4);
  group.add(secretGlow);
  const opening = box(group, 0.05, 3.0, 2.2, '#1a0f0a', -W / 2 + 0.04, 0, -2.4, { cast: false, emissive: '#ff9a5c', emissiveIntensity: 0.0 });
  const shelfLabel = label('BOOKSHELF', { size: 0.24, bg: C.ink, color: '#ffd29a', tracking: 0.25 });
  shelfLabel.position.set(-W / 2 + 0.6, 3.7, -2.4);
  group.add(shelfLabel);

  // desk + monitor
  const desk = new THREE.Group();
  desk.position.set(-3.6, 0, -D / 2 + 0.7);
  group.add(desk);
  box(desk, 2.4, 0.06, 1.0, C.woodLight, 0, 0.82, 0);
  [-1.1, 1.1].forEach((x) => box(desk, 0.06, 0.82, 0.9, C.ink, x, 0, 0));
  const mon = canvasPanel(1.3, 0.75, 512, () => undefined, { emissive: true });
  mon.mesh.position.set(0, 1.42, -0.15);
  desk.add(mon.mesh);
  box(desk, 1.4, 0.85, 0.05, C.ink, 0, 1.0, -0.2);
  box(desk, 0.1, 0.18, 0.1, C.ink, 0, 0.86, -0.2);
  box(desk, 0.8, 0.03, 0.26, '#2a2a2a', 0, 0.86, 0.2);
  cyl(desk, 0.06, 0.05, 0.13, C.accent, 0.8, 0.86, 0.1, { seg: 8 });
  // chair
  cyl(group, 0.3, 0.3, 0.1, C.accent, -3.6, 0.5, -D / 2 + 1.7, { seg: 12 });
  cyl(group, 0.04, 0.04, 0.5, C.ink, -3.6, 0, -D / 2 + 1.7, { seg: 6 });
  box(group, 0.6, 0.6, 0.08, C.accent, -3.6, 0.6, -D / 2 + 2.0);
  let monitorText = 'git log -1';
  const drawMon = (t: number) =>
    mon.redraw((ctx, w, h) => {
      ctx.fillStyle = '#0d1517';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#7dffc8';
      ctx.font = `700 ${h * 0.08}px ui-monospace, monospace`;
      ctx.fillText('$ git log -1 --oneline', w * 0.05, h * 0.16);
      ctx.fillStyle = '#e8eee9';
      ctx.font = `500 ${h * 0.07}px ui-monospace, monospace`;
      const words = monitorText.split(' ');
      let line = '';
      let y = h * 0.32;
      for (const wd of words) {
        if (ctx.measureText(line + wd).width > w * 0.9) {
          ctx.fillText(line, w * 0.05, y);
          line = '';
          y += h * 0.1;
        }
        line += wd + ' ';
      }
      ctx.fillText(line, w * 0.05, y);
      if (Math.floor(t * 2) % 2) ctx.fillRect(w * 0.05, h * 0.86, w * 0.03, h * 0.07);
    });
  fetch(`https://api.github.com/users/ANBU-THURAN/events/public?per_page=30`)
    .then((r) => (r.ok ? r.json() : []))
    .then((ev: any[]) => {
      const push = ev.find((e) => e.type === 'PushEvent' && e.payload?.commits?.length);
      if (push) {
        const c = push.payload.commits[push.payload.commits.length - 1];
        monitorText = `${c.sha.slice(0, 7)} ${c.message.split('\n')[0]} (${push.repo.name.split('/')[1]})`;
      } else monitorText = 'no public commits lately. probably shipping something private.';
    })
    .catch(() => (monitorText = 'offline. the commit is out there somewhere.'));

  // bed
  const bed = new THREE.Group();
  bed.position.set(-5.2, 0, 3.6);
  group.add(bed);
  box(bed, 2.2, 0.45, 3.0, C.wood, 0, 0, 0);
  box(bed, 2.1, 0.25, 2.9, '#f2efe7', 0, 0.45, 0);
  box(bed, 2.15, 0.18, 1.9, '#3f6f6a', 0, 0.65, 0.5);
  box(bed, 0.8, 0.2, 0.5, '#fcfcf9', -0.5, 0.7, -1.1);
  box(bed, 0.8, 0.2, 0.5, '#fcfcf9', 0.5, 0.7, -1.1);
  box(bed, 2.2, 1.2, 0.12, C.wood, 0, 0, -1.55);

  // record player on a cabinet
  const rp = new THREE.Group();
  rp.position.set(-1.0, 0, 4.2);
  group.add(rp);
  box(rp, 1.4, 0.8, 0.7, '#2f4a4c', 0, 0, 0);
  box(rp, 1.1, 0.14, 0.6, C.wood, 0, 0.8, 0);
  const vinyl = cyl(rp, 0.24, 0.24, 0.02, '#111', -0.1, 0.95, 0, { seg: 24 });
  cyl(vinyl, 0.08, 0.08, 0.025, C.accent, 0, 0, 0, { seg: 12 });
  const arm = box(rp, 0.03, 0.03, 0.34, '#c7ccc9', 0.32, 0.98, 0, { metalness: 0.8 });
  arm.rotation.y = 0.5;
  const notes: THREE.Sprite[] = [];
  for (let i = 0; i < 3; i++) {
    const n = label(['♪', '♫', '♬'][i], { size: 0.35, bg: null, color: '#ffd29a' });
    n.visible = false;
    group.add(n);
    notes.push(n);
  }
  let playing = false;

  // coffee machine on a little counter
  const counter = new THREE.Group();
  counter.position.set(5.6, 0, -1.4);
  group.add(counter);
  box(counter, 1.0, 0.95, 2.4, '#efe6d6', 0, 0, 0);
  box(counter, 1.1, 0.06, 2.5, C.ink, 0, 0.95, 0);
  box(counter, 0.6, 0.7, 0.5, '#2a2a2a', -0.05, 1.0, -0.4, { metalness: 0.5, roughness: 0.3 });
  box(counter, 0.62, 0.12, 0.52, '#c7ccc9', -0.05, 1.7, -0.4, { metalness: 0.7 });
  const coffeeLed = sphere(counter, 0.04, ownMat(C.accent, { emissive: C.accent, emissiveIntensity: 3 }), -0.36, 1.45, -0.4);
  cyl(counter, 0.07, 0.06, 0.12, '#fcfcf9', -0.05, 1.0, -0.15, { seg: 10 });
  const coffeeLabel = label('COFFEE', { size: 0.22, bg: '#2a2a2a', color: '#ffd29a', tracking: 0.25 });
  coffeeLabel.position.set(-0.05, 2.2, -0.4);
  counter.add(coffeeLabel);

  // lounge bits
  rug(group, 3.4, 2.4, '#dd784b', 0.8, 1.4, '#f2e3c7');
  const sofa = new THREE.Group();
  sofa.position.set(0.8, 0, -0.4);
  group.add(sofa);
  box(sofa, 2.8, 0.45, 0.9, '#3f6f6a', 0, 0, 0);
  box(sofa, 2.8, 0.55, 0.25, '#3f6f6a', 0, 0.45, -0.35);
  box(sofa, 0.55, 0.35, 0.12, C.accent, -0.7, 0.45, -0.15, { ry: 0.2 });
  lamp(group, 3.2, 3.8, '#ffcf8a', 6);
  plant(group, 6.0, 4.6, 1.2, C.accent);
  plant(group, 3.6, -5.2, 0.9, '#2f4a4c');
  // string lights along the back wall
  const bulbs: THREE.Mesh[] = [];
  for (let i = 0; i < 22; i++) {
    const x = -W / 2 + 0.5 + i * 0.6;
    const y = 3.7 - Math.sin((i / 21) * Math.PI) * 0.35;
    bulbs.push(sphere(group, 0.06, ownMat('#ffd29a', { emissive: '#ffb070', emissiveIntensity: 3 }), x, y, -D / 2 + 0.12, { detail: 0, cast: false }));
  }
  // door sign
  const unit = label('UNIT 024', { size: 0.42, bg: null, color: C.ink, serif: true, weight: 400, tracking: 0.02 });
  unit.position.set(5.0, 3.9, -D / 2 + 0.2);
  group.add(unit);

  const lift = liftDoor(group, 5.0, -D / 2, FLOOR_NO.apartment);

  let shelfOpen = false;
  let coffees = 0;
  let monT = 0;
  const room: Room = {
    id: 'apartment',
    floorLabel: FLOOR_NO.apartment,
    group,
    bounds: { minX: -W / 2 + 0.3, maxX: W / 2 - 0.2, minZ: -D / 2 + 0.3, maxZ: D / 2 - 0.2 },
    colliders: [
      { x: -W / 2 + 0.6, z: -2.4, w: 0.9, d: 2.6 },
      { x: -3.6, z: -D / 2 + 0.7, w: 2.4, d: 1.0 },
      { x: -5.2, z: 3.6, w: 2.3, d: 3.2 },
      { x: -1.0, z: 4.2, w: 1.5, d: 0.8 },
      { x: 5.6, z: -1.4, w: 1.1, d: 2.5 },
      { x: 0.8, z: -0.45, w: 2.9, d: 1.0 },
      { x: 3.2, z: 3.8, w: 0.5, d: 0.5 },
      { x: 6.0, z: 4.6, w: 0.8, d: 0.8 },
      { x: 3.6, z: -5.2, w: 0.7, d: 0.7 },
    ],
    interactables: [
      {
        id: 'lift',
        pos: new THREE.Vector3(5.0, 0, -5.1),
        height: 3.7,
        label: 'Call the lift',
        action: () => store.open({ kind: 'lift' }),
      },
      {
        id: 'books',
        pos: new THREE.Vector3(-W / 2 + 1.5, 0, -2.4),
        height: 3.4,
        label: () => (shelfOpen ? 'Step into the hidden room' : 'Browse the bookshelf'),
        action: () => {
          audio.sfx('open');
          markApartmentUsed('books');
          if (shelfOpen) {
            store.open({
              kind: 'message',
              title: 'The hidden room.',
              body: 'Behind the shelf: a football with ten years of scuffs on it, a chessboard frozen mid-game next to a note that says “1680 on chess.com, and climbing”, and a printout of a LeetCode profile with 500+ green squares.\n\nThe weirdest side projects are the ones that never had a repo.',
              cta: { label: 'LeetCode profile', href: 'https://leetcode.com/u/tanbumails/' },
            });
            return;
          }
          store.open({ kind: 'books' });
        },
      },
      {
        id: 'desk',
        pos: new THREE.Vector3(-3.6, 0, -D / 2 + 2.3),
        height: 2.4,
        label: "Look at Anbu's desk",
        action: () => {
          audio.sfx('open');
          markApartmentUsed('desk');
          store.open({ kind: 'desk' });
        },
      },
      {
        id: 'window',
        pos: new THREE.Vector3(1.5, 0, -D / 2 + 1.4),
        height: 3.6,
        label: 'Look out the window',
        action: () => {
          audio.sfx('open');
          markApartmentUsed('window');
          store.open({ kind: 'window' });
        },
      },
      {
        id: 'record',
        pos: new THREE.Vector3(-1.0, 0, 5.0),
        height: 1.8,
        label: () => (playing ? 'Lift the needle' : 'Drop the needle on the record'),
        action: () => {
          playing = !playing;
          markApartmentUsed('record');
          if (playing) {
            audio.init();
            audio.loop('lofi');
            store.achieve('vinyl');
            store.toast('Now playing', 'Lo-fi, generated live by your browser. No two loops alike.', '🎵');
          } else audio.stop('lofi');
        },
      },
      {
        id: 'coffee',
        pos: new THREE.Vector3(4.6, 0, -1.8),
        height: 2.6,
        label: 'Make a coffee',
        action: () => {
          markApartmentUsed('coffee');
          audio.sfx('coffee');
          const count = ++coffees;
          store.ui({ boost: performance.now() + 30000 });
          if (count >= 3) {
            store.achieve('coffee');
            store.ui({ shake: 0.6 });
            store.toast('Coffee #' + count, 'Your hands are shaking. So is the screen.', '☕');
            setTimeout(() => store.ui({ shake: 0 }), 3500);
          } else store.toast(`Coffee #${count}`, 'Speed boost for 30 seconds.', '☕');
        },
      },
    ],
    spawn: { x: 5.0, z: -4.0 },
    bg: '#120d0a',
    zoom: 6.6,
    enter() {
      window.addEventListener('tb:secret', onSecret);
      if (store.get().ui.started) audio.loop('rain');
    },
    exit() {
      window.removeEventListener('tb:secret', onSecret);
      audio.stop('lofi');
      audio.stop('rain');
      playing = false;
    },
    update(dt, t) {
      if (playing) {
        vinyl.rotation.y += dt * 3.5;
        notes.forEach((n, i) => {
          n.visible = true;
          const k = (t * 0.6 + i / 3) % 1;
          n.position.set(-1.0 + Math.sin(k * 6 + i) * 0.4, 1.3 + k * 1.8, 4.2);
          (n.material as THREE.SpriteMaterial).opacity = 1 - k;
        });
      } else notes.forEach((n) => (n.visible = false));
      shelfPivot.rotation.y += ((shelfOpen ? -1.25 : 0) - shelfPivot.rotation.y) * Math.min(1, dt * 3);
      secretGlow.intensity = shelfOpen ? 8 + Math.sin(t * 4) : 0;
      (opening.material as THREE.MeshStandardMaterial).emissiveIntensity = shelfOpen ? 0.5 : 0;
      bulbs.forEach((b, i) => ((b.material as THREE.MeshStandardMaterial).emissiveIntensity = 2 + Math.sin(t * 2 + i) * 1.2));
      coffeeLed.visible = Math.floor(t * 2) % 2 === 0;
      monT -= dt;
      if (monT < 0) {
        monT = 0.5;
        drawMon(t);
      }
      lift.button.scale.setScalar(1 + Math.sin(t * 3) * 0.15);
    },
  };
  const onSecret = () => {
    shelfOpen = true;
    audio.sfx('door');
    store.achieve('bookworm');
    store.ui({ shake: 0.15 });
    setTimeout(() => store.ui({ shake: 0 }), 500);
  };
  return room;
}
