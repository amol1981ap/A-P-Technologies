import { router } from 'expo-router';

import { HiringGate } from '@/components/hiring-gate';
import { Body, Button, Card, Chip, ErrorText, Header, Label, LinkRow, Loading, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import type { HiringPosition } from '@/lib/database.types';
import { usePipeline, usePositions } from '@/lib/hiring/queries';

export default function PositionsScreen() {
  return (
    <HiringGate title="Positions">
      <Positions />
    </HiringGate>
  );
}

const STATUS_TEXT: Record<HiringPosition['status'], string> = { open: 'Hiring now', draft: 'Draft — not hiring yet', closed: 'Closed' };

function Positions() {
  const { isOwner } = useAuth();
  const positions = usePositions();
  const pipeline = usePipeline();
  if (positions.isLoading) return <Loading />;
  const count = (id: string) => (pipeline.data ?? []).filter((r) => r.position_id === id && !['hired', 'rejected', 'pool'].includes(r.stage)).length;

  return (
    <Screen nested>
      <Header eyebrow="Hiring" title="Positions" right={isOwner ? <Button size="small" label="+ New" onPress={() => router.push('/more/hiring/position-edit')} /> : undefined} />
      <Body muted>Each position has its own bible. The 8 universal questions, the scoring and the rules are the same for every position; the skills questions, pay and round 2 are written per position.</Body>
      <ErrorText>{positions.error?.message}</ErrorText>
      {(['open', 'draft', 'closed'] as const).map((s) => {
        const list = (positions.data ?? []).filter((p) => p.status === s);
        if (!list.length) return null;
        return (
          <Card key={s} style={{ paddingVertical: Spacing.one }}>
            <Label style={{ marginTop: Spacing.two }}>{STATUS_TEXT[s]}</Label>
            {list.map((p, i) => (
              <LinkRow
                key={p.id}
                first={i === 0}
                title={p.title}
                detail={[p.department, p.one_liner].filter(Boolean).join(' · ')}
                right={count(p.id) ? <Chip>{`${count(p.id)} in progress`}</Chip> : undefined}
                onPress={() => router.push({ pathname: '/more/hiring/position', params: { id: p.id } })}
              />
            ))}
          </Card>
        );
      })}
    </Screen>
  );
}
