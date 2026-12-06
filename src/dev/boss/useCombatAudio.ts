import { useEffect, useRef } from 'react';
import type { EncounterState } from '../../game/encounterTypes';

/** Small original synthesized cues; no downloaded music or third-party audio. */
export function useCombatAudio(combat: EncounterState, enabled: boolean) {
  const audio = useRef<AudioContext | null>(null);
  const seen = useRef(0);
  useEffect(() => {
    if (!enabled) return;
    const unlock = () => {
      try {
        audio.current ??= new AudioContext();
        if (audio.current.state === 'suspended') void audio.current.resume().catch(() => {});
      } catch { /* Audio is optional when a browser blocks it. */ }
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => { window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
  }, [enabled]);
  useEffect(() => () => { void audio.current?.close().catch(() => {}); audio.current = null; }, []);
  useEffect(() => {
    const ctx = audio.current;
    const events = combat.effects.filter(e => e.id > seen.current);
    if (events.length) seen.current = Math.max(...events.map(e => e.id));
    if (!enabled || !ctx || ctx.state !== 'running' || combat.paused) return;
    for (const event of events) {
      const boom = event.kind === 'blast' || event.kind === 'crash';
      const duration = event.kind === 'crash' ? 0.75 : boom ? 0.38 : 0.13;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(boom ? 0.18 : 0.065, ctx.currentTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      gain.connect(ctx.destination);
      const oscillator = ctx.createOscillator();
      oscillator.type = boom ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(boom ? 115 : event.kind === 'coat' ? 470 : 230, ctx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(boom ? 30 : 110, ctx.currentTime + duration);
      oscillator.connect(gain); oscillator.start(); oscillator.stop(ctx.currentTime + duration);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
      if (boom) {
        const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.6;
        const noise = ctx.createBufferSource(); noise.buffer = buffer;
        noise.connect(gain); noise.start(); noise.onended = () => noise.disconnect();
      }
    }
  }, [combat.effects, combat.paused, enabled]);
}
