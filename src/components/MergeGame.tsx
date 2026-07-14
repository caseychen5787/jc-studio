import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SIZE,
  hasMoves,
  hasWon,
  maxTile,
  move,
  newGame,
  spawnTile,
  type Board,
  type Direction,
} from '../game/merge';
import { track } from '../analytics/analytics';

type Status = 'playing' | 'won' | 'lost';

const BEST_KEY = 'jcmerge.best';
const SWIPE_THRESHOLD = 24; // px before a drag counts as a swipe

function readBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function writeBest(value: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(value));
  } catch {
    /* storage unavailable (private mode, SSR) — best is simply not persisted */
  }
}

/**
 * "Merge" — a juicy 2048-style sliding-tile game. Combine matching tiles to reach
 * 2048. All rules live in the pure `game/merge` module; this component is the view:
 * input handling, animation bookkeeping and score/best persistence.
 */
export default function MergeGame() {
  const [board, setBoard] = useState<Board>(() => newGame());
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => readBest());
  const [status, setStatus] = useState<Status>('playing');
  const [keepGoing, setKeepGoing] = useState(false);

  // Per-cell "generation" counter — bumped when a cell gains a tile (spawn) or
  // grows (merge). Feeding it into the React key remounts the tile so its CSS
  // pop animation replays, giving spawns/merges a satisfying bit of juice.
  const pops = useRef<number[][]>(
    Array.from({ length: DEFAULT_SIZE }, () => Array<number>(DEFAULT_SIZE).fill(0)),
  );
  const prevBoard = useRef<Board>(board);

  const bumpPops = useCallback((next: Board) => {
    const prev = prevBoard.current;
    for (let r = 0; r < next.length; r++) {
      for (let c = 0; c < next[r].length; c++) {
        if (next[r][c] !== 0 && next[r][c] !== prev[r][c]) pops.current[r][c] += 1;
      }
    }
    prevBoard.current = next;
  }, []);

  const reset = useCallback(() => {
    const fresh = newGame();
    prevBoard.current = fresh; // don't pop the two starting tiles
    setBoard(fresh);
    setScore(0);
    setStatus('playing');
    setKeepGoing(false);
    track('start', { size: DEFAULT_SIZE });
  }, []);

  // "start" for the very first game of the session (`reset` covers later ones).
  useEffect(() => {
    track('start', { size: DEFAULT_SIZE, initial: true });
  }, []);

  // "complete" once per win/loss transition. A won-then-continued game that later
  // ends fires a second complete (outcome "lost"), which is the intended signal.
  const lastCompleted = useRef<Status | null>(null);
  useEffect(() => {
    if ((status === 'won' || status === 'lost') && lastCompleted.current !== status) {
      lastCompleted.current = status;
      track('complete', { outcome: status, score, maxTile: maxTile(board) });
    } else if (status === 'playing') {
      lastCompleted.current = null;
    }
  }, [status, score, board]);

  // Share the current run: Web Share API where available, otherwise clipboard,
  // with a graceful no-op fallback. Either way the `share` event is recorded.
  const share = useCallback(async () => {
    const highestTile = maxTile(board);
    const url = typeof window !== 'undefined' ? window.location.href : '';
    const text = `I scored ${score} in Merge (best tile ${highestTile})! Can you beat me?`;
    let via = 'fallback';
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: 'Merge — J&C Studio', text, url });
        via = 'web-share';
      } else if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === 'function'
      ) {
        await navigator.clipboard.writeText(`${text} ${url}`.trim());
        via = 'clipboard';
      }
    } catch {
      // User dismissed the share sheet or clipboard was blocked — still count intent.
      via = 'cancelled';
    }
    track('share', { via, score, maxTile: highestTile, outcome: status });
  }, [board, score, status]);

  const doMove = useCallback(
    (dir: Direction) => {
      setBoard((current) => {
        // Ignore input once the game is over or won-and-not-continuing.
        if (status === 'lost' || (status === 'won' && !keepGoing)) return current;

        const result = move(current, dir);
        if (!result.moved) return current;

        const withSpawn = spawnTile(result.board);
        bumpPops(withSpawn);

        if (result.gained > 0) {
          setScore((s) => {
            const next = s + result.gained;
            if (next > best) {
              setBest(next);
              writeBest(next);
            }
            return next;
          });
        }

        if (status === 'playing' && hasWon(withSpawn)) {
          setStatus('won');
        } else if (!hasMoves(withSpawn)) {
          setStatus('lost');
        }

        return withSpawn;
      });
    },
    [status, keepGoing, best, bumpPops],
  );

  // Keyboard: arrow keys + WASD. Prevent the page from scrolling on arrows.
  useEffect(() => {
    const keys: Record<string, Direction> = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right',
      w: 'up',
      s: 'down',
      a: 'left',
      d: 'right',
      W: 'up',
      S: 'down',
      A: 'left',
      D: 'right',
    };
    const onKey = (e: KeyboardEvent) => {
      const dir = keys[e.key];
      if (!dir) return;
      e.preventDefault();
      doMove(dir);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doMove]);

  // Touch: swipe to move.
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      doMove(dx > 0 ? 'right' : 'left');
    } else {
      doMove(dy > 0 ? 'down' : 'up');
    }
  };

  const highest = useMemo(() => maxTile(board), [board]);
  const overlay = status === 'won' && !keepGoing ? 'won' : status === 'lost' ? 'lost' : null;

  return (
    <section className="merge" aria-label="Merge mini-game">
      <div className="merge__hud">
        <div className="merge__scores">
          <div className="merge__score">
            <span className="merge__score-label">Score</span>
            <span className="merge__score-value" data-testid="score">
              {score}
            </span>
          </div>
          <div className="merge__score">
            <span className="merge__score-label">Best</span>
            <span className="merge__score-value" data-testid="best">
              {best}
            </span>
          </div>
        </div>
        <button type="button" className="merge__new" onClick={reset}>
          New game
        </button>
      </div>

      <p className="merge__hint">
        Combine matching tiles to reach <strong>2048</strong>. Use arrow keys, WASD, or swipe.
      </p>

      <div
        className="merge__board"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        data-testid="board"
        style={{ ['--size' as string]: DEFAULT_SIZE }}
      >
        {board.map((row, r) =>
          row.map((value, c) => (
            <div className="merge__cell" key={`cell-${r}-${c}`}>
              {value !== 0 && (
                <div
                  key={`tile-${r}-${c}-${pops.current[r][c]}`}
                  className={`merge__tile merge__tile--${value <= 2048 ? value : 'super'}`}
                  data-value={value}
                >
                  {value}
                </div>
              )}
            </div>
          )),
        )}

        {overlay && (
          <div className={`merge__overlay merge__overlay--${overlay}`} data-testid="overlay">
            {overlay === 'won' ? (
              <>
                <h2 className="merge__overlay-title">You win! 🎉</h2>
                <p className="merge__overlay-sub">
                  You reached 2048. Keep going for a higher score?
                </p>
                <div className="merge__overlay-actions">
                  <button type="button" className="merge__new" onClick={() => setKeepGoing(true)}>
                    Keep going
                  </button>
                  <button type="button" className="merge__new merge__new--ghost" onClick={share}>
                    Share
                  </button>
                  <button type="button" className="merge__new merge__new--ghost" onClick={reset}>
                    New game
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="merge__overlay-title">Game over</h2>
                <p className="merge__overlay-sub">No moves left — your best tile was {highest}.</p>
                <div className="merge__overlay-actions">
                  <button type="button" className="merge__new merge__new--ghost" onClick={share}>
                    Share
                  </button>
                  <button type="button" className="merge__new" onClick={reset}>
                    Try again
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
