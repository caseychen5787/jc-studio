import { useCallback, useRef, useState } from 'react';
import { bestReaction, reactionTier, totalScore, type RoundResult } from '../game/scoring';

type Phase = 'idle' | 'waiting' | 'ready' | 'tooSoon';

const MIN_DELAY_MS = 800;
const MAX_DELAY_MS = 2500;

/**
 * "Reflex" — a tiny reaction-time game used to smoke-test the scaffold:
 * React state, effects/timers, event handling and the pure scoring module.
 */
export default function ReflexGame() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [rounds, setRounds] = useState<RoundResult[]>([]);
  const [lastReaction, setLastReaction] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cueAtRef = useRef<number>(0);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const startRound = useCallback(() => {
    clearTimer();
    setPhase('waiting');
    const delay = MIN_DELAY_MS + Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS);
    timerRef.current = setTimeout(() => {
      cueAtRef.current = performance.now();
      setPhase('ready');
    }, delay);
  }, []);

  const handleClick = useCallback(() => {
    if (phase === 'idle' || phase === 'tooSoon') {
      startRound();
      return;
    }
    if (phase === 'waiting') {
      // Clicked before the cue — false start.
      clearTimer();
      setPhase('tooSoon');
      return;
    }
    if (phase === 'ready') {
      const reaction = Math.round(performance.now() - cueAtRef.current);
      setLastReaction(reaction);
      setRounds((prev) => [...prev, { reactionMs: reaction }]);
      setPhase('idle');
    }
  }, [phase, startRound]);

  const best = bestReaction(rounds);

  const label: Record<Phase, string> = {
    idle: rounds.length === 0 ? 'Click to start' : 'Click for next round',
    waiting: 'Wait for green…',
    ready: 'CLICK!',
    tooSoon: 'Too soon! Click to retry',
  };

  return (
    <section className="reflex" aria-label="Reflex mini-game">
      <button
        type="button"
        className={`reflex__pad reflex__pad--${phase}`}
        onClick={handleClick}
        data-testid="reflex-pad"
      >
        {label[phase]}
      </button>

      <dl className="reflex__stats">
        <div>
          <dt>Last</dt>
          <dd data-testid="stat-last">
            {lastReaction === null ? '—' : `${lastReaction} ms (${reactionTier(lastReaction)})`}
          </dd>
        </div>
        <div>
          <dt>Best</dt>
          <dd data-testid="stat-best">{best === null ? '—' : `${best} ms`}</dd>
        </div>
        <div>
          <dt>Score</dt>
          <dd data-testid="stat-score">{totalScore(rounds)}</dd>
        </div>
        <div>
          <dt>Rounds</dt>
          <dd data-testid="stat-rounds">{rounds.length}</dd>
        </div>
      </dl>
    </section>
  );
}
