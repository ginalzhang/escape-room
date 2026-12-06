import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { rapunzelRoom } from '../data/rapunzelRoom';
import { GameProvider } from '../game/GameProvider';
import { EngineDemo } from './EngineDemo';

vi.mock('./TowerScene', () => ({
  TowerScene: ({ onInspect, dragLook }: { onInspect: (id: string) => void; dragLook: boolean }) =>
    <><canvas /><button type="button" disabled={!dragLook} onClick={() => onInspect('wall-clock')}>Inspect clock</button></>,
}));

vi.mock('./TowerIntro', () => ({
  TowerIntro: ({ onComplete }: { onComplete: () => void }) =>
    <button type="button" onClick={onComplete}>Skip introduction</button>,
}));

vi.mock('./BossArena', () => ({ BossArena: () => <div>3D arena</div> }));
vi.mock('./BasementTransition', () => ({
  BasementTransition: ({ onComplete }: { onComplete: () => void }) =>
    <button onClick={onComplete}>Skip reveal</button>,
}));
vi.mock('./ending/EndingScene', () => ({ EndingScene: () => <div>Ending terrace</div> }));

function startGame() {
  vi.useFakeTimers();
  render(<GameProvider room={rapunzelRoom}><EngineDemo /></GameProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Skip introduction' }));
  expect(screen.getByRole('heading', { name: 'Explore the tower' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Start the adventure' }));
}

const idleCard = () => screen.queryByRole('dialog', { name: 'Explore the tower' });
const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Explore the tower card', () => {
  it('skips the card on an inspection close and after releasing controls', () => {
    startGame();
    fireEvent.click(screen.getByRole('button', { name: 'Inspect clock' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(idleCard()).toBeNull();
    expect((screen.getByRole('button', { name: 'Inspect clock' }) as HTMLButtonElement).disabled).toBe(false);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(idleCard()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Resume exploring' }));
    expect((screen.getByRole('button', { name: 'Inspect clock' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('keeps the timer still after Escape until Resume is clicked', () => {
    startGame();
    advance(1250);
    expect(screen.getByRole('timer').getAttribute('aria-label')).toBe('Time remaining: 09:59');
    fireEvent.keyDown(window, { key: 'Escape' });
    advance(600_000);
    expect(screen.getByRole('timer').getAttribute('aria-label')).toBe('Time remaining: 09:59');
    expect(screen.getByRole('button', { name: 'Resume exploring' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Resume exploring' }));
    advance(1000);
    expect(screen.getByRole('timer').getAttribute('aria-label')).toBe('Time remaining: 09:58');
  });

  it('also pauses when Escape releases browser pointer lock', () => {
    startGame();
    const canvas = document.querySelector('canvas');
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, value: canvas });
    fireEvent(document, new Event('pointerlockchange'));
    advance(1250);
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, value: null });
    fireEvent(document, new Event('pointerlockchange'));
    advance(600_000);
    expect(screen.getByRole('timer').getAttribute('aria-label')).toBe('Time remaining: 09:59');
    expect(screen.getByRole('button', { name: 'Resume exploring' })).toBeTruthy();
    Reflect.deleteProperty(document, 'pointerLockElement');
  });

  it('waits three minutes since the last input and preserves an unfinished answer', () => {
    startGame();
    fireEvent.click(screen.getByRole('button', { name: 'Inspect clock' }));
    const code = screen.getByLabelText('Code') as HTMLInputElement;
    advance(120_000);
    fireEvent.keyDown(code, { key: '3' });
    fireEvent.change(code, { target: { value: '3' } });
    advance(179_999);
    expect(idleCard()).toBeNull();
    advance(1);
    expect(idleCard()).toBeTruthy();
    expect(screen.getByRole('timer').getAttribute('aria-label')).toBe('Time remaining: 05:00');

    fireEvent.click(screen.getByRole('button', { name: 'Return to clue' }));
    expect(idleCard()).toBeNull();
    expect(code.value).toBe('3');
    expect(document.activeElement).toBe(code);
  });
});

describe('boss ending integration', () => {
  it('takes the story shortcut into the existing celebration, choices, report, and a fresh room', () => {
    vi.useFakeTimers();
    render(<GameProvider room={rapunzelRoom} previewBoss><EngineDemo /></GameProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Skip reveal' }));
    fireEvent.click(screen.getByRole('button', { name: 'I’m stuck, let me out' }));
    expect(screen.getByRole('heading', { name: /OMG, CONGRATS!/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Yes! Let’s fly' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'No, I’ll stay' }));
    advance(1200);
    expect(screen.getByText(rapunzelRoom.finalEncounter!.ui.assistedLabel)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Play Again' }));
    expect(screen.getByRole('timer').getAttribute('aria-label')).toBe('Time remaining: 10:00');
    expect(screen.getByText('0 / 4')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /OMG, CONGRATS!/ })).toBeNull();
  });
});
