import { describe, expect, it } from 'vitest';
import { bestReaction, reactionTier, scoreRound, totalScore } from './scoring';

describe('scoreRound', () => {
  it('awards near-max points for instant reactions', () => {
    expect(scoreRound(0)).toBe(1000);
    expect(scoreRound(1)).toBe(999);
  });

  it('awards zero for slow (>= 1s) reactions', () => {
    expect(scoreRound(1000)).toBe(0);
    expect(scoreRound(2500)).toBe(0);
  });

  it('rejects invalid inputs', () => {
    expect(() => scoreRound(-1)).toThrow(RangeError);
    expect(() => scoreRound(NaN)).toThrow(RangeError);
  });
});

describe('totalScore', () => {
  it('is zero for no rounds', () => {
    expect(totalScore([])).toBe(0);
  });

  it('sums per-round scores', () => {
    expect(totalScore([{ reactionMs: 100 }, { reactionMs: 300 }])).toBe(900 + 700);
  });
});

describe('bestReaction', () => {
  it('returns null when no rounds played', () => {
    expect(bestReaction([])).toBeNull();
  });

  it('returns the fastest reaction', () => {
    expect(bestReaction([{ reactionMs: 420 }, { reactionMs: 180 }, { reactionMs: 300 }])).toBe(180);
  });
});

describe('reactionTier', () => {
  it('classifies reaction times into tiers', () => {
    expect(reactionTier(120)).toBe('lightning');
    expect(reactionTier(300)).toBe('sharp');
    expect(reactionTier(500)).toBe('steady');
    expect(reactionTier(800)).toBe('sleepy');
  });
});
