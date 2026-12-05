import { describe, expect, it } from 'vitest';
import { canOccupy, resolveWalk, walkStep } from './movement';

describe('first-person walking bounds', () => {
  it('blocks the tower wall and large furniture but allows sliding', () => {
    expect(canOccupy(4.5, 0)).toBe(false);
    expect(canOccupy(0, 0)).toBe(false);
    expect(canOccupy(3.25, -0.4)).toBe(false);
    expect(canOccupy(2.8, 2.5)).toBe(false); // staircase
    expect(canOccupy(2.2, -3.2)).toBe(true); // approach to the clock
    expect(canOccupy(0, 2.5)).toBe(true);
    expect(resolveWalk(0, 2.5, 0, 5)).toEqual([0, 2.5]);
    expect(resolveWalk(0, 1.2, 0.5, 0.5)).toEqual([0.5, 1.2]);
  });

  it('normalizes diagonal speed and clamps a long frame after tab suspension', () => {
    const straight = walkStep(1, 0, 0.05);
    const diagonal = walkStep(1, 1, 0.05);
    expect(Math.hypot(...diagonal)).toBeCloseTo(Math.hypot(...straight));
    expect(walkStep(1, 0, 5)).toEqual(straight);
    expect(walkStep(0, 0, 0.05)).toEqual([0, 0]);
  });
});
