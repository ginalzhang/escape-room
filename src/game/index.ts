export { GameProvider } from './GameProvider';
export { useGame } from './useGame';
export { createInitialState, transition, meetsRequirements, normalizeText, isCorrectAnswer,
  getRemainingSeconds, getElapsedSeconds, getAvailableHotspotIds } from './engine';
export type { RoomDefinition, Requirement, HotspotDefinition, PuzzleDefinition, ClueDefinition,
  ItemDefinition, GameState, GameEvent, GameActions, GameContextValue, GameFeedback, GameStatus } from './types';
