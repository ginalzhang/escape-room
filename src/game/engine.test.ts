import { describe, expect, it } from 'vitest';
import { rapunzelRoom as room } from '../data/rapunzelRoom';
import { createInitialState, getAvailableHotspotIds, getElapsedSeconds, getRemainingSeconds, isCorrectAnswer, transition } from './engine';
import type { GameEvent, GameState } from './types';

const t0 = 1_700_000_000_000;
const apply = (state: GameState, event: GameEvent, at = t0 + 1000) => transition(room, state, event, at);
const start = () => apply(createInitialState(), { type: 'START' }, t0);
const inspect = (state: GameState, hotspotId: string) => apply(state, { type: 'INTERACT', hotspotId });
const select = (state: GameState, itemId: string) => apply(state, { type: 'SELECT_ITEM', itemId });
const submit = (state: GameState, puzzleId: string, answer: string) => apply(state, { type: 'SUBMIT_ANSWER', puzzleId, answer });

function solveClock() {
  return submit(inspect(start(), 'wall-clock'), 'clock-code', '3');
}

function collectBrassKey() {
  return apply(inspect(solveClock(), 'desk-calendar'), { type: 'INSPECT_CLOSER' });
}

function unlockDrawer() {
  return inspect(select(collectBrassKey(), 'brass-drawer-key'), 'desk-drawer');
}

function collectOakKey() {
  const lockbox = submit(inspect(unlockDrawer(), 'iron-lockbox'), 'lockbox-code', '3-1-4');
  return submit(inspect(lockbox, 'vintage-typewriter'), 'typewriter-word', '  THE CANDLE  ');
}

function powerDoor() {
  return inspect(select(collectOakKey(), 'oak-door-key'), 'tower-door');
}

