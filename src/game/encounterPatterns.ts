import type { EncounterState, Hazard, HazardKind, Point } from './encounterTypes';
import { ARENA, clamp, WAVE_HALF_SPAN, WAVE_SPEED } from './encounterGeometry';

function addHazard(state: EncounterState, kind: HazardKind, at: Point, delay = 0, direction = 1) {
  const warning = kind === 'book' ? 1.5 : 1.4;
  const duration = kind === 'book' ? 0.3 : kind === 'wave' ? WAVE_HALF_SPAN * 2 / WAVE_SPEED : 1.65;
  const hazard: Hazard = {
    id: state.nextId++, kind, start: state.time + delay, warning, duration,
    at: { ...at }, from: { ...state.boss }, direction, hitPlayers: [],
  };
  state.hazards.push(hazard);
  return hazard.start + warning + duration;
}

/** Mutates only the fresh simulation snapshot made by stepEncounter. */
export function schedulePattern(state: EncounterState) {
  if (state.time < state.nextAttackAt || state.phase === 'falling' || state.phase === 'complete') return;
  const index = state.attackIndex++;
  if (state.phase !== 'hunt') {
    const player = state.players[index % 2];
    if (index % 3 === 2 && state.phase === 'shield') {
      addHazard(state, 'wave', { x: 0, z: player.z }, 0, index % 2 ? -1 : 1);
    } else addHazard(state, 'book', player);
    state.nextAttackAt = state.time + 3.6;
    return;
  }

  let end: number;
  if (index % 3 === 0) {
    // Lock in the warned lanes before the rush, including when players use the new rear space.
    const firstLane = state.players[0].z;
    const middle = (ARENA.front + ARENA.back) / 2;
    const secondLane = Math.abs(state.players[1].z - firstLane) >= 2.8 ? state.players[1].z
      : clamp(firstLane + (firstLane > middle ? -3.5 : 3.5), ARENA.front, ARENA.back);
    end = addHazard(state, 'wave', { x: 0, z: firstLane }, 0, 1);
    end = Math.max(end, addHazard(state, 'wave', { x: 0, z: secondLane }, 0.35, -1));
  } else if (index % 3 === 1) {
    end = addHazard(state, 'scissors', { x: 0, z: (ARENA.front + ARENA.back) / 2 });
  } else {
    end = addHazard(state, 'book', state.players[0]);
    end = Math.max(end, addHazard(state, 'book', state.players[1], 0.35));
  }
  state.recoveryAt = end + 0.08;
  state.nextAttackAt = end + 3.2;
}
