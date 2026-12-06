import { ARENA, clamp, distance, getEncounterTarget, hazardContains, movePlayer } from './encounterGeometry';
import { schedulePattern } from './encounterPatterns';
import type { CombatEffect, CombatInput, CombatPlayer, EncounterDefinition, EncounterPhase, EncounterState, PlayerId, Point3, Projectile } from './encounterTypes';

export const NO_COMBAT_INPUT: CombatInput = { players: [{ x: 0, z: 0, fire: false }, { x: 0, z: 0, fire: false }] };

export function createEncounter(config: EncounterDefinition): EncounterState {
  const player = (x: number): CombatPlayer => ({
    x, z: 5.2, health: config.maxPlayerHealth, moving: 0, yaw: Math.PI,
    invulnerableUntil: 0, lastHitAt: -10, lastShotAt: -10,
  });
  return {
    ready: false, assisted: false, paused: false, time: 0, phase: 'shield', phaseAt: 0,
    players: [player(-3.1), player(3.1)], boss: { x: 0, z: -3.6 },
    shieldHits: 0, huntHits: 0, exposedUntil: 0, guardUntil: 0, coatedUntil: 0, coatedTargetId: null,
    targetEpoch: 0, nextAttackAt: 2.4, attackIndex: 0, recoveryAt: 0, lastBossHitAt: -10,
    hazards: [], projectiles: [], effects: [], nextId: 1,
    stats: { combos: 0, shots: [0, 0], damage: [0, 0] },
  };
}

function effect(state: EncounterState, kind: CombatEffect['kind'], at: Point3) {
  state.effects.push({ id: state.nextId++, kind, at: { ...at }, born: state.time });
}

function clearTarget(state: EncounterState) {
  state.coatedUntil = 0;
  state.coatedTargetId = null;
  state.targetEpoch++;
}

function enterPhase(state: EncounterState, phase: EncounterPhase) {
  state.phase = phase;
  state.phaseAt = state.time;
  state.hazards = [];
  state.projectiles = [];
  state.exposedUntil = 0;
  state.recoveryAt = 0;
  state.attackIndex = 0;
  state.nextAttackAt = state.time + 1.8;
  if (phase === 'falling') state.players.forEach(player => { player.moving = 0; });
  clearTarget(state);
}

function resolveProjectile(config: EncounterDefinition, state: EncounterState, shot: Projectile) {
  const target = getEncounterTarget(config, state);
  if (!target || shot.targetId !== target.id || shot.targetEpoch !== state.targetEpoch) return;
  if (shot.player === 0) {
    // Continuous spray refreshes the coat, but never damages anything on its own.
    if (state.coatedTargetId !== target.id) effect(state, 'coat', target.at);
    state.coatedTargetId = target.id;
    state.coatedUntil = state.time + config.coatingSeconds;
    return;
  }
  if (state.coatedTargetId !== target.id || state.time >= state.coatedUntil) {
    effect(state, 'impact', shot.to);
    return;
  }
  clearTarget(state);
  effect(state, 'blast', target.at);
  state.stats.combos++;
  state.lastBossHitAt = state.time;
  if (target.id === config.targetIds.shield) {
    state.exposedUntil = state.time + config.exposureSeconds;
  } else if (target.id === config.targetIds.weakspot) {
    state.exposedUntil = 0;
    if (state.phase === 'shield') {
      state.shieldHits++;
      state.guardUntil = state.time + 1.1;
      if (state.shieldHits >= config.shieldCycles) enterPhase(state, 'hunt');
    } else {
      state.huntHits++;
      state.recoveryAt = 0;
      state.nextAttackAt = state.time + 0.9;
      if (state.huntHits >= config.huntHits) enterPhase(state, 'finisher');
    }
  } else if (target.id === config.targetIds.finisher) {
    enterPhase(state, 'falling');
  }
}

function fire(config: EncounterDefinition, state: EncounterState, playerId: PlayerId) {
  const player = state.players[playerId];
  if (state.phase === 'falling' || state.phase === 'complete') return;
  if (state.time - player.lastShotAt < (playerId === 0 ? 0.16 : 0.38)) return;
  const target = getEncounterTarget(config, state);
  const aim: Point3 = target?.at ?? { ...state.boss, y: 2.8, z: state.boss.z + 1.3 };
  const from = { x: player.x + Math.sin(player.yaw) * 0.5 + Math.cos(player.yaw) * 0.39,
    y: 1.1, z: player.z + Math.cos(player.yaw) * 0.5 - Math.sin(player.yaw) * 0.39 };
  const length = Math.hypot(aim.x - from.x, aim.y - from.y, aim.z - from.z);
  const reachable = distance(player, aim) <= ARENA.range;
  const ratio = Math.min(1, ARENA.range / length);
  const to = { x: from.x + (aim.x - from.x) * ratio, y: from.y + (aim.y - from.y) * ratio, z: from.z + (aim.z - from.z) * ratio };
  state.projectiles.push({
    id: state.nextId++, player: playerId, from, to, born: state.time,
    duration: Math.max(0.12, Math.min(length, ARENA.range) / (playerId === 0 ? 26 : 24)),
    targetId: reachable ? target?.id ?? null : null, targetEpoch: state.targetEpoch,
  });
  player.lastShotAt = state.time;
  state.stats.shots[playerId]++;
}

