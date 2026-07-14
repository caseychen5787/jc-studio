import { useCallback, useEffect, useState } from 'react';
import {
  clearAnalytics,
  getEvents,
  getFeedback,
  hasRemoteSink,
  type AnalyticsEvent,
  type FeedbackEntry,
} from '../analytics/analytics';

function formatTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString();
  } catch {
    return String(ts);
  }
}

function countByName(events: AnalyticsEvent[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const e of events) counts[e.name] = (counts[e.name] ?? 0) + 1;
  return counts;
}

/**
 * In-app analytics dashboard. Makes the two acceptance criteria demonstrable in
 * the browser without a backend: captured events are visible here, and stored
 * feedback is listed and retrievable. Opens on demand, or automatically when the
 * page is loaded with `?debug` (or `#debug`).
 */
export default function StatsPanel() {
  const autoOpen =
    typeof window !== 'undefined' &&
    (window.location.search.includes('debug') || window.location.hash.includes('debug'));

  const [open, setOpen] = useState(autoOpen);
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [feedback, setFeedback] = useState<FeedbackEntry[]>([]);

  const refresh = useCallback(() => {
    setEvents(getEvents());
    setFeedback(getFeedback());
  }, []);

  // Keep the panel fresh while it is open (events accrue as you play).
  useEffect(() => {
    if (!open) return;
    refresh();
    const id = window.setInterval(refresh, 1000);
    return () => window.clearInterval(id);
  }, [open, refresh]);

  const counts = countByName(events);

  return (
    <section className="stats" aria-label="Analytics dashboard">
      <button
        type="button"
        className="stats__toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        📊 {open ? 'Hide' : 'Show'} analytics
      </button>

      {open && (
        <div className="stats__panel">
          <div className="stats__summary">
            {(['load', 'start', 'complete', 'share', 'feedback'] as const).map((name) => (
              <div className="stats__stat" key={name}>
                <span className="stats__stat-value">{counts[name] ?? 0}</span>
                <span className="stats__stat-label">{name}</span>
              </div>
            ))}
          </div>

          <p className="stats__sink">
            Remote sink:{' '}
            <strong>{hasRemoteSink ? 'configured' : 'local only (set VITE_ANALYTICS_URL)'}</strong>
          </p>

          <div className="stats__cols">
            <div className="stats__col">
              <h3 className="stats__heading">Events ({events.length})</h3>
              <ul className="stats__list">
                {events.length === 0 && (
                  <li className="stats__empty">No events yet — play a bit.</li>
                )}
                {events
                  .slice()
                  .reverse()
                  .map((e, i) => (
                    <li className="stats__row" key={`${e.ts}-${i}`}>
                      <span className="stats__time">{formatTime(e.ts)}</span>
                      <span className="stats__name">{e.name}</span>
                      {e.props && Object.keys(e.props).length > 0 && (
                        <span className="stats__props">{JSON.stringify(e.props)}</span>
                      )}
                    </li>
                  ))}
              </ul>
            </div>

            <div className="stats__col">
              <h3 className="stats__heading">Feedback ({feedback.length})</h3>
              <ul className="stats__list">
                {feedback.length === 0 && <li className="stats__empty">No feedback yet.</li>}
                {feedback
                  .slice()
                  .reverse()
                  .map((f, i) => (
                    <li className="stats__row" key={`${f.ts}-${i}`}>
                      <span className="stats__time">{formatTime(f.ts)}</span>
                      <span className="stats__reaction" aria-hidden>
                        {f.reaction}
                      </span>
                      {f.note && <span className="stats__note">“{f.note}”</span>}
                    </li>
                  ))}
              </ul>
            </div>
          </div>

          <div className="stats__actions">
            <button type="button" className="stats__btn" onClick={refresh}>
              Refresh
            </button>
            <button
              type="button"
              className="stats__btn stats__btn--danger"
              onClick={() => {
                clearAnalytics();
                refresh();
              }}
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
