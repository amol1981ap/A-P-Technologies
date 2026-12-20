/**
 * WVRS scoring for the L1 call — the same rules as private.hiring_score in the database, so
 * the call screen can show the live total. The database is the one that decides.
 */
import type { HiringArea, HiringBand, HiringDecision, HiringProfileKind, HiringQuestion, HiringScore } from '../database.types';

export const AREAS: HiringArea[] = ['will', 'values', 'results', 'skills'];
export const AREA_LABEL: Record<HiringArea, string> = { will: 'Will', values: 'Values', results: 'Results', skills: 'Skills' };

export const WEIGHTS: Record<HiringProfileKind, Record<HiringArea, number>> = {
  experienced: { will: 0.3, values: 0.25, results: 0.25, skills: 0.2 },
  fresher: { will: 0.35, values: 0.25, results: 0.25, skills: 0.15 },
};

export const BAND_TEXT: Record<HiringBand, string> = {
  A: 'Band A · 80+ · move to L2',
  B: 'Band B · 65–79 · hold, compare with others',
  C: 'Band C · below 65 · reject',
};
export const DECISION_LABEL: Record<HiringDecision, string> = { proceed: 'Move to L2', hold: 'Hold', reject: 'Reject' };

const round1 = (n: number) => Math.round(n * 10) / 10;
const valid = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 5;

export function bandOf(weighted: number | null): HiringBand | null {
  if (weighted == null) return null;
  return weighted >= 80 ? 'A' : weighted >= 65 ? 'B' : 'C';
}

export function scoreL1(
  questions: Pick<HiringQuestion, 'id' | 'code' | 'title' | 'area' | 'knockout' | 'knockout_label' | 'active' | 'sort'>[],
  profile: HiringProfileKind,
  scores: Record<string, number>,
  knockouts: string[],
): HiringScore {
  const live = questions.filter((q) => q.active);
  const pct: Partial<Record<HiringArea, number>> = {};
  for (const a of AREAS) {
    const got = live.filter((q) => q.area === a && valid(scores[q.id])).map((q) => scores[q.id]);
    if (got.length) pct[a] = round1((got.reduce((s, v) => s + v, 0) * 100) / (got.length * 5));
  }
  const w = WEIGHTS[profile];
  let total = 0;
  let wsum = 0;
  for (const a of AREAS) {
    if (pct[a] == null) continue;
    total += pct[a]! * w[a];
    wsum += w[a];
  }
  const weighted = wsum > 0 ? round1(total / wsum) : null;
  const band = bandOf(weighted);

  const gates: string[] = [];
  if (pct.will != null && pct.will < 50) gates.push('Will below 50%');
  if (pct.values != null && pct.values < 50) gates.push('Values below 50%');
  for (const q of [...live].filter((x) => x.knockout !== 'none').sort((x, y) => x.sort - y.sort || x.code.localeCompare(y.code))) {
    if (q.knockout === 'score_one' && scores[q.id] === 1) gates.push(`${q.code} ${q.title} scored 1`);
    else if (q.knockout === 'checkbox' && knockouts.includes(q.id)) gates.push(`${q.code}: ${q.knockout_label}`);
  }

  const suggested: HiringDecision | null = gates.length
    ? 'reject'
    : band === 'A'
      ? 'proceed'
      : band === 'B'
        ? 'hold'
        : band === 'C'
          ? 'reject'
          : null;

  return {
    will: pct.will ?? null,
    values: pct.values ?? null,
    results: pct.results ?? null,
    skills: pct.skills ?? null,
    weighted,
    band,
    gates,
    suggested,
    asked: live.length,
    answered: live.filter((q) => valid(scores[q.id])).length,
  };
}

/** "₹18,000" from a monthly amount. */
export function rupees(n: number | null | undefined): string {
  if (n == null) return '—';
  return `₹${n.toLocaleString('en-IN')}`;
}

/** Keep the last 10 digits of an Indian mobile number. */
export function cleanPhone(raw: string): string {
  return raw.replace(/\D/g, '').slice(-10);
}
export const isPhone = (p: string) => /^[6-9]\d{9}$/.test(p);
