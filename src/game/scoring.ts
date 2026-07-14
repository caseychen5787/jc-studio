/**
 * Pure scoring helpers for the demo "Reflex" mini-game.
 *
 * Kept free of React / DOM so the core game rules are trivially unit-testable
 * and reusable across future J&C Studio titles.
 */

export interface RoundResult {
  /** Reaction time in milliseconds. */
  reactionMs: number;
}

/** Points awarded for a single round. Faster reactions score higher. */
export function scoreRound(reactionMs: number): number {
  if (!Number.isFinite(reactionMs) || reactionMs < 0) {
    throw new RangeError(`reactionMs must be a non-negative finite number, got ${reactionMs}`);
  }
  // Full 1000 points for an instant reaction, decaying to 0 at 1s+.
  const points = Math.round(1000 - reactionMs);
  return Math.max(0, points);
}

/** Total score across a set of completed rounds. */
export function totalScore(rounds: RoundResult[]): number {
  return rounds.reduce((sum, r) => sum + scoreRound(r.reactionMs), 0);
}

/** Best (lowest) reaction time, or null when no rounds have been played. */
export function bestReaction(rounds: RoundResult[]): number | null {
  if (rounds.length === 0) return null;
  return rounds.reduce((best, r) => Math.min(best, r.reactionMs), Infinity);
}

/** Human-readable performance tier for the given reaction time. */
export function reactionTier(reactionMs: number): 'lightning' | 'sharp' | 'steady' | 'sleepy' {
  if (reactionMs < 200) return 'lightning';
  if (reactionMs < 350) return 'sharp';
  if (reactionMs < 600) return 'steady';
  return 'sleepy';
}
