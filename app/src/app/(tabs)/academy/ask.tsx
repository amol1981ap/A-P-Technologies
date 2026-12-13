import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, Chip, ChipPicker, Empty, ErrorText, Field, Header, Label, LinkRow, Loading, Notice, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { clock, whenText } from '@/lib/academy';
import { useAcademyPaths, useAsk, useDoubtSeen, useEscalateDoubt, useFaq, useMyDoubts, useMyTraining } from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';
import type { AcademyAskReply, AcademyDoubt, AcademyDoubtSource, AcademyFaq, AcademyPath } from '@/lib/database.types';
import { useTeam } from '@/lib/queries';

/** "Ask the Academy": answers come only from the path's videos, with the place to watch. */
export default function AskScreen() {
  const params = useLocalSearchParams<{ path?: string; lesson?: string }>();
  const { session, isOwner } = useAuth();
  const me = session?.user.id;
  const training = useMyTraining(me);
  const allPaths = useAcademyPaths();
  const team = useTeam();

  // Paths I may ask about: my own, plus every path for the owner and the paths I manage.
  const paths = useMemo(() => {
    const out = new Map<string, AcademyPath>();
    for (const t of training.data ?? []) out.set(t.path.id, t.path);
    for (const p of allPaths.data ?? []) if (isOwner || p.manager_id === me) out.set(p.id, p);
    return [...out.values()];
  }, [training.data, allPaths.data, isOwner, me]);

  const [chosen, setChosen] = useState<string | null>(null);
  const pathId = chosen ?? (params.path && paths.some((p) => p.id === params.path) ? params.path : paths[0]?.id ?? null);
  const path = paths.find((p) => p.id === pathId) ?? null;

  const lessonTitle = useMemo(() => {
    if (!params.lesson) return null;
    for (const t of training.data ?? []) for (const m of t.modules) for (const l of m.lessons) if (l.id === params.lesson) return l.title;
    return null;
  }, [params.lesson, training.data]);
  const lessonId = lessonTitle && params.path === pathId ? params.lesson! : null;

  const { helperName, helperIsOwner, ownerName } = useMemo(() => {
    const people = team.data ?? [];
    const manager = path?.manager_id ? people.find((p) => p.id === path.manager_id) : null;
    const owner = people.find((p) => p.role === 'owner');
    const helper = manager ?? owner;
    return {
      helperName: firstName(helper?.full_name) ?? 'your manager',
      helperIsOwner: !!helper && helper.role === 'owner',
      ownerName: firstName(owner?.full_name) ?? 'the owner',
    };
  }, [team.data, path]);
  const whoSees = helperIsOwner ? `Only you and ${helperName} see your questions.` : `Only you, ${helperName} and ${ownerName} see your questions.`;

  if (training.isLoading || allPaths.isLoading) return <Loading />;

  return (
    <Screen nested>
      <Header eyebrow="Academy" title="Ask the Academy" />
      {paths.length === 0 ? (
        <Empty title="No training path yet" detail="Questions are answered from your path’s videos. Your manager will give you a path first." />
      ) : (
        <>
          <Notice>
            {`Claude answers only from your training videos and shows where to watch. If the videos don’t cover it, your question goes to ${helperName}. ${whoSees}`}
          </Notice>
          {paths.length > 1 ? (
            <ChipPicker label="Training path" options={paths.map((p) => ({ value: p.id, label: p.title }))} value={pathId} onChange={setChosen} />
          ) : null}
          {pathId ? <AskBox key={pathId} pathId={pathId} lessonId={lessonId} lessonTitle={lessonId ? lessonTitle : null} helper={helperName} /> : null}
          {me && pathId ? <MyQuestions me={me} pathId={pathId} helper={helperName} /> : null}
          {pathId ? <FaqList pathId={pathId} /> : null}
        </>
      )}
    </Screen>
  );
}

function firstName(full: string | null | undefined) {
  return full?.trim().split(/\s+/)[0] || null;
}

function play(s: { lesson_id: string; at: number }) {
  router.push({ pathname: '/academy/lesson', params: { id: s.lesson_id, at: String(Math.max(0, Math.floor(s.at))) } });
}

function Sources({ sources }: { sources: AcademyDoubtSource[] }) {
  if (!sources.length) return null;
  return (
    <View style={{ marginTop: Spacing.one }}>
      <Label>Watch it here</Label>
      {sources.map((s, i) => (
        <LinkRow key={`${s.lesson_id}-${s.at}`} first={i === 0} title={`Play from ${clock(s.at) || '0:00'}`} detail={`${s.module} · ${s.title}`} onPress={() => play(s)} />
      ))}
    </View>
  );
}

const WAIT_TEXT: Record<NonNullable<AcademyAskReply['reason']>, string> = {
  not_in_videos: 'The videos don’t cover this yet.',
  no_transcripts: 'This path’s videos have no text to search yet.',
  unavailable: 'The Academy could not answer just now.',
};

