import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { HiringGate } from '@/components/hiring-gate';
import { BigNumber, Body, Button, Card, Chip, ChipPicker, Empty, ErrorText, Field, Header, Label, Loading, Notice, Screen, Segmented, Toggle } from '@/components/ui';
import { FontFamily, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { HiringL2, HiringL2Decision, HiringPosition, HiringProfileKind, HiringWalkJob, HiringWalkQuestion } from '@/lib/database.types';
import { dayText } from '@/lib/hiring/labels';
import { useApplication, useCanL2, usePosition, useSaveL2, useWalkQuestions, type L2Payload } from '@/lib/hiring/queries';
import {
  L2_DECISION_LABEL,
  TASK_KIND_LABEL,
  TASK_VERDICT_TEXT,
  WALK_BAND_TEXT,
  WALK_WEIGHTS,
  blankGroups,
  emptyJob,
  needsConsent,
  scoreTask,
  scoreWalk,
  walkLabel,
} from '@/lib/hiring/round2';

export default function Round2Screen() {
  return (
    <HiringGate title="Round 2">
      <Round2 />
    </HiringGate>
  );
}

function Round2() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const canL2 = useCanL2();
  const data = useApplication(id);
  const position = usePosition(data.data?.app.position_id);
  const questions = useWalkQuestions();

  if (!canL2) {
    return (
      <Screen nested>
        <Header eyebrow="Hiring" title="Round 2" />
        <Empty title="Not open for you" detail="Round 2 is taken by the owner, or by an interviewer the owner allows to take it (Hiring › Interviewers)." />
      </Screen>
    );
  }
  if (data.isLoading || position.isLoading || questions.isLoading) return <Loading />;
  if (!data.data || !position.data) {
    return <Screen nested><ErrorText>{data.error?.message ?? position.error?.message ?? 'Not found.'}</ErrorText></Screen>;
  }
  const { app, candidate, l2 } = data.data;
  if (l2?.status === 'done') {
    return (
      <Screen nested>
        <Header eyebrow="Round 2" title={candidate.name} />
        <Notice>Round 2 is finished. The result is on the candidate page.</Notice>
        <Button label="Open candidate" onPress={() => router.replace({ pathname: '/more/hiring/candidate', params: { id: app.id } })} />
      </Screen>
    );
  }
  return <Runner appId={app.id} name={candidate.name} pos={position.data} profile={app.profile} saved={l2} questions={questions.data ?? []} />;
}

type Section = 'task' | 'walk' | 'decide';

