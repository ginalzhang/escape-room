import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { rapunzelRoom } from '../../data/rapunzelRoom';
import { createInitialState } from '../../game/engine';
import { createEncounter } from '../../game/encounter';
import { GameOutcome } from './GameOutcome';

const context = { room: rapunzelRoom, state: createInitialState(), elapsedSeconds: 125, remainingSeconds: 475 };
vi.mock('../../game/useGame', () => ({ useGame: () => context }));
afterEach(cleanup);

describe('fight outcome report', () => {
  it('shows remaining time and the correct story after a health loss', () => {
    context.state = { ...createInitialState(), status: 'lost', lossReason: 'health' };
    render(<GameOutcome onPlayAgain={vi.fn()} />);
    expect(screen.getByText('07:55')).toBeTruthy();
    expect(screen.getByText('The basement swarm')).toBeTruthy();
    expect(screen.getByText(rapunzelRoom.finalEncounter!.defeatMessage)).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Try again' }));
  });
  it('shows co-op statistics and puzzle progress after the chandelier win', () => {
    const encounter = createEncounter(rapunzelRoom.finalEncounter!);
    encounter.phase = 'complete'; encounter.stats.combos = 11;
    encounter.players[0].health = 2; encounter.players[1].health = 3;
    context.state = { ...createInitialState(), status: 'won', encounter, solvedPuzzleIds: rapunzelRoom.puzzles.map(p => p.id) };
    render(<GameOutcome onPlayAgain={vi.fn()} />);
    expect(screen.getByRole('dialog', { name: 'The tower opens!' })).toBeTruthy();
    expect(screen.getByText('11')).toBeTruthy();
    expect(screen.getByText('2 + 3')).toBeTruthy();
    expect(screen.getByText('4 / 4')).toBeTruthy();
  });
});
