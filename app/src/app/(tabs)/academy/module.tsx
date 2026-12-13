import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Body, Button, Card, ErrorText, Field, Header, Label, Loading, Notice, Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useDeleteModule, useModule, useSaveModule } from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';
import type { AcademyModule, AcademyRetryRule } from '@/lib/database.types';

type NumKey =
  | 'days_to_complete'
  | 'watch_required_pct'
  | 'check_questions'
  | 'check_pass'
  | 'test_questions'
  | 'pass_mark'
  | 'weight_attitude'
  | 'weight_skill'
  | 'weight_knowledge'
  | 'max_attempts'
  | 'cooldown_hours'
  | 'time_limit_min'
  | 'silver_min'
  | 'gold_min'
  | 'diamond_min';

const LIMITS: Record<NumKey, [number, number, string]> = {
  days_to_complete: [1, 365, 'Days to finish'],
  watch_required_pct: [50, 100, 'Share of each video to watch'],
  check_questions: [1, 20, 'Questions after each video'],
  check_pass: [1, 20, 'Right answers to pass a video check'],
  test_questions: [5, 50, 'Questions in the module test'],
  pass_mark: [1, 100, 'Pass mark'],
  weight_attitude: [0, 100, 'Attitude'],
  weight_skill: [0, 100, 'Skill'],
  weight_knowledge: [0, 100, 'Knowledge'],
  max_attempts: [1, 10, 'Attempts allowed'],
  cooldown_hours: [0, 720, 'Wait between attempts'],
  time_limit_min: [5, 180, 'Time limit'],
  silver_min: [1, 100, 'Silver from'],
  gold_min: [1, 100, 'Gold from'],
  diamond_min: [1, 100, 'Diamond from'],
};

export default function ModuleEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isOwner } = useAuth();
  const mod = useModule(id);
  if (!isOwner) return <Screen nested><ErrorText>Only the owner can edit modules.</ErrorText></Screen>;
  if (mod.isLoading) return <Screen nested><Loading /></Screen>;
  if (mod.error || !mod.data) return <Screen nested><ErrorText>{mod.error ? (mod.error as Error).message : 'Module not found.'}</ErrorText></Screen>;
  return <Editor key={mod.data.updated_at} m={mod.data} />;
}

function Editor({ m }: { m: AcademyModule }) {
  const save = useSaveModule();
  const del = useDeleteModule();
  const [title, setTitle] = useState(m.title);
  const [description, setDescription] = useState(m.description);
  const [retry, setRetry] = useState<AcademyRetryRule>(m.retry_rule);
  const [nums, setNums] = useState<Record<NumKey, string>>(
    () => Object.fromEntries((Object.keys(LIMITS) as NumKey[]).map((k) => [k, String(m[k])])) as Record<NumKey, string>,
  );
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [sure, setSure] = useState(false);

  const set = (k: NumKey) => (t: string) => setNums((n) => ({ ...n, [k]: t.replace(/[^0-9]/g, '') }));
  const num = (k: NumKey, hint?: string, suffix?: string) => (
    <View style={styles.cell}>
      <Field label={LIMITS[k][2] + (suffix ? ` (${suffix})` : '')} value={nums[k]} onChangeText={set(k)} keyboard="numeric" hint={hint} />
    </View>
  );

  const submit = async () => {
    setError(null);
    setSaved(false);
    if (title.trim().length < 2) return setError('The module needs a name.');
    const v = {} as Record<NumKey, number>;
    for (const k of Object.keys(LIMITS) as NumKey[]) {
      const [lo, hi, label] = LIMITS[k];
      const n = Number(nums[k]);
      if (nums[k] === '' || !Number.isInteger(n) || n < lo || n > hi) return setError(`${label}: a whole number from ${lo} to ${hi}.`);
      v[k] = n;
    }
    if (v.weight_attitude + v.weight_skill + v.weight_knowledge !== 100) return setError('Attitude, Skill and Knowledge must add up to 100.');
    if (v.check_pass > v.check_questions) return setError('Right answers to pass cannot be more than the questions asked.');
    if (!(v.silver_min < v.gold_min && v.gold_min < v.diamond_min)) return setError('Badges must go up: Silver below Gold below Diamond.');
    try {
      await save.mutateAsync({ id: m.id, title: title.trim(), description: description.trim(), retry_rule: retry, ...v });
      setSaved(true);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const remove = async () => {
    if (!sure) return setSure(true);
    try {
      await del.mutateAsync(m.id);
      router.back();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Screen nested>
      <Stack.Screen options={{ title: m.title }} />
      <Header eyebrow="Studio · module" title={m.title} />

      <Card style={{ gap: 12 }}>
        <Field label="Module name" value={title} onChangeText={setTitle} />
        <Field label="What it covers" value={description} onChangeText={setDescription} multiline />
        <View style={styles.grid}>
          {num('days_to_complete', 'After the previous module’s due date.', 'days')}
          {num('watch_required_pct', 'A video counts as watched at this share.', '%')}
        </View>
      </Card>

      <Label style={styles.section}>Test rules</Label>
      <Notice>These rules apply to the next check or test anyone starts. Results already given stay as they are.</Notice>
      <Card style={{ gap: 12 }}>
        <Body weight="semibold">After each video</Body>
        <View style={styles.grid}>
          {num('check_questions')}
          {num('check_pass')}
        </View>
        <Body weight="semibold" style={{ marginTop: Spacing.two }}>Module test (out of 100)</Body>
        <View style={styles.grid}>
          {num('test_questions')}
          {num('pass_mark', undefined, 'of 100')}
          {num('max_attempts')}
          {num('cooldown_hours', undefined, 'hours')}
          {num('time_limit_min', undefined, 'minutes')}
        </View>
        <Body weight="semibold" style={{ marginTop: Spacing.two }}>ASK mix (adds up to 100)</Body>
        <View style={styles.grid}>
          {num('weight_attitude', 'Right attitude in real situations.')}
          {num('weight_skill', 'Doing the job well.')}
          {num('weight_knowledge', 'Facts from the videos.')}
        </View>
        <Segmented
          label="If not passed, before the next attempt"
          options={[
            { value: 'missed_parts', label: 'Rewatch missed parts' },
            { value: 'module', label: 'Rewatch module' },
          ]}
          value={retry}
          onChange={setRetry}
        />
        <Body weight="semibold" style={{ marginTop: Spacing.two }}>Badges by score</Body>
        <View style={styles.grid}>
          {num('silver_min')}
          {num('gold_min')}
          {num('diamond_min')}
        </View>
      </Card>

      <ErrorText>{error}</ErrorText>
      {saved ? <Notice>Saved.</Notice> : null}
      <Button label="Save module" onPress={submit} busy={save.isPending} />
      <Button
        label={sure ? 'Tap again: delete this module, its videos and progress' : 'Delete module'}
        variant={sure ? 'urgent' : 'secondary'}
        size="small"
        onPress={remove}
        busy={del.isPending}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cell: { flexGrow: 1, flexBasis: 200 },
  section: { marginTop: Spacing.two, marginLeft: Spacing.one },
});
