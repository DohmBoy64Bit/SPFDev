export function advanceAnimationFrame(
  frame: number,
  elapsedMs: number,
  maxFrame: number,
  speed: number,
): number {
  if (!Number.isFinite(maxFrame) || maxFrame <= 0) return 0;

  const next = frame + Math.min(Math.max(0, elapsedMs), 100) / 1000 * 30 * speed;
  return ((next % maxFrame) + maxFrame) % maxFrame;
}
