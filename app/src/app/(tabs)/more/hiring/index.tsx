import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, View } from 'react-native';

import { HiringGate } from '@/components/hiring-gate';
import { BigNumber, Body, Button, Card, Chip, ChipPicker, Empty, ErrorText, Header, Label, LinkRow, Loading, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import type { HiringStage } from '@/lib/database.types';
import { ROAD, SIDE, STAGE_LABEL, VERDICT_LABEL, sourceLabel, dayText } from '@/lib/hiring/labels';
import { careersLink } from '@/lib/hiring/links';
import { usePipeline, usePositions, type PipelineRow } from '@/lib/hiring/queries';

/** The hiring desk: every candidate by stage, newest activity first. */
export default function HiringPipeline() {
  return (
    <HiringGate title="Hiring">
      <Pipeline />
    </HiringGate>
  );
}

function Pipeline() {
  const { isOwner } = useAuth();
  const positions = usePositions();
  const pipeline = usePipeline();
  const [pos, setPos] = useState<string>('all');
  const [showSide, setShowSide] = useState(false);
  const [weekAgo] = useState(() => Date.now() - 7 * 86400_000);

  const titles = useMemo(() => new Map((positions.data ?? []).map((p) => [p.id, p.title])), [positions.data]);
  const rows = useMemo(() => (pipeline.data ?? []).filter((r) => pos === 'all' || r.position_id === pos), [pipeline.data, pos]);
  const byStage = (s: HiringStage) => rows.filter((r) => r.stage === s);

  if (positions.isLoading || pipeline.isLoading) return <Loading />;
  const open = (positions.data ?? []).filter((p) => p.status === 'open');
  const filterOptions = [
    { value: 'all', label: 'All positions' },
    ...(positions.data ?? []).filter((p) => p.status === 'open' || rows.some((r) => r.position_id === p.id)).map((p) => ({ value: p.id, label: p.title })),
  ];

  return (
    <Screen nested>
      <Header
        eyebrow="Hiring"
        title="Pipeline"
        right={<Button size="small" label="+ Add candidate" onPress={() => router.push('/more/hiring/add')} />}
      />
      <ErrorText>{pipeline.error?.message ?? positions.error?.message}</ErrorText>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Stat label="Open positions" value={open.length} />
        <Stat label="New this week" value={rows.filter((r) => new Date(r.created_at).getTime() >= weekAgo).length} />
        <Stat label="Tests done" value={rows.filter((r) => r.values?.submitted_at && !r.l1).length} />
        <Stat label="Waiting for L1" value={byStage('new').length + byStage('values').length + byStage('l1').length} />
        <Stat label="In round 2" value={byStage('l2').length} />
        <Stat label="Offers out" value={byStage('offer').length} />
      </View>

      {filterOptions.length > 2 ? <ChipPicker options={filterOptions} value={pos} onChange={setPos} /> : null}

      {!rows.length ? (
        <Empty title="No candidates yet" detail="Add the first one with “+ Add candidate”. Every person you add gets the same questions and the same scoring." />
      ) : null}

      {ROAD.map((s) => (
        <StageCard key={s} stage={s} rows={byStage(s)} titles={titles} />
      ))}

      <Button
        variant="secondary"
        label={showSide ? 'Hide hold, pool and not selected' : `On hold (${byStage('hold').length}) · Talent pool (${byStage('pool').length}) · Not selected (${byStage('rejected').length})`}
        onPress={() => setShowSide((v) => !v)}
      />
      {showSide ? SIDE.map((s) => <StageCard key={s} stage={s} rows={byStage(s)} titles={titles} />) : null}

      <Label style={{ marginTop: Spacing.two, marginLeft: Spacing.one }}>Hiring bibles</Label>
      <Card style={{ paddingVertical: Spacing.one }}>
        <LinkRow first title="Positions" detail="Each role’s bible: questions, ideal answers, red flags, round 2, job links" onPress={() => router.push('/more/hiring/positions')} />
        <LinkRow title="Careers page" detail="What candidates see on our website" onPress={() => Linking.openURL(careersLink()).catch(() => undefined)} />
        {isOwner ? <LinkRow title="Insights" detail="Funnel, best sources, time to hire, interviewer consistency" onPress={() => router.push('/more/hiring/insights')} /> : null}
        {isOwner ? <LinkRow title="Interviewers" detail="Who can take L1 calls and see candidates" onPress={() => router.push('/more/hiring/team')} /> : null}
        {isOwner ? <LinkRow title="Reference library" detail="The original kit, read-only, for you only" onPress={() => router.push('/more/hiring/reference')} /> : null}
      </Card>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card style={{ flexGrow: 1, flexBasis: 150, gap: 2 }}>
      <Label>{label}</Label>
      <BigNumber>{value}</BigNumber>
    </Card>
  );
}

function StageCard({ stage, rows, titles }: { stage: HiringStage; rows: PipelineRow[]; titles: Map<string, string> }) {
  if (!rows.length && (stage === 'values' || SIDE.includes(stage))) return null;
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: Spacing.one }}>
        <Label>{STAGE_LABEL[stage]}</Label>
        <Label>{rows.length}</Label>
      </View>
      <Card style={{ paddingVertical: rows.length ? Spacing.one : Spacing.three }}>
        {rows.length ? (
          rows.map((r, i) => (
            <LinkRow
              key={r.id}
              first={i === 0}
              title={r.candidate.name}
              detail={`${titles.get(r.position_id) ?? 'Position'} · ${sourceLabel(r.candidate.source)} · ${dayText(r.updated_at)}`}
              right={<RowChip row={r} />}
              onPress={() => router.push({ pathname: '/more/hiring/candidate', params: { id: r.id } })}
            />
          ))
        ) : (
          <Body muted size={13}>Nobody here.</Body>
        )}
      </Card>
    </View>
  );
}

