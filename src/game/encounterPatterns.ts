import type { EncounterState, Hazard, HazardKind, Point } from './encounterTypes';

function addHazard(state: EncounterState, kind: HazardKind, at: Point, delay = 0, direction = 1) {
  const warning = kind === 'book' ? 1.5 : 1.4;
  const duration = kind === 'book' ? 0.3 : kind === 'wave' ? 1.55 : 1.65;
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
    end = addHazard(state, 'wave', { x: 0, z: 1.4 }, 0, 1);
    end = Math.max(end, addHazard(state, 'wave', { x: 0, z: 4.9 }, 0.35, -1));
  } else if (index % 3 === 1) {
    end = addHazard(state, 'scissors', { x: 0, z: 3.2 });
  } else {
    end = addHazard(state, 'book', state.players[0]);
    end = Math.max(end, addHazard(state, 'book', state.players[1], 0.35));
  }
  state.recoveryAt = end + 0.08;
  state.nextAttackAt = end + 3.2;
}
