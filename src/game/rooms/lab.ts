import * as THREE from 'three';
import { audio } from '../audio';
import { FLOOR_NO, hasPart, store } from '../store';
import { box, Bursts, C, canvasPanel, cyl, label, liftDoor, mat, ownMat, plant, shell, sphere } from '../engine/build';
import type { Engine } from '../engine/Engine';
import type { Room } from '../engine/types';

export function skyForHour(h: number) {
  // returns [background, hemiSky, hemiGround, keyColor, keyIntensity, isNight]
  if (h < 5 || h >= 21) return { bg: '#0a1330', sky: '#4a5f9a', ground: '#1a1a2a', key: '#9fb4ff', ki: 0.7, night: true, name: 'night' };
  if (h < 7) return { bg: '#e89a6e', sky: '#ffc49a', ground: '#4a3a4a', key: '#ffb27a', ki: 1.2, night: false, name: 'dawn' };
  if (h < 17) return { bg: '#8cc4e6', sky: '#dff1ff', ground: '#6a7a5a', key: '#fff4dc', ki: 1.8, night: false, name: 'day' };
  if (h < 19) return { bg: '#e0855a', sky: '#ffb88a', ground: '#4a3040', key: '#ff9a5c', ki: 1.4, night: false, name: 'golden hour' };
  return { bg: '#3b2f5c', sky: '#8a6fb0', ground: '#2a2030', key: '#c9a0ff', ki: 0.9, night: true, name: 'dusk' };
}

interface Bot {
  group: THREE.Group;
  head: THREE.Group;
  home: THREE.Vector3;
  target: THREE.Vector3;
  wait: number;
  speed: number;
  roam: number;
  walkT: number;
}

function buildBot(parent: THREE.Object3D, color: string, o: { glasses?: boolean; monitor?: boolean; broken?: boolean; tag: string; tagColor: string }) {
  const g = new THREE.Group();
  parent.add(g);
  const body = new THREE.Group();
  g.add(body);
  // wheels/legs
  cyl(body, 0.32, 0.36, 0.18, C.ink, 0, 0, 0, { seg: 12 });
  cyl(body, 0.28, 0.34, 0.8, color, 0, 0.16, 0, { seg: 10, metalness: 0.35, roughness: 0.4 });
  box(body, 0.72, 0.6, 0.52, color, 0, 0.9, 0, { metalness: 0.3, roughness: 0.4 });
  let screen: ReturnType<typeof canvasPanel> | null = null;
  if (o.monitor) {
    screen = canvasPanel(0.5, 0.36, 256, () => undefined, { emissive: true });
    screen.mesh.position.set(0, 1.2, 0.27);
    body.add(screen.mesh);
  }
  box(body, 0.12, 0.45, 0.12, color, -0.44, 0.95, 0);
  box(body, 0.12, 0.45, 0.12, color, 0.44, 0.95, 0);
  const head = new THREE.Group();
  head.position.set(0, 1.52, 0);
  body.add(head);
  box(head, 0.64, 0.46, 0.5, '#eef2ef', 0, 0, 0, { metalness: 0.3, roughness: 0.35 });
  const eyeMat = ownMat('#7dffc8', { emissive: '#7dffc8', emissiveIntensity: o.broken ? 0.3 : 2.5 });
  box(head, 0.11, 0.11, 0.02, eyeMat, -0.14, 0.2, 0.26);
  box(head, 0.11, 0.11, 0.02, eyeMat, 0.14, 0.2, 0.26);
  if (o.glasses) {
    [-0.14, 0.14].forEach((x) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 16), mat(C.ink));
      ring.position.set(x, 0.25, 0.28);
      head.add(ring);
    });
    box(head, 0.08, 0.02, 0.02, C.ink, 0, 0.26, 0.28);
  }
  cyl(head, 0.012, 0.012, 0.22, C.ink, 0, 0.46, 0, { seg: 4 });
  const bulb = sphere(head, 0.05, ownMat(C.accent, { emissive: C.accent, emissiveIntensity: o.broken ? 0 : 3 }), 0, 0.7, 0);
  const tag = label(o.tag, { size: 0.3, bg: o.tagColor, color: '#fff', tracking: 0.2 });
  tag.position.set(0, 2.55, 0);
  g.add(tag);
  return { group: g, body, head, screen, eyeMat, bulb };
}

