/**
 * Transparency Centre: everyone's training, points, level and work numbers side by side, so
 * people can see what good looks like. Salary, test answers and asked questions never appear.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { BadgePill } from '@/components/academy/badge';
import { Body, Card, Chip, Empty, ErrorText, Header, Label, Loading, Meter, Notice, Screen, Segmented } from '@/components/ui';
import { FontFamily, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { nextBadgeLine, periodRange, type Period } from '@/lib/academy';
import { useTransparency } from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';
import type { AcademyTransparencyRow } from '@/lib/database.types';

const PERIOD_LABEL: Record<Period, string> = { week: 'This week', month: 'This month', last_month: 'Last month' };

export default function TransparencyCentre() {
  const { session, isOwner } = useAuth();
  const me = session?.user.id;
  const [period, setPeriod] = useState<Period>('week');
  const range = periodRange(period);
  const q = useTransparency(range.from, range.to);
  const rows = q.data ?? [];
  const wide = useWindowDimensions().width >= 760;

  const mine = rows.findIndex((r) => r.person_id === me);
  const ahead = mine > 0 ? rows[mine - 1] : null;

  return (
    <Screen nested>
      <Header eyebrow="Academy" title="Transparency Centre" />
      <Body muted>
        Everyone sees the same numbers: training, points and the work Control Centre already records. Salary and test answers are never shown here.
      </Body>
      <Segmented<Period>
        options={[
          { value: 'week', label: 'This week' },
          { value: 'month', label: 'This month' },
          { value: 'last_month', label: 'Last month' },
        ]}
        value={period}
        onChange={setPeriod}
      />

      {q.isLoading ? <Loading /> : null}
      {q.error ? <ErrorText>{(q.error as Error).message}</ErrorText> : null}
      {q.data && rows.length === 0 ? <Empty title="Nobody to show yet" detail="People appear here once they are in the team." /> : null}

      {mine >= 0 ? (
        <Notice>
          {mine === 0
            ? `You are first ${PERIOD_LABEL[period].toLowerCase()} with ${rows[0].points_period} points. Keep it up.`
            : ahead!.points_period === rows[mine].points_period
              ? `You are level with ${ahead!.full_name.split(' ')[0]} ${PERIOD_LABEL[period].toLowerCase()}. One more video puts you ahead.`
              : `You are #${mine + 1} ${PERIOD_LABEL[period].toLowerCase()}. ${ahead!.full_name.split(' ')[0]} is ${ahead!.points_period - rows[mine].points_period} points ahead of you.`}
        </Notice>
      ) : null}

      {rows.length ? <Label style={styles.section}>{`Points ${PERIOD_LABEL[period].toLowerCase()}`}</Label> : null}
      {rows.map((r, i) => (
        <PersonCard
          key={r.person_id}
          r={r}
          rank={i + 1}
          me={r.person_id === me}
          wide={wide}
          onPress={isOwner || r.person_id === me ? () => router.push({ pathname: '/academy/rewards', params: { person: r.person_id } }) : undefined}
        />
      ))}

      {rows.length ? (
        <Body muted size={12} style={{ marginLeft: Spacing.one }}>
          Points: video 10 · check 10 · module test 100 · first try +25 · by the due date +10. Calls, quotes and orders are counted from Control Centre for {PERIOD_LABEL[period].toLowerCase()}.
        </Body>
      ) : null}
    </Screen>
  );
}

function PersonCard({ r, rank, me, wide, onPress }: { r: AcademyTransparencyRow; rank: number; me: boolean; wide: boolean; onPress?: () => void }) {
  const c = useTheme();
  const sells = r.role === 'sales' || r.role === 'owner';
  const badgeLine = nextBadgeLine(r.avg_score);
  const work = [
    sells ? `Calls ${r.calls} (${r.connected} connected)` : null,
    sells ? `Quotes ${r.quotes}` : null,
    sells ? `Orders ${r.orders}` : null,
    r.tasks_done || r.tasks_overdue ? `Tasks ${r.tasks_done} done${r.tasks_done ? ` (${r.tasks_on_time} on time)` : ''}${r.tasks_overdue ? ` · ${r.tasks_overdue} overdue` : ''}` : null,
    r.role === 'sales' ? `Day reports ${r.reports_sent}/${r.report_days}` : null,
  ].filter(Boolean) as string[];
  const nextLine = r.next_level_title ? `${r.next_level_title}: ${r.next_level_needs ?? 'reached'}` : 'Top level reached';

  const body = (
    <Card style={[{ gap: 10 }, me && { borderWidth: 2, borderColor: c.primary }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={[styles.rank, { backgroundColor: rank <= 3 ? c.primary : c.neutralSoft }]}>
          <Text style={{ fontFamily: FontFamily.sansSemiBold, color: rank <= 3 ? c.onPrimary : c.text }}>{rank}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Body weight="semibold">{me ? `${r.full_name} (you)` : r.full_name}</Body>
            {r.level_title ? <Chip tone="neutral">{r.level_title}</Chip> : null}
            {r.review_due ? <Chip tone="attention">Review due</Chip> : null}
          </View>
          <Body muted size={13}>{r.path_title ?? 'No training path yet'}</Body>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontFamily: FontFamily.serif, fontSize: 26, lineHeight: 30, color: c.text }}>{`+${r.points_period}`}</Text>
          <Body muted size={12}>{`${r.points_total} total`}</Body>
        </View>
      </View>

      {r.lessons_total ? (
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Meter value={r.pct / 100} />
            <Body size={13} style={{ width: 44, textAlign: 'right' }}>{`${r.pct}%`}</Body>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Body muted size={13}>
              {`${r.lessons_done}/${r.lessons_total} videos · ${r.tests_passed}/${r.modules_total} tests${r.avg_score != null ? ` · average ${r.avg_score}` : ''}`}
            </Body>
            {r.diamond ? <BadgePill small badge="diamond" /> : null}
            {r.diamond > 1 ? <Body size={12}>{`×${r.diamond}`}</Body> : null}
            {r.gold ? <BadgePill small badge="gold" /> : null}
            {r.gold > 1 ? <Body size={12}>{`×${r.gold}`}</Body> : null}
            {r.silver ? <BadgePill small badge="silver" /> : null}
            {r.silver > 1 ? <Body size={12}>{`×${r.silver}`}</Body> : null}
          </View>
        </View>
      ) : null}

      {work.length ? <Body size={13}>{wide ? work.join('   ·   ') : work.join('\n')}</Body> : null}
      <Body size={13} style={{ color: c.primaryText }}>{[nextLine, badgeLine].filter(Boolean).join(' · ')}</Body>
    </Card>
  );
  if (!onPress) return body;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: Spacing.two, marginLeft: Spacing.one },
  rank: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