function Runner({ appId, name, pos, profile, saved, questions }: { appId: string; name: string; pos: HiringPosition; profile: HiringProfileKind; saved: HiringL2 | null; questions: HiringWalkQuestion[] }) {
  const save = useSaveL2();
  const kind = pos.l2_kind;
  const [section, setSection] = useState<Section>('task');
  const [consent, setConsent] = useState<'yes' | 'no' | null>(saved?.task_consent ?? null);
  const [sentAt, setSentAt] = useState<string | null>(saved?.task_sent_at ?? null);
  const [receivedAt, setReceivedAt] = useState<string | null>(saved?.task_received_at ?? null);
  const [groups, setGroups] = useState<(boolean | null)[]>(() => blankGroups(pos.l2_groups, saved?.task_groups));
  const [knockout, setKnockout] = useState(saved?.task_knockout ?? false);
  const [taskNotes, setTaskNotes] = useState(saved?.task_notes ?? '');
  const [mode, setMode] = useState<HiringProfileKind>(saved?.walk_mode ?? profile);
  const modeQs = useMemo(() => questions.filter((q) => q.mode === mode), [questions, mode]);
  const [walk, setWalk] = useState<HiringWalkJob[]>(() => (saved?.walk?.length ? saved.walk : [emptyJob(6)]));
  const [integrity, setIntegrity] = useState(saved?.integrity_ko ?? false);
  const [strengths, setStrengths] = useState(saved?.strengths ?? '');
  const [concerns, setConcerns] = useState(saved?.concerns ?? '');
  const [recommendation, setRecommendation] = useState(saved?.recommendation ?? '');
  const [decision, setDecision] = useState<HiringL2Decision | null>(null);
  const [error, setError] = useState<string | null>(null);

  const task = useMemo(() => scoreTask(groups, pos.l2_groups.length, knockout, needsConsent(kind) ? consent : null), [groups, pos.l2_groups.length, knockout, consent, kind]);
  const live = useMemo(() => scoreWalk(walk, integrity), [walk, integrity]);

  const payload: L2Payload = {
    task_consent: needsConsent(kind) ? consent : null,
    task_sent_at: sentAt,
    task_received_at: receivedAt,
    task_groups: groups,
    task_knockout: knockout,
    task_notes: taskNotes,
    walk_mode: mode,
    walk,
    integrity_ko: integrity,
    strengths,
    concerns,
    recommendation,
  };

  // Quiet autosave a few seconds after the last change, so nothing is lost if the call drops.
  const first = useRef(true);
  const key = JSON.stringify(payload);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      save.mutateAsync({ app: appId, data: payload }).catch((e: Error) => setError(e.message));
    }, 2500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const go = (s: Section) => {
    setError(null);
    save.mutateAsync({ app: appId, data: payload }).catch((e: Error) => setError(e.message));
    setSection(s);
  };

  const offerBlocked = task.verdict === 'reject' || integrity;
  const finish = async () => {
    setError(null);
    if (!decision) return setError('Choose what happens next.');
    if (decision !== 'reject' && task.verdict == null) return setError('Score every group of the task first (or mark a refusal or knockout).');
    try {
      await save.mutateAsync({ app: appId, data: payload, finish: true, decision });
      router.replace({ pathname: '/more/hiring/candidate', params: { id: appId } });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Screen nested>
      <Header eyebrow={`Round 2 · ${pos.title}`} title={name} />
      <Segmented
        options={[
          { value: 'task', label: '1 · Task' },
          { value: 'walk', label: '2 · Career walk' },
          { value: 'decide', label: '3 · Decision' },
        ]}
        value={section}
        onChange={go}
      />

      {section === 'task' ? (
        <TaskSection
          pos={pos}
          consent={consent}
          setConsent={setConsent}
          sentAt={sentAt}
          setSentAt={setSentAt}
          receivedAt={receivedAt}
          setReceivedAt={setReceivedAt}
          groups={groups}
          setGroups={setGroups}
          knockout={knockout}
          setKnockout={setKnockout}
          notes={taskNotes}
          setNotes={setTaskNotes}
        />
      ) : section === 'walk' ? (
        <WalkSection mode={mode} setMode={setMode} questions={modeQs} walk={walk} setWalk={setWalk} />
      ) : (
        <Card style={{ gap: 12 }}>
          <Label>Summary</Label>
          <Toggle label="Integrity knockout: lied, hid a job or a reason for leaving → do not hire" value={integrity} onChange={setIntegrity} />
          <Field label="Strengths" value={strengths} onChangeText={setStrengths} multiline />
          <Field label="Concerns" value={concerns} onChangeText={setConcerns} multiline />
          <Field label="Recommendation" value={recommendation} onChangeText={setRecommendation} multiline placeholder="Hire / don't hire, and why, in two lines" />
        </Card>
      )}

      <LiveScore task={task} walk={live} integrity={integrity} kind={kind} />

      {section === 'decide' ? (
        <Card style={{ gap: 12 }}>
          <Label>Decision</Label>
          {offerBlocked ? <Notice>{integrity ? 'The integrity box is ticked, so no offer can be made.' : 'The task was not passed, so no offer can be made.'}</Notice> : null}
          {!offerBlocked && live.band === 'C' ? <Notice>The career walk reads C. The rule is: do not hire a C.</Notice> : null}
          <ChipPicker
            options={(['offer', 'hold', 'reject'] as HiringL2Decision[])
              .filter((d) => d !== 'offer' || !offerBlocked)
              .map((d) => ({ value: d, label: L2_DECISION_LABEL[d] }))}
            value={decision}
            onChange={setDecision}
          />
          <Button label="Finish round 2" onPress={finish} busy={save.isPending} />
        </Card>
      ) : (
        <Button label={section === 'task' ? 'Next: career walk ›' : 'Next: decision ›'} onPress={() => go(section === 'task' ? 'walk' : 'decide')} />
      )}

      <ErrorText>{error}</ErrorText>
      <Body muted size={12} style={{ textAlign: 'center' }}>{save.isPending ? 'Saving…' : 'Saved as you go. You can leave and continue later.'}</Body>
    </Screen>
  );
}

