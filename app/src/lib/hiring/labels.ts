import type { HiringStage } from '../database.types';

export const STAGE_LABEL: Record<HiringStage, string> = {
  new: 'New',
  values: 'Values test',
  l1: 'L1 call',
  l2: 'Round 2',
  offer: 'Offer',
  hired: 'Hired',
  hold: 'On hold',
  pool: 'Talent pool',
  rejected: 'Not selected',
};

/** The main road, in order. Hold, pool and rejected sit beside it. */
export const ROAD: HiringStage[] = ['new', 'values', 'l1', 'l2', 'offer', 'hired'];
export const SIDE: HiringStage[] = ['hold', 'pool', 'rejected'];

export const SOURCES = [
  { value: 'referral', label: 'Referral' },
  { value: 'walk-in', label: 'Walk-in' },
  { value: 'naukri', label: 'Naukri' },
  { value: 'indeed', label: 'Indeed' },
  { value: 'apna', label: 'apna' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'website', label: 'Website' },
  { value: 'other', label: 'Other' },
] as const;

export const sourceLabel = (s: string) => SOURCES.find((x) => x.value === s)?.label ?? s;

export function dayText(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function mmss(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
