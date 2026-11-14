import * as THREE from 'three';
import { audio } from '../audio';
import { FIRST_PROGRAM, YEARS, type YearRoom } from '../content';
import { FLOOR_NO, store } from '../store';
import { box, C, canvasPanel, cyl, dust, label, liftDoor, ownMat, plant, sphere } from '../engine/build';
import type { Engine } from '../engine/Engine';
import type { Room } from '../engine/types';

export function archive(engine: Engine): Room {
  const group = new THREE.Group();
  const W = 12;
  const D = 10;
  let yearIdx = 0;
  let yearGroup = new THREE.Group();
  group.add(yearGroup);

  // shell with recolourable materials
  const floorMat = ownMat('#e9ede8');
  const wallMat = ownMat('#fcfcf9');
  box(group, W + 0.6, 0.8, D + 0.6, C.dark, 0, -0.86, 0, { cast: false });
  box(group, W, 0.02, D, floorMat, 0, -0.02, 0, { cast: false });
  box(group, 0.3, 4.2, D + 0.3, wallMat, -W / 2 - 0.15, 0, -0.15, { cast: false });
  box(group, W, 4.2, 0.3, wallMat, 0, 0, -D / 2 - 0.15, { cast: false });
  box(group, 0.34, 0.18, D + 0.34, C.ink, -W / 2 - 0.15, 0, -0.15, { cast: false });
  box(group, W, 0.18, 0.34, C.ink, 0, 0, -D / 2 - 0.15, { cast: false });
  // floorboards
  for (let i = 0; i < 12; i++) box(group, 0.02, 0.005, D, '#000000', -W / 2 + i, 0.001, 0, { cast: false, opacity: 0.15 });

  const hemi = new THREE.HemisphereLight('#fff6e6', '#2a2620', 1);
  group.add(hemi);
  const key = new THREE.DirectionalLight('#fff1d6', 1.2);
  key.position.set(7, 14, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  group.add(key);
  const bulbLight = new THREE.PointLight('#ffd29a', 6, 9, 1.4);
  bulbLight.position.set(0, 3.4, 0);
  group.add(bulbLight);
  cyl(group, 0.006, 0.006, 0.8, C.ink, 0, 3.6, 0, { seg: 4 });
  const bulb = sphere(group, 0.1, ownMat('#fff1c4', { emissive: '#ffd29a', emissiveIntensity: 2 }), 0, 3.5, 0);

  // brass lift + dial
  const lift = liftDoor(group, 2.6, -D / 2, FLOOR_NO.archive);
  const ped = new THREE.Group();
  ped.position.set(0.2, 0, -3.7);
  group.add(ped);
  cyl(ped, 0.3, 0.4, 1.1, '#5a4520', 0, 0, 0, { seg: 8, metalness: 0.5 });
  const dial = new THREE.Group();
  dial.position.set(0, 1.25, 0);
  dial.rotation.x = -0.8;
  ped.add(dial);
  cyl(dial, 0.42, 0.42, 0.08, C.brass, 0, 0, 0, { seg: 24, metalness: 0.8, roughness: 0.25 });
  const needle = box(dial, 0.04, 0.03, 0.34, '#7b2f2f', 0, 0.09, 0.14);
  const dialLabel = label('YEAR DIAL', { size: 0.24, bg: '#5a4520', color: '#ffe7a8', tracking: 0.25 });
  dialLabel.position.set(0, 2.1, 0);
  ped.add(dialLabel);

  const motes = dust(group, 120, W, 3.6, D, '#ffe9c4', 0.05, 0.5);
  let crtScreen: ReturnType<typeof canvasPanel> | null = null;

  const buildYear = (y: YearRoom) => {
    group.remove(yearGroup);
    yearGroup = new THREE.Group();
    group.add(yearGroup);
    const g = yearGroup;
    floorMat.color.set(y.palette.floor);
    wallMat.color.set(y.palette.wall);
    crtScreen = null;

    // year on the wall
    const sign = canvasPanel(3.4, 1.4, 512, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = y.year === '????' ? '#46ff9a' : C.ink;
      ctx.font = `400 ${h * 0.72}px Georgia, serif`;
      ctx.textBaseline = 'middle';
      ctx.fillText(y.year, 0, h * 0.5);
    }, { transparent: true });
    sign.mesh.position.set(-3.0, 2.55, -D / 2 + 0.03);
    g.add(sign.mesh);
    const sub = label(y.title.toUpperCase(), { size: 0.22, bg: y.palette.accent, color: '#fff', tracking: 0.18 });
    sub.position.set(-3.0, 1.62, -D / 2 + 0.2);
    g.add(sub);

    if (y.props.includes('crt')) {
      // the very bottom: one crate, one glowing CRT
      box(g, 1.2, 0.8, 1.0, '#6b4a2b', 0, 0, 0.6);
      box(g, 1.0, 0.85, 0.9, '#d8d0b8', 0, 0.8, 0.5);
      box(g, 0.6, 0.6, 0.5, '#c8c0a6', 0, 0.95, 0.0);
      crtScreen = canvasPanel(0.78, 0.6, 512, (ctx, w, h) => drawCrt(ctx, w, h, 0), { emissive: true });
      crtScreen.mesh.position.set(0, 1.23, 0.96);
      g.add(crtScreen.mesh);
      const glow = new THREE.PointLight('#46ff9a', 8, 5, 1.6);
      glow.position.set(0, 1.3, 1.6);
      g.add(glow);
      return;
    }

    // badge / poster
    if (y.props.includes('badge')) {
      const badge = canvasPanel(1.4, 1.9, 384, (ctx, w, h) => {
        ctx.fillStyle = '#fcfcf9';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = y.palette.accent;
        ctx.fillRect(0, 0, w, h * 0.22);
        ctx.fillStyle = '#fff';
        ctx.font = `800 ${h * 0.06}px Inter, sans-serif`;
        ctx.fillText('SAG ARIS GMBH', w * 0.08, h * 0.13);
        ctx.fillStyle = '#e9ede8';
        ctx.fillRect(w * 0.3, h * 0.3, w * 0.4, w * 0.4);
        ctx.fillStyle = '#1d292b';
        ctx.font = `400 ${h * 0.08}px Georgia, serif`;
        ctx.fillText('Anbu Thuran', w * 0.08, h * 0.74);
        ctx.font = `700 ${h * 0.045}px Inter, sans-serif`;
        ctx.fillStyle = '#697478';
        const t = y.title.split(' · ')[0].toUpperCase();
        ctx.fillText(t, w * 0.08, h * 0.83);
        ctx.fillText(y.year, w * 0.08, h * 0.91);
      });
      badge.mesh.position.set(-W / 2 + 0.03, 2.1, -1.6);
      badge.mesh.rotation.y = Math.PI / 2;
      g.add(badge.mesh);
      box(g, 0.02, 0.5, 0.02, C.ink, -W / 2 + 0.03, 3.05, -1.6);
    }

    // desk with optional laptop
    const desk = new THREE.Group();
    desk.position.set(-4.6, 0, 1.4);
    g.add(desk);
    box(desk, 1.4, 0.85, 2.2, C.wood, 0, 0, 0);
    box(desk, 1.5, 0.06, 2.3, C.woodLight, 0, 0.85, 0);
    if (y.props.includes('laptop')) {
      box(desk, 0.55, 0.03, 0.75, '#3a4446', 0.1, 0.91, -0.2, { metalness: 0.6 });
      const lid = new THREE.Group();
      lid.position.set(-0.17, 0.93, -0.2);
      lid.rotation.z = -0.25;
      desk.add(lid);
      box(lid, 0.03, 0.5, 0.75, '#3a4446', 0, 0, 0, { metalness: 0.6 });
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.42), new THREE.MeshBasicMaterial({ color: '#9fe8ff', toneMapped: false }));
      scr.rotation.y = Math.PI / 2;
      scr.position.set(0.02, 0.26, 0);
      lid.add(scr);
    }
    if (y.props.includes('flag')) {
      cyl(desk, 0.01, 0.01, 0.5, C.ink, 0.2, 0.91, 0.75, { seg: 4 });
      ['#1a1a1a', '#dd2222', '#ffcc00'].forEach((c, i) => box(desk, 0.02, 0.07, 0.3, c, 0.21, 1.33 - i * 0.07, 0.6));
    }
    if (y.props.includes('books')) {
      ['#7b2f2f', '#3f6f6a', '#c9a227', '#5b6f8f'].forEach((c, i) => box(desk, 0.4, 0.09, 0.28, c, 0.2, 0.91 + i * 0.09, 0.55 - (y.props.includes('flag') ? 1.1 : 0), { ry: i * 0.2 }));
    }
    // sticky note on the back wall
    box(g, 0.5, 0.5, 0.02, '#ffe27a', -4.8, 1.4, -D / 2 + 0.02, { emissive: '#ffe27a', emissiveIntensity: 0.15 });

    // the open floor props
    if (y.props.includes('cap')) {
      cyl(g, 0.4, 0.45, 0.9, '#2f4a4c', 3.4, 0, 1.8, { seg: 8 });
      box(g, 0.7, 0.04, 0.7, C.ink, 3.4, 1.12, 1.8, { ry: 0.6 });
      cyl(g, 0.22, 0.24, 0.2, C.ink, 3.4, 0.92, 1.8, { seg: 10 });
      box(g, 0.02, 0.3, 0.02, '#c9a227', 3.7, 0.84, 2.0);
    }
    if (y.props.includes('trophy')) {
      cyl(g, 0.35, 0.4, 0.9, '#2f4a4c', 3.4, 0, 1.8, { seg: 8 });
      cyl(g, 0.12, 0.16, 0.12, C.brass, 3.4, 0.9, 1.8, { metalness: 0.8, roughness: 0.2 });
      cyl(g, 0.03, 0.03, 0.2, C.brass, 3.4, 1.02, 1.8, { metalness: 0.8 });
      cyl(g, 0.26, 0.1, 0.34, C.brass, 3.4, 1.2, 1.8, { metalness: 0.8, roughness: 0.2 });
    }
    if (y.props.includes('chess')) {
      cyl(g, 0.05, 0.05, 0.75, C.ink, 3.2, 0, 1.6, { seg: 6 });
      const board = canvasPanel(0.9, 0.9, 256, (ctx, w) => {
        const s = w / 8;
        for (let r = 0; r < 8; r++)
          for (let c = 0; c < 8; c++) {
            ctx.fillStyle = (r + c) % 2 ? '#7b5a3a' : '#f0e2c6';
            ctx.fillRect(c * s, r * s, s, s);
          }
      });
      board.mesh.rotation.x = -Math.PI / 2;
      board.mesh.position.set(3.2, 0.78, 1.6);
      g.add(board.mesh);
      box(g, 0.95, 0.03, 0.95, C.wood, 3.2, 0.74, 1.6);
      [[-0.3, -0.3], [0.1, 0.2], [0.3, -0.1]].forEach(([dx, dz], i) => cyl(g, 0.04, 0.06, 0.18, i % 2 ? '#f7f7ef' : C.ink, 3.2 + dx, 0.78, 1.6 + dz, { seg: 8 }));
      sphere(g, 0.05, '#f7f7ef', 3.3, 1.0, 1.7);
    }
    if (y.props.includes('plant')) plant(g, 4.8, -3.8, 1, y.palette.accent);
    if (y.props.includes('boxes')) {
      box(g, 0.9, 0.7, 0.9, '#b98a5e', 4.4, 0, 3.4, { ry: 0.2 });
      box(g, 0.7, 0.5, 0.7, '#a8794e', 4.5, 0.7, 3.3, { ry: -0.15 });
      box(g, 0.8, 0.6, 0.8, '#b98a5e', 3.2, 0, 3.8, { ry: 0.5 });
    }
    // cobwebs for older years
    if (y.light < 0.4) {
      for (let i = 0; i < 3; i++) {
        const web = new THREE.Mesh(new THREE.CircleGeometry(0.6, 3), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.12, side: THREE.DoubleSide }));
        web.position.set(-W / 2 + 0.05, 3.6, -D / 2 + 0.05 + i * 3);
        web.rotation.y = Math.PI / 2;
        g.add(web);
      }
    }
  };

  const drawCrt = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
    ctx.fillStyle = '#031208';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#46ff9a';
    ctx.font = `600 ${h * 0.055}px ui-monospace, monospace`;
    FIRST_PROGRAM.split('\n').forEach((l, i) => {
      ctx.fillStyle = l.startsWith('main.c') ? '#ff6a4d' : '#46ff9a';
      ctx.fillText(l, w * 0.05, h * (0.1 + i * 0.085));
    });
    if (Math.floor(t * 2) % 2) ctx.fillRect(w * 0.05, h * 0.9, w * 0.03, h * 0.05);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 2);
  };

  const applyLight = (y: YearRoom) => {
    hemi.intensity = 0.08 + y.light * 1.0;
    key.intensity = y.light * 1.3;
    bulbLight.intensity = 1 + y.light * 6;
    (bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.3 + y.light * 2;
    engine.player.flashlight.intensity = y.light < 0.45 ? 40 : 0;
    (motes.points.material as THREE.PointsMaterial).opacity = 0.2 + (1 - y.light) * 0.6;
  };

  const goYear = (idx: number) => {
    yearIdx = idx;
    const y = YEARS[idx];
    buildYear(y);
    applyLight(y);
    const visited = store.get().progress.yearsVisited;
    if (!visited.includes(y.year)) {
      const next = [...visited, y.year];
      store.progress({ yearsVisited: next });
      if (YEARS.every((yy) => next.includes(yy.year))) store.achieve('timetravel');
    }
  };

  const onYear = (e: Event) => {
    const idx = (e as CustomEvent).detail as number;
    store.ui({ fading: true, overlay: null });
    audio.sfx('door');
    setTimeout(() => {
      goYear(idx);
      store.ui({ fading: false });
      audio.sfx('ding');
    }, 500);
  };

  buildYear(YEARS[0]);

  let crtT = 0;
  const room: Room = {
    id: 'archive',
    floorLabel: FLOOR_NO.archive,
    group,
    bounds: { minX: -W / 2 + 0.3, maxX: W / 2 - 0.2, minZ: -D / 2 + 0.3, maxZ: D / 2 - 0.2 },
    get colliders() {
      const y = YEARS[yearIdx];
      if (y.props.includes('crt'))
        return [
          { x: 0, z: 0.55, w: 1.3, d: 1.1 },
          { x: 0.2, z: -3.7, w: 0.8, d: 0.8 },
        ];
      return [
        { x: -4.6, z: 1.4, w: 1.5, d: 2.3 },
        { x: 0.2, z: -3.7, w: 0.8, d: 0.8 },
        { x: 3.3, z: 1.7, w: 0.9, d: 0.9 },
        { x: 4.2, z: 3.5, w: 2.0, d: 1.4 },
        { x: 4.8, z: -3.8, w: 0.7, d: 0.7 },
      ];
    },
    interactables: [
      {
        id: 'lift',
        pos: new THREE.Vector3(2.6, 0, -4.1),
        height: 3.7,
        label: 'Call the lift',
        action: () => store.open({ kind: 'lift' }),
      },
      {
        id: 'dial',
        pos: new THREE.Vector3(0.2, 0, -2.7),
        height: 2.6,
        label: () => `Turn the year dial (now: ${YEARS[yearIdx].year})`,
        action: () => {
          audio.sfx('open');
          store.open({ kind: 'dial' });
        },
      },
      {
        id: 'memory',
        pos: new THREE.Vector3(-3.4, 0, 1.4),
        height: 1.8,
        enabled: () => !YEARS[yearIdx].props.includes('crt'),
        label: () => `Look through ${YEARS[yearIdx].year}`,
        action: () => {
          audio.sfx('open');
          store.open({ kind: 'year', year: YEARS[yearIdx].year });
        },
      },
      {
        id: 'sticky',
        pos: new THREE.Vector3(-4.8, 0, -3.9),
        height: 2.2,
        enabled: () => !YEARS[yearIdx].props.includes('crt'),
        label: "Read the year's sticky note",
        action: () => {
          audio.sfx('open');
          const y = YEARS[yearIdx];
          store.open({ kind: 'message', title: `“${y.lesson}”`, body: `The biggest lesson of ${y.year}, stuck to the wall in Anbu's handwriting.` });
        },
      },
      {
        id: 'crt',
        pos: new THREE.Vector3(0, 0, 1.7),
        height: 2.2,
        enabled: () => YEARS[yearIdx].props.includes('crt'),
        label: 'Look at the glowing CRT',
        action: () => {
          audio.sfx('open');
          store.open({ kind: 'crt' });
          store.achieve('helloworld');
          store.stamp('archive');
        },
      },
    ],
    spawn: { x: 2.6, z: -3.6 },
    bg: '#0b0d0c',
    zoom: 6,
    enter() {
      window.addEventListener('tb:year', onYear);
      goYear(yearIdx);
      if (store.get().ui.started) audio.loop('hum');
    },
    exit() {
      window.removeEventListener('tb:year', onYear);
      engine.player.flashlight.intensity = 0;
      audio.stop('hum');
    },
    update(dt, t) {
      motes.update(t);
      dial.rotation.y += (-(yearIdx / YEARS.length) * Math.PI * 2 - dial.rotation.y) * Math.min(1, dt * 5);
      bulb.position.x = Math.sin(t * 0.8) * 0.05;
      bulbLight.position.x = bulb.position.x;
      if (YEARS[yearIdx].light < 0.3) bulbLight.intensity = (1 + YEARS[yearIdx].light * 6) * (Math.random() < 0.03 ? 0.2 : 1);
      // flashlight follows the player's facing
      const fl = engine.player.flashlight;
      fl.target.position.set(0, 0, 3);
      if (crtScreen) {
        crtT -= dt;
        if (crtT < 0) {
          crtT = 0.25;
          crtScreen.redraw((ctx, w, h) => drawCrt(ctx, w, h, t));
        }
      }
      lift.button.scale.setScalar(1 + Math.sin(t * 3) * 0.15);
    },
  };
  return room;
}

