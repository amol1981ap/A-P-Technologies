import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BigNumber, Body, Button, Card, Chip, Empty, Header, Label, Loading, Row, Screen, type Tone } from '@/components/ui';
import { FontFamily, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { addDaysIso, formatInr, formatNum, isPriced, totals } from '@/lib/calc';
import { followUpState } from '@/lib/followups';
import { useDespatches, useFinishedStock, useOrders, useProductionEntries, useRawStock } from '@/lib/ops-queries';
import { productName, useCompany, useProducts, useTeam } from '@/lib/queries';
import { TrainingToday, useTrainingNeeds } from '@/components/academy/training-today';
import { AskBrainButton } from '@/components/brain';
import { useHiringNeeds } from '@/lib/hiring/needs';
import { useCalling } from '@/components/calling';
import { MyTasks } from '@/components/my-tasks';
import { MAIN_STAGES, SALES, STAGE_LABEL, formatDay, monthStart, salesDay, weekStart } from '@/constants/sales';
import { callQueue, useCollectedToday, useMyCallsToday } from '@/lib/calling';
import { missedFollowUps, useCollectedSince, useDayReports, useTeamResults, useWonSince } from '@/lib/team-queries';
import { useProspects } from '@/lib/growth-queries';
import { taskState, useTasks } from '@/lib/tasks-queries';
import { ageing, reminderDue } from '@/lib/ledger';
import { useInvoices, useUninvoiced } from '@/lib/money-queries';
import { LEAD_SOURCE_LABEL, useLeads, useQuotes } from '@/lib/sales-queries';

function todayLabel() {
  return new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** "25 min", "3 h", "2 days" since a timestamp. */
function since(iso: string, now: number) {
  const min = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (min < 60) return `${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? '' : 's'}`;
}

const money = (n: number) => formatInr(n).replace(/\.00$/, '');

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

type Need = { id: string; title: string; detail: string; action: string; tone: Tone; go: () => void; rank: number };

export default function TodayScreen() {
  const { profile, role } = useAuth();
  const firstName = profile?.full_name.split(' ')[0] || 'there';

  if (role === 'despatch') return <DespatchToday firstName={firstName} />;
  if (role === 'factory') return <FactoryToday firstName={firstName} />;
  return <SalesToday firstName={firstName} />;
}

function DespatchToday({ firstName }: { firstName: string }) {
  const c = useTheme();
  const { profile } = useAuth();
  const { data, isLoading } = useDespatches(true, profile?.id);
  const open = (data ?? []).filter((d) => d.despatch.status !== 'delivered');
  return (
    <Screen>
      <Header eyebrow={todayLabel()} title={`${greeting()}, ${firstName}`} right={<AskBrainButton />} />
      <Label style={{ marginLeft: Spacing.one }}>To deliver · {open.length}</Label>
      {isLoading ? <Loading /> : null}
      {!isLoading && open.length === 0 ? <Empty title="Nothing to deliver" detail="New despatches from the owner will appear here." /> : null}
      {open.length > 0 ? (
        <Card style={{ paddingVertical: Spacing.one }}>
          {open.map((d, i) => (
            <Row key={d.despatch.id} first={i === 0}>
              <View style={[styles.dot, { backgroundColor: d.despatch.status === 'pending' ? c.attention : c.primary }]} />
              <View style={{ flex: 1, gap: 2 }}>
                <Body weight="semibold">{d.party?.name ?? 'Customer'}</Body>
                <Body muted size={13}>{d.despatch.number} · {formatNum(d.items.reduce((s, x) => s + x.metres, 0))} m · {d.despatch.status === 'pending' ? 'to load' : 'loaded'}</Body>
              </View>
              <Button label="Open" size="small" onPress={() => router.push({ pathname: '/orders/despatch', params: { id: d.despatch.id } })} />
            </Row>
          ))}
        </Card>
      ) : null}
      <TrainingToday />
      <MyTasks />
    </Screen>
  );
}

function FactoryToday({ firstName }: { firstName: string }) {
  const c = useTheme();
  const today = addDaysIso(0);
  const entries = useProductionEntries(today);
  const stock = useFinishedStock();
  const raw = useRawStock();
  const done = (entries.data ?? []).length > 0;
  const low = (stock.data ?? []).filter((s) => s.low);
  const lowRaw = (raw.data ?? []).filter((r) => r.low);
  return (
    <Screen>
      <Header eyebrow={todayLabel()} title={`${greeting()}, ${firstName}`} right={<AskBrainButton />} />
      <Card style={{ gap: Spacing.three }}>
        <Body weight="semibold" size={16}>{done ? 'Production entered today' : 'Production not entered yet'}</Body>
        <Body muted>{done ? `${formatNum((entries.data ?? []).reduce((s, e) => s + e.good_m, 0))} m made today.` : 'Enter what the line made once the shift is done.'}</Body>
        <Button label={done ? 'Add or update' : 'Enter today’s production'} onPress={() => router.push('/factory/production')} />
      </Card>
      {low.length + lowRaw.length > 0 ? <Label style={{ marginLeft: Spacing.one }}>Running low</Label> : null}
      {low.length + lowRaw.length > 0 ? (
        <Card style={{ paddingVertical: Spacing.one }}>
          {low.map((s, i) => (
            <Row key={s.product.id} first={i === 0}>
              <View style={[styles.dot, { backgroundColor: c.attention }]} />
              <Body style={{ flex: 1 }}>{productName(s.product)}</Body>
              <Body muted size={13}>{formatNum(s.onHand)} m left</Body>
            </Row>
          ))}
          {lowRaw.map((r, i) => (
            <Row key={r.id} first={low.length === 0 && i === 0}>
              <View style={[styles.dot, { backgroundColor: c.attention }]} />
              <Body style={{ flex: 1 }}>{r.name}</Body>
              <Body muted size={13}>{r.daysLeft} days left</Body>
            </Row>
          ))}
        </Card>
      ) : null}
      <TrainingToday />
      <MyTasks />
    </Screen>
  );
}

function SalesToday({ firstName }: { firstName: string }) {
  const c = useTheme();
  const { isOwner } = useAuth();
  const leads = useLeads();
  const quotes = useQuotes();
  const orders = useOrders();
  const stock = useFinishedStock();
  const raw = useRawStock();
  const prospects = useProspects();
  const invoices = useInvoices();
  const tasks = useTasks();
  const team = useTeam();
  const { profile } = useAuth();
  const uninvoiced = useUninvoiced();
  const [showAll, setShowAll] = useState(false);
  const [showAllCalls, setShowAllCalls] = useState(false);
  const calling = useCalling();
  const myCalls = useMyCallsToday(profile?.id);
  const collected = useCollectedToday(isOwner);
  // The clock, refreshed every minute, so "not called for 30 min" alerts appear on time.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  const view = useMemo(() => {
    const ls = leads.data ?? [];
    const qs = quotes.data ?? [];
    const needs: Need[] = [];

    for (const item of qs) {
      const { quote: q, items } = item;
      const open = () => () => router.push({ pathname: '/leads/quote', params: { id: q.id } });
      const metres = formatNum(items.reduce((s, i) => s + i.metres, 0));
      if (q.status === 'draft') {
        const priced = items.length > 0 && items.every(isPriced);
        if (items.length === 0) {
          needs.push({ id: q.id, title: 'Add items', detail: `${item.customer} · ${q.number}`, action: 'Open', tone: 'neutral', go: open(), rank: 4 });
        } else if (!priced && isOwner) {
          needs.push({ id: q.id, title: 'Add your rate', detail: `${item.customer} · ${metres} m`, action: 'Rate', tone: 'calm', go: open(), rank: 0 });
        } else if (priced) {
          needs.push({ id: q.id, title: 'Send quote', detail: `${item.customer} · ${formatInr(totals(items).total)}`, action: 'Send', tone: 'calm', go: open(), rank: 1 });
        }
      }
      const f = followUpState(q);
      if (f?.due) {
        needs.push({
          id: q.id,
          title: f.pastCycle ? 'Past decision window' : `Follow up · day ${f.nextDay}`,
          detail: `${item.customer} · ${q.number} · sent ${f.age} d ago`,
          action: 'Open',
          tone: 'attention',
          go: open(),
          rank: 2,
        });
      }
    }

    const today = addDaysIso(0);
    const dueProspects = (prospects.data ?? []).filter((x) => x.next_action_date && x.next_action_date <= today && x.status !== 'converted' && x.status !== 'dropped');
    if (dueProspects.length > 0) {
      needs.push({
        id: 'prospects',
        title: `${dueProspects.length} prospect${dueProspects.length === 1 ? '' : 's'} to contact`,
        detail: dueProspects.slice(0, 2).map((x) => x.name).join(', ') + (dueProspects.length > 2 ? '…' : ''),
        action: 'Open',
        tone: 'calm',
        go: () => router.push('/leads/prospects'),
        rank: 2.8,
      });
    }
    if (isOwner) {
      const minutes = SALES.uncalledLeadMinutes * 60000;
      for (const l of ls.filter((x) => x.status === 'new' && !x.last_called_at && now - Date.parse(x.created_at) >= minutes)) {
        const who = team.data?.find((p) => p.id === l.assigned_to)?.full_name.split(' ')[0];
        needs.push({
          id: l.id,
          title: l.source === 'other' ? `New lead: ${l.contact_name}` : `New ${LEAD_SOURCE_LABEL[l.source]} lead: ${l.contact_name}`,
          detail: `Not called yet · ${since(l.created_at, now)} · ${who ? `with ${who}` : 'not given to anyone'}`,
          action: 'Open',
          tone: 'attention',
          go: () => router.push({ pathname: '/leads/lead', params: { id: l.id } }),
          rank: 0.5,
        });
      }
      for (const t of (tasks.data ?? []).filter((x) => x.status === 'open' && x.assigned_to !== profile?.id && taskState(x).text === 'Overdue')) {
        needs.push({
          id: t.id,
          title: 'Task overdue',
          detail: `${t.title} · ${team.data?.find((p) => p.id === t.assigned_to)?.full_name ?? 'someone'}`,
          action: 'Open',
          tone: 'attention',
          go: () => router.push({ pathname: '/more/task', params: { id: t.id } }),
          rank: 2.4,
        });
      }
      for (const u of uninvoiced.data ?? []) {
        needs.push({
          id: u.despatch.id,
          title: 'Raise invoice',
          detail: `${u.party.name} · ${u.despatch.number} · ${formatNum(u.items.reduce((s, x) => s + x.metres, 0))} m`,
          action: 'Invoice',
          tone: 'calm',
          go: () => router.push({ pathname: '/money/new-invoice', params: { despatchId: u.despatch.id } }),
          rank: 1.3,
        });
      }
      const todayIso = salesDay();
      for (const r of invoices.data ?? []) {
        const promised = r.invoice.promised_on;
        if (r.balance <= 0 || !promised) continue;
        if (promised > todayIso) continue;
        const broken = promised < todayIso;
        needs.push({
          id: r.invoice.id,
          title: broken ? 'Payment promise broken' : 'Payment promised today',
          detail: `${r.party?.name ?? 'Customer'} · ${r.invoice.number} · ${money(r.balance)}${broken ? ` · promised ${formatDay(promised)}` : ''}`,
          action: broken ? 'Remind' : 'Open',
          tone: broken ? 'attention' : 'calm',
          go: () => router.push({ pathname: '/money/invoice', params: { id: r.invoice.id } }),
          rank: broken ? 1.0 : 1.05,
        });
      }
      for (const r of (invoices.data ?? []).filter((x) => !x.invoice.promised_on && reminderDue(x))) {
        needs.push({
          id: r.invoice.id,
          title: r.daysOverdue > 0 ? `Payment overdue · ${r.daysOverdue} days` : 'Payment due soon',
          detail: `${r.party?.name ?? 'Customer'} · ${r.invoice.number} · ${formatInr(r.balance).replace(/\.00$/, '')}`,
          action: 'Remind',
          tone: r.daysOverdue > 0 ? 'attention' : 'calm',
          go: () => router.push({ pathname: '/money/invoice', params: { id: r.invoice.id } }),
          rank: r.daysOverdue > 0 ? 1.1 : 2.2,
        });
      }
      for (const b of orders.data ?? []) {
        const o = b.order;
        if (o.stage === 'dispatched' || o.stage === 'delivered' || o.stage === 'cancelled') continue;
        const left = b.items.reduce((s, i) => s + i.metres, 0) - b.despatches.reduce((s, d) => s + d.items.reduce((x, i) => x + i.metres, 0), 0);
        if (left > 0) {
          needs.push({
            id: o.id,
            title: 'Release despatch',
            detail: `${b.party?.name ?? 'Customer'} · ${o.number} · ${formatNum(left)} m to go`,
            action: 'Open',
            tone: 'calm',
            go: () => router.push({ pathname: '/orders/order', params: { id: o.id } }),
            rank: 1.2,
          });
        }
      }
      for (const s of (stock.data ?? []).filter((x) => x.low)) {
        needs.push({ id: s.product.id, title: 'Low stock', detail: `${productName(s.product)} · ${formatNum(s.onHand)} m left`, action: 'Factory', tone: 'attention', go: () => router.push('/factory'), rank: 2.5 });
      }
      for (const r of (raw.data ?? []).filter((x) => x.low)) {
        needs.push({ id: r.id, title: `${r.name} running low`, detail: `${r.daysLeft} days left at current use`, action: 'Factory', tone: 'attention', go: () => router.push('/factory'), rank: 2.6 });
      }
    }
    needs.sort((a, b) => a.rank - b.rank);

    const sent = qs.filter((x) => x.quote.status === 'sent');
    const sentValue = sent.reduce((s, x) => s + (x.items.every(isPriced) ? totals(x.items).total : 0), 0);
    return {
      needs,
      queue: callQueue(ls),
      quotesToSend: qs.filter((x) => x.quote.status === 'draft' && x.items.length > 0 && x.items.every(isPriced)).length,
      newLeads: ls.filter((l) => l.status === 'new').length,
      hot: ls.filter((l) => l.status === 'new' && l.score === 'hot').length,
      openQuotes: qs.filter((x) => x.quote.status === 'draft' || x.quote.status === 'sent').length,
      sentCount: sent.length,
      sentValue,
      followUpsDue: sent.filter((x) => followUpState(x.quote)?.due).length,
      pipeline: MAIN_STAGES.filter((st) => st !== 'won').map((st) => ({ stage: st, count: ls.filter((l) => l.status === st).length })),
      missed: missedFollowUps(ls, profile?.id).length,
    };
  }, [leads.data, quotes.data, orders.data, stock.data, raw.data, prospects.data, invoices.data, uninvoiced.data, tasks.data, team.data, profile?.id, isOwner, now]);

  const loading = leads.isLoading || quotes.isLoading;
  const isSales = !isOwner;
  const trainingNeeds = useTrainingNeeds(isOwner);
  const hiringNeeds = useHiringNeeds(isOwner);
  const ownerNeeds = useMemo(() => [...view.needs, ...trainingNeeds, ...hiringNeeds].sort((a, b) => a.rank - b.rank), [view.needs, trainingNeeds, hiringNeeds]);

  return (
    <Screen>
      <Header eyebrow={isOwner ? `Owner view · ${todayLabel()}` : todayLabel()} title={isOwner ? 'Business today' : `${greeting()}, ${firstName}`} right={<AskBrainButton />} />

      {isOwner ? <SetupCard /> : null}
      {isOwner ? <OwnerBusiness pipeline={view.pipeline} /> : null}

      {isOwner ? (
        <NeedsList needs={ownerNeeds} loading={loading} showAll={showAll} setShowAll={setShowAll} title="Needs your attention" />
      ) : null}

      {isOwner ? <Label style={styles.section}>Your calls</Label> : null}
      <View style={styles.grid}>
        <Card style={styles.tile}>
          <Body muted size={13}>Calls today</Body>
          <BigNumber>{myCalls.data?.calls ?? 0}<Text style={[styles.of, { color: c.textSecondary }]}> of {SALES.dailyCallTarget}</Text></BigNumber>
        </Card>
        <Card style={styles.tile}>
          <Body muted size={13}>Connected</Body>
          <BigNumber>{myCalls.data?.connected ?? 0}</BigNumber>
        </Card>
        <Card style={styles.tile}>
          <Body muted size={13}>Quotes to send</Body>
          <BigNumber tone={view.quotesToSend ? 'attention' : undefined}>{view.quotesToSend}</BigNumber>
        </Card>
        {isOwner ? (
          <Card style={styles.tile}>
            <Body muted size={13}>Collected today</Body>
            <BigNumber>{money(collected.data?.amount ?? 0)}</BigNumber>
          </Card>
        ) : (
          <MyScore userId={profile?.id} />
        )}
      </View>

      {view.queue.length > 0 ? (
        <Button
          label={`Start calling · ${view.queue.length} ${view.queue.length === 1 ? 'person' : 'people'}`}
          onPress={() => calling.call(view.queue[0].lead, view.queue.slice(1).map((q) => q.lead))}
        />
      ) : null}

      <Label style={styles.section}>Call now · {view.queue.length}</Label>
      {!loading && view.queue.length === 0 ? <Empty title="No one to call right now" detail="New leads and follow-ups due today appear here." /> : null}
      {view.queue.length > 0 ? (
        <Card style={{ paddingVertical: Spacing.one }}>
          {(showAllCalls ? view.queue : view.queue.slice(0, 8)).map((q, i) => (
            <Row key={q.lead.id} first={i === 0}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${q.lead.contact_name}`}
                style={{ flex: 1, gap: 4 }}
                onPress={() => router.push({ pathname: '/leads/lead', params: { id: q.lead.id } })}>
                <Body weight="semibold">{q.lead.company && q.lead.company !== q.lead.contact_name ? `${q.lead.contact_name} · ${q.lead.company}` : q.lead.contact_name}</Body>
                <Body muted size={13}>{q.detail}</Body>
                <Chip tone={q.tone}>{q.chip}</Chip>
              </Pressable>
              <CallButton onPress={() => calling.call(q.lead, view.queue.slice(view.queue.indexOf(q) + 1).map((x) => x.lead))} label={`Call ${q.lead.contact_name}`} />
            </Row>
          ))}
        </Card>
      ) : null}
      {view.queue.length > 8 ? <Button label={showAllCalls ? 'Show fewer' : `Show all ${view.queue.length}`} variant="secondary" onPress={() => setShowAllCalls((v) => !v)} /> : null}

      {isSales ? <NeedsList needs={view.needs} loading={loading} showAll={showAll} setShowAll={setShowAll} title="Needs you" /> : null}

      {isSales ? (
        <View style={[styles.hero, { backgroundColor: c.primary }]}>
          <Text style={[styles.heroLabel, { color: c.heroSubtext }]}>Quotes out with customers</Text>
          <Text style={[styles.heroValue, { color: c.onPrimary }]}>{money(view.sentValue)}</Text>
          <Text style={[styles.heroLabel, { color: c.heroSubtext }]}>
            {view.sentCount} quote{view.sentCount === 1 ? '' : 's'} sent · {view.followUpsDue} follow-up{view.followUpsDue === 1 ? '' : 's'} due
          </Text>
        </View>
      ) : null}

      {isSales ? <DayReportCard userId={profile?.id} missed={view.missed} /> : null}
      {isSales ? <TrainingToday /> : null}
    </Screen>
  );
}

function NeedsList({ needs, loading, showAll, setShowAll, title }: { needs: Need[]; loading: boolean; showAll: boolean; setShowAll: (f: (v: boolean) => boolean) => void; title: string }) {
  const c = useTheme();
  return (
    <>
      <Label style={styles.section}>{title} · {needs.length}</Label>
      {loading ? <Loading /> : null}
      {!loading && needs.length === 0 ? <Empty title="All clear" detail="Quotes to send, payments and despatches will show up here." /> : null}
      {needs.length > 0 ? (
        <Card style={{ paddingVertical: Spacing.one }}>
          {(showAll ? needs : needs.slice(0, 8)).map((n, i) => (
            <Row key={`${n.id}-${n.title}`} first={i === 0}>
              <View style={[styles.dot, { backgroundColor: n.tone === 'attention' ? c.attention : c.primary }]} />
              <View style={{ flex: 1, gap: 2 }}>
                <Body weight="semibold">{n.title}</Body>
                <Body muted size={13}>{n.detail}</Body>
              </View>
              <Button label={n.action} size="small" variant={n.tone === 'attention' ? 'urgent' : 'primary'} onPress={n.go} />
            </Row>
          ))}
        </Card>
      ) : null}
      {needs.length > 8 ? <Button label={showAll ? 'Show fewer' : `Show all ${needs.length}`} variant="secondary" onPress={() => setShowAll((v) => !v)} /> : null}
    </>
  );
}

/** Owner's view of the business: money this month, the pipeline and the team's week. */
function OwnerBusiness({ pipeline }: { pipeline: { stage: (typeof MAIN_STAGES)[number]; count: number }[] }) {
  const c = useTheme();
  const month = monthStart();
  const week = weekStart();
  const today = salesDay();
  const collected = useCollectedSince(month, true);
  const invoices = useInvoices();
  const won = useWonSince(month);
  const results = useTeamResults(week, today);
  const reports = useDayReports(today);
  const a = ageing(invoices.data ?? []);
  const overdueCount = a.open.filter((r) => r.daysOverdue > 0).length;
  const stages = [...pipeline, { stage: 'won' as const, count: won.data ?? 0 }];
  const total = stages.reduce((s, x) => s + x.count, 0);
  const shades = [0.35, 0.55, 0.78, 1];
  const sales = (results.data ?? []).filter((r) => r.role === 'sales');
  const sent = sales.filter((r) => (reports.data ?? []).some((d) => d.user_id === r.user_id));
  const notSent = sales.filter((r) => !sent.includes(r));
  const monthName = new Date().toLocaleDateString('en-IN', { month: 'long', timeZone: SALES.timeZone });

  return (
    <>
      <View style={[styles.hero, { backgroundColor: c.primary }]}>
        <Text style={[styles.heroLabel, { color: c.heroSubtext }]}>Collected in {monthName}</Text>
        <Text style={[styles.heroValue, { color: c.onPrimary }]}>{money(collected.data ?? 0)}</Text>
        <Text style={[styles.heroLabel, { color: c.heroSubtext }]}>
          {money(a.total)} more due · {overdueCount} invoice{overdueCount === 1 ? '' : 's'} overdue
        </Text>
      </View>

      <Label style={styles.section}>Pipeline</Label>
      <Card style={{ gap: 10 }}>
        <View style={[styles.bar, { backgroundColor: c.neutralSoft }]}>
          {total > 0
            ? stages.map((x, i) => (x.count > 0 ? <View key={x.stage} style={{ flex: x.count, backgroundColor: c.primary, opacity: shades[i] }} /> : null))
            : null}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
          {stages.map((x) => (
            <Body key={x.stage} muted size={13}>
              {x.stage === 'won' ? 'Won this month' : STAGE_LABEL[x.stage]} {x.count}
            </Body>
          ))}
        </View>
      </Card>

      <Label style={styles.section}>Team this week</Label>
      <Card style={{ paddingVertical: Spacing.two, gap: 0 }}>
        <View style={[styles.tr, { borderBottomColor: c.line }]}>
          <Text style={[styles.th, styles.tName, { color: c.textSecondary }]}>Person</Text>
          {['Calls', 'Talked', 'Quotes', 'Orders', 'Points'].map((h) => (
            <Text key={h} style={[styles.th, styles.tNum, { color: c.textSecondary }]}>{h}</Text>
          ))}
        </View>
        {results.isLoading ? <Loading /> : null}
        {(results.data ?? []).map((r, i, all) => (
          <View key={r.user_id} style={[styles.tr, { borderBottomColor: c.line, borderBottomWidth: i === all.length - 1 ? 0 : StyleSheet.hairlineWidth * 2 }]}>
            <Text numberOfLines={1} style={[styles.td, styles.tName, { color: c.text, fontFamily: FontFamily.sansSemiBold }]}>{r.full_name.split(' ')[0]}</Text>
            {[r.calls, r.connected, r.quotes, r.orders, r.points].map((v, j) => (
              <Text key={j} style={[styles.td, styles.tNum, { color: c.text }]}>{formatNum(v)}</Text>
            ))}
          </View>
        ))}
      </Card>
      {sales.length > 0 ? (
        <Pressable accessibilityRole="button" onPress={() => router.push('/more/day-reports')} style={{ paddingHorizontal: Spacing.one, gap: 2 }}>
          <Body muted size={13}>
            Day reports today: {sent.length ? sent.map((r) => r.full_name.split(' ')[0]).join(', ') + ' sent' : 'none yet'}
            {notSent.length ? ` · waiting for ${notSent.map((r) => r.full_name.split(' ')[0]).join(', ')}` : ''}
          </Body>
          <Body size={13} style={{ color: c.primaryText }}>See day reports ›</Body>
        </Pressable>
      ) : null}
    </>
  );
}

/** A salesperson's points today, with the week's total. */
function MyScore({ userId }: { userId: string | undefined }) {
  const today = salesDay();
  const day = useTeamResults(today, today, !!userId);
  const week = useTeamResults(weekStart(), today, !!userId);
  const mine = (rows: { user_id: string; points: number }[] | undefined) => rows?.find((r) => r.user_id === userId)?.points ?? 0;
  return (
    <Card style={styles.tile}>
      <Body muted size={13}>Score today</Body>
      <BigNumber>{formatNum(mine(day.data))}</BigNumber>
      <Body muted size={12}>{formatNum(mine(week.data))} this week</Body>
    </Card>
  );
}

/** End-of-day report prompt for salespeople. */
function DayReportCard({ userId, missed }: { userId: string | undefined; missed: number }) {
  const reports = useDayReports(salesDay(), !!userId);
  const mine = (reports.data ?? []).find((r) => r.user_id === userId);
  return (
    <Card style={{ gap: Spacing.two }}>
      <Body weight="semibold" size={16}>{mine ? 'Day report sent' : 'Close your day'}</Body>
      <Body muted>
        {mine
          ? `Sent at ${new Date(mine.submitted_at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: SALES.timeZone })}. You can send it again if more calls come in.`
          : missed > 0
            ? `${missed} follow-up${missed === 1 ? '' : 's'} not called today. Give a reason and send your numbers to the owner.`
            : 'Your numbers fill in by themselves. Add a note and send it to the owner.'}
      </Body>
      <Button label={mine ? 'Update day report' : 'Send day report'} variant={mine ? 'secondary' : 'primary'} onPress={() => router.push('/more/day-report')} />
    </Card>
  );
}

function CallButton({ onPress, label }: { onPress: () => void; label: string }) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.callBtn, { backgroundColor: c.primary, opacity: pressed ? 0.8 : 1 }]}>
      <Text style={{ color: c.onPrimary, fontSize: 18 }}>✆</Text>
    </Pressable>
  );
}

/** First-week checklist for the owner. Disappears once the basics are in. */
function SetupCard() {
  const company = useCompany();
  const products = useProducts(true);
  const team = useTeam();
  if (!company.data || !products.data || !team.data) return null;
  const c = company.data;
  const steps = [
    { done: !!(c.phone && c.bank_account && c.quote_terms), title: 'Company details', detail: 'Phone, bank account and quote terms appear on every quote and invoice', go: '/more/company' },
    { done: products.data.some((p) => p.rate_per_kg != null && p.hsn_code), title: 'Products and rates', detail: 'Add your diameters, set a rate and the HSN code for each', go: '/more/products' },
    { done: team.data.some((t) => t.role !== 'owner' && t.active), title: 'Your team', detail: 'Add sales, despatch and factory people with their mobile numbers', go: '/more/team' },
  ];
  if (steps.every((x) => x.done)) return null;
  return (
    <Card style={{ gap: Spacing.three }}>
      <Body weight="semibold" size={16}>Get set up · {steps.filter((x) => x.done).length} of {steps.length} done</Body>
      {steps.map((x) => (
        <View key={x.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Body weight="medium" muted={x.done}>{x.done ? '✓ ' : ''}{x.title}</Body>
            {x.done ? null : <Body muted size={13}>{x.detail}</Body>}
          </View>
          {x.done ? null : <Button label="Open" size="small" variant="secondary" onPress={() => router.push(x.go as never)} />}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: Radius.card, padding: 20, gap: Spacing.two },
  heroLabel: { fontFamily: FontFamily.sans, fontSize: 13 },
  heroValue: { fontFamily: FontFamily.serif, fontSize: 38, lineHeight: 44 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { flexGrow: 1, flexBasis: 100, gap: 4 },
  tile: { flexGrow: 1, flexBasis: 140, gap: 4 },
  of: { fontFamily: FontFamily.sans, fontSize: 15 },
  callBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  section: { marginTop: Spacing.two, marginLeft: Spacing.one },
  dot: { width: 8, height: 8, borderRadius: 4 },
  bar: { height: 14, borderRadius: 7, overflow: 'hidden', flexDirection: 'row' },
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth * 2, gap: 4 },
  th: { fontFamily: FontFamily.sansMedium, fontSize: 12 },
  td: { fontFamily: FontFamily.sans, fontSize: 15 },
  tName: { flex: 1.6 },
  tNum: { flex: 1, textAlign: 'right' },
});
