import * as THREE from 'three';

export const C = {
  bg: '#f4f3ee',
  paper: '#fcfcf9',
  ink: '#1d292b',
  muted: '#697478',
  accent: '#dd784b',
  accentDeep: '#b65631',
  line: '#d9dfd9',
  dark: '#172325',
  sage: '#e9ede8',
  sageDeep: '#cbd4ca',
  teal: '#2f4a4c',
  tealLight: '#4f6f6d',
  brass: '#c9a227',
  wood: '#8a5a3b',
  woodLight: '#b98a5e',
};

const matCache = new Map<string, THREE.Material>();

export interface MatOpts {
  emissive?: string;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  opacity?: number;
  side?: THREE.Side;
}

export function mat(color: string, o: MatOpts = {}): THREE.MeshStandardMaterial {
  const key = color + JSON.stringify(o);
  let m = matCache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: o.roughness ?? 0.85,
      metalness: o.metalness ?? 0.02,
      flatShading: true,
      emissive: new THREE.Color(o.emissive ?? '#000000'),
      emissiveIntensity: o.emissiveIntensity ?? 1,
      transparent: o.opacity !== undefined,
      opacity: o.opacity ?? 1,
      side: o.side ?? THREE.FrontSide,
    });
    matCache.set(key, m);
  }
  return m;
}

/** A unique (uncached) material, for things we animate. */
export function ownMat(color: string, o: MatOpts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.roughness ?? 0.85,
    metalness: o.metalness ?? 0.02,
    flatShading: true,
    emissive: new THREE.Color(o.emissive ?? '#000000'),
    emissiveIntensity: o.emissiveIntensity ?? 1,
    transparent: o.opacity !== undefined,
    opacity: o.opacity ?? 1,
    side: o.side ?? THREE.FrontSide,
  });
}

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
boxGeo.translate(0, 0.5, 0);

/** Box resting on y (base at y). */
export function box(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  color: string | THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  o: MatOpts & { cast?: boolean; receive?: boolean; ry?: number } = {},
) {
  const m = new THREE.Mesh(boxGeo, typeof color === 'string' ? mat(color, o) : color);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  if (o.ry) m.rotation.y = o.ry;
  m.castShadow = o.cast ?? true;
  m.receiveShadow = o.receive ?? true;
  parent.add(m);
  return m;
}

export function cyl(
  parent: THREE.Object3D,
  rt: number,
  rb: number,
  h: number,
  color: string | THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  o: MatOpts & { seg?: number; cast?: boolean } = {},
) {
  const g = new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 12);
  g.translate(0, h / 2, 0);
  const m = new THREE.Mesh(g, typeof color === 'string' ? mat(color, o) : color);
  m.position.set(x, y, z);
  m.castShadow = o.cast ?? true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function sphere(
  parent: THREE.Object3D,
  r: number,
  color: string | THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  o: MatOpts & { detail?: number; cast?: boolean } = {},
) {
  const m = new THREE.Mesh(
    new THREE.IcosahedronGeometry(r, o.detail ?? 1),
    typeof color === 'string' ? mat(color, o) : color,
  );
  m.position.set(x, y, z);
  m.castShadow = o.cast ?? true;
  parent.add(m);
  return m;
}

/* ------------------------------------------------------------------ */
/* Text                                                                */
/* ------------------------------------------------------------------ */

export interface LabelOpts {
  size?: number; // world height of the label
  color?: string;
  bg?: string | null;
  font?: string;
  weight?: number;
  padding?: number;
  border?: string;
  tracking?: number;
  serif?: boolean;
}

/** A camera-facing text sprite. */
export function label(text: string, o: LabelOpts = {}) {
  const { canvas, aspect } = textCanvas(text, o);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const sm = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
  const s = new THREE.Sprite(sm);
  const h = o.size ?? 0.45;
  s.scale.set(h * aspect, h, 1);
  s.renderOrder = 10;
  return s;
}

