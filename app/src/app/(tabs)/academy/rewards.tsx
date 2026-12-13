/**
 * Points, level and certificates for one person (?person=ID; yourself when left out).
 * The owner also adds or takes away points (with a reason everyone sees) and records a
 * level review after a talk. Increments stay the owner's decision; the app only says "review due".
 */
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BadgePill } from '@/components/academy/badge';
import { Body, Button, Card, Chip, Empty, ErrorText, Field, Label, LinkRow, Loading, Notice, Row, Screen, Segmented } from '@/components/ui';
import { FontFamily, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { nextBadgeLine, periodRange, POINT_RULES } from '@/lib/academy';
import { useAdjustPoints, useCertificates, useLevels, usePoints, useRecordReview, useTransparency } from '@/lib/academy-queries';
import { useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/calc';
import type { AcademyLevel, AcademyTransparencyRow } from '@/lib/database.types';

export default function RewardsScreen() {
  const c = useTheme();
  const { person } = useLocalSearchParams<{ person?: string }>();
  const { session, isOwner } = useAuth();
  const me = session?.user.id;
  const id = person || me;
  const own = id === me;
  const week = periodRange('week');
  const tc = useTransparency(week.from, week.to);
  const points = usePoints(id);
  const certs = useCertificates(id);
  const levels = useLevels();
  const row = tc.data?.find((r) => r.person_id === id) ?? null;
  const total = row?.points_total ?? (points.data ?? []).reduce((s, p) => s + p.points, 0);
  const lv = levels.data ?? [];
  const next = lv.find((l) => l.title === row?.next_level_title) ?? null;
  const current = lv.find((l) => l.title === row?.level_title) ?? null;

  if (points.isLoading || tc.isLoading) return <Screen nested><Loading /></Screen>;
  const err = points.error ?? certs.error ?? tc.error;

  return (
    <Screen nested>
      <Stack.Screen options={{ title: own ? 'My points' : 'Points' }} />
      {err ? <ErrorText>{(err as Error).message}</ErrorText> : null}

      <View style={[styles.hero, { backgroundColor: c.primary }]}>
        <Text style={[styles.heroLabel, { color: c.heroSubtext }]}>{own ? 'Your points' : row?.full_name ?? 'Points'}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
          <Text style={[styles.big, { color: c.onPrimary }]}>{total}</Text>
          <Text style={[styles.heroLabel, { color: c.heroSubtext, marginBottom: 10 }]}>{`points · ${row?.level_title ?? 'Trainee'}`}</Text>
        </View>
        {next ? (
          <>
            <View style={[styles.track, { backgroundColor: 'rgba(255,255,255,0.22)' }]}>
              <View style={{ width: `${Math.min(100, (100 * total) / Math.max(1, next.min_points))}%`, height: '100%', borderRadius: 4, backgroundColor: c.mint }} />
            </View>
            <Text style={[styles.heroLabel, { color: c.heroSubtext }]}>{`Next: ${next.title} · ${row?.next_level_needs ?? 'reached'}`}</Text>
          </>
        ) : (
          <Text style={[styles.heroLabel, { color: c.heroSubtext }]}>Top level reached</Text>
        )}
        {row && (row.diamond || row.gold || row.silver) ? (
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            {Array.from({ length: row.diamond }, (_, i) => <BadgePill key={`d${i}`} small badge="diamond" />)}
            {Array.from({ length: row.gold }, (_, i) => <BadgePill key={`g${i}`} small badge="gold" />)}
            {Array.from({ length: row.silver }, (_, i) => <BadgePill key={`s${i}`} small badge="silver" />)}
          </View>
        ) : null}
      </View>
      {nextBadgeLine(row?.avg_score) ? <Notice>{`${nextBadgeLine(row?.avg_score)}. ${id === me ? 'Your' : `${row!.full_name.split(' ')[0]}’s`} test average is ${row!.avg_score}.`}</Notice> : null}

      {isOwner && row ? <OwnerActions row={row} current={current} me={me!} /> : null}

      <Label style={styles.section}>Certificates</Label>
      {certs.data && certs.data.length ? (
        <Card style={{ paddingVertical: Spacing.one }}>
          {certs.data.map((ct, i) => (
            <LinkRow
              key={ct.id}
              first={i === 0}
              title={ct.title}
              detail={`${ct.kind === 'path' ? 'Path certificate' : 'Module certificate'} · ${formatDate(ct.issued_at)}${ct.score != null ? ` · ${ct.score}/100` : ''}`}
              right={ct.revoked_at ? <Chip tone="attention">Withdrawn</Chip> : ct.badge ? <BadgePill small badge={ct.badge} /> : null}
              onPress={() => router.push({ pathname: '/academy/certificate', params: { id: ct.id } })}
            />
          ))}
        </Card>
      ) : (
        <Empty title="No certificate yet" detail={id === me ? 'Pass a module test to get your first certificate.' : 'A certificate comes with each module test passed.'} />
      )}

      <Label style={styles.section}>Points history</Label>
      {points.data && points.data.length ? (
        <Card style={{ paddingVertical: Spacing.one }}>
          {points.data.map((p, i) => (
            <Row key={p.id} first={i === 0}>
              <View style={{ flex: 1, gap: 2 }}>
                <Body>{p.reason}</Body>
                <Body muted size={12}>{`${formatDate(p.created_at)}${p.kind === 'adjust' ? ' · added by the owner' : ''}`}</Body>
              </View>
              <Text style={{ fontFamily: FontFamily.sansSemiBold, fontSize: 15, color: p.points < 0 ? c.attentionText : c.primaryText }}>
                {p.points > 0 ? `+${p.points}` : String(p.points)}
              </Text>
            </Row>
          ))}
        </Card>
      ) : (
        <Empty title="No points yet" detail={id === me ? 'Watch your first video to earn 10 points.' : 'Points appear here as videos, checks and tests are finished.'} />
      )}

      <Card style={{ gap: 6 }}>
        <Label>How points are earned</Label>
        {POINT_RULES.map((r) => (
          <View key={r.label} style={{ flexDirection: 'row' }}>
            <Body style={{ flex: 1 }}>{r.label}</Body>
            <Body weight="semibold">{`+${r.points}`}</Body>
          </View>
        ))}
        <Body muted size={12}>Each one pays once. Every point is listed above with its reason and nothing can be changed quietly.</Body>
      </Card>
    </Screen>
  );
}

function OwnerActions({ row, current, me }: { row: AcademyTransparencyRow; current: AcademyLevel | null; me: string }) {
  const adjust = useAdjustPoints();
  const review = useRecordReview();
  const [sign, setSign] = useState<'add' | 'take'>('add');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [done, setDone] = useState<string | null>(null);
  const n = Number(amount);
  const valid = Number.isInteger(n) && n > 0 && n <= 5000 && reason.trim().length >= 2;

  return (
    <>
      {row.review_due && current ? (
        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Body weight="semibold" style={{ flex: 1 }}>{`Eligible for review: ${current.title}`}</Body>
            <Chip tone="attention">Review due</Chip>
          </View>
          <Body muted size={13}>
            {`${row.full_name} has reached ${current.title}. Talk with them, decide on any increment yourself, then record it here so the reminder clears.`}
          </Body>
          <Field label="Note (only you and they see it)" value={note} onChangeText={setNote} placeholder="e.g. Talked on 15 Dec, increment from April" />
          <Button
            label={`Record review for ${current.title}`}
            busy={review.isPending}
            onPress={() => review.mutate({ person_id: row.person_id, level_id: current.id, note: note.trim(), me }, { onSuccess: () => setNote('') })}
          />
          {review.error ? <ErrorText>{(review.error as Error).message}</ErrorText> : null}
        </Card>
      ) : null}

      <Card style={{ gap: 10 }}>
        <Label>Add or take away points</Label>
        <Segmented<'add' | 'take'> options={[{ value: 'add', label: 'Add' }, { value: 'take', label: 'Take away' }]} value={sign} onChange={setSign} />
        <Field label="Points" value={amount} onChangeText={(t) => setAmount(t.replace(/[^\d]/g, ''))} keyboard="numeric" placeholder="50" />
        <Field label="Reason (everyone sees it in the history)" value={reason} onChangeText={setReason} placeholder="e.g. Ran the stall at the builders expo" />
        <Button
          label={sign === 'add' ? `Add ${n || ''} points`.replace('  ', ' ') : `Take away ${n || ''} points`.replace('  ', ' ')}
          variant={sign === 'take' ? 'urgent' : 'primary'}
          disabled={!valid}
          busy={adjust.isPending}
          onPress={() =>
            adjust.mutate(
              { person_id: row.person_id, points: sign === 'add' ? n : -n, reason: reason.trim() },
              {
                onSuccess: () => {
                  setDone(`${sign === 'add' ? 'Added' : 'Took away'} ${n} points.`);
                  setAmount('');
                  setReason('');
                },
              },
            )
          }
        />
        {done ? <Notice>{done}</Notice> : null}
        {adjust.error ? <ErrorText>{(adjust.error as Error).message}</ErrorText> : null}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: Radius.card, padding: 20, gap: Spacing.two },
  heroLabel: { fontFamily: FontFamily.sans, fontSize: 14 },
  big: { fontFamily: FontFamily.serif, fontSize: 52, lineHeight: 58 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 4 },
  section: { marginTop: Spacing.two, marginLeft: Spacing.one },
});
