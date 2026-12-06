import { useEffect, useRef, type ReactNode } from 'react';
import { useGame } from '../../game/useGame';

export function GameOutcome({ onPlayAgain, winScreen }: { onPlayAgain: () => void; winScreen?: ReactNode }) {
  const { room, state, elapsedSeconds, remainingSeconds, actions } = useGame();
  const encounter = room.finalEncounter;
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
      <span className="loss-screen__time" aria-label={`Time remaining: ${remainingSeconds} seconds`}>{String(Math.floor(remainingSeconds / 60)).padStart(2, '0')}:{String(remainingSeconds % 60).padStart(2, '0')}</span>
      <h2 id="outcome-title">You lost</h2>
      <p className="loss-screen__subtitle">{state.lossReason === 'health' ? encounter?.ui.healthLossTitle : encounter?.ui.timeLossTitle ?? 'The final chime'}</p>
      <p id="outcome-message" className="loss-screen__message">{state.lossReason === 'health' ? encounter?.defeatMessage : room.loseMessage}</p>
      <div className="loss-screen__progress" aria-label="Your progress">
        <span><strong>{state.solvedPuzzleIds.length} / {room.puzzles.length}</strong> puzzles solved</span>
        <span><strong>{Math.floor(elapsedSeconds / 60)}m {String(elapsedSeconds % 60).padStart(2, '0')}s</strong> in the tower</span>
      </div>
      <button ref={playAgainRef} type="button" onClick={onPlayAgain}>Try again</button>
      {state.encounter && encounter && <button className="boss-story-shortcut" type="button" onClick={actions.skipEncounter}>{encounter.ui.skipFight}</button>}
    </section>
  </div>;
  if (state.status !== 'won') return null;
  if (winScreen) return <>{winScreen}</>;
  return <div className="outcome-backdrop">
    <section className="outcome" role="dialog" aria-modal="true" aria-labelledby="outcome-title" aria-describedby="outcome-message">
      <span className="outcome-symbol" aria-hidden="true">✧</span>
      <h2 id="outcome-title">{encounter?.ui.winTitle ?? 'The tower opens!'}</h2>
      <p id="outcome-message">{room.winMessage}</p>
      {encounter && state.encounter ? <>
        <p className="boss-win-tagline">{encounter.ui.winReport}</p>
        <dl className="boss-win-report">
          <div><dt>{encounter.ui.reportLabels[0]}</dt><dd>{Math.floor(elapsedSeconds / 60)}m {String(elapsedSeconds % 60).padStart(2, '0')}s</dd></div>
          <div><dt>{encounter.ui.reportLabels[1]}</dt><dd>{state.encounter.stats.combos}</dd></div>
          <div><dt>{encounter.ui.reportLabels[2]}</dt><dd>{state.encounter.players[0].health} + {state.encounter.players[1].health}</dd></div>
          <div><dt>{encounter.ui.reportLabels[3]}</dt><dd>{state.solvedPuzzleIds.length} / {room.puzzles.length}</dd></div>
        </dl>
      </> : <p>Time played: {Math.floor(elapsedSeconds / 60)}m {String(elapsedSeconds % 60).padStart(2, '0')}s</p>}
      <button ref={playAgainRef} type="button" onClick={onPlayAgain}>Play Again</button>
    </section>
  </div>;
}
