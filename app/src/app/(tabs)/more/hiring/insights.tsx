import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { HiringGate } from '@/components/hiring-gate';
import { BigNumber, Body, Card, ChipPicker, Empty, ErrorText, Header, Label, Loading, Meter, Row, Screen, Segmented, TextLink } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import type { HiringInsights } from '@/lib/database.types';
import { sourceLabel } from '@/lib/hiring/labels';
import { useHiringInsights, usePositions } from '@/lib/hiring/queries';

export default function InsightsScreen() {
  return (
    <HiringGate title="Hiring insights" ownerOnly>
      <Insights />
    </HiringGate>
  );
}

const PERIODS = [
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
  { value: '365', label: '1 year' },
  { value: '0', label: 'All time' },
];

const daysText = (d: number | null) => (d == null ? '—' : d < 1 ? 'same day' : `${d % 1 === 0 ? d : d.toFixed(1)} day${d === 1 ? '' : 's'}`);

function Insights() {
  const positions = usePositions();
  const [pos, setPos] = useState<string>('all');
  const [period, setPeriod] = useState('90');
  const data = useHiringInsights(pos === 'all' ? null : pos, Number(period));

  const live = (positions.data ?? []).filter((p) => p.status !== 'draft');
  const posOptions = [{ value: 'all', label: 'All positions' }, ...live.map((p) => ({ value: p.id, label: p.title }))];

  return (
    <Screen nested>
      <Header eyebrow="Hiring" title="Insights" />
      <Segmented options={PERIODS} value={period} onChange={setPeriod} />
      {posOptions.length > 2 ? <ChipPicker options={posOptions} value={pos} onChange={setPos} /> : null}
      {data.isLoading ? <Loading /> : data.error ? <ErrorText>{data.error.message}</ErrorText> : data.data ? <Body_ d={data.data} /> : null}
    </Screen>
  );
}

function Body_({ d }: { d: HiringInsights }) {
  if (!d.total) {
    return <Empty title="No candidates in this period" detail="The numbers fill in as candidates apply or are added." />;
  }
  return (
    <>
      <Waiting d={d} />
      <Funnel d={d} />
      <Speed d={d} />
      <Sources d={d} />
      <Interviewers d={d} />
      <Values d={d} />
    </>
  );
}

function Waiting({ d }: { d: HiringInsights }) {
  const w = d.waiting;
  const items = [
    { n: w.call_overdue, text: 'waiting more than 2 days for the L1 call', urgent: true },
    { n: w.call_due - w.call_overdue, text: 'waiting for the L1 call', urgent: false },
    { n: w.round2, text: 'in round 2', urgent: false },
    { n: w.offer_to_make, text: 'passed round 2: offer to prepare', urgent: true },
    { n: w.offer_answer, text: 'offer sent, waiting for the answer', urgent: false },
    { n: w.joining, text: 'accepted: joining steps to finish', urgent: true },
  ].filter((i) => i.n > 0);
  return (
    <Card style={{ gap: 8 }}>
      <Label>Waiting on us now</Label>
      {items.length ? (
        items.map((i) => (
          <View key={i.text} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
            <BigNumber tone={i.urgent ? 'attention' : undefined}>{i.n}</BigNumber>
            <Body size={14} style={{ flex: 1 }}>{i.text}</Body>
          </View>
        ))
      ) : (
        <Body muted>Nobody is waiting on us. Good.</Body>
      )}
      {items.length ? <TextLink label="Open the pipeline ›" onPress={() => router.push('/more/hiring')} /> : null}
    </Card>
  );
}

function Funnel({ d }: { d: HiringInsights }) {
  const top = Math.max(1, d.funnel[0]?.n ?? 1);
  return (
    <Card style={{ gap: 10 }}>
      <Label>{`Funnel · ${d.total} candidate${d.total === 1 ? '' : 's'}`}</Label>
      {d.funnel.map((s, i) => {
        const prev = i > 0 ? d.funnel[i - 1].n : null;
        const kept = prev ? Math.round((100 * s.n) / prev) : null;
        return (
          <View key={s.key} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Body size={14}>{s.label}</Body>
              <Body size={14} weight="semibold">{`${s.n}${kept != null && prev ? `  ·  ${kept}%` : ''}`}</Body>
            </View>
            <Meter value={s.n / top} tone="calm" />
          </View>
        );
      })}
      <Body muted size={12}>The % is how many of the step before made it to this step.</Body>
    </Card>
  );
}

