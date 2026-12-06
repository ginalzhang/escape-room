import { describe, expect, it } from 'vitest';
import { rapunzelRoom as room } from '../data/rapunzelRoom';
import { createEncounter, NO_COMBAT_INPUT, stepEncounter } from './encounter';
import { ARENA, getEncounterTarget, hazardContains, movePlayer } from './encounterGeometry';
import { createInitialState, transition } from './engine';
import type { CombatInput, EncounterState, Hazard } from './encounterTypes';

const config = room.finalEncounter!;
const fire = (coat: boolean, spark: boolean): CombatInput => ({ players: [{ x: 0, z: 0, fire: coat }, { x: 0, z: 0, fire: spark }] });
const ready = (): EncounterState => ({ ...createEncounter(config), ready: true });
function advance(state: EncounterState, seconds: number, input = NO_COMBAT_INPUT) {
  for (let time = 0; time < seconds - 0.00001; time += 1 / 60) state = stepEncounter(config, state, input, 1 / 60);
  return state;
}
function until(state: EncounterState, predicate: (state: EncounterState) => boolean, input = fire(true, true)) {
  for (let i = 0; i < 1800 && !predicate(state); i++) state = stepEncounter(config, state, input, 1 / 60);
  expect(predicate(state)).toBe(true);
  return state;
}

/** A player who reads the telegraphs and moves out of the full warned shape. */
function dodgeInput(state: EncounterState): CombatInput {
  return { players: state.players.map(player => {
    const safe = [-0.5, 2.8, 7].filter(z => state.hazards.every(h => {
      if (h.kind === 'book') return Math.hypot(player.x - h.at.x, z - h.at.z) > 1.7;
      if (h.kind === 'wave') return Math.abs(z - h.at.z) > 1.2;
      return Math.abs(z - h.at.z) > Math.abs(player.x) * Math.tan(0.59) + 1;
    }));
    const destination = safe.sort((a, b) => Math.abs(a - player.z) - Math.abs(b - player.z))[0] ?? 7;
    return { x: 0, z: Math.abs(destination - player.z) > 0.1 ? Math.sign(destination - player.z) : 0, fire: true };
  }) as CombatInput['players'] };
}

