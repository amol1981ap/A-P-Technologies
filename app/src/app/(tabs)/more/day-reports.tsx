import { useState } from 'react';
import { View } from 'react-native';

import { Body, Card, Chip, Empty, Loading, Screen, Segmented } from '@/components/ui';
import { SALES, formatDay, pointsFor, salesDay } from '@/constants/sales';
import { Spacing } from '@/constants/theme';
import { formatNum } from '@/lib/calc';
import { useDayReports, useTeamResults } from '@/lib/team-queries';

type Pick = '0' | '1' | '2' | '3';

const plural = (n: number, word: string) => `${formatNum(n)} ${word}${n === 1 ? '' : 's'}`;

/** Owner: each salesperson's end-of-day report, with who has not sent one. */
export default function DayReportsScreen() {
  const [pick, setPick] = useState<Pick>('0');
  const day = salesDay(-Number(pick));
  const reports = useDayReports(day);
  const team = useTeamResults(day, day);
  const sales = (team.data ?? []).filter((r) => r.role === 'sales');

  return (
    <Screen nested>
      <Segmented
        options={(['0', '1', '2', '3'] as Pick[]).map((v) => ({ value: v, label: v === '0' ? 'Today' : v === '1' ? 'Yesterday' : formatDay(salesDay(-Number(v))) }))}
        value={pick}
        onChange={setPick}
      />
      {reports.isLoading || team.isLoading ? <Loading /> : null}
      {!team.isLoading && sales.length === 0 ? <Empty title="No salespeople yet" detail="Add sales people in More › Team. Their day reports show here." /> : null}
      {sales.map((p) => {
        const r = (reports.data ?? []).find((x) => x.user_id === p.user_id);
        // Live numbers when no report was sent, so the owner still sees the day.
        const n = r ?? p;
        return (
          <Card key={p.user_id} style={{ gap: Spacing.two }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <Body weight="semibold" size={16}>{p.full_name}</Body>
              {r ? (
                <Chip tone="calm">Sent {new Date(r.submitted_at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: SALES.timeZone })}</Chip>
              ) : (
                <Chip tone="attention">Not sent</Chip>
              )}
            </View>
            <Body muted size={14}>
              {[plural(n.calls, 'call'), `${formatNum(n.connected)} talked`, plural(n.quotes, 'quote'), plural(n.orders, 'order'), plural(pointsFor(n), 'point')].join(' · ')}
            </Body>
            {r && r.missed.length > 0 ? (
              <View style={{ gap: 4 }}>
                <Body weight="medium" size={14}>Missed follow-ups · {r.missed.length}</Body>
                {r.missed.map((m) => (
                  <Body key={m.lead_id} muted size={13}>
                    {m.name}: {m.reason}
                  </Body>
                ))}
              </View>
            ) : null}
            {r?.note ? <Body size={14}>“{r.note}”</Body> : null}
          </Card>
        );
      })}
    </Screen>
  );
}
