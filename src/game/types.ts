export type GameStatus = 'idle' | 'playing' | 'won' | 'lost';
export type FeedbackKind = 'info' | 'success' | 'error';
export type AnswerKind = 'text' | 'code';

export interface Requirement {
  solvedPuzzleIds?: string[];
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

export interface PuzzleDefinition {
  id: string;
  title: string;
  prompt: string;
  answerKind: AnswerKind;
  acceptedAnswers: string[];
  requires?: Requirement;
  rewardClueIds?: string[];
  rewardItemIds?: string[];
  hint: { id: string; text: string };
  successMessage: string;
}

export interface HotspotDefinition {
  id: string;
  title: string;
  description: string;
  kind: 'clue' | 'puzzle' | 'exit';
  clueId?: string;
  puzzleId?: string;
  requires?: Requirement;
}

export interface RoomDefinition {
  id: string;
  title: string;
  introduction: string;
  durationSeconds: number;
  clues: ClueDefinition[];
  items: ItemDefinition[];
  puzzles: PuzzleDefinition[];
  hotspots: HotspotDefinition[];
  exitRequirements: Requirement;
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
  endedAt: number | null;
  collectedClueIds: string[];
  collectedItemIds: string[];
  solvedPuzzleIds: string[];
  revealedHintIds: string[];
  activeHotspotId: string | null;
  feedback: GameFeedback | null;
}

export type GameEvent =
  | { type: 'START' }
  | { type: 'RESTART' }
  | { type: 'TICK' }
  | { type: 'INTERACT'; hotspotId: string }
  | { type: 'CLOSE_INSPECTION' }
  | { type: 'SUBMIT_ANSWER'; puzzleId: string; answer: string }
  | { type: 'REQUEST_HINT'; puzzleId: string }
  | { type: 'ATTEMPT_ESCAPE' };

export interface GameActions {
  startGame(): void;
  restartGame(): void;
  interact(hotspotId: string): void;
  closeInspection(): void;
  submitAnswer(puzzleId: string, answer: string): void;
  requestHint(puzzleId: string): void;
  attemptEscape(): void;
}

export interface GameContextValue {
  room: RoomDefinition;
  state: GameState;
  remainingSeconds: number;
  elapsedSeconds: number;
  availableHotspotIds: string[];
  actions: GameActions;
}
