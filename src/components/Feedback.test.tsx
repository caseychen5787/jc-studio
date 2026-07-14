import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Feedback from './Feedback';
import StatsPanel from './StatsPanel';
import { getFeedback } from '../analytics/analytics';

describe('<Feedback />', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.spyOn(console, 'info').mockImplementation(() => {});
  });

  it('captures a reaction and note, then confirms and stores it', async () => {
    const user = userEvent.setup();
    render(<Feedback />);

    await user.type(screen.getByLabelText(/one-line feedback/i), 'great fun');
    await user.click(screen.getByRole('button', { name: /loved it/i }));

    expect(screen.getByText(/thanks for the feedback/i)).toBeInTheDocument();

    const stored = getFeedback();
    expect(stored).toHaveLength(1);
    expect(stored[0].reaction).toBe('🎉');
    expect(stored[0].note).toBe('great fun');
  });

  it('surfaces captured feedback in the analytics dashboard', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Feedback />
        <StatsPanel />
      </>,
    );

    await user.click(screen.getByRole('button', { name: /it was okay/i }));
    await user.click(screen.getByRole('button', { name: /show analytics/i }));

    // The feedback reaction and its emitted event should both be visible.
    // (The emoji also appears in the thank-you message, hence getAllByText.)
    expect(screen.getAllByText('😐').length).toBeGreaterThan(0);
    expect(screen.getByText(/feedback \(1\)/i)).toBeInTheDocument();
    expect(screen.getAllByText('feedback').length).toBeGreaterThan(0);
  });
});
