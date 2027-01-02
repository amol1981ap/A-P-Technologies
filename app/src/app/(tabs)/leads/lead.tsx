import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Modal, View } from 'react-native';

import { Body, Button, Card, Chip, ChipPicker, ErrorText, Field, Label, Loading, Notice, Screen, Segmented } from '@/components/ui';
import { LeadReadCard } from '@/components/brain';
import { useCalling } from '@/components/calling';
import { MoveDialog } from '@/components/lead-board';
import { OUTCOME_LABEL, STAGE_LABEL, dialNumber, formatDay, formatDuration, salesDay } from '@/constants/sales';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { useLeadCalls, useStageChanges } from '@/lib/calling';
import type { Lead, LeadScore, LeadSource } from '@/lib/database.types';
import { blankToNull, useCompany, useParties, useTeam } from '@/lib/queries';
import { scoreLead } from '@/lib/scoring';
import {
  LEAD_SOURCE_LABEL,
  QUOTE_STATUS_LABEL,
  useCreateQuoteFromLead,
  useLead,
  useQuotes,
  useLeads,
  useReopenLead,
  useSaveLead,
  useWhatsAppMessages,
} from '@/lib/sales-queries';
import { last10, readEnquiry } from '@/lib/whatsapp-text';

const ROLES = ['Contractor', 'Developer / Builder', 'Consultant', 'Government', 'Dealer', 'Other'];
const PROJECTS = ['Highway / NHAI', 'Drainage', 'Sewage / STP', 'Coastal', 'Industrial flooring', 'Building', 'Other'];
const SOURCES = (Object.keys(LEAD_SOURCE_LABEL) as LeadSource[]).map((s) => ({ value: s, label: LEAD_SOURCE_LABEL[s] }));
const toOpts = (a: string[]) => a.map((v) => ({ value: v, label: v }));

export default function LeadScreen() {
  const { id, shared } = useLocalSearchParams<{ id?: string; shared?: string }>();
  const { data: existing, isLoading } = useLead(id);
  if (id && (isLoading || !existing)) return <Loading />;
  const text = !id && typeof shared === 'string' ? shared.slice(0, 4000) : '';
  return <LeadForm key={existing?.id ?? `new-${text.length}`} existing={existing ?? null} shared={text} />;
}

/** A new lead made from a shared WhatsApp message starts with what the message says. */
function fromShared(text: string): Partial<Lead> | null {
  if (!text.trim()) return null;
  const r = readEnquiry(text);
  return {
    contact_name: r.contact_name ?? '',
    phone: r.phone,
    buyer_role: r.buyer_role,
    project_type: r.project_type,
    location: r.location,
    quantity_note: r.quantity_note,
    source: 'whatsapp',
    notes: `Shared from WhatsApp:\n${text}`.slice(0, 1000),
  };
}

