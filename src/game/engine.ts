import type { GameEvent, GameState, HintDefinition, HotspotDefinition, Requirement, RoomDefinition } from './types';
import { createEncounter, stepEncounter } from './encounter';

export function createInitialState(): GameState {
  return {
    status: 'idle', sessionId: 0, startedAt: null, deadlineAt: null, pausedAt: null, totalPausedMs: 0,
    endedAt: null, lossReason: null, encounter: null,
    collectedClueIds: [], collectedItemIds: [], solvedPuzzleIds: [],
    revealedHintIds: [], activeHotspotId: null, selectedItemId: null, unlockedHotspotIds: [], feedback: null,
  };
}

export function meetsRequirements(state: GameState, requirement?: Requirement): boolean {
  return (!requirement?.solvedPuzzleIds || requirement.solvedPuzzleIds.every(id => state.solvedPuzzleIds.includes(id)))
    && (!requirement?.itemIds || requirement.itemIds.every(id => state.collectedItemIds.includes(id)))
    && (!requirement?.clueIds || requirement.clueIds.every(id => state.collectedClueIds.includes(id)))
    && (!requirement?.unlockedHotspotIds || requirement.unlockedHotspotIds.every(id => state.unlockedHotspotIds.includes(id)));
}

export function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function isCorrectAnswer(kind: 'text' | 'code', acceptedAnswers: string[], answer: string): boolean {
  const normalized = kind === 'text' ? normalizeText(answer) : answer.trim();
  return acceptedAnswers.some(accepted => normalized === (kind === 'text' ? normalizeText(accepted) : accepted.trim()));
}

export function getRemainingSeconds(state: GameState, now: number): number {
  if (state.status === 'idle') return 0;
  const at = state.endedAt ?? state.pausedAt ?? now;
  return Math.max(0, Math.ceil(((state.deadlineAt ?? at) - at) / 1000));
}

export function getElapsedSeconds(state: GameState, now: number): number {
  if (state.startedAt === null) return 0;
  return Math.max(0, Math.floor(((state.endedAt ?? state.pausedAt ?? now) - state.startedAt - state.totalPausedMs) / 1000));
}

export function getAvailableHotspotIds(room: RoomDefinition, state: GameState): string[] {
  return room.hotspots.filter(h => meetsRequirements(state, h.requires)).map(h => h.id);
}

function addUnique(existing: string[], incoming: string[] = []): string[] {
  return [...new Set([...existing, ...incoming])];
}

function withFeedback(state: GameState, kind: 'info' | 'success' | 'error', message: string,
  ids: { hotspotId?: string; puzzleId?: string } = {}): GameState {
  return { ...state, feedback: { kind, message, ...ids } };
}

function start(room: RoomDefinition, now: number, sessionId: number): GameState {
  return {
    ...createInitialState(), status: 'playing', sessionId, startedAt: now,
    deadlineAt: now + room.durationSeconds * 1000,
    feedback: { kind: 'info', message: 'The clock begins to chime. Find the clues and reach the door!' },
  };
}

function revealItem(state: GameState, hotspot: HotspotDefinition): GameState {
  const hidden = hotspot.hiddenItem;
  if (!hidden || state.collectedItemIds.includes(hidden.itemId)) return state;
  return withFeedback({ ...state, collectedItemIds: addUnique(state.collectedItemIds, [hidden.itemId]) },
    'success', hidden.foundMessage, { hotspotId: hotspot.id });
}

function useSelectedItem(state: GameState, hotspot: HotspotDefinition): GameState {
  if (!hotspot.requiredItemId || state.unlockedHotspotIds.includes(hotspot.id)) return state;
  if (state.selectedItemId !== hotspot.requiredItemId || !state.collectedItemIds.includes(hotspot.requiredItemId)) {
    return withFeedback(state, 'info', hotspot.description, { hotspotId: hotspot.id });
  }
  return withFeedback({
    ...state, selectedItemId: null, unlockedHotspotIds: addUnique(state.unlockedHotspotIds, [hotspot.id]),
  }, 'success', hotspot.unlockedDescription ?? 'The lock opens.', { hotspotId: hotspot.id });
}

function revealHint(room: RoomDefinition, state: GameState, hint: HintDefinition, now: number,
  ids: { hotspotId?: string; puzzleId?: string }): GameState {
  const alreadyRevealed = state.revealedHintIds.includes(hint.id);
  const penalty = alreadyRevealed ? 0 : (room.hintPenaltySeconds ?? 0) * 1000;
  const deadlineAt = Math.max(now, (state.deadlineAt ?? now) - penalty);
  const next = withFeedback({
    ...state, deadlineAt, revealedHintIds: addUnique(state.revealedHintIds, [hint.id]),
  }, 'info', hint.text, ids);
  return transition(room, next, { type: 'TICK' }, now);
}

