import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { rapunzelRoom } from '../data/rapunzelRoom';
import { GameProvider } from '../game/GameProvider';
import { useGame } from '../game/useGame';
import type { EncounterState } from '../game/encounterTypes';
import { RatBossFight } from './RatBossFight';

vi.mock('./BossArena', () => ({ BossArena: () => <div>3D arena</div> }));
vi.mock('./BasementTransition', () => ({ BasementTransition: ({ onComplete }: { onComplete: () => void }) => <button onClick={onComplete}>Skip reveal</button> }));
function Probe() {
  const { state } = useGame();
  return <output data-testid="state">{JSON.stringify(state)}</output>;
}
const snapshot = () => JSON.parse(screen.getByTestId('state').textContent!).encounter as EncounterState;
const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
function start(seconds = 600) {
  vi.useFakeTimers();
  render(<GameProvider room={{ ...rapunzelRoom, durationSeconds: seconds }} previewBoss><RatBossFight /><Probe /></GameProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Skip reveal' }));
  expect(screen.getByRole('dialog', { name: 'It takes both of you.' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'We’re ready' }));
}
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('split-screen keyboard controls', () => {
  it('keeps both players and health visible, moves them independently, and supports held fire', () => {
    start();
    expect(screen.getByLabelText('Player 1 view')).toBeTruthy();
    expect(screen.getByLabelText('Player 2 view')).toBeTruthy();
    expect(screen.getByLabelText('Player 1 health: 4 of 4')).toBeTruthy();
    expect(screen.getByLabelText('Player 2 health: 4 of 4')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'w', code: 'KeyW' });
    fireEvent.keyDown(window, { key: 'ArrowRight', code: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'f', code: 'KeyF' });
    fireEvent.keyDown(window, { key: '/', code: 'Slash' });
    advance(700);
    const state = snapshot();
    expect(state.players[0].z).toBeLessThan(5.2);
    expect(state.players[0].x).toBe(-3.1);
    expect(state.players[1].x).toBeGreaterThan(3.1);
    expect(state.players[1].z).toBe(5.2);
    expect(state.stats.shots[0]).toBeGreaterThan(1);
    expect(state.stats.shots[1]).toBeGreaterThan(1);
  });

  it('pauses on Escape, ignores held controls, clears keys, and resumes without stuck movement', () => {
    start();
    fireEvent.keyDown(window, { key: 'w', code: 'KeyW' }); advance(100);
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'A breath between battles' })).toBeTruthy();
    const before = snapshot();
    fireEvent.keyDown(window, { key: 'Enter', code: 'Enter' });
    advance(1000);
    expect(snapshot()).toEqual(before);
    expect(screen.getByRole('timer').getAttribute('aria-label')).toBe('Time remaining: 10:00');
    fireEvent.click(screen.getByRole('button', { name: 'Resume fight' }));
    advance(200);
    expect(snapshot().players[0].z).toBe(before.players[0].z);
    expect(snapshot().stats.shots).toEqual([0, 0]);
  });

  it('pauses safely on blur, freezes the clock, then enforces the deadline after resuming', () => {
    start(2);
    fireEvent(window, new Event('blur'));
    expect(snapshot().paused).toBe(true);
    advance(2100);
    expect(JSON.parse(screen.getByTestId('state').textContent!).status).toBe('boss');
    fireEvent.click(screen.getByRole('button', { name: 'Resume fight' }));
    advance(2100);
    const state = JSON.parse(screen.getByTestId('state').textContent!);
    expect(state.status).toBe('lost');
    expect(state.lossReason).toBe('time');
  });

  it('offers an explicit story shortcut from the fight and the pause menu', () => {
    start();
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'I’m stuck, let me out' }));
    const state = JSON.parse(screen.getByTestId('state').textContent!);
    expect(state.status).toBe('won');
    expect(state.encounter.assisted).toBe(true);
    expect(state.encounter.stats.combos).toBe(0);
  });
});