function YesNo({ value, onChange, yes = 'Yes', no = 'No' }: { value: boolean | null; onChange: (v: boolean) => void; yes?: string; no?: string }) {
  const c = useTheme();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 8 }}>
      {[true, false].map((v) => {
        const on = value === v;
        const bg = on ? (v ? c.primary : c.attention) : c.card;
        return (
          <Pressable
            key={String(v)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(v)}
            style={{ flex: 1, height: 44, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center', borderColor: on ? bg : c.line, backgroundColor: bg }}>
            <Text style={{ fontFamily: FontFamily.sansSemiBold, fontSize: 15, color: on ? c.onPrimary : c.text }}>{v ? `✓ ${yes}` : `✕ ${no}`}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const when = (iso: string) => `${dayText(iso)}, ${new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`;

function TaskSection(p: {
  pos: HiringPosition;
  consent: 'yes' | 'no' | null;
  setConsent: (v: 'yes' | 'no') => void;
  sentAt: string | null;
  setSentAt: (v: string | null) => void;
  receivedAt: string | null;
  setReceivedAt: (v: string | null) => void;
  groups: (boolean | null)[];
  setGroups: (f: (g: (boolean | null)[]) => (boolean | null)[]) => void;
  knockout: boolean;
  setKnockout: (v: boolean) => void;
  notes: string;
  setNotes: (v: string) => void;
}) {
  const c = useTheme();
  const kind = p.pos.l2_kind;
  const due = p.sentAt ? new Date(new Date(p.sentAt).getTime() + 24 * 3600_000).toISOString() : null;
  const late = due && p.receivedAt && p.receivedAt > due;
  const knockouts = p.pos.l2_groups.map((g) => g.knockout).filter(Boolean) as string[];
  return (
    <>
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Label>The task</Label>
          <Chip tone="neutral">{TASK_KIND_LABEL[kind]}</Chip>
        </View>
        <Body>{p.pos.l2_brief || 'Add the round 2 brief in the hiring bible (Positions › Edit).'}</Body>
        {needsConsent(kind) ? (
          <View style={{ gap: 10 }}>
            <Body size={14} weight="medium">Ask first: “Are you willing to do a short task and send it back within 24 hours?”</Body>
            <YesNo value={p.consent == null ? null : p.consent === 'yes'} onChange={(v) => p.setConsent(v ? 'yes' : 'no')} yes="Agreed" no="Refused" />
            {p.consent === 'no' ? <Notice>Refusing the task means the candidate cannot go forward.</Notice> : null}
            {p.consent === 'yes' ? (
              <View style={{ gap: 8 }}>
                {p.sentAt ? (
                  <Body size={14}>{`Sent ${when(p.sentAt)} · due back by ${when(due!)}`}</Body>
                ) : (
                  <Button size="small" variant="secondary" label="Mark task sent now" onPress={() => p.setSentAt(new Date().toISOString())} />
                )}
                {p.sentAt && !p.receivedAt ? <Button size="small" variant="secondary" label="Mark received now" onPress={() => p.setReceivedAt(new Date().toISOString())} /> : null}
                {p.receivedAt ? <Body size={14} style={late ? { color: c.attentionText } : undefined}>{`Received ${when(p.receivedAt)}${late ? ' · after the 24 hours' : ' · on time'}`}</Body> : null}
              </View>
            ) : null}
          </View>
        ) : (
          <Body muted size={13}>Run the role play live on the call. You play the customer; score each group as soon as it ends.</Body>
        )}
      </Card>

      {p.pos.l2_groups.length ? (
        p.pos.l2_groups.map((g, i) => (
          <Card key={g.title} style={{ gap: 8 }}>
            <Label>{`Group ${i + 1} of ${p.pos.l2_groups.length}`}</Label>
            <Text style={{ fontFamily: FontFamily.serif, fontSize: 19, lineHeight: 26, color: c.text }}>{g.title}</Text>
            {g.checks.map((t) => <Body key={t} size={14} muted>{`• ${t}`}</Body>)}
            {g.knockout ? <Chip tone="attention">{`Knockout: ${g.knockout}`}</Chip> : null}
            <YesNo value={p.groups[i] ?? null} onChange={(v) => p.setGroups((gs) => gs.map((x, j) => (j === i ? v : x)))} yes="Passed" no="Not passed" />
          </Card>
        ))
      ) : (
        <Notice>This position has no round 2 groups yet. Add them in the hiring bible.</Notice>
      )}

      <Card style={{ gap: 10 }}>
        {knockouts.length ? <Toggle label={`${knockouts.join(' · ')} → reject`} value={p.knockout} onChange={p.setKnockout} /> : null}
        <Field label="Notes on the task" value={p.notes} onChangeText={p.setNotes} multiline />
      </Card>
    </>
  );
}

function Scale({ value, max, onChange, label }: { value: number | null; max: number; onChange: (v: number) => void; label: string }) {
  const c = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Body size={13} weight="medium">{label}</Body>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 4 }}>
        {Array.from({ length: max }, (_, i) => i + 1).map((v) => {
          const on = value === v;
          return (
            <Pressable
              key={v}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${label} ${v}`}
              onPress={() => onChange(v)}
              style={{ flex: 1, height: 36, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.primary : c.neutralSoft }}>
              <Text style={{ fontFamily: FontFamily.sansMedium, fontSize: 13, color: on ? c.onPrimary : c.neutralText }}>{v}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function WalkSection({ mode, setMode, questions, walk, setWalk }: { mode: HiringProfileKind; setMode: (m: HiringProfileKind) => void; questions: HiringWalkQuestion[]; walk: HiringWalkJob[]; setWalk: (f: (w: HiringWalkJob[]) => HiringWalkJob[]) => void }) {
  const c = useTheme();
  const word = walkLabel(mode);
  const edit = (i: number, patch: Partial<HiringWalkJob>) => setWalk((w) => w.map((j, k) => (k === i ? { ...j, ...patch } : j)));
  return (
    <>
      <Card style={{ gap: 10 }}>
        <Segmented
          label="Career walk for"
          options={[
            { value: 'experienced', label: 'Experienced' },
            { value: 'fresher', label: 'Fresher' },
          ]}
          value={mode}
          onChange={setMode}
        />
        <Body muted size={13}>
          {mode === 'experienced'
            ? 'Walk through every job from the first to now. Ask the same questions for each one, and write the boss’s name: they will be called.'
            : 'Walk through school, college, projects and part-time work. Ask the same questions for each chapter.'}
        </Body>
      </Card>

      {walk.map((j, i) => (
        <Card key={i} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Label>{`${word} ${i + 1}`}</Label>
            {walk.length > 1 ? (
              <Pressable accessibilityRole="button" onPress={() => setWalk((w) => w.filter((_, k) => k !== i))}>
                <Body size={13} style={{ color: c.attentionText }}>Remove</Body>
              </Pressable>
            ) : null}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 2 }}><Field label={mode === 'fresher' ? 'School / college / project' : 'Company and role'} value={j.company} onChangeText={(t) => edit(i, { company: t })} /></View>
            <View style={{ flex: 1 }}><Field label="Years" value={j.years} onChangeText={(t) => edit(i, { years: t })} placeholder="2021–23" /></View>
          </View>
          {questions.map((q, k) => (
            <Field
              key={q.sort}
              label={`${k + 1}. ${q.prompt}`}
              value={j.answers[k] ?? ''}
              onChangeText={(t) => edit(i, { answers: Array.from({ length: Math.max(questions.length, j.answers.length) }, (_, n) => (n === k ? t : j.answers[n] ?? '')) })}
              multiline
            />
          ))}
          <Scale label={mode === 'fresher' ? 'Rating a teacher or mentor would give (1–10)' : 'Rating the boss would give (1–10)'} max={10} value={j.boss} onChange={(v) => edit(i, { boss: v })} />
          <View style={{ gap: 6 }}>
            <Body size={13} weight="medium">How they did in this role</Body>
            <ChipPicker
              options={[
                { value: 'A', label: 'A · top 10%' },
                { value: 'B', label: 'B · solid' },
                { value: 'C', label: 'C · weak' },
              ]}
              value={j.role}
              onChange={(v) => edit(i, { role: v })}
            />
          </View>
          <Scale label="Will · drive, ownership (1–5)" max={5} value={j.will || null} onChange={(v) => edit(i, { will: v })} />
          <Scale label="Values · honesty, respect (1–5)" max={5} value={j.values || null} onChange={(v) => edit(i, { values: v })} />
          <Scale label="Results · numbers, proof (1–5)" max={5} value={j.results || null} onChange={(v) => edit(i, { results: v })} />
        </Card>
      ))}
      <Button variant="secondary" label={`+ Add ${word.toLowerCase()}`} onPress={() => setWalk((w) => [...w, emptyJob(questions.length || 6)])} />
    </>
  );
}

function LiveScore({ task, walk, integrity, kind }: { task: ReturnType<typeof scoreTask>; walk: ReturnType<typeof scoreWalk>; integrity: boolean; kind: HiringPosition['l2_kind'] }) {
  const c = useTheme();
  const pct = (v: number | null) => (v != null ? `${Math.round(v)}%` : '—');
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Label>{`Task · ${task.passed} of ${task.total} passed`}</Label>
        {task.verdict ? <Chip tone={task.verdict === 'proceed' ? 'calm' : task.verdict === 'hold' ? 'neutral' : 'attention'}>{task.why ?? TASK_VERDICT_TEXT[task.verdict]}</Chip> : <Chip tone="neutral">{`${task.answered}/${task.total} scored`}</Chip>}
      </View>
      <View style={{ height: 1, backgroundColor: c.line }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Label>Career walk</Label>
        <BigNumber tone={walk.band === 'C' ? 'attention' : undefined}>{walk.weighted != null ? Math.round(walk.weighted) : '—'}</BigNumber>
      </View>
      <Body size={13} weight="medium">
        {integrity ? 'Integrity knockout → C · do not hire' : walk.band ? `${WALK_BAND_TEXT[walk.band]}${walk.bossForcedC ? ' (boss ratings below 6)' : ''}` : 'Score Will, Values and Results for a job to see the total.'}
      </Body>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['will', 'values', 'results'] as const).map((k) => (
          <View key={k} style={{ flex: 1 }}>
            <Body muted size={11}>{`${k[0].toUpperCase()}${k.slice(1)} ${Math.round(WALK_WEIGHTS[k] * 100)}%`}</Body>
            <Body weight="semibold" size={15}>{pct(walk[k])}</Body>
          </View>
        ))}
      </View>
      <Body muted size={12} style={{ paddingTop: Spacing.half }}>{`Roles: ${walk.a} A · ${walk.b} B · ${walk.c} C · boss average ${walk.boss ?? '—'}`}</Body>
    </Card>
  );
}
