import { router } from 'expo-router';
import { createElement, useMemo, useState, type ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { useCalling } from '@/components/calling';
import { Body, Button, Card, Chip, ErrorText, Field, Label, type Tone } from '@/components/ui';
import { MAIN_STAGES, SIDE_STAGES, STAGE_LABEL, daysAgo, dialNumber, formatDay, salesDay, SALES } from '@/constants/sales';
import { FontFamily, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import type { Lead, LeadScore, LeadStatus, Profile } from '@/lib/database.types';
import { useTeam } from '@/lib/queries';
import { useUpdateLead } from '@/lib/sales-queries';

const PAGE = 30;
const HEAT_TONE: Record<LeadScore, Tone> = { hot: 'attention', warm: 'calm', cold: 'neutral' };
const HEAT_LABEL: Record<LeadScore, string> = { hot: 'Hot', warm: 'Warm', cold: 'Cold' };
const ALL_STAGES: LeadStatus[] = [...MAIN_STAGES, ...SIDE_STAGES];

/** Overdue first, then hotter, then the oldest. */
function priority(a: Lead, b: Lead) {
  const today = salesDay();
  const od = (l: Lead) => (l.next_follow_up && l.next_follow_up < today ? 0 : 1);
  const h = (l: Lead) => (l.score === 'hot' ? 0 : l.score === 'cold' ? 2 : 1);
  return od(a) - od(b) || h(a) - h(b) || a.created_at.localeCompare(b.created_at);
}

export function LeadBoard({ leads }: { leads: Lead[] }) {
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const [moving, setMoving] = useState<{ lead: Lead; to: LeadStatus | null } | null>(null);
  const team = useTeam();
  const byStage = useMemo(() => {
    const m = new Map<LeadStatus, Lead[]>(ALL_STAGES.map((s) => [s, []]));
    for (const l of leads) m.get(l.status)?.push(l);
    for (const s of ALL_STAGES) m.get(s)!.sort(priority);
    return m;
  }, [leads]);

  const people = team.data ?? [];
  return (
    <>
      {wide ? (
        <WideBoard byStage={byStage} people={people} onMove={(lead, to) => setMoving({ lead, to })} />
      ) : (
        <NarrowBoard byStage={byStage} people={people} onMove={(lead, to) => setMoving({ lead, to })} />
      )}
      <Modal visible={!!moving} transparent animationType="fade" onRequestClose={() => setMoving(null)}>
        {moving ? <MoveDialog lead={moving.lead} initial={moving.to} onClose={() => setMoving(null)} /> : null}
      </Modal>
    </>
  );
}

// ───────── Phone: stage tabs, one column at a time ─────────
function NarrowBoard({ byStage, people, onMove }: { byStage: Map<LeadStatus, Lead[]>; people: Profile[]; onMove: (l: Lead, to: LeadStatus | null) => void }) {
  const c = useTheme();
  const [stage, setStage] = useState<LeadStatus>('new');
  const [limit, setLimit] = useState(PAGE);
  const list = byStage.get(stage) ?? [];
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {ALL_STAGES.map((s) => {
          const on = s === stage;
          return (
            <Pressable
              key={s}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => {
                setStage(s);
                setLimit(PAGE);
              }}
              style={[styles.tab, { backgroundColor: on ? c.primary : c.card }]}>
              <Text style={{ fontFamily: FontFamily.sansMedium, fontSize: 13, color: on ? c.onPrimary : c.textSecondary }}>
                {STAGE_LABEL[s]} · {byStage.get(s)?.length ?? 0}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {list.length === 0 ? (
        <Card style={{ alignItems: 'center', paddingVertical: Spacing.four }}>
          <Body muted>No leads in {STAGE_LABEL[stage]}</Body>
        </Card>
      ) : null}
      {list.slice(0, limit).map((l) => (
        <LeadTile key={l.id} lead={l} people={people} onMove={() => onMove(l, null)} />
      ))}
      {list.length > limit ? <Button label={`Show ${Math.min(PAGE, list.length - limit)} more`} variant="secondary" onPress={() => setLimit((x) => x + PAGE)} /> : null}
    </>
  );
}

// ───────── Computer: columns, drag a card to move it ─────────
function WideBoard({ byStage, people, onMove }: { byStage: Map<LeadStatus, Lead[]>; people: Profile[]; onMove: (l: Lead, to: LeadStatus | null) => void }) {
  const c = useTheme();
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<LeadStatus | null>(null);
  const [limits, setLimits] = useState<Partial<Record<LeadStatus, number>>>({});
  const find = (id: string) => [...byStage.values()].flat().find((l) => l.id === id);

  const column = (s: LeadStatus, narrow = false) => {
    const list = byStage.get(s) ?? [];
    const limit = limits[s] ?? (narrow ? 3 : PAGE);
    const body = (
      <View style={[styles.col, narrow && styles.colSide, { backgroundColor: over === s ? c.primarySoft : c.backgroundSelected, borderColor: over === s ? c.primary : 'transparent' }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <Text style={{ fontFamily: FontFamily.sansMedium, fontSize: 14, color: c.text }}>{STAGE_LABEL[s]}</Text>
          <Text style={{ fontFamily: FontFamily.sansMedium, fontSize: 13, color: c.textSecondary }}>{list.length}</Text>
        </View>
        {over === s && dragId ? <Body muted size={12}>Drop to move here</Body> : null}
        {list.slice(0, limit).map((l) => (
          <Draggable key={l.id} id={l.id} onStart={setDragId} onEnd={() => { setDragId(null); setOver(null); }}>
            <LeadTile lead={l} people={people} compact onMove={() => onMove(l, null)} />
          </Draggable>
        ))}
        {list.length > limit ? (
          <Button size="small" variant="secondary" label={narrow ? `Show all ${list.length}` : `Show ${Math.min(PAGE, list.length - limit)} more`} onPress={() => setLimits((x) => ({ ...x, [s]: narrow ? list.length : limit + PAGE }))} />
        ) : null}
      </View>
    );
    return (
      <DropZone
        key={s}
        onOver={() => dragId && setOver(s)}
        onLeave={() => setOver((o) => (o === s ? null : o))}
        onDrop={(id) => {
          setOver(null);
          setDragId(null);
          const l = find(id);
          if (l && l.status !== s) onMove(l, s);
        }}
        style={{ flex: narrow ? 0.8 : 1, minWidth: 0 }}>
        {body}
      </DropZone>
    );
  };

  return (
    <View style={{ gap: 8 }}>
      <Body muted size={12}>Drag a card to another column to move it. You confirm the move before it saves.</Body>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
        {MAIN_STAGES.map((s) => column(s))}
        <View style={{ flex: 0.8, gap: 10, minWidth: 0 }}>{SIDE_STAGES.map((s) => column(s, true))}</View>
      </View>
    </View>
  );
}

/** Web-only drag source; on phones it renders the card as is. */
function Draggable({ id, onStart, onEnd, children }: { id: string; onStart: (id: string) => void; onEnd: () => void; children: ReactNode }) {
  if (Platform.OS !== 'web') return <>{children}</>;
  return createElement(
    'div',
    {
      draggable: true,
      style: { cursor: 'grab', marginBottom: 8 },
      onDragStart: (e: { dataTransfer: { setData: (t: string, v: string) => void; effectAllowed: string } }) => {
        e.dataTransfer.setData('text/plain', id);
        e.dataTransfer.effectAllowed = 'move';
        onStart(id);
      },
      onDragEnd: onEnd,
    },
    children,
  );
}

function DropZone({ onOver, onLeave, onDrop, style, children }: { onOver: () => void; onLeave: () => void; onDrop: (id: string) => void; style: object; children: ReactNode }) {
  if (Platform.OS !== 'web') return <View style={style}>{children}</View>;
  return createElement(
    'div',
    {
      style: { display: 'flex', flexDirection: 'column', ...style },
      onDragOver: (e: { preventDefault: () => void }) => {
        e.preventDefault();
        onOver();
      },
      onDragLeave: onLeave,
      onDrop: (e: { preventDefault: () => void; dataTransfer: { getData: (t: string) => string } }) => {
        e.preventDefault();
        const id = e.dataTransfer.getData('text/plain');
        if (id) onDrop(id);
      },
    },
    children,
  );
}

// ───────── Card ─────────
function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
}

export function LeadTile({ lead: l, people, compact, onMove }: { lead: Lead; people: Profile[]; compact?: boolean; onMove: () => void }) {
  const c = useTheme();
  const calling = useCalling();
  const [open, setOpen] = useState(!compact);
  const today = salesDay();
  const overdue = !!l.next_follow_up && l.next_follow_up < today && l.status !== 'won' && l.status !== 'lost';
  const owner = people.find((p) => p.id === l.assigned_to);
  const canCall = !!dialNumber(l.phone) && l.status !== 'won' && l.status !== 'lost';
  const sub = [l.company && l.company !== l.contact_name ? l.company : null, l.location, l.quantity_note].filter(Boolean).join(' · ');
  const next = l.status === 'not_now' && l.next_follow_up
    ? `Try again ${formatDay(l.next_follow_up)}`
    : [l.next_step, l.next_follow_up ? (overdue ? `overdue ${daysAgo(l.next_follow_up)} d` : formatDay(l.next_follow_up)) : null].filter(Boolean).join(' · ');
  const contacted = l.last_contacted_at ?? l.last_called_at;

  return (
    <Card style={{ gap: 8, padding: compact ? 12 : Spacing.three }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${l.contact_name}, ${STAGE_LABEL[l.status]}`}
        onPress={() => (compact ? setOpen((o) => !o) : router.push({ pathname: '/leads/lead', params: { id: l.id } }))}
        style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
          <Body weight="semibold" size={compact ? 14 : 16} style={{ flex: 1 }}>{l.contact_name}</Body>
          {l.score && l.status !== 'won' && l.status !== 'lost' ? <Chip tone={HEAT_TONE[l.score]}>{HEAT_LABEL[l.score]}</Chip> : null}
        </View>
        {sub ? <Body muted size={13}>{sub}</Body> : null}
        {next ? (
          <Body size={13} style={{ color: overdue ? c.attentionText : c.text }}>
            <Text style={{ fontFamily: FontFamily.sansMedium }}>Next: </Text>
            {next}
          </Body>
        ) : null}
        {l.status === 'lost' && l.lost_reason ? <Body muted size={13}>Lost: {l.lost_reason}</Body> : null}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Body muted size={12}>{contacted ? `Last contact ${formatDay(contacted.slice(0, 10))}` : 'Not contacted yet'}</Body>
          {owner ? (
            <View accessibilityLabel={`Handled by ${owner.full_name}`} style={[styles.avatar, { backgroundColor: c.primarySoft }]}>
              <Text style={{ fontFamily: FontFamily.sansMedium, fontSize: 11, color: c.primarySoftText }}>{initials(owner.full_name)}</Text>
            </View>
          ) : null}
        </View>
      </Pressable>
      {open ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {canCall ? <Small label="✆ Call" onPress={() => calling.call(l)} /> : null}
          {canCall ? <Small label="WhatsApp" onPress={() => calling.whatsapp(l)} /> : null}
          <Small label="Move ›" onPress={onMove} />
          {compact ? <Small label="Open" onPress={() => router.push({ pathname: '/leads/lead', params: { id: l.id } })} /> : null}
        </View>
      ) : null}
    </Card>
  );
}

function Small({ label, onPress }: { label: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.small, { backgroundColor: c.primarySoft, opacity: pressed ? 0.75 : 1 }]}>
      <Text numberOfLines={1} style={{ fontFamily: FontFamily.sansMedium, fontSize: 13, color: c.primarySoftText }}>{label}</Text>
    </Pressable>
  );
}

// ───────── Move dialog ─────────
const DAYS = [
  { d: 7, label: 'In a week' },
  { d: 14, label: 'In 2 weeks' },
  { d: 30, label: 'In a month' },
  { d: 90, label: 'In 3 months' },
];

export function MoveDialog({ lead, initial, onClose }: { lead: Lead; initial: LeadStatus | null; onClose: () => void }) {
  const c = useTheme();
  const update = useUpdateLead();
  const { isOwner } = useAuth();
  const [to, setTo] = useState<LeadStatus | null>(initial);
  const [date, setDate] = useState<string>(salesDay(SALES.notNowDays));
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState('');

  async function save() {
    setMsg('');
    if (!to) return setMsg('Pick a stage.');
    if (to === 'lost' && !reason.trim()) return setMsg('Write why it was lost.');
    if (to === 'not_now' && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return setMsg('Pick the date to try again.');
    try {
      await update.mutateAsync({
        id: lead.id,
        status: to,
        lost_reason: to === 'lost' ? reason.trim() : null,
        ...(to === 'not_now' ? { next_follow_up: date, next_step: 'Call again' } : {}),
        ...(to === 'won' || to === 'lost' ? { next_follow_up: null, next_step: null } : {}),
      });
      onClose();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <View style={styles.backdrop}>
      <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={[styles.dialog, { backgroundColor: c.card }]}>
        <Text style={{ fontFamily: FontFamily.serif, fontSize: 22, color: c.text }}>Move {lead.contact_name}</Text>
        <Body muted size={13}>Now in {STAGE_LABEL[lead.status]}</Body>
        <Label>Move to</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ALL_STAGES.filter((s) => s !== lead.status).map((s) => {
            const on = s === to;
            return (
              <Pressable key={s} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => setTo(s)} style={[styles.pick, { backgroundColor: on ? c.primary : c.neutralSoft }]}>
                <Text style={{ fontFamily: on ? FontFamily.sansMedium : FontFamily.sans, fontSize: 14, color: on ? c.onPrimary : c.text }}>{STAGE_LABEL[s]}</Text>
              </Pressable>
            );
          })}
        </View>
        {to === 'not_now' ? (
          <View style={{ gap: 8 }}>
            <Body weight="medium" size={14}>Try again on · {formatDay(date)}</Body>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {DAYS.map((x) => {
                const v = salesDay(x.d);
                const on = v === date;
                return (
                  <Pressable key={x.d} onPress={() => setDate(v)} style={[styles.pick, { backgroundColor: on ? c.primary : c.neutralSoft }]}>
                    <Text style={{ fontFamily: FontFamily.sans, fontSize: 14, color: on ? c.onPrimary : c.text }}>{x.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Field label="Or a date" value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" autoCapitalize="none" />
          </View>
        ) : null}
        {to === 'lost' ? <Field label="Why was it lost?" value={reason} onChangeText={setReason} placeholder="Price, went with steel, no project…" /> : null}
        {to === 'quoted' ? <Body muted size={13}>Tip: create the quote from the lead page so it is tracked and followed up.</Body> : null}
        {to === 'won' && !isOwner ? <Body muted size={13}>The owner turns the accepted quote into an order.</Body> : null}
        <ErrorText>{msg}</ErrorText>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Button label="Cancel" variant="secondary" onPress={onClose} /></View>
          <View style={{ flex: 1 }}><Button label="Save" onPress={save} busy={update.isPending} disabled={!to} /></View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { minHeight: 38, paddingHorizontal: 14, borderRadius: Radius.pill, justifyContent: 'center' },
  col: { borderRadius: 18, padding: 10, gap: 8, borderWidth: 2, minHeight: 120 },
  colSide: { minHeight: 80 },
  avatar: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  small: { flex: 1, minHeight: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(20,25,22,0.45)', padding: 16 },
  dialog: { width: '100%', maxWidth: 460, borderRadius: Radius.card, padding: 20, gap: 12 },
  pick: { minHeight: 40, paddingHorizontal: 14, borderRadius: Radius.pill, justifyContent: 'center' },
});