function RowChip({ row }: { row: PipelineRow }) {
  if (row.stage === 'hired') return <Chip tone="calm">{row.joined_on ? `Joins ${dayText(row.joined_on)}` : 'Hired'}</Chip>;
  if (row.stage === 'offer') return <Chip tone="calm">Offer sent</Chip>;
  const l2 = row.l2;
  if (l2) {
    if (l2.status === 'draft') return <Chip tone="neutral">Round 2 in progress</Chip>;
    if (l2.task_verdict === 'reject') return <Chip tone="attention">Task not passed</Chip>;
    return <Chip tone={l2.band === 'C' ? 'attention' : l2.band === 'B' ? 'neutral' : 'calm'}>{`R2 ${l2.band ?? '—'} · ${Math.round(l2.weighted ?? 0)}`}</Chip>;
  }
  const l1 = row.l1;
  const v = row.values;
  if (!l1) {
    if (v?.submitted_at && v.verdict) {
      const tone = v.terminated || v.verdict === 'decline' || v.integrity === 'suspect' ? 'attention' : v.verdict === 'borderline' || v.integrity === 'review' ? 'neutral' : 'calm';
      return <Chip tone={tone}>{`Test: ${VERDICT_LABEL[v.verdict]} ${v.pct ?? 0}`}</Chip>;
    }
    if (v) return <Chip tone="neutral">Test started</Chip>;
    return row.stage === 'new' ? <Chip tone="neutral">{row.via === 'careers' ? 'Test pending' : 'Call due'}</Chip> : null;
  }
  if (l1.status === 'draft') return <Chip tone="neutral">Call in progress</Chip>;
  if (l1.gate_reasons.length) return <Chip tone="attention">Knockout</Chip>;
  return <Chip tone={l1.band === 'C' ? 'attention' : l1.band === 'B' ? 'neutral' : 'calm'}>{`${l1.band ?? '—'} · ${Math.round(l1.weighted ?? 0)}`}</Chip>;
}
