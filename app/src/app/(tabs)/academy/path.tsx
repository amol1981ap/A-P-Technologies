import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, ChipPicker, Chip, ErrorText, Field, Header, Label, LinkRow, Loading, Row, Screen, Toggle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { clock, moduleDueDates } from '@/lib/academy';
import {
  useAssign,
  useAssignments,
  useDeletePath,
  usePathTree,
  useSaveModule,
  useSavePath,
  useSwapOrder,
  useUnassign,
  type ModuleWithLessons,
} from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';
import { addDaysIso, formatDate } from '@/lib/calc';
import type { AcademyAssignment, Profile } from '@/lib/database.types';
import { useTeam } from '@/lib/queries';

export default function PathEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isOwner } = useAuth();
  const tree = usePathTree(id);
  const team = useTeam();
  const people = (team.data ?? []).filter((p) => p.active);

  if (!isOwner) return <Screen nested><ErrorText>Only the owner can edit paths.</ErrorText></Screen>;
  if (tree.isLoading) return <Screen nested><Loading /></Screen>;
  if (tree.error || !tree.data) return <Screen nested><ErrorText>{tree.error ? (tree.error as Error).message : 'Path not found.'}</ErrorText></Screen>;

  const { path, modules } = tree.data;
  return (
    <Screen nested>
      <Stack.Screen options={{ title: path.title }} />
      <Header eyebrow="Studio · path" title={path.title} />
      {path.position ? <Body muted>For the {path.position} position</Body> : null}

      <Label style={{ marginTop: Spacing.two, marginLeft: Spacing.one }}>Modules and videos</Label>
      {modules.map((m, i) => (
        <ModuleBlock key={m.id} module={m} index={i} prev={modules[i - 1]} next={modules[i + 1]} />
      ))}
      <AddModule pathId={path.id} nextSort={(modules[modules.length - 1]?.sort ?? 0) + 1} />

      <Label style={{ marginTop: Spacing.two, marginLeft: Spacing.one }}>People on this path</Label>
      <People pathId={path.id} modules={modules} people={people} />

      <Label style={{ marginTop: Spacing.two, marginLeft: Spacing.one }}>Path details</Label>
      <Details key={path.updated_at} pathId={path.id} initial={path} people={people} />
    </Screen>
  );
}

function Details({
  pathId,
  initial,
  people,
}: {
  pathId: string;
  initial: { title: string; position: string; description: string; manager_id: string | null; active: boolean };
  people: Profile[];
}) {
  const save = useSavePath();
  const del = useDeletePath();
  const [title, setTitle] = useState(initial.title);
  const [position, setPosition] = useState(initial.position);
  const [description, setDescription] = useState(initial.description);
  const [manager, setManager] = useState<string | null>(initial.manager_id);
  const [active, setActive] = useState(initial.active);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [sure, setSure] = useState(false);

  const submit = async () => {
    setError(null);
    setSaved(false);
    if (title.trim().length < 2) return setError('The path needs a name.');
    try {
      await save.mutateAsync({ id: pathId, title: title.trim(), position: position.trim(), description: description.trim(), manager_id: manager, active });
      setSaved(true);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const remove = async () => {
    if (!sure) return setSure(true);
    try {
      await del.mutateAsync(pathId);
      router.replace('/academy/studio');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Card style={{ gap: 12 }}>
      <Field label="Path name" value={title} onChangeText={setTitle} />
      <Field label="Position" value={position} onChangeText={setPosition} placeholder="Sales Executive" />
      <Field label="What this path teaches" value={description} onChangeText={setDescription} multiline />
      <ChipPicker
        label="Manager (gets alerts and answers questions)"
        options={people.map((p) => ({ value: p.id, label: p.full_name || 'No name' }))}
        value={manager}
        onChange={setManager}
      />
      <Toggle label="Open for learning" value={active} onChange={setActive} />
      <ErrorText>{error}</ErrorText>
      {saved ? <Body muted size={13}>Saved.</Body> : null}
      <Button label="Save path" onPress={submit} busy={save.isPending} />
      <Button
        label={sure ? 'Tap again: delete the path, its videos and everyone’s progress' : 'Delete path'}
        variant={sure ? 'urgent' : 'secondary'}
        size="small"
        onPress={remove}
        busy={del.isPending}
      />
    </Card>
  );
}

function ModuleBlock({ module: m, index, prev, next }: { module: ModuleWithLessons; index: number; prev?: ModuleWithLessons; next?: ModuleWithLessons }) {
  const swap = useSwapOrder();
  return (
    <Card style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Body weight="semibold" size={17}>
            {index + 1}. {m.title}
          </Body>
          <Body muted size={13}>
            {m.days_to_complete} day{m.days_to_complete === 1 ? '' : 's'} to finish · test pass mark {m.pass_mark}/100
          </Body>
        </View>
        <Button label="↑" size="small" variant="secondary" disabled={!prev || swap.isPending} onPress={() => prev && swap.mutate({ table: 'academy_modules', a: m, b: prev })} />
        <Button label="↓" size="small" variant="secondary" disabled={!next || swap.isPending} onPress={() => next && swap.mutate({ table: 'academy_modules', a: m, b: next })} />
      </View>
      {m.lessons.map((l, i) => (
        <View key={l.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ flex: 1 }}>
            <LinkRow
              first={i === 0}
              title={l.title}
              detail={[l.source === 'youtube' ? 'YouTube' : 'Uploaded', l.duration_seconds ? clock(l.duration_seconds) : null].filter(Boolean).join(' · ')}
              right={<Chip tone={l.status === 'live' ? 'calm' : 'neutral'}>{l.status === 'live' ? 'Live' : 'Draft'}</Chip>}
              onPress={() => router.push({ pathname: '/academy/lesson-edit', params: { id: l.id } })}
            />
          </View>
          <Button label="↑" size="small" variant="secondary" disabled={i === 0 || swap.isPending} onPress={() => swap.mutate({ table: 'academy_lessons', a: l, b: m.lessons[i - 1] })} />
        </View>
      ))}
      {m.lessons.length === 0 ? <Body muted size={13}>No videos yet.</Body> : null}
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: Spacing.two }}>
        <Button label="Add video" size="small" onPress={() => router.push({ pathname: '/academy/lesson-edit', params: { module: m.id } })} />
        <Button label="Module & test rules" size="small" variant="secondary" onPress={() => router.push({ pathname: '/academy/module', params: { id: m.id } })} />
      </View>
    </Card>
  );
}

