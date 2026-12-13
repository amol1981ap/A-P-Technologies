/**
 * Academy helpers that need no network: YouTube links, durations, pace labels and the
 * watch tracker that turns playback into honest "from → to" reports for the server.
 */
import type { AcademyAsk, AcademyBadge, AcademyPace } from './database.types';

/** The 11-character video id from any YouTube link (watch, youtu.be, shorts, embed, live) or a bare id. */
export function youtubeId(input: string): string | null {
  const s = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const m =
    s.match(/[?&]v=([A-Za-z0-9_-]{11})/) ??
    s.match(/youtu\.be\/([A-Za-z0-9_-]{11})/) ??
    s.match(/youtube(?:-nocookie)?\.com\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

/** 754 → "12:34", 3725 → "1:02:05". */
export function clock(seconds: number | null | undefined) {
  if (seconds == null || !Number.isFinite(seconds)) return '';
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** "12:34" or "1:02:05" or "95" → seconds; null when it can't be read. */
export function parseClock(text: string): number | null {
  const t = text.trim();
  if (!t) return null;
  if (!/^\d+(:\d{1,2}){0,2}$/.test(t)) return null;
  return t.split(':').reduce((acc, part) => acc * 60 + Number(part), 0);
}

/** "18 Dec" this year, "18 Dec 2027" otherwise. */
export function shortDate(isoDay: string) {
  const d = new Date(`${isoDay}T00:00:00`);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString('en-IN', sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Learning time in words: 0 → "0 min", 2700 → "45 min", 5400 → "1.5 h". */
export function hoursText(seconds: number | null | undefined) {
  const s = seconds ?? 0;
  if (s < 3600) return `${Math.round(s / 60)} min`;
  const h = s / 3600;
  return `${h >= 10 ? Math.round(h) : Math.round(h * 10) / 10} h`;
}

export function watchedPct(unique: number | null | undefined, duration: number | null | undefined) {
  if (!duration || !unique) return 0;
  return Math.min(100, Math.floor((100 * unique) / duration));
}

export const PACE: Record<AcademyPace, { label: string; tone: 'calm' | 'attention' | 'neutral'; rank: number }> = {
  needs_help: { label: 'Needs help', tone: 'attention', rank: 0 },
  overdue: { label: 'Overdue', tone: 'attention', rank: 1 },
  stalled: { label: 'Stalled', tone: 'attention', rank: 2 },
  behind: { label: 'Behind', tone: 'attention', rank: 3 },
  not_started: { label: 'Starts later', tone: 'neutral', rank: 4 },
  on_track: { label: 'On track', tone: 'calm', rank: 5 },
  ahead: { label: 'Ahead', tone: 'calm', rank: 6 },
  done: { label: 'Completed', tone: 'calm', rank: 7 },
};

export function needsAttention(p: AcademyPace) {
  return p === 'needs_help' || p === 'overdue' || p === 'stalled' || p === 'behind';
}

// ───────── Tests ─────────
export const ASK_ORDER: AcademyAsk[] = ['attitude', 'skill', 'knowledge'];

export const ASK_LABEL: Record<AcademyAsk, { name: string; letter: string; hint: string }> = {
  attitude: { name: 'Attitude', letter: 'A', hint: 'How you behave in a situation' },
  skill: { name: 'Skill', letter: 'S', hint: 'Using it on the job' },
  knowledge: { name: 'Knowledge', letter: 'K', hint: 'Facts from the video' },
};

export const BADGE: Record<AcademyBadge, { label: string; color: string; ink: string }> = {
  silver: { label: 'Silver', color: '#D9DDE0', ink: '#4A5258' },
  gold: { label: 'Gold', color: '#F1D58A', ink: '#6E5310' },
  diamond: { label: 'Diamond', color: '#BFE3F0', ink: '#1E5A6E' },
};

/** "6:10–7:05" for a part of a video (open-ended when the end is unknown). */
export function span(from: number | null | undefined, to: number | null | undefined) {
  if (from == null) return 'Whole video';
  return to != null && to > from ? `${clock(from)}–${clock(to)}` : `from ${clock(from)}`;
}

/** "Tue 16 Dec, 10:38 am" for the next attempt. */
export function whenText(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

/** Seconds left on a timed test, using the server's clock (offset = server now − phone now). */
export function secondsLeft(dueIso: string | null, offsetMs: number, nowMs = Date.now()) {
  if (!dueIso) return null;
  return Math.max(0, Math.floor((new Date(dueIso).getTime() - (nowMs + offsetMs)) / 1000));
}

/** Due date of each module: start date + the days of that module and every module before it. */
export function moduleDueDates(startIso: string, days: number[]) {
  const [y, m, d] = startIso.split('-').map(Number);
  let total = 0;
  return days.map((n) => {
    total += n;
    const dt = new Date(Date.UTC(y, m - 1, d + total));
    return dt.toISOString().slice(0, 10);
  });
}

export type WatchReport = { from: number; to: number; position: number };

/**
 * Turns one-second samples of the player into reports of continuous normal playback.
 * A stretch ends when the viewer pauses or jumps (seek); it is reported at once, and an open
 * stretch is reported every `everySeconds`. The server still checks every report against the
 * clock, so this only has to be honest, not tamper-proof.
 */
export class WatchTracker {
  private start: number | null = null;
  private end = 0;
  private sinceReport = 0;

  constructor(
    private readonly send: (r: WatchReport) => void,
    private readonly everySeconds = 15,
  ) {}

  /** Call about once a second with the player's time (seconds) and whether it is playing. */
  sample(time: number, playing: boolean) {
    if (!Number.isFinite(time)) return;
    if (!playing) {
      this.flush(time);
      return;
    }
    if (this.start == null) {
      this.start = time;
      this.end = time;
      return;
    }
    const step = time - this.end;
    if (step < -0.5 || step > 2.5) {
      // Jumped: report what came before the jump, start again here.
      this.flush(this.end);
      this.start = time;
      this.end = time;
      return;
    }
    this.end = Math.max(this.end, time);
    this.sinceReport += 1;
    if (this.sinceReport >= this.everySeconds) {
      const at = this.end;
      this.flush(at);
      this.start = at;
      this.end = at;
    }
  }

  /** Report the open stretch (pause, end, leaving the screen). */
  flush(position: number) {
    if (this.start != null && this.end - this.start >= 1) {
      this.send({ from: Math.floor(this.start), to: Math.ceil(this.end), position: Math.floor(position) });
    }
    this.start = null;
    this.end = 0;
    this.sinceReport = 0;
  }
}

// ───────── Rewards ─────────
export type Period = 'week' | 'month' | 'last_month';

/** India dates (YYYY-MM-DD) for "this week" (Monday to today), "this month" or "last month". */
export function periodRange(p: Period, now = new Date()) {
  const ist = new Date(now.getTime() + (330 + now.getTimezoneOffset()) * 60000);
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = new Date(ist.getFullYear(), ist.getMonth(), ist.getDate());
  if (p === 'week') {
    const monday = new Date(today);
    monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    return { from: iso(monday), to: iso(today) };
  }
  if (p === 'month') return { from: iso(new Date(today.getFullYear(), today.getMonth(), 1)), to: iso(today) };
  return { from: iso(new Date(today.getFullYear(), today.getMonth() - 1, 1)), to: iso(new Date(today.getFullYear(), today.getMonth(), 0)) };
}

/** "Diamond is 4 marks away" from an average test score (default 70 / 80 / 90 bands). */
export function nextBadgeLine(avg: number | null | undefined) {
  if (avg == null) return null;
  if (avg >= 90) return null;
  if (avg >= 80) return `Diamond average is ${90 - avg} ${90 - avg === 1 ? 'mark' : 'marks'} away`;
  if (avg >= 70) return `Gold average is ${80 - avg} ${80 - avg === 1 ? 'mark' : 'marks'} away`;
  return null;
}

export const POINT_RULES: { label: string; points: number }[] = [
  { label: 'Video watched', points: 10 },
  { label: 'Video check passed', points: 10 },
  { label: 'Module test passed', points: 100 },
  { label: 'Passed on the first try', points: 25 },
  { label: 'Finished by the due date', points: 10 },
];
