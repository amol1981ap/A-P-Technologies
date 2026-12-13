import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { BigNumber, Body, Button, Card, Chip, Empty, ErrorText, Header, Label, LinkRow, Loading, Meter, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { ASK_LABEL, clock, hoursText, needsAttention, PACE, shortDate } from '@/lib/academy';
import { useActivity, useAcademyPaths, useMissedQuestions, useModuleTime, useMostAsked, usePersonTime, useProgress, useResetTest, useTeamDoubts } from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';
import { daysSince } from '@/lib/calc';
import type { AcademyModuleTime, AcademyPersonTime, AcademyProgressRow } from '@/lib/database.types';

export default function TrainingDashboard() {
  const { isOwner, session } = useAuth();
  const progress = useProgress();
  const doubts = useTeamDoubts(session?.user.id);
  const asked = useMostAsked();
  const personTime = usePersonTime();
  const time = useModuleTime();
  const week = useActivity(7);
  const paths = useAcademyPaths();
  const missed = useMissedQuestions();
  const wide = useWindowDimensions().width >= 760;

  const rows = useMemo(
    () => [...(progress.data ?? [])].sort((a, b) => PACE[a.status].rank - PACE[b.status].rank || a.pct - b.pct || a.full_name.localeCompare(b.full_name)),
    [progress.data],
  );
  const attention = rows.filter((r) => needsAttention(r.status));
  const onTrack = rows.filter((r) => r.status === 'on_track' || r.status === 'ahead' || r.status === 'done');
  const pathTitle = new Map((paths.data ?? []).map((p) => [p.id, p.title]));

  return (
    <Screen nested>
      <Header eyebrow="Academy" title="Training dashboard" right={isOwner ? <Button label="Studio" size="small" variant="secondary" onPress={() => router.push('/academy/studio')} /> : undefined} />

      {progress.isLoading ? <Loading /> : null}
      {progress.error ? <ErrorText>{(progress.error as Error).message}</ErrorText> : null}

      <View style={styles.tiles}>
        <Tile wide={wide} label="People learning" value={String(new Set(rows.map((r) => r.person_id)).size)} />
        <Tile wide={wide} label="On track or ahead" value={String(onTrack.length)} />
        <Tile wide={wide} label="Need attention" value={String(attention.length)} attention={attention.length > 0} />
        <Tile wide={wide} label="Hours learned this week" value={hoursText(week.data?.total)} />
        <Tile wide={wide} label="Tests passed" value={String(rows.reduce((n, r) => n + (r.tests_passed ?? 0), 0))} />
        <Tile wide={wide} label="Average test score" value={avgScore(rows)} />
      </View>

      <Card style={{ paddingVertical: Spacing.one }}>
        <LinkRow
          first
          title="Questions to answer"
          detail={
            doubts.data?.waiting.length
              ? `${doubts.data.waiting.length} waiting for a reply. The videos could not answer them.`
              : 'None waiting. Check Claude’s answers and the FAQ here.'
          }
          right={doubts.data?.waiting.length ? <Chip tone="attention">{String(doubts.data.waiting.length)}</Chip> : null}
          onPress={() => router.push('/academy/doubts')}
        />
      </Card>

      {progress.data && rows.length === 0 ? (
        <Empty title="Nobody is learning yet" detail="Open Studio, make a path with videos and assign it to your team." />
      ) : null}

      {rows.length ? (
        <>
          <Label style={styles.section}>People · who needs you first</Label>
          <Card style={{ paddingVertical: Spacing.one }}>
            {rows.map((r, i) => (
              <PersonRow key={r.assignment_id} r={r} first={i === 0} wide={wide} week={week.data?.byPerson.get(r.person_id) ?? 0} />
            ))}
          </Card>
          <Body muted size={12} style={{ marginLeft: Spacing.one }}>
            Needs help: a test is locked after all attempts, or two tests failed. Behind: 10 points below where they should be by today. Stalled: nothing watched for 3 days. Overdue: a module’s due date has passed.
          </Body>
        </>
      ) : null}

      {missed.data && missed.data.length ? (
        <>
          <Label style={styles.section}>Most-missed questions</Label>
          <Card style={{ paddingVertical: Spacing.one }}>
            {missed.data.map((m, i) => (
              <LinkRow
                key={m.question_id}
                first={i === 0}
                title={m.prompt}
                detail={`${m.lesson_title}${m.source_start != null ? ` at ${clock(m.source_start)}` : ''} · ${ASK_LABEL[m.ask].name} · wrong ${m.wrong} of ${m.asked}`}
                right={<Chip tone={m.wrong / Math.max(1, m.asked) >= 0.5 ? 'attention' : 'neutral'}>{`${Math.round((100 * m.wrong) / Math.max(1, m.asked))}%`}</Chip>}
                onPress={isOwner ? () => router.push({ pathname: '/academy/questions', params: { lesson: m.lesson_id } }) : undefined}
              />
            ))}
          </Card>
          <Body muted size={12} style={{ marginLeft: Spacing.one }}>
            When many people miss the same question, that part of the video may need explaining better, or the question may be unclear.
          </Body>
        </>
      ) : null}

      {asked.data && asked.data.length ? (
        <>
          <Label style={styles.section}>Videos that raise the most questions</Label>
          <Card style={{ paddingVertical: Spacing.one }}>
            {asked.data.slice(0, 10).map((m, i) => (
              <LinkRow
                key={m.lesson_id}
                first={i === 0}
                title={m.lesson_title}
                detail={`${m.module_title} · ${m.asked} question${m.asked === 1 ? '' : 's'}${m.not_in_videos ? ` · ${m.not_in_videos} not answered by the video` : ''}${m.waiting ? ` · ${m.waiting} waiting` : ''}`}
                right={m.not_in_videos ? <Chip tone="attention">{`${m.not_in_videos} gap${m.not_in_videos === 1 ? '' : 's'}`}</Chip> : null}
                onPress={isOwner ? () => router.push({ pathname: '/academy/lesson-edit', params: { id: m.lesson_id } }) : undefined}
              />
            ))}
          </Card>
          <Body muted size={12} style={{ marginLeft: Spacing.one }}>
            Questions asked while on each video. A gap is a question the video could not answer, or an answer that did not help — a sign the video needs a better explanation.
          </Body>
        </>
      ) : null}

      {personTime.data && personTime.data.length && time.data ? (
        <PersonTime rows={personTime.data} modules={time.data} names={new Map(rows.map((r) => [r.person_id, r.full_name]))} />
      ) : null}

      {time.data && time.data.length ? (
        <>
          <Label style={styles.section}>Time per module</Label>
          <Card style={{ paddingVertical: Spacing.one }}>
            {wide ? (
              <Row first>
                <Body muted size={12} style={{ flex: 1 }}>Module</Body>
                <Body muted size={12} style={styles.num}>Finished</Body>
                <Body muted size={12} style={styles.num}>Average</Body>
                <Body muted size={12} style={styles.num}>Middle</Body>
              </Row>
            ) : null}
            {time.data.map((m, i) =>
              wide ? (
                <Row key={m.module_id}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Body weight="medium">{m.title}</Body>
                    <Body muted size={12}>{pathTitle.get(m.path_id) ?? ''}</Body>
                  </View>
                  <Body style={styles.num}>{m.finished}</Body>
                  <Body style={styles.num}>{m.avg_hours != null ? `${m.avg_hours} h` : '—'}</Body>
                  <Body style={styles.num}>{m.median_hours != null ? `${m.median_hours} h` : '—'}</Body>
                </Row>
              ) : (
                <Row key={m.module_id} first={i === 0}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Body weight="medium">{m.title}</Body>
                    <Body muted size={13}>
                      {m.finished
                        ? `${m.finished} finished · average ${m.avg_hours} h · middle ${m.median_hours} h`
                        : 'Nobody has finished it yet'}
                    </Body>
                  </View>
                </Row>
              ),
            )}
          </Card>
          <Body muted size={12} style={{ marginLeft: Spacing.one }}>
            Real watching time of people who finished the module. When someone says a module takes too long, compare their hours with these.
          </Body>
        </>
      ) : null}
    </Screen>
  );
}

function Tile({ label, value, attention, wide }: { label: string; value: string; attention?: boolean; wide?: boolean }) {
  return (
    <Card style={[styles.tile, wide && { flexBasis: '30%' }]}>
      <Body muted size={13}>{label}</Body>
      <BigNumber tone={attention ? 'attention' : undefined}>{value}</BigNumber>
    </Card>
  );
}

function PersonRow({ r, first, wide, week }: { r: AcademyProgressRow; first: boolean; wide: boolean; week: number }) {
  const pace = PACE[r.status];
  const idle = r.last_active ? daysSince(r.last_active) : null;
  const detail = [
    r.current_module ? `Now: ${r.current_module}${r.current_module_due ? ` · due ${shortDate(r.current_module_due)}` : ''}` : r.status === 'done' ? 'All videos watched' : null,
    `${hoursText(r.learning_seconds)} learned · ${hoursText(week)} this week`,
    r.tests_passed || r.failed_tests
      ? `Tests ${r.tests_passed}/${r.modules_total} passed${r.avg_score != null ? ` · average ${r.avg_score}` : ''}${r.failed_tests ? ` · ${r.failed_tests} failed ${r.failed_tests === 1 ? 'try' : 'tries'}` : ''}`
      : null,
    idle == null ? 'Not started' : idle === 0 ? 'Active today' : `Last active ${idle} day${idle === 1 ? '' : 's'} ago`,
  ].filter(Boolean);
  return (
    <Row first={first}>
      <View style={{ flex: 1, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Body weight="semibold">{r.full_name}</Body>
          <Body muted size={13}>{r.path_title}</Body>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Meter value={r.pct / 100} marker={r.status === 'done' ? undefined : r.expected_pct / 100} tone={needsAttention(r.status) ? 'attention' : 'calm'} />
          <Body size={13} style={{ width: 92 }}>
            {r.pct}% · {r.lessons_done}/{r.lessons_total}
          </Body>
        </View>
        <Body muted size={12}>{wide ? detail.join('   ·   ') : detail.join('\n')}</Body>
        {r.locked_module_id ? <Unlock r={r} /> : null}
      </View>
      <Chip tone={pace.tone}>{pace.label}</Chip>
    </Row>
  );
}

/** Each person's hours per module next to the middle value of everyone who finished it. */
function PersonTime({ rows, modules, names }: { rows: AcademyPersonTime[]; modules: AcademyModuleTime[]; names: Map<string, string> }) {
  const mod = new Map(modules.map((m) => [m.module_id, m]));
  const people = [...new Set(rows.map((r) => r.person_id))].filter((id) => names.has(id)).sort((a, b) => names.get(a)!.localeCompare(names.get(b)!));
  if (!people.length) return null;
  return (
    <>
      <Label style={styles.section}>Time each person takes</Label>
      <Card style={{ paddingVertical: Spacing.one }}>
        {people.map((id, i) => {
          const mine = rows.filter((r) => r.person_id === id && (r.learn_seconds > 0 || r.test_seconds > 0));
          const slow = mine.filter((r) => isSlow(r, mod.get(r.module_id)));
          return (
            <Row key={id} first={i === 0}>
              <View style={{ flex: 1, gap: 4 }}>
                <Body weight="semibold">{names.get(id)}</Body>
                {mine.length === 0 ? <Body muted size={13}>No learning time yet</Body> : null}
                {mine.map((r) => {
                  const m = mod.get(r.module_id);
                  return (
                    <Body key={r.module_id} muted size={13}>
                      {`${m?.title ?? 'Module'}: ${hoursText(r.learn_seconds)} watching${r.test_seconds ? ` + ${hoursText(r.test_seconds)} tests` : ''}${m?.median_hours != null ? ` · middle ${m.median_hours} h` : ''}${r.finished ? '' : ' · not finished'}`}
                    </Body>
                  );
                })}
              </View>
              {slow.length ? <Chip tone="attention">Slower</Chip> : null}
            </Row>
          );
        })}
      </Card>
      <Body muted size={12} style={{ marginLeft: Spacing.one }}>
        Slower: a finished module took more than 1.5 times the middle value of everyone who finished it. Talk first — the video may be hard, or the person may need help.
      </Body>
    </>
  );
}

function isSlow(r: AcademyPersonTime, m: AcademyModuleTime | undefined) {
  return r.finished && m?.median_hours != null && m.finished >= 2 && r.learn_seconds / 3600 > 1.5 * m.median_hours;
}

function avgScore(rows: AcademyProgressRow[]) {
  const scored = rows.filter((r) => r.avg_score != null);
  if (!scored.length) return '—';
  return String(Math.round(scored.reduce((s, r) => s + r.avg_score!, 0) / scored.length));
}

/** A module test locked after all attempts: talk with the person, then open it again. */
function Unlock({ r }: { r: AcademyProgressRow }) {
  const reset = useResetTest();
  const [asked, setAsked] = useState(false);
  return (
    <View style={{ gap: 8, marginTop: 4 }}>
      <Body size={13}>{`${r.locked_module ?? 'A module'} test is locked after all attempts.`}</Body>
      {asked ? (
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button
            label="Yes, open the test again"
            size="small"
            busy={reset.isPending}
            onPress={() => reset.mutate({ person_id: r.person_id, module_id: r.locked_module_id!, note: 'Opened again after a talk' })}
          />
          <Button label="Not now" size="small" variant="secondary" onPress={() => setAsked(false)} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row' }}>
          <Button label="Talked with them · open test again" size="small" variant="secondary" onPress={() => setAsked(true)} />
        </View>
      )}
      {reset.error ? <ErrorText>{(reset.error as Error).message}</ErrorText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { flexGrow: 1, flexBasis: 150, gap: 4 },
  section: { marginTop: Spacing.two, marginLeft: Spacing.one },
  num: { width: 70, textAlign: 'right' },
});
