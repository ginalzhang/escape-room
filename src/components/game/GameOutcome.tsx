import { useEffect, useRef, type ReactNode } from 'react';
import { useGame } from '../../game/useGame';

export function GameOutcome({ onPlayAgain, winScreen }: { onPlayAgain: () => void; winScreen?: ReactNode }) {
  const { room, state, elapsedSeconds } = useGame();
  const playAgainRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (state.status === 'won' || state.status === 'lost') playAgainRef.current?.focus();
  }, [state.status]);
  if (state.status === 'lost') return <div className="loss-screen">
    <section className="loss-screen__content" role="dialog" aria-modal="true" aria-labelledby="outcome-title" aria-describedby="outcome-message">
      <svg className="loss-screen__clock" viewBox="0 0 160 160" aria-hidden="true">
        <circle cx="80" cy="80" r="70" fill="none" stroke="currentColor" strokeWidth="3" />
        <circle cx="80" cy="80" r="58" fill="none" stroke="currentColor" strokeOpacity=".45" strokeWidth="1" />
        <path d="M80 20v11m0 98v11M20 80h11m98 0h11M38 38l8 8m68 68 8 8m0-84-8 8m-68 68-8 8" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <path d="M80 80V39M80 80l-24 20" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
        <circle cx="80" cy="80" r="6" fill="currentColor" />
      </svg>
      <span className="loss-screen__time" aria-label="Time remaining: zero minutes">00:00</span>
      <h2 id="outcome-title">You lost</h2>
      <p className="loss-screen__subtitle">The final chime</p>
      <p id="outcome-message" className="loss-screen__message">{room.loseMessage}</p>
      <div className="loss-screen__progress" aria-label="Your progress">
        <span><strong>{state.solvedPuzzleIds.length} / {room.puzzles.length}</strong> puzzles solved</span>
        <span><strong>{Math.floor(elapsedSeconds / 60)}m {String(elapsedSeconds % 60).padStart(2, '0')}s</strong> in the tower</span>
      </div>
      <button ref={playAgainRef} type="button" onClick={onPlayAgain}>Try again</button>
    </section>
  </div>;
  if (state.status !== 'won') return null;
  if (winScreen) return <>{winScreen}</>;
  return <div className="outcome-backdrop">
    <section className="outcome" role="dialog" aria-modal="true" aria-labelledby="outcome-title" aria-describedby="outcome-message">
      <span className="outcome-symbol" aria-hidden="true">✧</span>
      <h2 id="outcome-title">The tower opens!</h2>
      <p id="outcome-message">{room.winMessage}</p>
      <p>Time played: {Math.floor(elapsedSeconds / 60)}m {String(elapsedSeconds % 60).padStart(2, '0')}s</p>
      <button ref={playAgainRef} type="button" onClick={onPlayAgain}>Play Again</button>
    </section>
  </div>;
}