export function textCanvas(text: string, o: LabelOpts = {}) {
  const scale = 4;
  const fontPx = 28 * scale;
  const pad = (o.padding ?? 14) * scale;
  const font = o.serif
    ? `${o.weight ?? 400} ${fontPx}px Georgia, 'Times New Roman', serif`
    : `${o.weight ?? 800} ${fontPx}px Inter, ui-sans-serif, system-ui, 'Segoe UI', sans-serif`;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d')!;
  ctx.font = font;
  const tracking = (o.tracking ?? (o.serif ? 0 : 0.12)) * fontPx;
  const chars = [...text];
  const w = chars.reduce((a, ch) => a + ctx.measureText(ch).width + tracking, 0) - tracking;
  c.width = Math.ceil(w + pad * 2);
  c.height = Math.ceil(fontPx * 1.5 + pad);
  ctx.font = font;
  if (o.bg !== null) {
    ctx.fillStyle = o.bg ?? 'rgba(23,35,37,0.88)';
    roundRect(ctx, 0, 0, c.width, c.height, 10 * scale);
    ctx.fill();
    if (o.border) {
      ctx.strokeStyle = o.border;
      ctx.lineWidth = 3 * scale;
      roundRect(ctx, 1.5 * scale, 1.5 * scale, c.width - 3 * scale, c.height - 3 * scale, 9 * scale);
      ctx.stroke();
    }
  }
  ctx.fillStyle = o.color ?? '#f7f7ef';
  ctx.textBaseline = 'middle';
  let x = pad;
  for (const ch of chars) {
    ctx.fillText(ch, x, c.height / 2 + fontPx * 0.04);
    x += ctx.measureText(ch).width + tracking;
  }
  return { canvas: c, aspect: c.width / c.height };
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A flat textured panel (for screens, posters, signage). Drawn with a callback. */
export function canvasPanel(
  w: number,
  h: number,
  px: number,
  draw: (ctx: CanvasRenderingContext2D, cw: number, ch: number) => void,
  o: { emissive?: boolean; transparent?: boolean } = {},
) {
  const c = document.createElement('canvas');
  c.width = px;
  c.height = Math.round((px * h) / w);
  const ctx = c.getContext('2d')!;
  draw(ctx, c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = o.emissive
    ? new THREE.MeshBasicMaterial({ map: tex, transparent: !!o.transparent, toneMapped: false })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, transparent: !!o.transparent });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  return {
    mesh,
    redraw: (fn: (ctx: CanvasRenderingContext2D, cw: number, ch: number) => void) => {
      fn(ctx, c.width, c.height);
      tex.needsUpdate = true;
    },
  };
}

/* ------------------------------------------------------------------ */
/* Room shell                                                          */
/* ------------------------------------------------------------------ */

export interface ShellOpts {
  w: number;
  d: number;
  wallH?: number;
  floor: string;
  floor2?: string; // checker
  wall: string;
  wallTrim?: string;
  slab?: string;
  tile?: number;
  noWalls?: boolean;
}

/** Floor slab plus two back walls (iso cut-away diorama). */
export function shell(parent: THREE.Object3D, o: ShellOpts) {
  const { w, d } = o;
  const wallH = o.wallH ?? 4.2;
  const g = new THREE.Group();
  parent.add(g);
  // slab
  box(g, w + 0.6, 0.8, d + 0.6, o.slab ?? C.dark, 0, -0.86, 0, { cast: false });
  // floor
  if (o.floor2) {
    const t = o.tile ?? 1;
    const tex = checker(o.floor, o.floor2);
    tex.repeat.set(w / t / 2, d / t / 2);
    const fm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), fm);
    f.rotation.x = -Math.PI / 2;
    f.receiveShadow = true;
    g.add(f);
  } else {
    box(g, w, 0.02, d, o.floor, 0, -0.02, 0, { cast: false });
  }
  if (!o.noWalls) {
    // back-left wall (x = -w/2) and back-right wall (z = -d/2)
    box(g, 0.3, wallH, d + 0.3, o.wall, -w / 2 - 0.15, 0, -0.15, { cast: false });
    box(g, w, wallH, 0.3, o.wall, 0, 0, -d / 2 - 0.15, { cast: false });
    const trim = o.wallTrim ?? C.ink;
    box(g, 0.34, 0.18, d + 0.34, trim, -w / 2 - 0.15, 0, -0.15, { cast: false });
    box(g, w, 0.18, 0.34, trim, 0, 0, -d / 2 - 0.15, { cast: false });
    // wall caps
    box(g, 0.36, 0.08, d + 0.36, trim, -w / 2 - 0.15, wallH, -0.15, { cast: false });
    box(g, w + 0.06, 0.08, 0.36, trim, 0, wallH, -d / 2 - 0.15, { cast: false });
  }
  return g;
}

