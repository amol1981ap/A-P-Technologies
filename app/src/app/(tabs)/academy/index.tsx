import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Body, Button, Card, Chip, Empty, ErrorText, Header, Label, LinkRow, Loading, Screen } from '@/components/ui';
import { FontFamily, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { clock, moduleDueDates, shortDate, watchedPct } from '@/lib/academy';
import { useMyTraining, useMyWatch, type ModuleWithLessons, type PathTree } from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';
import { addDaysIso, formatDate } from '@/lib/calc';
import type { AcademyAssignment, AcademyLesson, AcademyWatch } from '@/lib/database.types';

export default function MyTrainingScreen() {
  const { session, isOwner } = useAuth();
  const me = session?.user.id;
  const training = useMyTraining(me);
  const watch = useMyWatch(me);

  return (
    <Screen>
      <Header eyebrow="Academy" title="My training" />

      {isOwner ? (
        <Card style={{ paddingVertical: Spacing.one }}>
          <LinkRow first title="Training dashboard" detail="Everyone’s progress, pace and hours" onPress={() => router.push('/academy/dashboard')} />
          <LinkRow title="Studio" detail="Paths, modules, videos and who learns what" onPress={() => router.push('/academy/studio')} />
        </Card>
      ) : null}

      {training.isLoading || watch.isLoading ? <Loading /> : null}
      {training.error ? <ErrorText>{(training.error as Error).message}</ErrorText> : null}

      {training.data && training.data.length === 0 ? (
        <Empty
          title="No training given to you yet"
          detail={isOwner ? 'Make a path in Studio and assign it to someone, yourself included.' : 'Your manager will add your training path here.'}
        />
      ) : null}

      {training.data?.map((t) => (
        <PathView key={t.assignment.id} assignment={t.assignment} tree={t} watch={watch.data ?? new Map()} />
      ))}
    </Screen>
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
  const all = modules.flatMap((m) => m.lessons);
  const done = all.filter((l) => watch.get(l.id)?.completed_at).length;
  const modulesDone = modules.filter((m) => m.lessons.every((l) => watch.get(l.id)?.completed_at)).length;
  const next = all.find((l) => !watch.get(l.id)?.completed_at) ?? null;
  const nextModule = next ? modules.find((m) => m.id === next.module_id) : null;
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
        <Card style={{ gap: 10 }}>
          <Label>Up next</Label>
          <Body weight="semibold" size={18}>{next.title}</Body>
          <Body muted size={13}>
            {nextModule.title}
            {next.duration_seconds ? ` · ${clock(next.duration_seconds)}` : ''}
            {watch.get(next.id)?.last_position ? ` · resume at ${clock(watch.get(next.id)!.last_position)}` : ''}
          </Body>
          <Button label={watch.get(next.id) ? 'Continue' : 'Start'} onPress={() => router.push({ pathname: '/academy/lesson', params: { id: next.id } })} />
        </Card>
      ) : all.length > 0 ? (
        <Card style={{ gap: 6 }}>
          <Body weight="semibold" size={18}>Every video watched</Body>
          <Body muted size={13}>Well done. Tests, badges and your certificate arrive with the next Academy update.</Body>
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
  open,
  onToggle,
}: {
  index: number;
  module: ModuleWithLessons;
  due: string;
  today: string;
  current: boolean;
  watch: Map<string, AcademyWatch>;
  open: boolean;
  onToggle: () => void;
}) {
  const c = useTheme();
  const done = m.lessons.filter((l) => watch.get(l.id)?.completed_at).length;
  const complete = done === m.lessons.length;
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
          </Body>
        </View>
        <Chip tone={chip.tone}>{chip.text}</Chip>
        <Text style={{ color: c.textSecondary, fontSize: 18, marginLeft: 4 }}>{open ? '⌃' : '⌄'}</Text>
      </Pressable>
      {open ? m.lessons.map((l) => <LessonRow key={l.id} lesson={l} w={watch.get(l.id)} />) : null}
    </Card>
  );
}

function LessonRow({ lesson: l, w }: { lesson: AcademyLesson; w: AcademyWatch | undefined }) {
  const pct = watchedPct(w?.unique_seconds, l.duration_seconds);
  return (
    <LinkRow
      title={l.title}
      detail={[l.duration_seconds ? clock(l.duration_seconds) : null, w && !w.completed_at ? `${pct}% watched` : null].filter(Boolean).join(' · ') || undefined}
      right={w?.completed_at ? <Chip>Watched</Chip> : null}
      onPress={() => router.push({ pathname: '/academy/lesson', params: { id: l.id } })}
    />
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: Radius.card, padding: 20, gap: Spacing.two },
  heroLabel: { fontFamily: FontFamily.sans, fontSize: 13 },
  heroTitle: { fontFamily: FontFamily.serif, fontSize: 28, lineHeight: 34 },
  heroTrack: { height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 4 },
  moduleHead: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  num: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
