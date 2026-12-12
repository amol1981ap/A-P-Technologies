/**
 * Sales settings in one place: targets, time zone, phone format, stage and call wording.
 * Change a value here and every sales screen follows.
 */
import type { CallOutcome, LeadStatus } from '@/lib/database.types';

export const SALES = {
  timeZone: 'Asia/Kolkata',
  /** Country code added to a 10-digit mobile number for calls and WhatsApp. */
  countryCode: '91',
  /** Digits in a local mobile number. */
  localDigits: 10,
  dailyCallTarget: 40,
  /** "Not now" asks for a date this many days ahead by default. */
  notNowDays: 7,
  /** "Call back" defaults to tomorrow. */
  callBackDays: 1,
  /** The owner is told about a new lead nobody has called after this many minutes. */
  uncalledLeadMinutes: 30,
} as const;

/** Points for the daily score. One place to change what counts most. */
export const POINTS = {
  call: 1,
  connected: 2,
  quoteSent: 10,
  orderWon: 50,
} as const;

export function pointsFor(r: { calls: number; connected: number; quotes: number; orders: number }) {
  return r.calls * POINTS.call + r.connected * POINTS.connected + r.quotes * POINTS.quoteSent + r.orders * POINTS.orderWon;
}

/** Reasons a salesperson can give for a follow-up they did not make today. */
export const MISSED_REASONS = ['Ran out of time', 'Customer not reachable', 'Customer asked for later', 'Waiting for price or sample', 'Other'];

/** Main stages in order, then the side stages. Labels used on the Board, list and lead screen. */
export const MAIN_STAGES: LeadStatus[] = ['new', 'contacted', 'quoted', 'won'];
export const SIDE_STAGES: LeadStatus[] = ['not_now', 'lost'];
export const STAGE_LABEL: Record<LeadStatus, string> = {
  new: 'New',
  contacted: 'Talking',
  quoted: 'Quote sent',
  not_now: 'Not now',
  won: 'Won',
  lost: 'Lost',
};

export const OUTCOMES: { value: CallOutcome; label: string; needsDate?: 'required' | 'optional'; defaultDays?: number }[] = [
  { value: 'interested', label: 'Interested', needsDate: 'optional', defaultDays: 2 },
  { value: 'not_interested', label: 'Not interested' },
  { value: 'call_back', label: 'Call back', needsDate: 'required', defaultDays: SALES.callBackDays },
  { value: 'send_quote', label: 'Send quote', needsDate: 'optional', defaultDays: 0 },
  { value: 'order_placed', label: 'Order placed' },
  { value: 'not_now', label: 'Not now', needsDate: 'required', defaultDays: SALES.notNowDays },
  { value: 'wrong_number', label: 'Wrong number' },
  { value: 'no_answer', label: 'No answer', needsDate: 'optional', defaultDays: 1 },
];
export const OUTCOME_LABEL = Object.fromEntries(OUTCOMES.map((o) => [o.value, o.label])) as Record<CallOutcome, string>;

/** Outcomes that count as having spoken to the person. */
export const CONNECTED: CallOutcome[] = ['interested', 'not_interested', 'call_back', 'send_quote', 'order_placed', 'not_now'];

export const QUICK_TAGS = ['Needs 12 mm', 'Needs 16 mm', 'Price concern', 'Wants sample', 'Site visit', 'Government job', 'Consultant approval', 'Test certificate'];

/** Today's date (YYYY-MM-DD) in the sales time zone, plus or minus some days. */
export function salesDay(offsetDays = 0, from = new Date()) {
  const d = new Date(from.getTime() + offsetDays * 86400000);
  // en-CA formats as YYYY-MM-DD.
  return d.toLocaleDateString('en-CA', { timeZone: SALES.timeZone });
}

/** Whole days from a YYYY-MM-DD date to today in the sales time zone (positive = in the past). */
export function daysAgo(isoDate: string) {
  const a = Date.parse(`${isoDate.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${salesDay()}T00:00:00Z`);
  return Math.round((b - a) / 86400000);
}

/** tel: and WhatsApp numbers with the country code; empty when the number is unusable. */
export function dialNumber(phone: string | null | undefined) {
  const d = (phone ?? '').replace(/\D/g, '');
  if (d.length === SALES.localDigits) return `${SALES.countryCode}${d}`;
  return d.length > SALES.localDigits ? d : '';
}

/** Monday of this week, in the sales time zone. */
export function weekStart() {
  const today = salesDay();
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return salesDay(-((dow + 6) % 7));
}

/** First day of this month, in the sales time zone. */
export function monthStart() {
  return `${salesDay().slice(0, 7)}-01`;
}

/** Midnight at the start of a sales day (default today), as an ISO timestamp for filters. */
export function startOfDay(isoDate = salesDay()) {
  // Offset of the sales time zone from UTC at noon that day, e.g. +05:30.
  const noon = new Date(`${isoDate}T12:00:00Z`);
  const local = new Date(noon.toLocaleString('en-US', { timeZone: SALES.timeZone }));
  const offsetMin = Math.round((local.getTime() - noon.getTime()) / 60000);
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) - offsetMin * 60000).toISOString();
}

export function formatDay(iso: string | null | undefined) {
  if (!iso) return '';
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function formatDuration(sec: number | null | undefined) {
  if (!sec) return '';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m ? `${m} min ${s} s` : `${s} s`;
}
