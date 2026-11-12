import { describe, expect, it } from 'vitest';
import { advanceAnimationFrame } from '../../src/application/animation';

describe('animation playback', () => {
  it('keeps playback inside a valid frame range when metadata is negative', () => {
    expect(advanceAnimationFrame(0, 16, -120, 1)).toBe(0);
    expect(advanceAnimationFrame(-4, 16, 120, 1)).toBeGreaterThanOrEqual(0);
  });

  it('wraps forward playback at the cycle end', () => {
    expect(advanceAnimationFrame(119, 1000 / 30, 120, 1)).toBeCloseTo(0);
  });
});
