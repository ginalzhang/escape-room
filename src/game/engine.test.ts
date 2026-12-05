import { describe, expect, it } from 'vitest';
import { rapunzelRoom as room } from '../data/rapunzelRoom';
import { createInitialState, getElapsedSeconds, getRemainingSeconds, isCorrectAnswer, transition } from './engine';
import type { GameEvent, GameState } from './types';

const t0 = 1_700_000_000_000;
const apply = (state: GameState, event: GameEvent, at = t0 + 1000) => transition(room, state, event, at);
const start = () => apply(createInitialState(), { type: 'START' }, t0);
const solveChest = (state = start()) => apply(state, { type: 'SUBMIT_ANSWER', puzzleId: 'chest-code', answer: '274' });
const solveClock = (state = solveChest()) => apply(state, { type: 'SUBMIT_ANSWER', puzzleId: 'clock-time', answer: '08:00' });
const solveAll = (state = solveClock()) => apply(state, { type: 'SUBMIT_ANSWER', puzzleId: 'music-box-riddle', answer: 'braid' });

describe('game engine', () => {
  it('plays the entire chain and requires an explicit exit attempt', () => {
    let state = start();
    state = apply(state, { type: 'INTERACT', hotspotId: 'painted-mural' });
    expect(state.collectedClueIds).toEqual(['mural-symbols']);
    state = solveChest(state);
    expect(state.collectedItemIds).toEqual(['brass-gear']);
    expect(state.collectedClueIds).toEqual(['mural-symbols', 'diary-page']);
    state = apply(state, { type: 'INTERACT', hotspotId: 'diary-page' });
    expect(state.activeHotspotId).toBe('diary-page');
    state = solveClock(state);
    state = solveAll(state);
    expect(state.status).toBe('playing');
    expect(state.collectedItemIds).toEqual(['brass-gear', 'golden-key']);
    state = apply(state, { type: 'ATTEMPT_ESCAPE' }, t0 + 20_000);
    expect(state.status).toBe('won');
    expect(state.endedAt).toBe(t0 + 20_000);
    expect(getElapsedSeconds(state, t0 + 300_000)).toBe(20);
  });

  it('rejects early exit, locked puzzles, and locked hotspot inspection', () => {
    let state = start();
    state = apply(state, { type: 'ATTEMPT_ESCAPE' });
    expect(state.status).toBe('playing');
    state = apply(state, { type: 'SUBMIT_ANSWER', puzzleId: 'clock-time', answer: '08:00' });
    expect(state.solvedPuzzleIds).toEqual([]);
    state = apply(state, { type: 'INTERACT', hotspotId: 'lantern-music-box' });
    expect(state.activeHotspotId).toBeNull();
    expect(state.feedback?.message).toMatch(/locked/);
  });

  it('normalizes text but keeps codes exact, including leading zeros', () => {
    expect(isCorrectAnswer('text', ['a braid'], '  A   BRAID  ')).toBe(true);
    expect(isCorrectAnswer('text', ['braid'], 'braided')).toBe(false);
    expect(isCorrectAnswer('code', ['0800'], ' 0800 ')).toBe(true);
    expect(isCorrectAnswer('code', ['0800'], '800')).toBe(false);
    expect(isCorrectAnswer('code', ['08:00', '8:00', '0800'], '8:00')).toBe(true);
    let state = solveClock();
    state = apply(state, { type: 'SUBMIT_ANSWER', puzzleId: 'music-box-riddle', answer: '  A   BRAID  ' });
    expect(state.solvedPuzzleIds).toContain('music-box-riddle');
  });

  it('handles empty, wrong, unknown, and duplicate actions without granting progress', () => {
    let state = start();
    state = apply(state, { type: 'SUBMIT_ANSWER', puzzleId: 'chest-code', answer: ' ' });
    expect(state.feedback?.message).toMatch(/Enter an answer/);
    state = apply(state, { type: 'SUBMIT_ANSWER', puzzleId: 'chest-code', answer: '275' });
    expect(state.solvedPuzzleIds).toEqual([]);
    state = apply(state, { type: 'INTERACT', hotspotId: 'nothing' });
    expect(state.feedback?.kind).toBe('error');
    state = apply(state, { type: 'REQUEST_HINT', puzzleId: 'nothing' });
    expect(state.revealedHintIds).toEqual([]);
    state = apply(state, { type: 'SUBMIT_ANSWER', puzzleId: 'nothing', answer: '274' });
    expect(state.solvedPuzzleIds).toEqual([]);
    state = apply(state, { type: 'REQUEST_HINT', puzzleId: 'chest-code' });
    state = apply(state, { type: 'REQUEST_HINT', puzzleId: 'chest-code' });
    expect(state.revealedHintIds).toEqual(['chest-hint']);
    state = solveChest(state);
    state = solveChest(state);
    expect(state.solvedPuzzleIds).toEqual(['chest-code']);
    expect(state.collectedItemIds).toEqual(['brass-gear']);
  });

  it('loses at the exact deadline before accepting an escape, and handles a large jump', () => {
    const ready = solveAll();
    const deadline = t0 + 600_000;
    expect(getRemainingSeconds(ready, deadline - 1)).toBe(1);
    let state = apply(ready, { type: 'ATTEMPT_ESCAPE' }, deadline);
    expect(state.status).toBe('lost');
    expect(state.endedAt).toBe(deadline);
    expect(getElapsedSeconds(state, deadline + 999_999)).toBe(600);
    expect(getRemainingSeconds(state, deadline + 999_999)).toBe(0);
    state = apply(start(), { type: 'TICK' }, deadline + 3_600_000);
    expect(state.status).toBe('lost');
    expect(state.endedAt).toBe(deadline);
  });

  it('freezes terminal progress and restarts a completely fresh ten-minute session', () => {
    let state = apply(solveAll(), { type: 'ATTEMPT_ESCAPE' }, t0 + 30_000);
    const won = state;
    state = apply(state, { type: 'INTERACT', hotspotId: 'painted-mural' }, t0 + 31_000);
    expect(state).toBe(won);
    state = apply(state, { type: 'RESTART' }, t0 + 32_000);
    expect(state).toMatchObject({ status: 'playing', sessionId: 2, startedAt: t0 + 32_000, deadlineAt: t0 + 632_000,
      endedAt: null, activeHotspotId: null, collectedClueIds: [], collectedItemIds: [], solvedPuzzleIds: [], revealedHintIds: [] });
    expect(apply(state, { type: 'START' }, t0 + 33_000)).toBe(state);
  });
});