describe('game engine', () => {
  it('freezes the clock while paused and moves the deadline on resume', () => {
    const paused = apply(start(), { type: 'PAUSE' }, t0 + 1_250);
    expect(getRemainingSeconds(paused, t0 + 700_000)).toBe(599);
    expect(getElapsedSeconds(paused, t0 + 700_000)).toBe(1);
    expect(apply(paused, { type: 'TICK' }, t0 + 700_000)).toBe(paused);
    expect(apply(paused, { type: 'INTERACT', hotspotId: 'wall-clock' }, t0 + 700_000)).toBe(paused);

    const resumed = apply(paused, { type: 'RESUME' }, t0 + 701_250);
    expect(resumed.deadlineAt).toBe(t0 + 1_300_000);
    expect(getRemainingSeconds(resumed, t0 + 701_250)).toBe(599);
    expect(getElapsedSeconds(resumed, t0 + 701_250)).toBe(1);
    expect(getRemainingSeconds(resumed, t0 + 702_500)).toBe(598);
    expect(apply(resumed, { type: 'TICK' }, t0 + 1_300_000).status).toBe('lost');
  });

  it('reveals the calendar only after the clock answer, then the key on closer inspection', () => {
    const initial = start();
    expect(getAvailableHotspotIds(room, initial)).toEqual(['wall-clock']);
    expect(inspect(initial, 'desk-calendar').activeHotspotId).toBeNull();
    expect(submit(initial, 'clock-code', '3').collectedClueIds).toEqual([]);

    const clock = inspect(initial, 'wall-clock');
    const hinted = apply(clock, { type: 'REQUEST_HINT', puzzleId: 'clock-code' });
    expect(hinted.revealedHintIds).toEqual(['clock-hint']);
    expect(getAvailableHotspotIds(room, hinted)).toEqual(['wall-clock']);
    expect(submit(clock, 'clock-code', '4').collectedClueIds).toEqual([]);

    const calendar = inspect(solveClock(), 'desk-calendar');
    expect(calendar.collectedClueIds).toEqual(['clock-hour', 'calendar-date']);
    expect(calendar.collectedItemIds).toEqual([]);
    expect(inspect(calendar, 'desk-drawer').feedback?.message).toBe('The top drawer is locked with a small keyhole.');
    const found = apply(calendar, { type: 'INSPECT_CLOSER' });
    expect(found.collectedItemIds).toEqual(['brass-drawer-key']);
    expect(apply(found, { type: 'INSPECT_CLOSER' })).toBe(found);
  });

  it('requires the selected key to open the drawer and rejects use of a wrong key', () => {
    const drawer = inspect(collectBrassKey(), 'desk-drawer');
    expect(drawer.feedback?.message).toBe('The top drawer is locked with a small keyhole.');
    expect(drawer.unlockedHotspotIds).toEqual([]);
    expect(select(drawer, 'oak-door-key')).toBe(drawer);

    const unlocked = apply(select(drawer, 'brass-drawer-key'), { type: 'USE_SELECTED_ITEM' });
    expect(unlocked.unlockedHotspotIds).toEqual(['desk-drawer']);
    expect(unlocked.selectedItemId).toBeNull();

    const wrongKey = inspect(select(collectOakKey(), 'brass-drawer-key'), 'tower-door');
    expect(wrongKey.unlockedHotspotIds).toEqual(['desk-drawer']);
    expect(wrongKey.selectedItemId).toBe('brass-drawer-key');
  });

  it('plays the entire chain and only enters the basement with the powered door and final code', () => {
    const drawer = unlockDrawer();
    expect(drawer.unlockedHotspotIds).toEqual(['desk-drawer']);
    expect(getAvailableHotspotIds(room, drawer)).not.toContain('vintage-typewriter');
    expect(getAvailableHotspotIds(room, drawer)).not.toContain('tower-door');
    expect(submit(drawer, 'lockbox-code', '314').collectedClueIds).not.toContain('cipher-note');

    const lockbox = submit(inspect(drawer, 'iron-lockbox'), 'lockbox-code', '3-1-4');
    expect(lockbox.collectedClueIds).toContain('cipher-note');
    const typewriter = submit(inspect(lockbox, 'vintage-typewriter'), 'typewriter-word', '  A CANDLE  ');
    expect(typewriter.collectedItemIds).toEqual(['brass-drawer-key', 'oak-door-key']);
    expect(typewriter.collectedClueIds).toContain('exit-formula');

    const lockedDoor = inspect(typewriter, 'tower-door');
    expect(submit(lockedDoor, 'door-code', '3146').status).toBe('playing');
    expect(apply(lockedDoor, { type: 'ATTEMPT_ESCAPE' }).status).toBe('playing');
    const poweredDoor = inspect(select(lockedDoor, 'oak-door-key'), 'tower-door');
    expect(poweredDoor.unlockedHotspotIds).toContain('tower-door');
    expect(submit(poweredDoor, 'door-code', '314').status).toBe('playing');
    expect(apply(poweredDoor, { type: 'ATTEMPT_ESCAPE' }).status).toBe('playing');
    const basement = apply(poweredDoor, { type: 'SUBMIT_ANSWER', puzzleId: 'door-code', answer: '3146' }, t0 + 20_000);
    expect(basement.status).toBe('boss');
    expect(basement.encounter?.phase).toBe('shield');
    expect(basement.deadlineAt).toBe(poweredDoor.deadlineAt);
    expect(basement.solvedPuzzleIds).toEqual(['clock-code', 'lockbox-code', 'typewriter-word', 'door-code']);
    expect(getElapsedSeconds(basement, t0 + 21_000)).toBe(21);
    // Other rooms can still finish at their door without a final encounter.
    const won = transition({ ...room, finalEncounter: undefined }, poweredDoor,
      { type: 'SUBMIT_ANSWER', puzzleId: 'door-code', answer: '3146' }, t0 + 20_000);
    expect(won.status).toBe('won');
    expect(getElapsedSeconds(won, t0 + 300_000)).toBe(20);
  });

  it('rejects early escape, locked puzzles, and locked hotspot inspection', () => {
    const state = start();
    expect(apply(state, { type: 'ATTEMPT_ESCAPE' }).status).toBe('playing');
    expect(submit(state, 'lockbox-code', '314').solvedPuzzleIds).toEqual([]);
    expect(submit(state, 'typewriter-word', 'candle').solvedPuzzleIds).toEqual([]);
    expect(inspect(state, 'iron-lockbox').activeHotspotId).toBeNull();
    expect(inspect(state, 'vintage-typewriter').activeHotspotId).toBeNull();
  });

  it('normalizes text but keeps codes exact, including leading zeros', () => {
    expect(isCorrectAnswer('text', ['a candle'], '  A   CANDLE  ')).toBe(true);
    expect(isCorrectAnswer('text', ['candle'], 'candles')).toBe(false);
    expect(isCorrectAnswer('code', ['0800'], ' 0800 ')).toBe(true);
    expect(isCorrectAnswer('code', ['0800'], '800')).toBe(false);
    expect(collectOakKey().solvedPuzzleIds).toContain('typewriter-word');
  });

  it('handles empty, wrong, unknown, and duplicate actions without granting progress', () => {
    const state = inspect(unlockDrawer(), 'iron-lockbox');
    expect(submit(state, 'lockbox-code', ' ').feedback?.message).toMatch(/Enter an answer/);
    expect(submit(state, 'lockbox-code', '315').solvedPuzzleIds).toEqual(['clock-code']);
    expect(inspect(state, 'nothing').feedback?.kind).toBe('error');
    expect(apply(state, { type: 'REQUEST_HINT', puzzleId: 'nothing' }).revealedHintIds).toEqual([]);
    expect(submit(state, 'nothing', '314').solvedPuzzleIds).toEqual(['clock-code']);
    const solved = submit(submit(state, 'lockbox-code', '314'), 'lockbox-code', '314');
    expect(solved.solvedPuzzleIds).toEqual(['clock-code', 'lockbox-code']);
    expect(solved.collectedClueIds.filter(id => id === 'cipher-note')).toHaveLength(1);
  });

  it('charges once per hint, remembers it on revisit, and charges separately for other locks', () => {
    const now = t0 + 1000;
    const request = { type: 'REQUEST_HINT', puzzleId: 'lockbox-code' } as const;
    expect(apply(start(), request).revealedHintIds).toEqual([]);
    let state = inspect(unlockDrawer(), 'iron-lockbox');
    expect(getRemainingSeconds(state, now)).toBe(599);
    state = apply(state, request);
    expect(getRemainingSeconds(state, now)).toBe(569);
    state = apply(inspect(state, 'iron-lockbox'), request);
    expect(getRemainingSeconds(state, now)).toBe(569);
    expect(state.revealedHintIds).toEqual(['lockbox-hint']);

    const clock = inspect(start(), 'wall-clock');
    const hinted = apply(clock, { type: 'REQUEST_HINT', puzzleId: 'clock-code' });
    expect(getRemainingSeconds(hinted, now)).toBe(569);
    const calendar = inspect(submit(hinted, 'clock-code', '3'), 'desk-calendar');
    const drawer = inspect(apply(calendar, { type: 'INSPECT_CLOSER' }), 'desk-drawer');
    const twoHints = apply(drawer, { type: 'REQUEST_HOTSPOT_HINT', hotspotId: 'desk-drawer' });
    expect(getRemainingSeconds(twoHints, now)).toBe(539);
    expect(twoHints.revealedHintIds).toEqual(['clock-hint', 'drawer-hint']);
  });

  it('loses immediately at zero when a hint uses the last seconds', () => {
    const now = t0 + 575_000;
    const state = apply(inspect(unlockDrawer(), 'iron-lockbox'), { type: 'REQUEST_HINT', puzzleId: 'lockbox-code' }, now);
    expect(state).toMatchObject({ status: 'lost', activeHotspotId: null, endedAt: now });
    expect(getRemainingSeconds(state, now)).toBe(0);
    expect(getElapsedSeconds(state, now)).toBe(575);
  });

  it('loses at the deadline before accepting the final code, and handles a large jump', () => {
    const ready = powerDoor();
    const deadline = t0 + 600_000;
    expect(getRemainingSeconds(ready, deadline - 1)).toBe(1);
    let state = apply(ready, { type: 'SUBMIT_ANSWER', puzzleId: 'door-code', answer: '3146' }, deadline);
    expect(state.status).toBe('lost');
    expect(state.endedAt).toBe(deadline);
    expect(getElapsedSeconds(state, deadline + 999_999)).toBe(600);
    expect(getRemainingSeconds(state, deadline + 999_999)).toBe(0);
    state = apply(start(), { type: 'TICK' }, deadline + 3_600_000);
    expect(state.status).toBe('lost');
    expect(state.endedAt).toBe(deadline);
  });

  it('freezes terminal progress and restarts with fresh inventory, locks, and hints', () => {
    let state = apply(powerDoor(), { type: 'SUBMIT_ANSWER', puzzleId: 'door-code', answer: '3146' }, t0 + 30_000);
    expect(apply(state, { type: 'INTERACT', hotspotId: 'wall-clock' }, t0 + 31_000)).toBe(state);
    state = apply(state, { type: 'RESTART' }, t0 + 32_000);
    expect(state).toMatchObject({ status: 'playing', sessionId: 2, startedAt: t0 + 32_000, deadlineAt: t0 + 632_000,
      endedAt: null, activeHotspotId: null, selectedItemId: null, unlockedHotspotIds: [],
      collectedClueIds: [], collectedItemIds: [], solvedPuzzleIds: [], revealedHintIds: [] });
    expect(apply(state, { type: 'START' }, t0 + 33_000)).toBe(state);
  });
});
