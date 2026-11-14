import * as THREE from 'three';
import { audio } from '../audio';
import { RESTART_MOCKS } from '../content';
import { FLOOR_NO, freshBoss, store } from '../store';
import { box, Bursts, C, canvasPanel, cyl, label, liftDoor, ownMat, shell, sphere } from '../engine/build';
import type { Engine } from '../engine/Engine';
import type { Room } from '../engine/types';
import { session } from './shared';

const EXCEPTIONS = ['NullPointerException', 'StackOverflowError', 'ConcurrentModificationException', 'OutOfMemoryError', 'ClassCastException', 'undefined is not a function', '401 Unauthorized', 'IllegalStateException'];
const DUCK_LINES = [
  "Fine! I'm a race condition. I only happen when two token refreshes land in the same millisecond…",
  'Okay, okay. Someone cached a SAML assertion past its expiry. That was me. I did that.',
  'I live in the seam between SCIM and LDAP. Nobody ever looks in the seams…',
  'The model answered perfectly. I am the tiny bit of bookkeeping after it that nobody checked…',
];

const COOLDOWNS = { breakpoint: 9, logs: 10, duck: 18, restart: 2.5 };

export function boiler(engine: Engine): Room {
  const group = new THREE.Group();
  const W = 16;
  const D = 14;
  shell(group, { w: W, d: D, floor: '#3d3430', floor2: '#342c28', wall: '#3a2e29', wallTrim: '#120e0c', tile: 1.4, wallH: 4.6 });

  const hemi = new THREE.HemisphereLight('#ffc49a', '#2a1810', 0.95);
  group.add(hemi);
  const key = new THREE.DirectionalLight('#ffbf8a', 0.6);
  key.position.set(8, 14, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
  group.add(key);
  const logLight = new THREE.PointLight('#fff1d6', 0, 22, 1.2);
  logLight.position.set(0, 5, 0);
  group.add(logLight);

  // boilers
  const fires: THREE.PointLight[] = [];
  [
    [-6.2, -4.8],
    [-6.2, -1.2],
    [5.4, -5.6],
  ].forEach(([x, z]) => {
    cyl(group, 1.0, 1.0, 3.2, '#5a3a2a', x, 0, z, { seg: 14, metalness: 0.5, roughness: 0.5 });
    cyl(group, 1.05, 1.05, 0.15, '#3a2a20', x, 0.6, z, { seg: 14 });
    cyl(group, 1.05, 1.05, 0.15, '#3a2a20', x, 2.6, z, { seg: 14 });
    sphere(group, 1.0, ownMat('#5a3a2a', { metalness: 0.5 }), x, 3.2, z, { detail: 1 }).scale.y = 0.5;
    const door = new THREE.Mesh(new THREE.CircleGeometry(0.36, 16), new THREE.MeshBasicMaterial({ color: '#ff7a2a', toneMapped: false }));
    door.position.set(x + 1.01 * (x < 0 ? 1 : 0), 0.9, z + (x < 0 ? 0 : 1.01));
    door.rotation.y = x < 0 ? Math.PI / 2 : 0;
    group.add(door);
    const l = new THREE.PointLight('#ff6a1a', 10, 7, 1.6);
    l.position.set(door.position.x + (x < 0 ? 0.5 : 0), 1, door.position.z + (x < 0 ? 0 : 0.5));
    group.add(l);
    fires.push(l);
  });
  // pipes along the walls
  const pipeMat = ownMat('#6a4a36', { metalness: 0.6, roughness: 0.4 });
  [3.0, 3.5].forEach((y, i) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, W, 10), pipeMat);
    p.rotation.z = Math.PI / 2;
    p.position.set(0, y, -D / 2 + 0.3 + i * 0.35);
    group.add(p);
    const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, D, 10), pipeMat);
    p2.rotation.x = Math.PI / 2;
    p2.position.set(-W / 2 + 0.3 + i * 0.35, y, 0);
    group.add(p2);
  });
  for (let i = 0; i < 6; i++) cyl(group, 0.12, 0.12, 3.0, pipeMat, -W / 2 + 0.3, 0, -D / 2 + 2 + i * 2.2, { seg: 8 });

  const warn = canvasPanel(2.6, 1.1, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e3b21b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#111';
    for (let i = -4; i < 20; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 40, 0);
      ctx.lineTo(i * 40 + 20, 0);
      ctx.lineTo(i * 40 - 30, h);
      ctx.lineTo(i * 40 - 50, h);
      ctx.fill();
    }
    ctx.fillStyle = '#e3b21b';
    ctx.fillRect(w * 0.06, h * 0.22, w * 0.88, h * 0.56);
    ctx.fillStyle = '#111';
    ctx.font = `900 ${h * 0.24}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('DO NOT FEED THE BUG', w / 2, h * 0.58);
  });
  warn.mesh.position.set(1.4, 2.4, -D / 2 + 0.03);
  group.add(warn.mesh);

  const lift = liftDoor(group, -3.2, -D / 2, FLOOR_NO.boiler);
  const bursts = new Bursts(group);

  /* -------------------------- the bug ----------------------------- */
  const bug = new THREE.Group();
  const home = new THREE.Vector3(2.2, 0, 1.8);
  bug.position.copy(home);
  group.add(bug);
  const body = new THREE.Group();
  bug.add(body);
  const shellMat = ownMat('#2a0d0d', { emissive: '#ff2a1a', emissiveIntensity: 0.12, metalness: 0.4, roughness: 0.45 });
  const abdomen = sphere(body, 1.0, shellMat, 0, 1.15, -1.1, { detail: 1 });
  abdomen.scale.set(1.15, 0.75, 1.35);
  const thorax = sphere(body, 0.72, shellMat, 0, 1.2, 0.35, { detail: 1 });
  thorax.scale.set(1, 0.85, 1);
  const head = sphere(body, 0.55, shellMat, 0, 1.1, 1.25, { detail: 1 });
  // carapace ridges
  for (let i = 0; i < 4; i++) box(body, 1.6 - i * 0.2, 0.08, 0.12, '#4a1410', 0, 1.82 - i * 0.03, -1.7 + i * 0.4, { emissive: '#ff3a1a', emissiveIntensity: 0.4 });
  const eyeMat = ownMat('#ff2a1a', { emissive: '#ff2a1a', emissiveIntensity: 4 });
  sphere(body, 0.12, eyeMat, -0.25, 1.32, 1.68);
  sphere(body, 0.12, eyeMat, 0.25, 1.32, 1.68);
  sphere(body, 0.08, eyeMat, -0.1, 1.5, 1.6);
  sphere(body, 0.08, eyeMat, 0.1, 1.5, 1.6);
  const mandL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.6, 5), shellMat);
  mandL.position.set(-0.22, 0.9, 1.75);
  mandL.rotation.set(1.6, 0, 0.4);
  body.add(mandL);
  const mandR = mandL.clone();
  mandR.position.x = 0.22;
  mandR.rotation.z = -0.4;
  body.add(mandR);
  // antennae
  [-1, 1].forEach((s) => {
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 1.4, 4), shellMat);
    a.position.set(0.25 * s, 1.9, 1.6);
    a.rotation.set(0.7, 0, -0.4 * s);
    body.add(a);
  });
  // legs
  const legs: { upper: THREE.Group; lower: THREE.Group; phase: number; side: number }[] = [];
  for (let side = -1; side <= 1; side += 2)
    for (let i = 0; i < 3; i++) {
      const upper = new THREE.Group();
      upper.position.set(0.55 * side, 1.15, 0.7 - i * 0.7);
      body.add(upper);
      const u = box(upper, 1.1, 0.12, 0.12, '#3a1210', 0.55 * side, -0.06, 0);
      u.position.x = 0.55 * side;
      upper.rotation.z = side * 0.55;
      const lower = new THREE.Group();
      lower.position.set(1.1 * side, 0, 0);
      upper.add(lower);
      const l = box(lower, 0.1, 1.5, 0.1, '#3a1210', 0, -1.5, 0);
      l.rotation.z = 0;
      lower.rotation.z = -side * 0.55;
      legs.push({ upper, lower, phase: i * 2.1 + (side > 0 ? 1 : 0), side });
    }
  // weak spots
  const weakMat = ownMat('#ffb35c', { emissive: '#ff9a3b', emissiveIntensity: 0.2 });
  const weak = [
    sphere(body, 0.2, weakMat, 0, 1.95, -1.1),
    sphere(body, 0.16, weakMat, 0, 1.85, 0.35),
    sphere(body, 0.14, weakMat, 0, 1.6, 1.25),
  ];
  // orbiting exception labels
  const orbiters = EXCEPTIONS.slice(0, 5).map((t, i) => {
    const s = label(t, { size: 0.26, bg: '#2a0f0b', color: '#ff8a64', tracking: 0.04, weight: 700 });
    bug.add(s);
    s.visible = false; // shown once the fight starts
    return { s, a: (i / 5) * Math.PI * 2, r: 2.4 + (i % 2) * 0.4, y: 1.4 + (i % 3) * 0.5 };
  });
  const breakpointDot = sphere(bug, 0.22, ownMat('#ff2a2a', { emissive: '#ff2a2a', emissiveIntensity: 3 }), 0, 3.2, 0);
  breakpointDot.visible = false;
  const zzz = label('z z z', { size: 0.4, bg: null, color: '#ffb27a', serif: true, weight: 400 });
  zzz.position.set(0, 2.6, 1);
  bug.add(zzz);

  // the scroll the bug drops
  const scroll = new THREE.Group();
  group.add(scroll);
  cyl(scroll, 0.12, 0.12, 0.7, '#f2e3c7', 0, 0, 0, { seg: 10 }).rotation.z = Math.PI / 2;
  cyl(scroll, 0.14, 0.14, 0.06, '#7b2f2f', -0.36, 0, 0, { seg: 10 }).rotation.z = Math.PI / 2;
  cyl(scroll, 0.14, 0.14, 0.06, '#7b2f2f', 0.3, 0, 0, { seg: 10 }).rotation.z = Math.PI / 2;
  const scrollLight = new THREE.PointLight('#ffd29a', 6, 4, 1.4);
  scroll.add(scrollLight);
  scroll.visible = false;

  // scorch marks from earlier defeats
  const scorches: THREE.Mesh[] = [];
  const scorch = (x: number, z: number) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.5 + Math.random() * 0.4, 10), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.45, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.015, z);
    group.add(m);
    scorches.push(m);
  };

  // projectiles
  const projGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
  const projMat = ownMat('#ff3a1a', { emissive: '#ff3a1a', emissiveIntensity: 3 });
  const projs: { m: THREE.Mesh; v: THREE.Vector3; life: number }[] = [];
  const duckGroup = new THREE.Group();
  sphere(duckGroup, 0.22, '#ffd400', 0, 0, 0);
  sphere(duckGroup, 0.14, '#ffd400', 0, 0.2, 0.14);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), ownMat('#ff8a00'));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.2, 0.3);
  duckGroup.add(beak);
  duckGroup.visible = false;
  group.add(duckGroup);
  let duck: { from: THREE.Vector3; t: number } | null = null;
  const slash = new THREE.Mesh(
    new THREE.TorusGeometry(0.9, 0.06, 4, 16, Math.PI),
    new THREE.MeshBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: 0, toneMapped: false }),
  );
  slash.rotation.x = -Math.PI / 2;
  group.add(slash);

  /* --------------------------- state ------------------------------ */
  type Phase = 'sleep' | 'fight' | 'dying' | 'dead';
  let phase: Phase = store.get().progress.stamps.boiler ? 'dead' : 'sleep';
  let hp = 100;
  let playerHp = 3;
  let frozen = 0;
  let logs = 0;
  const cd = { breakpoint: 0, logs: 0, duck: 0, restart: 0 };
  let meleeCd = 0;
  let shootT = 3;
  let lunge: { t: number; dir: THREE.Vector3 } | null = null;
  let lungeCd = 2;
  let invuln = 0;
  let speechT = 0;
  let syncT = 0;
  let dyingT = 0;
  let shakeT = 0;
  let restarts = 0;

  const say = (text: string, secs = 4) => {
    speechT = secs;
    store.boss({ speech: text });
  };

  const placeDead = () => {
    bug.visible = true;
    body.rotation.z = Math.PI * 0.9;
    body.position.y = 1.55;
    shellMat.color.set('#3a3a3a');
    shellMat.emissiveIntensity = 0;
    eyeMat.emissiveIntensity = 0;
    orbiters.forEach((o) => (o.s.visible = false));
    zzz.visible = false;
    scroll.position.set(bug.position.x + 1.8, 0.4, bug.position.z + 1.2);
    scroll.visible = true;
  };
  if (phase === 'dead') placeDead();

  const startFight = () => {
    if (phase !== 'sleep') return;
    phase = 'fight';
    hp = 100;
    playerHp = 3;
    session.bossDuckThisFight = false;
    zzz.visible = false;
    audio.sfx('boom');
    store.ui({ shake: 0.4, banner: null });
    setTimeout(() => store.ui({ shake: 0 }), 900);
    store.boss({ ...freshBoss(), active: true });
    say('A GIANT BUG. LITERALLY. Use your debugging tools: 1 Breakpoint · 2 Logs · 3 Rubber duck · 4 Restart · Space to patch.', 6);
  };

  const hurtBug = (dmg: number, at?: THREE.Vector3) => {
    if (phase !== 'fight') return;
    hp = Math.max(0, hp - dmg);
    audio.sfx('hit');
    bursts.emit(at ?? bug.position.clone().setY(1.4), 10, { color: '#ff6a3d', size: 0.08, speed: 3, emissive: true, grav: 6 });
    shellMat.emissiveIntensity = 1.5;
    if (hp <= 0) {
      phase = 'dying';
      dyingT = 0;
      audio.sfx('boom');
      store.boss({ hp: 0, active: true, defeated: true, speech: null });
      store.ui({ shake: 0.5 });
    }
  };

  const hurtPlayer = (from: THREE.Vector3) => {
    if (invuln > 0 || phase !== 'fight') return;
    playerHp -= 1;
    invuln = 1.4;
    audio.sfx('hurt');
    store.ui({ shake: 0.2 });
    setTimeout(() => store.ui({ shake: 0 }), 200);
    const kb = new THREE.Vector3().subVectors(engine.player.pos, from).setY(0).normalize().multiplyScalar(1.2);
    const np = engine.player.pos.clone().add(kb);
    const b = room.bounds;
    if (np.x > b.minX + 0.4 && np.x < b.maxX - 0.4 && np.z > b.minZ + 0.4 && np.z < b.maxZ - 0.4) engine.player.pos.copy(np);
    if (playerHp <= 0) {
      scorch(engine.player.pos.x, engine.player.pos.z);
      say('You were stack-overflowed. The bug heals a little. Try again, with breakpoints.', 4);
      playerHp = 3;
      hp = Math.min(100, hp + 15);
      engine.player.pos.set(-3.2, 0, -5.2);
    }
  };

  const ability = (k: 'breakpoint' | 'logs' | 'duck' | 'restart') => {
    if (phase !== 'fight' || cd[k] > 0) return;
    cd[k] = COOLDOWNS[k];
    if (k === 'breakpoint') {
      frozen = 3.5;
      audio.sfx('freeze');
      say('Breakpoint hit. The bug is suspended. Patch it while it is paused!', 2.5);
    } else if (k === 'logs') {
      logs = 6;
      audio.sfx('open');
      say('log.debug everywhere. The room lights up, and so do its weak spots.', 2.5);
    } else if (k === 'duck') {
      duck = { from: engine.player.pos.clone().setY(1), t: 0 };
      duckGroup.visible = true;
      audio.sfx('quack');
      session.bossDuckThisFight = true;
      store.progress({ duckUsed: true });
    } else if (k === 'restart') {
      restarts++;
      store.progress((p) => ({ restarts: p.restarts + 1 }));
      window.dispatchEvent(new CustomEvent('tb:flash'));
      audio.sfx('ding');
      say(RESTART_MOCKS[(restarts - 1) % RESTART_MOCKS.length], 2.5);
      if (store.get().progress.restarts >= 5) store.achieve('restart');
    }
  };

  const melee = () => {
    if (phase !== 'fight' || meleeCd > 0) return;
    meleeCd = 0.42;
    const p = engine.player;
    slash.position.set(p.pos.x + Math.sin(p.facing) * 0.6, 0.9, p.pos.z + Math.cos(p.facing) * 0.6);
    slash.rotation.z = -p.facing + Math.PI / 2;
    (slash.material as THREE.MeshBasicMaterial).opacity = 1;
    audio.sfx('rotate');
    const d = Math.hypot(bug.position.x - p.pos.x, bug.position.z - p.pos.z);
    if (d < 2.7) {
      let dmg = 3;
      if (frozen > 0) dmg *= 2;
      if (logs > 0) dmg *= 3;
      hurtBug(dmg, bug.position.clone().setY(1.6));
      if (logs > 0) bursts.emit(bug.position.clone().setY(2), 14, { color: '#ffd29a', size: 0.07, speed: 3, emissive: true, grav: 5 });
    }
  };

  const onAbility = (e: Event) => {
    const k = (e as CustomEvent).detail as string;
    if (k === 'melee') melee();
    else ability(k as any);
  };

  const exceptionTex = EXCEPTIONS.map((t) => label(t.split(' ')[0].slice(0, 22), { size: 0.22, bg: '#2a0f0b', color: '#ff8a64', tracking: 0.02 }));

  const room: Room = {
    id: 'boiler',
    floorLabel: FLOOR_NO.boiler,
    group,
    bounds: { minX: -W / 2 + 0.6, maxX: W / 2 - 0.2, minZ: -D / 2 + 0.6, maxZ: D / 2 - 0.2 },
    get colliders() {
      const c = [
        { x: -6.2, z: -4.8, w: 2.1, d: 2.1 },
        { x: -6.2, z: -1.2, w: 2.1, d: 2.1 },
        { x: 5.4, z: -5.6, w: 2.1, d: 2.1 },
      ];
      if (phase === 'dead' || phase === 'sleep') c.push({ x: bug.position.x, z: bug.position.z - 0.4, w: 2.4, d: 3.4 });
      return c;
    },
    interactables: [
      {
        id: 'lift',
        pos: new THREE.Vector3(-3.2, 0, -6.1),
        height: 3.7,
        label: 'Call the lift',
        enabled: () => phase !== 'fight',
        action: () => store.open({ kind: 'lift' }),
      },
      {
        id: 'wake',
        pos: bug.position,
        radius: 4.4,
        height: 3.4,
        enabled: () => phase === 'sleep',
        label: 'Poke the sleeping bug (start the boss fight)',
        action: startFight,
      },
      {
        id: 'scroll',
        pos: scroll.position,
        height: 1.4,
        enabled: () => phase === 'dead',
        label: () => (store.get().progress.stamps.boiler ? 'Re-read the scroll' : 'Pick up the scroll the bug dropped'),
        action: () => {
          audio.sfx('pickup');
          const first = !store.get().progress.stamps.boiler;
          store.addPart('shell');
          store.open({ kind: 'scroll' });
          if (first) {
            store.toast('Picked up: a piece of bug shell', 'Gross. Probably useful.', '🐞');
            store.stamp('boiler');
            store.achieve('boss');
            if (!session.bossDuckThisFight) store.achieve('noduck');
          }
        },
      },
    ],
    spawn: { x: -3.2, z: -5.0 },
    bg: '#0a0605',
    zoom: 7.4,
    exposure: 1.35,
    ambience: ['boiler'],
    enter() {
      window.addEventListener('tb:ability', onAbility);
      if (phase === 'sleep') {
        store.ui({ banner: { text: 'Something enormous lives down here.', tone: 'alert' } });
        shakeT = 1.5;
      }
      if (phase === 'fight') store.boss({ active: true });
    },
    exit() {
      window.removeEventListener('tb:ability', onAbility);
      store.ui({ banner: null });
      store.boss({ active: false });
      if (phase === 'fight') {
        // walking away resets the fight
        phase = 'sleep';
        bug.position.copy(home);
        zzz.visible = true;
      }
    },
    onKey(code) {
      if (phase !== 'fight') return false;
      if (code === 'Space' || code === 'KeyE' || code === 'KeyF') {
        melee();
        return true;
      }
      const map: Record<string, 'breakpoint' | 'logs' | 'duck' | 'restart'> = { Digit1: 'breakpoint', Digit2: 'logs', Digit3: 'duck', Digit4: 'restart' };
      if (map[code]) {
        ability(map[code]);
        return true;
      }
      return false;
    },
    update(dt, t) {
      const p = engine.player.pos;
      // ambient
      fires.forEach((f, i) => (f.intensity = 8 + Math.sin(t * 9 + i) * 2 + Math.random() * 2));
      if (Math.random() < dt * 1.5) bursts.emit(new THREE.Vector3(-W / 2 + 0.4, 3.0, -D / 2 + 2 + Math.floor(Math.random() * 6) * 2.2), 3, { color: '#ddd', size: 0.12, speed: 0.6, life: 1.6, grow: 1, opacity: 0.3 });
      // tremors before the fight
      if (phase === 'sleep') {
        shakeT -= dt;
        if (shakeT < 0) {
          shakeT = 6 + Math.random() * 4;
          store.ui({ shake: 0.18 });
          audio.sfx('boom');
          setTimeout(() => store.ui({ shake: 0 }), 600);
        }
        body.position.y = Math.sin(t * 1.2) * 0.05;
        zzz.position.y = 2.6 + (t % 2) * 0.3;
        (zzz.material as THREE.SpriteMaterial).opacity = 1 - (t % 2) / 2;
        if (Math.hypot(p.x - bug.position.x, p.z - bug.position.z) < 3.5) startFight();
      }

      logs = Math.max(0, logs - dt);
      frozen = Math.max(0, frozen - dt);
      invuln = Math.max(0, invuln - dt);
      meleeCd = Math.max(0, meleeCd - dt);
      (Object.keys(cd) as (keyof typeof cd)[]).forEach((k) => (cd[k] = Math.max(0, cd[k] - dt)));
      logLight.intensity = logs > 0 ? 40 : 0;
      hemi.intensity = logs > 0 ? 1.8 : 0.95;
      weakMat.emissiveIntensity = logs > 0 ? 4 + Math.sin(t * 12) * 1.5 : 0.15;
      weak.forEach((w) => w.scale.setScalar(logs > 0 ? 1.3 : 1));
      shellMat.emissiveIntensity = Math.max(0.12, shellMat.emissiveIntensity - dt * 4);
      (slash.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (slash.material as THREE.MeshBasicMaterial).opacity - dt * 5);
      engine.player.group.visible = invuln > 0 ? Math.floor(t * 20) % 2 === 0 : true;

      if (phase === 'fight') {
        const toP = new THREE.Vector3(p.x - bug.position.x, 0, p.z - bug.position.z);
        const dist = toP.length();
        toP.normalize();
        breakpointDot.visible = frozen > 0;
        shellMat.color.set(frozen > 0 ? '#3a6a8a' : '#2a0d0d');
        if (frozen <= 0) {
          // face player
          const want = Math.atan2(toP.x, toP.z);
          let diff = want - bug.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          bug.rotation.y += diff * Math.min(1, dt * 3);
          lungeCd -= dt;
          if (lunge) {
            lunge.t += dt;
            if (lunge.t < 0.55) {
              shellMat.emissiveIntensity = 0.8 + Math.sin(lunge.t * 40) * 0.6;
            } else if (lunge.t < 0.85) {
              const np = bug.position.clone().addScaledVector(lunge.dir, dt * 11);
              if (np.x > -W / 2 + 2 && np.x < W / 2 - 1.5 && np.z > -D / 2 + 2 && np.z < D / 2 - 1.5) bug.position.copy(np);
              if (Math.hypot(p.x - bug.position.x, p.z - bug.position.z) < 1.9) hurtPlayer(bug.position);
            } else {
              lunge = null;
              lungeCd = 2.2 + Math.random();
            }
          } else {
            if (dist > 2.2) {
              const np = bug.position.clone().addScaledVector(toP, dt * (hp < 40 ? 2.0 : 1.4));
              if (np.x > -W / 2 + 2 && np.x < W / 2 - 1.5 && np.z > -D / 2 + 2 && np.z < D / 2 - 1.5) bug.position.copy(np);
            }
            if (dist < 4.2 && lungeCd <= 0) lunge = { t: 0, dir: toP.clone() };
            if (dist < 1.6) hurtPlayer(bug.position);
          }
          // shooting
          shootT -= dt;
          if (shootT < 0) {
            shootT = hp < 50 ? 2.2 : 3.4;
            const n = hp < 50 ? 5 : 3;
            for (let i = 0; i < n; i++) {
              const a = Math.atan2(toP.x, toP.z) + (i - (n - 1) / 2) * 0.28;
              const m = new THREE.Mesh(projGeo, projMat);
              m.position.copy(bug.position).add(new THREE.Vector3(Math.sin(bug.rotation.y) * 1.6, 1.0, Math.cos(bug.rotation.y) * 1.6));
              const lbl = exceptionTex[Math.floor(Math.random() * exceptionTex.length)].clone();
              lbl.position.set(0, 0.45, 0);
              m.add(lbl);
              group.add(m);
              projs.push({ m, v: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)).multiplyScalar(5), life: 3 });
            }
            audio.sfx('zap');
          }
          // leg animation
          legs.forEach((l) => {
            const s = Math.sin(t * 10 + l.phase);
            l.upper.rotation.z = l.side * (0.55 + s * 0.18);
            l.upper.rotation.y = Math.cos(t * 10 + l.phase) * 0.25;
          });
          body.position.y = Math.abs(Math.sin(t * 10)) * 0.08;
        }
        orbiters.forEach((o, i) => {
          o.s.visible = true;
          o.a += dt * (frozen > 0 ? 0 : 0.8);
          o.s.position.set(Math.cos(o.a) * o.r, o.y + Math.sin(t * 2 + i) * 0.2, Math.sin(o.a) * o.r);
        });

        // duck
        if (duck) {
          duck.t += dt / 0.65;
          const target = bug.position.clone().setY(1.5);
          const pos = duck.from.clone().lerp(target, Math.min(1, duck.t));
          pos.y += Math.sin(Math.min(1, duck.t) * Math.PI) * 2;
          duckGroup.position.copy(pos);
          duckGroup.rotation.x += dt * 14;
          if (duck.t >= 1) {
            duck = null;
            duckGroup.visible = false;
            hurtBug(34, target);
            audio.sfx('quack');
            say(`🐤 The bug explains itself: “${DUCK_LINES[Math.floor(Math.random() * DUCK_LINES.length)]}”`, 5);
          }
        }
      }

      // projectiles
      for (let i = projs.length - 1; i >= 0; i--) {
        const pr = projs[i];
        pr.life -= dt;
        pr.m.position.addScaledVector(pr.v, dt);
        pr.m.rotation.x += dt * 4;
        pr.m.rotation.y += dt * 3;
        if (Math.hypot(pr.m.position.x - p.x, pr.m.position.z - p.z) < 0.55) {
          hurtPlayer(pr.m.position);
          pr.life = 0;
        }
        if (pr.life <= 0 || phase !== 'fight') {
          group.remove(pr.m);
          projs.splice(i, 1);
        }
      }

      if (phase === 'dying') {
        dyingT += dt;
        body.rotation.z = Math.min(Math.PI * 0.9, dyingT * 2);
        body.position.y = Math.min(1.55, dyingT * 0.8);
        legs.forEach((l) => (l.upper.rotation.z = l.side * (0.55 + Math.sin(t * 30 + l.phase) * 0.4 * Math.max(0, 1 - dyingT / 2))));
        if (Math.random() < dt * 14) bursts.emit(bug.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, 1.2, (Math.random() - 0.5) * 2)), 8, { color: Math.random() < 0.5 ? '#ff6a3d' : '#ffd29a', size: 0.1, speed: 3, emissive: true, grav: 4 });
        if (dyingT > 2.2) {
          phase = 'dead';
          store.ui({ shake: 0 });
          placeDead();
          store.boss({ active: false });
          store.toast('The giant bug collapses.', 'It dropped a scroll.', '📜');
          audio.sfx('success');
        }
      }

      // speech bubble timeout
      if (speechT > 0) {
        speechT -= dt;
        if (speechT <= 0) store.boss({ speech: null });
      }
      // HUD sync at 10Hz
      syncT -= dt;
      if (syncT < 0 && phase === 'fight') {
        syncT = 0.1;
        store.boss({
          active: true,
          hp,
          playerHp,
          frozen,
          logs,
          cooldowns: { breakpoint: cd.breakpoint / COOLDOWNS.breakpoint, logs: cd.logs / COOLDOWNS.logs, duck: cd.duck / COOLDOWNS.duck, restart: cd.restart / COOLDOWNS.restart },
        });
      }
      if (phase === 'dead') {
        scroll.position.y = 0.4 + Math.sin(t * 2) * 0.1;
        scroll.rotation.y = t;
      }
      lift.button.scale.setScalar(1 + Math.sin(t * 3) * 0.15);
      bursts.update(dt);
    },
  };
  return room;
}

