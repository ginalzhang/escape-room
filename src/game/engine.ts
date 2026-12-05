import type { GameEvent, GameState, Requirement, RoomDefinition } from './types';

export function createInitialState(): GameState {
  return {
    status: 'idle', sessionId: 0, startedAt: null, deadlineAt: null, endedAt: null,
    collectedClueIds: [], collectedItemIds: [], solvedPuzzleIds: [],
    revealedHintIds: [], activeHotspotId: null, feedback: null,
  };
}

export function meetsRequirements(state: GameState, requirement?: Requirement): boolean {
  return (!requirement?.solvedPuzzleIds || requirement.solvedPuzzleIds.every(id => state.solvedPuzzleIds.includes(id)))
    && (!requirement?.itemIds || requirement.itemIds.every(id => state.collectedItemIds.includes(id)));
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
  const at = state.endedAt ?? now;
  return Math.max(0, Math.ceil(((state.deadlineAt ?? at) - at) / 1000));
}

export function getElapsedSeconds(state: GameState, now: number): number {
  if (state.startedAt === null) return 0;
  return Math.max(0, Math.floor(((state.endedAt ?? now) - state.startedAt) / 1000));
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

/** Pure transition. Supply epoch milliseconds so callers and tests control the clock. */
export function transition(room: RoomDefinition, state: GameState, event: GameEvent, now: number): GameState {
  if (event.type === 'RESTART') return start(room, now, state.sessionId + 1);
  if (state.status === 'playing' && state.deadlineAt !== null && now >= state.deadlineAt) {
    return { ...state, status: 'lost', endedAt: state.deadlineAt, activeHotspotId: null,
      feedback: { kind: 'error', message: room.loseMessage } };
  }
  if (event.type === 'START') {
    return state.status === 'idle' ? start(room, now, state.sessionId + 1) : state;
  }
  if (event.type === 'TICK') return state;
  if (state.status !== 'playing') return state;

  if (event.type === 'CLOSE_INSPECTION') {
    return { ...state, activeHotspotId: null, feedback: null };
  }
  if (event.type === 'INTERACT') {
    const hotspot = room.hotspots.find(h => h.id === event.hotspotId);
    if (!hotspot) return withFeedback(state, 'error', 'That part of the tower cannot be found.', { hotspotId: event.hotspotId });
    if (!meetsRequirements(state, hotspot.requires)) {
      return withFeedback(state, 'info', `${hotspot.title} is locked for now. Solve the earlier puzzle first.`, { hotspotId: hotspot.id });
    }
    if (hotspot.kind === 'puzzle') {
      const puzzle = room.puzzles.find(p => p.id === hotspot.puzzleId);
      if (!puzzle || !meetsRequirements(state, puzzle.requires)) {
        return withFeedback(state, 'info', `${hotspot.title} needs something else before it will work.`, { hotspotId: hotspot.id });
      }
    }
    const clue = hotspot.kind === 'clue' ? room.clues.find(c => c.id === hotspot.clueId) : undefined;
    if (hotspot.kind === 'clue' && !clue) return withFeedback(state, 'error', 'That clue is missing from this room.', { hotspotId: hotspot.id });
    return {
      ...state, activeHotspotId: hotspot.id,
      collectedClueIds: clue ? addUnique(state.collectedClueIds, [clue.id]) : state.collectedClueIds,
      feedback: { kind: 'info', message: hotspot.description, hotspotId: hotspot.id },
    };
  }
  if (event.type === 'SUBMIT_ANSWER') {
    const puzzle = room.puzzles.find(p => p.id === event.puzzleId);
    if (!puzzle) return withFeedback(state, 'error', 'That puzzle cannot be found.', { puzzleId: event.puzzleId });
    if (!meetsRequirements(state, puzzle.requires)) {
      return withFeedback(state, 'info', `${puzzle.title} is locked. Solve the earlier puzzle first.`, { puzzleId: puzzle.id });
    }
    if (state.solvedPuzzleIds.includes(puzzle.id)) {
      return withFeedback(state, 'info', `${puzzle.title} is already solved.`, { puzzleId: puzzle.id });
    }
    if (!event.answer.trim()) return withFeedback(state, 'info', 'Enter an answer first, then try again.', { puzzleId: puzzle.id });
    if (!isCorrectAnswer(puzzle.answerKind, puzzle.acceptedAnswers, event.answer)) {
      return withFeedback(state, 'error', 'Not quite. Look at the clues and try again.', { puzzleId: puzzle.id });
    }
    return {
      ...state,
      solvedPuzzleIds: addUnique(state.solvedPuzzleIds, [puzzle.id]),
      collectedClueIds: addUnique(state.collectedClueIds, puzzle.rewardClueIds),
      collectedItemIds: addUnique(state.collectedItemIds, puzzle.rewardItemIds),
      feedback: { kind: 'success', message: puzzle.successMessage, puzzleId: puzzle.id },
    };
  }
  if (event.type === 'REQUEST_HINT') {
    const puzzle = room.puzzles.find(p => p.id === event.puzzleId);
    if (!puzzle) return withFeedback(state, 'error', 'That puzzle cannot be found.', { puzzleId: event.puzzleId });
    if (!meetsRequirements(state, puzzle.requires)) {
      return withFeedback(state, 'info', `${puzzle.title} is locked. Solve the earlier puzzle first.`, { puzzleId: puzzle.id });
    }
    return { ...state, revealedHintIds: addUnique(state.revealedHintIds, [puzzle.hint.id]),
      feedback: { kind: 'info', message: puzzle.hint.text, puzzleId: puzzle.id } };
  }
  if (event.type === 'ATTEMPT_ESCAPE') {
    const exitId = room.hotspots.find(h => h.kind === 'exit')?.id;
    if (!meetsRequirements(state, room.exitRequirements)) {
      return withFeedback(state, 'info', 'The door will not open yet. Solve every puzzle and find the key.', { hotspotId: exitId });
    }
    return { ...state, status: 'won', endedAt: now, activeHotspotId: null,
      feedback: { kind: 'success', message: room.winMessage, hotspotId: exitId } };
  }
  return state;
}
