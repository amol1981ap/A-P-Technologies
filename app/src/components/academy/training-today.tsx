import { router } from 'expo-router';
import { useMemo } from 'react';

import { Card, Chip, Label, LinkRow, type Tone } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { needsAttention, PACE } from '@/lib/academy';
import { useMyDoubts, useProgress, useTeamDoubts } from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';

/** Same shape as the items in the Today "Needs your attention" list. */
export type TrainingNeed = { id: string; title: string; detail: string; action: string; tone: Tone; go: () => void; rank: number };

const firstName = (full: string) => full.trim().split(/\s+/)[0] || full;

/**
 * Training items for the owner's "Needs your attention" list: people behind, stalled, overdue
 * or needing help, and questions waiting for a reply. Worked out live, nothing is scheduled.
 */
export function useTrainingNeeds(enabled: boolean): TrainingNeed[] {
  const { session } = useAuth();
  const progress = useProgress(enabled);
  const doubts = useTeamDoubts(session?.user.id, enabled);
  return useMemo(() => {
    if (!enabled) return [];
    const out: TrainingNeed[] = [];
    const slipping = (progress.data ?? []).filter((r) => needsAttention(r.status));
    if (slipping.length) {
      const help = slipping.filter((r) => r.status === 'needs_help');
      const names = slipping.slice(0, 3).map((r) => `${firstName(r.full_name)} (${PACE[r.status].label.toLowerCase()})`);
      out.push({
        id: 'training-pace',
        title: slipping.length === 1 ? `${firstName(slipping[0].full_name)}’s training: ${PACE[slipping[0].status].label}` : `${slipping.length} people slipping in training`,
        detail: `${names.join(', ')}${slipping.length > 3 ? ` and ${slipping.length - 3} more` : ''}`,
        action: 'See',
        tone: 'attention',
        go: () => router.push('/academy/dashboard'),
        rank: help.length ? 2.7 : 2.8,
      });
    }
    const waiting = doubts.data?.waiting ?? [];
    if (waiting.length) {
      out.push({
        id: 'training-doubts',
        title: waiting.length === 1 ? 'A training question to answer' : `${waiting.length} training questions to answer`,
        detail: waiting.length === 1 ? waiting[0].question : 'The videos could not answer them',
        action: 'Answer',
        tone: 'calm',
        go: () => router.push('/academy/doubts'),
        rank: 2.85,
      });
    }
    return out;
  }, [enabled, progress.data, doubts.data]);
}

/** Training card on Today for staff: my pace, new replies to my questions, and (for path managers) my people. */
export function TrainingToday() {
  const { session } = useAuth();
  const me = session?.user.id;
  const progress = useProgress(!!me);
  const mine = useMyDoubts(me);
  const team = useTeamDoubts(me);

  const myRows = (progress.data ?? []).filter((r) => r.person_id === me);
  const others = (progress.data ?? []).filter((r) => r.person_id !== me);
  const slipping = others.filter((r) => needsAttention(r.status));
  const replies = (mine.data ?? []).filter((d) => d.status === 'replied' && !d.seen_at).length;
  const waiting = team.data?.waiting.length ?? 0;

  if (!myRows.length && !replies && !slipping.length && !waiting) return null;

  return (
    <>
      <Label style={{ marginTop: Spacing.two, marginLeft: Spacing.one }}>Training</Label>
      <Card style={{ paddingVertical: Spacing.one }}>
        {myRows.map((r, i) => (
          <LinkRow
            key={r.assignment_id}
            first={i === 0}
            title={r.path_title}
            detail={
              r.status === 'done'
                ? 'All videos watched'
                : `${r.pct}% done${r.current_module ? ` · now ${r.current_module}` : ''}${r.status === 'behind' || r.status === 'overdue' ? ` · should be at ${r.expected_pct}%` : ''}`
            }
            right={<Chip tone={PACE[r.status].tone}>{PACE[r.status].label}</Chip>}
            onPress={() => router.push('/academy')}
          />
        ))}
        {replies ? (
          <LinkRow
            first={!myRows.length}
            title={replies === 1 ? 'Your question has a reply' : `${replies} replies to your questions`}
            right={<Chip tone="attention">New</Chip>}
            onPress={() => router.push('/academy/ask')}
          />
        ) : null}
        {slipping.length ? (
          <LinkRow
            first={!myRows.length && !replies}
            title={`${slipping.length} of your people need${slipping.length === 1 ? 's' : ''} attention`}
            detail={slipping.slice(0, 3).map((r) => `${firstName(r.full_name)}: ${PACE[r.status].label.toLowerCase()}`).join(' · ')}
            onPress={() => router.push('/academy/dashboard')}
          />
        ) : null}
        {waiting ? (
          <LinkRow
            first={!myRows.length && !replies && !slipping.length}
            title={waiting === 1 ? 'A training question to answer' : `${waiting} training questions to answer`}
            onPress={() => router.push('/academy/doubts')}
          />
        ) : null}
      </Card>
    </>
  );
}
