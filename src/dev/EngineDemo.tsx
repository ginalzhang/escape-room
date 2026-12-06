import './answer-feedback.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GameOutcome } from '../components/game/GameOutcome';
import { useGame } from '../game/useGame';
import { TowerScene } from './TowerScene';
import { TowerIntro } from './TowerIntro';
import { TowerEnding } from './ending/TowerEnding';
import { RatBossFight } from './RatBossFight';
import { EncounterReport } from '../components/game/EncounterReport';

const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

function KeyIcon() {
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="10" cy="11" r="6" /><path d="m14.5 15.5 12 12m-6-6 3-3m-6 0 3-3" />
  </svg>;
}

const INACTIVITY_MS = 3 * 60 * 1000;
const activityEvents = ['keydown', 'pointerdown', 'pointermove', 'mousemove', 'wheel'] as const;

export function EngineDemo() {
  const { room, state, remainingSeconds, elapsedSeconds, availableHotspotIds, actions } = useGame();
  const [opening, setOpening] = useState<'intro' | 'skipped' | 'room'>('intro');
  const [previewEnding, setPreviewEnding] = useState(() => import.meta.env.DEV && new URLSearchParams(window.location.search).get('previewEnding') === '1');
  const [answer, setAnswer] = useState('');
  const [answerSubmitted, setAnswerSubmitted] = useState(false);
  const [locked, setLocked] = useState(false);
  const [dragLook, setDragLook] = useState(false);
  const [inactive, setInactive] = useState(false);
  const [preferDrag, setPreferDrag] = useState(false);
  const lockPending = useRef(false);
  const wasLocked = useRef(false);
  const suppressUnlockPause = useRef(false);
  const [lookedAtId, setLookedAtId] = useState<string | null>(null);
  const [menuPanel, setMenuPanel] = useState<'hints' | 'settings' | 'leave' | null>(null);
  const [showControls, setShowControls] = useState(true);
  const [hintText, setHintText] = useState<string | null>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const answerInput = useRef<HTMLInputElement>(null);
  const correctFeedback = useRef<HTMLParagraphElement>(null);
  const active = room.hotspots.find(h => h.id === state.activeHotspotId);
  const activePuzzle = room.puzzles.find(p => p.id === active?.puzzleId);
  const activeClue = room.clues.find(c => c.id === active?.clueId);
  const collectedClues = room.clues.filter(clue => state.collectedClueIds.includes(clue.id));
  const references = collectedClues.filter(clue => active?.referenceClueIds?.includes(clue.id));
  const journalReferences = room.hotspots.flatMap(hotspot => hotspot.referenceClueIds ?? []);
  const pinnedClues = collectedClues.filter(clue => journalReferences.includes(clue.id));
  const otherClues = collectedClues.filter(clue => !journalReferences.includes(clue.id));
  const selectedItem = room.items.find(item => item.id === state.selectedItemId);
  const needsKey = Boolean(active?.requiredItemId && !state.unlockedHotspotIds.includes(active.id));
  const puzzleSolved = Boolean(activePuzzle && state.solvedPuzzleIds.includes(activePuzzle.id));
  const acceptsAnswer = Boolean(activePuzzle && !needsKey && !puzzleSolved);
  const puzzleFeedback = activePuzzle && state.feedback?.puzzleId === activePuzzle.id ? state.feedback : null;
  const incorrectAnswer = acceptsAnswer && answerSubmitted && puzzleFeedback?.kind === 'error';
  const answerDescriptions = references.map(clue => `reference-${clue.id}`);
  if (incorrectAnswer) answerDescriptions.push('answer-feedback');
  const hiddenItem = active?.hiddenItem;
  const hint = puzzleSolved ? undefined : activePuzzle?.hint ?? (needsKey ? active?.hint : undefined);
  const hintUsed = Boolean(hint && state.revealedHintIds.includes(hint.id));
  const hintCost = room.hintPenaltySeconds ?? 0;
  const availableHotspots = room.hotspots.filter(hotspot => availableHotspotIds.includes(hotspot.id));
  const lookedAt = availableHotspots.find(hotspot => hotspot.id === lookedAtId);
  const nextObject = availableHotspots.find(hotspot => {
    if (hotspot.hiddenItem) return !state.collectedItemIds.includes(hotspot.hiddenItem.itemId);
    if (hotspot.puzzleId) return !state.solvedPuzzleIds.includes(hotspot.puzzleId);
    if (hotspot.requiredItemId) return !state.unlockedHotspotIds.includes(hotspot.id);
    return hotspot.clueId && !state.collectedClueIds.includes(hotspot.clueId);
  });
  const playing = state.status === 'playing';
  const debugShortcuts = import.meta.env.DEV && new URLSearchParams(window.location.search).has('debug');
  const candlePercent = Math.max(0, Math.min(100, remainingSeconds / room.durationSeconds * 100));
  const showHint = (text: string) => setHintText(text);
  const changeAnswer = (value: string) => {
    setAnswer(value);
    setAnswerSubmitted(false);
  };

  const startDragLook = useCallback(() => {
    lockPending.current = false;
    setPreferDrag(true);
    setDragLook(true);
  }, []);

  const requestLook = useCallback(() => {
    const canvas = canvasHost.current?.querySelector('canvas');
    if (preferDrag || !canvas?.requestPointerLock) {
      startDragLook();
      return;
    }

    lockPending.current = true;
    const handleFailure = () => { if (lockPending.current) startDragLook(); };
    try {
      const request = canvas.requestPointerLock();
      if (request) void request.catch(handleFailure);
    } catch {
      handleFailure();
    }
  }, [preferDrag, startDragLook]);

  const stopLook = useCallback(() => {
    lockPending.current = false;
    setDragLook(false);
    if (document.pointerLockElement) {
      suppressUnlockPause.current = true;
      document.exitPointerLock();
    }
  }, []);

  const inspect = useCallback((id: string) => actions.interact(id), [actions]);

  const resume = () => {
    setInactive(false);
    if (!active) requestLook();
  };

  const closeInspection = () => {
    actions.closeInspection();
    requestLook();
  };

  const restart = () => {
    setPreviewEnding(false);
    setOpening('room');
    setInactive(false);
    actions.restartGame();
    requestLook();
  };

  useEffect(() => {
    if (!playing || inactive || state.pausedAt !== null) return;
    let lastActivity = Date.now();
    const recordActivity = () => { lastActivity = Date.now(); };
    let check = window.setTimeout(checkInactivity, INACTIVITY_MS);

    function checkInactivity() {
      const remaining = INACTIVITY_MS - (Date.now() - lastActivity);
      if (remaining > 0) {
        check = window.setTimeout(checkInactivity, remaining);
        return;
      }
      stopLook();
      setInactive(true);
    }

    for (const event of activityEvents) window.addEventListener(event, recordActivity, { passive: true });
    return () => {
      window.clearTimeout(check);
      for (const event of activityEvents) window.removeEventListener(event, recordActivity);
    };
  }, [playing, inactive, state.pausedAt, state.sessionId, stopLook]);

  useEffect(() => {
    const updateLock = () => {
      const canvas = canvasHost.current?.querySelector('canvas');
      const captured = Boolean(canvas && document.pointerLockElement === canvas);
      if (!captured && wasLocked.current && !suppressUnlockPause.current) actions.pauseGame();
      wasLocked.current = captured;
      suppressUnlockPause.current = false;
      setLocked(captured);
      if (captured) {
        lockPending.current = false;
        setDragLook(false);
      } else {
        setLookedAtId(null);
      }
    };
    const onLockError = () => { if (lockPending.current) startDragLook(); };
    const stopWhenHidden = () => { if (document.hidden) stopLook(); };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !playing || active || inactive || (!dragLook && !locked)) return;
      actions.pauseGame();
      stopLook();
    };
    document.addEventListener('pointerlockchange', updateLock);
    document.addEventListener('pointerlockerror', onLockError);
    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', stopLook);
    document.addEventListener('visibilitychange', stopWhenHidden);
    return () => {
      document.removeEventListener('pointerlockchange', updateLock);
      document.removeEventListener('pointerlockerror', onLockError);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('blur', stopLook);
      document.removeEventListener('visibilitychange', stopWhenHidden);
    };
  }, [actions, active, dragLook, inactive, locked, playing, startDragLook, stopLook]);

  useEffect(() => {
    if (!playing || active) stopLook();
  }, [playing, active, stopLook]);

  useEffect(() => {
    setAnswer('');
    setAnswerSubmitted(false);
  }, [state.sessionId, active?.id, acceptsAnswer]);

  useEffect(() => {
    if (puzzleSolved && puzzleFeedback?.kind === 'success') correctFeedback.current?.focus();
  }, [puzzleSolved, puzzleFeedback]);

  useEffect(() => {
    if (acceptsAnswer && !inactive) answerInput.current?.focus();
  }, [state.sessionId, active?.id, acceptsAnswer, inactive]);

  useEffect(() => {
    setHintText(null);
    setMenuPanel(null);
  }, [state.sessionId]);

  const skipIntro = useCallback(() => setOpening('skipped'), []);
  const revealRoom = useCallback(() => setOpening('room'), []);

  const startAdventure = () => {
    actions.startGame();
    requestLook();
  };

  if (previewEnding) return <TowerEnding elapsedSeconds={0} onPlayAgain={restart} />;

  if (state.encounter && state.status === 'won') return <TowerEnding elapsedSeconds={elapsedSeconds} onPlayAgain={restart} resultDetails={<EncounterReport />} />;
  if (state.encounter) return <><RatBossFight key={state.sessionId} /><GameOutcome onPlayAgain={restart} /></>;

  return <div className="game-app">
    <TowerIntro active={opening === 'intro'} onComplete={skipIntro} onDissolved={revealRoom}
      renderScene={(inside, cinematic) => <>
        <div className="scene-host" ref={canvasHost} aria-label="First-person tower room">
          <TowerScene dragLook={dragLook} onLookAt={setLookedAtId} onInspect={inspect} opening={cinematic} inside={inside} />
        </div>
        {inside && <header className="storybook-title"><span>A fairy-tale escape room</span><h1>{room.title}</h1></header>}
      </>} />

    {playing && <div className="hud-right">
      <div className="timer-plank" role="timer" aria-label={`Time remaining: ${formatTime(remainingSeconds)}`}>
        <small>Time left</small><strong>{formatTime(remainingSeconds)}</strong>
      </div>
      <aside className="clues-widget" aria-label="Clues" inert={inactive}>
        <div className="clues-ribbon"><h2>Clues</h2><span>{collectedClues.length} / {room.clues.length}</span></div>
        <div className="clues-paper" tabIndex={0} aria-label="Collected clues and next object">
          {pinnedClues.length > 0 && <section className="journal-pinned" aria-labelledby="pinned-clues">
            <h3 id="pinned-clues">Pinned clues</h3>
            {pinnedClues.map(clue => <div className="clue-reference" key={clue.id}>
              <strong>{clue.title}</strong><p>{clue.text}</p>
            </div>)}
          </section>}
          {nextObject && <p className="next-clue"><strong>Next to inspect</strong><br />{nextObject.title}</p>}
          {otherClues.length > 0 && <ul className="collected-clues">
            {otherClues.map(clue => <li className="is-done" key={clue.id}>
              <span className="clue-box" aria-hidden="true">✓</span>
              <div><strong>{clue.title}</strong><p className="clue-reveal">{clue.text}</p></div>
            </li>)}
          </ul>}
        </div>
      </aside>
    </div>}

    {playing && locked && !active && !inactive && <div className="reticle-layer" aria-hidden="true">
      <span className={`reticle ${lookedAt ? 'aimed' : ''}`}>+</span>
      <span className="target-label">{lookedAt ? `${lookedAt.title} · click to inspect` : 'Look at an object to inspect it'}</span>
    </div>}

    {playing && dragLook && !active && !inactive && <p className="drag-help">WASD or arrows to walk · drag to look · click objects to inspect · Esc releases controls</p>}

    {playing && !active && !inactive && !locked && !dragLook && <div className="pause-area">
      <nav className="signpost" aria-label="Pause menu"><span className="signpost-nail" aria-hidden="true" />
        <button className="sign-plank sign-plank--main" aria-label="Resume exploring" onClick={() => { setMenuPanel(null); actions.resumeGame(); requestLook(); }}><KeyIcon /> Resume</button>
        <button className="sign-plank" onClick={() => setMenuPanel(menuPanel === 'hints' ? null : 'hints')}>Hints</button>
        <button className="sign-plank" onClick={() => setMenuPanel(menuPanel === 'settings' ? null : 'settings')}>Settings</button>
        <button className="sign-plank" onClick={() => setMenuPanel(menuPanel === 'leave' ? null : 'leave')}>Leave tower</button>
      </nav>
      {showControls && <aside className="controls-note"><strong>How to explore</strong><span>WASD or arrows to walk</span><span>Mouse to look</span><span>Click to inspect</span><span>Esc to pause</span></aside>}
      {menuPanel && <aside className="menu-note" aria-live="polite">
        <button className="note-close" onClick={() => setMenuPanel(null)} aria-label="Close menu">×</button>
        {menuPanel === 'hints' && <><h2>Need a nudge?</h2><p>{nextObject ? `Inspect ${nextObject.title} to find your next clue.` : 'You have explored every object. Try the tower door!'}</p><p>Open a puzzle to use its hint. Each new hint costs {hintCost} seconds.</p>{state.revealedHintIds.map(id => { const revealed = [...room.puzzles.map(puzzle => puzzle.hint), ...room.hotspots.flatMap(hotspot => hotspot.hint ? [hotspot.hint] : [])].find(entry => entry.id === id); return revealed && <p className="menu-revealed-hint" key={id}>{revealed.text}</p>; })}</>}
        {menuPanel === 'settings' && <><h2>Settings</h2><label className="setting-row"><input type="checkbox" checked={showControls} onChange={event => setShowControls(event.target.checked)} /> Show controls note</label></>}
        {menuPanel === 'leave' && <><h2>Leave tower?</h2><p>Your current adventure will end.</p><button className="paper-action" onClick={() => window.location.reload()}>Leave tower</button></>}
      </aside>}
    </div>}

    {playing && inactive && <div className="welcome-overlay inactivity-overlay">
      <section className="resume-panel" role="dialog" aria-modal="true" aria-labelledby="inactivity-title">
        <h2 id="inactivity-title">Explore the tower</h2>
        <p>You’ve been inactive for three minutes. The timer is still running.</p>
        <button autoFocus className="primary" onClick={resume}>{active ? 'Return to clue' : 'Resume exploring'}</button>
      </section>
    </div>}

    {state.status === 'idle' && opening === 'room' && <div className="room-reveal intro-controls">
      <button className="primary" autoFocus onClick={startAdventure}>Start the adventure</button>
    </div>}

    {state.status === 'idle' && opening === 'skipped' && <div className="welcome-overlay"><div className="welcome-card">
      <span className="tower-mark" aria-hidden="true">♜</span><h2>Explore the tower</h2><p>{room.introduction}</p>
      <p className="control-help">WASD or arrow keys to walk. Mouse to look. Aim and click to inspect. Esc releases the mouse.</p>
      <button className="primary" onClick={startAdventure}>Start the adventure</button>
    </div></div>}

    {active && playing && <section className="inspection-panel" inert={inactive} aria-labelledby="inspection-title">
      <div className="inspection-head"><div><span className="eyebrow">Inspection</span><h2 id="inspection-title">{active.title}</h2></div>
        <button className="quiet" onClick={closeInspection}>Close</button></div>
      <p>{(!needsKey && active.unlockedDescription) || active.description}</p>
      {activeClue && <blockquote>{activeClue.text}</blockquote>}
      {references.map(clue => <blockquote className="clue-reference" id={`reference-${clue.id}`} key={clue.id}>
        <strong>{clue.title}</strong>
        <p>{clue.text}</p>
      </blockquote>)}
      {hiddenItem && (state.collectedItemIds.includes(hiddenItem.itemId)
        ? <p>{hiddenItem.foundMessage}</p>
        : <button className="primary" onClick={actions.inspectCloser}>{hiddenItem.actionLabel}</button>)}
      {needsKey && (selectedItem
        ? <button className="primary" onClick={actions.useSelectedItem}>Use {selectedItem.title}</button>
        : <p>Select a key from your inventory to use it here.</p>)}
      {activePuzzle && acceptsAnswer && <>
        {activePuzzle.prompt && <p className="puzzle-prompt">{activePuzzle.prompt}</p>}
        <form onSubmit={event => { event.preventDefault(); setAnswerSubmitted(true); actions.submitAnswer(activePuzzle.id, answer); }}>
          <label htmlFor="puzzle-answer">{activePuzzle.answerKind === 'code' ? 'Code' : 'Your answer'}</label>
          <div className="answer-row"><input ref={answerInput} id="puzzle-answer"
            aria-invalid={incorrectAnswer || undefined} aria-describedby={answerDescriptions.join(' ') || undefined}
            value={answer} onChange={event => changeAnswer(event.target.value)} autoComplete="off" />
            <button className="primary" type="submit">Submit</button></div>
          <div id="answer-feedback" role="status">
            {incorrectAnswer && <p className="answer-feedback answer-feedback--wrong">{puzzleFeedback.message}</p>}
          </div>
          {activePuzzle.answerKind === 'code' && <div className="keypad" role="group" aria-label="Code keypad">
            {'1234567890'.split('').map(digit => <button key={digit} type="button" onClick={() => changeAnswer(answer + digit)}>{digit}</button>)}
            <button type="button" onClick={() => changeAnswer(answer.slice(0, -1))}>Delete digit</button>
          </div>}
        </form>
      </>}
      {activePuzzle && puzzleSolved && <>
        <p className="answer-feedback answer-feedback--correct" ref={correctFeedback} tabIndex={-1}>
          <strong>Correct.</strong> {activePuzzle.successMessage}
        </p>
        {room.clues.filter(clue => activePuzzle.rewardClueIds?.includes(clue.id)).map(clue => <blockquote key={clue.id}>{clue.text}</blockquote>)}
      </>}
      {hint && (hintUsed ? <p className="hint">Hint: {hint.text}</p>
        : <button className="text-button" onClick={() => { if (activePuzzle) actions.requestHint(activePuzzle.id); else actions.requestHotspotHint(active.id); showHint(hint.text); }}>
          {hintCost ? `Use Hint (-${hintCost}s)` : 'Show hint'}
        </button>)}
      {active.kind === 'exit' && !activePuzzle && !needsKey && <button className="primary" onClick={actions.attemptEscape}>Try the door</button>}
      <p className="inspection-help">
        {hint && !hintUsed && hintCost > 0 && <>Hints cost {hintCost} seconds and your answer is still required. </>}
        Close to return to the room.
      </p>
    </section>}

    {playing && <div className="candle-meter" aria-label={`Candle burning: ${Math.round(candlePercent)}% remaining`}><div className="candle-label"><span aria-hidden="true">⌛</span> Candle burning</div><div className="candle-track"><span style={{ width: `${candlePercent}%` }} /></div></div>}
    {playing && <aside className="inventory-dock" aria-label="Inventory" inert={inactive}><h2>Inventory</h2><div className="inventory-slots">{Array.from({ length: 4 }, (_, index) => { const item = room.items.find(entry => entry.id === state.collectedItemIds[index]); return <div className="inventory-slot-wrap" key={index}><button className="inventory-slot" type="button" disabled={!item} aria-label={item ? item.title : `Empty slot ${index + 1}`} aria-pressed={item ? state.selectedItemId === item.id : undefined} title={item?.description} onClick={() => item && actions.selectItem(item.id)}>{item?.id.includes('key') ? <KeyIcon /> : item ? <span aria-hidden="true">⚙</span> : null}</button><small>{index + 1}</small></div>; })}</div></aside>}
    {playing && hintText && <aside className="hint-bubble" role="status"><button onClick={() => setHintText(null)} aria-label="Dismiss hint">×</button><strong>Little hint</strong><p>{hintText}</p></aside>}
    {playing && debugShortcuts && <aside className="debug-shortcuts" inert={inactive}><span>Development only</span>{availableHotspots.map(hotspot => <button className="debug-hotspot" key={hotspot.id} onClick={() => inspect(hotspot.id)}>{hotspot.title}</button>)}</aside>}
    {playing && state.feedback && state.feedback.message !== hintText
      && (state.feedback !== puzzleFeedback || state.feedback.kind === 'info') && <p className={`game-feedback ${state.feedback.kind}`} role="status" aria-live="polite">{state.feedback.message}</p>}
    <GameOutcome onPlayAgain={restart} winScreen={<TowerEnding elapsedSeconds={elapsedSeconds} onPlayAgain={restart} />} />
  </div>;
}