export function lab(engine: Engine): Room {
  const group = new THREE.Group();
  const W = 18;
  const D = 14;
  const hour = new Date().getHours();
  const sky = skyForHour(hour);

  shell(group, { w: W, d: D, floor: '#a7ada5', floor2: '#9aa199', wall: '#cfd6d0', tile: 2, noWalls: true, slab: '#3a3f3d' });
  // parapet
  box(group, W + 0.6, 0.6, 0.3, '#7f8780', 0, 0, -D / 2 - 0.15);
  box(group, 0.3, 0.6, D + 0.6, '#7f8780', -W / 2 - 0.15, 0, 0);
  box(group, W + 0.6, 0.35, 0.3, '#7f8780', 0, 0, D / 2 + 0.15, { cast: false });
  box(group, 0.3, 0.35, D + 0.6, '#7f8780', W / 2 + 0.15, 0, 0, { cast: false });

  const hemi = new THREE.HemisphereLight(sky.sky, sky.ground, sky.night ? 0.8 : 1.1);
  group.add(hemi);
  const key = new THREE.DirectionalLight(sky.key, sky.ki);
  key.position.set(8, 14, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 40 });
  group.add(key);

  // stars & celestial body
  if (sky.night) {
    const n = 400;
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 30 + Math.random() * 30;
      p[i * 3] = Math.cos(a) * r - 20;
      p[i * 3 + 1] = 6 + Math.random() * 30;
      p[i * 3 + 2] = Math.sin(a) * r - 20;
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    group.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 0.12, sizeAttenuation: true })));
  }
  const orb = sphere(group, 2.2, new THREE.MeshBasicMaterial({ color: sky.night ? '#f1f3ff' : '#fff1c4', toneMapped: false }), -26, 14, -30, { detail: 2 });
  orb.castShadow = false;

  // greenhouse frame along the back
  const frameMat = mat('#2f4a4c', { metalness: 0.4, roughness: 0.4 });
  const glass = new THREE.MeshStandardMaterial({ color: '#cfeee8', transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const gh = new THREE.Group();
  gh.position.set(-3, 0, -3.6);
  group.add(gh);
  const GW = 9;
  const GD = 5.4;
  const GH = 3.2;
  for (let i = 0; i <= 6; i++) {
    const x = -GW / 2 + (i * GW) / 6;
    box(gh, 0.1, GH, 0.1, frameMat, x, 0, -GD / 2);
    box(gh, 0.1, GH, 0.1, frameMat, x, 0, GD / 2);
    // roof rafters
    const raf = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, GD * 0.58), frameMat);
    raf.position.set(x, GH + 0.7, -GD / 4);
    raf.rotation.x = -0.45;
    gh.add(raf);
    const raf2 = raf.clone();
    raf2.position.z = GD / 4;
    raf2.rotation.x = 0.45;
    gh.add(raf2);
  }
  box(gh, GW, 0.08, 0.1, frameMat, 0, GH + 1.3, 0);
  box(gh, GW, 0.08, 0.1, frameMat, 0, GH, -GD / 2);
  box(gh, GW, 0.08, 0.1, frameMat, 0, GH, GD / 2);
  // glass panels on the back side and left end
  const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH), glass);
  backGlass.position.set(0, GH / 2, -GD / 2);
  gh.add(backGlass);
  const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(GD, GH), glass);
  sideGlass.rotation.y = Math.PI / 2;
  sideGlass.position.set(-GW / 2, GH / 2, 0);
  gh.add(sideGlass);
  [-1, 1].forEach((s) => {
    const roofGlass = new THREE.Mesh(new THREE.PlaneGeometry(GW, GD * 0.58), glass);
    roofGlass.position.set(0, GH + 0.66, (s * GD) / 4);
    // align the pane with the rafters: local +Y follows the slope up to the ridge
    roofGlass.rotation.x = s < 0 ? 1.12 : -1.12;
    gh.add(roofGlass);
  });
  const ghLabel = label('ROOFTOP LAB', { size: 0.42, bg: null, color: '#f7f7ef', serif: true, weight: 400, tracking: 0.02 });
  ghLabel.position.set(0, GH + 1.9, 0);
  gh.add(ghLabel);
  // planters inside
  for (let i = 0; i < 4; i++) {
    box(gh, 1.6, 0.5, 0.7, C.wood, -3 + i * 2, 0, -1.9);
    box(gh, 1.5, 0.06, 0.6, '#3b2a20', -3 + i * 2, 0.47, -1.9, { cast: false });
    for (let k = 0; k < 3; k++) plant(gh, -3.5 + i * 2 + k * 0.5, -1.9, 0.45, '#3b2a20').position.y = 0.4;
  }
  // workbench with half-finished machines
  box(gh, 3.2, 0.9, 0.9, '#4f5a57', 1.6, 0, 0.6);
  box(gh, 3.3, 0.06, 1.0, C.ink, 1.6, 0.9, 0.6);
  const gear = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.08, 6, 10), mat(C.brass, { metalness: 0.7, roughness: 0.3 }));
  gear.position.set(1.0, 1.25, 0.6);
  gh.add(gear);
  const gear2 = gear.clone();
  gear2.scale.setScalar(0.6);
  gear2.position.set(1.5, 1.1, 0.7);
  gh.add(gear2);
  box(gh, 0.5, 0.35, 0.4, '#2f4a4c', 2.4, 0.96, 0.5);
  sphere(gh, 0.12, ownMat('#7dffc8', { emissive: '#7dffc8', emissiveIntensity: 2 }), 2.4, 1.42, 0.5);

  // tesla coil
  const coil = new THREE.Group();
  coil.position.set(5.6, 0, -4.2);
  group.add(coil);
  cyl(coil, 0.4, 0.5, 0.4, C.ink, 0, 0, 0);
  cyl(coil, 0.14, 0.14, 1.8, '#b65631', 0, 0.4, 0, { seg: 10 });
  const torus = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.14, 8, 18), mat('#c7ccc9', { metalness: 0.9, roughness: 0.2 }));
  torus.rotation.x = Math.PI / 2;
  torus.position.y = 2.3;
  coil.add(torus);
  const zapLight = new THREE.PointLight('#a8d8ff', 0, 6, 1.5);
  zapLight.position.y = 2.4;
  coil.add(zapLight);

  // weather station with real local time
  const station = new THREE.Group();
  station.position.set(7.4, 0, 2.5);
  group.add(station);
  cyl(station, 0.04, 0.05, 2.4, C.ink, 0, 0, 0, { seg: 6 });
  const vane = new THREE.Group();
  vane.position.y = 2.4;
  station.add(vane);
  for (let i = 0; i < 3; i++) {
    const cup = sphere(vane, 0.1, C.accent, Math.cos((i / 3) * Math.PI * 2) * 0.35, 0, Math.sin((i / 3) * Math.PI * 2) * 0.35);
    cup.scale.set(1, 0.6, 1);
    const arm = box(vane, 0.35, 0.02, 0.02, C.ink, 0, 0, 0);
    arm.rotation.y = -(i / 3) * Math.PI * 2;
  }
  const timeLabel = label(`${String(hour).padStart(2, '0')}:00 · ${sky.name.toUpperCase()} · YOUR TIME`, { size: 0.22, bg: C.ink, color: '#ffd29a', tracking: 0.15 });
  timeLabel.position.set(0, 3.0, 0);
  station.add(timeLabel);

  // lift kiosk
  const kiosk = new THREE.Group();
  kiosk.position.set(3.4, 0, -5.8);
  group.add(kiosk);
  box(kiosk, 3.2, 4.0, 1.4, '#cfd6d0', 0, 0, 0);
  box(kiosk, 3.4, 0.2, 1.6, C.ink, 0, 4.0, 0);
  const lift = liftDoor(group, 3.4, -5.1, FLOOR_NO.lab);

  // robots
  const bots: (Bot & { kind: 'ai' | 'proto' | 'broken'; parts: ReturnType<typeof buildBot> })[] = [];
  const addBot = (kind: 'ai' | 'proto' | 'broken', color: string, x: number, z: number, opts: Parameters<typeof buildBot>[2], roam: number) => {
    const parts = buildBot(group, color, opts);
    parts.group.position.set(x, 0, z);
    const b = { group: parts.group, head: parts.head, home: new THREE.Vector3(x, 0, z), target: new THREE.Vector3(x, 0, z), wait: Math.random() * 2, speed: 1.1, roam, walkT: 0, kind, parts };
    bots.push(b);
    return b;
  };
  const ai = addBot('ai', '#dd784b', -1, 3.2, { glasses: true, tag: 'ANBU-BOT · ASK ME', tagColor: C.accent }, 2.6);
  const proto = addBot('proto', '#5b6f8f', 4.5, 1.6, { monitor: true, tag: 'FACTORY-01 · IN USE', tagColor: '#5b6f8f' }, 1.8);
  const broken = addBot('broken', '#8a8f8a', -6.4, 4.4, { tag: 'UNIT-00 · BROKEN', tagColor: '#8f3f4f', broken: true }, 0);
  broken.parts.body.rotation.z = 0.35;
  broken.parts.head.rotation.x = 0.5;

  const bursts = new Bursts(group);
  let protoT = 0;
  const protoLines = ['→ ticket picked', '  write failing test', '  test red ✗', '  patch applied', '  test green ✓', '→ PR opened', '← review comment', '→ comment fixed', '  cost reported', '⏸ waiting for human'];
  const drawProto = (t: number) =>
    proto.parts.screen?.redraw((ctx, w, h) => {
      ctx.fillStyle = '#06100f';
      ctx.fillRect(0, 0, w, h);
      ctx.font = `600 ${h * 0.12}px ui-monospace, monospace`;
      const start = Math.floor(t * 1.5);
      for (let i = 0; i < 6; i++) {
        const line = protoLines[(start + i) % protoLines.length];
        ctx.fillStyle = line.startsWith('→') ? '#9fe8ff' : '#7dffc8';
        ctx.globalAlpha = 0.4 + (i / 6) * 0.6;
        ctx.fillText(line, w * 0.06, h * (0.16 + i * 0.15));
      }
      ctx.globalAlpha = 1;
    });

  const room: Room = {
    id: 'lab',
    floorLabel: FLOOR_NO.lab,
    group,
    bounds: { minX: -W / 2 + 0.4, maxX: W / 2 - 0.4, minZ: -D / 2 + 0.4, maxZ: D / 2 - 0.4 },
    colliders: [
      { x: -3, z: -3.6 - 1.9, w: 8.4, d: 0.9 },
      { x: -1.4, z: -3.0, w: 3.4, d: 1.1 },
      { x: 3.4, z: -5.8, w: 3.2, d: 1.4 },
      { x: 5.6, z: -4.2, w: 1.0, d: 1.0 },
      { x: 7.4, z: 2.5, w: 0.3, d: 0.3 },
    ],
    interactables: [
      {
        id: 'lift',
        pos: new THREE.Vector3(3.4, 0, -4.3),
        height: 3.7,
        label: 'Call the lift',
        action: () => store.open({ kind: 'lift' }),
      },
      {
        id: 'ai',
        pos: ai.group.position,
        height: 2.9,
        radius: 1.8,
        label: 'Ask ANBU-BOT anything',
        action: () => {
          audio.sfx('open');
          store.open({ kind: 'chat' });
        },
      },
      {
        id: 'proto',
        pos: proto.group.position,
        height: 2.9,
        radius: 1.8,
        label: "Look at FACTORY-01's chest monitor",
        action: () => {
          audio.sfx('open');
          store.open({ kind: 'robot-monitor' });
        },
      },
      {
        id: 'broken',
        pos: broken.group.position,
        height: 2.6,
        radius: 1.8,
        label: () =>
          store.get().progress.robotFixed
            ? "Read UNIT-00's post-mortem"
            : store.get().progress.tools.includes('screwdriver')
              ? 'Fix UNIT-00 with the screwdriver'
              : 'Inspect the sparking robot',
        action: () => {
          const p = store.get().progress;
          if (p.robotFixed) {
            store.open({ kind: 'broken-robot' });
            return;
          }
          if (!p.tools.includes('screwdriver')) {
            audio.sfx('zap');
            store.open({
              kind: 'message',
              title: 'UNIT-00 is sparking.',
              body: 'A loose panel, some scorched wiring, and a label: “FAILED EXPERIMENT. DO NOT ASK.”\n\nYou could probably fix it with a screwdriver. Kitchens tend to have one in a drawer.',
            });
            return;
          }
          audio.sfx('success');
          store.progress({ robotFixed: true });
          store.addPart('circuit');
          store.achieve('mechanic');
          bursts.emit(broken.group.position.clone().setY(1.6), 30, { color: '#7dffc8', size: 0.06, speed: 2.5, emissive: true, grav: 5 });
          store.toast('Picked up: a circuit board', 'UNIT-00 handed it over gratefully.', '🔲');
          setTimeout(() => store.open({ kind: 'broken-robot' }), 600);
        },
      },
      {
        id: 'coil',
        pos: new THREE.Vector3(5.6, 0, -3.2),
        height: 2.9,
        label: 'Touch the tesla coil',
        action: () => {
          audio.sfx('zap');
          zapLight.intensity = 30;
          store.ui({ shake: 0.15 });
          setTimeout(() => store.ui({ shake: 0 }), 250);
          store.toast('Bzzzt.', 'That was not a feature.', '⚡');
        },
      },
    ],
    spawn: { x: 3.4, z: -3.6 },
    bg: sky.bg,
    zoom: 7.6,
    ambience: ['wind'],
    update(dt, t) {
      const p = engine.player.pos;
      const fixed = store.get().progress.robotFixed;
      bots.forEach((b) => {
        const g = b.group;
        // broken robot stays put until fixed, then potters about
        const roam = b.kind === 'broken' ? (fixed ? 1.4 : 0) : b.roam;
        const near = Math.hypot(p.x - g.position.x, p.z - g.position.z) < 2.2;
        if (near || roam === 0) {
          const want = Math.atan2(p.x - g.position.x, p.z - g.position.z);
          let diff = want - g.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (roam > 0 || fixed) g.rotation.y += diff * Math.min(1, dt * 4);
        } else {
          b.wait -= dt;
          const to = new THREE.Vector3().subVectors(b.target, g.position).setY(0);
          if (to.length() < 0.1 || b.wait > 0) {
            if (b.wait <= 0) {
              b.wait = 1.5 + Math.random() * 3;
              b.target.set(b.home.x + (Math.random() - 0.5) * roam * 2, 0, b.home.z + (Math.random() - 0.5) * roam * 2);
            }
          } else {
            to.normalize();
            g.position.addScaledVector(to, b.speed * dt);
            g.rotation.y += (Math.atan2(to.x, to.z) - g.rotation.y) * Math.min(1, dt * 3);
            b.walkT += dt * 8;
          }
        }
        b.parts.body.position.y = Math.abs(Math.sin(b.walkT)) * 0.04;
        b.parts.bulb.scale.setScalar(1 + Math.sin(t * 5 + b.home.x) * 0.25);
      });
      if (fixed) {
        broken.parts.body.rotation.z += (0 - broken.parts.body.rotation.z) * Math.min(1, dt * 3);
        broken.parts.head.rotation.x += (0 - broken.parts.head.rotation.x) * Math.min(1, dt * 3);
        broken.parts.eyeMat.emissiveIntensity = 2.5;
        (broken.parts.bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = 3;
      } else if (Math.random() < dt * 3) {
        if (Math.random() < 0.15) audio.sfx('zap');
        bursts.emit(broken.group.position.clone().add(new THREE.Vector3(0.2, 1.5, 0.2)), 6, { color: '#ffd27a', size: 0.035, speed: 2.5, emissive: true, grav: 9, life: 0.4 });
        broken.parts.eyeMat.emissiveIntensity = Math.random() < 0.5 ? 0.1 : 2;
      }
      protoT -= dt;
      if (protoT < 0) {
        protoT = 0.3;
        drawProto(t);
      }
      vane.rotation.y = t * 2.5;
      gear.rotation.z = t;
      gear2.rotation.z = -t * 1.6;
      zapLight.intensity = Math.max(0, zapLight.intensity - dt * 60);
      if (Math.random() < dt * 0.6) {
        zapLight.intensity = 14;
        bursts.emit(new THREE.Vector3(5.6, 2.4, -4.2), 8, { color: '#bfe3ff', size: 0.04, speed: 4, emissive: true, life: 0.3 });
      }
      torus.rotation.z = t;
      lift.button.scale.setScalar(1 + Math.sin(t * 3) * 0.15);
      bursts.update(dt);
    },
  };
  return room;
}
