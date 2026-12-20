import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { HiringGate } from '@/components/hiring-gate';
import { BigNumber, Body, Button, Card, Chip, Empty, ErrorText, Field, Header, Label, Loading, Meter, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import type { HiringL1, HiringPosition, HiringStage } from '@/lib/database.types';
import { ROAD, STAGE_LABEL, dayText, sourceLabel } from '@/lib/hiring/labels';
import { MESSAGE_LABEL, callPhone, messageText, messagesFor, openWhatsApp, type MessageKind } from '@/lib/hiring/messages';
import { useAddNote, useApplication, usePosition, useSetStage } from '@/lib/hiring/queries';
import { AREAS, AREA_LABEL, BAND_TEXT, DECISION_LABEL, WEIGHTS, rupees } from '@/lib/hiring/scoring';

export default function CandidateScreen() {
  return (
    <HiringGate title="Candidate">
      <Candidate />
    </HiringGate>
  );
}

function Candidate() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isOwner } = useAuth();
  const data = useApplication(id);
  const position = usePosition(data.data?.app.position_id);
  const setStage = useSetStage();
  const addNote = useAddNote();
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (data.isLoading || position.isLoading) return <Loading />;
  if (!data.data || !position.data) return <Screen nested><ErrorText>{data.error?.message ?? 'Candidate not found.'}</ErrorText></Screen>;
  const { app, candidate, l1, events } = data.data;
  const pos = position.data;

  const move = (stage: HiringStage, label: string) =>
    setStage.mutate({ app: app.id, stage, note: label }, { onError: (e) => setError(e.message) });

  const sendMessage = (kind: MessageKind) => {
    const text = messageText(kind, candidate.name, pos.title);
    openWhatsApp(candidate.phone, text).catch(() => undefined);
    addNote.mutate({ app: app.id, kind: 'message', note: `WhatsApp: ${MESSAGE_LABEL[kind]}` });
  };

  const callOpen = app.stage === 'new' || app.stage === 'values' || app.stage === 'l1';
  const closed = app.stage === 'hired' || app.stage === 'rejected';

  return (
    <Screen nested>
      <Header eyebrow={pos.title} title={candidate.name} />
      <Body muted>
        {[candidate.city, app.profile === 'fresher' ? 'Fresher' : 'Experienced', `via ${sourceLabel(candidate.source)}`, `added ${dayText(app.created_at)}`].filter(Boolean).join(' · ')}
      </Body>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Button size="small" variant="secondary" label={`Call ${candidate.phone}`} onPress={() => callPhone(candidate.phone).catch(() => undefined)} /></View>
        <View style={{ flex: 1 }}><Button size="small" variant="secondary" label="WhatsApp" onPress={() => openWhatsApp(candidate.phone, '').catch(() => undefined)} /></View>
      </View>

      <Road stage={app.stage} />

      <Card style={{ gap: 8 }}>
        <Label>Pay</Label>
        <Body>{`Now ${rupees(app.current_ctc)} · expects ${rupees(app.expected_ctc)}${app.notice_days != null ? ` · notice ${app.notice_days} days` : ''}`}</Body>
        <PayCheck pos={pos} expected={app.expected_ctc} />
        {candidate.notes ? <Body muted size={13}>{candidate.notes}</Body> : null}
      </Card>

      {l1 ? <L1Card l1={l1} profile={app.profile} /> : null}

      <Card style={{ gap: 10 }}>
        <Label>Next step</Label>
        {callOpen ? (
          <>
            <Body>{l1?.status === 'draft' ? 'The L1 call was started. Carry on where you left off.' : 'Ready for the L1 call (about 20 minutes).'}</Body>
            <Button label={l1?.status === 'draft' ? 'Continue L1 call' : 'Start L1 call'} onPress={() => router.push({ pathname: '/more/hiring/call', params: { id: app.id } })} />
          </>
        ) : app.stage === 'l2' ? (
          <Body>{`Round 2 with the owner: ${pos.l2_kind === 'roleplay' ? 'a role play' : pos.l2_kind === 'written' ? 'a written task' : 'a hands-on task'}. The round 2 scorecard comes in the next phase; for now note the result below.`}</Body>
        ) : app.stage === 'offer' ? (
          <Body>Offer made. Mark hired when they accept and give a joining date.</Body>
        ) : closed ? (
          <Body muted>{app.stage === 'hired' ? 'Hired.' : 'Not selected.'}</Body>
        ) : (
          <Body>{STAGE_LABEL[app.stage]}. You can bring them back when the time is right.</Body>
        )}

        {!closed ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {app.stage !== 'hold' ? <Button size="small" variant="secondary" label="Hold" onPress={() => move('hold', 'Put on hold')} /> : null}
            {app.stage !== 'pool' ? <Button size="small" variant="secondary" label="Talent pool" onPress={() => move('pool', 'Moved to talent pool')} /> : null}
            {app.stage === 'hold' || app.stage === 'pool' ? (
              <Button size="small" variant="secondary" label={l1?.status === 'done' ? 'Back to round 2' : 'Back to L1'} onPress={() => move(l1?.status === 'done' ? 'l2' : 'l1', 'Brought back')} />
            ) : null}
            {isOwner && app.stage === 'l2' ? <Button size="small" label="Make offer" onPress={() => move('offer', 'Offer made')} /> : null}
            {isOwner && app.stage === 'offer' ? <Button size="small" label="Mark hired" onPress={() => move('hired', 'Accepted the offer')} /> : null}
            <Button size="small" variant="urgent" label="Not selected" onPress={() => move('rejected', 'Not selected')} />
          </View>
        ) : null}
        <ErrorText>{error ?? setStage.error?.message}</ErrorText>
      </Card>

      {messagesFor(app.stage).length ? (
        <Card style={{ gap: 10 }}>
          <Label>WhatsApp message (ready)</Label>
          {messagesFor(app.stage).map((k) => (
            <View key={k} style={{ gap: 6 }}>
              <Body size={14} muted>{`“${messageText(k, candidate.name, pos.title)}”`}</Body>
              <Button size="small" variant="secondary" label={`Send: ${MESSAGE_LABEL[k]}`} onPress={() => sendMessage(k)} />
            </View>
          ))}
        </Card>
      ) : null}

      <Label style={{ marginLeft: Spacing.one }}>Timeline</Label>
      <Card style={{ paddingVertical: Spacing.one }}>
        {events.length ? (
          events.map((e, i) => (
            <Row key={e.id} first={i === 0}>
              <Body muted size={13} style={{ width: 56 }}>{dayText(e.at)}</Body>
              <Body size={14} style={{ flex: 1 }}>{e.detail || e.kind}</Body>
            </Row>
          ))
        ) : (
          <Empty title="Nothing yet" />
        )}
      </Card>
      <Field label="Add a note" value={note} onChangeText={setNote} multiline />
      <Button
        variant="secondary"
        label="Save note"
        disabled={!note.trim()}
        busy={addNote.isPending}
        onPress={() => addNote.mutate({ app: app.id, note }, { onSuccess: () => setNote(''), onError: (e) => setError(e.message) })}
      />
    </Screen>
  );
}

