import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Body, Button, Card, ChipPicker, ErrorText, Field, Label, Loading, Notice, Screen, Segmented } from '@/components/ui';
import { FontFamily, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatInr } from '@/lib/calc';
import type { CompanyId } from '@/lib/database.types';
import { computeInvoice, detectInterstate, rupeesInWords } from '@/lib/gst';
import { useIssueServiceInvoice, type ServiceLine } from '@/lib/money-queries';
import { billingCompany, blankToNull, companyLabel, useCompanies, useParties } from '@/lib/queries';

type Draft = { description: string; sac: string; qty: string; unit: string; rate: string; gst: string };
const blank = (sac = ''): Draft => ({ description: 'Consulting services', sac, qty: '1', unit: 'job', rate: '', gst: '18' });

/** Consulting or other service invoice, billed by default from A P Technologies (Mangaon). */
export default function ServiceInvoiceScreen() {
  const c = useTheme();
  const companies = useCompanies();
  const customers = useParties('customer');
  const consultants = useParties('consultant');
  const issue = useIssueServiceInvoice();
  const [which, setWhich] = useState<'1' | '2'>('2');
  const [partyId, setPartyId] = useState<string | null>(null);
  const [lines, setLines] = useState<Draft[]>([blank()]);
  const [terms, setTerms] = useState('15');
  const [notes, setNotes] = useState('');
  const [inter, setInter] = useState<'intra' | 'inter' | null>(null);
  const [msg, setMsg] = useState('');

  if (!companies.data || !customers.data || !consultants.data) return <Loading />;
  const company = billingCompany(companies.data, Number(which) as CompanyId)!;
  // Our own two businesses are not customers for consulting.
  const ours = new Set(companies.data.map((x) => x.gstin).filter(Boolean));
  const parties = [...customers.data, ...consultants.data].filter((p) => !p.gstin || !ours.has(p.gstin));
  const party = parties.find((p) => p.id === partyId) ?? null;
  const detected = party ? detectInterstate(company, party) : null;
  const interstate = inter ? inter === 'inter' : detected === true;
  // Lines start with the business's consulting SAC until someone types their own.
  const shown = lines.map((l) => (l.sac.trim() === '' ? { ...l, sac: company.consulting_sac } : l));

  const parsed: ServiceLine[] = shown.map((l) => ({ description: l.description, sac: l.sac, qty: Number(l.qty), unit: l.unit, rate: Number(l.rate), gst_percent: Number(l.gst) }));
  const valid = parsed.every((l) => l.description.trim() && l.qty > 0 && l.rate >= 0 && l.gst_percent >= 0 && l.gst_percent <= 28);
  const calc = valid ? computeInvoice(parsed.map((l) => ({ product_id: null, description: l.description, hsn_code: l.sac, metres: l.qty, kg_per_m: 1, rate_per_kg: l.rate, gst_percent: l.gst_percent })), interstate) : null;

  const set = (i: number, k: keyof Draft) => (v: string) => setLines((ls) => ls.map((l, n) => (n === i ? { ...l, [k]: v } : l)));

  async function submit() {
    setMsg('');
    if (!company.gstin) return setMsg(`Add the GSTIN for ${company.name} in More › Company details first.`);
    if (!party) return setMsg('Choose the customer.');
    if (!valid) return setMsg('Each line needs a description, a quantity above zero, a rate and GST from 0 to 28.');
    const t = Number(terms);
    if (!Number.isInteger(t) || t < 0 || t > 180) return setMsg('Payment terms must be 0 to 180 days.');
    try {
      const id = await issue.mutateAsync({ companyId: company.id as CompanyId, partyId: party.id, lines: parsed, interstate, placeOfSupply: party.state ?? company.state, termsDays: t, notes: blankToNull(notes) });
      router.replace({ pathname: '/money/invoice', params: { id } });
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <Screen nested>
      <Segmented
        label="Bill from"
        options={companies.data.map((x) => ({ value: String(x.id) as '1' | '2', label: x.short_name || companyLabel(x) }))}
        value={which}
        onChange={setWhich}
      />
      <Body muted size={12}>{company.name} · GSTIN {company.gstin ?? 'missing'}. Consulting is billed from A P Technologies, Mangaon.</Body>

      {parties.length === 0 ? (
        <Notice>Add the customer first in More › Parties.</Notice>
      ) : (
        <ChipPicker label="Customer" options={parties.map((p) => ({ value: p.id, label: p.name }))} value={partyId} onChange={(v) => { setPartyId(v); setInter(null); }} />
      )}
      {party && !party.gstin ? <Body size={13} style={{ color: c.attentionText }}>No GSTIN on this customer. The invoice will say unregistered.</Body> : null}

      <Label style={{ marginLeft: Spacing.one }}>Lines</Label>
      {shown.map((l, i) => (
        <Card key={i} style={{ gap: Spacing.three }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Body weight="semibold" style={{ flex: 1 }}>Line {i + 1}</Body>
            {lines.length > 1 ? (
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove line ${i + 1}`} hitSlop={8} onPress={() => setLines((ls) => ls.filter((_, n) => n !== i))}>
                <Text style={{ fontFamily: FontFamily.sansMedium, fontSize: 13, color: c.attentionText }}>Remove</Text>
              </Pressable>
            ) : null}
          </View>
          <Field label="Description" value={l.description} onChangeText={set(i, 'description')} placeholder="Design consulting for compound wall" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Field label="SAC code" value={l.sac} onChangeText={set(i, 'sac')} keyboard="numeric" hint={l.sac === company.consulting_sac ? 'Your default, from Company details' : 'Changed for this line'} /></View>
            <View style={{ width: 84 }}><Field label="GST %" value={l.gst} onChangeText={set(i, 'gst')} keyboard="decimal-pad" /></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Field label="Quantity" value={l.qty} onChangeText={set(i, 'qty')} keyboard="decimal-pad" /></View>
            <View style={{ flex: 1 }}><Field label="Unit" value={l.unit} onChangeText={set(i, 'unit')} placeholder="job, visit, hour" /></View>
            <View style={{ flex: 1.3 }}><Field label="Rate (₹)" value={l.rate} onChangeText={set(i, 'rate')} keyboard="decimal-pad" /></View>
          </View>
        </Card>
      ))}
      <Button label="Add a line" variant="secondary" onPress={() => setLines((ls) => [...ls, blank(ls[ls.length - 1]?.sac || company.consulting_sac)])} />

      {party ? (
        <Segmented
          label="Place of supply"
          options={[{ value: 'intra', label: 'Same state' }, { value: 'inter', label: 'Other state · IGST' }]}
          value={interstate ? 'inter' : 'intra'}
          onChange={setInter}
        />
      ) : null}

      {calc ? (
        <Card style={{ gap: 8 }}>
          <Row2 label="Taxable value" value={formatInr(calc.taxable)} />
          {interstate ? <Row2 label="IGST" value={formatInr(calc.igst)} /> : (<><Row2 label="CGST" value={formatInr(calc.cgst)} /><Row2 label="SGST" value={formatInr(calc.sgst)} /></>)}
          {calc.roundOff !== 0 ? <Row2 label="Round off" value={`${calc.roundOff > 0 ? '+' : ''}${calc.roundOff.toFixed(2)}`} /> : null}
          <Row2 label="Total" value={formatInr(calc.total)} bold />
          <Body muted size={12}>{rupeesInWords(calc.total)}</Body>
        </Card>
      ) : null}

      <Card style={{ gap: Spacing.three }}>
        <Field label="Payment due in (days)" value={terms} onChangeText={setTerms} keyboard="numeric" />
        <Field label="Note (optional)" value={notes} onChangeText={setNotes} multiline placeholder="Project, site, period…" />
      </Card>

      <Notice>Issuing gives the invoice its number in the {company.invoice_prefix ?? 'INV'} series. After that it cannot be edited, only cancelled.</Notice>
      <ErrorText>{msg}</ErrorText>
      <Button label="Issue invoice" onPress={submit} busy={issue.isPending} disabled={!party || !calc} />
    </Screen>
  );
}

function Row2({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Body muted={!bold} weight={bold ? 'semibold' : 'regular'}>{label}</Body>
      <Body weight={bold ? 'semibold' : 'medium'} size={bold ? 17 : 15}>{value}</Body>
    </View>
  );
}
