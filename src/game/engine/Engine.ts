import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { audio } from '../audio';
import type { PortfolioData, RoomId } from '../content';
import { store } from '../store';
import { Player } from './Player';
import type { Interactable, Room, RoomFactory } from './types';

const ISO = new THREE.Vector3(1, 1.18, 1).normalize();

const FilmShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, vignette: { value: 0.32 }, grain: { value: 0.022 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time; uniform float vignette; uniform float grain; varying vec2 vUv;
    float rand(vec2 co){ return fract(sin(dot(co, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = vUv - 0.5;
      float v = smoothstep(0.85, 0.2, length(d) * (1.0 + vignette));
      c.rgb *= mix(1.0 - vignette, 1.0, v);
      c.rgb += (rand(vUv * 1000.0 + time) - 0.5) * grain;
      gl_FragColor = c;
    }`,
};

export class Engine {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.OrthographicCamera;
  composer: EffectComposer;
  renderPass: RenderPass;
  bloom: UnrealBloomPass;
  film: ShaderPass;
  player = new Player();
  room: Room | null = null;
  rooms = new Map<RoomId, Room>();
  factories: Record<string, RoomFactory>;
  data: PortfolioData;
  clock = new THREE.Clock();
  keys = new Set<string>();
  input = new THREE.Vector2();
  camTarget = new THREE.Vector3();
  zoom = 7;
  attract = true;
  marker: THREE.Mesh;
  hintMarkers = new Map<Interactable, THREE.Mesh>();
  nearest: Interactable | null = null;
  raycaster = new THREE.Raycaster();
  ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  frame = 0;
  running = true;
  lastPrompt: string | null = null;
  fpsSamples: number[] = [];
  transitioning = false;
  container: HTMLElement;

  constructor(container: HTMLElement, data: PortfolioData, factories: Record<string, RoomFactory>) {
    this.container = container;
    this.data = data;
    this.factories = factories;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.touchAction = 'none';

    this.camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 400);
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.55, 0.45, 0.86);
    this.composer.addPass(this.bloom);
    this.film = new ShaderPass(FilmShader);
    this.composer.addPass(this.film);
    this.composer.addPass(new OutputPass());

    this.scene.add(this.player.group);

    // interaction marker
    this.marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshBasicMaterial({ color: '#ffb27f', toneMapped: false }),
    );
    this.marker.visible = false;
    this.scene.add(this.marker);

    this.resize();
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointer);
    this.renderer.setAnimationLoop(this.tick);
  }

  /* ---------------------------------------------------------------- */

  resize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloom.resolution.set(w / 2, h / 2);
    this.applyZoom();
    const cam = this.room?.camera as THREE.PerspectiveCamera | undefined;
    if (cam && (cam as any).isPerspectiveCamera) {
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    }
  };

  applyZoom() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / h;
    let half = this.zoom;
    if (aspect < 1) half = this.zoom / Math.max(aspect, 0.5) * 0.8;
    this.camera.left = -half * aspect;
    this.camera.right = half * aspect;
    this.camera.top = half;
    this.camera.bottom = -half;
    this.camera.updateProjectionMatrix();
  }

  setQuality(q: 'high' | 'low') {
    store.ui({ quality: q });
    this.bloom.enabled = q === 'high';
    this.film.enabled = q === 'high';
    this.renderer.shadowMap.enabled = q === 'high';
    this.renderer.setPixelRatio(q === 'high' ? Math.min(window.devicePixelRatio, 2) : 1);
    this.scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (m) m.needsUpdate = true;
    });
    this.resize();
  }

  /* ---------------------------------------------------------------- */

  getRoom(id: RoomId) {
    let r = this.rooms.get(id);
    if (!r) {
      r = this.factories[id](this);
      this.rooms.set(id, r);
    }
    return r;
  }

  mount(id: RoomId, spawn?: { x: number; z: number }) {
    if (this.room) {
      this.room.exit?.();
      this.scene.remove(this.room.group);
      this.room.ambience?.forEach((a) => audio.stop(a));
      this.clearHints();
    }
    const r = this.getRoom(id);
    this.room = r;
    this.scene.add(r.group);
    this.scene.background = new THREE.Color(r.bg);
    this.scene.fog = r.fog ? new THREE.Fog(r.fog.color, r.fog.near, r.fog.far) : null;
    this.renderer.toneMappingExposure = r.exposure ?? 1.05;
    const s = spawn ?? r.spawn;
    this.player.pos.set(s.x, 0, s.z);
    this.player.vel.set(0, 0, 0);
    this.player.target = null;
    this.player.group.visible = !r.hidePlayer;
    this.zoom = r.zoom ?? 7;
    this.applyZoom();
    this.renderPass.camera = r.camera ?? this.camera;
    this.camTarget.set(s.x * 0.5, 0, s.z * 0.5);
    this.player.flashlight.intensity = 0;
    r.enter?.();
    if (store.get().ui.started) r.ambience?.forEach((a) => audio.loop(a));
    store.ui({ room: id });
    this.resize();
  }

  goTo(id: RoomId, spawn?: { x: number; z: number }) {
    if (this.transitioning) return;
    if (!this.factories[id]) {
      store.toast('Under construction', 'Scaffolding is still on this floor.', '🚧');
      return;
    }
    this.transitioning = true;
    store.ui({ fading: true, overlay: null, prompt: null });
    audio.sfx('door');
    setTimeout(() => {
      this.mount(id, spawn);
      setTimeout(() => {
        store.ui({ fading: false });
        this.transitioning = false;
        audio.sfx('ding');
      }, 120);
    }, 520);
  }

  start() {
    this.attract = false;
    store.ui({ started: true });
    audio.init();
    this.room?.ambience?.forEach((a) => audio.loop(a));
    store.achieve('spawned');
    store.progress((p) => ({ visits: p.visits + 1 }));
  }

  /* ---------------------------------------------------------------- */

  get inputBlocked() {
    const ui = store.get().ui;
    return !ui.started || !!ui.overlay || ui.fading || ui.credits || ui.express || !!this.room?.noInput;
  }

  onKeyDown = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    const ui = store.get().ui;
    if (!ui.started) return;
    if (e.code === 'Escape') {
      if (ui.overlay) {
        store.close();
        audio.sfx('close');
      } else store.open({ kind: 'menu' });
      return;
    }
    if (e.code === 'KeyM') {
      const m = !ui.muted;
      store.ui({ muted: m });
      audio.setMuted(m);
      return;
    }
    if (e.code === 'KeyR' && !ui.overlay && !ui.credits) {
      this.recruiterExpress();
      return;
    }
    if (this.inputBlocked) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (this.room?.onKey?.(e.code)) return;
    if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
      this.interact();
      return;
    }
    this.keys.add(e.code);
  };

  onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  onBlur = () => this.keys.clear();

  onPointer = (e: PointerEvent) => {
    if (this.inputBlocked) return;
    audio.init();
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.renderPass.camera as THREE.Camera);
    const p = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.ground, p)) return;
    // tapped near an interactable? walk there and use it
    let best: Interactable | null = null;
    let bd = 1.4;
    for (const it of this.room?.interactables ?? []) {
      if (it.enabled && !it.enabled()) continue;
      // compare against the projected marker point too (taps land on tall objects)
      const d = Math.hypot(it.pos.x - p.x, it.pos.z - p.z);
      if (d < bd) {
        bd = d;
        best = it;
      }
    }
    const b = this.room!.bounds;
    const clamp = (v: number, a: number, z: number) => Math.max(a + 0.4, Math.min(z - 0.4, v));
    if (best) {
      const it = best;
      const toward = new THREE.Vector3().subVectors(this.player.pos, it.pos).setY(0);
      const dist = toward.length();
      const stop = Math.min((it.radius ?? 1.6) * 0.7, dist);
      toward.normalize().multiplyScalar(stop);
      this.player.target = new THREE.Vector3(clamp(it.pos.x + toward.x, b.minX, b.maxX), 0, clamp(it.pos.z + toward.z, b.minZ, b.maxZ));
      this.player.onArrive = () => {
        if (!this.inputBlocked) it.action();
      };
    } else {
      this.player.target = new THREE.Vector3(clamp(p.x, b.minX, b.maxX), 0, clamp(p.z, b.minZ, b.maxZ));
      this.player.onArrive = null;
    }
  };

  interact() {
    if (this.nearest) {
      audio.sfx('blip');
      this.nearest.action();
    }
  }

  recruiterExpress() {
    store.achieve('express');
    store.ui({ express: true, overlay: null });
    audio.sfx('ding');
    setTimeout(() => {
      window.location.href = '/resume?express=1';
    }, 2600);
  }

  /* ---------------------------------------------------------------- */

  tick = () => {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    const room = this.room;
    if (!room) return;
    this.frame++;

    // auto quality: sample the first seconds of play
    if (store.get().ui.started && this.fpsSamples.length < 180) {
      this.fpsSamples.push(dt);
      if (this.fpsSamples.length === 180) {
        const avg = this.fpsSamples.slice(30).reduce((a, b) => a + b, 0) / 150;
        if (avg > 1 / 26 && store.get().ui.quality === 'high') this.setQuality('low');
      }
    }

    // input
    this.input.set(0, 0);
    if (!this.inputBlocked) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) this.input.y += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) this.input.y -= 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) this.input.x -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) this.input.x += 1;
    } else {
      this.player.target = null;
    }
    const ui = store.get().ui;
    const speedMul = ui.boost > performance.now() ? 1.7 : 1;
    if (!room.hidePlayer) this.player.update(dt, this.input, room, speedMul);

    room.update(dt, t);
    this.updateInteract(t);

    // camera
    if (!room.camera) {
      const b = room.bounds;
      const cx = (b.minX + b.maxX) / 2;
      const cz = (b.minZ + b.maxZ) / 2;
      const want = this.attract
        ? new THREE.Vector3(cx + Math.sin(t * 0.15) * 1.2, 1.4, cz + Math.cos(t * 0.15) * 1.2)
        : new THREE.Vector3(cx + (this.player.pos.x - cx) * 0.55, 1.4, cz + (this.player.pos.z - cz) * 0.55);
      this.camTarget.lerp(want, Math.min(1, dt * 3));
      const camPos = this.camTarget.clone().addScaledVector(ISO, 60);
      if (ui.shake > 0) {
        camPos.x += (Math.random() - 0.5) * ui.shake;
        camPos.y += (Math.random() - 0.5) * ui.shake;
      }
      this.camera.position.copy(camPos);
      this.camera.lookAt(this.camTarget);
    }

    (this.film.uniforms as any).time.value = t;
    if (this.running) this.composer.render(dt);
  };

  updateInteract(t: number) {
    const room = this.room!;
    let best: Interactable | null = null;
    let bd = Infinity;
    const blocked = this.inputBlocked;
    for (const it of room.interactables) {
      const en = !it.enabled || it.enabled();
      let hm = this.hintMarkers.get(it);
      if (!hm) {
        hm = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.09, 0),
          new THREE.MeshBasicMaterial({ color: '#ffd0b0', transparent: true, opacity: 0.55, toneMapped: false }),
        );
        this.scene.add(hm);
        this.hintMarkers.set(it, hm);
      }
      hm.visible = en && store.get().ui.started;
      hm.position.set(it.pos.x, (it.height ?? 1.6) + Math.sin(t * 2 + it.pos.x) * 0.08, it.pos.z);
      hm.rotation.y = t;
      if (!en || room.hidePlayer) continue;
      const d = Math.hypot(it.pos.x - this.player.pos.x, it.pos.z - this.player.pos.z);
      if (d < (it.radius ?? 1.6) && d < bd) {
        bd = d;
        best = it;
      }
    }
    this.nearest = blocked ? null : best;
    if (this.nearest) {
      const it = this.nearest;
      this.marker.visible = true;
      this.marker.position.set(it.pos.x, (it.height ?? 1.6) + 0.35 + Math.sin(t * 5) * 0.1, it.pos.z);
      this.marker.rotation.y = t * 3;
      const hm = this.hintMarkers.get(it);
      if (hm) hm.visible = false;
    } else this.marker.visible = false;
    const prompt = this.nearest ? (typeof this.nearest.label === 'function' ? this.nearest.label() : this.nearest.label) : null;
    if (prompt !== this.lastPrompt) {
      this.lastPrompt = prompt;
      store.ui({ prompt });
    }
  }

  clearHints() {
    this.hintMarkers.forEach((m) => {
      this.scene.remove(m);
      m.geometry.dispose();
    });
    this.hintMarkers.clear();
    this.marker.visible = false;
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    audio.stopAll();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
