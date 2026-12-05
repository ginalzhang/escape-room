import { useCallback, useEffect, useRef, useState } from 'react';
import { GameOutcome } from '../components/game/GameOutcome';
import { useGame } from '../game/useGame';
import { TowerScene } from './TowerScene';
import type { RoomTurn } from './TowerScene';
import { TowerIntro } from './TowerIntro';

const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

const INACTIVITY_MS = 3 * 60 * 1000;
const activityEvents = ['keydown', 'pointerdown', 'pointermove', 'mousemove', 'wheel'] as const;

export function EngineDemo() {
  const { room, state, remainingSeconds, availableHotspotIds, actions } = useGame();
  const [introComplete, setIntroComplete] = useState(false);
  const [roomTurn, setRoomTurn] = useState<RoomTurn>();
  const [answer, setAnswer] = useState('');
  const [locked, setLocked] = useState(false);
  const [dragLook, setDragLook] = useState(false);
  const [inactive, setInactive] = useState(false);
  const [preferDrag, setPreferDrag] = useState(false);
  const lockPending = useRef(false);
  const [lookedAtId, setLookedAtId] = useState<string | null>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const answerInput = useRef<HTMLInputElement>(null);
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
    if (document.pointerLockElement) document.exitPointerLock();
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
    setInactive(false);
    actions.restartGame();
    requestLook();
  };

  useEffect(() => {
    if (!playing || inactive) return;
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
  }, [playing, inactive, state.sessionId, stopLook]);

  useEffect(() => {
    const updateLock = () => {
      const canvas = canvasHost.current?.querySelector('canvas');
      const captured = Boolean(canvas && document.pointerLockElement === canvas);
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
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && dragLook) stopLook(); };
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
  }, [dragLook, startDragLook, stopLook]);

  useEffect(() => {
    if (!playing || active) stopLook();
  }, [playing, active, stopLook]);

  useEffect(() => {
    setAnswer('');
  }, [state.sessionId, active?.id, acceptsAnswer]);

  useEffect(() => {
    if (acceptsAnswer && !inactive) answerInput.current?.focus();
  }, [state.sessionId, active?.id, acceptsAnswer, inactive]);

  const finishIntro = useCallback(() => setIntroComplete(true), []);
  const showDoor = useCallback(() => {
    setRoomTurn('waiting');
    setIntroComplete(true);
  }, []);
  const turnAround = useCallback((direction: 'left' | 'right') => {
    setRoomTurn(current => current === 'waiting' ? direction : current);
  }, []);
  const finishTurn = useCallback(() => setRoomTurn('done'), []);

  useEffect(() => {
    if (roomTurn !== 'waiting') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      turnAround(event.key === 'ArrowLeft' ? 'left' : 'right');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [roomTurn, turnAround]);

  const startAdventure = () => {
    actions.startGame();
    requestLook();
  };

  if (state.status === 'idle' && !introComplete) {
    return <TowerIntro onComplete={finishIntro} onDissolved={showDoor} />;
  }

  return <div className="game-app">
    <div className="scene-host" ref={canvasHost} aria-label="First-person tower room"><TowerScene dragLook={dragLook} roomTurn={roomTurn} onRoomRevealed={finishTurn} onLookAt={setLookedAtId} onInspect={inspect} /></div>
    <header className="game-hud">
      <div><span className="eyebrow">A fairy-tale escape room</span><h1>{room.title}</h1></div>
      {(roomTurn === undefined || state.status !== 'idle') && <div className="hud-status"><span>{state.solvedPuzzleIds.length} / {room.puzzles.length} puzzles</span>
        <div className="timer" role="timer" aria-label={`Time remaining: ${formatTime(remainingSeconds)}`}><small>Time remaining</small><strong>{formatTime(remainingSeconds)}</strong></div>
      </div>}
    </header>

    {playing && locked && !active && !inactive && <div className="reticle-layer" aria-hidden="true">
      <span className={`reticle ${lookedAt ? 'aimed' : ''}`}>+</span>
      <span className="target-label">{lookedAt ? `${lookedAt.title} · click to inspect` : 'Look at an object to inspect it'}</span>
    </div>}

    {playing && dragLook && !active && !inactive && <p className="drag-help">WASD or arrows to walk · drag to look · click objects to inspect · Esc releases controls</p>}

    {playing && !active && !inactive && !locked && !dragLook &&
      <button className="primary resume-control" onClick={requestLook}>Resume exploring</button>}

    {playing && inactive && <div className="welcome-overlay inactivity-overlay">
      <section className="resume-panel" role="dialog" aria-modal="true" aria-labelledby="inactivity-title">
        <h2 id="inactivity-title">Explore the tower</h2>
        <p>You’ve been inactive for three minutes. The timer is still running.</p>
        <button autoFocus className="primary" onClick={resume}>{active ? 'Return to clue' : 'Resume exploring'}</button>
      </section>
    </div>}

    {state.status === 'idle' && roomTurn === 'waiting' && <div className="room-reveal intro-controls">
      <p>Press ← or → to look behind you.</p>
      <button className="primary" autoFocus onClick={() => turnAround('left')}>Turn around</button>
    </div>}

    {state.status === 'idle' && roomTurn === 'done' && <div className="room-reveal intro-controls">
      <button className="primary" autoFocus onClick={startAdventure}>Start the adventure</button>
    </div>}

    {state.status === 'idle' && roomTurn === undefined && <div className="welcome-overlay"><div className="welcome-card">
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
        <form onSubmit={event => { event.preventDefault(); actions.submitAnswer(activePuzzle.id, answer); }}>
          <label htmlFor="puzzle-answer">{activePuzzle.answerKind === 'code' ? 'Code' : 'Your answer'}</label>
          <div className="answer-row"><input ref={answerInput} id="puzzle-answer"
            aria-describedby={references.length ? references.map(clue => `reference-${clue.id}`).join(' ') : undefined} value={answer} onChange={event => setAnswer(event.target.value)} autoComplete="off" />
            <button className="primary" type="submit">Submit</button></div>
          {activePuzzle.answerKind === 'code' && <div className="keypad" role="group" aria-label="Code keypad">
            {'1234567890'.split('').map(digit => <button key={digit} type="button" onClick={() => setAnswer(value => value + digit)}>{digit}</button>)}
            <button type="button" onClick={() => setAnswer(value => value.slice(0, -1))}>Delete digit</button>
          </div>}
        </form>
      </>}
      {activePuzzle && puzzleSolved && <>
        <p>{activePuzzle.successMessage}</p>
        {room.clues.filter(clue => activePuzzle.rewardClueIds?.includes(clue.id)).map(clue => <blockquote key={clue.id}>{clue.text}</blockquote>)}
      </>}
      {hint && (hintUsed ? <p className="hint">Hint: {hint.text}</p>
        : <button className="text-button" onClick={() => activePuzzle ? actions.requestHint(activePuzzle.id) : actions.requestHotspotHint(active.id)}>
          {hintCost ? `Use Hint (-${hintCost}s)` : 'Show hint'}
        </button>)}
      {active.kind === 'exit' && !activePuzzle && !needsKey && <button className="primary" onClick={actions.attemptEscape}>Try the door</button>}
      <p className="inspection-help">
        {hint && !hintUsed && hintCost > 0 && <>Hints cost {hintCost} seconds and your answer is still required. </>}
        Close to return to the room.
      </p>
    </section>}

    {playing && <aside className="game-journal" inert={inactive}>
      {pinnedClues.length > 0 && <section className="journal-pinned" aria-labelledby="pinned-clues">
        <h2 id="pinned-clues">Pinned clues</h2>
        {pinnedClues.map(clue => <div className="clue-reference" key={clue.id}>
          <strong>{clue.title}</strong>
          <p>{clue.text}</p>
        </div>)}
      </section>}
      <section><span className="eyebrow">Collected</span><h2>Inventory</h2>
        {state.collectedItemIds.length ? <ul>{room.items.filter(item => state.collectedItemIds.includes(item.id)).map(item =>
          <li key={item.id}><button className="inventory-item" type="button" aria-pressed={state.selectedItemId === item.id}
            onClick={() => actions.selectItem(item.id)}><strong>{item.title}</strong><span>{item.description}</span></button></li>
        )}</ul> : <p className="empty">Your pockets are empty.</p>}
      </section>
      <section><span className="eyebrow">Remember</span><h2>Clues</h2>
        {otherClues.length ? <ul>{otherClues.map(clue => <li key={clue.id}><strong>{clue.title}</strong><span>{clue.text}</span></li>)}</ul>
          : <p className="empty">No other clues collected yet.</p>}
      </section>
      {nextObject && <section className="next-object"><h2>Next to inspect</h2>
        <p>{nextObject.title}</p>
      </section>}
      {debugShortcuts && <section><span className="eyebrow">Development only</span><h2>Object shortcuts</h2>
        {availableHotspots.map(h => <button className="debug-hotspot" key={h.id} onClick={() => inspect(h.id)}>{h.title}</button>)}
      </section>}
    </aside>}
    {playing && state.feedback && <p className={`game-feedback ${state.feedback.kind}`} role="status" aria-live="polite">{state.feedback.message}</p>}
    <GameOutcome onPlayAgain={restart} />
  </div>;
}
