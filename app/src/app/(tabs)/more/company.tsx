import { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, ErrorText, Field, Label, Loading, Notice, Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import type { CompanyId, CompanySettings } from '@/lib/database.types';
import { formatInr } from '@/lib/calc';
import { blankToNull, GSTIN_PATTERN, useCompanies, useSaveCompany } from '@/lib/queries';

const KEYS = ['name', 'brand_name', 'gstin', 'cin', 'udyam_no', 'directors', 'office_address', 'works_address', 'state', 'state_code', 'phone', 'whatsapp', 'email', 'bank_name', 'bank_account', 'bank_ifsc', 'quote_terms', 'whatsapp_auto_reply', 'short_name', 'invoice_prefix', 'consulting_sac'] as const;
type Key = (typeof KEYS)[number];
type Form = Record<Key, string>;

export default function CompanyScreen() {
  const { data, isLoading, error } = useCompanies();
  const [which, setWhich] = useState<'1' | '2'>('1');
  if (error) return <ErrorText>{error.message}</ErrorText>;
  if (isLoading || !data) return <Loading />;
  const row = data.find((c) => c.id === Number(which));
  const main = data.find((c) => c.id === 1);
  if (!row || !main) return <Loading />;
  return (
    <Screen nested>
      {data.length > 1 ? (
        <Segmented
          label="Billing business"
          options={data.map((c) => ({ value: String(c.id) as '1' | '2', label: c.short_name ? `${c.short_name} · ${c.brand_name || c.name}` : c.brand_name || c.name }))}
          value={which}
          onChange={setWhich}
        />
      ) : null}
      <CompanyForm key={row.id} data={row} limit={main.small_order_limit} />
    </Screen>
  );
}

function CompanyForm({ data, limit: savedLimit }: { data: CompanySettings; limit: number | null }) {
  const { isOwner } = useAuth();
  const id = data.id as CompanyId;
  const isMain = id === 1;
  const save = useSaveCompany(id);
  const [limit, setLimit] = useState(savedLimit != null ? String(savedLimit) : '500000');
  const [f, setF] = useState<Form>(
    () => Object.fromEntries(KEYS.map((k) => [k, (data[k as keyof CompanySettings] as string | null) ?? ''])) as Form,
  );
  const [overhead, setOverhead] = useState(data.overhead_per_m ? String(data.overhead_per_m) : '');
  const [msg, setMsg] = useState('');
  const [saved, setSaved] = useState(false);

  const set = (k: Key) => (v: string) => {
    setSaved(false);
    setF((prev) => ({ ...prev, [k]: v }));
  };

  async function submit() {
    setMsg('');
    const gstin = f.gstin.trim().toUpperCase();
    if (gstin && !GSTIN_PATTERN.test(gstin)) return setMsg('GSTIN should be 15 characters, like 27ABCDE1234F1Z5.');
    if (!f.name.trim()) return setMsg('Enter the company name.');
    if (overhead.trim() !== '' && !(Number(overhead) >= 0)) return setMsg('Other cost per metre must be zero or more.');
    const prefix = f.invoice_prefix.trim().toUpperCase();
    if (prefix && !/^[A-Z0-9]{1,8}$/.test(prefix)) return setMsg('Invoice prefix: up to 8 capital letters or numbers, like APT.');
    const sac = f.consulting_sac.trim();
    if (!/^\d{4,8}$/.test(sac)) return setMsg('SAC code for consulting: 4 to 8 digits, like 998331.');
    if (isMain && !(Number(limit) >= 0 && limit.trim() !== '')) return setMsg('Enter the order limit in rupees, like 500000.');
    try {
      await save.mutateAsync({
        ...Object.fromEntries(KEYS.map((k) => [k, blankToNull(f[k])])),
        name: f.name.trim(),
        invoice_prefix: prefix || null,
        consulting_sac: sac,
        ...(isMain ? { overhead_per_m: overhead.trim() === '' ? 0 : Number(overhead), small_order_limit: Number(limit) } : { whatsapp_auto_reply: null }),
        gstin: gstin || null,
        // GSTIN starts with the state code.
        state_code: blankToNull(f.state_code) ?? (gstin ? gstin.slice(0, 2) : null),
      });
      setSaved(true);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  const e = isOwner;
  return (
    <>
      {!isOwner ? <Notice>Only the owner can change these details.</Notice> : null}
      <Label style={{ marginLeft: Spacing.one }}>Business</Label>
      <Card style={{ gap: Spacing.three }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="Short name" value={f.short_name} onChangeText={set('short_name')} editable={e} autoCapitalize="words" hint="On the Bill from switch" /></View>
          <View style={{ flex: 1 }}><Field label="Invoice prefix" value={f.invoice_prefix} onChangeText={set('invoice_prefix')} editable={e} autoCapitalize="characters" hint={`Numbers look like ${(f.invoice_prefix.trim().toUpperCase() || 'INV')}/26-27/0001`} /></View>
        </View>
        <Field label="SAC code for consulting invoices" value={f.consulting_sac} onChangeText={set('consulting_sac')} editable={e} keyboard="numeric" hint="Filled in on every new consulting invoice. 998331 is engineering advisory services; use the code your CA confirms." />
        <Field label="Legal name" value={f.name} onChangeText={set('name')} editable={e} autoCapitalize="words" hint="Printed on invoices, quotes and letters" />
        <Field label="Brand name" value={f.brand_name} onChangeText={set('brand_name')} editable={e} autoCapitalize="words" hint="Short name used in messages, posts and screens" />
        <Field label="GSTIN" value={f.gstin} onChangeText={set('gstin')} editable={e} autoCapitalize="characters" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="CIN" value={f.cin} onChangeText={set('cin')} editable={e} autoCapitalize="characters" /></View>
          <View style={{ flex: 1 }}><Field label="Udyam no." value={f.udyam_no} onChangeText={set('udyam_no')} editable={e} autoCapitalize="characters" /></View>
        </View>
        <Field label="Directors" value={f.directors} onChangeText={set('directors')} editable={e} multiline hint="One per line" />
        <Field label="Office address" value={f.office_address} onChangeText={set('office_address')} editable={e} multiline hint="Printed on quotations and invoices" />
        <Field label="Works address" value={f.works_address} onChangeText={set('works_address')} editable={e} multiline hint="Factory units, one per line. Printed on quotations and invoices" />
        <Field label="State" value={f.state} onChangeText={set('state')} editable={e} autoCapitalize="words" hint="Used to split GST into CGST, SGST or IGST" />
      </Card>
      <Label style={{ marginLeft: Spacing.one, marginTop: Spacing.two }}>Contact</Label>
      <Card style={{ gap: Spacing.three }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="Phone" value={f.phone} onChangeText={set('phone')} editable={e} keyboard="phone-pad" /></View>
          <View style={{ flex: 1 }}><Field label="WhatsApp" value={f.whatsapp} onChangeText={set('whatsapp')} editable={e} keyboard="phone-pad" /></View>
        </View>
        <Field label="Email" value={f.email} onChangeText={set('email')} editable={e} keyboard="email-address" autoCapitalize="none" />
      </Card>
      <Label style={{ marginLeft: Spacing.one, marginTop: Spacing.two }}>Bank (printed on quotes and invoices)</Label>
      <Card style={{ gap: Spacing.three }}>
        <Field label="Bank name" value={f.bank_name} onChangeText={set('bank_name')} editable={e} autoCapitalize="words" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="Account no." value={f.bank_account} onChangeText={set('bank_account')} editable={e} keyboard="numeric" /></View>
          <View style={{ flex: 1 }}><Field label="IFSC" value={f.bank_ifsc} onChangeText={set('bank_ifsc')} editable={e} autoCapitalize="characters" /></View>
        </View>
      </Card>
      <Label style={{ marginLeft: Spacing.one, marginTop: Spacing.two }}>Quotation</Label>
      <Card style={{ gap: Spacing.three }}>
        <Field
          label="Standard terms"
          value={f.quote_terms}
          onChangeText={set('quote_terms')}
          editable={e}
          multiline
          placeholder="Delivery, payment, validity, freight…"
        />
      </Card>
      {isMain ? (
        <>
          <Label style={{ marginLeft: Spacing.one, marginTop: Spacing.two }}>Which business bills an order</Label>
          <Card style={{ gap: Spacing.three }}>
            <Field label="Small order limit, with GST (₹)" value={limit} onChangeText={(v) => { setSaved(false); setLimit(v); }} editable={e} keyboard="numeric" />
            <Body muted size={13}>
              Orders up to {Number(limit) >= 0 ? formatInr(Number(limit)) : '—'} are suggested for A P Technologies, Mangaon. Bigger orders for A P Technovation, Panvel. You can change it on each quote and order.
            </Body>
          </Card>
        </>
      ) : null}
      {isMain ? <Label style={{ marginLeft: Spacing.one, marginTop: Spacing.two }}>WhatsApp auto-reply</Label> : null}
      {isMain ? (
        <Card style={{ gap: Spacing.three }}>
          <Field
            label="First reply to a new enquiry"
            value={f.whatsapp_auto_reply}
            onChangeText={set('whatsapp_auto_reply')}
            editable={e}
            multiline
            placeholder="Thank you for contacting A P Technovation. Our team will call you shortly."
            hint="Sent once, automatically, when someone messages the WhatsApp Business number for the first time. Leave empty for no auto-reply."
          />
        </Card>
      ) : null}
      {isOwner && isMain ? (
        <>
          <Label style={{ marginLeft: Spacing.one, marginTop: Spacing.two }}>Cost, for you only</Label>
          <Card style={{ gap: Spacing.three }}>
            <Field label="Other cost per metre (₹)" value={overhead} onChangeText={(v) => { setSaved(false); setOverhead(v); }} editable={e} keyboard="decimal-pad" hint="Labour, power, hardener, sand and packing, per metre. Added to resin and roving cost when working out each order's margin." />
          </Card>
        </>
      ) : null}
      <ErrorText>{msg}</ErrorText>
      {saved ? <Notice>Saved.</Notice> : null}
      {isOwner ? <Button label="Save" onPress={submit} busy={save.isPending} /> : null}
    </>
  );
}
