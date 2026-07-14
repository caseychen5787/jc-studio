import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import MergeGame from './MergeGame';

function tileValues(): number[] {
  const board = screen.getByTestId('board');
  return Array.from(board.querySelectorAll('.merge__tile')).map((el) =>
    Number(el.getAttribute('data-value')),
  );
}

describe('<MergeGame />', () => {
  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    localStorage.clear();
  });

  it('renders a HUD, hint and a board seeded with two tiles', () => {
    render(<MergeGame />);
    expect(screen.getByTestId('score')).toHaveTextContent('0');
    expect(screen.getByTestId('best')).toHaveTextContent('0');
    expect(screen.getByTestId('board')).toBeInTheDocument();
    // A brand-new game always starts with exactly two tiles.
    expect(tileValues().length).toBe(2);
  });

  it('responds to arrow-key input by keeping the game playable', () => {
    render(<MergeGame />);
    // Fire several moves; the board should always hold at least two tiles and
    // never throw. (Exact values depend on RNG spawns, so we assert invariants.)
    for (const key of ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown']) {
      fireEvent.keyDown(window, { key });
    }
    expect(tileValues().length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByTestId('board')).toBeInTheDocument();
  });

  it('resets the board when "New game" is clicked', () => {
    render(<MergeGame />);
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.click(screen.getByRole('button', { name: /new game/i }));
    expect(screen.getByTestId('score')).toHaveTextContent('0');
    expect(tileValues().length).toBe(2);
  });

  it('persists best score across mounts via localStorage', () => {
    localStorage.setItem('jcmerge.best', '512');
    render(<MergeGame />);
    expect(screen.getByTestId('best')).toHaveTextContent('512');
  });

  it('supports touch swipe input without error', () => {
    render(<MergeGame />);
    const board = screen.getByTestId('board');
    fireEvent.touchStart(board, { touches: [{ clientX: 200, clientY: 100 }] });
    fireEvent.touchEnd(board, { changedTouches: [{ clientX: 40, clientY: 100 }] });
    expect(within(board).queryAllByText(/^\d+$/).length).toBeGreaterThanOrEqual(2);
  });
});
