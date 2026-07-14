import { useState } from 'react';
import { captureFeedback, MAX_NOTE_LENGTH } from '../analytics/analytics';

const REACTIONS = [
  { emoji: '🎉', label: 'Loved it' },
  { emoji: '🙂', label: 'Liked it' },
  { emoji: '😐', label: 'It was okay' },
  { emoji: '😠', label: 'Not for me' },
];

/**
 * Lightweight player-feedback capture: pick a reaction, optionally leave a
 * one-line note. Submissions go through the analytics pipeline (stored locally,
 * logged, and beaconed to a remote sink when configured).
 */
export default function Feedback() {
  const [reaction, setReaction] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);

  const submit = (emoji: string) => {
    captureFeedback(emoji, note);
    setReaction(emoji);
    setSent(true);
  };

  if (sent) {
    return (
      <section className="feedback feedback--done" aria-label="Player feedback">
        <p className="feedback__thanks">
          Thanks for the feedback! <span aria-hidden>{reaction}</span>
        </p>
      </section>
    );
  }

  return (
    <section className="feedback" aria-label="Player feedback">
      <p className="feedback__prompt">How was it?</p>
      <div className="feedback__reactions" role="group" aria-label="Pick a reaction">
        {REACTIONS.map((r) => (
          <button
            key={r.emoji}
            type="button"
            className="feedback__reaction"
            title={r.label}
            aria-label={r.label}
            onClick={() => submit(r.emoji)}
          >
            {r.emoji}
          </button>
        ))}
      </div>
      <input
        className="feedback__note"
        type="text"
        maxLength={MAX_NOTE_LENGTH}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Add a one-line note (optional), then pick a reaction"
        aria-label="Optional one-line feedback"
      />
    </section>
  );
}
