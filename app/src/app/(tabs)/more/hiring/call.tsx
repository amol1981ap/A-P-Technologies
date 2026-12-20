import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { HiringGate } from '@/components/hiring-gate';
import { BigNumber, Body, Button, Card, Chip, ChipPicker, ErrorText, Field, Header, Label, Loading, Notice, Screen, Segmented, Toggle } from '@/components/ui';
import { FontFamily, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { HiringDecision, HiringProfileKind, HiringQuestion } from '@/lib/database.types';
import { mmss } from '@/lib/hiring/labels';
import { useApplication, usePosition, useQuestions, useSaveL1 } from '@/lib/hiring/queries';
import { AREAS, AREA_LABEL, BAND_TEXT, DECISION_LABEL, WEIGHTS, scoreL1 } from '@/lib/hiring/scoring';

export default function CallScreen() {
  return (
    <HiringGate title="L1 call">
      <Call />
    </HiringGate>
  );
}

function Call() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useApplication(id);
  const position = usePosition(data.data?.app.position_id);
  const questions = useQuestions(data.data?.app.position_id);

  if (data.isLoading || position.isLoading || questions.isLoading) return <Loading />;
  if (!data.data || !position.data || !questions.data) {
    return <Screen nested><ErrorText>{data.error?.message ?? questions.error?.message ?? 'Not found.'}</ErrorText></Screen>;
  }
  const { app, candidate, l1 } = data.data;
  if (l1?.status === 'done') {
    return (
      <Screen nested>
        <Header eyebrow="L1 call" title={candidate.name} />
        <Notice>This call is finished. The result is on the candidate page.</Notice>
        <Button label="Open candidate" onPress={() => router.replace({ pathname: '/more/hiring/candidate', params: { id: app.id } })} />
      </Screen>
    );
  }
  return (
    <Runner
      appId={app.id}
      name={candidate.name}
      positionTitle={position.data.title}
      questions={questions.data}
      start={{
        scores: l1?.scores ?? {},
        notes: l1?.notes ?? {},
        knockouts: l1?.knockouts ?? [],
        summary: l1?.summary ?? '',
        profile: app.profile,
        startedAt: l1?.started_at ?? null,
      }}
    />
  );
}

type Start = {
  scores: Record<string, number>;
  notes: Record<string, string>;
  knockouts: string[];
  summary: string;
  profile: HiringProfileKind;
  startedAt: string | null;
};

