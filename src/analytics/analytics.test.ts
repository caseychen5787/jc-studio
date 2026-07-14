import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  captureFeedback,
  clearAnalytics,
  getEvents,
  getFeedback,
  MAX_NOTE_LENGTH,
  track,
} from './analytics';

describe('analytics', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    // Silence the intentional console logging during tests.
    vi.spyOn(console, 'info').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('records an event with name, timestamp, session id and props', () => {
    const event = track('start', { size: 4 });
    expect(event.name).toBe('start');
    expect(event.props).toEqual({ size: 4 });
    expect(typeof event.ts).toBe('number');
    expect(event.sessionId).toBeTruthy();
  });

  it('persists events to storage and returns them oldest-first', () => {
    track('load');
    track('start');
    track('complete', { outcome: 'won' });

    const events = getEvents();
    expect(events.map((e) => e.name)).toEqual(['load', 'start', 'complete']);
    expect(events[2].props).toEqual({ outcome: 'won' });
  });

  it('keeps all events within a session under one stable session id', () => {
    track('load');
    track('start');
    const [a, b] = getEvents();
    expect(a.sessionId).toBe(b.sessionId);
  });

  it('logs every event to the console so it is visible in a live log', () => {
    const spy = vi.spyOn(console, 'info');
    track('share', { via: 'clipboard' });
    expect(spy).toHaveBeenCalledWith('[analytics]', 'share', { via: 'clipboard' });
  });

  it('stores feedback and makes it retrievable', () => {
    captureFeedback('🎉', 'loved it');
    const feedback = getFeedback();
    expect(feedback).toHaveLength(1);
    expect(feedback[0].reaction).toBe('🎉');
    expect(feedback[0].note).toBe('loved it');
  });

  it('emits a feedback event alongside the stored entry', () => {
    captureFeedback('🙂');
    expect(getEvents().map((e) => e.name)).toContain('feedback');
    // An empty note should not be stored as a note.
    expect(getFeedback()[0].note).toBeUndefined();
  });

  it('trims and length-caps the feedback note', () => {
    const long = 'x'.repeat(MAX_NOTE_LENGTH + 50);
    captureFeedback('😐', `   ${long}   `);
    const stored = getFeedback()[0].note ?? '';
    expect(stored.length).toBe(MAX_NOTE_LENGTH);
  });

  it('clears stored analytics and feedback', () => {
    track('load');
    captureFeedback('😠', 'too hard');
    clearAnalytics();
    expect(getEvents()).toEqual([]);
    expect(getFeedback()).toEqual([]);
  });

  it('survives corrupt storage without throwing', () => {
    localStorage.setItem('jcmerge.analytics.events', '{not json');
    expect(() => getEvents()).not.toThrow();
    expect(getEvents()).toEqual([]);
    // A subsequent track should recover and write a valid array.
    track('load');
    expect(getEvents().map((e) => e.name)).toEqual(['load']);
  });
});
