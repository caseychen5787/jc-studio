/**
 * Pure, framework-free logic for "Merge" — a 2048-style sliding-tile game.
 *
 * Everything here is deterministic given its inputs (randomness is injected via
 * an `Rng` callback), which keeps the rules portable and trivially unit-testable
 * independent of React. The React component in `components/MergeGame.tsx` stays a
 * thin view over these functions.
 */

export type Board = number[][];
export type Direction = 'up' | 'down' | 'left' | 'right';

/** Injectable RNG so games can be seeded/deterministic in tests. Defaults to Math.random. */
export type Rng = () => number;

export const DEFAULT_SIZE = 4;
export const WIN_VALUE = 2048;

/** A move result: the resulting board, points gained from merges, and whether anything changed. */
export interface MoveResult {
  board: Board;
  gained: number;
  moved: boolean;
}

/** Create an empty `size` x `size` board (all zeros). */
export function emptyBoard(size: number = DEFAULT_SIZE): Board {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => 0));
}

/** Deep-copy a board so callers never mutate shared state. */
export function cloneBoard(board: Board): Board {
  return board.map((row) => row.slice());
}

/** Coordinates of every empty (zero) cell. */
export function emptyCells(board: Board): Array<[number, number]> {
  const cells: Array<[number, number]> = [];
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      if (board[r][c] === 0) cells.push([r, c]);
    }
  }
  return cells;
}

/**
 * Place a new tile (2 with 90% probability, otherwise 4) on a random empty cell.
 * Returns a new board; if the board is full it is returned unchanged.
 */
export function spawnTile(board: Board, rng: Rng = Math.random): Board {
  const cells = emptyCells(board);
  if (cells.length === 0) return board;
  const [r, c] = cells[Math.floor(rng() * cells.length)];
  const next = cloneBoard(board);
  next[r][c] = rng() < 0.9 ? 2 : 4;
  return next;
}

/** Start a fresh game: an empty board seeded with two tiles. */
export function newGame(size: number = DEFAULT_SIZE, rng: Rng = Math.random): Board {
  return spawnTile(spawnTile(emptyBoard(size), rng), rng);
}

/**
 * Slide + merge a single row toward index 0 (the "left" primitive that every
 * direction is expressed in terms of). Two equal tiles merge once into their sum;
 * a tile that has already merged this move cannot merge again.
 */
export function slideRowLeft(row: number[]): { row: number[]; gained: number; moved: boolean } {
  const size = row.length;
  const tiles = row.filter((v) => v !== 0);
  const result: number[] = [];
  let gained = 0;

  for (let i = 0; i < tiles.length; i++) {
    if (i + 1 < tiles.length && tiles[i] === tiles[i + 1]) {
      const merged = tiles[i] * 2;
      result.push(merged);
      gained += merged;
      i++; // consume the partner so it can't merge again
    } else {
      result.push(tiles[i]);
    }
  }

  while (result.length < size) result.push(0);

  const moved = row.some((v, i) => v !== result[i]);
  return { row: result, gained, moved };
}

/** Transpose a square matrix (rows <-> columns). */
function transpose(board: Board): Board {
  const size = board.length;
  const out = emptyBoard(size);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      out[c][r] = board[r][c];
    }
  }
  return out;
}

/** Reverse each row (mirror horizontally). */
function reverseRows(board: Board): Board {
  return board.map((row) => row.slice().reverse());
}

/**
 * Apply a move in the given direction. Every direction is reduced to the
 * "slide left" primitive via transpose/reverse, then transformed back.
 */
export function move(board: Board, dir: Direction): MoveResult {
  let work = cloneBoard(board);

  if (dir === 'up' || dir === 'down') work = transpose(work);
  if (dir === 'right' || dir === 'down') work = reverseRows(work);

  let gained = 0;
  let moved = false;
  work = work.map((row) => {
    const slid = slideRowLeft(row);
    gained += slid.gained;
    if (slid.moved) moved = true;
    return slid.row;
  });

  if (dir === 'right' || dir === 'down') work = reverseRows(work);
  if (dir === 'up' || dir === 'down') work = transpose(work);

  return { board: work, gained, moved };
}

/** True if any legal move exists (an empty cell, or an adjacent equal pair). */
export function hasMoves(board: Board): boolean {
  if (emptyCells(board).length > 0) return true;
  const size = board.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const v = board[r][c];
      if (c + 1 < size && board[r][c + 1] === v) return true;
      if (r + 1 < size && board[r + 1][c] === v) return true;
    }
  }
  return false;
}

/** True once a tile has reached (or passed) the win value. */
export function hasWon(board: Board, target: number = WIN_VALUE): boolean {
  return board.some((row) => row.some((v) => v >= target));
}

/** The largest tile on the board (0 for an empty board). */
export function maxTile(board: Board): number {
  return board.reduce((m, row) => Math.max(m, ...row), 0);
}
