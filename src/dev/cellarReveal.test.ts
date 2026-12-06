import { describe, expect, it } from 'vitest';
import { cellarRevealPose, REVEAL_SECONDS } from './cellarReveal';

describe('the rug beside the exit', () => {
  it('keeps the hatch hidden until the door cracks open and the rug slides clear', () => {
    expect(cellarRevealPose(0)).toMatchObject({ door: 0, rug: 0, hatch: 0, fall: 0 });
    expect(cellarRevealPose(0.9)).toMatchObject({ door: 1, rug: 0, hatch: 0 });
    expect(cellarRevealPose(2.15)).toMatchObject({ rug: 1, hatch: 0, fall: 0 });
    expect(cellarRevealPose(3.2)).toMatchObject({ hatch: 1, fall: 0 });
    expect(cellarRevealPose(REVEAL_SECONDS)).toMatchObject({ rug: 1, hatch: 1, fall: 1, beat: 2 });
  });
});
