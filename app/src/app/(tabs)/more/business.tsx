import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { UNIT_NAME } from '@/components/unit-picker';
import { BigNumber, Body, Button, Card, Chip, ErrorText, Header, Label, Loading, Row, Screen } from '@/components/ui';
import { monthStart } from '@/constants/sales';
import { Spacing } from '@/constants/theme';
import { useBusiness } from '@/lib/business';
import { formatInr, formatNum, totalsWithTransport } from '@/lib/calc';
import type { CompanyId, CompanySettings } from '@/lib/database.types';
import { ageing } from '@/lib/ledger';
import { transferAsPurchase, useGstMonth, useInvoices } from '@/lib/money-queries';
import { useFinishedStock, useOrders } from '@/lib/ops-queries';
import { useCompanies } from '@/lib/queries';

const money = (n: number) => formatInr(n).replace(/\.00$/, '');
const nextMonth = (m: string) => {
  const d = new Date(`${m}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + 1);
  return d.toISOString().slice(0, 10);
};

type Summary = {
  company: CompanySettings;
  salesMonth: number;
  invoicesMonth: number;
  toCollect: number;
  overdue: number;
  overdueCount: number;
  openOrders: number;
  openOrderValue: number;
  stockM: number;
  gstOut: number;
  gstIn: number;
};

/** One page per business: what each GSTIN sold, is owed, holds in stock and owes in GST this month. */
export default function BusinessesScreen() {
  const wide = useWindowDimensions().width >= 760;
  const companies = useCompanies();
  const invoices = useInvoices();
  const orders = useOrders();
  const stock = useFinishedStock();
  const month = monthStart();
  const gst = useGstMonth(month, nextMonth(month));

  const summaries = useMemo<Summary[]>(() => {
    if (!companies.data) return [];
    return companies.data.map((company) => {
      const id = company.id as CompanyId;
      const rows = (invoices.data ?? []).filter((r) => r.invoice.company_id === id);
      const issuedMonth = rows.filter((r) => r.invoice.status === 'issued' && r.invoice.invoice_date >= month);
      const a = ageing(rows);
      const open = (orders.data ?? []).filter((o) => o.order.company_id === id && o.order.stage !== 'cancelled' && o.order.stage !== 'delivered');
      const g = gst.data;
      const out = (g?.invoices ?? []).filter((i) => i.company_id === id);
      const buys = (g?.purchases ?? []).filter((p) => p.company_id === id);
      for (const t of g?.transfers ?? []) {
        const inv = g!.invoices.find((i) => i.id === t.invoice_id);
        if (inv && t.to_company === id) buys.push(transferAsPurchase(inv, t));
      }
      return {
        company,
        salesMonth: issuedMonth.reduce((s, r) => s + r.invoice.total, 0),
        invoicesMonth: issuedMonth.length,
        toCollect: a.total,
        overdue: a.overdue,
        overdueCount: a.open.filter((r) => r.daysOverdue > 0).length,
        openOrders: open.length,
        openOrderValue: open.reduce((s, o) => s + totalsWithTransport(o.items, o.order.transport_charge).total, 0),
        stockM: (stock.data ?? []).reduce((s, x) => s + Math.max(0, x.byUnit[id]), 0),
        gstOut: out.reduce((s, i) => s + i.cgst + i.sgst + i.igst, 0),
        gstIn: buys.reduce((s, p) => s + p.cgst + p.sgst + p.igst, 0),
      };
    });
  }, [companies.data, invoices.data, orders.data, stock.data, gst.data, month]);

  const loading = companies.isLoading || invoices.isLoading || orders.isLoading;
  const err = companies.error ?? invoices.error ?? orders.error ?? gst.error;

  return (
    <Screen>
      <Header eyebrow={new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} title="Businesses" />
      <Body muted size={14}>Each business has its own GSTIN, invoices, money to collect and works. Tap a button to open that business’s pages.</Body>
      {loading ? <Loading /> : null}
      <ErrorText>{err?.message}</ErrorText>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: Spacing.three, alignItems: 'flex-start' }}>
        {summaries.map((s) => (
          <BusinessCard key={s.company.id} s={s} />
        ))}
      </View>
    </Screen>
  );
}

function BusinessCard({ s }: { s: Summary }) {
  const { setView } = useBusiness();
  const id = s.company.id as CompanyId;
  const open = (path: string) => {
    setView(id);
    router.navigate(path as never);
  };
  const net = s.gstOut - s.gstIn;
  return (
    <View style={{ flex: 1, width: '100%', gap: Spacing.two }}>
      <Card style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Body weight="semibold" size={18} style={{ flex: 1 }}>{s.company.name}</Body>
          <Chip tone="calm">{s.company.short_name ?? (id === 1 ? 'Panvel' : 'Mangaon')}</Chip>
        </View>
        <Body muted size={13}>GSTIN {s.company.gstin ?? 'missing'} · invoices {s.company.invoice_prefix ?? 'INV'}/…</Body>
        <Body muted size={13}>Works: {UNIT_NAME[id]}</Body>
      </Card>

      <View style={styles.grid}>
        <Card style={styles.tile}>
          <Body muted size={13}>Sales this month</Body>
          <BigNumber>{money(s.salesMonth)}</BigNumber>
          <Body muted size={12}>{s.invoicesMonth} invoice{s.invoicesMonth === 1 ? '' : 's'}</Body>
        </Card>
        <Card style={styles.tile}>
          <Body muted size={13}>To collect</Body>
          <BigNumber tone={s.overdue > 0 ? 'attention' : undefined}>{money(s.toCollect)}</BigNumber>
          <Body muted size={12}>{s.overdue > 0 ? `${money(s.overdue)} overdue on ${s.overdueCount}` : 'Nothing overdue'}</Body>
        </Card>
      </View>

      <Card style={{ paddingVertical: Spacing.one }}>
        <Row first>
          <Body style={{ flex: 1 }}>Open orders</Body>
          <Body weight="medium">{s.openOrders}{s.openOrders ? ` · ${money(s.openOrderValue)}` : ''}</Body>
        </Row>
        <Row>
          <Body style={{ flex: 1 }}>Bars in stock at {UNIT_NAME[id]}</Body>
          <Body weight="medium">{formatNum(s.stockM)} m</Body>
        </Row>
        <Row>
          <Body style={{ flex: 1 }}>GST this month</Body>
          <Body weight="medium">{money(s.gstOut)} out · {money(s.gstIn)} in</Body>
        </Row>
        <Row>
          <Body style={{ flex: 1 }} weight="semibold">{net >= 0 ? 'GST to pay (estimate)' : 'GST credit to carry'}</Body>
          <Body weight="semibold">{money(Math.abs(net))}</Body>
        </Row>
      </Card>

      <Label style={{ marginLeft: Spacing.one }}>Open for {s.company.short_name ?? UNIT_NAME[id]}</Label>
      <View style={styles.grid}>
        <View style={styles.btn}><Button label="Orders" variant="secondary" size="small" onPress={() => open('/orders')} /></View>
        <View style={styles.btn}><Button label="Invoices" variant="secondary" size="small" onPress={() => open('/money')} /></View>
        <View style={styles.btn}><Button label="Stock" variant="secondary" size="small" onPress={() => open('/factory')} /></View>
        <View style={styles.btn}><Button label="GST sheet" variant="secondary" size="small" onPress={() => open('/money/gst')} /></View>
      </View>
      <Body muted size={12}>GST figures are an estimate from the app. Your CA confirms before filing.</Body>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexGrow: 1, flexBasis: 150, gap: 4 },
  btn: { flexGrow: 1, flexBasis: 120 },
});
