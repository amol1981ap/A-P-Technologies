import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { HiringGate } from '@/components/hiring-gate';
import { BigNumber, Body, Button, Card, Chip, Empty, ErrorText, Field, Header, Label, Loading, Meter, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/calc';
import type { HiringApplication, HiringL1, HiringL2, HiringOffer, HiringPosition, HiringStage, HiringValues } from '@/lib/database.types';
import { INTEGRITY_LABEL, LANG_LABEL, ROAD, STAGE_LABEL, VERDICT_LABEL, VERDICT_TEXT, dayText, eventText, sourceLabel } from '@/lib/hiring/labels';
import { copyOrShare, testLink } from '@/lib/hiring/links';
import { MESSAGE_LABEL, callPhone, messageText, messagesFor, openWhatsApp, type MessageKind } from '@/lib/hiring/messages';
import { cvLink, useAddNote, useApplication, useCanL2, usePosition, useSetStage, useValuesItems, useValuesReset } from '@/lib/hiring/queries';
import { L2_DECISION_LABEL, TASK_KIND_LABEL, TASK_VERDICT_TEXT, WALK_BAND_TEXT } from '@/lib/hiring/round2';
import { useTeam } from '@/lib/queries';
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
  const canL2 = useCanL2();
  const data = useApplication(id);
  const position = usePosition(data.data?.app.position_id);
  const setStage = useSetStage();
  const addNote = useAddNote();
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (data.isLoading || position.isLoading) return <Loading />;
  if (!data.data || !position.data) return <Screen nested><ErrorText>{data.error?.message ?? 'Candidate not found.'}</ErrorText></Screen>;
  const { app, candidate, l1, events, values, l2, offer } = data.data;
  const pos = position.data;

  const move = (stage: HiringStage, label: string) =>
    setStage.mutate({ app: app.id, stage, note: label }, { onError: (e) => setError(e.message) });

  const link = testLink(app.test_token);
  const testDone = !!values?.submitted_at;
  const sendMessage = (kind: MessageKind) => {
    const text = messageText(kind, candidate.name, pos.title, link);
    openWhatsApp(candidate.phone, text).catch(() => undefined);
    addNote.mutate({ app: app.id, kind: 'message', note: `WhatsApp: ${MESSAGE_LABEL[kind]}` });
  };

  const callOpen = app.stage === 'new' || app.stage === 'values' || app.stage === 'l1';
  const closed = app.stage === 'hired' || app.stage === 'rejected';

  return (
    <Screen nested>
      <Header eyebrow={pos.title} title={candidate.name} />
      <Body muted>
        {[
          candidate.city,
          app.profile === 'fresher' ? 'Fresher' : app.experience_years != null ? `${app.experience_years} yrs experience` : 'Experienced',
          `via ${sourceLabel(candidate.source)}`,
          `${app.via === 'careers' ? 'applied' : 'added'} ${dayText(app.created_at)}`,
        ].filter(Boolean).join(' · ')}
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

      <ApplyCard app={app} email={candidate.email} />

      <ValuesCard values={values} app={app} link={link} onSend={() => sendMessage('values_invite')} />

      {l1 ? <L1Card l1={l1} profile={app.profile} /> : null}

      {l2 ? <L2Card l2={l2} total={pos.l2_groups.length} /> : null}

      {offer ? <OfferCard offer={offer} /> : null}

      {app.stage === 'hired' ? <HiredCard app={app} /> : null}

      <Card style={{ gap: 10 }}>
        <Label>Next step</Label>
        {callOpen ? (
          <>
            <Body>{l1?.status === 'draft' ? 'The L1 call was started. Carry on where you left off.' : 'Ready for the L1 call (about 20 minutes).'}</Body>
            <Button label={l1?.status === 'draft' ? 'Continue L1 call' : 'Start L1 call'} onPress={() => router.push({ pathname: '/more/hiring/call', params: { id: app.id } })} />
          </>
        ) : app.stage === 'l2' ? (
          l2?.status === 'done' ? (
            isOwner ? (
              <>
                <Body>{`Round 2 is finished${l2.decision ? ` · ${L2_DECISION_LABEL[l2.decision]}` : ''}. Prepare the offer: the letters are made from it.`}</Body>
                <Button label={offer ? 'Open the offer' : 'Prepare the offer'} onPress={() => router.push({ pathname: '/more/hiring/offer', params: { id: app.id } })} />
              </>
            ) : (
              <Body>Round 2 is finished. The owner makes the offer.</Body>
            )
          ) : (
            <>
              <Body>{`Round 2: ${TASK_KIND_LABEL[pos.l2_kind].toLowerCase()} and the career walk (about 60 minutes).`}</Body>
              {canL2 ? (
                <Button label={l2 ? 'Continue round 2' : 'Start round 2'} onPress={() => router.push({ pathname: '/more/hiring/round2', params: { id: app.id } })} />
              ) : (
                <Body muted size={13}>The owner takes round 2.</Body>
              )}
            </>
          )
        ) : app.stage === 'offer' ? (
          isOwner ? (
            <>
              <Body>{offer?.status === 'accepted' ? 'Offer accepted. Finish the joining steps: login, Academy path and first week.' : 'Offer sent. Record the answer when they reply.'}</Body>
              {offer?.status === 'accepted' ? (
                <Button label="Joining steps ›" onPress={() => router.push({ pathname: '/more/hiring/hire', params: { id: app.id } })} />
              ) : (
                <Button label="Open the offer" onPress={() => router.push({ pathname: '/more/hiring/offer', params: { id: app.id } })} />
              )}
            </>
          ) : (
            <Body>Offer made. Waiting for the candidate’s answer.</Body>
          )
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
            <Button size="small" variant="urgent" label="Not selected" onPress={() => move('rejected', 'Not selected')} />
          </View>
        ) : null}
        <ErrorText>{error ?? setStage.error?.message}</ErrorText>
      </Card>

      {messagesFor(app.stage, testDone).length ? (
        <Card style={{ gap: 10 }}>
          <Label>WhatsApp message (ready)</Label>
          {messagesFor(app.stage, testDone).map((k) => (
            <View key={k} style={{ gap: 6 }}>
              <Body size={14} muted>{`“${messageText(k, candidate.name, pos.title, link)}”`}</Body>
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
              <Body size={14} style={{ flex: 1 }}>{eventText(e)}</Body>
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

/** What the candidate told us on the careers page, and their CV. */
function ApplyCard({ app, email }: { app: HiringApplication; email: string | null }) {
  const [err, setErr] = useState<string | null>(null);
  const lines = [
    app.current_work ? `Now: ${app.current_work}` : '',
    email ? `Email: ${email}` : '',
  ].filter(Boolean);
  if (!lines.length && !app.apply_note && !app.cv_path) return null;
  return (
    <Card style={{ gap: 8 }}>
      <Label>{app.via === 'careers' ? 'From the application' : 'Details'}</Label>
      {lines.map((l) => <Body key={l} size={14}>{l}</Body>)}
      {app.apply_note ? <Body size={14} muted>{`“${app.apply_note}”`}</Body> : null}
      {app.cv_path ? (
        <Button size="small" variant="secondary" label="Open CV" onPress={() => cvLink(app.cv_path!).then((u) => Linking.openURL(u)).catch((e) => setErr(e.message))} />
      ) : null}
      <ErrorText>{err}</ErrorText>
    </Card>
  );
}

const STALE_MS = 45 * 60_000;

/** The online values test: not sent yet, in progress, or the result with the written answers. */
function ValuesCard({ values, app, link, onSend }: { values: HiringValues | null; app: HiringApplication; link: string; onSend: () => void }) {
  const c = useTheme();
  const reset = useValuesReset();
  const items = useValuesItems(!!values?.submitted_at);
  const [copied, setCopied] = useState<string | null>(null);
  const [showWritten, setShowWritten] = useState(false);
  // Started-at age, worked out once when the card opens (not on every render).
  const [now] = useState(() => Date.now());

  const early = app.stage === 'new' || app.stage === 'values' || app.stage === 'l1';
  if (!values && !early) return null;

  const retake = (
    <Button
      size="small"
      variant="secondary"
      label={values?.submitted_at ? 'Allow a retake (clears this result)' : 'Allow a retake'}
      busy={reset.isPending}
      onPress={() => reset.mutate(app.id)}
    />
  );

  if (!values || !values.submitted_at) {
    const started = values ? new Date(values.started_at).getTime() : null;
    const stale = started != null && now - started > STALE_MS;
    return (
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Label>Values test</Label>
          <Chip tone={stale ? 'attention' : 'neutral'}>{!values ? 'Not taken' : stale ? 'Interrupted' : 'In progress'}</Chip>
        </View>
        <Body size={14}>
          {!values
            ? '30 minutes online, in English, Hindi or Marathi. Send the link before the L1 call.'
            : stale
              ? `Started ${dayText(values.started_at)} but not finished. If they had a genuine problem, allow a retake.`
              : 'They are taking the test now.'}
        </Body>
        {!values ? (
          <>
            <Body size={13} muted>{link}</Body>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}><Button size="small" label="Send on WhatsApp" onPress={onSend} /></View>
              <View style={{ flex: 1 }}>
                <Button size="small" variant="secondary" label={copied ?? 'Copy link'} onPress={() => copyOrShare(link).then((r) => setCopied(r === 'copied' ? 'Copied ✓' : r === 'shared' ? 'Shared ✓' : 'Could not copy'))} />
              </View>
            </View>
          </>
        ) : stale ? retake : null}
        <ErrorText>{reset.error?.message}</ErrorText>
      </Card>
    );
  }

  const v = values;
  const verdict = v.verdict ?? 'decline';
  const byCode = new Map((items.data ?? []).map((i) => [i.code, i]));
  const flags = v.flags.map((f) => {
    const [code, rest] = f.split('.');
    const theme = byCode.get(code)?.theme || code.toUpperCase();
    return rest?.startsWith('most') ? `${theme}: chose the answer against our values as “most like me”` : `${theme}: chose the answer that matches our values as “least like me”`;
  });
  const minutes = v.seconds != null ? Math.round(v.seconds / 60) : null;

  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Label>Values test</Label>
        <Chip tone={verdict === 'advance' ? 'calm' : verdict === 'borderline' ? 'neutral' : 'attention'}>{VERDICT_LABEL[verdict]}</Chip>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
        <BigNumber tone={verdict === 'decline' ? 'attention' : undefined}>{v.pct ?? 0}</BigNumber>
        <Body muted>/ 100</Body>
      </View>
      <Body weight="medium">{v.terminated ? 'The test ended early: they left the test screen twice.' : VERDICT_TEXT[verdict]}</Body>
      <Body size={13} muted>
        {[LANG_LABEL[v.lang], minutes != null ? `${minutes} min` : null, `done ${dayText(v.submitted_at!)}`].filter(Boolean).join(' · ')}
      </Body>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Body size={14}>Integrity</Body>
        <Chip tone={v.integrity === 'clean' ? 'calm' : v.integrity === 'review' ? 'neutral' : 'attention'}>{INTEGRITY_LABEL[v.integrity ?? 'review']}</Chip>
      </View>
      {v.integrity_notes.map((n) => <Body key={n} size={13} style={{ color: v.integrity === 'clean' ? c.textSecondary : c.attentionText }}>{`• ${n}`}</Body>)}

      {flags.length ? (
        <View style={{ gap: 4 }}>
          <Body size={14} weight="medium">Against our values</Body>
          {flags.map((f) => <Body key={f} size={13} style={{ color: c.attentionText }}>{`✕ ${f}`}</Body>)}
        </View>
      ) : (
        <Body size={13} muted>✓ No trap answers picked</Body>
      )}

      <Button size="small" variant="secondary" label={showWritten ? 'Hide written answers' : 'Read the 3 written answers'} onPress={() => setShowWritten((x) => !x)} />
      {showWritten
        ? (['w1', 'w2', 'w3'] as const).map((id) => (
            <View key={id} style={{ gap: 4 }}>
              <Body size={13} weight="semibold">{byCode.get(id)?.stem.en ?? id.toUpperCase()}</Body>
              <Body size={14}>{v.written[id]?.trim() || '— (no answer)'}</Body>
            </View>
          ))
        : null}
      {retake}
      <ErrorText>{reset.error?.message}</ErrorText>
    </Card>
  );
}

function L2Card({ l2, total }: { l2: HiringL2; total: number }) {
  const c = useTheme();
  const pct = (v: number | null) => (v != null ? `${Math.round(v)}%` : '—');
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Label>{l2.status === 'done' ? 'Round 2 result' : 'Round 2 · in progress'}</Label>
        {l2.decision ? <Chip tone={l2.decision === 'offer' ? 'calm' : l2.decision === 'hold' ? 'neutral' : 'attention'}>{L2_DECISION_LABEL[l2.decision]}</Chip> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Body size={14} style={{ flex: 1 }}>{`${TASK_KIND_LABEL[l2.task_kind]} · ${l2.task_passed ?? 0} of ${total} groups passed`}</Body>
        {l2.task_verdict ? <Chip tone={l2.task_verdict === 'proceed' ? 'calm' : l2.task_verdict === 'hold' ? 'neutral' : 'attention'}>{l2.task_consent === 'no' ? 'Refused' : l2.task_knockout ? 'Knockout' : TASK_VERDICT_TEXT[l2.task_verdict]}</Chip> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
        <BigNumber tone={l2.band === 'C' ? 'attention' : undefined}>{l2.weighted != null ? Math.round(l2.weighted) : '—'}</BigNumber>
        <Body muted>/ 100 career walk</Body>
      </View>
      <Body weight="medium">{l2.integrity_ko ? 'Integrity knockout → C · do not hire' : l2.band ? WALK_BAND_TEXT[l2.band] : 'Not scored yet'}</Body>
      <Body size={13} muted>{`Will ${pct(l2.will_pct)} · Values ${pct(l2.values_pct)} · Results ${pct(l2.results_pct)} · roles ${l2.a_roles} A / ${l2.b_roles} B / ${l2.c_roles} C · boss ${l2.avg_boss ?? '—'}`}</Body>
      {l2.strengths ? <Body size={14}>{`+ ${l2.strengths}`}</Body> : null}
      {l2.concerns ? <Body size={14} style={{ color: c.attentionText }}>{`− ${l2.concerns}`}</Body> : null}
      {l2.recommendation ? <Body size={14} weight="medium">{l2.recommendation}</Body> : null}
    </Card>
  );
}

function OfferCard({ offer }: { offer: HiringOffer }) {
  const label = { draft: 'Draft', sent: 'Sent', accepted: 'Accepted', declined: 'Declined' }[offer.status];
  return (
    <Card style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Label>{`Offer · ${offer.ref_no}`}</Label>
        <Chip tone={offer.status === 'accepted' ? 'calm' : offer.status === 'declined' ? 'attention' : 'neutral'}>{label}</Chip>
      </View>
      <Body size={14}>{`${offer.designation} · ${rupees(offer.monthly_salary)} a month · joining ${formatDate(offer.joining_date)}`}</Body>
      {offer.status === 'declined' && offer.decline_reason ? <Body size={13} muted>{`Reason: ${offer.decline_reason}`}</Body> : null}
    </Card>
  );
}

function HiredCard({ app }: { app: HiringApplication }) {
  const team = useTeam();
  const who = (team.data ?? []).find((p) => p.id === app.hired_user_id);
  return (
    <Card style={{ gap: 8 }}>
      <Label>Joined</Label>
      <Body size={14}>{`${app.joined_on ? `Joining ${formatDate(app.joined_on)}` : 'Hired'}${who ? ` · Control Centre login: ${who.full_name}${who.phone ? ` (${who.phone})` : ''}` : ''}`}</Body>
      <Body size={13} muted>Their Academy path and first-week tasks start on the joining date.</Body>
    </Card>
  );
}
