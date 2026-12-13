/**
 * Studio › questions for one video. AI drafts land here as "to review"; only approved questions
 * are ever asked. The owner can approve, edit, reject, draft more, or write their own.
 */
import { useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, Chip, Empty, ErrorText, Field, Header, Label, Loading, Notice, Screen, Segmented, TextLink } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ASK_LABEL, ASK_ORDER, clock, parseClock, span } from '@/lib/academy';
import {
  draftQuestions,
  useDeleteQuestion,
  useLesson,
  useQuestionBank,
  useSaveQuestion,
  useSetQuestionStatus,
  useTranscript,
  type BankQuestion,
} from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';
import type { AcademyAsk, AcademyQuestionStatus } from '@/lib/database.types';

type Filter = AcademyQuestionStatus;

export default function QuestionsScreen() {
  const { lesson: lessonId } = useLocalSearchParams<{ lesson: string }>();
  const { isOwner } = useAuth();
  const qc = useQueryClient();
  const lq = useLesson(lessonId);
  const bank = useQuestionBank(lessonId);
  const tr = useTranscript(lessonId);
  const setStatus = useSetQuestionStatus();
  const [filter, setFilter] = useState<Filter>('draft');
  const [count, setCount] = useState<'5' | '10' | '15'>('10');
  const [lang, setLang] = useState<'en' | 'hi' | 'mr'>('en');
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  const all = useMemo(() => bank.data ?? [], [bank.data]);
  const by = (s: AcademyQuestionStatus) => all.filter((q) => q.status === s);
  const approved = by('approved');
  const drafts = by('draft');
  const shown = by(filter);

  if (!isOwner) return <Screen nested><ErrorText>Only the owner or the path manager can review questions.</ErrorText></Screen>;
  if (lq.isLoading || bank.isLoading) return <Screen nested><Loading /></Screen>;
  if (lq.error || !lq.data) return <Screen nested><ErrorText>{lq.error ? (lq.error as Error).message : 'Video not found.'}</ErrorText></Screen>;

  const { lesson, tree } = lq.data;
  const mod = tree.modules.find((m) => m.id === lesson.module_id);
  const hasTranscript = !!tr.data && tr.data.segments.length > 0;
  const duration = lesson.duration_seconds;

  const draft = async () => {
    setError(null);
    setNote(null);
    setBusy('Claude is reading the transcript and writing questions… about a minute.');
    try {
      const res = await draftQuestions(lesson.id, Number(count), lang);
      setNote(
        res.saved
          ? `${res.saved} new questions are waiting for your review below.${res.skipped ? ` ${res.skipped} could not be saved.` : ''}`
          : 'No new questions came back. Try again, or write one yourself.',
      );
      setFilter('draft');
      await qc.invalidateQueries({ queryKey: ['academy'] });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const mixCount = (list: BankQuestion[]) => ASK_ORDER.map((a) => `${ASK_LABEL[a].letter} ${list.filter((q) => q.ask === a).length}`).join(' · ');

  return (
    <Screen nested>
      <Stack.Screen options={{ title: 'Questions' }} />
      <Header eyebrow={`Studio · ${mod?.title ?? 'module'}`} title={lesson.title} />

      <Card style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Body weight="semibold" style={{ flex: 1 }}>
            {approved.length} approved · {drafts.length} to review
          </Body>
          {approved.length >= (mod?.check_questions ?? 5) ? <Chip>Check ready</Chip> : <Chip tone="neutral">Check needs {mod?.check_questions ?? 5}</Chip>}
        </View>
        <Body muted size={13}>
          Approved: {mixCount(approved)}. The module test mixes Attitude {mod?.weight_attitude ?? 20} · Skill {mod?.weight_skill ?? 30} · Knowledge {mod?.weight_knowledge ?? 50}.
          Each check draws {mod?.check_questions ?? 5} at random, so 10–15 approved per video keeps answers from being shared.
        </Body>
      </Card>

      <Card style={{ gap: 12 }}>
        <Label>Draft with AI</Label>
        {hasTranscript ? (
          <>
            <Segmented
              label="How many"
              options={[
                { value: '5', label: '5' },
                { value: '10', label: '10' },
                { value: '15', label: '15' },
              ]}
              value={count}
              onChange={setCount}
            />
            <Segmented
              label="Write them in"
              options={[
                { value: 'en', label: 'English' },
                { value: 'mr', label: 'मराठी' },
                { value: 'hi', label: 'हिंदी' },
              ]}
              value={lang}
              onChange={setLang}
            />
            <Button label={`Draft ${count} questions`} onPress={draft} busy={!!busy} />
            <Body muted size={13}>Claude writes Attitude, Skill and Knowledge questions only from what the video says. Nothing reaches the team until you approve it.</Body>
          </>
        ) : (
          <>
            <Body>This video has no transcript yet. Add one first; then Claude can draft questions from it.</Body>
            <Button label="Add the transcript" variant="secondary" onPress={() => router.push({ pathname: '/academy/lesson-edit', params: { id: lesson.id } })} />
          </>
        )}
      </Card>
      {busy ? <Notice>{busy}</Notice> : null}
      {note ? <Notice>{note}</Notice> : null}
      <ErrorText>{error}</ErrorText>

      {adding ? (
        <QuestionEditor lessonId={lesson.id} duration={duration} onDone={() => setAdding(false)} />
      ) : (
        <Button label="Write a question yourself" variant="secondary" onPress={() => setAdding(true)} />
      )}

      <View style={{ marginTop: Spacing.two }}>
        <Segmented
          options={[
            { value: 'draft', label: `To review (${drafts.length})` },
            { value: 'approved', label: `Approved (${approved.length})` },
            { value: 'rejected', label: `Rejected (${by('rejected').length})` },
          ]}
          value={filter}
          onChange={setFilter}
        />
      </View>

      {filter === 'draft' && drafts.length > 1 ? (
        <Button
          label={`Approve all ${drafts.length}`}
          variant="secondary"
          size="small"
          busy={setStatus.isPending}
          onPress={() => setStatus.mutate({ ids: drafts.map((q) => q.id), status: 'approved' })}
        />
      ) : null}

      {shown.length === 0 ? (
        <Empty
          title={filter === 'draft' ? 'Nothing to review' : filter === 'approved' ? 'No approved questions yet' : 'Nothing rejected'}
          detail={filter === 'draft' ? 'Draft questions with AI above, or write your own.' : undefined}
        />
      ) : (
        shown.map((q) =>
          editing === q.id ? (
            <QuestionEditor key={q.id} lessonId={lesson.id} duration={duration} question={q} onDone={() => setEditing(null)} />
          ) : (
            <QuestionCard key={q.id} q={q} onEdit={() => setEditing(q.id)} />
          ),
        )
      )}
    </Screen>
  );
}

function QuestionCard({ q, onEdit }: { q: BankQuestion; onEdit: () => void }) {
  const c = useTheme();
  const setStatus = useSetQuestionStatus();
  const del = useDeleteQuestion();
  const [sure, setSure] = useState(false);
  const act = (status: AcademyQuestionStatus) => setStatus.mutate({ ids: [q.id], status });

  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        <Chip tone={q.ask === 'knowledge' ? 'calm' : q.ask === 'skill' ? 'neutral' : 'attention'}>{ASK_LABEL[q.ask].name}</Chip>
        <Chip tone="neutral">{span(q.source_start, q.source_end)}</Chip>
        {q.origin === 'ai' ? <Chip tone="neutral">AI draft</Chip> : null}
        <Body muted size={12}>{q.difficulty}</Body>
      </View>
      <Body weight="semibold">{q.prompt}</Body>
      <View style={{ gap: 6 }}>
        {q.options.map((o) => (
          <View key={o.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <View
              style={{
                width: 22,
                height: 22,
                borderRadius: 11,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: o.points === 5 ? c.primary : o.points > 0 ? c.primarySoft : c.track,
              }}>
              <Body size={11} weight="semibold" style={{ color: o.points === 5 ? c.onPrimary : c.text }}>
                {o.points === 5 ? '✓' : o.points > 0 ? '½' : ''}
              </Body>
            </View>
            <Body size={14} style={{ flex: 1 }} weight={o.points === 5 ? 'semibold' : 'regular'}>
              {o.label}
            </Body>
            <Body muted size={12}>{o.points}</Body>
          </View>
        ))}
      </View>
      {q.explanation ? <Body muted size={13}>Why: {q.explanation}</Body> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {q.status !== 'approved' ? <Button label="Approve" size="small" onPress={() => act('approved')} busy={setStatus.isPending} /> : null}
        <Button label="Edit" size="small" variant="secondary" onPress={onEdit} />
        {q.status === 'draft' ? <Button label="Reject" size="small" variant="secondary" onPress={() => act('rejected')} /> : null}
        {q.status === 'approved' ? <Button label="Stop asking" size="small" variant="secondary" onPress={() => act('draft')} /> : null}
        {q.status === 'rejected' ? (
          <Button
            label={sure ? 'Tap again to delete' : 'Delete'}
            size="small"
            variant={sure ? 'urgent' : 'secondary'}
            onPress={() => (sure ? del.mutate(q.id) : setSure(true))}
          />
        ) : null}
      </View>
    </Card>
  );
}

type Opt = { label: string; points: number };

function QuestionEditor({ lessonId, duration, question, onDone }: { lessonId: string; duration: number | null; question?: BankQuestion; onDone: () => void }) {
  const save = useSaveQuestion();
  const [ask, setAsk] = useState<AcademyAsk>(question?.ask ?? 'knowledge');
  const [prompt, setPrompt] = useState(question?.prompt ?? '');
  const [options, setOptions] = useState<Opt[]>(
    question?.options.map((o) => ({ label: o.label, points: o.points })) ?? [
      { label: '', points: 5 },
      { label: '', points: 0 },
      { label: '', points: 0 },
    ],
  );
  const [from, setFrom] = useState(question?.source_start != null ? clock(question.source_start) : '');
  const [to, setTo] = useState(question?.source_end != null ? clock(question.source_end) : '');
  const [why, setWhy] = useState(question?.explanation ?? '');
  const [error, setError] = useState<string | null>(null);

  const setOpt = (i: number, patch: Partial<Opt>) => setOptions(options.map((o, j) => (j === i ? { ...o, ...patch } : o)));

  const submit = async (status: AcademyQuestionStatus) => {
    setError(null);
    const filled = options.filter((o) => o.label.trim());
    if (prompt.trim().length < 5) return setError('Write the question.');
    if (filled.length < 2) return setError('Give at least two choices.');
    if (filled.filter((o) => o.points === 5).length !== 1) return setError('Mark exactly one choice as the right answer (5 marks).');
    const s = from.trim() ? parseClock(from) : null;
    const e = to.trim() ? parseClock(to) : null;
    if ((from.trim() && s == null) || (to.trim() && e == null)) return setError('Times as minutes:seconds, e.g. 6:10.');
    if (s != null && e != null && e < s) return setError('The part of the video ends before it starts.');
    if (duration && s != null && s >= duration) return setError(`The video is only ${clock(duration)} long.`);
    try {
      await save.mutateAsync({
        id: question?.id,
        lesson_id: lessonId,
        ask,
        prompt: prompt.trim(),
        source_start: s,
        source_end: e,
        explanation: why.trim(),
        status,
        options: filled.map((o) => ({ label: o.label.trim(), points: ask === 'attitude' ? o.points : o.points === 5 ? 5 : 0 })),
      });
      onDone();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <Card style={{ gap: 12 }}>
      <Label>{question ? 'Edit question' : 'New question'}</Label>
      <Segmented
        label="Type"
        options={ASK_ORDER.map((a) => ({ value: a, label: ASK_LABEL[a].name }))}
        value={ask}
        onChange={setAsk}
      />
      <Body muted size={13}>{ASK_LABEL[ask].hint}.{ask === 'attitude' ? ' A weaker but acceptable choice can earn 2 marks.' : ''}</Body>
      <Field label="Question" value={prompt} onChangeText={setPrompt} multiline />
      {options.map((o, i) => (
        <View key={i} style={{ gap: 6 }}>
          <Field label={`Choice ${i + 1}`} value={o.label} onChangeText={(t) => setOpt(i, { label: t })} />
          <Segmented
            options={
              ask === 'attitude'
                ? [
                    { value: '0', label: 'Wrong · 0' },
                    { value: '2', label: 'Okay · 2' },
                    { value: '5', label: 'Best · 5' },
                  ]
                : [
                    { value: '0', label: 'Wrong' },
                    { value: '5', label: 'Right answer' },
                  ]
            }
            value={String(ask === 'attitude' ? o.points : o.points === 5 ? 5 : 0)}
            onChange={(v) => setOpt(i, { points: Number(v) })}
          />
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 18 }}>
        {options.length < 5 ? <TextLink label="Add a choice" onPress={() => setOptions([...options, { label: '', points: 0 }])} /> : null}
        {options.length > 2 ? <TextLink label="Remove the last choice" onPress={() => setOptions(options.slice(0, -1))} /> : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="From (m:ss)" value={from} onChangeText={setFrom} placeholder="6:10" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="To (m:ss)" value={to} onChangeText={setTo} placeholder="7:05" />
        </View>
      </View>
      <Body muted size={13}>The part of the video with the answer. Someone who gets it wrong rewatches this part.</Body>
      <Field label="Why the answer is right (optional)" value={why} onChangeText={setWhy} multiline />
      <ErrorText>{error}</ErrorText>
      <Button label="Save and approve" onPress={() => submit('approved')} busy={save.isPending} />
      {question?.status === 'approved' ? null : <Button label="Save as draft" variant="secondary" size="small" onPress={() => submit('draft')} />}
      <TextLink label="Cancel" onPress={onDone} />
    </Card>
  );
}
