import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, Chip, ChipPicker, Empty, ErrorText, Field, Header, Label, LinkRow, Loading, Notice, Screen, Segmented, Toggle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { clock, whenText } from '@/lib/academy';
import { useAcademyPaths, useDeleteFaq, useFaq, useReplyDoubt, useSaveFaq, useTeamDoubts } from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';
import type { AcademyDoubt, AcademyFaq } from '@/lib/database.types';
import { useTeam } from '@/lib/queries';

type Tab = 'waiting' | 'answered' | 'faq';

/** Questions the videos could not answer, Claude's answers to check, and the FAQ — for the owner and path managers. */
export default function DoubtsScreen() {
  const { session, isOwner } = useAuth();
  const me = session?.user.id;
  const paths = useAcademyPaths();
  const team = useTeam();
  const mine = useMemo(() => (paths.data ?? []).filter((p) => isOwner || p.manager_id === me), [paths.data, isOwner, me]);
  const doubts = useTeamDoubts(me, mine.length > 0);
  const [tab, setTab] = useState<Tab>('waiting');

  const names = useMemo(() => new Map((team.data ?? []).map((p) => [p.id, p.full_name])), [team.data]);
  const pathName = useMemo(() => new Map((paths.data ?? []).map((p) => [p.id, p.title])), [paths.data]);
  const who = (d: AcademyDoubt) => `${names.get(d.person_id) ?? 'Someone'} · ${pathName.get(d.path_id) ?? 'Path'} · ${whenText(d.created_at)}`;

  if (paths.isLoading || doubts.isLoading) return <Loading />;
  if (!mine.length) {
    return (
      <Screen nested>
        <Header eyebrow="Academy" title="Questions to answer" />
        <Empty title="Nothing for you here" detail="This page is for the owner and the manager of a training path." />
      </Screen>
    );
  }

  const waiting = doubts.data?.waiting ?? [];
  const recent = doubts.data?.recent ?? [];

  return (
    <Screen nested>
      <Header eyebrow="Academy" title="Questions to answer" />
      <Segmented<Tab>
        options={[
          { value: 'waiting', label: `To answer (${waiting.length})` },
          { value: 'answered', label: 'Answered' },
          { value: 'faq', label: 'FAQ' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {doubts.error ? <ErrorText>{(doubts.error as Error).message}</ErrorText> : null}

      {tab === 'waiting' ? (
        waiting.length === 0 ? (
          <Empty title="No questions waiting" detail="When the videos can’t answer someone, their question comes here." />
        ) : (
          <>
            <Notice>Your reply goes straight to the person. Save it to the FAQ and the Academy will answer the same question next time.</Notice>
            {waiting.map((d) => (
              <Card key={d.id} style={{ gap: 6 }}>
                <Body muted size={13}>{who(d)}</Body>
                <Body weight="medium">{d.question}</Body>
                {d.ai_answer ? (
                  <View style={{ gap: 4 }}>
                    <Body muted size={13}>Claude answered this, but it did not help:</Body>
                    <Body muted>{d.ai_answer}</Body>
                  </View>
                ) : (
                  <Body muted size={13}>The videos don’t cover this.</Body>
                )}
                <ReplyForm doubt={d} />
              </Card>
            ))}
          </>
        )
      ) : null}

      {tab === 'answered' ? <AnsweredList list={recent} who={who} names={names} /> : null}

      {tab === 'faq' && me ? <FaqEditor me={me} paths={mine.map((p) => ({ value: p.id, label: p.title }))} /> : null}
    </Screen>
  );
}

function ReplyForm({ doubt, initial = '', onDone }: { doubt: AcademyDoubt; initial?: string; onDone?: () => void }) {
  const [answer, setAnswer] = useState(initial);
  const [toFaq, setToFaq] = useState(!doubt.faq_id);
  const reply = useReplyDoubt();
  return (
    <View style={{ gap: Spacing.one, marginTop: Spacing.one }}>
      <Field label="Your reply" value={answer} onChangeText={setAnswer} multiline placeholder="Answer in plain words. Say which video to rewatch if it helps." />
      {!doubt.faq_id ? <Toggle label="Save to FAQ for next time" value={toFaq} onChange={setToFaq} /> : null}
      <Button
        label="Send reply"
        size="small"
        busy={reply.isPending}
        disabled={!answer.trim()}
        onPress={() => reply.mutate({ id: doubt.id, answer, toFaq }, { onSuccess: () => onDone?.() })}
      />
      {reply.error ? <ErrorText>{(reply.error as Error).message}</ErrorText> : null}
    </View>
  );
}

const SOURCE_TEXT: Record<string, string> = { ai: 'Claude, from the videos', faq: 'From the FAQ', manager: 'Manager', owner: 'Owner' };

function AnsweredList({ list, who, names }: { list: AcademyDoubt[]; who: (d: AcademyDoubt) => string; names: Map<string, string> }) {
  const [open, setOpen] = useState<string | null>(null);
  const [fixing, setFixing] = useState<string | null>(null);
  if (!list.length) return <Empty title="No answers yet" detail="Claude’s answers and your replies show here, so you can check them." />;
  return (
    <>
      <Notice>Check what Claude told people. If an answer is wrong or weak, correct it — the person sees your reply.</Notice>
      <Card style={{ paddingVertical: Spacing.one }}>
        {list.map((d, i) => (
          <View key={d.id}>
            <LinkRow
              first={i === 0}
              title={d.question}
              detail={who(d)}
              right={d.helped === true ? <Chip>Helped</Chip> : d.source === 'ai' || d.source === 'faq' ? null : <Chip tone="neutral">Replied</Chip>}
              onPress={() => setOpen(open === d.id ? null : d.id)}
            />
            {open === d.id ? (
              <View style={{ paddingBottom: Spacing.two, gap: 6 }}>
                <Body muted size={13}>
                  {d.source === 'manager' || d.source === 'owner'
                    ? `Replied by ${names.get(d.answered_by ?? '') ?? SOURCE_TEXT[d.source]}`
                    : SOURCE_TEXT[d.source ?? 'ai']}
                </Body>
                <Body>{d.answer}</Body>
                {d.sources.length ? (
                  <Body muted size={13}>{`Sources: ${d.sources.map((s) => `${s.title} at ${clock(s.at) || '0:00'}`).join(' · ')}`}</Body>
                ) : null}
                {fixing === d.id ? (
                  <ReplyForm doubt={d} initial={d.answer ?? ''} onDone={() => setFixing(null)} />
                ) : (
                  <Button label="Correct this answer" variant="secondary" size="small" onPress={() => setFixing(d.id)} />
                )}
              </View>
            ) : null}
          </View>
        ))}
      </Card>
    </>
  );
}

function FaqEditor({ me, paths }: { me: string; paths: { value: string; label: string }[] }) {
  const [pathId, setPathId] = useState(paths[0]?.value ?? null);
  const faq = useFaq(pathId);
  const [editing, setEditing] = useState<AcademyFaq | 'new' | null>(null);
  return (
    <>
      {paths.length > 1 ? <ChipPicker label="Training path" options={paths} value={pathId} onChange={setPathId} /> : null}
      {editing === 'new' && pathId ? (
        <FaqForm me={me} pathId={pathId} onDone={() => setEditing(null)} />
      ) : (
        <Button label="Add a question and answer" variant="secondary" onPress={() => setEditing('new')} />
      )}
      {faq.isLoading ? <Loading /> : null}
      {faq.data && faq.data.length === 0 ? <Empty title="No FAQ yet" detail="Replies you save to the FAQ, and ones you add here, are answered straight away next time." /> : null}
      {faq.data?.length ? (
        <>
          <Label style={{ marginTop: Spacing.two, marginLeft: Spacing.one }}>Most used first</Label>
          <Card style={{ paddingVertical: Spacing.one }}>
            {faq.data.map((f, i) =>
              editing !== 'new' && editing?.id === f.id ? (
                <View key={f.id} style={{ paddingVertical: Spacing.two }}>
                  <FaqForm me={me} pathId={f.path_id} faq={f} onDone={() => setEditing(null)} />
                </View>
              ) : (
                <LinkRow
                  key={f.id}
                  first={i === 0}
                  title={f.question}
                  detail={`${f.answer.length > 90 ? `${f.answer.slice(0, 90)}…` : f.answer}${f.uses ? ` · used ${f.uses}×` : ''}`}
                  onPress={() => setEditing(f)}
                />
              ),
            )}
          </Card>
        </>
      ) : null}
    </>
  );
}

function FaqForm({ me, pathId, faq, onDone }: { me: string; pathId: string; faq?: AcademyFaq; onDone: () => void }) {
  const [question, setQuestion] = useState(faq?.question ?? '');
  const [answer, setAnswer] = useState(faq?.answer ?? '');
  const save = useSaveFaq();
  const del = useDeleteFaq();
  const [sure, setSure] = useState(false);
  return (
    <Card style={{ gap: Spacing.one }}>
      <Field label="Question" value={question} onChangeText={setQuestion} />
      <Field label="Answer" value={answer} onChangeText={setAnswer} multiline />
      <Button
        label="Save"
        size="small"
        busy={save.isPending}
        disabled={!question.trim() || !answer.trim()}
        onPress={() => save.mutate({ id: faq?.id, path_id: pathId, question: question.trim(), answer: answer.trim(), me }, { onSuccess: onDone })}
      />
      {faq ? (
        <Button
          label={sure ? 'Yes, delete it' : 'Delete'}
          variant={sure ? 'urgent' : 'secondary'}
          size="small"
          busy={del.isPending}
          onPress={() => (sure ? del.mutate(faq.id, { onSuccess: onDone }) : setSure(true))}
        />
      ) : null}
      <Button label="Cancel" variant="secondary" size="small" onPress={onDone} />
      {save.error ? <ErrorText>{(save.error as Error).message}</ErrorText> : null}
      {del.error ? <ErrorText>{(del.error as Error).message}</ErrorText> : null}
    </Card>
  );
}
