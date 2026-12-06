import { useCallback, useRef, useState } from 'react';
import { useGame } from '../game/useGame';
import { ARENA, distance, getEncounterTarget } from '../game/encounterGeometry';
import { BasementTransition } from './BasementTransition';
import { BossArena } from './BossArena';
import { useCombatControls } from './boss/useCombatControls';
import { useCombatAudio } from './boss/useCombatAudio';
import './boss/boss.css';
import rapunzelGuide from '../../assets/basement/rapunzel-guide.png';

const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

function Heart({ full }: { full: boolean }) {
  return <svg className={full ? 'heart-full' : 'heart-empty'} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3.1 12.4C-2 7.2 4.8-.8 12 5.6 19.2-.8 26 7.2 20.9 12.4Z" /></svg>;
}

function BossCombat() {
  const { room, state, remainingSeconds, actions } = useGame();
  const config = room.finalEncounter!;
  const s = state.encounter!;
  const combat = useRef(s);
  combat.current = s;
  const [sound, setSound] = useState(true);
  const [shake, setShake] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useCombatControls(actions, state.status === 'boss', s.ready, s.paused);
  useCombatAudio(s, sound);
  const target = getEncounterTarget(config, s);
  const phaseNumber = s.phase === 'shield' ? 1 : s.phase === 'hunt' ? 2 : 3;
  const totalHealth = config.shieldCycles + config.huntHits + 1;
  const health = s.phase === 'falling' || s.phase === 'complete' ? 0 : totalHealth - s.shieldHits - s.huntHits;
  const hazard = s.hazards.find(h => s.time >= h.start);
  const exposed = s.exposedUntil > s.time;
  const coated = s.coatedTargetId !== null;
  const outOfRange = target && s.players.some(player => distance(player, target.at) > ARENA.range);
  const guide = outOfRange ? config.guides.outOfRange : coated ? config.guides.coated : exposed ? config.guides.exposed : config.guides[s.phase];
  const statusLabel = coated ? config.ui.coatedLabel : exposed ? config.ui.exposedLabel : s.phase === 'shield' ? config.ui.shieldLabel : hazard ? config.ui.attackLabel : s.phase === 'complete' ? config.ui.exitLabel : config.phaseNames[phaseNumber - 1];
  const showModal = !s.ready || s.paused;
  const debug = import.meta.env.DEV && new URLSearchParams(window.location.search).has('debug');

  return <main className={`boss-fight boss-fight--${s.phase}`} data-phase={s.phase} data-ready={s.ready} data-paused={s.paused} aria-label={config.title}>
    <div className="boss-canvas" aria-label={`Split-screen ${config.title} boss arena`}><BossArena combat={combat} config={config} shake={shake} /></div>
    <div className="boss-split-line" aria-hidden="true" />
    {[0, 1].map(id => <section className={`boss-player-view boss-player-view--${id + 1} ${s.time - s.players[id].lastHitAt < 0.45 ? 'is-hurt' : ''}`} key={id} aria-label={`${config.ui.playerNames[id]} view`}>
      <div className="boss-view-vignette" aria-hidden="true" />
      <div className="boss-player-hud">
        <div className="boss-player-identity"><span className="boss-player-number">{id + 1}</span><div><strong>{config.ui.playerRoles[id]}</strong><small>{config.ui.playerNames[id]}</small></div></div>
        <div className="boss-player-health" aria-label={`${config.ui.playerNames[id]} health: ${s.players[id].health} of ${config.maxPlayerHealth}`}>
          {Array.from({ length: config.maxPlayerHealth }, (_, i) => <Heart key={i} full={i < s.players[id].health} />)}
        </div>
        <div className="boss-player-keys"><kbd>{config.ui.movementKeys[id]}</kbd><span>+</span><kbd className="boss-action-key">{config.ui.actionKeys[id]}</kbd></div>
      </div>
    </section>)}
    <header className="boss-heading">
      <div className="boss-phase-name"><span>{String(phaseNumber).padStart(2, '0')} / 03</span>{config.phaseNames[phaseNumber - 1]}</div>
      <h1>{config.title}</h1>
      <div className="boss-health-track" role="progressbar" aria-label={`${config.title} health`} aria-valuemin={0} aria-valuemax={totalHealth} aria-valuenow={health}>
        <span style={{ width: `${health / totalHealth * 100}%` }} />
        {Array.from({ length: totalHealth - 1 }, (_, i) => <i key={i} style={{ left: `${(i + 1) / totalHealth * 100}%` }} />)}
      </div>
      <p className={`boss-target-status ${coated ? 'is-coated' : exposed ? 'is-exposed' : ''}`}>{statusLabel}
        {(coated || exposed) && <span>{Math.max(0, (coated ? s.coatedUntil : s.exposedUntil) - s.time).toFixed(1)}s</span>}
      </p>
    </header>
    <div className="boss-session-controls">
      <div className={`boss-time ${remainingSeconds < 60 ? 'is-urgent' : ''}`} role="timer" aria-label={`Time remaining: ${formatTime(remainingSeconds)}`}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" /></svg>{formatTime(remainingSeconds)}
      </div>
      <button type="button" onClick={() => actions.pauseEncounter(true)} disabled={!s.ready || state.status !== 'boss'} aria-label={config.ui.pauseButton}>Ⅱ <span>{config.ui.pauseButton}</span></button>
    </div>
    {state.status === 'boss' && !showModal && <button className="boss-story-shortcut boss-story-shortcut--hud" type="button" onClick={actions.skipEncounter}>{config.ui.skipFight}</button>}
    {s.ready && s.time - s.phaseAt < 2.4 && <div className="boss-phase-announcement" key={s.phase} aria-live="polite">
      {s.phase === 'falling' ? config.guides.falling : config.phaseMessages[phaseNumber - 1]}
    </div>}
    {s.ready && hazard && <div className="boss-attack-callout" role="status"><strong>{config.attackNames[hazard.kind]}</strong><span>{config.attackGuides[hazard.kind]}</span></div>}
    {s.ready && !showModal && <aside className={`boss-guide ${coated ? 'boss-guide--coated' : ''}`} aria-label={`${config.ui.guideName}’s guidance`}>
      <img src={rapunzelGuide} alt="" />
      <div><strong>{config.ui.guideName}</strong><p>{guide}</p></div>
    </aside>}
    {s.ready && <p className="boss-controls-hint">{config.ui.controlsHint}</p>}
    {showModal && state.status === 'boss' && <div className="boss-modal-backdrop">
      <section className="boss-modal" role="dialog" aria-modal="true" aria-labelledby="boss-modal-title" onKeyDown={event => {
        if (event.key !== 'Tab') return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>('button,input');
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }}>
        <h2 id="boss-modal-title">{s.ready ? config.ui.pauseTitle : config.ui.readyTitle}</h2>
        <p>{s.ready ? config.ui.pauseText : config.ui.readyText}</p>
        <div className="boss-modal-roles">{[0, 1].map(id => <div key={id}><strong>{config.ui.playerNames[id]} · {config.ui.playerRoles[id]}</strong><kbd>{config.ui.movementKeys[id]}</kbd><kbd>{config.ui.actionKeys[id]}</kbd></div>)}</div>
        <div className="boss-settings">
          <label><input type="checkbox" checked={sound} onChange={event => setSound(event.target.checked)} />{config.ui.soundLabel}</label>
          <label><input type="checkbox" checked={shake} onChange={event => setShake(event.target.checked)} />{config.ui.motionLabel}</label>
        </div>
        <button className="boss-primary" autoFocus onClick={event => { event.currentTarget.blur(); if (s.ready) actions.pauseEncounter(false); else actions.beginEncounter(); }}>{s.ready ? config.ui.resumeButton : config.ui.readyButton}</button>
        <button className="boss-story-shortcut" type="button" onClick={actions.skipEncounter}>{config.ui.skipFight}</button>
      </section>
    </div>}
    {debug && <output hidden data-testid="combat-debug">{JSON.stringify(s)}</output>}
  </main>;
}

export function RatBossFight() {
  const { room, state } = useGame();
  const [entered, setEntered] = useState(false);
  const enter = useCallback(() => setEntered(true), []);
  if (!room.finalEncounter || !state.encounter) return null;
  if (!entered && state.status === 'boss') return <BasementTransition lines={room.finalEncounter.basementReveal} skipLabel={room.finalEncounter.ui.skipReveal} onComplete={enter} />;
  return <BossCombat />;
}
