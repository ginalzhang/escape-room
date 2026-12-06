import type { CombatInput, EncounterDefinition, EncounterState } from './encounterTypes';

export type GameStatus = 'idle' | 'playing' | 'boss' | 'won' | 'lost';
export type FeedbackKind = 'info' | 'success' | 'error';
export type AnswerKind = 'text' | 'code';

export interface Requirement {
  solvedPuzzleIds?: string[];
  clueIds?: string[];
  unlockedHotspotIds?: string[];
  itemIds?: string[];
}

export interface ClueDefinition {
  id: string;
  title: string;
  text: string;
}

export interface ItemDefinition {
  id: string;
  title: string;
  description: string;
}

export interface HintDefinition {
  id: string;
  text: string;
}

export interface PuzzleDefinition {
  id: string;
  title: string;
  prompt?: string;
  answerKind: AnswerKind;
  acceptedAnswers: string[];
  requires?: Requirement;
  rewardClueIds?: string[];
  rewardItemIds?: string[];
  hint: HintDefinition;
  successMessage: string;
}

export interface HotspotDefinition {
  id: string;
  title: string;
  description: string;
  kind: 'clue' | 'object' | 'puzzle' | 'exit';
  clueId?: string;
  referenceClueIds?: string[];
  puzzleId?: string;
  requires?: Requirement;
  requiredItemId?: string;
  unlockedDescription?: string;
  lockedDescription?: string;
  hint?: HintDefinition;
  hiddenItem?: { itemId: string; actionLabel: string; foundMessage: string };
}

export interface RoomDefinition {
  id: string;
  title: string;
  introduction: string;
  durationSeconds: number;
  hintPenaltySeconds?: number;
  clues: ClueDefinition[];
  items: ItemDefinition[];
  puzzles: PuzzleDefinition[];
  hotspots: HotspotDefinition[];
  exitRequirements: Requirement;
  finalEncounter?: EncounterDefinition;
  winMessage: string;
  loseMessage: string;
}

export interface GameFeedback {
  kind: FeedbackKind;
  message: string;
  hotspotId?: string;
  puzzleId?: string;
}

export interface GameState {
  status: GameStatus;
  /** Increments on Start and Restart; use it to reset scene camera and visuals. */
  sessionId: number;
  startedAt: number | null;
  deadlineAt: number | null;
  pausedAt: number | null;
  totalPausedMs: number;
  endedAt: number | null;
  lossReason: 'time' | 'health' | null;
  encounter: EncounterState | null;
  collectedClueIds: string[];
  collectedItemIds: string[];
  solvedPuzzleIds: string[];
  revealedHintIds: string[];
  activeHotspotId: string | null;
  selectedItemId: string | null;
  unlockedHotspotIds: string[];
  feedback: GameFeedback | null;
}

export type GameEvent =
  | { type: 'START' }
  | { type: 'RESTART' }
  | { type: 'TICK' }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'INTERACT'; hotspotId: string }
  | { type: 'CLOSE_INSPECTION' }
  | { type: 'INSPECT_CLOSER' }
  | { type: 'SELECT_ITEM'; itemId: string }
  | { type: 'USE_SELECTED_ITEM' }
  | { type: 'REQUEST_HOTSPOT_HINT'; hotspotId: string }
  | { type: 'SUBMIT_ANSWER'; puzzleId: string; answer: string }
  | { type: 'REQUEST_HINT'; puzzleId: string }
  | { type: 'ATTEMPT_ESCAPE' }
  | { type: 'BEGIN_ENCOUNTER' }
  | { type: 'SKIP_ENCOUNTER' }
  | { type: 'PAUSE_ENCOUNTER'; paused: boolean }
  | { type: 'STEP_ENCOUNTER'; input: CombatInput; delta: number };

export interface GameActions {
  startGame(): void;
  restartGame(): void;
  pauseGame(): void;
  resumeGame(): void;
  interact(hotspotId: string): void;
  closeInspection(): void;
  inspectCloser(): void;
  selectItem(itemId: string): void;
  useSelectedItem(): void;
  requestHotspotHint(hotspotId: string): void;
  submitAnswer(puzzleId: string, answer: string): void;
  requestHint(puzzleId: string): void;
  attemptEscape(): void;
  beginEncounter(): void;
  pauseEncounter(paused: boolean): void;
  stepEncounter(input: CombatInput, delta: number): void;
  skipEncounter(): void;
}

export interface GameContextValue {
  room: RoomDefinition;
  state: GameState;
  remainingSeconds: number;
  elapsedSeconds: number;
  availableHotspotIds: string[];
  actions: GameActions;
}
