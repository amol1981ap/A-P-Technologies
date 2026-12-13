import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BadgePill } from '@/components/academy/badge';
import { Body, Button, Card, Chip, Empty, ErrorText, Header, Label, LinkRow, Loading, Screen } from '@/components/ui';
import { FontFamily, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { clock, moduleDueDates, periodRange, shortDate, watchedPct, whenText } from '@/lib/academy';
import { useAcademyPaths, useMyDoubts, useMyTraining, useMyWatch, usePathState, useTeamDoubts, useTransparency, type ModuleWithLessons, type PathTree } from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';
import { addDaysIso, formatDate } from '@/lib/calc';
import type { AcademyAssignment, AcademyLesson, AcademyLessonState, AcademyModuleState, AcademyPathState, AcademyWatch } from '@/lib/database.types';

export default function MyTrainingScreen() {
  const { session, isOwner } = useAuth();
  const me = session?.user.id;
  const training = useMyTraining(me);
  const watch = useMyWatch(me);
  const paths = useAcademyPaths();
  const manages = !isOwner && (paths.data ?? []).some((p) => p.manager_id === me);
  const team = useTeamDoubts(me, isOwner || manages);
  const waiting = team.data?.waiting.length ?? 0;
  const doubts = useMyDoubts(me);
  const replies = (doubts.data ?? []).filter((d) => d.status === 'replied' && !d.seen_at).length;

  return (
    <Screen>
      <Header eyebrow="Academy" title="My training" />

      {isOwner || manages ? (
        <Card style={{ paddingVertical: Spacing.one }}>
          <LinkRow first title="Training dashboard" detail="Everyone’s progress, pace and hours" onPress={() => router.push('/academy/dashboard')} />
          <LinkRow
            title="Questions to answer"
            detail={waiting ? `${waiting} waiting for your reply` : 'Questions the videos could not answer, and the FAQ'}
            right={waiting ? <Chip tone="attention">{String(waiting)}</Chip> : null}
            onPress={() => router.push('/academy/doubts')}
          />
          {isOwner ? <LinkRow title="Studio" detail="Paths, modules, videos and who learns what" onPress={() => router.push('/academy/studio')} /> : null}
        </Card>
      ) : null}

      {me ? <RewardsStrip me={me} /> : null}

      {training.isLoading || watch.isLoading ? <Loading /> : null}
      {training.error ? <ErrorText>{(training.error as Error).message}</ErrorText> : null}

      {training.data && training.data.length === 0 ? (
        <Empty
          title="No training given to you yet"
          detail={isOwner ? 'Make a path in Studio and assign it to someone, yourself included.' : 'Your manager will add your training path here.'}
        />
      ) : null}

      {training.data && training.data.length > 0 ? (
        <Card style={{ paddingVertical: Spacing.one }}>
          <LinkRow
            first
            title="Ask the Academy"
            detail={replies ? `${replies} new ${replies === 1 ? 'reply' : 'replies'} to your questions` : 'Stuck on something? Ask — the answer comes from your videos'}
            right={replies ? <Chip tone="attention">New</Chip> : null}
            onPress={() => router.push('/academy/ask')}
          />
        </Card>
      ) : null}

      {training.data?.map((t) => (
        <PathView key={t.assignment.id} assignment={t.assignment} tree={t} watch={watch.data ?? new Map()} />
      ))}
    </Screen>
  );
}

/** Points, level and the way to the next level, with links to the history and the Transparency Centre. */
function RewardsStrip({ me }: { me: string }) {
  const c = useTheme();
  const week = periodRange('week');
  const tc = useTransparency(week.from, week.to);
  const row = tc.data?.find((r) => r.person_id === me);
  const rank = tc.data ? tc.data.findIndex((r) => r.person_id === me) + 1 : 0;
  return (
    <Card style={{ paddingVertical: Spacing.one }}>
      <Pressable accessibilityRole="button" onPress={() => router.push('/academy/rewards')} style={({ pressed }) => [styles.strip, pressed && { opacity: 0.7 }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <Text style={{ fontFamily: FontFamily.serif, fontSize: 28, lineHeight: 32, color: c.text }}>{row?.points_total ?? 0}</Text>
            <Body muted size={13}>{`points · ${row?.level_title ?? 'Trainee'}`}</Body>
          </View>
          <Body muted size={13}>
            {row?.next_level_title ? `${row.next_level_title}: ${row.next_level_needs ?? 'reached'}` : row ? 'Top level reached' : 'Watch a video to earn your first 10 points'}
          </Body>
        </View>
        {row && row.points_period > 0 ? <Chip>{`+${row.points_period} this week`}</Chip> : null}
        <Text style={{ color: c.textSecondary, fontSize: 20 }}>›</Text>
      </Pressable>
      <LinkRow
        title="Transparency Centre"
        detail={rank > 0 && tc.data ? `You are #${rank} of ${tc.data.length} this week` : 'Everyone’s training and work numbers'}
        onPress={() => router.push('/academy/transparency')}
      />
    </Card>
  );
}

function PathView({ assignment, tree, watch }: { assignment: AcademyAssignment; tree: PathTree; watch: Map<string, AcademyWatch> }) {
  const c = useTheme();
  const today = addDaysIso(0);
  // Only live videos count (the owner can also read drafts).
  const modules = useMemo(
    () => tree.modules.map((m) => ({ ...m, lessons: m.lessons.filter((l) => l.status === 'live') })).filter((m) => m.lessons.length > 0),
    [tree.modules],
  );
  const dues = useMemo(() => moduleDueDates(assignment.start_date, modules.map((m) => m.days_to_complete)), [assignment.start_date, modules]);
  const ps = usePathState(tree.path.id);
  const st: AcademyPathState = ps.data ?? { lessons: {}, modules: {} };
  const all = modules.flatMap((m) => m.lessons);
  const done = all.filter((l) => watch.get(l.id)?.completed_at).length;
  const modulesDone = modules.filter((m) => moduleDone(m, watch, st)).length;
  const next = nextStep(modules, watch, st);
  const nextModule = next ? modules.find((m) => m.id === next.moduleId) ?? null : null;
  const currentIdx = nextModule ? modules.indexOf(nextModule) : -1;
  const [open, setOpen] = useState<Set<string>>(() => new Set(nextModule ? [nextModule.id] : []));
  const finalDue = dues[dues.length - 1];

  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <View style={{ gap: 14 }}>
      <View style={[styles.hero, { backgroundColor: c.primary }]}>
        <Text style={[styles.heroLabel, { color: c.heroSubtext }]}>{tree.path.position || 'Your path'}</Text>
        <Text style={[styles.heroTitle, { color: c.onPrimary }]}>{tree.path.title}</Text>
        <Text style={[styles.heroLabel, { color: c.heroSubtext }]}>
          {modulesDone} of {modules.length} modules · {done} of {all.length} videos
          {finalDue ? ` · finish by ${formatDate(finalDue)}` : ''}
        </Text>
        <View style={[styles.heroTrack, { backgroundColor: 'rgba(255,255,255,0.22)' }]}>
          <View style={{ width: `${all.length ? (100 * done) / all.length : 0}%`, height: '100%', borderRadius: 4, backgroundColor: c.mint }} />
        </View>
        {assignment.start_date > today ? (
          <Text style={[styles.heroLabel, { color: c.heroSubtext }]}>Starts {formatDate(assignment.start_date)}</Text>
        ) : null}
      </View>

      {next && nextModule ? (
        <UpNext step={next} module={nextModule} watch={watch} />
      ) : all.length > 0 ? (
        <Card style={{ gap: 6 }}>
          <Body weight="semibold" size={18}>Path complete</Body>
          <Body muted size={13}>Well done. Every video, check and test is done. Your path certificate is in My points.</Body>
        </Card>
      ) : (
        <Empty title="Videos are on their way" detail="This path has no live videos yet." />
      )}

      {modules.length ? <Label style={{ marginTop: Spacing.two, marginLeft: Spacing.one }}>Modules</Label> : null}
      {modules.map((m, i) => (
        <ModuleCard
          key={m.id}
          index={i + 1}
          module={m}
          due={dues[i]}
          today={today}
          current={i === currentIdx}
          watch={watch}
          state={st}
          open={open.has(m.id)}
          onToggle={() => toggle(m.id)}
        />
      ))}
    </View>
  );
}

function ModuleCard({
  index,
  module: m,
  due,
  today,
  current,
  watch,
  state,
  open,
  onToggle,
}: {
  index: number;
  module: ModuleWithLessons;
  due: string;
  today: string;
  current: boolean;
  watch: Map<string, AcademyWatch>;
  state: AcademyPathState;
  open: boolean;
  onToggle: () => void;
}) {
  const c = useTheme();
  const done = m.lessons.filter((l) => watch.get(l.id)?.completed_at).length;
  const complete = moduleDone(m, watch, state);
  const ms = state.modules[m.id];
  const chip = complete
    ? { text: 'Done', tone: 'calm' as const }
    : due < today
      ? { text: 'Overdue', tone: 'attention' as const }
      : { text: `Due ${shortDate(due)}`, tone: current ? ('calm' as const) : ('neutral' as const) };
  return (
    <Card style={{ paddingVertical: Spacing.two }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} style={styles.moduleHead}>
        <View style={[styles.num, { backgroundColor: complete ? c.primary : c.neutralSoft }]}>
          <Text style={{ fontFamily: FontFamily.sansSemiBold, color: complete ? c.onPrimary : c.text }}>{complete ? '✓' : index}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Body weight="semibold">{m.title}</Body>
          <Body muted size={13}>
            {done} of {m.lessons.length} videos
            {ms?.best != null ? ` · test ${ms.best}/100` : ''}
          </Body>
        </View>
        {ms?.badge ? <BadgePill small badge={ms.badge} /> : <Chip tone={chip.tone}>{chip.text}</Chip>}
        <Text style={{ color: c.textSecondary, fontSize: 18, marginLeft: 4 }}>{open ? '⌃' : '⌄'}</Text>
      </Pressable>
      {open ? m.lessons.map((l) => <LessonRow key={l.id} lesson={l} w={watch.get(l.id)} ls={state.lessons[l.id]} />) : null}
      {open && ms && hasTest(ms) ? <TestRow module={m} ms={ms} ready={m.lessons.every((l) => lessonDone(l, watch, state))} /> : null}
    </Card>
  );
}

function LessonRow({ lesson: l, w, ls }: { lesson: AcademyLesson; w: AcademyWatch | undefined; ls: AcademyLessonState | undefined }) {
  const pct = watchedPct(w?.unique_seconds, l.duration_seconds);
  const watched = !!w?.completed_at;
  const needsCheck = watched && !!ls && ls.questions > 0 && !ls.check_passed;
  const rewatch = needsCheck && openRewatch(ls!).length > 0;
  return (
    <LinkRow
      title={l.title}
      detail={[l.duration_seconds ? clock(l.duration_seconds) : null, w && !watched ? `${pct}% watched` : null].filter(Boolean).join(' · ') || undefined}
      right={
        rewatch ? <Chip tone="attention">Rewatch</Chip> : needsCheck ? <Chip tone="neutral">Check due</Chip> : watched ? <Chip>Done</Chip> : null
      }
      onPress={() => router.push({ pathname: '/academy/lesson', params: { id: l.id } })}
    />
  );
}

/** The module test line inside an open module card. */
function TestRow({ module: m, ms, ready }: { module: ModuleWithLessons; ms: AcademyModuleState; ready: boolean }) {
  const t = testStatus(ms, ready);
  return (
    <LinkRow
      title="Module test"
      detail={ms.passed ? `Passed · best ${ms.best}/100` : t.detail ?? `${Math.min(m.test_questions, ms.questions)} questions · ${m.time_limit_min} min · pass ${m.pass_mark}`}
      right={ms.passed ? (ms.badge ? <BadgePill small badge={ms.badge} /> : <Chip>Passed</Chip>) : <Chip tone={t.tone}>{t.chip}</Chip>}
      onPress={
        t.action === 'open'
          ? () => router.push({ pathname: '/academy/test', params: { module: m.id } })
          : ms.last
            ? () => router.push({ pathname: '/academy/result', params: { attempt: ms.last!.attempt_id } })
            : undefined
      }
    />
  );
}

type Step =
  | { kind: 'watch'; moduleId: string; lesson: AcademyLesson }
  | { kind: 'check'; moduleId: string; lesson: AcademyLesson; ls: AcademyLessonState }
  | { kind: 'test'; moduleId: string; ms: AcademyModuleState };

/** The first thing still to do on the path: watch a video, pass its check, or pass the module test. */
function nextStep(modules: ModuleWithLessons[], watch: Map<string, AcademyWatch>, st: AcademyPathState): Step | null {
  for (const m of modules) {
    for (const l of m.lessons) {
      if (!watch.get(l.id)?.completed_at) return { kind: 'watch', moduleId: m.id, lesson: l };
      const ls = st.lessons[l.id];
      if (ls && ls.questions > 0 && !ls.check_passed) return { kind: 'check', moduleId: m.id, lesson: l, ls };
    }
    const ms = st.modules[m.id];
    if (ms && hasTest(ms) && !ms.passed) return { kind: 'test', moduleId: m.id, ms };
  }
  return null;
}

/** A module test needs at least 5 approved questions (the server's rule). */
function hasTest(ms: AcademyModuleState) {
  return ms.questions >= 5 || ms.passed || !!ms.last;
}

function lessonDone(l: AcademyLesson, watch: Map<string, AcademyWatch>, st: AcademyPathState) {
  const ls = st.lessons[l.id];
  return !!watch.get(l.id)?.completed_at && (!ls || ls.questions === 0 || ls.check_passed);
}

function moduleDone(m: ModuleWithLessons, watch: Map<string, AcademyWatch>, st: AcademyPathState) {
  const ms = st.modules[m.id];
  return m.lessons.every((l) => lessonDone(l, watch, st)) && (!ms || !hasTest(ms) || ms.passed);
}

function openRewatch(ls: AcademyLessonState) {
  return ls.rewatch.filter((r) => r.watched < 0.9 * Math.max(1, r.to - r.from));
}

function testStatus(ms: AcademyModuleState, ready: boolean): { chip: string; tone: 'calm' | 'attention' | 'neutral'; detail?: string; action: 'open' | 'none' } {
  const r = ms.record;
  if (r.locked) return { chip: 'Locked', tone: 'attention', detail: 'All attempts used. Your manager will talk with you and open it again.', action: 'none' };
  if (ms.open_attempt) return { chip: 'Resume', tone: 'calm', detail: 'Your test is open. Continue where you stopped.', action: 'open' };
  if (!ready) return { chip: 'After the videos', tone: 'neutral', action: 'none' };
  if (ms.rewatch_open > 0) return { chip: 'Rewatch first', tone: 'attention', detail: `Rewatch ${ms.rewatch_open} missed ${ms.rewatch_open === 1 ? 'part' : 'parts'}, then the next attempt opens.`, action: 'none' };
  if (r.next_at && new Date(r.next_at).getTime() > Date.now()) return { chip: 'Wait', tone: 'neutral', detail: `Next attempt opens ${whenText(r.next_at)}.`, action: 'none' };
  const left = r.max_attempts - r.attempts_used;
  return { chip: r.attempts_used ? `${left} ${left === 1 ? 'try' : 'tries'} left` : 'Ready', tone: 'calm', action: 'open' };
}

function UpNext({ step, module: m, watch }: { step: Step; module: ModuleWithLessons; watch: Map<string, AcademyWatch> }) {
  if (step.kind === 'watch') {
    const l = step.lesson;
    const w = watch.get(l.id);
    return (
      <Card style={{ gap: 10 }}>
        <Label>Up next</Label>
        <Body weight="semibold" size={18}>{l.title}</Body>
        <Body muted size={13}>
          {m.title}
          {l.duration_seconds ? ` · ${clock(l.duration_seconds)}` : ''}
          {w?.last_position ? ` · resume at ${clock(w.last_position)}` : ''}
        </Body>
        <Button label={w ? 'Continue' : 'Start'} onPress={() => router.push({ pathname: '/academy/lesson', params: { id: l.id } })} />
      </Card>
    );
  }
  if (step.kind === 'check') {
    const parts = openRewatch(step.ls);
    return (
      <Card style={{ gap: 10 }}>
        <Label>Up next · video check</Label>
        <Body weight="semibold" size={18}>{step.lesson.title}</Body>
        {parts.length ? (
          <>
            <Body muted size={13}>{`Rewatch ${parts.length} missed ${parts.length === 1 ? 'part' : 'parts'} first, then try again with fresh questions.`}</Body>
            <Button
              label={`Rewatch from ${clock(parts[0].from)}`}
              onPress={() => router.push({ pathname: '/academy/lesson', params: { id: step.lesson.id, at: String(parts[0].from) } })}
            />
          </>
        ) : (
          <>
            <Body muted size={13}>{`${Math.min(step.ls.questions, m.check_questions)} quick questions on this video. No time limit.`}</Body>
            <Button label="Take the check" onPress={() => router.push({ pathname: '/academy/test', params: { lesson: step.lesson.id } })} />
          </>
        )}
      </Card>
    );
  }
  const t = testStatus(step.ms, true);
  return (
    <Card style={{ gap: 10 }}>
      <Label>Up next · module test</Label>
      <Body weight="semibold" size={18}>{m.title}</Body>
      <Body muted size={13}>
        {t.detail ?? `${Math.min(m.test_questions, step.ms.questions)} questions · ${m.time_limit_min} minutes · pass at ${m.pass_mark} of 100`}
      </Body>
      {t.action === 'open' ? (
        <Button label={step.ms.open_attempt ? 'Resume test' : 'Take the test'} onPress={() => router.push({ pathname: '/academy/test', params: { module: m.id } })} />
      ) : step.ms.last ? (
        <Button label="See last result" variant="secondary" onPress={() => router.push({ pathname: '/academy/result', params: { attempt: step.ms.last!.attempt_id } })} />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: Radius.card, padding: 20, gap: Spacing.two },
  heroLabel: { fontFamily: FontFamily.sans, fontSize: 13 },
  heroTitle: { fontFamily: FontFamily.serif, fontSize: 28, lineHeight: 34 },
  heroTrack: { height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 4 },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64, paddingVertical: 10 },
  moduleHead: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  num: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
