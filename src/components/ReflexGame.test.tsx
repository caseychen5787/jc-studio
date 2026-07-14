import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import ReflexGame from './ReflexGame';

describe('<ReflexGame />', () => {
  it('renders the start prompt and zeroed stats', () => {
    render(<ReflexGame />);
    expect(screen.getByTestId('reflex-pad')).toHaveTextContent('Click to start');
    expect(screen.getByTestId('stat-rounds')).toHaveTextContent('0');
    expect(screen.getByTestId('stat-score')).toHaveTextContent('0');
  });

  it('moves to the waiting phase after the first click', async () => {
    const user = userEvent.setup();
    render(<ReflexGame />);
    await user.click(screen.getByTestId('reflex-pad'));
    expect(screen.getByTestId('reflex-pad')).toHaveTextContent('Wait for green…');
  });

  it('flags a false start when clicked before the cue', async () => {
    const user = userEvent.setup();
    render(<ReflexGame />);
    const pad = screen.getByTestId('reflex-pad');
    await user.click(pad); // -> waiting
    await user.click(pad); // clicked too soon
    expect(pad).toHaveTextContent('Too soon! Click to retry');
  });
});
