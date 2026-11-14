import type * as THREE from 'three';
import type { RoomId } from '../content';
import type { Engine } from './Engine';

export interface Collider {
  x: number;
  z: number;
  w: number;
  d: number;
}

export interface Interactable {
  id: string;
  pos: THREE.Vector3;
  radius?: number;
  height?: number; // marker height
  label: string | (() => string);
  enabled?: () => boolean;
  action: () => void;
}

export interface Room {
  id: RoomId;
  floorLabel: string;
  group: THREE.Group;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  colliders: Collider[];
  interactables: Interactable[];
  spawn: { x: number; z: number };
  bg: string;
  fog?: { color: string; near: number; far: number };
  zoom?: number;
  ambience?: ('rain' | 'alarm' | 'hum' | 'lofi' | 'wind' | 'boiler')[];
  camera?: THREE.Camera;
  hidePlayer?: boolean;
  noInput?: boolean;
  exposure?: number;
  update(dt: number, t: number): void;
  enter?(): void;
  exit?(): void;
  onKey?(code: string): boolean;
}

export type RoomFactory = (engine: Engine) => Room;
