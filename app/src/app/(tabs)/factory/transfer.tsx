import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { UNIT_NAME } from '@/components/unit-picker';
import { Body, Button, Card, Chip, ChipPicker, ErrorText, Field, Label, Loading, Notice, Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDate, formatInr, formatNum, round2 } from '@/lib/calc';
import type { CompanyId } from '@/lib/database.types';
import { computeInvoice } from '@/lib/gst';
import { useCreateTransfer, useTransfers, type TransferLine } from '@/lib/money-queries';
import { costPerMetre } from '@/lib/costing';
import { useFinishedStock, useProductionEntries, useRawStock } from '@/lib/ops-queries';
import { useMaterialCost } from '@/lib/purchasing-queries';
import { billingCompany, blankToNull, productName, useCompanies, useProducts } from '@/lib/queries';

type Draft = { productId: string; metres: string; rate: string; gst: string };

/** Your rule: the transfer price is the making cost plus 5%. */
const TRANSFER_MARKUP = 0.05;

/** Owner only: move bars between Khanav (A P Technovation) and Mangaon (A P Technologies), with its GST invoice. */
export default function TransferScreen() {
  const c = useTheme();
  const companies = useCompanies();
  const products = useProducts(true);
  const stock = useFinishedStock();
  const history = useTransfers();
  const materialCost = useMaterialCost();
  const raw = useRawStock();
  const [since] = useState(() => new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10));
  const production = useProductionEntries(since);
  const create = useCreateTransfer();
  const [dir, setDir] = useState<'12' | '21'>('12');
  const [pick, setPick] = useState<string | null>(null);
  const [lines, setLines] = useState<Draft[]>([]);
  const [vehicle, setVehicle] = useState('');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');

  if (!companies.data || !products.data || !stock.data) return <Loading />;
  const fromId = Number(dir[0]) as CompanyId;
  const toId = Number(dir[1]) as CompanyId;
  const from = billingCompany(companies.data, fromId)!;
  const to = billingCompany(companies.data, toId)!;
  const byId = new Map(products.data.map((p) => [p.id, p]));
  // Making cost per kg: resin and roving at average purchase price over the last 90 days of runs, plus the other cost per metre.
  const matRate = (name: string) => {
    const id = raw.data?.find((r) => r.name === name)?.id;
    return id ? (materialCost.data?.get(id) ?? null) : null;
  };
  const perMetre = costPerMetre({ entries: (production.data ?? []).filter((e) => e.company_id === fromId), resinRate: matRate('Resin'), rovingRate: matRate('Glass fibre roving'), overheadPerM: companies.data.find((x) => x.id === 1)?.overhead_per_m ?? 0 });
  const costPerKg = (pid: string) => {
    const m = perMetre.get(pid);
    const kg = byId.get(pid)?.kg_per_m;
    return m != null && kg ? round2(m / kg) : null;
  };
  const have = (pid: string) => stock.data.find((s) => s.product.id === pid)?.byUnit[fromId] ?? 0;

  const parsed: TransferLine[] = lines.map((l) => ({ product: byId.get(l.productId)!, metres: Number(l.metres), rate_per_kg: Number(l.rate), gst_percent: Number(l.gst) }));
  const valid = parsed.length > 0 && parsed.every((l) => l.product && l.metres > 0 && l.rate_per_kg >= 0 && l.gst_percent >= 0 && l.gst_percent <= 28);
  const calc = valid
    ? computeInvoice(parsed.map((l) => ({ product_id: l.product.id, description: '', hsn_code: l.product.hsn_code, metres: l.metres, kg_per_m: l.product.kg_per_m, rate_per_kg: l.rate_per_kg, gst_percent: l.gst_percent })), false)
    : null;

  function add(pid: string) {
    setPick(null);
    if (lines.some((l) => l.productId === pid)) return;
    const p = byId.get(pid);
    const cost = costPerKg(pid);
    setLines((ls) => [...ls, { productId: pid, metres: '', rate: cost != null ? String(round2(cost * (1 + TRANSFER_MARKUP))) : '', gst: String(p?.gst_percent ?? 18) }]);
  }
  const set = (i: number, k: keyof Draft) => (v: string) => setLines((ls) => ls.map((l, n) => (n === i ? { ...l, [k]: v } : l)));

  async function submit() {
    setMsg('');
    if (!valid) return setMsg('Each line needs metres above zero, a rate per kg and GST from 0 to 28.');
    const short = parsed.find((l) => l.metres > have(l.product.id));
    if (short) return setMsg(`${UNIT_NAME[fromId]} has only ${formatNum(have(short.product.id))} m of ${productName(short.product)}.`);
    try {
      const r = await create.mutateAsync({ from, to, lines: parsed, vehicleNo: blankToNull(vehicle), note: blankToNull(note) });
      router.replace({ pathname: '/money/invoice', params: { id: r.invoice } });
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <Screen nested>
      <Segmented
        label="Send bars"
        options={[{ value: '12', label: `${UNIT_NAME[1]} → ${UNIT_NAME[2]}` }, { value: '21', label: `${UNIT_NAME[2]} → ${UNIT_NAME[1]}` }]}
        value={dir}
        onChange={(v) => { setDir(v); setLines([]); }}
      />
      <Notice>
        {from.name} sells these bars to {to.name}. The two have different GSTINs, so this makes a GST invoice in the {from.invoice_prefix ?? 'INV'} series. {to.name} can claim that GST back as input credit.
      </Notice>

      <ChipPicker
        label="Add a product"
        options={products.data.filter((p) => p.active && have(p.id) > 0 && !lines.some((l) => l.productId === p.id)).map((p) => ({ value: p.id, label: `${productName(p)} · ${formatNum(have(p.id))} m` }))}
        value={pick}
        onChange={add}
      />
      {products.data.every((p) => have(p.id) <= 0) ? <Body muted size={13}>{UNIT_NAME[fromId]} has no bars in stock.</Body> : null}

      {lines.map((l, i) => {
        const p = byId.get(l.productId)!;
        return (
          <Card key={l.productId} style={{ gap: Spacing.three }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Body weight="semibold" style={{ flex: 1 }}>{productName(p)}</Body>
              <Pressable accessibilityRole="button" accessibilityLabel="Remove" hitSlop={8} onPress={() => setLines((ls) => ls.filter((_, n) => n !== i))}>
                <Body size={13} style={{ color: c.attentionText }}>Remove</Body>
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}><Field label="Metres" value={l.metres} onChangeText={set(i, 'metres')} keyboard="decimal-pad" hint={`${formatNum(have(p.id))} m at ${UNIT_NAME[fromId]}`} /></View>
              <View style={{ flex: 1 }}><Field label="Rate ₹/kg" value={l.rate} onChangeText={set(i, 'rate')} keyboard="decimal-pad" hint={costPerKg(p.id) != null ? `Cost ${formatInr(costPerKg(p.id)!)} + 5%` : 'No cost yet: enter it'} /></View>
              <View style={{ width: 80 }}><Field label="GST %" value={l.gst} onChangeText={set(i, 'gst')} keyboard="decimal-pad" /></View>
            </View>
          </Card>
        );
      })}

      {lines.length > 0 ? (
        <>
          <Card style={{ gap: Spacing.three }}>
            <Field label="Vehicle number (optional)" value={vehicle} onChangeText={setVehicle} autoCapitalize="characters" />
            <Field label="Note (optional)" value={note} onChangeText={setNote} />
          </Card>
          {calc ? (
            <Card style={{ gap: 6 }}>
              <Row2 label="Taxable value" value={formatInr(calc.taxable)} />
              <Row2 label="GST" value={formatInr(calc.cgst + calc.sgst + calc.igst)} />
              <Row2 label="Invoice total" value={formatInr(calc.total)} bold />
              <Body muted size={12}>Transfer price is making cost plus 5%, as you set. Making cost is from the last 90 days of production at {UNIT_NAME[fromId]}: resin and roving at your average purchase price, plus your other cost per metre (More › Company details).</Body>
            </Card>
          ) : null}
          <ErrorText>{msg}</ErrorText>
          <Button label="Transfer and make invoice" onPress={submit} busy={create.isPending} disabled={!valid} />
        </>
      ) : null}

      <Label style={{ marginLeft: Spacing.one, marginTop: Spacing.two }}>Past transfers</Label>
      {(history.data ?? []).length === 0 ? <Card><Body muted>No transfers yet.</Body></Card> : null}
      {(history.data ?? []).map((t) => (
        <Pressable key={t.id} accessibilityRole="button" disabled={!t.invoice_id} onPress={() => t.invoice_id && router.push({ pathname: '/money/invoice', params: { id: t.invoice_id } })}>
          <Card style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Body weight="semibold" style={{ flex: 1 }}>{UNIT_NAME[t.from_company]} → {UNIT_NAME[t.to_company]}</Body>
              {t.invoice ? <Chip tone="calm">{t.invoice.number ?? 'Invoice'}</Chip> : <Chip tone="attention">No invoice</Chip>}
            </View>
            <Body muted size={13}>
              {t.number} · {formatDate(t.transfer_date)} · {formatNum(t.items.reduce((s, i) => s + i.metres, 0))} m{t.invoice ? ` · ${formatInr(t.invoice.total)}` : ''}
            </Body>
          </Card>
        </Pressable>
      ))}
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