function Runner({ appId, name, positionTitle, questions, start }: { appId: string; name: string; positionTitle: string; questions: HiringQuestion[]; start: Start }) {
  const save = useSaveL1();
  const [scores, setScores] = useState(start.scores);
  const [notes, setNotes] = useState(start.notes);
  const [knockouts, setKnockouts] = useState<string[]>(start.knockouts);
  const [summary, setSummary] = useState(start.summary);
  const [profile, setProfile] = useState<HiringProfileKind>(start.profile);
  const [decision, setDecision] = useState<HiringDecision | null>(null);
  const firstOpen = questions.findIndex((q) => !scores[q.id]);
  const [idx, setIdx] = useState(firstOpen < 0 ? questions.length : firstOpen);
  const [error, setError] = useState<string | null>(null);

  // Call clock and the time on this question.
  const [startMs] = useState(() => (start.startedAt ? new Date(start.startedAt).getTime() : Date.now()));
  const [qStart, setQStart] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const live = useMemo(() => scoreL1(questions, profile, scores, knockouts), [questions, profile, scores, knockouts]);

  // Save a draft quietly whenever the interviewer moves on, so nothing is lost.
  const persist = (extra?: { finish?: boolean; decision?: HiringDecision | null }) =>
    save.mutateAsync({ app: appId, scores, notes, knockouts, summary, profile, ...extra });

  const go = (to: number) => {
    setError(null);
    persist().catch((e: Error) => setError(e.message));
    const t = Date.now();
    setQStart(t);
    setNow(t);
    setIdx(Math.max(0, Math.min(questions.length, to)));
  };

  const finish = async () => {
    setError(null);
    if (!decision) return setError('Choose what happens next.');
    try {
      await persist({ finish: true, decision });
      router.replace({ pathname: '/more/hiring/candidate', params: { id: appId } });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const q = questions[idx];
  const onFinishPage = idx >= questions.length;

  return (
    <Screen nested>
      <Header eyebrow={`L1 call · ${positionTitle}`} title={name} right={<Text style={{ fontFamily: FontFamily.serif, fontSize: 24 }}>{mmss((now - startMs) / 1000)}</Text>} />

      <QuestionStrip questions={questions} scores={scores} idx={idx} onPick={go} />

      {!onFinishPage && q ? (
        <QuestionCard
          q={q}
          index={idx}
          total={questions.length}
          elapsed={(now - qStart) / 1000}
          score={scores[q.id] ?? null}
          onScore={(v) => setScores((s) => ({ ...s, [q.id]: v }))}
          note={notes[q.id] ?? ''}
          onNote={(t) => setNotes((n) => ({ ...n, [q.id]: t }))}
          knocked={knockouts.includes(q.id)}
          onKnock={(v) => setKnockouts((k) => (v ? [...new Set([...k, q.id])] : k.filter((x) => x !== q.id)))}
        />
      ) : (
        <Card style={{ gap: 14 }}>
          <Label>Wrap up</Label>
          <Notice>Now ask about pay and notice period. Never say a number first: ask what they earn now and what they expect.</Notice>
          <Segmented
            label="Candidate profile (changes the weights)"
            options={[
              { value: 'experienced', label: 'Experienced' },
              { value: 'fresher', label: 'Fresher' },
            ]}
            value={profile}
            onChange={setProfile}
          />
          <Field label="Summary for the owner" value={summary} onChangeText={setSummary} multiline placeholder="Strengths, doubts, anything to check in round 2" />
        </Card>
      )}

      <LiveScore live={live} profile={profile} />

      {onFinishPage ? (
        <Card style={{ gap: 12 }}>
          <Label>Decision</Label>
          {live.answered < live.asked ? <Notice>{`${live.asked - live.answered} question(s) still need a score. Tap them in the strip above.`}</Notice> : null}
          {live.suggested ? <Body>{`The scores suggest: ${DECISION_LABEL[live.suggested]}.`}</Body> : null}
          <ChipPicker
            options={(['proceed', 'hold', 'reject'] as HiringDecision[])
              .filter((d) => d !== 'proceed' || live.gates.length === 0)
              .map((d) => ({ value: d, label: DECISION_LABEL[d] }))}
            value={decision}
            onChange={setDecision}
          />
          <Button label="Finish call" onPress={finish} busy={save.isPending} disabled={live.answered < live.asked} />
        </Card>
      ) : null}

      <ErrorText>{error}</ErrorText>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button variant="secondary" label="‹ Previous" disabled={idx === 0} onPress={() => go(idx - 1)} /></View>
        {!onFinishPage ? (
          <View style={{ flex: 1 }}><Button label={idx === questions.length - 1 ? 'Wrap up ›' : 'Next ›'} onPress={() => go(idx + 1)} /></View>
        ) : null}
      </View>
      <Body muted size={12} style={{ textAlign: 'center' }}>{save.isPending ? 'Saving…' : 'Saved as you go. You can leave and continue later.'}</Body>
    </Screen>
  );
}

function QuestionStrip({ questions, scores, idx, onPick }: { questions: HiringQuestion[]; scores: Record<string, number>; idx: number; onPick: (i: number) => void }) {
  const c = useTheme();
  const items = [...questions.map((q) => q.code), '✓'];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {items.map((code, i) => {
        const on = i === idx;
        const done = i < questions.length && !!scores[questions[i].id];
        return (
          <Pressable
            key={`${code}-${i}`}
            accessibilityRole="button"
            accessibilityLabel={i < questions.length ? `Question ${code}` : 'Wrap up'}
            onPress={() => onPick(i)}
            style={{
              minWidth: 40,
              height: 32,
              paddingHorizontal: 8,
              borderRadius: Radius.pill,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? c.primary : done ? c.primarySoft : c.neutralSoft,
            }}>
            <Text style={{ fontFamily: FontFamily.sansMedium, fontSize: 12, color: on ? c.onPrimary : done ? c.primarySoftText : c.neutralText }}>{code}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function QuestionCard(props: {
  q: HiringQuestion;
  index: number;
  total: number;
  elapsed: number;
  score: number | null;
  onScore: (v: number) => void;
  note: string;
  onNote: (t: string) => void;
  knocked: boolean;
  onKnock: (v: boolean) => void;
}) {
  const { q } = props;
  const c = useTheme();
  const over = props.elapsed > q.seconds;
  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        <Chip tone="neutral">{AREA_LABEL[q.area]}</Chip>
        <Chip tone={q.position_id ? 'calm' : 'neutral'}>{q.position_id ? 'This position' : 'Universal'}</Chip>
        {q.knockout === 'score_one' ? <Chip tone="attention">KO if 1</Chip> : null}
        {q.knockout === 'checkbox' ? <Chip tone="attention">Has a knockout</Chip> : null}
        <View style={{ flex: 1 }} />
        <Body muted={!over} size={13} style={over ? { color: c.attentionText } : undefined}>{`${mmss(props.elapsed)} / ${mmss(q.seconds)}`}</Body>
      </View>
      <Label>{`${q.code} · ${q.title} · question ${props.index + 1} of ${props.total}`}</Label>
      <Text style={{ fontFamily: FontFamily.serif, fontSize: 20, lineHeight: 28, color: c.text }}>{q.prompt}</Text>
      {q.why ? <Body muted size={13}>{q.why}</Body> : null}

      <View style={{ gap: 4, padding: Spacing.three, borderRadius: 14, backgroundColor: c.primarySoft }}>
        <Body weight="semibold" size={13} style={{ color: c.primarySoftText }}>✓ Ideal answer</Body>
        {q.ideal.map((t) => <Body key={t} size={14} style={{ color: c.primarySoftText }}>{`• ${t}`}</Body>)}
      </View>
      <View style={{ gap: 4, padding: Spacing.three, borderRadius: 14, backgroundColor: c.attentionSoft }}>
        <Body weight="semibold" size={13} style={{ color: c.attentionText }}>⚑ Red flags</Body>
        {q.red_flags.map((t) => <Body key={t} size={14} style={{ color: c.attentionText }}>{`• ${t}`}</Body>)}
      </View>

      <Label>Score this answer</Label>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 8 }}>
        {[1, 2, 3, 4, 5].map((v) => {
          const on = props.score === v;
          return (
            <Pressable
              key={v}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`Score ${v}`}
              onPress={() => props.onScore(v)}
              style={{
                flex: 1,
                height: 48,
                borderRadius: 14,
                borderWidth: 2,
                alignItems: 'center',
                justifyContent: 'center',
                borderColor: on ? c.primary : c.line,
                backgroundColor: on ? c.primary : c.card,
              }}>
              <Text style={{ fontFamily: FontFamily.sansSemiBold, fontSize: 17, color: on ? c.onPrimary : c.text }}>{v}</Text>
            </Pressable>
          );
        })}
      </View>
      <Body muted size={12}>1 poor · 2 weak · 3 fair · 4 good · 5 excellent</Body>
      {q.knockout === 'checkbox' ? <Toggle label={`${q.knockout_label} → reject`} value={props.knocked} onChange={props.onKnock} /> : null}
      <Field label="What they said (short)" value={props.note} onChangeText={props.onNote} multiline />
    </Card>
  );
}

function LiveScore({ live, profile }: { live: ReturnType<typeof scoreL1>; profile: HiringProfileKind }) {
  const w = WEIGHTS[profile];
  return (
    <Card style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Label>{`Weighted so far · ${live.answered} of ${live.asked} scored`}</Label>
        <BigNumber tone={live.gates.length || live.band === 'C' ? 'attention' : undefined}>{live.weighted != null ? Math.round(live.weighted) : '—'}</BigNumber>
      </View>
      <Body size={13} weight="medium">{live.gates.length ? `Knockout: ${live.gates.join(' · ')}` : live.band ? BAND_TEXT[live.band] : 'Score the first answer to see the total.'}</Body>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {AREAS.map((a) => (
          <View key={a} style={{ flex: 1 }}>
            <Body muted size={11}>{`${AREA_LABEL[a]} ${Math.round(w[a] * 100)}%`}</Body>
            <Body weight="semibold" size={15}>{live[a] != null ? `${Math.round(live[a]!)}%` : '—'}</Body>
          </View>
        ))}
      </View>
    </Card>
  );
}