describe('cooperative encounter', () => {
  it('uses real flight time and never damages a target with either tool alone', () => {
    const shot = advance(ready(), 0.05, fire(true, false));
    expect(shot.projectiles.length).toBeGreaterThan(0);
    expect(shot.coatedTargetId).toBeNull();
    const sprayed = advance(shot, 1, fire(true, false));
    expect(sprayed.coatedTargetId).toBe(config.targetIds.shield);
    expect(sprayed.stats.combos).toBe(0);
    const sparks = advance(ready(), 3, fire(false, true));
    expect(sparks.stats.combos).toBe(0);
    expect(sparks.shieldHits).toBe(0);
  });

  it('requires separate swarm and heart combos, reforms its shield, and repeats three times', () => {
    let state = until(ready(), s => s.shieldHits === 1);
    expect(state.stats.combos).toBe(2);
    expect(state.coatedTargetId).toBeNull();
    expect(getEncounterTarget(config, state)).toBeNull();
    state = advance(state, 1.15);
    expect(getEncounterTarget(config, state)?.id).toBe(config.targetIds.shield);
    state = until(state, s => s.phase === 'hunt');
    expect(state.shieldHits).toBe(3);
    expect(state.stats.combos).toBe(6);
    expect(getEncounterTarget(config, state)).toBeNull();
  });

  it('expires a coat and closes a missed weak-spot window without awarding damage', () => {
    let state = advance(ready(), 0.6, fire(true, false));
    state = advance(state, config.coatingSeconds + 0.7);
    expect(state.coatedTargetId).toBeNull();
    state = advance(state, 0.8, fire(false, true));
    expect(state.stats.combos).toBe(0);
    state = advance(ready(), 0.6, fire(true, false));
    state = advance(state, 0.7, fire(false, true));
    expect(state.exposedUntil).toBeGreaterThan(state.time);
    state = advance(state, config.exposureSeconds + 0.2);
    expect(state.shieldHits).toBe(0);
    expect(getEncounterTarget(config, state)?.id).toBe(config.targetIds.shield);
  });

  it('does not let an old shot spill into a new target window', () => {
    const state = ready();
    state.targetEpoch = 2;
    state.coatedTargetId = config.targetIds.shield;
    state.coatedUntil = 4;
    state.projectiles = [{ id: 1, player: 1, from: { x: 0, y: 1, z: 4 }, to: { x: 0, y: 2, z: -2 }, born: 0, duration: 0.01, targetId: config.targetIds.shield, targetEpoch: 1 }];
    expect(advance(state, 0.05).stats.combos).toBe(0);
  });

  it('blocks damage during an attack, then provides one short recovery window', () => {
    let state: EncounterState = { ...ready(), phase: 'hunt', shieldHits: config.shieldCycles, nextAttackAt: 0.2 };
    state = advance(state, 2, fire(true, true));
    expect(state.huntHits).toBe(0);
    expect(state.hazards.some(h => h.kind === 'wave')).toBe(true);
    state = until(state, s => s.huntHits === 1);
    expect(state.exposedUntil).toBe(0);
    expect(getEncounterTarget(config, state)).toBeNull();
  });

  it('shows wave, scissor, and book patterns and can be beaten by dodging and combining tools', () => {
    let state = ready();
    const patterns = new Set<string>(), phases = new Set<string>();
    for (let i = 0; i < 7200 && state.phase !== 'complete'; i++) {
      state = stepEncounter(config, state, dodgeInput(state), 1 / 60);
      state.hazards.forEach(h => patterns.add(h.kind));
      phases.add(state.phase);
      expect(state.players.every(p => p.health > 0)).toBe(true);
    }
    expect([...patterns].sort()).toEqual(['book', 'scissors', 'wave']);
    expect([...phases]).toEqual(['shield', 'hunt', 'finisher', 'falling', 'complete']);
    expect(state.stats.combos).toBe(config.shieldCycles * 2 + config.huntHits + 1);
    expect(state.shieldHits).toBe(config.shieldCycles);
    expect(state.huntHits).toBe(config.huntHits);
  });

  it('punishes standing still even when both players keep firing', () => {
    let state = ready();
    for (let i = 0; i < 7200 && state.players.every(p => p.health > 0); i++) state = stepEncounter(config, state, fire(true, true), 1 / 60);
    expect(state.players.some(p => p.health === 0)).toBe(true);
    expect(state.phase).not.toBe('complete');
  });

  it('keeps diagonal movement at the same speed and clamps the walkable floor', () => {
    const start = { x: 0, z: 3 };
    const straight = movePlayer(start, 1, 0, 0.1), diagonal = movePlayer(start, 1, -1, 0.1);
    expect(Math.hypot(diagonal.x, diagonal.z - 3)).toBeCloseTo(Math.hypot(straight.x, straight.z - 3));
    const edge = movePlayer({ x: ARENA.halfWidth, z: ARENA.back }, 1, 1, 1);
    expect(edge).toEqual({ x: ARENA.halfWidth, z: ARENA.back });
  });

  it('lets both players move beyond the old side and rear limits', () => {
    const right = movePlayer({ x: 8.1, z: 7.4 }, 1, 1, 0.6);
    const left = movePlayer({ x: -8.1, z: 7.4 }, -1, 1, 0.6);
    expect(right.x).toBeGreaterThan(8.1);
    expect(left.x).toBeLessThan(-8.1);
    expect(right.z).toBeGreaterThan(7.4);
    expect(left.z).toBeGreaterThan(7.4);
    expect(right.x).toBeLessThanOrEqual(ARENA.halfWidth);
    expect(right.z).toBeLessThanOrEqual(ARENA.back);
  });

  it('can detonate the weak spot and chandelier from the expanded rear corners', () => {
    for (const phase of ['hunt', 'finisher'] as const) {
      const initial: EncounterState = { ...ready(), phase, phaseAt: -2, nextAttackAt: 100,
        boss: { x: phase === 'hunt' ? 3.5 : 0, z: -3.6 }, exposedUntil: phase === 'hunt' ? 2.7 : 0 };
      initial.players[0] = { ...initial.players[0], x: -ARENA.halfWidth, z: ARENA.back };
      initial.players[1] = { ...initial.players[1], x: ARENA.halfWidth, z: ARENA.back };
      const detonated = until(initial, s => s.stats.combos === 1);
      expect(detonated.players.map(p => p.health)).toEqual([4, 4]);
      if (phase === 'hunt') expect(detonated.huntHits).toBe(1);
      else expect(detonated.phase).toBe('falling');
    }
  });

  it('warns and reaches players at both new side edges with the expanded rat waves', () => {
    let state: EncounterState = { ...ready(), phase: 'hunt', nextAttackAt: 0 };
    state.players[0] = { ...state.players[0], x: ARENA.halfWidth, z: ARENA.back };
    state.players[1] = { ...state.players[1], x: -ARENA.halfWidth, z: ARENA.front };
    state = advance(state, 1.2);
    expect(state.players.map(p => p.health)).toEqual([4, 4]);
    expect(state.hazards.map(h => h.at.z)).toEqual([ARENA.back, ARENA.front]);
    state = advance(state, 2.8);
    expect(state.players.map(p => p.health)).toEqual([3, 3]);
  });

  it('only hits the advertised area after the warning and protects a player from repeated contact', () => {
    const hazard: Hazard = { id: 1, kind: 'book', start: 0, warning: 0.2, duration: 1, at: { x: -3.1, z: 5.2 }, from: { x: 0, z: -3.6 }, direction: 1, hitPlayers: [] };
    expect(hazardContains(hazard, hazard.at, 0.1)).toBe(false);
    expect(hazardContains(hazard, { x: -1, z: 5.2 }, 0.4)).toBe(false);
    expect(hazardContains(hazard, hazard.at, 0.4)).toBe(true);
    const initial = { ...ready(), hazards: [hazard], nextAttackAt: 100 };
    const hit = advance(initial, 1.1);
    expect(hit.players[0].health).toBe(config.maxPlayerHealth - 1);
    expect(hit.players[1].health).toBe(config.maxPlayerHealth);
    expect(hit.stats.damage).toEqual([1, 0]);
    expect(initial.players[0].health).toBe(config.maxPlayerHealth);
    expect(initial.hazards[0].hitPlayers).toEqual([]);
  });

  it('freezes combat, coating, and falling while paused; malformed deltas cannot advance it', () => {
    const paused = { ...ready(), paused: true, coatedTargetId: 'swarm', coatedUntil: 4 };
    expect(stepEncounter(config, paused, fire(true, true), 0.1)).toBe(paused);
    const state = ready();
    expect(stepEncounter(config, state, NO_COMBAT_INPUT, NaN)).toBe(state);
    expect(stepEncounter(config, state, NO_COMBAT_INPUT, -1)).toBe(state);
    expect(stepEncounter(config, createEncounter(config), fire(true, true), 0.1).ready).toBe(false);
    expect(stepEncounter(config, state, NO_COMBAT_INPUT, 100).time).toBeCloseTo(0.1);
  });

  it('records health loss, freezes the deadline when paused, and resets combat on restart', () => {
    const initial = transition(room, createInitialState(), { type: 'START' }, 0);
    const boss = { ...initial, status: 'boss' as const, encounter: ready() };
    boss.encounter.players[0].health = 1;
    boss.encounter.hazards = [{ id: 1, kind: 'book', start: 0, warning: 0, duration: 1, at: { ...boss.encounter.players[0] }, from: { x: 0, z: -3 }, direction: 1, hitPlayers: [] }];
    const lost = transition(room, boss, { type: 'STEP_ENCOUNTER', input: NO_COMBAT_INPUT, delta: 0.05 }, 100);
    expect(lost).toMatchObject({ status: 'lost', lossReason: 'health', endedAt: 100 });
    expect(transition(room, lost, { type: 'BEGIN_ENCOUNTER' }, 200)).toBe(lost);
    const paused = transition(room, boss, { type: 'PAUSE_ENCOUNTER', paused: true }, 200);
    expect(transition(room, paused, { type: 'TICK' }, room.durationSeconds * 1000).status).toBe('boss');
    const resumed = transition(room, paused, { type: 'PAUSE_ENCOUNTER', paused: false }, 600_200);
    expect(resumed.deadlineAt).toBe(1_200_000);
    expect(transition(room, resumed, { type: 'TICK' }, 1_200_000)).toMatchObject({ status: 'lost', lossReason: 'time' });
    const restart = transition(room, lost, { type: 'RESTART' }, 1000);
    expect(restart).toMatchObject({ status: 'playing', encounter: null, lossReason: null, sessionId: 2, solvedPuzzleIds: [] });
  });

  it('only skips an entered encounter, including after defeat, without inventing combat progress', () => {
    const initial = transition(room, createInitialState(), { type: 'START' }, 0);
    expect(transition(room, initial, { type: 'SKIP_ENCOUNTER' }, 100)).toBe(initial);
    for (const status of ['boss', 'lost'] as const) {
      const boss = { ...initial, status, encounter: ready() };
      const escaped = transition(room, boss, { type: 'SKIP_ENCOUNTER' }, 200);
      expect(escaped).toMatchObject({ status: 'won', lossReason: null, encounter: { phase: 'complete', assisted: true } });
      expect(escaped.encounter?.stats.combos).toBe(0);
      expect(escaped.solvedPuzzleIds).toEqual([]);
      expect(transition(room, escaped, { type: 'SKIP_ENCOUNTER' }, 300)).toBe(escaped);
    }
  });

  it('waits for the chandelier and exit animation before winning, and cannot beat a timed-out clock', () => {
    const initial = transition(room, createInitialState(), { type: 'START' }, 0);
    const encounter = { ...ready(), phase: 'falling' as const, time: 3.8, phaseAt: 0 };
    const boss = { ...initial, status: 'boss' as const, encounter };
    const step = { type: 'STEP_ENCOUNTER' as const, input: NO_COMBAT_INPUT, delta: 0.1 };
    const stillFalling = transition(room, boss, step, 10_000);
    expect(stillFalling.status).toBe('boss');
    let won = stillFalling;
    for (let i = 0; i < 3; i++) won = transition(room, won, step, 10_100 + i * 100);
    expect(won.status).toBe('won');
    expect(won.encounter?.phase).toBe('complete');
    expect(transition(room, boss, step, room.durationSeconds * 1000).status).toBe('lost');
  });
});
