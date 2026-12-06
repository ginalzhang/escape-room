import { useEffect, useRef } from 'react';
import type { GameActions } from '../../game/types';

const keysToCode: Record<string, string> = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', f: 'KeyF', '/': 'Slash', Enter: 'Enter', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight' };
const controls = new Set([...Object.values(keysToCode), 'NumpadEnter']);

export function useCombatControls(actions: GameActions, running: boolean, ready: boolean, paused: boolean) {
  const keys = useRef(new Set<string>());
  useEffect(() => {
    keys.current.clear();
    if (!running || !ready) return;
    const down = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!event.repeat) actions.pauseEncounter(!paused);
        keys.current.clear();
        return;
      }
      if (paused || event.target instanceof HTMLInputElement) return;
      const code = event.code || keysToCode[event.key] || keysToCode[event.key.toLowerCase()];
      if (controls.has(code)) { event.preventDefault(); keys.current.add(code); }
    };
    const up = (event: KeyboardEvent) => keys.current.delete(event.code || keysToCode[event.key] || keysToCode[event.key.toLowerCase()]);
    const blur = () => { keys.current.clear(); actions.pauseEncounter(true); };
    const hidden = () => { if (document.hidden) blur(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      keys.current.clear();
      window.removeEventListener('keydown', down); window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur); document.removeEventListener('visibilitychange', hidden);
    };
  }, [actions, running, ready, paused]);

  useEffect(() => {
    if (!running || !ready || paused) return;
    let frame = 0, previous = performance.now(), accumulated = 0;
    const update = (now: number) => {
      accumulated += Math.min((now - previous) / 1000, 0.1);
      previous = now;
      if (accumulated >= 1 / 30) {
        const held = (key: string) => Number(keys.current.has(key));
        actions.stepEncounter({ players: [
          { x: held('KeyD') - held('KeyA'), z: held('KeyS') - held('KeyW'), fire: keys.current.has('KeyF') },
          { x: held('ArrowRight') - held('ArrowLeft'), z: held('ArrowDown') - held('ArrowUp'), fire: Boolean(held('Enter') || held('Slash') || held('NumpadEnter')) },
        ] }, accumulated);
        accumulated = 0;
      }
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [actions, running, ready, paused]);
}