/** Pure transition. Supply epoch milliseconds so callers and tests control the clock. */
export function transition(room: RoomDefinition, state: GameState, event: GameEvent, now: number): GameState {
  if (event.type === 'RESTART') return start(room, now, state.sessionId + 1);
  // This is an explicit story shortcut, available only after entering an encounter.
  if (event.type === 'SKIP_ENCOUNTER' && state.encounter && room.finalEncounter && (state.status === 'boss' || state.status === 'lost')) {
    return { ...state, status: 'won', endedAt: state.endedAt ?? state.pausedAt ?? now, pausedAt: null, lossReason: null,
      encounter: { ...state.encounter, phase: 'complete', phaseAt: state.encounter.time - 4, paused: false,
        assisted: true, hazards: [], projectiles: [], effects: [], coatedTargetId: null, coatedUntil: 0,
        players: [{ ...state.encounter.players[0], moving: 0 }, { ...state.encounter.players[1], moving: 0 }] },
      feedback: { kind: 'success', message: room.winMessage } };
  }
  if ((state.status === 'playing' || state.status === 'boss') && state.pausedAt === null && state.deadlineAt !== null && now >= state.deadlineAt) {
    return { ...state, status: 'lost', lossReason: 'time', endedAt: state.deadlineAt, activeHotspotId: null,
      feedback: { kind: 'error', message: room.loseMessage } };
  }
  if (event.type === 'START') {
    return state.status === 'idle' ? start(room, now, state.sessionId + 1) : state;
  }
  if (event.type === 'PAUSE_ENCOUNTER') {
    return state.status === 'boss' ? transition(room, state, { type: event.paused ? 'PAUSE' : 'RESUME' }, now) : state;
  }
  if (event.type === 'PAUSE') {
    return (state.status === 'playing' || state.status === 'boss') && state.pausedAt === null
      ? { ...state, pausedAt: now, encounter: state.encounter ? { ...state.encounter, paused: true } : null } : state;
  }
  if (event.type === 'RESUME') {
    if ((state.status !== 'playing' && state.status !== 'boss') || state.pausedAt === null) return state;
    const pauseDuration = Math.max(0, now - state.pausedAt);
    return { ...state, pausedAt: null, totalPausedMs: state.totalPausedMs + pauseDuration,
      deadlineAt: (state.deadlineAt ?? now) + pauseDuration,
      encounter: state.encounter ? { ...state.encounter, paused: false } : null };
  }
  if (event.type === 'TICK') return state;
  if (state.pausedAt !== null) return state;
  if (state.status === 'boss' && state.encounter && room.finalEncounter) {
    if (event.type === 'BEGIN_ENCOUNTER' && !state.encounter.ready)
      return { ...state, encounter: { ...state.encounter, ready: true }, feedback: null };
    if (event.type !== 'STEP_ENCOUNTER') return state;
    const encounter = stepEncounter(room.finalEncounter, state.encounter, event.input, event.delta);
    if (encounter === state.encounter) return state;
    if (encounter.players.some(player => player.health <= 0)) return {
      ...state, encounter, status: 'lost', lossReason: 'health', endedAt: now,
      feedback: { kind: 'error', message: room.finalEncounter.defeatMessage },
    };
    if (encounter.phase === 'complete') return {
      ...state, encounter, status: 'won', endedAt: now,
      feedback: { kind: 'success', message: room.winMessage },
    };
    return { ...state, encounter };
  }
  if (state.status !== 'playing') return state;

  if (event.type === 'CLOSE_INSPECTION') {
    return { ...state, activeHotspotId: null, feedback: null };
  }
  if (event.type === 'SELECT_ITEM') {
    if (!state.collectedItemIds.includes(event.itemId)) return state;
    return { ...state, selectedItemId: state.selectedItemId === event.itemId ? null : event.itemId };
  }
  if (event.type === 'INSPECT_CLOSER' || event.type === 'USE_SELECTED_ITEM') {
    const hotspot = room.hotspots.find(h => h.id === state.activeHotspotId);
    if (!hotspot) return state;
    return event.type === 'INSPECT_CLOSER' ? revealItem(state, hotspot) : useSelectedItem(state, hotspot);
  }
  if (event.type === 'INTERACT') {
    const hotspot = room.hotspots.find(h => h.id === event.hotspotId);
    if (!hotspot) return withFeedback(state, 'error', 'That part of the tower cannot be found.', { hotspotId: event.hotspotId });
    if (!meetsRequirements(state, hotspot.requires)) {
      return withFeedback(state, 'info', hotspot.lockedDescription ?? `${hotspot.title} is locked for now. Solve the earlier puzzle first.`, { hotspotId: hotspot.id });
    }
    if (hotspot.kind === 'puzzle') {
      const puzzle = room.puzzles.find(p => p.id === hotspot.puzzleId);
      if (!puzzle || !meetsRequirements(state, puzzle.requires)) {
        return withFeedback(state, 'info', `${hotspot.title} needs something else before it will work.`, { hotspotId: hotspot.id });
      }
    }
    const clue = hotspot.kind === 'clue' ? room.clues.find(c => c.id === hotspot.clueId) : undefined;
    if (hotspot.kind === 'clue' && !clue) return withFeedback(state, 'error', 'That clue is missing from this room.', { hotspotId: hotspot.id });
    const inspected: GameState = {
      ...state, activeHotspotId: hotspot.id,
      collectedClueIds: clue ? addUnique(state.collectedClueIds, [clue.id]) : state.collectedClueIds,
      feedback: { kind: 'info', message: hotspot.description, hotspotId: hotspot.id },
    };
    return inspected.selectedItemId ? useSelectedItem(inspected, hotspot) : inspected;
  }
  if (event.type === 'SUBMIT_ANSWER') {
    const puzzle = room.puzzles.find(p => p.id === event.puzzleId);
    if (!puzzle) return withFeedback(state, 'error', 'That puzzle cannot be found.', { puzzleId: event.puzzleId });
    if (!meetsRequirements(state, puzzle.requires)) {
      return withFeedback(state, 'info', `${puzzle.title} is locked. Solve the earlier puzzle first.`, { puzzleId: puzzle.id });
    }
    const hotspot = room.hotspots.find(h => h.puzzleId === puzzle.id);
    if (hotspot && (!meetsRequirements(state, hotspot.requires)
      || (hotspot.requiredItemId && !state.unlockedHotspotIds.includes(hotspot.id))
      || state.activeHotspotId !== hotspot.id)) {
      return withFeedback(state, 'info', hotspot.lockedDescription ?? 'Open this lock before entering a code.', { puzzleId: puzzle.id });
    }
    if (state.solvedPuzzleIds.includes(puzzle.id)) {
      return withFeedback(state, 'info', `${puzzle.title} is already solved.`, { puzzleId: puzzle.id });
    }
    if (!event.answer.trim()) return withFeedback(state, 'info', 'Enter an answer first, then try again.', { puzzleId: puzzle.id });
    if (!isCorrectAnswer(puzzle.answerKind, puzzle.acceptedAnswers, event.answer)) {
      return withFeedback(state, 'error', puzzle.answerKind === 'code' ? 'Incorrect code. Try again.' : 'Incorrect answer. Try again.', { puzzleId: puzzle.id });
    }
    const solved: GameState = {
      ...state,
      solvedPuzzleIds: addUnique(state.solvedPuzzleIds, [puzzle.id]),
      collectedClueIds: addUnique(state.collectedClueIds, puzzle.rewardClueIds),
      collectedItemIds: addUnique(state.collectedItemIds, puzzle.rewardItemIds),
      feedback: { kind: 'success', message: puzzle.successMessage, puzzleId: puzzle.id },
    };
    if (hotspot?.kind === 'exit') return transition(room, solved, { type: 'ATTEMPT_ESCAPE' }, now);
    return solved;
  }
  if (event.type === 'REQUEST_HOTSPOT_HINT') {
    const hotspot = room.hotspots.find(h => h.id === event.hotspotId && h.id === state.activeHotspotId);
    if (!hotspot?.hint || state.unlockedHotspotIds.includes(hotspot.id)) return state;
    return revealHint(room, state, hotspot.hint, now, { hotspotId: hotspot.id });
  }
  if (event.type === 'REQUEST_HINT') {
    const puzzle = room.puzzles.find(p => p.id === event.puzzleId);
    if (!puzzle) return withFeedback(state, 'error', 'That puzzle cannot be found.', { puzzleId: event.puzzleId });
    if (!meetsRequirements(state, puzzle.requires)) {
      return withFeedback(state, 'info', `${puzzle.title} is locked. Solve the earlier puzzle first.`, { puzzleId: puzzle.id });
    }
    const hotspot = room.hotspots.find(h => h.puzzleId === puzzle.id);
    if (state.solvedPuzzleIds.includes(puzzle.id)) return state;
    if (hotspot && !meetsRequirements(state, hotspot.requires)) {
      return withFeedback(state, 'info', hotspot.lockedDescription ?? 'This puzzle is locked for now.', { puzzleId: puzzle.id });
    }
    if (hotspot && state.activeHotspotId !== hotspot.id) return state;
    return revealHint(room, state, puzzle.hint, now, { puzzleId: puzzle.id });
  }
  if (event.type === 'ATTEMPT_ESCAPE') {
    const exit = room.hotspots.find(h => h.kind === 'exit');
    if (!meetsRequirements(state, room.exitRequirements)
      || (exit?.requiredItemId && !state.unlockedHotspotIds.includes(exit.id))
      || (exit?.puzzleId && !state.solvedPuzzleIds.includes(exit.puzzleId))) {
      return withFeedback(state, 'info', 'The door will not open yet.', { hotspotId: exit?.id });
    }
    if (room.finalEncounter) return { ...state, status: 'boss', activeHotspotId: null, selectedItemId: null,
      encounter: createEncounter(room.finalEncounter), feedback: { kind: 'info', message: room.finalEncounter.introduction } };
    return { ...state, status: 'won', endedAt: now, activeHotspotId: null,
      feedback: { kind: 'success', message: room.winMessage, hotspotId: exit?.id } };
  }
  return state;
}
