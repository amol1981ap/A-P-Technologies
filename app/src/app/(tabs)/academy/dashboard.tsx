import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { BigNumber, Body, Button, Card, Chip, Empty, ErrorText, Header, Label, Loading, Meter, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { hoursText, needsAttention, PACE, shortDate } from '@/lib/academy';
import { useActivity, useAcademyPaths, useModuleTime, useProgress } from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';
import { daysSince } from '@/lib/calc';
import type { AcademyProgressRow } from '@/lib/database.types';

export default function TrainingDashboard() {
  const { isOwner } = useAuth();
  const progress = useProgress();
  const time = useModuleTime();
  const week = useActivity(7);
  const paths = useAcademyPaths();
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
        <Tile label="People learning" value={String(new Set(rows.map((r) => r.person_id)).size)} />
        <Tile label="On track or ahead" value={String(onTrack.length)} />
        <Tile label="Need attention" value={String(attention.length)} attention={attention.length > 0} />
        <Tile label="Hours learned this week" value={hoursText(week.data?.total)} />
      </View>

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
            Behind: 10 points below where they should be by today. Stalled: nothing watched for 3 days. Overdue: a module’s due date has passed.
          </Body>
        </>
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

function Tile({ label, value, attention }: { label: string; value: string; attention?: boolean }) {
  return (
    <Card style={styles.tile}>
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
      </View>
      <Chip tone={pace.tone}>{pace.label}</Chip>
    </Row>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { flexGrow: 1, flexBasis: 150, gap: 4 },
  section: { marginTop: Spacing.two, marginLeft: Spacing.one },
  num: { width: 70, textAlign: 'right' },
});
