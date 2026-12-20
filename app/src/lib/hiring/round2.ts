/**
 * Round 2 scoring, the same rules the database applies when it saves (private.hiring_task_verdict
 * and private.hiring_walk_score), so the live numbers on screen match what is stored.
 */
import type { HiringBand, HiringDecision, HiringL2Group, HiringProfileKind, HiringWalkJob } from '../database.types';

export const WALK_WEIGHTS = { will: 0.35, values: 0.3, results: 0.35 } as const;

export const TASK_KIND_LABEL = { roleplay: 'Role play on the call', written: 'Written task', practical: 'Hands-on task' } as const;

/** Written and hands-on tasks need a yes before they are sent, and come back within 24 hours. */
export const needsConsent = (kind: 'roleplay' | 'written' | 'practical') => kind !== 'roleplay';

export type TaskScore = { passed: number; answered: number; total: number; verdict: HiringDecision | null; why: string | null };

export function scoreTask(groups: (boolean | null)[], total: number, knockout: boolean, consent: 'yes' | 'no' | null): TaskScore {
  const passed = groups.filter((g) => g === true).length;
  const answered = groups.filter((g) => g === true || g === false).length;
  if (consent === 'no') return { passed, answered, total, verdict: 'reject', why: 'Refused the task' };
  if (knockout) return { passed, answered, total, verdict: 'reject', why: 'Knockout' };
  if (total === 0 || answered < total) return { passed, answered, total, verdict: null, why: null };
  const verdict: HiringDecision = passed >= Math.max(total - 1, 1) ? 'proceed' : passed >= Math.max(total - 2, 1) ? 'hold' : 'reject';
  return { passed, answered, total, verdict, why: null };
}

export type WalkScore = {
  will: number | null;
  values: number | null;
  results: number | null;
  weighted: number | null;
  band: HiringBand | null;
  a: number;
  b: number;
  c: number;
  boss: number | null;
  bossForcedC: boolean;
};

const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const round1 = (x: number | null) => (x == null ? null : Math.round(x * 10) / 10);

export function scoreWalk(jobs: HiringWalkJob[], integrity: boolean): WalkScore {
  const pct = (k: 'will' | 'values' | 'results') => {
    const a = avg(jobs.map((j) => j[k]).filter((v) => v > 0));
    return a == null ? null : (a / 5) * 100;
  };
  const will = pct('will');
  const values = pct('values');
  const results = pct('results');
  const boss = avg(jobs.map((j) => j.boss ?? 0).filter((v) => v > 0));
  let weighted: number | null = null;
  let band: HiringBand | null = null;
  let bossForcedC = false;
  if (will != null || values != null || results != null) {
    weighted = round1(WALK_WEIGHTS.will * (will ?? 0) + WALK_WEIGHTS.values * (values ?? 0) + WALK_WEIGHTS.results * (results ?? 0));
    band = weighted! >= 80 ? 'A' : weighted! >= 65 ? 'B' : 'C';
    if (boss != null && boss < 6 && band !== 'C') {
      band = 'C';
      bossForcedC = true;
    }
  }
  if (integrity) band = 'C';
  return {
    will: round1(will),
    values: round1(values),
    results: round1(results),
    weighted,
    band,
    a: jobs.filter((j) => j.role === 'A').length,
    b: jobs.filter((j) => j.role === 'B').length,
    c: jobs.filter((j) => j.role === 'C').length,
    boss: round1(boss),
    bossForcedC,
  };
}

export const WALK_BAND_TEXT: Record<HiringBand, string> = {
  A: 'A · a strong career pattern — offer',
  B: 'B · mixed — talk it over before deciding',
  C: 'C · do not hire',
};

export const TASK_VERDICT_TEXT: Record<HiringDecision, string> = {
  proceed: 'Passed the task',
  hold: 'Borderline on the task',
  reject: 'Did not pass the task',
};

export const L2_DECISION_LABEL = { offer: 'Make an offer', hold: 'Hold', reject: 'Not selected' } as const;

export const emptyJob = (questions: number): HiringWalkJob => ({
  company: '',
  years: '',
  answers: Array.from({ length: questions }, () => ''),
  boss: null,
  role: null,
  will: 0,
  values: 0,
  results: 0,
});

export const walkLabel = (mode: HiringProfileKind) => (mode === 'fresher' ? 'Chapter' : 'Job');

/** A blank list of group results, one per group of the position's round 2 test. */
export const blankGroups = (groups: HiringL2Group[], saved: (boolean | null)[] = []) => groups.map((_, i) => saved[i] ?? null);
