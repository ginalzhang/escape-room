import type { EncounterDefinition, EncounterState, Hazard, Point, Point3 } from './encounterTypes';

export const ARENA = { halfWidth: 10.8, front: -0.8, back: 11.5, speed: 5.8, range: 21 };
export const WAVE_HALF_SPAN = ARENA.halfWidth + 2.4;
export const WAVE_SPEED = 13.5;
export const SCISSOR_HALF_SPAN = ARENA.halfWidth + 0.7;
export const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const hazardProgress = (hazard: Hazard, time: number) => (time - hazard.start - hazard.warning) / hazard.duration;
export const waveX = (hazard: Hazard, time: number) => hazard.direction * WAVE_HALF_SPAN * (clamp(hazardProgress(hazard, time)) * 2 - 1);
export const scissorAngle = (hazard: Hazard, time: number) => 0.56 * (1 - clamp(hazardProgress(hazard, time))) + 0.03;

/** Rendering and collisions share these exact attack shapes. */
export function hazardContains(hazard: Hazard, point: Point, time: number): boolean {
  const progress = hazardProgress(hazard, time);
  if (progress < 0 || progress > 1) return false;
  if (hazard.kind === 'book') return distance(point, hazard.at) < 1.35;
  if (hazard.kind === 'wave') {
    return Math.abs(point.z - hazard.at.z) < 0.85 && Math.abs(point.x - waveX(hazard, time)) < 1.1;
  }
  const angle = scissorAngle(hazard, time);
  return [-1, 1].some(side => {
    const x = point.x - hazard.at.x;
    const z = point.z - hazard.at.z;
    const along = x * Math.cos(angle) + z * Math.sin(angle) * side;
    const across = z * Math.cos(angle) - x * Math.sin(angle) * side;
    return Math.abs(along) < SCISSOR_HALF_SPAN && Math.abs(across) < 0.65;
  });
}

export function getEncounterTarget(config: EncounterDefinition, state: EncounterState): { id: string; at: Point3 } | null {
  if (!state.ready || state.phase === 'falling' || state.phase === 'complete') return null;
  if (state.phase === 'shield' && state.time < state.guardUntil) return null;
  if (state.phase === 'finisher') {
    return state.time - state.phaseAt < 1.3 ? null : { id: config.targetIds.finisher, at: { x: 0, y: 6.8, z: -3.6 } };
  }
  if (state.exposedUntil > state.time) {
    return { id: config.targetIds.weakspot, at: { x: state.boss.x, y: 2.8, z: state.boss.z + 1.3 } };
  }
  return state.phase === 'shield'
    ? { id: config.targetIds.shield, at: { x: state.boss.x, y: 2.1, z: state.boss.z + 1.4 } }
    : null;
}

export function movePlayer(point: Point, x: number, z: number, delta: number): Point {
  const length = Math.max(1, Math.hypot(x, z));
  return {
    x: clamp(point.x + x / length * ARENA.speed * delta, -ARENA.halfWidth, ARENA.halfWidth),
    z: clamp(point.z + z / length * ARENA.speed * delta, ARENA.front, ARENA.back),
  };
}
