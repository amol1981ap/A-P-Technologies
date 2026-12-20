import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { HiringGate } from '@/components/hiring-gate';
import { Body, Button, Card, Chip, ChipPicker, ErrorText, Field, Header, Label, Loading, Notice, Screen, Segmented, Toggle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { HiringArea, HiringKnockout, HiringQuestion } from '@/lib/database.types';
import { usePosition, useQuestion, useQuestions, useReferenceText, useSaveQuestion } from '@/lib/hiring/queries';
import { AREAS, AREA_LABEL } from '@/lib/hiring/scoring';

export default function QuestionEditScreen() {
  return (
    <HiringGate title="Question" ownerOnly>
      <Loader />
    </HiringGate>
  );
}

function Loader() {
  const params = useLocalSearchParams<{ id?: string; position?: string }>();
  const question = useQuestion(params.id);
  if (params.id && question.isLoading) return <Loading />;
  if (params.id && !question.data) return <Screen nested><ErrorText>{question.error?.message ?? 'Question not found.'}</ErrorText></Screen>;
  const positionId = question.data ? question.data.position_id : (params.position ?? null);
  return <Editor key={params.id ?? 'new'} q={question.data ?? null} positionId={positionId} />;
}

const lines = (t: string) => t.split('\n').map((s) => s.trim()).filter(Boolean);

type Sample = { role: string; code?: string; title?: string; prompt: string };

function Editor({ q, positionId }: { q: HiringQuestion | null; positionId: string | null }) {
  const position = usePosition(positionId ?? undefined);
  const siblings = useQuestions(positionId ?? undefined, true);
  const samples = useReferenceText('samples/questions.json');
  const save = useSaveQuestion();

  const nextCode = useMemo(() => {
    const used = (siblings.data ?? []).filter((s) => s.position_id === positionId).map((s) => Number(s.code.replace(/^\D+/, '')) || 0);
    return `S${Math.max(0, ...used) + 1}`;
  }, [siblings.data, positionId]);

  const [code, setCode] = useState(q?.code ?? '');
  const [area, setArea] = useState<HiringArea>(q?.area ?? 'skills');
  const [title, setTitle] = useState(q?.title ?? '');
  const [prompt, setPrompt] = useState(q?.prompt ?? '');
  const [why, setWhy] = useState(q?.why ?? '');
  const [ideal, setIdeal] = useState((q?.ideal ?? []).join('\n'));
  const [red, setRed] = useState((q?.red_flags ?? []).join('\n'));
  const [seconds, setSeconds] = useState(String(q?.seconds ?? 90));
  const [knockout, setKnockout] = useState<HiringKnockout>(q?.knockout ?? 'none');
  const [koLabel, setKoLabel] = useState(q?.knockout_label ?? '');
  const [active, setActive] = useState(q?.active ?? true);
  const [error, setError] = useState<string | null>(null);

  const sampleList = useMemo<Sample[]>(() => {
    try {
      const parsed = JSON.parse(samples.data ?? '[]');
      return Array.isArray(parsed) ? parsed.filter((s): s is Sample => typeof s?.prompt === 'string' && typeof s?.role === 'string') : [];
    } catch {
      return [];
    }
  }, [samples.data]);
  const roles = useMemo(() => [...new Set(sampleList.map((s) => s.role))], [sampleList]);
  const [role, setRole] = useState<string | null>(null);
  const shownRole = role ?? roles[0] ?? null;

  const submit = () => {
    setError(null);
    const c = (code.trim() || nextCode).toUpperCase();
    if (!/^[A-Z][A-Z0-9]{0,5}$/.test(c)) return setError('The code is a letter and a number, like S9.');
    if (title.trim().length < 2) return setError('Give the question a short title.');
    if (prompt.trim().length < 5) return setError('Write the question.');
    if (knockout === 'checkbox' && !koLabel.trim()) return setError('Write what the knockout box says.');
    const secs = Math.min(900, Math.max(15, Math.round(Number(seconds) || 90)));
    const patch: Partial<HiringQuestion> = {
      code: c,
      area,
      title: title.trim(),
      prompt: prompt.trim(),
      why: why.trim(),
      ideal: lines(ideal),
      red_flags: lines(red),
      seconds: secs,
      knockout,
      knockout_label: knockout === 'checkbox' ? koLabel.trim() : '',
      active,
      ...(q ? {} : { position_id: positionId, sort: (siblings.data ?? []).filter((s) => s.position_id === positionId).length + 1 }),
    };
    save.mutate({ id: q?.id, patch }, { onSuccess: () => router.back(), onError: (e) => setError(e.message) });
  };

  const universal = q ? !q.position_id : !positionId;

  return (
    <Screen nested>
      <Header eyebrow={universal ? 'Universal question' : (position.data?.title ?? 'Position')} title={q ? `${q.code} · ${q.title}` : 'New skills question'} />
      {universal ? <Notice>This question is asked for every position. A change here changes every bible.</Notice> : null}

      <Card style={{ gap: 14 }}>
        <Field label="Code" value={code} onChangeText={setCode} autoCapitalize="characters" placeholder={nextCode} />
        <Segmented label="Area" options={AREAS.map((a) => ({ value: a, label: AREA_LABEL[a] }))} value={area} onChange={setArea} />
        <Field label="Short title" value={title} onChangeText={setTitle} />
        <Field label="The question" value={prompt} onChangeText={setPrompt} multiline />
        <Field label="Why we ask (shown to the interviewer)" value={why} onChangeText={setWhy} multiline />
        <Field label="Ideal answer points (one per line)" value={ideal} onChangeText={setIdeal} multiline />
        <Field label="Red flags (one per line)" value={red} onChangeText={setRed} multiline />
        <Field label="Time (seconds)" value={seconds} onChangeText={setSeconds} keyboard="numeric" />
        <Segmented
          label="Knockout"
          options={[
            { value: 'none', label: 'None' },
            { value: 'score_one', label: 'Score of 1' },
            { value: 'checkbox', label: 'Tick box' },
          ]}
          value={knockout}
          onChange={setKnockout}
        />
        {knockout === 'checkbox' ? <Field label="Knockout box says" value={koLabel} onChangeText={setKoLabel} placeholder="e.g. Offered a discount" /> : null}
        <Toggle label="Ask this question" value={active} onChange={setActive} />
      </Card>

      <ErrorText>{error}</ErrorText>
      <Button label="Save question" onPress={submit} busy={save.isPending} />

      {sampleList.length ? (
        <>
          <Label style={{ marginTop: Spacing.three }}>Samples from the kit</Label>
          <Body muted size={13}>Tap a sample to copy it into the question, then rewrite it for our work.</Body>
          <ChipPicker options={roles.map((r) => ({ value: r, label: r }))} value={shownRole} onChange={setRole} />
          <Card style={{ gap: 8 }}>
            {sampleList.filter((s) => s.role === shownRole).map((s, i) => (
              <SampleRow key={`${s.code ?? i}-${i}`} s={s} onPick={() => setPrompt(s.prompt)} />
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

function SampleRow({ s, onPick }: { s: Sample; onPick: () => void }) {
  const c = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPick} style={({ pressed }) => ({ padding: Spacing.two, borderRadius: 12, backgroundColor: pressed ? c.neutralSoft : 'transparent', gap: 4 })}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {s.code ? <Chip tone="neutral">{s.code}</Chip> : null}
        {s.title ? <Body weight="medium" size={13}>{s.title}</Body> : null}
      </View>
      <Body size={14}>{s.prompt}</Body>
    </Pressable>
  );
}
