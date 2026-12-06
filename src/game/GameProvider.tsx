import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { createInitialState, getAvailableHotspotIds, getElapsedSeconds, getRemainingSeconds, transition } from './engine';
import type { GameActions, GameContextValue, GameEvent, RoomDefinition } from './types';

export const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ room, children }: { room: RoomDefinition; children: ReactNode }) {
  const [state, setState] = useState(createInitialState);
  const [now, setNow] = useState(() => Date.now());

  const dispatch = useCallback((event: GameEvent) => {
    const at = Date.now();
    setState(previous => transition(room, previous, event, at));
    setNow(at);
  }, [room]);

  useEffect(() => {
    if (state.status !== 'playing' || state.pausedAt !== null) return;
    const reconcile = () => dispatch({ type: 'TICK' });
    const onVisibilityChange = () => { if (document.visibilityState === 'visible') reconcile(); };
    const timer = window.setInterval(reconcile, 250);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [state.status, state.pausedAt, dispatch]);

  const actions = useMemo<GameActions>(() => ({
    startGame: () => dispatch({ type: 'START' }),
    restartGame: () => dispatch({ type: 'RESTART' }),
    pauseGame: () => dispatch({ type: 'PAUSE' }),
    resumeGame: () => dispatch({ type: 'RESUME' }),
    interact: hotspotId => dispatch({ type: 'INTERACT', hotspotId }),
    closeInspection: () => dispatch({ type: 'CLOSE_INSPECTION' }),
    inspectCloser: () => dispatch({ type: 'INSPECT_CLOSER' }),
    selectItem: itemId => dispatch({ type: 'SELECT_ITEM', itemId }),
    useSelectedItem: () => dispatch({ type: 'USE_SELECTED_ITEM' }),
    requestHotspotHint: hotspotId => dispatch({ type: 'REQUEST_HOTSPOT_HINT', hotspotId }),
    submitAnswer: (puzzleId, answer) => dispatch({ type: 'SUBMIT_ANSWER', puzzleId, answer }),
    requestHint: puzzleId => dispatch({ type: 'REQUEST_HINT', puzzleId }),
    attemptEscape: () => dispatch({ type: 'ATTEMPT_ESCAPE' }),
  }), [dispatch]);

  const value = useMemo<GameContextValue>(() => ({
    room, state, remainingSeconds: getRemainingSeconds(state, now),
    elapsedSeconds: getElapsedSeconds(state, now),
    availableHotspotIds: getAvailableHotspotIds(room, state), actions,
  }), [room, state, now, actions]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
