/**
 * Studio › career levels. A person reaches a level with enough points, plus (if set) a finished
 * path and a test average. Reaching one only marks them "eligible for review" for the owner.
 */
import { Stack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, ErrorText, Field, Header, Label, Loading, Notice, Screen, TextLink, Toggle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useDeleteLevel, useLevels, useSaveLevel, type LevelFields } from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';
import type { AcademyLevel } from '@/lib/database.types';

export default function LevelsScreen() {
  const { isOwner } = useAuth();
  const levels = useLevels();
  const [adding, setAdding] = useState(false);
  if (!isOwner) return <Screen nested><ErrorText>Only the owner can change levels.</ErrorText></Screen>;
  const list = levels.data ?? [];
  const nextSort = (list[list.length - 1]?.sort ?? 0) + 1;

  return (
    <Screen nested>
      <Stack.Screen options={{ title: 'Levels' }} />
      <Header eyebrow="Studio" title="Career levels" />
      <Body muted>
        Reaching a level puts the person on your “review due” list in the Transparency Centre. Salary changes stay your decision; the app never changes pay.
      </Body>
      {levels.isLoading ? <Loading /> : null}
      {levels.error ? <ErrorText>{(levels.error as Error).message}</ErrorText> : null}
      {list.map((l, i) => (
        <LevelCard key={l.id} level={l} index={i + 1} />
      ))}
      {adding ? (
        <LevelCard level={null} index={list.length + 1} sort={nextSort} onDone={() => setAdding(false)} />
      ) : (
        <Button label="Add a level" variant="secondary" onPress={() => setAdding(true)} />
      )}
    </Screen>
  );
}

function LevelCard({ level, index, sort, onDone }: { level: AcademyLevel | null; index: number; sort?: number; onDone?: () => void }) {
  const save = useSaveLevel();
  const del = useDeleteLevel();
  const [title, setTitle] = useState(level?.title ?? '');
  const [points, setPoints] = useState(String(level?.min_points ?? ''));
  const [path, setPath] = useState(level?.needs_path ?? true);
  const [avg, setAvg] = useState(level?.min_avg != null ? String(level.min_avg) : '');
  const [saved, setSaved] = useState(false);
  const p = Number(points || 0);
  const a = avg ? Number(avg) : null;
  const valid = title.trim().length >= 2 && Number.isInteger(p) && p >= 0 && (a == null || (a >= 1 && a <= 100));
  const fields: LevelFields = { title: title.trim(), min_points: p, needs_path: path, min_avg: a, sort: level?.sort ?? sort ?? index };

  return (
    <Card style={{ gap: 10 }}>
      <Label>{level ? `Level ${index}` : 'New level'}</Label>
      <Field label="Name" value={title} onChangeText={(t) => { setTitle(t); setSaved(false); }} placeholder="e.g. Senior Executive" />
      <Field label="Points needed" value={points} onChangeText={(t) => { setPoints(t.replace(/[^\d]/g, '')); setSaved(false); }} keyboard="numeric" />
      <Toggle label="Must have finished their training path" value={path} onChange={(v) => { setPath(v); setSaved(false); }} />
      <Field
        label="Test average needed (optional)"
        value={avg}
        onChangeText={(t) => { setAvg(t.replace(/[^\d]/g, '')); setSaved(false); }}
        keyboard="numeric"
        placeholder="e.g. 80 for a Gold average"
      />
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Button
            label={level ? 'Save level' : 'Add level'}
            size="small"
            disabled={!valid}
            busy={save.isPending}
            onPress={() => save.mutate(level ? { id: level.id, ...fields } : fields, { onSuccess: () => (level ? setSaved(true) : onDone?.()) })}
          />
        </View>
        {level ? (
          <TextLink label="Delete" onPress={() => del.mutate(level.id)} />
        ) : (
          <TextLink label="Cancel" onPress={() => onDone?.()} />
        )}
      </View>
      {saved ? <Notice>Saved.</Notice> : null}
      {save.error || del.error ? <ErrorText>{((save.error ?? del.error) as Error).message}</ErrorText> : null}
      {index === 1 && p > 0 ? <Body muted size={12} style={{ marginTop: Spacing.one }}>Tip: the first level usually needs 0 points so everyone starts on it.</Body> : null}
    </Card>
  );
}
