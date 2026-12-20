import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { HiringGate } from '@/components/hiring-gate';
import { Body, Button, Card, Chip, ErrorText, Field, Header, Label, Loading, Notice, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/calc';
import type { CompanySettings, HiringApplication, HiringCandidate, HiringOffer, HiringOfferInput, HiringOfferStatus, HiringPosition } from '@/lib/database.types';
import { LETTER_LABEL, LETTER_ORDER, lettersHtml, shareLettersPdf } from '@/lib/hiring/letters';
import { messageText, openWhatsApp } from '@/lib/hiring/messages';
import { useApplication, useOfferStatus, usePosition, useSaveOffer } from '@/lib/hiring/queries';
import { useCompany } from '@/lib/queries';

export default function OfferScreen() {
  return (
    <HiringGate title="Offer" ownerOnly>
      <Offer />
    </HiringGate>
  );
}

function Offer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useApplication(id);
  const position = usePosition(data.data?.app.position_id);
  const company = useCompany();
  if (data.isLoading || position.isLoading || company.isLoading) return <Loading />;
  if (!data.data || !position.data || !company.data) {
    return <Screen nested><ErrorText>{data.error?.message ?? company.error?.message ?? 'Not found.'}</ErrorText></Screen>;
  }
  const { app, candidate, l2, offer } = data.data;
  if (!offer && l2?.status !== 'done') {
    return (
      <Screen nested>
        <Header eyebrow="Offer" title={candidate.name} />
        <Notice>An offer is made once round 2 is finished.</Notice>
        <Button label="Open candidate" onPress={() => router.replace({ pathname: '/more/hiring/candidate', params: { id: app.id } })} />
      </Screen>
    );
  }
  return <OfferForm app={app} candidate={candidate} pos={position.data} company={company.data} offer={offer} />;
}

const isoDay = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
const addDays = (n: number) => isoDay(new Date(Date.now() + n * 86_400_000));
const validDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(s).getTime());

const STATUS_TEXT: Record<HiringOfferStatus, string> = { draft: 'Draft', sent: 'Sent', accepted: 'Accepted', declined: 'Declined' };

