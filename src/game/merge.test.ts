import { describe, expect, it } from 'vitest';
import {
  cloneBoard,
  emptyBoard,
  emptyCells,
  hasMoves,
  hasWon,
  maxTile,
  move,
  newGame,
  slideRowLeft,
  spawnTile,
  type Board,
  type Rng,
} from './merge';

/** A tiny deterministic RNG cycling through the provided values. */
function seq(values: number[]): Rng {
  let i = 0;
  return () => values[i++ % values.length];
}

describe('slideRowLeft', () => {
  it('compresses gaps toward the left', () => {
    const { row, moved, gained } = slideRowLeft([0, 2, 0, 4]);
    expect(row).toEqual([2, 4, 0, 0]);
    expect(moved).toBe(true);
    expect(gained).toBe(0);
  });

  it('merges a single equal pair and scores the sum', () => {
    const { row, gained } = slideRowLeft([2, 2, 0, 0]);
    expect(row).toEqual([4, 0, 0, 0]);
    expect(gained).toBe(4);
  });

  it('merges two pairs in one slide', () => {
    const { row, gained } = slideRowLeft([2, 2, 4, 4]);
    expect(row).toEqual([4, 8, 0, 0]);
    expect(gained).toBe(12);
  });

  it('does not merge an already-merged tile again (2+2+4 stays 4,4)', () => {
    const { row, gained } = slideRowLeft([2, 2, 4, 0]);
    expect(row).toEqual([4, 4, 0, 0]);
    expect(gained).toBe(4);
  });

  it('reports moved=false when nothing changes', () => {
    const { row, moved } = slideRowLeft([4, 2, 0, 0]);
    expect(row).toEqual([4, 2, 0, 0]);
    expect(moved).toBe(false);
  });
});

describe('move', () => {
  const board: Board = [
    [2, 0, 0, 2],
    [0, 4, 4, 0],
    [0, 0, 0, 0],
    [8, 0, 0, 8],
  ];

  it('slides left correctly across all rows', () => {
    const { board: out, gained } = move(board, 'left');
    expect(out).toEqual([
      [4, 0, 0, 0],
      [8, 0, 0, 0],
      [0, 0, 0, 0],
      [16, 0, 0, 0],
    ]);
    expect(gained).toBe(4 + 8 + 16);
  });

  it('slides right correctly (tiles pack to the far edge)', () => {
    const { board: out } = move(board, 'right');
    expect(out).toEqual([
      [0, 0, 0, 4],
      [0, 0, 0, 8],
      [0, 0, 0, 0],
      [0, 0, 0, 16],
    ]);
  });

  it('slides up, merging within columns', () => {
    const { board: out } = move(
      [
        [2, 0, 0, 0],
        [2, 0, 0, 0],
        [4, 0, 0, 0],
        [4, 0, 0, 0],
      ],
      'up',
    );
    expect(out.map((r) => r[0])).toEqual([4, 8, 0, 0]);
  });

  it('slides down, merging within columns', () => {
    const { board: out } = move(
      [
        [2, 0, 0, 0],
        [2, 0, 0, 0],
        [4, 0, 0, 0],
        [4, 0, 0, 0],
      ],
      'down',
    );
    expect(out.map((r) => r[0])).toEqual([0, 0, 4, 8]);
  });

  it('reports moved=false for a move that changes nothing', () => {
    const packed: Board = [
      [2, 4, 8, 16],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ];
    expect(move(packed, 'left').moved).toBe(false);
  });

  it('does not mutate the input board', () => {
    const original = cloneBoard(board);
    move(board, 'left');
    expect(board).toEqual(original);
  });
});

describe('spawnTile', () => {
  it('fills exactly one empty cell', () => {
    const before = emptyBoard();
    const after = spawnTile(before, seq([0, 0]));
    expect(emptyCells(after).length).toBe(emptyCells(before).length - 1);
  });

  it('spawns a 4 when the second draw is >= 0.9', () => {
    const after = spawnTile(emptyBoard(), seq([0, 0.95]));
    expect(maxTile(after)).toBe(4);
  });

  it('spawns a 2 when the second draw is < 0.9', () => {
    const after = spawnTile(emptyBoard(), seq([0, 0.5]));
    expect(maxTile(after)).toBe(2);
  });

  it('returns the board unchanged when full', () => {
    const full: Board = [
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
    ];
    expect(spawnTile(full, seq([0, 0]))).toEqual(full);
  });
});

describe('newGame', () => {
  it('creates a board with exactly two tiles', () => {
    const board = newGame(4, seq([0, 0, 0.5, 0]));
    const nonZero = board.flat().filter((v) => v !== 0);
    expect(nonZero.length).toBe(2);
  });
});

describe('hasMoves / hasWon / maxTile', () => {
  it('hasMoves is true when empty cells exist', () => {
    expect(hasMoves(emptyBoard())).toBe(true);
  });

  it('hasMoves is true when an adjacent equal pair exists on a full board', () => {
    const board: Board = [
      [2, 2, 4, 8],
      [4, 8, 16, 32],
      [2, 4, 8, 16],
      [4, 8, 16, 32],
    ];
    expect(hasMoves(board)).toBe(true);
  });

  it('hasMoves is false on a full board with no merges (game over)', () => {
    const board: Board = [
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
    ];
    expect(hasMoves(board)).toBe(false);
  });

  it('hasWon detects a 2048 tile', () => {
    const board = emptyBoard();
    board[1][1] = 2048;
    expect(hasWon(board)).toBe(true);
    expect(hasWon(emptyBoard())).toBe(false);
  });

  it('maxTile returns the largest value', () => {
    const board = emptyBoard();
    board[0][0] = 64;
    board[3][3] = 128;
    expect(maxTile(board)).toBe(128);
  });
});
