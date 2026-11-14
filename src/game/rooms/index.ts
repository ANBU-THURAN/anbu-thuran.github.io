import type { RoomFactory } from '../engine/types';
import { apartment } from './apartment';
import { archive } from './archive';
import { boiler } from './boiler';
import { finale } from './finale';
import { kitchen } from './kitchen';
import { lab } from './lab';
import { lobby } from './lobby';
import { roof } from './roof';
import { server } from './server';

export const ROOMS: Record<string, RoomFactory> = {
  lobby,
  server,
  kitchen,
  lab,
  archive,
  boiler,
  apartment,
  roof,
  finale,
};
