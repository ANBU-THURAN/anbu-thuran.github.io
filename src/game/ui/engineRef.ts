import type { Engine } from '../engine/Engine';

export const engineRef: { current: Engine | null } = { current: null };
