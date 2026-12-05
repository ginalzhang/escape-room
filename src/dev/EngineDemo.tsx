import { useCallback, useEffect, useRef, useState } from 'react';
import { GameOutcome } from '../components/game/GameOutcome';
import { useGame } from '../game/useGame';
import { TowerScene } from './TowerScene';
import { TowerIntro } from './TowerIntro';

const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

function KeyIcon() {
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="10" cy="11" r="6" /><path d="m14.5 15.5 12 12m-6-6 3-3m-6 0 3-3" />
  </svg>;
}

export function EngineDemo() {
  const { room, state, remainingSeconds, availableHotspotIds, actions } = useGame();
  const [answer, setAnswer] = useState('');
  const [locked, setLocked] = useState(false);
  const [lookedAtId, setLookedAtId] = useState<string | null>(null);
  const [menuPanel, setMenuPanel] = useState<'hints' | 'settings' | 'leave' | null>(null);
  const [showControls, setShowControls] = useState(true);
  const [hintText, setHintText] = useState<string | null>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const answerInput = useRef<HTMLInputElement>(null);
  const active = room.hotspots.find(h => h.id === state.activeHotspotId);
  const activePuzzle = room.puzzles.find(p => p.id === active?.puzzleId);
  const activeClue = room.clues.find(c => c.id === active?.clueId);
  const lookedAt = room.hotspots.find(h => h.id === lookedAtId);
  const playing = state.status === 'playing';
  const debugShortcuts = import.meta.env.DEV && new URLSearchParams(window.location.search).has('debug');
  const clueEntries = [
    { id: 'painted-mural', title: room.hotspots.find(h => h.id === 'painted-mural')?.title ?? 'Painted mural', done: state.collectedClueIds.includes('mural-symbols'), locked: false },
    { id: 'dressing-table-chest', title: room.hotspots.find(h => h.id === 'dressing-table-chest')?.title ?? 'Dressing-table chest', done: state.solvedPuzzleIds.includes('chest-code'), locked: false },
    { id: 'diary-page', title: room.hotspots.find(h => h.id === 'diary-page')?.title ?? 'Diary page', done: state.collectedClueIds.includes('diary-page'), locked: !availableHotspotIds.includes('diary-page') },
  ];
  const foundCount = clueEntries.filter(entry => entry.done).length;
  const candlePercent = Math.max(0, Math.min(100, remainingSeconds / room.durationSeconds * 100));
  const nextPuzzle = room.puzzles.find(p => !state.solvedPuzzleIds.includes(p.id) && (!p.requires?.solvedPuzzleIds || p.requires.solvedPuzzleIds.every(id => state.solvedPuzzleIds.includes(id))));

  const showHint = (text: string) => setHintText(text);
  const revealNextHint = () => {
    if (!nextPuzzle) return;
    actions.requestHint(nextPuzzle.id);
    showHint(nextPuzzle.hint.text);
    setMenuPanel(null);
  };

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

  useEffect(() => {
    setHintText(null);
    setMenuPanel(null);
  }, [state.sessionId]);

  if (state.status === 'idle') return <TowerIntro onComplete={actions.startGame} />;

  return <div className="game-app">
    <div className="scene-host" ref={canvasHost} aria-label="First-person tower room"><TowerScene onLookAt={setLookedAtId} onInspect={inspect} /></div>
    <header className="storybook-title"><span>A fairy-tale escape room</span><h1>{room.title}</h1></header>
    {playing && <div className="hud-right">
      <div className="timer-plank" role="timer" aria-label={`Time remaining: ${formatTime(remainingSeconds)}`}><small>Time left</small><strong>{formatTime(remainingSeconds)}</strong></div>
      <aside className="clues-widget" aria-label="Clues">
        <div className="clues-ribbon"><h2>Clues</h2><span>{foundCount} / 3</span></div>
        <div className="clues-paper" key={foundCount}>
          <ul>{clueEntries.map(entry => <li key={entry.id} className={entry.done ? 'is-done' : ''}><span className="clue-box" aria-hidden="true">{entry.done ? '✓' : ''}</span><span>{entry.title}</span>{entry.locked && <svg className="clue-lock" viewBox="0 0 20 22" role="img" aria-label="Locked"><path d="M5.5 9V6a4.5 4.5 0 0 1 9 0v3M4 9h12v10H4z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" /><circle cx="10" cy="14" r="1.2" fill="currentColor" /></svg>}</li>)}</ul>
          {state.collectedClueIds.map(id => { const clue = room.clues.find(c => c.id === id); return clue && <p className="clue-reveal" key={id}>{clue.text}</p>; })}
        </div>
      </aside>
    </div>}

    {playing && locked && !active && <div className="reticle-layer" aria-hidden="true">
      <span className={`reticle ${lookedAt ? 'aimed' : ''}`}>+</span>
      <span className="target-label">{lookedAt ? `${lookedAt.title} · click to inspect` : 'Look at an object to inspect it'}</span>
    </div>}

    {!locked && playing && !active && <div className="pause-area">
      <nav className="signpost" aria-label="Pause menu"><span className="signpost-nail" aria-hidden="true" />
        <button className="sign-plank sign-plank--main" onClick={() => { setMenuPanel(null); requestLook(); }}><KeyIcon /> Resume</button>
        <button className="sign-plank" onClick={() => setMenuPanel(menuPanel === 'hints' ? null : 'hints')}>Hints</button>
        <button className="sign-plank" onClick={() => setMenuPanel(menuPanel === 'settings' ? null : 'settings')}>Settings</button>
        <button className="sign-plank" onClick={() => setMenuPanel(menuPanel === 'leave' ? null : 'leave')}>Leave tower</button>
      </nav>
      {showControls && <aside className="controls-note"><strong>How to explore</strong><span>WASD to walk</span><span>Mouse to look</span><span>Click to inspect</span><span>Esc to pause</span></aside>}
      {menuPanel && <aside className="menu-note" aria-live="polite">
        <button className="note-close" onClick={() => setMenuPanel(null)} aria-label="Close menu">×</button>
        {menuPanel === 'hints' && <><h2>Need a nudge?</h2><p>{nextPuzzle ? `A hint for ${nextPuzzle.title} is ready.` : 'You have solved every puzzle. Try the tower door!'}</p>{nextPuzzle && <button className="paper-action" onClick={revealNextHint}>Show hint</button>}</>}
        {menuPanel === 'settings' && <><h2>Settings</h2><label className="setting-row"><input type="checkbox" checked={showControls} onChange={event => setShowControls(event.target.checked)} /> Show controls note</label></>}
        {menuPanel === 'leave' && <><h2>Leave tower?</h2><p>Your current adventure will end.</p><button className="paper-action" onClick={() => window.location.reload()}>Leave tower</button></>}
      </aside>}
    </div>}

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
        <button className="text-button" onClick={() => { actions.requestHint(activePuzzle.id); showHint(activePuzzle.hint.text); }}>Show hint</button>
        {state.revealedHintIds.includes(activePuzzle.hint.id) && <p className="hint">Hint: {activePuzzle.hint.text}</p>}
      </>}
      {active.kind === 'exit' && <button className="primary" onClick={actions.attemptEscape}>Try the door</button>}
      <p className="inspection-help">Close this card, then click Resume exploring to return to mouse-look.</p>
    </section>}

    {playing && <div className="candle-meter" aria-label={`Candle burning: ${Math.round(candlePercent)}% remaining`}><div className="candle-label"><span aria-hidden="true">⌛</span> Candle burning</div><div className="candle-track"><span style={{ width: `${candlePercent}%` }} /></div></div>}
    {playing && <aside className="inventory-dock" aria-label="Inventory"><h2>Inventory</h2><div className="inventory-slots">{Array.from({ length: 4 }, (_, index) => { const item = room.items.find(i => i.id === state.collectedItemIds[index]); return <div className="inventory-slot-wrap" key={index}><div className="inventory-slot" title={item?.description} aria-label={item ? item.title : `Empty slot ${index + 1}`}>{item?.id === 'golden-key' ? <KeyIcon /> : item?.id === 'brass-gear' ? <span aria-hidden="true">⚙</span> : null}</div><small>{index + 1}</small></div>; })}</div></aside>}
    {playing && hintText && <aside className="hint-bubble" role="status"><button onClick={() => setHintText(null)} aria-label="Dismiss hint">×</button><strong>Little hint</strong><p>{hintText}</p></aside>}
    {playing && debugShortcuts && <aside className="debug-shortcuts"><span>Development only</span>{room.hotspots.map(h => <button className="debug-hotspot" key={h.id} onClick={() => inspect(h.id)}>{h.title}</button>)}</aside>}
    {playing && state.feedback && state.feedback.message !== hintText && <p className={`game-feedback ${state.feedback.kind}`} role="status" aria-live="polite">{state.feedback.message}</p>}
    <GameOutcome />
  </div>;
}