function Road({ stage }: { stage: HiringStage }) {
  const at = ROAD.indexOf(stage);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
      {ROAD.filter((s) => s !== 'values').map((s) => {
        const i = ROAD.indexOf(s);
        return <Chip key={s} tone={i === at ? 'calm' : 'neutral'}>{`${i < at ? '✓ ' : ''}${STAGE_LABEL[s]}`}</Chip>;
      })}
      {at < 0 ? <Chip tone="attention">{STAGE_LABEL[stage]}</Chip> : null}
    </View>
  );
}

function PayCheck({ pos, expected }: { pos: HiringPosition; expected: number | null }) {
  if (expected == null) return <Body muted size={13}>Expected pay not known yet. Ask on the call, after the questions; never say a number first.</Body>;
  if (pos.pay_flag_above != null && expected > pos.pay_flag_above) return <Chip tone="attention">{`Above the ${rupees(pos.pay_flag_above)} limit`}</Chip>;
  if (pos.pay_min != null && pos.pay_max != null) {
    return <Chip tone={expected <= pos.pay_max ? 'calm' : 'neutral'}>{expected <= pos.pay_max ? 'Inside the range' : 'Above the range'}</Chip>;
  }
  return <Body muted size={13}>Set the pay range in the position to check this automatically.</Body>;
}

function L1Card({ l1, profile }: { l1: HiringL1; profile: 'experienced' | 'fresher' }) {
  const c = useTheme();
  const w = WEIGHTS[profile];
  const pct: Record<string, number | null> = { will: l1.will_pct, values: l1.values_pct, results: l1.results_pct, skills: l1.skills_pct };
  const knocked = l1.gate_reasons.length > 0;
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Label>{l1.status === 'done' ? 'L1 result' : 'L1 call · in progress'}</Label>
        {l1.decision ? <Chip tone={l1.decision === 'proceed' ? 'calm' : l1.decision === 'hold' ? 'neutral' : 'attention'}>{DECISION_LABEL[l1.decision]}</Chip> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
        <BigNumber tone={knocked || l1.band === 'C' ? 'attention' : undefined}>{l1.weighted != null ? Math.round(l1.weighted) : '—'}</BigNumber>
        <Body muted>/ 100</Body>
      </View>
      <Body weight="medium">{knocked ? 'Knockout — cannot go forward' : l1.band ? BAND_TEXT[l1.band] : 'Not scored yet'}</Body>
      {AREAS.map((a) => (
        <View key={a} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Body size={13} style={{ width: 110 }}>{`${AREA_LABEL[a]} · ${Math.round(w[a] * 100)}%`}</Body>
          <Meter value={(pct[a] ?? 0) / 100} tone={pct[a] != null && pct[a]! < 50 ? 'attention' : 'calm'} />
          <Body size={13} style={{ width: 44, textAlign: 'right' }}>{pct[a] != null ? `${Math.round(pct[a]!)}%` : '—'}</Body>
        </View>
      ))}
      {knocked ? l1.gate_reasons.map((g) => <Body key={g} size={13} style={{ color: c.attentionText }}>{`✕ ${g}`}</Body>) : <Body size={13} muted>✓ No knockouts</Body>}
      {l1.summary ? <Body size={14}>{l1.summary}</Body> : null}
    </Card>
  );
}
