import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { towerEnding as text } from '../../data/rapunzelRoom';
import { TowerEnding } from './TowerEnding';

vi.mock('./EndingScene', () => ({
  EndingScene: ({ phase, onLanded }: { phase: string; onLanded: () => void }) =>
    phase === 'flying' ? <button onClick={onLanded}>Finish parachute flight</button> : null,
}));

afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('tower celebration and replay', () => {
  it('offers both choices, waits for landing, and then lets the player restart', () => {
    const restart = vi.fn();
    render(<TowerEnding elapsedSeconds={145} onPlayAgain={restart} />);
    expect(screen.getByText(text.greeting)).toBeTruthy();
    expect(screen.getByRole('button', { name: text.no })).toBeTruthy();
    expect(document.activeElement?.textContent).toContain(text.yes);
    expect(screen.queryByRole('button', { name: /Play Again/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Yes!/ }));
    expect(screen.getByText(text.flightMessage)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Play Again/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Finish parachute flight' }));

    expect(screen.getByRole('heading', { name: text.landedTitle })).toBeTruthy();
    expect(screen.getByText('2m 25s')).toBeTruthy();
    expect(document.activeElement?.textContent).toContain(text.playAgain);
    fireEvent.click(screen.getByRole('button', { name: /Play Again/ }));
    expect(restart).toHaveBeenCalledTimes(1);
  });

  it('fades to black after No before showing replay, without starting a flight', () => {
    vi.useFakeTimers();
    const restart = vi.fn();
    const { container } = render(<TowerEnding elapsedSeconds={75} onPlayAgain={restart} />);
    fireEvent.click(screen.getByRole('button', { name: text.no }));
    expect(container.querySelector('.ending-blackout')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Play Again/ })).toBeNull();
    expect(screen.queryByText(text.flightMessage)).toBeNull();
    act(() => { vi.advanceTimersByTime(1200); });
    expect(screen.getByRole('heading', { name: text.stayedTitle })).toBeTruthy();
    expect(container.querySelector('.ending-scene')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Play Again/ }));
    expect(restart).toHaveBeenCalledTimes(1);
  });

  it('can skip the flight and shows the same completed ending', () => {
    render(<TowerEnding elapsedSeconds={120} onPlayAgain={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Yes!/ }));
    fireEvent.click(screen.getByRole('button', { name: text.skipFlight }));
    expect(screen.getByRole('heading', { name: text.landedTitle })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Play Again/ })).toBeTruthy();
  });
});
