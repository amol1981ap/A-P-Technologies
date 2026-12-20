/** Hiring items for the owner's "Needs your attention" list on Today. */
import { router } from 'expo-router';
import { useMemo, useState } from 'react';

import type { Tone } from '@/components/ui';

import { VERDICT_LABEL } from './labels';
import { usePipeline } from './queries';

export type HiringNeed = { id: string; title: string; detail: string; action: string; tone: Tone; go: () => void; rank: number };

const first = (n: string) => n.trim().split(/\s+/)[0] || n;

export function useHiringNeeds(enabled: boolean): HiringNeed[] {
  const pipeline = usePipeline(enabled);
  const [weekAgo] = useState(() => Date.now() - 7 * 86400_000);
  return useMemo(() => {
    if (!enabled) return [];
    const rows = pipeline.data ?? [];
    const out: HiringNeed[] = [];
    const go = () => router.push('/more/hiring');

    // Finished the values test, nobody has called yet.
    const tested = rows.filter((r) => r.values?.submitted_at && !r.l1 && (r.stage === 'new' || r.stage === 'values'));
    if (tested.length) {
      const strong = tested.filter((r) => r.values?.verdict === 'advance' && !r.values.terminated).length;
      out.push({
        id: 'hiring-tested',
        title: tested.length === 1 ? `${first(tested[0].candidate.name)} finished the values test` : `${tested.length} candidates finished the values test`,
        detail: tested
          .slice(0, 3)
          .map((r) => `${first(r.candidate.name)}: ${r.values?.verdict ? VERDICT_LABEL[r.values.verdict] : '—'} ${r.values?.pct ?? 0}`)
          .join(', ') + (tested.length > 3 ? ` and ${tested.length - 3} more` : ''),
        action: 'Review',
        tone: strong ? 'attention' : 'calm',
        go,
        rank: strong ? 2.6 : 2.9,
      });
    }

    // Applied on the website this week but have not taken the test yet.
    const waiting = rows.filter((r) => r.via === 'careers' && r.stage === 'new' && !r.values && new Date(r.created_at).getTime() >= weekAgo);
    if (waiting.length) {
      out.push({
        id: 'hiring-applied',
        title: waiting.length === 1 ? `New application: ${waiting[0].candidate.name}` : `${waiting.length} new applications`,
        detail: 'Applied on the careers page; values test not taken yet',
        action: 'See',
        tone: 'calm',
        go,
        rank: 2.95,
      });
    }
    return out;
  }, [enabled, pipeline.data, weekAgo]);
}
