import { router } from 'expo-router';

import { HiringGate } from '@/components/hiring-gate';
import { Body, Card, Empty, ErrorText, Header, Label, LinkRow, Loading, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useReferenceFiles } from '@/lib/hiring/queries';

export default function ReferenceScreen() {
  return (
    <HiringGate title="Reference library" ownerOnly>
      <Library />
    </HiringGate>
  );
}

const GROUP_LABEL: Record<string, string> = { bibles: 'Hiring bibles from the kit', guides: 'Guides' };

function Library() {
  const files = useReferenceFiles(true);
  if (files.isLoading) return <Loading />;
  const list = files.data ?? [];
  const groups = [...new Set(list.map((f) => f.group))];
  return (
    <Screen nested>
      <Header eyebrow="Hiring · owner only" title="Reference library" />
      <Body muted>
        The original hiring SOPs from the kit, exactly as written, for reading and comparison. They are stored privately and only you can open them. Our own bibles are under Positions.
      </Body>
      <ErrorText>{files.error?.message}</ErrorText>
      {!list.length && !files.error ? <Empty title="Nothing uploaded yet" /> : null}
      {groups.map((g) => (
        <Card key={g} style={{ paddingVertical: Spacing.one }}>
          <Label style={{ marginTop: Spacing.two }}>{GROUP_LABEL[g] ?? g}</Label>
          {list.filter((f) => f.group === g).map((f, i) => (
            <LinkRow
              key={f.name}
              first={i === 0}
              title={f.title}
              detail={f.size ? `${Math.round(f.size / 1024)} KB` : undefined}
              onPress={() => router.push({ pathname: '/more/hiring/reference-view', params: { name: f.name } })}
            />
          ))}
        </Card>
      ))}
    </Screen>
  );
}