function tick(config: EncounterDefinition, previous: EncounterState, input: CombatInput, dt: number): EncounterState {
  const state: EncounterState = {
    ...previous, time: previous.time + dt, boss: { ...previous.boss },
    players: [{ ...previous.players[0] }, { ...previous.players[1] }],
    hazards: previous.hazards.map(h => ({ ...h, hitPlayers: [...h.hitPlayers] })),
    projectiles: [...previous.projectiles], effects: previous.effects.filter(e => previous.time - e.born < 1.6),
    stats: { ...previous.stats, shots: [...previous.stats.shots], damage: [...previous.stats.damage] },
  };
  if (state.coatedUntil && state.time >= state.coatedUntil) {
    state.coatedUntil = 0;
    state.coatedTargetId = null;
  }
  if (state.exposedUntil && state.time >= state.exposedUntil) {
    state.exposedUntil = 0;
    clearTarget(state);
  }
  if (state.phase === 'falling') {
    const age = state.time - state.phaseAt;
    if (age >= 1.35 && previous.time - state.phaseAt < 1.35) {
      effect(state, 'crash', { x: 0, y: 0.6, z: -3.6 });
    }
    if (age >= 4) state.phase = 'complete';
    return state;
  }
  const hunting = state.phase === 'hunt' && state.exposedUntil <= state.time;
  const desiredX = hunting ? Math.sin((state.time - state.phaseAt) * 0.9) * 3.5 : state.phase === 'finisher' ? 0 : state.boss.x;
  state.boss.x += (desiredX - state.boss.x) * Math.min(1, dt * 4);
  state.boss.z = hunting ? -3.6 + Math.cos((state.time - state.phaseAt) * 1.3) * 0.45 : -3.6;

  for (const id of [0, 1] as const) {
    const player = state.players[id];
    const controls = input.players[id];
    const x = Number.isFinite(controls.x) ? clamp(controls.x, -1, 1) : 0;
    const z = Number.isFinite(controls.z) ? clamp(controls.z, -1, 1) : 0;
    Object.assign(player, movePlayer(player, x, z, dt));
    player.moving = Math.min(1, Math.hypot(x, z));
    player.yaw = Math.atan2(state.boss.x - player.x, state.boss.z - player.z);
  }
  schedulePattern(state);
  if (state.phase === 'hunt' && state.recoveryAt > 0 && state.time >= state.recoveryAt) {
    state.exposedUntil = state.time + 2.7;
    state.recoveryAt = 0;
    clearTarget(state);
  }
  for (const hazard of state.hazards) {
    for (const id of [0, 1] as const) {
      const player = state.players[id];
      if (hazard.hitPlayers.includes(id) || state.time < player.invulnerableUntil || !hazardContains(hazard, player, state.time)) continue;
      hazard.hitPlayers.push(id);
      player.health = Math.max(0, player.health - 1);
      player.invulnerableUntil = state.time + 1.25;
      player.lastHitAt = state.time;
      state.stats.damage[id]++;
      effect(state, 'hit', { x: player.x, y: 0.9, z: player.z });
    }
    if (hazard.kind === 'book' && state.time >= hazard.start + hazard.warning && previous.time < hazard.start + hazard.warning) {
      effect(state, 'impact', { ...hazard.at, y: 0.15 });
    }
  }
  state.hazards = state.hazards.filter(h => state.time < h.start + h.warning + h.duration);
  if (state.players.some(player => player.health <= 0)) return state;

  const arrivals = state.projectiles.filter(shot => state.time >= shot.born + shot.duration);
  state.projectiles = state.projectiles.filter(shot => state.time < shot.born + shot.duration);
  for (const shot of arrivals) resolveProjectile(config, state, shot);
  for (const id of [0, 1] as const) if (input.players[id].fire) fire(config, state, id);
  return state;
}

/** Fixed substeps keep warning timing and collisions consistent across frame rates. */
export function stepEncounter(config: EncounterDefinition, state: EncounterState, input: CombatInput, delta: number): EncounterState {
  if (!state.ready || state.paused || state.phase === 'complete' || state.players.some(p => p.health <= 0)) return state;
  if (!Number.isFinite(delta) || delta <= 0) return state;
  let remaining = Math.min(delta, 0.1);
  let next = state;
  while (remaining > 0.000001) {
    const dt = Math.min(remaining, 1 / 60);
    next = tick(config, next, input, dt);
    remaining -= dt;
    if (next.players.some(p => p.health <= 0) || next.phase === 'complete') break;
  }
  return next;
}