function OfferForm({ app, candidate, pos, company, offer }: { app: HiringApplication; candidate: HiringCandidate; pos: HiringPosition; company: CompanySettings; offer: HiringOffer | null }) {
  const { profile } = useAuth();
  const saveOffer = useSaveOffer();
  const setStatus = useOfferStatus();
  const answered = offer?.status === 'accepted' || offer?.status === 'declined';

  const [f, setF] = useState(() => ({
    designation: offer?.designation ?? pos.title,
    department: offer?.department ?? pos.department,
    reports_to: offer?.reports_to ?? (profile?.full_name ? `${profile.full_name}, Proprietor` : 'Proprietor'),
    location: offer?.location ?? pos.location,
    working_days: offer?.working_days ?? 'Monday to Saturday',
    working_hours: offer?.working_hours ?? pos.timings,
    monthly_salary: String(offer?.monthly_salary ?? app.expected_ctc ?? pos.pay_min ?? ''),
    incentive: offer?.incentive ?? pos.incentive,
    joining_date: offer?.joining_date ?? addDays(14),
    accept_by: offer?.accept_by ?? addDays(3),
    probation_days: String(offer?.probation_days ?? 90),
    notice_days: String(offer?.notice_days ?? 30),
    duties: (offer?.duties ?? pos.jd).join('\n'),
    candidate_address: offer?.candidate_address ?? candidate.city ?? '',
    signatory_name: offer?.signatory_name ?? profile?.full_name ?? '',
    signatory_title: offer?.signatory_title ?? 'Proprietor',
  }));
  const set = (k: keyof typeof f) => (t: string) => setF((x) => ({ ...x, [k]: t }));
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(!offer);

  const input = (): HiringOfferInput | string => {
    const pay = Number(f.monthly_salary.replace(/[^\d]/g, ''));
    if (!f.designation.trim()) return 'Add the designation.';
    if (!pay || pay < 1000) return 'Add the monthly salary in rupees.';
    if (!validDay(f.joining_date)) return 'Joining date must look like 2027-01-04.';
    if (f.accept_by && !validDay(f.accept_by)) return 'Accept-by date must look like 2027-01-04.';
    return {
      designation: f.designation.trim(),
      department: f.department.trim(),
      reports_to: f.reports_to.trim(),
      location: f.location.trim(),
      working_days: f.working_days.trim(),
      working_hours: f.working_hours.trim(),
      monthly_salary: pay,
      incentive: f.incentive.trim(),
      joining_date: f.joining_date,
      accept_by: f.accept_by || null,
      probation_days: Number(f.probation_days) || 0,
      notice_days: Number(f.notice_days) || 30,
      duties: f.duties.split('\n').map((d) => d.trim()).filter(Boolean),
      candidate_address: f.candidate_address.trim(),
      signatory_name: f.signatory_name.trim(),
      signatory_title: f.signatory_title.trim() || 'Proprietor',
    };
  };

  const save = async () => {
    setError(null);
    const v = input();
    if (typeof v === 'string') {
      setError(v);
      return null;
    }
    try {
      const row = await saveOffer.mutateAsync({ app: app.id, offer: v });
      setDirty(false);
      return row;
    } catch (e) {
      setError((e as Error).message);
      return null;
    }
  };

  const download = async () => {
    const row = dirty || !offer ? await save() : offer;
    if (!row) return;
    try {
      const html = lettersHtml({ company, offer: row, candidate });
      await shareLettersPdf(html, `Joining-pack-${candidate.name.replace(/\s+/g, '-')}`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const markSent = async () => {
    const row = dirty || !offer ? await save() : offer;
    if (!row) return;
    try {
      await setStatus.mutateAsync({ app: app.id, status: 'sent' });
      openWhatsApp(candidate.phone, messageText('offer_sent', candidate.name, row.designation, row.accept_by ? formatDate(row.accept_by) : '')).catch(() => undefined);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const answer = (status: 'accepted' | 'declined') =>
    setStatus.mutate({ app: app.id, status, reason: status === 'declined' ? reason : undefined }, { onError: (e) => setError(e.message) });

  const ed = !answered;
  return (
    <Screen nested>
      <Header eyebrow={offer ? `Offer · ${offer.ref_no}` : 'New offer'} title={candidate.name} right={offer ? <Chip tone={offer.status === 'accepted' ? 'calm' : offer.status === 'declined' ? 'attention' : 'neutral'}>{STATUS_TEXT[offer.status]}</Chip> : undefined} />

      {offer?.status === 'accepted' ? (
        <Card style={{ gap: 10 }}>
          <Label>Accepted</Label>
          <Body>{`${candidate.name} accepted on ${formatDate(offer.answered_at)}. Joining ${formatDate(offer.joining_date)}.`}</Body>
          {app.stage === 'hired' ? (
            <Body muted>The joining steps are done.</Body>
          ) : (
            <Button label="Joining: login, training and first week ›" onPress={() => router.push({ pathname: '/more/hiring/hire', params: { id: app.id } })} />
          )}
        </Card>
      ) : null}
      {offer?.status === 'declined' ? <Notice>{`Declined${offer.decline_reason ? `: ${offer.decline_reason}` : ''}. The candidate is in the talent pool.`}</Notice> : null}

      <Card style={{ gap: 12 }}>
        <Label>Role and pay</Label>
        <Field label="Designation" value={f.designation} onChangeText={set('designation')} editable={ed} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Field label="Department" value={f.department} onChangeText={set('department')} editable={ed} /></View>
          <View style={{ flex: 1 }}><Field label="Place of work" value={f.location} onChangeText={set('location')} editable={ed} /></View>
        </View>
        <Field label="Reports to" value={f.reports_to} onChangeText={set('reports_to')} editable={ed} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Field label="Working days" value={f.working_days} onChangeText={set('working_days')} editable={ed} /></View>
          <View style={{ flex: 1 }}><Field label="Working hours" value={f.working_hours} onChangeText={set('working_hours')} editable={ed} placeholder="9:30 am – 6:30 pm" /></View>
        </View>
        <Field
          label="Monthly salary (₹)"
          value={f.monthly_salary}
          onChangeText={set('monthly_salary')}
          keyboard="numeric"
          editable={ed}
          hint={app.expected_ctc ? `They expect ₹${app.expected_ctc.toLocaleString('en-IN')} a month${pos.pay_max ? ` · range up to ₹${pos.pay_max.toLocaleString('en-IN')}` : ''}` : undefined}
        />
        <Field label="Incentive" value={f.incentive} onChangeText={set('incentive')} editable={ed} multiline />
      </Card>

      <Card style={{ gap: 12 }}>
        <Label>Dates and terms</Label>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Field label="Joining date" value={f.joining_date} onChangeText={set('joining_date')} editable={ed} hint={validDay(f.joining_date) ? formatDate(f.joining_date) : 'YYYY-MM-DD'} /></View>
          <View style={{ flex: 1 }}><Field label="Accept by" value={f.accept_by} onChangeText={set('accept_by')} editable={ed} hint={validDay(f.accept_by) ? formatDate(f.accept_by) : 'YYYY-MM-DD'} /></View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Field label="Probation (days)" value={f.probation_days} onChangeText={set('probation_days')} keyboard="numeric" editable={ed} /></View>
          <View style={{ flex: 1 }}><Field label="Notice after confirmation (days)" value={f.notice_days} onChangeText={set('notice_days')} keyboard="numeric" editable={ed} /></View>
        </View>
        <Field label="Duties (one per line)" value={f.duties} onChangeText={set('duties')} multiline editable={ed} />
        <Field label="Candidate's address (for the letters)" value={f.candidate_address} onChangeText={set('candidate_address')} multiline editable={ed} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Field label="Signed by" value={f.signatory_name} onChangeText={set('signatory_name')} editable={ed} /></View>
          <View style={{ flex: 1 }}><Field label="Title" value={f.signatory_title} onChangeText={set('signatory_title')} editable={ed} /></View>
        </View>
        {ed ? <Button label={offer ? 'Save changes' : 'Save offer'} onPress={save} busy={saveOffer.isPending} variant={offer && !dirty ? 'secondary' : undefined} /> : null}
      </Card>

      <Card style={{ gap: 10 }}>
        <Label>Joining pack (PDF)</Label>
        {LETTER_ORDER.map((k) => <Body key={k} size={14}>{`• ${LETTER_LABEL[k]}`}</Body>)}
        <Body muted size={13}>{`Printed with the details from Company details (${company.name}${company.gstin ? `, GSTIN ${company.gstin}` : ''}). The joining form prints blank: Aadhaar, PAN and bank details are filled by hand and kept in the paper file.`}</Body>
        <Button variant="secondary" label="Download letters" onPress={download} busy={saveOffer.isPending} />
      </Card>

      {offer && !answered ? (
        <Card style={{ gap: 10 }}>
          <Label>Send and record the answer</Label>
          {offer.status === 'draft' ? (
            <>
              <Body size={14}>Download the letters, then send them on WhatsApp. This marks the offer as sent.</Body>
              <Button label="Mark sent + open WhatsApp" onPress={markSent} busy={setStatus.isPending} />
            </>
          ) : (
            <Body size={14}>{`Sent ${formatDate(offer.sent_at)}${offer.accept_by ? ` · answer due by ${formatDate(offer.accept_by)}` : ''}.`}</Body>
          )}
          {offer.status === 'sent' ? (
            <>
              <Button label="They accepted" onPress={() => answer('accepted')} busy={setStatus.isPending} />
              <Field label="If they declined, why?" value={reason} onChangeText={setReason} placeholder="Pay, distance, another offer…" />
              <Button variant="urgent" label="They declined" onPress={() => answer('declined')} busy={setStatus.isPending} />
            </>
          ) : null}
        </Card>
      ) : null}

      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