function AddModule({ pathId, nextSort }: { pathId: string; nextSort: number }) {
  const save = useSaveModule();
  const [title, setTitle] = useState('');
  const [days, setDays] = useState('7');
  const [error, setError] = useState<string | null>(null);
  const add = async () => {
    setError(null);
    const d = Number(days);
    if (title.trim().length < 2) return setError('Give the module a name.');
    if (!Number.isInteger(d) || d < 1 || d > 365) return setError('Days to finish must be a whole number from 1 to 365.');
    try {
      await save.mutateAsync({ path_id: pathId, title: title.trim(), days_to_complete: d, sort: nextSort });
      setTitle('');
      setDays('7');
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Card style={{ gap: 12 }}>
      <Body weight="semibold">Add a module</Body>
      <Field label="Module name" value={title} onChangeText={setTitle} placeholder="Handling objections" />
      <Field label="Days to finish" value={days} onChangeText={setDays} keyboard="numeric" hint="Counted from when the previous module is due." />
      <ErrorText>{error}</ErrorText>
      <Button label="Add module" variant="secondary" onPress={add} busy={save.isPending} />
    </Card>
  );
}

function People({ pathId, modules, people }: { pathId: string; modules: ModuleWithLessons[]; people: Profile[] }) {
  const assignments = useAssignments(pathId);
  const assign = useAssign();
  const unassign = useUnassign();
  const [who, setWho] = useState<string | null>(null);
  const [start, setStart] = useState(addDaysIso(0));
  const [error, setError] = useState<string | null>(null);
  const [sure, setSure] = useState<string | null>(null);
  const names = new Map(people.map((p) => [p.id, p.full_name]));
  const taken = new Set((assignments.data ?? []).map((a) => a.person_id));
  const free = people.filter((p) => !taken.has(p.id));
  const days = modules.map((m) => m.days_to_complete);

  const add = async () => {
    setError(null);
    if (!who) return setError('Pick a person.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return setError('Start date as YYYY-MM-DD, e.g. 2026-12-15.');
    try {
      await assign.mutateAsync({ path_id: pathId, person_id: who, start_date: start });
      setWho(null);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const remove = async (a: AcademyAssignment) => {
    if (sure !== a.id) return setSure(a.id);
    setSure(null);
    try {
      await unassign.mutateAsync(a.id);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Card style={{ gap: 12 }}>
      {assignments.isLoading ? <Loading /> : null}
      {(assignments.data ?? []).map((a, i) => {
        const dues = moduleDueDates(a.start_date, days);
        return (
          <Row key={a.id} first={i === 0}>
            <View style={{ flex: 1, gap: 2 }}>
              <Body weight="medium">{names.get(a.person_id) ?? 'Someone'}</Body>
              <Body muted size={13}>
                Starts {formatDate(a.start_date)}
                {dues.length ? ` · finish by ${formatDate(dues[dues.length - 1])}` : ''}
              </Body>
            </View>
            <Button
              label={sure === a.id ? 'Tap again to remove' : 'Remove'}
              size="small"
              variant={sure === a.id ? 'urgent' : 'secondary'}
              onPress={() => remove(a)}
            />
          </Row>
        );
      })}
      {assignments.data && assignments.data.length === 0 ? <Body muted size={13}>Nobody yet.</Body> : null}
      {free.length ? (
        <>
          <ChipPicker label="Assign to" options={free.map((p) => ({ value: p.id, label: p.full_name || 'No name' }))} value={who} onChange={setWho} />
          <Field label="Start date" value={start} onChangeText={setStart} placeholder="2026-12-15" autoCapitalize="none" />
          <ErrorText>{error}</ErrorText>
          <Button label="Assign path" onPress={add} busy={assign.isPending} />
        </>
      ) : (
        <ErrorText>{error}</ErrorText>
      )}
    </Card>
  );
}
