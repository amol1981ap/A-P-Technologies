import { router } from 'expo-router';
import { useState } from 'react';

import { Body, Button, Card, Chip, Empty, ErrorText, Field, Header, Label, LinkRow, Loading, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAcademyPaths, useSavePath, useStudioCounts } from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';

export default function StudioScreen() {
  const { session, isOwner } = useAuth();
  const paths = useAcademyPaths();
  const counts = useStudioCounts();
  const save = useSavePath();
  const [title, setTitle] = useState('');
  const [position, setPosition] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOwner) {
    return (
      <Screen nested>
        <Empty title="Studio is for the owner" detail="Your training is under My training." />
      </Screen>
    );
  }

  const create = async () => {
    setError(null);
    if (title.trim().length < 2) return setError('Give the path a name, e.g. Sales Executive path.');
    try {
      const p = await save.mutateAsync({
        title: title.trim(),
        position: position.trim(),
        manager_id: session?.user.id ?? null,
        sort: (paths.data?.length ?? 0) + 1,
      });
      setTitle('');
      setPosition('');
      router.push({ pathname: '/academy/path', params: { id: (p as { id: string }).id } });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Screen nested>
      <Header eyebrow="Academy" title="Studio" right={<Button label="Dashboard" size="small" variant="secondary" onPress={() => router.push('/academy/dashboard')} />} />
      <Body muted>
        One path per position. A path has modules, a module has videos. Assign a path to a person and each module gets a due date from their start date.
      </Body>

      {paths.isLoading ? <Loading /> : null}
      {paths.error ? <ErrorText>{(paths.error as Error).message}</ErrorText> : null}

      {paths.data && paths.data.length ? (
        <Card style={{ paddingVertical: Spacing.one }}>
          {paths.data.map((p, i) => {
            const n = counts.data?.get(p.id);
            return (
              <LinkRow
                key={p.id}
                first={i === 0}
                title={p.title}
                detail={[
                  p.position || null,
                  `${n?.modules ?? 0} module${n?.modules === 1 ? '' : 's'}`,
                  `${n?.live ?? 0} live video${n?.live === 1 ? '' : 's'}${n?.drafts ? ` · ${n.drafts} draft` : ''}`,
                  `${n?.people ?? 0} ${n?.people === 1 ? 'person' : 'people'}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                right={p.active ? null : <Chip tone="neutral">Paused</Chip>}
                onPress={() => router.push({ pathname: '/academy/path', params: { id: p.id } })}
              />
            );
          })}
        </Card>
      ) : null}

      <Card style={{ paddingVertical: Spacing.one }}>
        <LinkRow first title="Career levels" detail="Points and results needed for Trainee, Executive, Senior" onPress={() => router.push('/academy/levels')} />
      </Card>

      <Label style={{ marginTop: Spacing.two, marginLeft: Spacing.one }}>New path</Label>
      <Card style={{ gap: 12 }}>
        <Field label="Path name" value={title} onChangeText={setTitle} placeholder="Sales Executive path" />
        <Field label="Position" value={position} onChangeText={setPosition} placeholder="Sales Executive" hint="The job this path trains for." />
        <ErrorText>{error}</ErrorText>
        <Button label="Make path" onPress={create} busy={save.isPending} />
      </Card>
    </Screen>
  );
}
