import { router } from 'expo-router';
import type { CompanyId } from '@/lib/database.types';
import { UNIT_NAME, UnitPicker } from '@/components/unit-picker';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { BusinessSwitch } from '@/components/business-switch';
import { useBusiness } from '@/lib/business';

import { Body, Button, Card, Chip, ChipPicker, Empty, ErrorText, Field, Label, Loading, Notice, Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { addDaysIso, formatDate, formatInr, formatNum } from '@/lib/calc';
import { PO_STATUS_LABEL, poSubtotal, useBarKgThisMonth, useCreatePurchaseOrder, usePurchaseOrders } from '@/lib/purchasing-queries';
import { blankToNull, productName, useCompanies, useParties, useProducts } from '@/lib/queries';
import { useRawStock } from '@/lib/ops-queries';

export default function PurchasesScreen() {
  const { data: all, isLoading, error } = usePurchaseOrders();
  const { shows } = useBusiness();
  const data = all?.filter((r) => shows(r.po.company_id));
  const [adding, setAdding] = useState(false);
  return (
    <Screen nested>
      <BusinessSwitch />
      {isLoading ? <Loading /> : null}
      <ErrorText>{error?.message}</ErrorText>
      {data && data.length === 0 && !adding ? <Empty title="No purchase orders yet" detail="Order resin, roving, hardener or sand from a supplier." /> : null}
      {(data ?? []).map((r) => (
        <Pressable key={r.po.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/factory/po', params: { id: r.po.id } })}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Body weight="semibold" size={16}>{r.supplier?.name ?? 'Supplier'}</Body>
              <Body muted size={13}>{r.po.number} · {UNIT_NAME[r.po.company_id]} · {r.items.length} item{r.items.length === 1 ? '' : 's'} · {formatInr(r.po.status === 'received' ? r.po.taxable_value : r.subtotal).replace(/\.00$/, '')} before GST</Body>
              {r.po.status === 'ordered' && r.po.expected_date ? <Body muted size={12}>Expected {formatDate(r.po.expected_date)}</Body> : null}
            </View>
            <Chip tone={r.po.status === 'received' ? 'calm' : r.po.status === 'ordered' ? 'neutral' : 'attention'}>{PO_STATUS_LABEL[r.po.status]}</Chip>
          </Card>
        </Pressable>
      ))}
      {adding ? <NewPo onDone={() => setAdding(false)} /> : <Button label="New purchase order" onPress={() => setAdding(true)} />}
    </Screen>
  );
}

type Line = { material_id: string | null; qty: string; rate: string; gst: string };
type Kind = 'material' | 'bars';

function NewPo({ onDone }: { onDone: () => void }) {
  const suppliers = useParties('supplier');
  const raw = useRawStock();
  const create = useCreatePurchaseOrder();
  const [supplier, setSupplier] = useState<string | null>(null);
  const { view } = useBusiness();
  const [works, setWorks] = useState<CompanyId>(view === 'all' ? 1 : view);
  const [lines, setLines] = useState<Line[]>([{ material_id: null, qty: '', rate: '', gst: '18' }]);
  const [kind, setKind] = useState<Kind>('material');
  const products = useProducts(false);
  const companies = useCompanies();
  const barLimit = companies.data?.find((x) => x.id === works)?.bar_purchase_limit_kg ?? null;
  const canBuyBars = barLimit != null;
  const bars = canBuyBars && kind === 'bars';
  const usedKg = useBarKgThisMonth(works).data ?? 0;
  const leftKg = barLimit != null ? Math.max(0, barLimit - usedKg) : 0;
  const [expected, setExpected] = useState(addDaysIso(7));
  const [notes, setNotes] = useState('');
  const [msg, setMsg] = useState('');

  if (!suppliers.data || !raw.data || !products.data) return <Loading />;
  const kgPerM = new Map(products.data.map((p) => [p.id, p.kg_per_m]));
  const chooseKind = (k: Kind) => {
    setKind(k);
    setLines([{ material_id: null, qty: '', rate: '', gst: '18' }]);
  };
  const set = (i: number, patch: Partial<Line>) => setLines((l) => l.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const valid = lines.filter((l) => l.material_id && Number(l.qty) > 0);
  const barKg = bars ? valid.reduce((t, l) => t + Number(l.qty), 0) : 0;
  const subtotal = poSubtotal(valid.map((l) => ({ qty: Number(l.qty), rate: Number(l.rate) || 0 })));

  async function submit() {
    setMsg('');
    if (!supplier) return setMsg('Choose the supplier.');
    if (valid.length === 0) return setMsg(bars ? 'Add at least one bar size with the kg.' : 'Add at least one material with a quantity.');
    if (bars && barLimit != null && barKg > leftKg) return setMsg(`Bars from outside are limited to ${formatNum(barLimit)} kg a month. ${formatNum(usedKg)} kg is already ordered this month, so ${formatNum(leftKg)} kg is left.`);
    for (const l of valid) {
      if (l.rate.trim() === '' || !(Number(l.rate) >= 0)) return setMsg('Enter the rate for every line.');
      if (!(Number(l.gst) >= 0 && Number(l.gst) <= 28)) return setMsg('GST must be between 0 and 28.');
    }
    if (expected.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(expected.trim())) return setMsg('Write the date as YYYY-MM-DD.');
    try {
      const id = await create.mutateAsync({
        supplierId: supplier,
        companyId: works,
        expectedDate: blankToNull(expected),
        notes: blankToNull(notes),
        items: valid.map((l) => ({ ...(bars ? { product_id: l.material_id! } : { material_id: l.material_id! }), qty: Number(l.qty), rate: Number(l.rate), gst_percent: Number(l.gst) })),
      });
      onDone();
      router.push({ pathname: '/factory/po', params: { id } });
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <Card style={{ gap: Spacing.three }}>
      <Body weight="semibold" size={16}>New purchase order</Body>
      <UnitPicker label="For which works" value={works} onChange={(w) => { setWorks(w); if (kind === 'bars') chooseKind('material'); }} />
      {canBuyBars ? (
        <View style={{ gap: 6 }}>
          <Label>What are you buying</Label>
          <Segmented options={[{ value: 'material', label: 'Raw material' }, { value: 'bars', label: 'Finished bars' }]} value={kind} onChange={(v) => chooseKind(v as Kind)} />
        </View>
      ) : null}
      {bars ? <Notice>Buy bars from outside only when Panvel has none to transfer. Up to {formatNum(barLimit!)} kg ({formatNum(barLimit! / 1000, 1)} tonnes) a month. Already ordered this month: {formatNum(usedKg)} kg, so {formatNum(leftKg)} kg is left. The bars go into Mangaon stock when you receive them.</Notice> : null}
      <Body muted size={12}>{works === 2 ? 'Billed to A P Technologies (Mangaon GSTIN). Goods go into Mangaon stock.' : 'Billed to A P Technovation (Panvel GSTIN). Goods go into Khanav stock.'}</Body>
      {suppliers.data.length === 0 ? <Notice>Add your suppliers first in More › Parties › Suppliers.</Notice> : <ChipPicker label="Supplier" options={suppliers.data.map((s) => ({ value: s.id, label: s.name }))} value={supplier} onChange={setSupplier} />}
      {lines.map((l, i) => (
        <View key={i} style={{ gap: 8 }}>
          <Label>Item {i + 1}</Label>
          <ChipPicker options={bars ? products.data.map((p) => ({ value: p.id, label: productName(p) })) : raw.data.map((m) => ({ value: m.id, label: m.name }))} value={l.material_id} onChange={(v) => set(i, { material_id: v })} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Field label={bars ? 'Kg' : 'Quantity'} value={l.qty} onChangeText={(v) => set(i, { qty: v })} keyboard="decimal-pad" hint={bars && l.material_id && Number(l.qty) > 0 && kgPerM.get(l.material_id) ? `About ${formatNum(Number(l.qty) / kgPerM.get(l.material_id)!)} m` : undefined} /></View>
            <View style={{ flex: 1 }}><Field label={bars ? 'Rate ₹/kg' : 'Rate ₹/unit'} value={l.rate} onChangeText={(v) => set(i, { rate: v })} keyboard="decimal-pad" /></View>
            <View style={{ width: 76 }}><Field label="GST %" value={l.gst} onChangeText={(v) => set(i, { gst: v })} keyboard="decimal-pad" /></View>
          </View>
        </View>
      ))}
      <Button label="Add another item" size="small" variant="secondary" onPress={() => setLines((l) => [...l, { material_id: null, qty: '', rate: '', gst: '18' }])} />
      <Field label="Expected on" value={expected} onChangeText={setExpected} placeholder="2026-12-05" />
      <Field label="Notes" value={notes} onChangeText={setNotes} multiline />
      {bars && barKg > 0 ? <Body muted size={13} style={barKg > leftKg ? { color: '#B3261E' } : undefined}>This order {formatNum(barKg)} kg · {formatNum(leftKg)} kg left this month</Body> : null}
      {subtotal > 0 ? <Body muted size={13}>{formatNum(valid.length)} item{valid.length === 1 ? '' : 's'} · {formatInr(subtotal)} before GST</Body> : null}
      <ErrorText>{msg}</ErrorText>
      <Button label="Place order" onPress={submit} busy={create.isPending} />
      <Button label="Cancel" variant="secondary" onPress={onDone} />
    </Card>
  );
}
