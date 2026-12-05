import { useCallback, useEffect, useRef, useState } from 'react';
import { GameOutcome } from '../components/game/GameOutcome';
import { useGame } from '../game/useGame';
import { TowerScene } from './TowerScene';

const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

export function EngineDemo() {
  const { room, state, remainingSeconds, availableHotspotIds, actions } = useGame();
  const [answer, setAnswer] = useState('');
  const [locked, setLocked] = useState(false);
  const [lookedAtId, setLookedAtId] = useState<string | null>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const answerInput = useRef<HTMLInputElement>(null);
  const active = room.hotspots.find(h => h.id === state.activeHotspotId);
  const activePuzzle = room.puzzles.find(p => p.id === active?.puzzleId);
  const activeClue = room.clues.find(c => c.id === active?.clueId);
  const lookedAt = room.hotspots.find(h => h.id === lookedAtId);
  const playing = state.status === 'playing';
  const debugShortcuts = import.meta.env.DEV && new URLSearchParams(window.location.search).has('debug');

  const requestLook = useCallback(() => {
    const canvas = canvasHost.current?.querySelector('canvas');
    if (!canvas) return;
    const request = canvas.requestPointerLock();
    if (request && typeof request.catch === 'function') void request.catch(() => setLocked(false));
  }, []);

  const inspect = useCallback((id: string) => {
    actions.interact(id);
    if (document.pointerLockElement) document.exitPointerLock();
  }, [actions]);

  useEffect(() => {
    const updateLock = () => {
      const canvas = canvasHost.current?.querySelector('canvas');
      setLocked(Boolean(canvas && document.pointerLockElement === canvas));
      if (!document.pointerLockElement) setLookedAtId(null);
    };
    const stopOnBlur = () => { if (document.pointerLockElement) document.exitPointerLock(); };
    const stopWhenHidden = () => { if (document.hidden) stopOnBlur(); };
    document.addEventListener('pointerlockchange', updateLock);
    window.addEventListener('blur', stopOnBlur);
    document.addEventListener('visibilitychange', stopWhenHidden);
    return () => {
      document.removeEventListener('pointerlockchange', updateLock);
      window.removeEventListener('blur', stopOnBlur);
      document.removeEventListener('visibilitychange', stopWhenHidden);
      const canvas = canvasHost.current?.querySelector('canvas');
      if (canvas && document.pointerLockElement === canvas) document.exitPointerLock();
    };
  }, []);

  useEffect(() => {
    if ((!playing || active) && document.pointerLockElement) document.exitPointerLock();
  }, [playing, active]);

  useEffect(() => {
    setAnswer('');
    if (activePuzzle) answerInput.current?.focus();
  }, [state.sessionId, active?.id, activePuzzle]);

  return <div className="game-app">
    <div className="scene-host" ref={canvasHost} aria-label="First-person tower room"><TowerScene onLookAt={setLookedAtId} onInspect={inspect} /></div>
    <header className="game-hud">
      <div><span className="eyebrow">A fairy-tale escape room</span><h1>{room.title}</h1></div>
      <div className="hud-status"><span>{state.solvedPuzzleIds.length} / {room.puzzles.length} puzzles</span>
        <div className="timer" role="timer" aria-label={`Time remaining: ${formatTime(remainingSeconds)}`}><small>Time remaining</small><strong>{formatTime(remainingSeconds)}</strong></div>
      </div>
    </header>

    {playing && locked && !active && <div className="reticle-layer" aria-hidden="true">
      <span className={`reticle ${lookedAt ? 'aimed' : ''}`}>+</span>
      <span className="target-label">{lookedAt ? `${lookedAt.title} · click to inspect` : 'Look at an object to inspect it'}</span>
    </div>}

    {!locked && playing && !active && <div className="resume-panel">
      <h2>Explore the tower</h2><p>WASD to walk · move the mouse to look · aim the center reticle and click to inspect · Esc to pause.</p>
      <button className="primary" onClick={requestLook}>Resume exploring</button>
      <p className="resume-note">The curved stairs lead to the loft. The clues and exit are on the main floor.</p>
    </div>}

    {state.status === 'idle' && <div className="welcome-overlay"><div className="welcome-card">
      <span className="tower-mark" aria-hidden="true">♜</span><h2>Before the final chime</h2><p>{room.introduction}</p>
      <p className="control-help">WASD to walk and climb the stairs. Mouse to look. Aim and click to inspect. Esc pauses mouse-look.</p>
      <button className="primary" onClick={() => { actions.startGame(); requestLook(); }}>Start the adventure</button>
    </div></div>}

    {active && playing && <section className="inspection-panel" aria-labelledby="inspection-title">
      <div className="inspection-head"><div><span className="eyebrow">Inspection</span><h2 id="inspection-title">{active.title}</h2></div>
        <button className="quiet" onClick={actions.closeInspection}>Close</button></div>
      <p>{active.description}</p>
      {activeClue && <blockquote>{activeClue.text}</blockquote>}
      {activePuzzle && <>
        <p className="puzzle-prompt">{activePuzzle.prompt}</p>
        {!state.solvedPuzzleIds.includes(activePuzzle.id) && <form onSubmit={event => { event.preventDefault(); actions.submitAnswer(activePuzzle.id, answer); }}>
          <label htmlFor="puzzle-answer">Your answer</label>
          <div className="answer-row"><input ref={answerInput} id="puzzle-answer" value={answer} onChange={event => setAnswer(event.target.value)} autoComplete="off" />
            <button className="primary" type="submit">Submit</button></div>
        </form>}
        <button className="text-button" onClick={() => actions.requestHint(activePuzzle.id)}>Show hint</button>
        {state.revealedHintIds.includes(activePuzzle.hint.id) && <p className="hint">Hint: {activePuzzle.hint.text}</p>}
      </>}
      {active.kind === 'exit' && <button className="primary" onClick={actions.attemptEscape}>Try the door</button>}
      <p className="inspection-help">Close this card, then click Resume exploring to return to mouse-look.</p>
    </section>}

    {playing && <aside className="game-journal">
      <section><span className="eyebrow">Collected</span><h2>Inventory</h2>
        {state.collectedItemIds.length ? <ul>{state.collectedItemIds.map(id => { const item = room.items.find(i => i.id === id); return item && <li key={id}><strong>{item.title}</strong><span>{item.description}</span></li>; })}</ul> : <p className="empty">Your pockets are empty.</p>}
      </section>
      <section><span className="eyebrow">Remember</span><h2>Clues</h2>
        {state.collectedClueIds.length ? <ul>{state.collectedClueIds.map(id => { const clue = room.clues.find(c => c.id === id); return clue && <li key={id}><strong>{clue.title}</strong><span>{clue.text}</span></li>; })}</ul> : <p className="empty">The room has secrets to share.</p>}
      </section>
      <section><span className="eyebrow">Room objects</span><h2>To discover</h2>
        <ul>{room.hotspots.map(h => <li key={h.id}><strong>{h.title}</strong><span>{availableHotspotIds.includes(h.id) ? 'Accessible' : 'Locked for now'}</span></li>)}</ul>
      </section>
      {debugShortcuts && <section><span className="eyebrow">Development only</span><h2>Object shortcuts</h2>
        {room.hotspots.map(h => <button className="debug-hotspot" key={h.id} onClick={() => inspect(h.id)}>{h.title}</button>)}
      </section>}
    </aside>}
    {playing && state.feedback && <p className={`game-feedback ${state.feedback.kind}`} role="status" aria-live="polite">{state.feedback.message}</p>}
    <GameOutcome />
  </div>;
}
