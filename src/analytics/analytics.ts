/**
 * Lightweight, dependency-free product analytics for the Merge game.
 *
 * The game ships as a static site (GitHub Pages) with no backend, so this module
 * captures events entirely client-side:
 *
 *   1. every event is logged to the console (`[analytics] …`) so it is visible in
 *      a live log while playing or debugging;
 *   2. events are persisted to `localStorage` as a bounded ring buffer so they are
 *      retrievable later (and rendered by the in-app stats panel);
 *   3. if `VITE_ANALYTICS_URL` is configured at build time, each event is also
 *      beaconed to that endpoint via `navigator.sendBeacon`, so the same call
 *      sites feed a real remote dashboard without any code change.
 *
 * Feedback capture (an emoji reaction plus an optional one-line note) rides the
 * same pipeline as a `feedback` event and is additionally kept in its own store
 * so it can be listed on its own.
 *
 * All state access is defensive: `localStorage` may throw (private mode, SSR,
 * quota) and is always treated as best-effort.
 */

export type EventName = 'load' | 'start' | 'complete' | 'share' | 'feedback';

export interface AnalyticsEvent {
  /** What happened. */
  name: EventName;
  /** Epoch milliseconds when the event was recorded. */
  ts: number;
  /** Stable id for this browsing session, so events can be grouped by visit. */
  sessionId: string;
  /** Arbitrary event-specific detail (score, reason, reaction, …). */
  props?: Record<string, unknown>;
}

export interface FeedbackEntry {
  ts: number;
  sessionId: string;
  /** Emoji reaction, e.g. "🎉" / "🙂" / "😐" / "😠". */
  reaction: string;
  /** Optional free-text note, trimmed and length-capped. */
  note?: string;
}

const EVENTS_KEY = 'jcmerge.analytics.events';
const FEEDBACK_KEY = 'jcmerge.analytics.feedback';
const SESSION_KEY = 'jcmerge.analytics.session';

/** Keep storage bounded — a session rarely produces more than a handful of events. */
const MAX_EVENTS = 200;
const MAX_FEEDBACK = 100;
/** One-line feedback: keep it short so the store stays small and the UI tidy. */
export const MAX_NOTE_LENGTH = 280;

const analyticsUrl: string | undefined = import.meta.env?.VITE_ANALYTICS_URL;

function now(): number {
  return Date.now();
}

function randomId(): string {
  // `crypto.randomUUID` where available, otherwise a good-enough fallback.
  try {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    /* fall through */
  }
  return `s-${now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * A per-visit session id, persisted for the tab's `sessionStorage` lifetime so a
 * reload keeps the same session but a new tab/visit starts a fresh one.
 */
function getSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const fresh = randomId();
    sessionStorage.setItem(SESSION_KEY, fresh);
    return fresh;
  } catch {
    // No sessionStorage — fall back to a module-lived id so events still correlate.
    return fallbackSessionId;
  }
}

const fallbackSessionId = randomId();

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable/full — analytics are best-effort */
  }
}

/** Best-effort remote sink. No-ops unless `VITE_ANALYTICS_URL` is set at build. */
function beacon(event: AnalyticsEvent): void {
  if (!analyticsUrl) return;
  try {
    const body = JSON.stringify(event);
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      navigator.sendBeacon(analyticsUrl, body);
    } else if (typeof fetch === 'function') {
      // `keepalive` lets the request outlive an unloading page, like sendBeacon.
      void fetch(analyticsUrl, { method: 'POST', body, keepalive: true }).catch(() => {});
    }
  } catch {
    /* never let telemetry break the game */
  }
}

/**
 * Record an event: console log → local ring buffer → optional remote beacon.
 * Returns the stored event so callers/tests can assert on it.
 */
export function track(name: EventName, props?: Record<string, unknown>): AnalyticsEvent {
  const event: AnalyticsEvent = { name, ts: now(), sessionId: getSessionId(), props };

  try {
    console.info('[analytics]', name, props ?? {});
  } catch {
    /* ignore */
  }

  const events = readJson<AnalyticsEvent[]>(EVENTS_KEY, []);
  events.push(event);
  if (events.length > MAX_EVENTS) events.splice(0, events.length - MAX_EVENTS);
  writeJson(EVENTS_KEY, events);

  beacon(event);
  return event;
}

/** All stored events, oldest first. */
export function getEvents(): AnalyticsEvent[] {
  return readJson<AnalyticsEvent[]>(EVENTS_KEY, []);
}

/**
 * Capture player feedback: stores a dedicated feedback entry *and* emits a
 * `feedback` analytics event so it shows up in the event stream too.
 */
export function captureFeedback(reaction: string, note?: string): FeedbackEntry {
  const trimmed = note?.trim().slice(0, MAX_NOTE_LENGTH) || undefined;
  const entry: FeedbackEntry = {
    ts: now(),
    sessionId: getSessionId(),
    reaction,
    note: trimmed,
  };

  const all = readJson<FeedbackEntry[]>(FEEDBACK_KEY, []);
  all.push(entry);
  if (all.length > MAX_FEEDBACK) all.splice(0, all.length - MAX_FEEDBACK);
  writeJson(FEEDBACK_KEY, all);

  track('feedback', { reaction, hasNote: Boolean(trimmed) });
  return entry;
}

/** All stored feedback, oldest first. */
export function getFeedback(): FeedbackEntry[] {
  return readJson<FeedbackEntry[]>(FEEDBACK_KEY, []);
}

/** Wipe locally stored analytics + feedback (used by the stats panel). */
export function clearAnalytics(): void {
  try {
    localStorage.removeItem(EVENTS_KEY);
    localStorage.removeItem(FEEDBACK_KEY);
  } catch {
    /* ignore */
  }
}

/** True when a remote analytics sink is configured for this build. */
export const hasRemoteSink = Boolean(analyticsUrl);
