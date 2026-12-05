import { useEffect, useRef } from 'react';
import { useGame } from '../../game/useGame';

export function GameOutcome() {
  const { room, state, elapsedSeconds, actions } = useGame();
  const playAgainRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (state.status === 'won' || state.status === 'lost') playAgainRef.current?.focus();
  }, [state.status]);
  if (state.status !== 'won' && state.status !== 'lost') return null;
  const won = state.status === 'won';
  return <div className="outcome-backdrop">
    <section className="outcome" role="dialog" aria-modal="true" aria-labelledby="outcome-title" aria-describedby="outcome-message">
      <span className="outcome-symbol" aria-hidden="true">{won ? '✧' : '⌛'}</span>
      <h2 id="outcome-title">{won ? 'The tower opens!' : 'The final chime'}</h2>
      <p id="outcome-message">{won ? room.winMessage : room.loseMessage}</p>
      <p>Time played: {Math.floor(elapsedSeconds / 60)}m {String(elapsedSeconds % 60).padStart(2, '0')}s</p>
      <button ref={playAgainRef} type="button" onClick={actions.restartGame}>Play Again</button>
    </section>
  </div>;
}