function LeadForm({ existing, shared }: { existing: Lead | null; shared: string }) {
  const start = existing ?? fromShared(shared);
  const save = useSaveLead();
  const calling = useCalling();
  const c = useTheme();
  const { isOwner } = useAuth();
  const team = useTeam();
  const calls = useLeadCalls(existing?.id);
  const stages = useStageChanges(existing?.id);
  const [moving, setMoving] = useState(false);
  const [owner, setOwner] = useState<string>(existing?.assigned_to ?? '');
  const createQuote = useCreateQuoteFromLead();
  const company = useCompany();
  const quotes = useQuotes();
  const consultants = useParties('consultant');
  const whatsapp = useWhatsAppMessages(existing?.id);

  const [name, setName] = useState(start?.contact_name ?? '');
  const [org, setOrg] = useState(start?.company ?? '');
  const [phone, setPhone] = useState(start?.phone ?? '');
  const [role, setRole] = useState<string | null>(start?.buyer_role ?? null);
  const [project, setProject] = useState<string | null>(start?.project_type ?? null);
  const [location, setLocation] = useState(start?.location ?? '');
  const [qty, setQty] = useState(start?.quantity_note ?? '');
  const [source, setSource] = useState<LeadSource>(start?.source ?? 'phone');
  const [notes, setNotes] = useState(start?.notes ?? '');
  const [campaign, setCampaign] = useState(start?.campaign ?? '');
  const [influencer, setInfluencer] = useState<string | null>(existing?.influencer_id ?? null);
  const [score, setScore] = useState<LeadScore | 'auto'>(existing?.score ?? 'auto');
  const [msg, setMsg] = useState('');
  const allLeads = useLeads();
  // Someone already in the inbox with this number: open that lead instead of adding them twice.
  const sameNumber = useMemo(() => {
    const key = last10(phone);
    if (existing || !key) return null;
    return (allLeads.data ?? []).find((l) => last10(l.phone) === key) ?? null;
  }, [allLeads.data, existing, phone]);

  const closed = existing?.status === 'won' || existing?.status === 'lost';
  const reopen = useReopenLead();
  const myQuotes = (quotes.data ?? []).filter((q) => q.quote.lead_id === existing?.id);

  async function submit() {
    setMsg('');
    if (!name.trim()) return setMsg('Enter the contact name.');
    if (phone.trim() && phone.replace(/\D/g, '').length < 10) return setMsg('Phone number should have 10 digits.');
    const fields = {
      contact_name: name.trim(),
      company: blankToNull(org),
      phone: blankToNull(phone),
      buyer_role: role,
      project_type: project,
      location: blankToNull(location),
      quantity_note: blankToNull(qty),
      notes: blankToNull(notes),
      source,
      campaign: blankToNull(campaign),
      influencer_id: influencer,
    };
    try {
      await save.mutateAsync({
        id: existing?.id,
        ...fields,
        score: score === 'auto' ? scoreLead(fields) : score,
        status: existing?.status ?? 'new',
        next_follow_up: existing?.next_follow_up ?? null,
        ...(isOwner ? { assigned_to: owner || null } : {}),
      });
      router.back();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function startQuote() {
    if (!existing) return;
    setMsg('');
    try {
      const q = await createQuote.mutateAsync({ lead: existing, terms: company.data?.quote_terms ?? null });
      router.push({ pathname: '/leads/quote', params: { id: q.id } });
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function guardedReopen() {
    if (!existing) return;
    setMsg('');
    try {
      await reopen.mutateAsync({ lead: existing, hasQuotes: myQuotes.length > 0 });
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  const canCall = !!existing && !!dialNumber(existing.phone) && !closed;
  const sellers = (team.data ?? []).filter((p) => p.active && (p.role === 'owner' || p.role === 'sales'));
  const today = salesDay();
  const overdue = !!existing?.next_follow_up && existing.next_follow_up < today && !closed;

  return (
    <Screen nested>
      <Stack.Screen options={{ title: existing ? existing.company || existing.contact_name : 'New lead' }} />

      {existing ? (
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <Chip tone={existing.status === 'lost' ? 'neutral' : 'calm'}>{STAGE_LABEL[existing.status]}</Chip>
            <Body muted size={13}>{LEAD_SOURCE_LABEL[existing.source]}</Body>
          </View>
          {existing.next_step || existing.next_follow_up ? (
            <Body size={14} style={overdue ? { color: c.attentionText } : undefined}>
              Next: {[existing.next_step, existing.next_follow_up ? formatDay(existing.next_follow_up) : null].filter(Boolean).join(' · ')}
              {overdue ? ' · overdue' : ''}
            </Body>
          ) : null}
          {canCall ? (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Button label="Call" onPress={() => calling.call(existing)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label="WhatsApp" variant="secondary" onPress={() => calling.whatsapp(existing)} />
              </View>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {!closed ? (
              <View style={{ flex: 1 }}>
                <Button label="Log a call" variant="secondary" size="small" onPress={() => calling.logOnly(existing)} />
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Button label="Move stage" variant="secondary" size="small" onPress={() => setMoving(true)} />
            </View>
          </View>
          {closed ? (
            <Button label="Reopen lead" variant="secondary" size="small" onPress={() => guardedReopen()} busy={reopen.isPending} />
          ) : null}
          {!closed && myQuotes.length === 0 ? <Button label="Create quote" onPress={startQuote} busy={createQuote.isPending} /> : null}
        </Card>
      ) : null}

      {!existing && shared ? (
        <Notice>
          Filled in from the WhatsApp message. Check each field.{!phone ? ' The message has no phone number: in WhatsApp, tap the name at the top of the chat and copy the number here.' : ''}
        </Notice>
      ) : null}
      {sameNumber ? (
        <Card style={{ gap: 10 }}>
          <Body size={14}>
            {sameNumber.company || sameNumber.contact_name} is already in leads with this number ({STAGE_LABEL[sameNumber.status]}).
          </Body>
          <Button label="Open that lead" size="small" variant="secondary" onPress={() => router.replace({ pathname: '/leads/lead', params: { id: sameNumber.id } })} />
        </Card>
      ) : null}

      {existing ? <LeadReadCard leadId={existing.id} /> : null}

      {(whatsapp.data ?? []).length > 0 ? (
        <>
          <Label style={{ marginLeft: Spacing.one }}>WhatsApp</Label>
          <Card style={{ gap: 10 }}>
            {(whatsapp.data ?? []).slice(-20).map((m) => (
              <View
                key={m.id}
                style={{
                  alignSelf: m.direction === 'out' ? 'flex-end' : 'flex-start',
                  maxWidth: '88%',
                  backgroundColor: m.direction === 'out' ? c.primarySoft : c.background,
                  borderRadius: 12,
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  gap: 2,
                }}>
                <Body size={14}>{m.body || `[${m.kind}]`}</Body>
                <Body muted size={11}>
                  {m.direction === 'out' ? 'Auto-reply · ' : ''}
                  {new Date(m.received_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                  {m.ad_headline ? ` · from ad: ${m.ad_headline}` : ''}
                </Body>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {myQuotes.length > 0 ? (
        <>
          <Label style={{ marginLeft: Spacing.one }}>Quotes for this lead</Label>
          <Card style={{ gap: 10 }}>
            {myQuotes.map((q) => (
              <View key={q.quote.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Body weight="medium">{q.quote.number}</Body>
                </View>
                <Chip tone="neutral">{QUOTE_STATUS_LABEL[q.quote.status]}</Chip>
                <Button label="Open" size="small" variant="secondary" onPress={() => router.push({ pathname: '/leads/quote', params: { id: q.quote.id } })} />
              </View>
            ))}
            {!closed ? <Button label="New quote" size="small" variant="secondary" onPress={startQuote} busy={createQuote.isPending} /> : null}
          </Card>
        </>
      ) : null}

      <Label style={{ marginLeft: Spacing.one }}>Who</Label>
      <Card style={{ gap: Spacing.three }}>
        <Field label="Contact name" value={name} onChangeText={setName} autoCapitalize="words" />
        <Field label="Company" value={org} onChangeText={setOrg} autoCapitalize="words" />
        <Field label="Phone" value={phone} onChangeText={setPhone} keyboard="phone-pad" />
        <ChipPicker label="They are a" options={toOpts(ROLES)} value={role} onChange={setRole} />
        {isOwner && sellers.length > 1 ? (
          <ChipPicker
            label="Handled by"
            options={[{ value: '', label: 'Not given yet' }, ...sellers.map((p) => ({ value: p.id, label: p.full_name }))]}
            value={owner}
            onChange={setOwner}
          />
        ) : null}
      </Card>

      <Label style={{ marginLeft: Spacing.one, marginTop: Spacing.two }}>Project</Label>
      <Card style={{ gap: Spacing.three }}>
        <ChipPicker label="Type" options={toOpts(PROJECTS)} value={project} onChange={setProject} />
        <Field label="Location" value={location} onChangeText={setLocation} autoCapitalize="words" placeholder="City, State" />
        <Field label="Quantity" value={qty} onChangeText={setQty} placeholder="e.g. 8,000 m of 12 mm" />
        <ChipPicker label="Came from" options={SOURCES} value={source} onChange={setSource} />
        <Field label="Campaign (optional)" value={campaign} onChangeText={setCampaign} placeholder="Name of the ad or post" />
        {(consultants.data ?? []).length > 0 ? (
          <ChipPicker
            label="Specified or recommended by"
            options={[{ value: '', label: 'No one' }, ...(consultants.data ?? []).map((c) => ({ value: c.id, label: c.name }))]}
            value={influencer ?? ''}
            onChange={(v) => setInfluencer(v === '' ? null : v)}
          />
        ) : null}
        <Field label="Notes" value={notes} onChangeText={setNotes} multiline />
        <Segmented
          label="Priority"
          options={[
            { value: 'auto', label: 'Auto' },
            { value: 'hot', label: 'Hot' },
            { value: 'warm', label: 'Warm' },
            { value: 'cold', label: 'Cold' },
          ]}
          value={score}
          onChange={setScore}
        />
        <Body muted size={12}>Auto scores Hot when we know the buyer type, project, place and quantity.</Body>
      </Card>

      <ErrorText>{msg}</ErrorText>
      <Button label={existing ? 'Save changes' : 'Add lead'} onPress={submit} busy={save.isPending} />

      {existing && (calls.data?.length || stages.data?.length) ? (
        <>
          <Label style={{ marginLeft: Spacing.one, marginTop: Spacing.two }}>History</Label>
          <Card style={{ gap: 12 }}>
            {[
              ...(calls.data ?? []).map((x) => ({
                at: x.called_at,
                key: x.id,
                title: `Call · ${OUTCOME_LABEL[x.outcome]}${x.duration_sec ? ` · ${formatDuration(x.duration_sec)}` : ''}`,
                detail: [x.tags.join(', '), x.note, x.next_step ? `Next: ${x.next_step}${x.next_date ? ` · ${formatDay(x.next_date)}` : ''}` : null].filter(Boolean).join(' · '),
                who: x.called_by,
              })),
              ...(stages.data ?? []).map((x) => ({
                at: x.changed_at,
                key: x.id,
                title: x.from_status ? `Moved to ${STAGE_LABEL[x.to_status]}` : `Added as ${STAGE_LABEL[x.to_status]}`,
                detail: x.note ?? '',
                who: x.changed_by,
              })),
            ]
              .sort((a, b) => b.at.localeCompare(a.at))
              .slice(0, 30)
              .map((h) => (
                <View key={h.key} style={{ gap: 2 }}>
                  <Body weight="medium" size={14}>{h.title}</Body>
                  <Body muted size={12}>
                    {new Date(h.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                    {team.data?.find((p) => p.id === h.who) ? ` · ${team.data.find((p) => p.id === h.who)!.full_name}` : ''}
                  </Body>
                  {h.detail ? <Body size={13}>{h.detail}</Body> : null}
                </View>
              ))}
          </Card>
        </>
      ) : null}
      <Modal visible={moving} transparent animationType="fade" onRequestClose={() => setMoving(false)}>
        {existing && moving ? <MoveDialog lead={existing} initial={null} onClose={() => setMoving(false)} /> : null}
      </Modal>
      {existing?.status === 'lost' && existing.lost_reason ? <Notice>Lost: {existing.lost_reason}</Notice> : null}
    </Screen>
  );
}