export function checker(a: string, b: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = b;
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillRect(32, 32, 32, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ------------------------------------------------------------------ */
/* Common props                                                        */
/* ------------------------------------------------------------------ */

/** The lift door, placed on the back-right wall at x. Returns the door group. */
export function liftDoor(parent: THREE.Object3D, x: number, wallZ: number, floorLabel: string, o: { lit?: boolean } = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, wallZ + 0.02);
  parent.add(g);
  box(g, 2.3, 3.1, 0.12, C.brass, 0, 0, 0, { metalness: 0.6, roughness: 0.35 });
  const left = box(g, 0.98, 2.8, 0.1, '#8d9a98', -0.5, 0, 0.08, { metalness: 0.7, roughness: 0.3 });
  const right = box(g, 0.98, 2.8, 0.1, '#8d9a98', 0.5, 0, 0.08, { metalness: 0.7, roughness: 0.3 });
  box(g, 0.02, 2.8, 0.12, C.ink, 0, 0, 0.1);
  // indicator
  const ind = canvasPanel(1.1, 0.34, 256, (ctx, w, h) => {
    ctx.fillStyle = '#100c08';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ff9a5c';
    ctx.font = `800 ${h * 0.62}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(floorLabel, w / 2, h / 2 + 2);
  }, { emissive: true });
  ind.mesh.position.set(0, 3.28, 0.08);
  g.add(ind.mesh);
  box(g, 1.3, 0.46, 0.08, C.ink, 0, 3.05, 0.02);
  // call button
  const btn = sphere(g, 0.07, o.lit ? C.accent : '#ffcf9e', 1.4, 1.3, 0.08, {
    emissive: C.accent,
    emissiveIntensity: 2,
  });
  box(g, 0.22, 0.36, 0.05, C.ink, 1.4, 1.12, 0.05);
  return { group: g, left, right, button: btn };
}

export function plant(parent: THREE.Object3D, x: number, z: number, s = 1, pot = C.accent) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(s);
  parent.add(g);
  cyl(g, 0.32, 0.24, 0.55, pot, 0, 0, 0, { seg: 8 });
  cyl(g, 0.28, 0.28, 0.04, '#3b2a20', 0, 0.52, 0, { seg: 8, cast: false });
  const leaf = mat('#3f7a55');
  const leaf2 = mat('#5c9a68');
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const l = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.9, 4), i % 2 ? leaf : leaf2);
    l.position.set(Math.cos(a) * 0.12, 0.95, Math.sin(a) * 0.12);
    l.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    l.castShadow = true;
    g.add(l);
  }
  return g;
}

export function lamp(parent: THREE.Object3D, x: number, z: number, color = '#ffd29a', intensity = 6) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  parent.add(g);
  cyl(g, 0.2, 0.25, 0.06, C.ink, 0, 0, 0);
  cyl(g, 0.03, 0.03, 1.5, C.ink, 0, 0.06, 0);
  cyl(g, 0.18, 0.34, 0.42, C.paper, 0, 1.45, 0, { emissive: color, emissiveIntensity: 0.6 });
  const l = new THREE.PointLight(color, intensity, 6, 1.6);
  l.position.set(0, 1.6, 0);
  g.add(l);
  return g;
}

export function rug(parent: THREE.Object3D, w: number, d: number, color: string, x: number, z: number, border = C.paper) {
  box(parent, w + 0.16, 0.02, d + 0.16, border, x, 0, z, { cast: false });
  box(parent, w, 0.03, d, color, x, 0, z, { cast: false });
}

/* ------------------------------------------------------------------ */
/* Particles                                                           */
/* ------------------------------------------------------------------ */

export function dust(parent: THREE.Object3D, n: number, w: number, h: number, d: number, color = '#ffffff', size = 0.05, opacity = 0.5) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3);
  const seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * w;
    pos[i * 3 + 1] = Math.random() * h;
    pos[i * 3 + 2] = (Math.random() - 0.5) * d;
    seed[i] = Math.random() * 100;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false, sizeAttenuation: true });
  const p = new THREE.Points(g, m);
  parent.add(p);
  const base = pos.slice();
  return {
    points: p,
    update(t: number) {
      for (let i = 0; i < n; i++) {
        const s = seed[i];
        pos[i * 3] = base[i * 3] + Math.sin(t * 0.3 + s) * 0.3;
        pos[i * 3 + 1] = (base[i * 3 + 1] + t * 0.08 + s) % h;
        pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.25 + s) * 0.3;
      }
      g.attributes.position.needsUpdate = true;
    },
  };
}

/** Simple burst particle system (smoke, sparks, confetti). */
export class Bursts {
  group = new THREE.Group();
  items: { mesh: THREE.Mesh; v: THREE.Vector3; life: number; max: number; grow: number; grav: number }[] = [];
  constructor(parent: THREE.Object3D) {
    parent.add(this.group);
  }
  emit(
    at: THREE.Vector3,
    n: number,
    o: { color: string; size?: number; speed?: number; up?: number; life?: number; grow?: number; grav?: number; emissive?: boolean; opacity?: number },
  ) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.MeshStandardMaterial({
        color: o.color,
        emissive: o.emissive ? new THREE.Color(o.color) : new THREE.Color('#000'),
        emissiveIntensity: o.emissive ? 2 : 0,
        transparent: true,
        opacity: o.opacity ?? 0.9,
        flatShading: true,
      });
      const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(o.size ?? 0.1, 0), m);
      mesh.position.copy(at);
      const sp = o.speed ?? 1.5;
      const v = new THREE.Vector3((Math.random() - 0.5) * sp, (o.up ?? 1) * (0.5 + Math.random()) * sp, (Math.random() - 0.5) * sp);
      const life = (o.life ?? 1.2) * (0.6 + Math.random() * 0.6);
      this.group.add(mesh);
      this.items.push({ mesh, v, life, max: life, grow: o.grow ?? 0, grav: o.grav ?? 0 });
    }
  }
  update(dt: number) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.life -= dt;
      p.v.y -= p.grav * dt;
      p.mesh.position.addScaledVector(p.v, dt);
      p.mesh.scale.multiplyScalar(1 + p.grow * dt);
      p.mesh.rotation.x += dt * 2;
      (p.mesh.material as THREE.MeshStandardMaterial).opacity = Math.max(0, p.life / p.max) * 0.9;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.items.splice(i, 1);
      }
    }
  }
}

/** Glowing "item" pickup marker: bobbing + spinning. */
export function pickupGlow(parent: THREE.Object3D, x: number, y: number, z: number, color = C.accent) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.03, 6, 24),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, toneMapped: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, 0.04, z);
  parent.add(ring);
  return ring;
}
