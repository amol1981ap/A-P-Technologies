import { View } from 'react-native';

import { HiringGate } from '@/components/hiring-gate';
import { Body, Button, Card, Chip, ErrorText, Header, Label, Loading, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { ROLE_LABEL } from '@/lib/auth';
import { useHiringMembers, useSetMember } from '@/lib/hiring/queries';
import { useTeam } from '@/lib/queries';

export default function HiringTeamScreen() {
  return (
    <HiringGate title="Interviewers" ownerOnly>
      <TeamAccess />
    </HiringGate>
  );
}

function TeamAccess() {
  const team = useTeam();
  const members = useHiringMembers();
  const set = useSetMember();
  if (team.isLoading || members.isLoading) return <Loading />;
  const byId = new Map((members.data ?? []).map((m) => [m.user_id, m]));
  const people = (team.data ?? []).filter((p) => p.active && p.role !== 'owner');

  return (
    <Screen nested>
      <Header eyebrow="Hiring" title="Interviewers" />
      <Body muted>
        People you add here can see candidates, take L1 calls and add notes. They cannot change the bibles, make offers or open the reference library. You always have full access.
      </Body>
      <ErrorText>{set.error?.message ?? team.error?.message ?? members.error?.message}</ErrorText>
      <Label style={{ marginLeft: Spacing.one }}>Team</Label>
      <Card style={{ paddingVertical: Spacing.one }}>
        {people.length ? (
          people.map((p, i) => {
            const m = byId.get(p.id);
            return (
              <Row key={p.id} first={i === 0}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Body weight="medium">{p.full_name}</Body>
                  <Body muted size={13}>{ROLE_LABEL[p.role]}</Body>
                </View>
                {m ? <Chip>L1 interviewer</Chip> : null}
                <Button
                  size="small"
                  variant={m ? 'secondary' : 'primary'}
                  label={m ? 'Remove' : 'Add'}
                  disabled={set.isPending}
                  onPress={() => set.mutate(m ? { user: p.id, remove: true } : { user: p.id, can_l1: true, can_l2: false })}
                />
              </Row>
            );
          })
        ) : (
          <Body muted style={{ paddingVertical: Spacing.three }}>Add people to the team first (More › Team).</Body>
        )}
      </Card>
    </Screen>
  );
}