function Speed({ d }: { d: HiringInsights }) {
  const s = d.speed;
  const items = [
    { label: 'Applied → first call', v: s.to_first_call, aim: 'aim: same day' },
    { label: 'L1 → round 2 done', v: s.l1_to_r2, aim: 'aim: within 3 days' },
    { label: 'Offer → answer', v: s.offer_answer, aim: 'aim: within 3 days' },
    { label: 'Applied → hired', v: s.to_hire, aim: s.hired_count ? `${s.hired_count} hired` : 'nobody hired yet' },
  ];
  return (
    <Card style={{ gap: 10 }}>
      <Label>Speed (middle value)</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three }}>
        {items.map((i) => (
          <View key={i.label} style={{ minWidth: 140, flex: 1, gap: 2 }}>
            <Body muted size={12}>{i.label}</Body>
            <Body weight="semibold" size={18}>{daysText(i.v)}</Body>
            <Body muted size={12}>{i.aim}</Body>
          </View>
        ))}
      </View>
    </Card>
  );
}

function Sources({ d }: { d: HiringInsights }) {
  return (
    <Card style={{ paddingVertical: Spacing.one }}>
      <View style={{ paddingTop: Spacing.two }}><Label>Best sources</Label></View>
      {d.sources.map((s, i) => (
        <Row key={s.source} first={i === 0}>
          <Body size={14} weight="medium" style={{ width: 110 }}>{sourceLabel(s.source)}</Body>
          <Body size={13} style={{ flex: 1 }}>{`${s.applied} in · ${s.passed_l1} passed L1 · ${s.round2} round 2 · ${s.offers} offer${s.offers === 1 ? '' : 's'} · ${s.hired} hired`}</Body>
          <Body size={13} muted style={{ width: 70, textAlign: 'right' }}>{s.pass_rate != null ? `${s.pass_rate}% pass` : '—'}</Body>
        </Row>
      ))}
      <Body muted size={12} style={{ paddingVertical: Spacing.two }}>“% pass” is of those who had the L1 call. Spend your time and money on the sources at the top.</Body>
    </Card>
  );
}

function Interviewers({ d }: { d: HiringInsights }) {
  if (!d.interviewers.length) return null;
  return (
    <Card style={{ paddingVertical: Spacing.one }}>
      <View style={{ paddingTop: Spacing.two }}><Label>Interviewer consistency (L1)</Label></View>
      {d.interviewers.map((iv, i) => (
        <Row key={iv.name} first={i === 0}>
          <View style={{ flex: 1, gap: 2 }}>
            <Body size={14} weight="medium">{iv.name}</Body>
            <Body size={13}>{`${iv.calls} call${iv.calls === 1 ? '' : 's'} · average ${iv.avg ?? '—'} · passes ${iv.proceed_pct}%${iv.spread != null ? ` · spread ±${iv.spread}` : ''}`}</Body>
            <Body size={13} muted>
              {iv.proceeds_checked ? `You agreed at round 2 on ${iv.agreed} of ${iv.proceeds_checked} they passed` : 'None of their passes has finished round 2 yet'}
            </Body>
          </View>
        </Row>
      ))}
      <Body muted size={12} style={{ paddingVertical: Spacing.two }}>
        Watch for someone who passes almost everyone, or whose passes you keep turning down in round 2: they need a calibration call with you.
      </Body>
    </Card>
  );
}

function Values({ d }: { d: HiringInsights }) {
  const v = d.values_test;
  if (!v.done) return null;
  return (
    <Card style={{ gap: 6 }}>
      <Label>Values test</Label>
      <Body size={14}>{`${v.done} taken · average ${v.avg_pct ?? '—'}/100`}</Body>
      <Body size={13} muted>{`${v.advance} advance · ${v.borderline} borderline · ${v.decline} decline`}</Body>
    </Card>
  );
}
