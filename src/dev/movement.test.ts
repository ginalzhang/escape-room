import { describe, expect, it } from 'vitest';
import { DESK_X, DESK_Z, canOccupy, resolveWalk, resolveWalkPosition, walkDirection, walkStep } from './movement';

describe('first-person walking bounds', () => {
  it('blocks the tower wall and large furniture but allows sliding', () => {
    expect(canOccupy(4.5, 0)).toBe(false);
    expect(canOccupy(1.65, -0.2)).toBe(false);
    expect(canOccupy(DESK_X, DESK_Z)).toBe(false);
    expect(canOccupy(DESK_X, DESK_Z - 1.25)).toBe(true);
    expect(canOccupy(-2.45, -2.35)).toBe(true);
    expect(canOccupy(-4.05, -2.2)).toBe(false);
    expect(canOccupy(2.8, 2.5)).toBe(false); // staircase
    expect(canOccupy(2.2, -3.2)).toBe(true); // approach to the clock
    expect(canOccupy(0, 2.5)).toBe(true);
    expect(resolveWalk(0, 2.5, 0, 5)).toEqual([0, 2.5]);
    expect(resolveWalk(1.6, 0.85, 1.7, 0.7)).toEqual([1.7, 0.85]);
  });

  it('lets players walk past either side of the calendar stand', () => {
    expect(canOccupy(0, 0)).toBe(false);
    for (const x of [-0.65, 0.65]) {
      let z = 2.7;
      while (z > -3.5) {
        const nextZ = z - 0.1;
        expect(resolveWalkPosition(x, z, 0, x, nextZ)).toEqual([x, nextZ, 0]);
        z = nextZ;
      }
    }
  });

  it.each([
    ['w', 'arrowup', [1, 0]],
    ['s', 'arrowdown', [-1, 0]],
    ['a', 'arrowleft', [0, -1]],
    ['d', 'arrowright', [0, 1]],
  ])('walks in the same direction with %s and %s', (letter, arrow, direction) => {
    const held = new Set([letter, arrow]);
    expect(walkDirection(held)).toEqual(direction);
    held.delete(letter);
    expect(walkDirection(held)).toEqual(direction);
    held.add(letter);
    held.delete(arrow);
    expect(walkDirection(held)).toEqual(direction);
  });

  it('cancels opposite directions across key sets', () => {
    expect(walkDirection(new Set(['w', 'arrowdown', 'd', 'arrowleft']))).toEqual([0, 0]);
  });

  it('normalizes diagonal speed and clamps a long frame after tab suspension', () => {
    const straight = walkStep(1, 0, 0.05);
    const diagonal = walkStep(1, 1, 0.05);
    expect(Math.hypot(...diagonal)).toBeCloseTo(Math.hypot(...straight));
    expect(walkStep(1, 0, 5)).toEqual(straight);
    expect(walkStep(0, 0, 0.05)).toEqual([0, 0]);
  });

  it('accepts a wider approach from the floor and keeps the loft edge closed', () => {
    const angle = 0.74;
    let position: [number, number, number] = [3.45 * Math.sin(angle), 3.45 * Math.cos(angle), 0];
    for (let radius = 3.49; radius <= 3.92; radius += 0.04) {
      position = resolveWalkPosition(...position, radius * Math.sin(angle), radius * Math.cos(angle));
      expect(Math.hypot(position[0], position[1])).toBeCloseTo(radius);
    }
    expect(position[2]).toBeGreaterThan(0);

    expect(resolveWalkPosition(2.9, -2.63, 2.99, 2.8, -2.72)).toEqual([2.8, -2.72, 2.99]);
    expect(resolveWalkPosition(0, -2.9, 2.99, 0, -2.81)).toEqual([0, -2.9, 2.99]);
    expect(resolveWalkPosition(2.8, -3.2, 0, 2.76, -3.24)).toEqual([2.76, -3.24, 0]);
  });

  it('lets the player climb the curved stairs, cross the loft, and descend safely', () => {
    let [x, z, elevation] = [3 * Math.sin(0.6), 3 * Math.cos(0.6), 0];
    for (let radius = 3.04; radius <= 4.01; radius += 0.04) {
      [x, z, elevation] = resolveWalkPosition(x, z, elevation, radius * Math.sin(0.6), radius * Math.cos(0.6));
      expect(Math.hypot(x, z)).toBeCloseTo(radius, 1);
    }
    expect(elevation).toBeGreaterThan(0);
    for (let angle = 0.62; angle <= 2.32; angle += 0.02) {
      const nextX = 4 * Math.sin(angle);
      const nextZ = 4 * Math.cos(angle);
      [x, z, elevation] = resolveWalkPosition(x, z, elevation, nextX, nextZ);
      expect(Math.hypot(x - nextX, z - nextZ)).toBeLessThan(0.1);
    }
    expect(elevation).toBeGreaterThan(2.5);
    [x, z, elevation] = resolveWalkPosition(x, z, elevation, 2.8, -3.2);
    expect(elevation).toBeCloseTo(2.99);
    expect(resolveWalkPosition(0, -3.5, 2.99, 0, -2.4)).toEqual([0, -3.5, 2.99]);
    expect(resolveWalkPosition(0, -3.5, 0, 0, -3.6)).toEqual([0, -3.6, 0]);
    [x, z, elevation] = resolveWalkPosition(x, z, elevation, 4 * Math.sin(2.31), 4 * Math.cos(2.31));
    for (let angle = 2.29; angle >= 0.55; angle -= 0.02) {
      [x, z, elevation] = resolveWalkPosition(x, z, elevation, 4 * Math.sin(angle), 4 * Math.cos(angle));
    }
    expect(elevation).toBeLessThan(0.4);
  });
});
