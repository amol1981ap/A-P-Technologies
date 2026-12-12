import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, ChipPicker, Empty, ErrorText, Field, Label, Loading, Notice, Row, Screen } from '@/components/ui';
import { MISSED_REASONS, POINTS, formatDay, salesDay } from '@/constants/sales';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { formatNum } from '@/lib/calc';
import { useLeads } from '@/lib/sales-queries';
import { missedFollowUps, useDayReports, useSubmitDayReport, useTeamResults } from '@/lib/team-queries';

/** End-of-day report: today's numbers count themselves; the salesperson gives a reason for
 * each follow-up they did not make and can add a note for the owner. */
export default function DayReportScreen() {
  const { profile } = useAuth();
  const today = salesDay();
  const leads = useLeads();
  const results = useTeamResults(today, today, !!profile);
  const reports = useDayReports(today, !!profile);
  const submit = useSubmitDayReport();
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [note, setNote] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [sent, setSent] = useState(false);

  const existing = (reports.data ?? []).find((r) => r.user_id === profile?.id);
  const mine = (results.data ?? []).find((r) => r.user_id === profile?.id);
  const missed = useMemo(() => missedFollowUps(leads.data ?? [], profile?.id), [leads.data, profile?.id]);
  const reasonFor = (id: string) => reasons[id] ?? existing?.missed.find((m) => m.lead_id === id)?.reason ?? null;
  const noteText = note ?? existing?.note ?? '';

  async function send() {
    setMsg('');
    setSent(false);
    const blank = missed.filter((l) => !reasonFor(l.id));
    if (blank.length) return setMsg(`Pick a reason for ${blank.map((l) => l.contact_name).join(', ')}.`);
    try {
      await submit.mutateAsync({
        missed: missed.map((l) => ({ lead_id: l.id, name: l.contact_name, reason: reasonFor(l.id)! })),
        note: noteText,
      });
      setSent(true);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  if (leads.isLoading || results.isLoading) {
    return (
      <Screen nested>
        <Loading />
      </Screen>
    );
  }

  return (
    <Screen nested>
      <Body muted>{formatDay(today)}. Your numbers fill in by themselves from the calls you logged.</Body>

      <Card style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three }}>
        {[
          ['Calls', mine?.calls ?? 0],
          ['Talked', mine?.connected ?? 0],
          ['Quotes sent', mine?.quotes ?? 0],
          ['Orders', mine?.orders ?? 0],
          ['Points', mine?.points ?? 0],
        ].map(([label, value]) => (
          <View key={label} style={{ minWidth: 80, gap: 2 }}>
            <Body muted size={13}>{label}</Body>
            <Body weight="semibold" size={20}>{formatNum(Number(value))}</Body>
          </View>
        ))}
      </Card>
      <Body muted size={12}>
        Points: call {POINTS.call}, talked {POINTS.connected}, quote sent {POINTS.quoteSent}, order {POINTS.orderWon}.
      </Body>

      <Label style={{ marginLeft: Spacing.one, marginTop: Spacing.two }}>Follow-ups not called today · {missed.length}</Label>
      {missed.length === 0 ? <Empty title="None missed" detail="Every follow-up due today was called." /> : null}
      {missed.length > 0 ? (
        <Card style={{ paddingVertical: Spacing.one }}>
          {missed.map((l, i) => (
            <Row key={l.id} first={i === 0}>
              <View style={{ flex: 1, gap: Spacing.two, paddingVertical: Spacing.one }}>
                <View style={{ gap: 2 }}>
                  <Body weight="semibold">{l.contact_name}</Body>
                  <Body muted size={13}>{l.next_step ? `${l.next_step} · ` : ''}due {formatDay(l.next_follow_up)}</Body>
                </View>
                <ChipPicker
                  options={MISSED_REASONS.map((r) => ({ value: r, label: r }))}
                  value={reasonFor(l.id)}
                  onChange={(v) => setReasons((cur) => ({ ...cur, [l.id]: v }))}
                />
              </View>
            </Row>
          ))}
        </Card>
      ) : null}

      <Card style={{ gap: Spacing.three }}>
        <Field label="Anything the owner should know?" value={noteText} onChangeText={setNote} multiline placeholder="Problems, good news, help you need" />
        <ErrorText>{msg}</ErrorText>
        {sent ? <Notice>Sent to the owner.</Notice> : null}
        <Button label={existing ? 'Send updated report' : 'Send day report'} onPress={send} busy={submit.isPending} />
        {sent ? <Button label="Back to Today" variant="secondary" onPress={() => router.navigate('/')} /> : null}
      </Card>
    </Screen>
  );
}