function AskBox({ pathId, lessonId, lessonTitle, helper }: { pathId: string; lessonId: string | null; lessonTitle: string | null; helper: string }) {
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState<AcademyAskReply | null>(null);
  const [done, setDone] = useState<'helped' | 'sent' | null>(null);
  const ask = useAsk();
  const escalate = useEscalateDoubt();
  const seen = useDoubtSeen();

  const send = () => {
    setReply(null);
    setDone(null);
    ask.mutate(
      { pathId, question, lessonId },
      {
        onSuccess: (r) => {
          setReply(r);
          setQuestion('');
        },
      },
    );
  };

  return (
    <>
      <Card style={{ gap: Spacing.two }}>
        <Field
          label="Your question"
          value={question}
          onChangeText={setQuestion}
          placeholder="For example: why is GFRP not used in columns?"
          multiline
          hint={lessonTitle ? `About the video “${lessonTitle}”` : 'Hindi, Marathi or English is fine.'}
        />
        <Button label="Ask" onPress={send} busy={ask.isPending} disabled={question.trim().length < 3} />
        {ask.error ? <ErrorText>{(ask.error as Error).message}</ErrorText> : null}
      </Card>

      {reply?.status === 'answered' ? (
        <Card style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Label>Answer</Label>
            <Chip>{reply.source === 'faq' ? 'Answered before' : 'From the videos'}</Chip>
          </View>
          <Body>{reply.answer}</Body>
          <Sources sources={reply.sources} />
          {done === 'helped' ? (
            <Notice>Glad it helped.</Notice>
          ) : done === 'sent' ? (
            <Notice>{`Sent to ${helper}. The reply will show under “My questions”.`}</Notice>
          ) : (
            <View style={{ gap: Spacing.one, marginTop: Spacing.one }}>
              <Button label="That helped" variant="secondary" size="small" busy={seen.isPending} onPress={() => seen.mutate({ id: reply.id, helped: true }, { onSuccess: () => setDone('helped') })} />
              <Button
                label={`Still not clear — ask ${helper}`}
                variant="secondary"
                size="small"
                busy={escalate.isPending}
                onPress={() => escalate.mutate(reply.id, { onSuccess: () => setDone('sent') })}
              />
            </View>
          )}
          {escalate.error ? <ErrorText>{(escalate.error as Error).message}</ErrorText> : null}
        </Card>
      ) : reply ? (
        <Notice>{`${WAIT_TEXT[reply.reason ?? 'not_in_videos']} Your question has gone to ${helper}. The reply will show under “My questions”.`}</Notice>
      ) : null}
    </>
  );
}

function statusChip(d: AcademyDoubt) {
  if (d.status === 'waiting') return <Chip tone="neutral">Waiting</Chip>;
  if (d.status === 'replied' && !d.seen_at) return <Chip tone="attention">New reply</Chip>;
  return <Chip>Answered</Chip>;
}

function MyQuestions({ me, pathId, helper }: { me: string; pathId: string; helper: string }) {
  const doubts = useMyDoubts(me);
  const [open, setOpen] = useState<string | null>(null);
  const seen = useDoubtSeen();
  const escalate = useEscalateDoubt();
  const list = (doubts.data ?? []).filter((d) => d.path_id === pathId);
  if (!list.length) return null;

  const toggle = (d: AcademyDoubt) => {
    setOpen(open === d.id ? null : d.id);
    if (d.status === 'replied' && !d.seen_at) seen.mutate({ id: d.id });
  };

  return (
    <>
      <Label style={{ marginTop: Spacing.two, marginLeft: Spacing.one }}>My questions</Label>
      <Card style={{ paddingVertical: Spacing.one }}>
        {list.map((d, i) => (
          <View key={d.id}>
            <LinkRow first={i === 0} title={d.question} detail={whenText(d.created_at)} right={statusChip(d)} onPress={() => toggle(d)} />
            {open === d.id ? (
              <View style={{ paddingBottom: Spacing.two, gap: 6 }}>
                {d.answer ? (
                  <>
                    <Body muted size={13}>
                      {d.source === 'owner' || d.source === 'manager' ? 'Reply' : d.source === 'faq' ? 'Answered before' : 'From the videos'}
                    </Body>
                    <Body>{d.answer}</Body>
                    <Sources sources={d.status === 'replied' ? [] : d.sources} />
                  </>
                ) : (
                  <Body muted>{`Waiting for ${helper} to reply.`}</Body>
                )}
                {d.status === 'answered' && d.helped !== false ? (
                  <Button label={`Still not clear — ask ${helper}`} variant="secondary" size="small" busy={escalate.isPending} onPress={() => escalate.mutate(d.id)} />
                ) : null}
              </View>
            ) : null}
          </View>
        ))}
      </Card>
    </>
  );
}

function FaqList({ pathId }: { pathId: string }) {
  const faq = useFaq(pathId);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const items = faq.data ?? [];
  if (!items.length) return null;
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = words.length
    ? items.filter((f) => words.every((w) => `${f.question} ${f.answer}`.toLowerCase().includes(w)))
    : items.slice(0, 15);

  return (
    <>
      <Label style={{ marginTop: Spacing.two, marginLeft: Spacing.one }}>Answered before</Label>
      <Card style={{ gap: Spacing.one }}>
        {items.length > 5 ? <Field label="Search" value={q} onChangeText={setQ} placeholder="Type a word" /> : null}
        {shown.length === 0 ? <Body muted>Nothing matches. Ask it above.</Body> : null}
        {shown.map((f: AcademyFaq, i) => (
          <View key={f.id}>
            <LinkRow first={i === 0} title={f.question} onPress={() => setOpen(open === f.id ? null : f.id)} />
            {open === f.id ? (
              <View style={{ paddingBottom: Spacing.two, gap: 6 }}>
                <Body>{f.answer}</Body>
                {f.lesson_id ? (
                  <LinkRow first title={`Play from ${clock(f.at_seconds ?? 0) || '0:00'}`} onPress={() => play({ lesson_id: f.lesson_id!, at: f.at_seconds ?? 0 })} />
                ) : null}
              </View>
            ) : null}
          </View>
        ))}
      </Card>
    </>
  );
}
