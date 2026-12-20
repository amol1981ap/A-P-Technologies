import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { BigNumber, Body, Button, Card, Chip, ChipPicker, Empty, ErrorText, Field, Label, Loading, Meter, Notice, Row, Screen, Toggle } from '@/components/ui';
import { FontFamily, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { formatDate, formatNum } from '@/lib/calc';
import type { IncentiveKind, IncentivePerson, IncentiveSettings, IncentiveSheet } from '@/lib/database.types';
import { KIND_LABEL, useIncentiveSheet, useSaveEntry, useSaveMonth, useSaveRules, useSetKind } from '@/lib/incentive-queries';
import { shareCsv } from '@/lib/quote-pdf';

const formatInr = (n: number) => `${n < 0 ? '−' : ''}₹${Math.round(Math.abs(n)).toLocaleString('en-IN')}`;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
const num = (s: string) => (s.trim() === '' ? null : Number(s.replace(/,/g, '')));
const str = (n: number | null | undefined) => (n == null ? '' : String(n));
const bad = (s: string) => s.trim() !== '' && !Number.isFinite(Number(s.replace(/,/g, '')));

const KIND_OPTIONS: { value: IncentiveKind | 'none'; label: string }[] = [
  ...(Object.keys(KIND_LABEL) as IncentiveKind[]).map((k) => ({ value: k, label: KIND_LABEL[k] })),
  { value: 'none', label: 'Not on the sheet' },
];

export default function IncentivesScreen() {
  const c = useTheme();
  const { isOwner } = useAuth();
  const [cursor, setCursor] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const month = iso(cursor);
  const label = cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const sheet = useIncentiveSheet(month);
  const step = (n: number) => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + n, 1));

  if (!isOwner) {
    return (
      <Screen nested>
        <Empty title="Owner only" detail="Incentives are visible only to the owner." />
      </Screen>
    );
  }

  return (
    <Screen nested>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => step(-1)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 26, color: c.primaryText }}>‹</Text>
        </Pressable>
        <Text style={{ fontFamily: FontFamily.serif, fontSize: 24, color: c.text }}>{label}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => step(1)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 26, color: c.primaryText }}>›</Text>
        </Pressable>
      </View>
      {sheet.isLoading ? <Loading /> : null}
      <ErrorText>{sheet.error?.message}</ErrorText>
      {sheet.data ? <Sheet d={sheet.data} label={label} /> : null}
    </Screen>
  );
}

