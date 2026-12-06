import { StrictMode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { rapunzelRoom } from '../data/rapunzelRoom';
import { GameProvider } from './GameProvider';
import { useGame } from './useGame';

function Consumer({ name }: { name: string }) {
  const { state, remainingSeconds, actions } = useGame();
  return <div>
    <span data-testid={`${name}-status`}>{state.status}</span>
    <span data-testid={`${name}-time`}>{remainingSeconds}</span>
    <button onClick={actions.startGame}>Start from {name}</button>
    <button onClick={actions.restartGame}>Restart from {name}</button>
    <button onClick={actions.pauseGame}>Pause from {name}</button>
    <button onClick={actions.resumeGame}>Resume from {name}</button>
  </div>;
}

afterEach(() => { vi.useRealTimers(); });

describe('GameProvider timer and shared session', () => {
  it('stops its interval while paused and resumes from the same time', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_700_000_000_000);
    const view = render(<GameProvider room={{ ...rapunzelRoom, durationSeconds: 2 }}><Consumer name="one" /></GameProvider>);
    fireEvent.click(screen.getByText('Start from one'));
    act(() => { vi.advanceTimersByTime(500); });
    fireEvent.click(screen.getByText('Pause from one'));
    expect(vi.getTimerCount()).toBe(0);
    act(() => { vi.advanceTimersByTime(10_000); });
    expect(screen.getByTestId('one-status').textContent).toBe('playing');
    expect(screen.getByTestId('one-time').textContent).toBe('2');
    fireEvent.click(screen.getByText('Resume from one'));
    expect(vi.getTimerCount()).toBe(1);
    act(() => { vi.advanceTimersByTime(1500); });
    expect(screen.getByTestId('one-status').textContent).toBe('lost');
    view.unmount();
  });

  it('shares one state across consumers and cleans up the Strict Mode interval', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_700_000_000_000);
    const view = render(<StrictMode><GameProvider room={rapunzelRoom}>
      <Consumer name="one" /><Consumer name="two" />
    </GameProvider></StrictMode>);
    expect(vi.getTimerCount()).toBe(0);
    fireEvent.click(screen.getByText('Start from one'));
    expect(screen.getByTestId('two-status').textContent).toBe('playing');
    expect(vi.getTimerCount()).toBe(1);
    fireEvent.click(screen.getByText('Start from two'));
    expect(vi.getTimerCount()).toBe(1);
    act(() => { vi.advanceTimersByTime(1250); });
    expect(screen.getByTestId('one-time').textContent).toBe('599');
    expect(screen.getByTestId('two-time').textContent).toBe('599');
    fireEvent.click(screen.getByText('Restart from two'));
    expect(screen.getByTestId('one-time').textContent).toBe('600');
    expect(vi.getTimerCount()).toBe(1);
    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('reconciles a short test-configured timeout and removes its interval', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_700_000_000_000);
    const view = render(<GameProvider room={{ ...rapunzelRoom, durationSeconds: 2 }}><Consumer name="one" /></GameProvider>);
    fireEvent.click(screen.getByText('Start from one'));
    act(() => { vi.advanceTimersByTime(2000); });
    expect(screen.getByTestId('one-status').textContent).toBe('lost');
    expect(screen.getByTestId('one-time').textContent).toBe('0');
    expect(vi.getTimerCount()).toBe(0);
    view.unmount();
  });
});
