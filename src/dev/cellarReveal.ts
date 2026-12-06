import type { RefObject } from 'react';

export type EntranceMotion = RefObject<{ elapsed: number }>;
export const REVEAL_SECONDS = 5.5;
const ease = (value: number) => { const p = Math.max(0, Math.min(1, value)); return p * p * (3 - 2 * p); };

export function cellarRevealPose(elapsed: number) {
  return {
    door: ease((elapsed - 0.15) / 0.7),
    rug: ease((elapsed - 0.95) / 1.2),
    hatch: ease((elapsed - 2.15) / 1),
    fall: ease((elapsed - 3.65) / 1.4),
    beat: elapsed < 1.4 ? 0 : elapsed < 3.4 ? 1 : 2,
  };
}
