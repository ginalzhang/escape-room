import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { towerEnding as text } from '../../data/rapunzelRoom';
import { Confetti } from './Confetti';
import { EndingScene } from './EndingScene';
import './ending.css';

type EndingPhase = 'celebration' | 'flying' | 'landed' | 'fading' | 'stayed';

export function TowerEnding({ elapsedSeconds, onPlayAgain, resultDetails }: { elapsedSeconds: number; onPlayAgain: () => void; resultDetails?: ReactNode }) {
  const [phase, setPhase] = useState<EndingPhase>('celebration');
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const primaryButton = useRef<HTMLButtonElement>(null);
  const land = useCallback(() => setPhase(current => current === 'flying' ? 'landed' : current), []);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return;
    const update = () => setReducedMotion(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => { primaryButton.current?.focus(); }, [phase]);

  useEffect(() => {
    if (phase !== 'fading') return;
    const timeout = window.setTimeout(() => setPhase('stayed'), reducedMotion ? 0 : 1200);
    return () => window.clearTimeout(timeout);
  }, [phase, reducedMotion]);

  const celebrating = phase === 'celebration';
  const flying = phase === 'flying';
  const replay = phase === 'landed' || phase === 'stayed';
  const dark = phase === 'fading' || phase === 'stayed';
  const scenePhase = flying ? 'flying' : phase === 'landed' ? 'landed' : 'celebration';

  return <section className={`tower-ending tower-ending--${phase}`} aria-label={text.chapter}>
    {phase !== 'stayed' && <div className="ending-scene" role="img" aria-label={celebrating || dark ? text.sceneDescription : text.flightDescription}>
      <EndingScene phase={scenePhase} reducedMotion={reducedMotion} onLanded={land} />
    </div>}
    <div className="ending-vignette" aria-hidden="true" />
    {(celebrating || phase === 'landed') && <Confetti />}
    {dark && <div className="ending-blackout" aria-hidden="true" />}

    {celebrating && <>
      <header className="ending-heading">
        <span className="ending-eyebrow">✦ {text.chapter} ✦</span>
        <h1>{text.title}<span>{text.subtitle}</span></h1>
      </header>
      <section className="ending-dialogue" aria-labelledby="rapunzel-ending-name">
        <span className="ending-speaker" id="rapunzel-ending-name">{text.speaker}</span>
        <p className="ending-greeting">{text.greeting}</p>
        <h2>{text.invitation}</h2>
        <p className="ending-note">{text.invitationNote}</p>
        <div className="ending-actions">
          <button ref={primaryButton} className="ending-button ending-button--yes" onClick={() => setPhase('flying')}>{text.yes}<span aria-hidden="true"> ↗</span></button>
          <button className="ending-button ending-button--no" onClick={() => setPhase('fading')}>{text.no}</button>
        </div>
      </section>
    </>}

    {flying && <>
      <header className="ending-heading ending-heading--flight">
        <span className="ending-eyebrow">{text.flightChapter}</span>
        <h1>{text.flightTitle}</h1>
      </header>
      <div className="ending-flight-caption">
        <p role="status">{text.flightMessage}</p>
        <button ref={primaryButton} className="ending-skip" onClick={land}>{text.skipFlight}</button>
      </div>
    </>}

    {replay && <div className="ending-replay-wrap">
      <section className="ending-replay" aria-labelledby="ending-replay-title">
        <span className="ending-replay-star" aria-hidden="true">✦</span>
        <span className="ending-eyebrow">{text.chapter}</span>
        <h1 id="ending-replay-title">{phase === 'landed' ? text.landedTitle : text.stayedTitle}</h1>
        <p>{phase === 'landed' ? text.landedMessage : text.stayedMessage}</p>
        <div className="ending-time"><span>{text.timeLabel}</span><strong>{Math.floor(elapsedSeconds / 60)}m {String(elapsedSeconds % 60).padStart(2, '0')}s</strong></div>
        {resultDetails}
        <p className="ending-replay-question">{text.replayQuestion}</p>
        <button ref={primaryButton} className="ending-button ending-button--yes" onClick={onPlayAgain}>{text.playAgain}<span aria-hidden="true"> ↻</span></button>
      </section>
    </div>}
  </section>;
}
