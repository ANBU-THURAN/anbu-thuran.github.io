import * as THREE from 'three';
import { audio } from '../audio';
import { FLOOR_NO, hasPart, store } from '../store';
import { box, Bursts, C, canvasPanel, cyl, label, liftDoor, ownMat, pickupGlow, shell, sphere } from '../engine/build';
import type { Engine } from '../engine/Engine';
import type { Room } from '../engine/types';
import { session } from './shared';

export function server(engine: Engine): Room {
  const group = new THREE.Group();
  const W = 16;
  const D = 12;
  shell(group, { w: W, d: D, floor: '#34464a', floor2: '#2c3c40', wall: '#2a3c40', wallTrim: '#0d1416', tile: 1.2, wallH: 4.4 });

  const hemi = new THREE.HemisphereLight('#8fb0bf', '#1a2224', 1.1);
  group.add(hemi);
  const key = new THREE.DirectionalLight('#b9d6e6', 1.2);
  key.position.set(8, 14, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
  group.add(key);
  const alarmLight = new THREE.PointLight('#ff3b1f', 30, 16, 1.5);
  alarmLight.position.set(0, 3.5, 0);
  group.add(alarmLight);

  // rack front panel: one shared texture with the slot lines
  const panelTex = (() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 176;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#33464c';
    ctx.fillRect(0, 0, 64, 176);
    ctx.fillStyle = '#0d1517';
    for (let u = 0; u < 9; u++) ctx.fillRect(2, 8 + u * 18.5, 60, 2);
    ctx.fillStyle = '#26363b';
    for (let u = 0; u < 9; u++) ctx.fillRect(40, 12 + u * 18.5, 18, 10);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const panelMat = new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.4, metalness: 0.4 });

  // all LEDs are a single instanced mesh; colours are flipped per instance
  const ledMatrices: THREE.Matrix4[] = [];
  const rack = (x: number, z: number, ry: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    group.add(g);
    box(g, 1.0, 2.7, 0.9, '#2a3a40', 0, 0, 0, { metalness: 0.4, roughness: 0.55 });
    box(g, 0.92, 2.5, 0.02, panelMat, 0, 0.1, 0.46);
    g.updateMatrixWorld(true);
    for (let u = 0; u < 9; u++)
      for (let l = 0; l < 5; l++) {
        const local = new THREE.Matrix4().makeTranslation(-0.38 + l * 0.08, 0.27 + u * 0.27, 0.48);
        ledMatrices.push(new THREE.Matrix4().multiplyMatrices(g.matrix, local));
      }
    return g;
  };
  for (let i = 0; i < 5; i++) rack(-W / 2 + 0.75, -3.6 + i * 1.15, Math.PI / 2);
  for (let i = 0; i < 5; i++) rack(-1.6 + i * 1.05, -0.9, 0);
  for (let i = 0; i < 5; i++) rack(-1.6 + i * 1.05, -1.82, Math.PI);
  const leds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.04, 0.02), new THREE.MeshBasicMaterial({ toneMapped: false }), ledMatrices.length);
  ledMatrices.forEach((m, i) => leds.setMatrixAt(i, m));
  const ledPhase = ledMatrices.map(() => Math.random() * 10);
  const ledKind = ledMatrices.map((_, i) => i % 3);
  const ledColor = new THREE.Color();
  group.add(leds);

  // cable trays overhead
  box(group, W - 1, 0.08, 0.5, '#2b3a3d', 0, 3.6, -0.9, { cast: false });
  box(group, 0.5, 0.08, D - 1, '#2b3a3d', -W / 2 + 0.75, 3.6, 0, { cast: false });

  // alarm beacons
  const beacons: THREE.Group[] = [];
  [
    [-W / 2 + 0.2, 3.7, 3.5],
    [5, 3.7, -D / 2 + 0.2],
  ].forEach(([x, y, z]) => {
    const b = new THREE.Group();
    b.position.set(x, y, z);
    group.add(b);
    cyl(b, 0.18, 0.2, 0.1, '#222', 0, -0.05, 0);
    const dome = sphere(b, 0.16, ownMat('#ff3b1f', { emissive: '#ff3b1f', emissiveIntensity: 3 }), 0, 0.08, 0);
    const spot = new THREE.SpotLight('#ff3b1f', 40, 14, 0.5, 0.4, 1);
    spot.position.set(0, 0, 0);
    b.add(spot);
    b.add(spot.target);
    spot.target.position.set(3, -3, 0);
    b.userData = { spot, dome };
    beacons.push(b);
  });

  // pipeline
  const pipeMat = ownMat('#5d6e72', { metalness: 0.6, roughness: 0.35 });
  const pipeZ = 4.4;
  const pipeY = 0.5;
  const seg = (x0: number, x1: number) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, x1 - x0, 14), pipeMat);
    m.rotation.z = Math.PI / 2;
    m.position.set((x0 + x1) / 2, pipeY, pipeZ);
    m.castShadow = true;
    group.add(m);
    return m;
  };
  seg(-W / 2, -1.2);
  seg(0.6, 6.0);
  const fix = seg(-1.2, 0.6);
  fix.material = ownMat('#7dffc8', { emissive: '#3bd99a', emissiveIntensity: 1.2, metalness: 0.3 });
  fix.visible = false;
  // flanges
  [-1.2, 0.6, -4, 3].forEach((x) => cyl(group, 0.36, 0.36, 0.14, '#3c4a4e', x, pipeY - 0.36, pipeZ, { seg: 14 }).rotation.set(0, 0, Math.PI / 2));
  // pipe supports
  [-6, -3, 2, 5].forEach((x) => box(group, 0.12, pipeY, 0.12, '#2b3a3d', x, 0, pipeZ));
  // the ARIS core
  const core = new THREE.Group();
  core.position.set(6.6, 0, pipeZ);
  group.add(core);
  cyl(core, 0.7, 0.8, 0.3, '#2b3a3d', 0, 0, 0);
  const coreMat = ownMat('#ff6a3d', { emissive: '#ff3b1f', emissiveIntensity: 1.2, opacity: 0.85 });
  const coreGlow = cyl(core, 0.45, 0.45, 2.2, coreMat, 0, 0.3, 0, { seg: 16 });
  cyl(core, 0.7, 0.7, 0.2, '#2b3a3d', 0, 2.5, 0);
  const coreLabel = label('PRODUCTION', { size: 0.28, bg: '#2a0f0b', color: '#ff8a64', tracking: 0.25 });
  coreLabel.position.set(0, 3.1, 0);
  core.add(coreLabel);
  const inLabel = label('INCOMING REQUESTS →', { size: 0.24, bg: '#0d1416', color: '#cfeee0', tracking: 0.2 });
  inLabel.position.set(-W / 2 + 2.2, 1.35, pipeZ);
  group.add(inLabel);

  // request orbs
  const orbMat = new THREE.MeshBasicMaterial({ color: '#9fe8ff', toneMapped: false });
  const orbGeo = new THREE.IcosahedronGeometry(0.11, 1);
  const orbs: { m: THREE.Mesh; x: number; seed: number }[] = [];
  for (let i = 0; i < 46; i++) {
    const m = new THREE.Mesh(orbGeo, orbMat);
    group.add(m);
    orbs.push({ m, x: -W / 2 + Math.random() * 6.5, seed: Math.random() * 100 });
  }
  const bursts = new Bursts(group);

  // status screen on back wall
  const screen = canvasPanel(4.4, 1.7, 768, () => undefined, { emissive: true });
  screen.mesh.position.set(1.7, 2.55, -D / 2 + 0.04);
  group.add(screen.mesh);
  box(group, 4.6, 1.9, 0.08, '#0a0f10', 1.7, 1.6, -D / 2 + 0.02);
  const drawScreen = (t: number, solved: boolean) =>
    screen.redraw((ctx, w, h) => {
      ctx.fillStyle = solved ? '#04140d' : '#160604';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = solved ? 'rgba(125,255,200,0.08)' : 'rgba(255,90,60,0.08)';
      for (let y = 0; y < h; y += 6) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.fillStyle = solved ? '#7dffc8' : '#ff6a4d';
      ctx.font = `800 ${h * 0.16}px ui-monospace, monospace`;
      if (solved) {
        ctx.fillText('● ALL SYSTEMS OPERATIONAL', w * 0.05, h * 0.3);
        ctx.font = `500 ${h * 0.1}px ui-monospace, monospace`;
        const s = Math.round(session.incidentSolvedMs / 1000);
        ctx.fillText(`Incident resolved. MTTR ${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s.`, w * 0.05, h * 0.55);
        ctx.fillText('Better than most on-call engineers.', w * 0.05, h * 0.72);
      } else {
        if (Math.floor(t * 2) % 2) ctx.fillText('⚠ PRODUCTION IS DOWN', w * 0.05, h * 0.3);
        ctx.font = `500 ${h * 0.1}px ui-monospace, monospace`;
        const waiting = 4000 + Math.floor((performance.now() - (session.incidentStart || performance.now())) / 90);
        ctx.fillText(`${waiting.toLocaleString()} users waiting · p99 ∞ ms`, w * 0.05, h * 0.55);
        ctx.fillText('> use the terminal to fix the pipeline', w * 0.05, h * 0.72);
      }
      // sparkline
      ctx.strokeStyle = solved ? '#7dffc8' : '#ff6a4d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 40; i++) {
        const x = w * 0.05 + (i / 39) * w * 0.9;
        const y = h * 0.92 - (solved ? 0.04 + Math.abs(Math.sin(i * 0.7 + t)) * 0.04 : Math.random() * 0.1) * h;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    });

  // console desk
  const desk = new THREE.Group();
  desk.position.set(5.6, 0, -4.6);
  group.add(desk);
  box(desk, 2.2, 0.9, 0.9, '#2b3a3d', 0, 0, 0);
  box(desk, 2.3, 0.06, 1.0, '#0d1416', 0, 0.9, 0);
  const mon = canvasPanel(1.0, 0.6, 256, () => undefined, { emissive: true });
  mon.mesh.position.set(0, 1.35, 0.03);
  desk.add(mon.mesh);
  box(desk, 1.08, 0.68, 0.06, '#0a0f10', 0, 1.01, -0.02);
  box(desk, 0.9, 0.03, 0.3, '#151d1f', 0, 0.96, 0.25);
  const deskLabel = label('ON-CALL TERMINAL', { size: 0.24, bg: '#0d1416', color: '#7dffc8', tracking: 0.2 });
  deskLabel.position.set(0, 2.2, 0);
  desk.add(deskLabel);
  const drawMon = (t: number, solved: boolean) =>
    mon.redraw((ctx, w, h) => {
      ctx.fillStyle = '#041010';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = solved ? '#7dffc8' : Math.floor(t * 3) % 2 ? '#ff6a4d' : '#7a2a1a';
      ctx.font = `800 ${h * 0.2}px ui-monospace, monospace`;
      ctx.fillText(solved ? 'OK ✓' : 'PAGE!', w * 0.1, h * 0.45);
      ctx.font = `500 ${h * 0.11}px ui-monospace, monospace`;
      ctx.fillStyle = '#cfeee0';
      ctx.fillText(solved ? 'incident closed' : 'press E to respond', w * 0.1, h * 0.75);
    });

  // loose cable (transmitter part)
  const cable = new THREE.Group();
  cable.position.set(4.2, 0, 1.2);
  group.add(cable);
  for (let i = 0; i < 4; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.3 - i * 0.03, 0.04, 6, 20), ownMat('#ff9a3b', { emissive: '#dd784b', emissiveIntensity: 0.4 }));
    t.rotation.x = -Math.PI / 2;
    t.position.y = 0.05 + i * 0.06;
    cable.add(t);
  }
  const cableRing = pickupGlow(group, 4.2, 0, 1.2);

  const lift = liftDoor(group, -5, -D / 2, FLOOR_NO.server);

  let alarmOn = false;
  let solvedSeen = !!store.get().progress.stamps.server;
  let redrawT = 0;
  let ledT = 0;

  const setAlarm = (on: boolean) => {
    if (on === alarmOn) return;
    alarmOn = on;
    if (on) {
      audio.loop('alarm');
      audio.stop('hum');
    } else {
      audio.stop('alarm');
      audio.loop('hum');
    }
  };

  const room: Room = {
    id: 'server',
    floorLabel: FLOOR_NO.server,
    group,
    bounds: { minX: -W / 2 + 0.3, maxX: W / 2 - 0.2, minZ: -D / 2 + 0.3, maxZ: pipeZ - 0.55 },
    colliders: [
      { x: -W / 2 + 0.75, z: -1.3, w: 1, d: 5.9 },
      { x: 0.5, z: -1.36, w: 5.3, d: 1.9 },
      { x: 5.6, z: -4.6, w: 2.3, d: 1.0 },
    ],
    interactables: [
      {
        id: 'lift',
        pos: new THREE.Vector3(-5, 0, -5.1),
        height: 3.7,
        label: 'Call the lift',
        action: () => store.open({ kind: 'lift' }),
      },
      {
        id: 'terminal',
        pos: new THREE.Vector3(5.6, 0, -3.5),
        height: 2.6,
        label: () => (store.get().progress.stamps.server ? 'Review the incident report' : 'Respond to the page (fix the pipeline)'),
        action: () => {
          audio.sfx('open');
          store.open({ kind: 'pipes' });
        },
      },
      {
        id: 'core',
        pos: new THREE.Vector3(6.6, 0, 3.4),
        height: 3.4,
        label: 'Inspect production',
        action: () =>
          store.open({
            kind: 'message',
            title: store.get().progress.stamps.server ? 'Production is humming.' : 'Production is on fire.',
            body: store.get().progress.stamps.server
              ? 'The requests are flowing again. Every pipe segment you rotated is a real system Anbu works on behind ARIS: identity, tokens, user management, document storage with RAG, search and configuration.'
              : 'Requests are piling up against a broken pipeline. The on-call terminal by the back wall has the fix, and the case studies.',
          }),
      },
      {
        id: 'cable',
        pos: new THREE.Vector3(4.2, 0, 1.2),
        height: 1,
        label: 'Pick up the loose cable',
        enabled: () => !hasPart('cable'),
        action: () => {
          store.addPart('cable');
          audio.sfx('pickup');
          store.toast('Picked up: a cable', "No idea what it's for yet. Keep it.", '🔌');
        },
      },
    ],
    spawn: { x: -5, z: -3.8 },
    bg: '#080d0e',
    zoom: 6.8,
    exposure: 1.45,
    enter() {
      const solved = !!store.get().progress.stamps.server;
      if (!solved) {
        session.incidentStart = performance.now();
        store.ui({ banner: { text: '⚠ PRODUCTION IS DOWN. 4,000 USERS ARE WAITING.', tone: 'alert' } });
      }
      alarmOn = false;
      if (store.get().ui.started) setAlarm(!solved);
    },
    exit() {
      store.ui({ banner: null });
      audio.stop('alarm');
      audio.stop('hum');
    },
    update(dt, t) {
      const solved = !!store.get().progress.stamps.server;
      if (store.get().ui.started) setAlarm(!solved);
      if (solved && !solvedSeen) {
        solvedSeen = true;
        store.ui({ banner: { text: '● Incident resolved. The racks turn green.', tone: 'ok' } });
        setTimeout(() => store.get().ui.room === 'server' && store.ui({ banner: null }), 4000);
        bursts.emit(new THREE.Vector3(-0.3, pipeY, pipeZ), 40, { color: '#7dffc8', size: 0.08, speed: 3, emissive: true, grav: 4 });
      }
      fix.visible = solved;
      ledT -= dt;
      if (ledT < 0) {
        ledT = 0.08;
        const sp = solved ? 6 : 14;
        for (let i = 0; i < ledPhase.length; i++) {
          const on = Math.sin(t * sp + ledPhase[i] * 3) > -0.6;
          const base = ledKind[i] === 0 ? (solved ? '#9fe8ff' : '#ffae4a') : solved ? '#3bff9a' : '#ff3b1f';
          ledColor.set(on ? base : '#1a2124');
          if (on) ledColor.multiplyScalar(2.2);
          leds.setColorAt(i, ledColor);
        }
        leds.instanceColor!.needsUpdate = true;
      }
      coreMat.color.set(solved ? '#7dffc8' : '#ff6a3d');
      coreMat.emissive.set(solved ? '#3bd99a' : '#ff3b1f');
      coreMat.emissiveIntensity = solved ? 1.4 : 0.8 + Math.sin(t * 8) * 0.5;
      coreGlow.rotation.y = t;
      alarmLight.intensity = solved ? 0 : 10 + Math.sin(t * 7) * 8;
      hemi.intensity = solved ? 1.5 : 1.1;
      beacons.forEach((b, i) => {
        b.visible = !solved;
        b.rotation.y = t * 5 + i * 2;
      });
      // orbs
      orbs.forEach((o, i) => {
        if (solved) {
          o.x += dt * (3 + (i % 5) * 0.4);
          if (o.x > 6.2) o.x = -W / 2;
          o.m.position.set(o.x, pipeY + Math.sin(t * 3 + o.seed) * 0.08, pipeZ + Math.cos(t * 2 + o.seed) * 0.08);
          o.m.scale.setScalar(0.8);
        } else {
          // pile up against the break
          const slot = i;
          const col = Math.floor(slot / 6);
          const row = slot % 6;
          const px = -1.4 - col * 0.24 + Math.sin(t * 6 + o.seed) * 0.03;
          const py = 0.15 + row * 0.2 + Math.abs(Math.sin(t * 4 + o.seed)) * 0.05;
          o.m.position.set(px, py, pipeZ + Math.sin(o.seed) * 0.3);
          o.m.scale.setScalar(1 + Math.sin(t * 10 + o.seed) * 0.1);
        }
      });
      if (!solved && Math.random() < dt * 6) bursts.emit(new THREE.Vector3(-1.2, pipeY, pipeZ), 3, { color: '#ffb35c', size: 0.04, speed: 2.5, emissive: true, grav: 9, life: 0.5 });
      cable.visible = !hasPart('cable');
      cableRing.visible = cable.visible;
      cable.rotation.y = t * 0.6;
      cableRing.scale.setScalar(1 + Math.sin(t * 3) * 0.1);
      lift.button.scale.setScalar(1 + Math.sin(t * 3) * 0.15);
      bursts.update(dt);
      redrawT -= dt;
      if (redrawT < 0) {
        redrawT = 0.25;
        drawScreen(t, solved);
        drawMon(t, solved);
      }
    },
  };
  return room;
}