function Sheet({ d, label }: { d: IncentiveSheet; label: string }) {
  const [msg, setMsg] = useState('');
  async function download() {
    setMsg('');
    const rows = [['Name', 'Role', 'Days present', 'Late', 'Km', 'Incentive', 'Quarter bonus', 'Petrol', 'Adjustment', 'Total', 'Note']];
    for (const p of d.people) {
      rows.push([p.name, KIND_LABEL[p.kind], str(p.days_present), str(p.late_count), str(p.km), String(p.earned), String(p.quarter), String(p.petrol), String(p.adjustment), String(p.total), p.note]);
    }
    rows.push(['Total', '', '', '', '', '', '', '', '', String(d.total), '']);
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    try {
      await shareCsv(csv, `incentives-${d.month.slice(0, 7)}.csv`);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <>
      <Card style={{ gap: 6 }}>
        <Label>Incentives for {label}</Label>
        <BigNumber>{formatInr(d.total)}</BigNumber>
        <Body muted size={13}>
          {d.people.length} {d.people.length === 1 ? 'person' : 'people'} on the sheet. Paid with salary for this month. Numbers update as payments, production and attendance come in.
        </Body>
        {d.people.length ? <Button label="Download the sheet (CSV)" variant="secondary" size="small" onPress={download} /> : null}
        <ErrorText>{msg}</ErrorText>
      </Card>

      <Factory key={`${d.month}-${d.factory.target_set ? d.factory.target_m : ''}`} d={d} />

      {d.people.length === 0 ? (
        <Empty title="Nobody on the sheet yet" detail="Choose each person's role below to add them." />
      ) : (
        d.people.map((p) => <Person key={p.profile_id} p={p} d={d} />)
      )}

      {d.unattributed > 0 ? (
        <Notice>
          {formatInr(d.unattributed)} (before GST) was collected this month on orders not credited to anyone on the sheet as Sales. Assign the lead in Leads, or add the person below as Sales.
        </Notice>
      ) : null}

      <Unassigned d={d} />
      <Rules s={d.settings} />
    </>
  );
}

function Factory({ d }: { d: IncentiveSheet }) {
  const f = d.factory;
  const save = useSaveMonth();
  const [target, setTarget] = useState(str(f.target_set ? f.target_m : null));
  const scrapOk = (f.scrap_pct ?? 0) < d.settings.scrap_max_pct;
  const status = !f.target_m
    ? 'Set this month’s target to work out the factory bonus.'
    : f.gate
      ? f.extra
        ? 'Bonus earned, with the low-scrap extra.'
        : 'Bonus earned.'
      : !f.hit
        ? 'Target not reached yet: no factory bonus.'
        : 'Target reached but a condition failed: no factory bonus.';

  return (
    <Card style={{ gap: 10 }}>
      <Label>Factory team bonus</Label>
      <Body>
        Good output {formatNum(f.good_m)} m{f.target_m ? ` of ${formatNum(f.target_m)} m target` : ''} · scrap {f.scrap_pct == null ? '—' : `${f.scrap_pct}%`}
      </Body>
      {f.target_m ? <Meter value={f.good_m / f.target_m} tone={f.hit ? 'calm' : 'attention'} /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Chip tone={f.hit ? 'calm' : 'attention'}>{f.hit ? 'Target hit' : 'Target not hit'}</Chip>
        <Chip tone={scrapOk ? 'calm' : 'attention'}>Scrap under {d.settings.scrap_max_pct}%</Chip>
        <Chip tone={f.safety_incident ? 'attention' : 'calm'}>{f.safety_incident ? 'Safety incident' : 'No safety incident'}</Chip>
        <Chip tone={f.process_fail ? 'attention' : 'calm'}>{f.process_fail ? 'Batch failed (process)' : 'No process failure'}</Chip>
      </View>
      <Body weight="medium">{status}</Body>
      <Field
        label="This month’s target (good metres)"
        value={target}
        onChangeText={setTarget}
        keyboard="decimal-pad"
        hint={d.settings.default_target_m ? `Leave empty to use the usual ${formatNum(d.settings.default_target_m)} m.` : 'Tip: about 85% of what all lines make in a normal full month.'}
      />
      {bad(target) ? <ErrorText>Enter a number.</ErrorText> : null}
      <Button label="Save target" size="small" variant="secondary" disabled={bad(target)} busy={save.isPending} onPress={() => save.mutate({ month: d.month, target_m: num(target) })} />
      <Toggle label="A safety incident happened this month" value={f.safety_incident} onChange={(v) => save.mutate({ month: d.month, safety_incident: v })} />
      <Toggle label="A batch failed testing through a process mistake" value={f.process_fail} onChange={(v) => save.mutate({ month: d.month, process_fail: v })} />
      <ErrorText>{save.error?.message}</ErrorText>
    </Card>
  );
}

function Person({ p, d }: { p: IncentivePerson; d: IncentiveSheet }) {
  const [open, setOpen] = useState(false);
  const s = d.settings;
  const factoryKind = p.kind !== 'sales';
  const parts: string[] = [];
  if (p.kind === 'sales') {
    parts.push(`Collected ${formatInr(p.collected)} before GST → incentive ${formatInr(p.earned)}`);
    if (d.quarter_end) parts.push(`Quarter: ${formatInr(p.collected_q)} of ${formatInr(s.quarter_target)} → bonus ${formatInr(p.quarter)}`);
    else parts.push(`Quarter so far: ${formatInr(p.collected_q)} of ${formatInr(s.quarter_target)}`);
    parts.push(`Petrol ${formatNum(p.km ?? 0)} km → ${formatInr(p.petrol)}`);
  } else {
    if (p.days_present == null) parts.push('Enter days present to work this out.');
    else if (p.factor === 0) parts.push(`${p.late_count} late arrivals (limit ${s.late_limit}): no bonus this month.`);
    else parts.push(`${p.days_present} days present${p.factor != null && p.factor < 1 ? ` → ${Math.round(p.factor * 100)}% of the bonus` : ' → full bonus'}${p.late_count ? ` · ${p.late_count} late` : ''}`);
    if ((p.kind === 'quality' || p.kind === 'despatch') && !p.ok) parts.push('Condition not ticked as met.');
    parts.push(`Bonus ${formatInr(p.earned)}`);
  }
  if (p.adjustment) parts.push(`Adjustment ${formatInr(p.adjustment)}`);

  return (
    <Card style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Body weight="semibold">{p.name}</Body>
          <View style={{ flexDirection: 'row' }}>
            <Chip tone="neutral">{KIND_LABEL[p.kind]}</Chip>
          </View>
        </View>
        <BigNumber tone={factoryKind && p.days_present == null ? 'attention' : undefined}>{formatInr(p.total)}</BigNumber>
      </View>
      {parts.map((t) => (
        <Body key={t} muted size={13}>
          {t}
        </Body>
      ))}
      {p.note ? <Body size={13}>Note: {p.note}</Body> : null}
      {p.lines && p.lines.length ? <SalesLines p={p} s={s} /> : null}
      {open ? <PersonForm p={p} d={d} onDone={() => setOpen(false)} /> : <Button label={factoryKind && p.days_present == null ? 'Enter attendance' : 'Edit'} size="small" variant="secondary" onPress={() => setOpen(true)} />}
    </Card>
  );
}

function SalesLines({ p, s }: { p: IncentivePerson; s: IncentiveSettings }) {
  return (
    <View>
      {(p.lines ?? []).map((l, i) => (
        <Row key={`${l.invoice_no}-${i}`} first={i === 0}>
          <View style={{ flex: 1 }}>
            <Body size={13}>
              {l.invoice_no} · {l.party ?? '—'}
            </Body>
            <Body muted size={12}>
              {formatDate(l.received_on)} · {formatInr(l.pre_gst)} before GST · {l.discounted ? `${s.discount_pct}% (below list rate)` : `${s.sales_pct}%`}
              {l.first_order ? ` + ${s.new_customer_pct}% new customer` : ''}
            </Body>
          </View>
          <Body size={13} weight="medium">
            {formatInr(l.earned)}
          </Body>
        </Row>
      ))}
    </View>
  );
}

function PersonForm({ p, d, onDone }: { p: IncentivePerson; d: IncentiveSheet; onDone: () => void }) {
  const save = useSaveEntry();
  const setKind = useSetKind();
  const [days, setDays] = useState(str(p.days_present));
  const [late, setLate] = useState(str(p.late_count));
  const [km, setKm] = useState(str(p.km));
  const [ok, setOk] = useState(p.ok);
  const [adj, setAdj] = useState(p.adjustment ? String(p.adjustment) : '');
  const [note, setNote] = useState(p.note);
  const [kind, setKindValue] = useState<IncentiveKind | 'none'>(p.kind);
  const invalid = [days, late, km, adj].some(bad);

  async function submit() {
    if (kind !== p.kind) {
      await setKind.mutateAsync({ profile_id: p.profile_id, kind: kind === 'none' ? null : kind });
      if (kind === 'none') return onDone();
    }
    await save.mutateAsync({
      month: d.month,
      profile_id: p.profile_id,
      days_present: num(days),
      late_count: num(late),
      km: num(km),
      ok,
      adjustment: num(adj) ?? 0,
      note: note.trim(),
    });
    onDone();
  }

  return (
    <View style={{ gap: Spacing.three }}>
      {p.kind === 'sales' ? (
        <Field label="Km travelled for site and dealer visits" value={km} onChangeText={setKm} keyboard="decimal-pad" />
      ) : (
        <>
          <Field label={`Days present (full bonus at ${d.settings.full_days})`} value={days} onChangeText={setDays} keyboard="decimal-pad" />
          <Field label={`Late arrivals (more than ${d.settings.late_limit} = no bonus)`} value={late} onChangeText={setLate} keyboard="numeric" />
        </>
      )}
      {p.kind === 'quality' ? <Toggle label="Every test recorded on time, no quality complaints" value={ok} onChange={setOk} /> : null}
      {p.kind === 'despatch' ? <Toggle label="No wrong despatch, stock count matched" value={ok} onChange={setOk} /> : null}
      <Field label="Adjustment ₹ (+ or −, optional)" value={adj} onChangeText={setAdj} keyboard="numeric" />
      <Field label="Note (optional)" value={note} onChangeText={setNote} />
      <ChipPicker label="Role on the sheet" options={KIND_OPTIONS} value={kind} onChange={setKindValue} />
      {invalid ? <ErrorText>Numbers only, please.</ErrorText> : null}
      <ErrorText>{save.error?.message ?? setKind.error?.message}</ErrorText>
      <Button label="Save" size="small" disabled={invalid} busy={save.isPending || setKind.isPending} onPress={submit} />
      <Button label="Cancel" size="small" variant="secondary" onPress={onDone} />
    </View>
  );
}

function Unassigned({ d }: { d: IncentiveSheet }) {
  const setKind = useSetKind();
  if (!d.unassigned.length) return null;
  return (
    <Card style={{ gap: 10 }}>
      <Label>Team not on the sheet</Label>
      <Body muted size={13}>
        Choose a role to add someone. Sales earn on payments; operators and supervisors share the factory bonus; quality and despatch earn their fixed bonus.
      </Body>
      {d.unassigned.map((u, i) => (
        <View key={u.profile_id} style={{ gap: 6, paddingTop: i ? 10 : 0 }}>
          <Body weight="medium">{u.name}</Body>
          <ChipPicker
            options={KIND_OPTIONS.filter((o) => o.value !== 'none')}
            value={null}
            onChange={(k) => setKind.mutate({ profile_id: u.profile_id, kind: k as IncentiveKind })}
          />
        </View>
      ))}
      <ErrorText>{setKind.error?.message}</ErrorText>
    </Card>
  );
}

const RULE_FIELDS: { key: keyof IncentiveSettings; label: string }[] = [
  { key: 'sales_pct', label: 'Sales: % of payment before GST' },
  { key: 'discount_pct', label: 'Sales: % when sold below list rate' },
  { key: 'new_customer_pct', label: 'Sales: extra % on a new customer’s first order' },
  { key: 'quarter_target', label: 'Sales: quarter collections target ₹ (before GST)' },
  { key: 'quarter_bonus', label: 'Sales: quarter bonus ₹' },
  { key: 'petrol_per_km', label: 'Petrol ₹ per km' },
  { key: 'default_target_m', label: 'Factory: usual monthly target (good metres)' },
  { key: 'scrap_max_pct', label: 'Factory: scrap must be under %' },
  { key: 'scrap_extra_pct', label: 'Factory: extra when scrap under %' },
  { key: 'operator_base', label: 'Operator bonus ₹' },
  { key: 'operator_extra', label: 'Operator low-scrap extra ₹' },
  { key: 'supervisor_base', label: 'Supervisor bonus ₹' },
  { key: 'supervisor_extra', label: 'Supervisor low-scrap extra ₹' },
  { key: 'quality_bonus', label: 'Quality bonus ₹' },
  { key: 'despatch_bonus', label: 'Despatch bonus ₹' },
  { key: 'full_days', label: 'Days present for the full bonus' },
  { key: 'late_limit', label: 'Late arrivals allowed' },
];

function Rules({ s }: { s: IncentiveSettings }) {
  const [open, setOpen] = useState(false);
  const save = useSaveRules();
  const [vals, setVals] = useState<Record<string, string>>({});
  const invalid = Object.values(vals).some((v) => v.trim() === '' || bad(v));

  return (
    <Card style={{ gap: 10 }}>
      <Label>Rules</Label>
      <Body muted size={13}>
        Sales {s.sales_pct}% of payments before GST ({s.discount_pct}% below list rate, +{s.new_customer_pct}% new customer), {formatInr(s.quarter_bonus)} quarter bonus over {formatInr(s.quarter_target)}, petrol ₹{s.petrol_per_km}/km. Factory: operator {formatInr(s.operator_base)} + {formatInr(s.operator_extra)}, supervisor {formatInr(s.supervisor_base)} + {formatInr(s.supervisor_extra)} when the target is hit with scrap under {s.scrap_max_pct}% (extra under {s.scrap_extra_pct}%). Pro rata on {s.full_days} days; none above {s.late_limit} late arrivals.
      </Body>
      {open ? (
        <>
          {RULE_FIELDS.map((f) => (
            <Field key={f.key} label={f.label} value={vals[f.key] ?? ''} onChangeText={(t) => setVals({ ...vals, [f.key]: t })} keyboard="decimal-pad" />
          ))}
          {invalid ? <ErrorText>Every rule needs a number.</ErrorText> : null}
          <ErrorText>{save.error?.message}</ErrorText>
          <Button
            label="Save rules"
            size="small"
            disabled={invalid}
            busy={save.isPending}
            onPress={() => save.mutate(Object.fromEntries(Object.entries(vals).map(([k, v]) => [k, Number(v)])) as Partial<IncentiveSettings>, { onSuccess: () => setOpen(false) })}
          />
          <Button label="Cancel" size="small" variant="secondary" onPress={() => setOpen(false)} />
        </>
      ) : (
        <Button
          label="Change the rules"
          size="small"
          variant="secondary"
          onPress={() => {
            setVals(Object.fromEntries(RULE_FIELDS.map((f) => [f.key, String(s[f.key])])));
            setOpen(true);
          }}
        />
      )}
    </Card>
  );
}
