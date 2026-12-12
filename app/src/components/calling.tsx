import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Body, Button, ChipPicker, ErrorText, Field, Label } from '@/components/ui';
import { OUTCOMES, QUICK_TAGS, SALES, dialNumber, formatDay, formatDuration, salesDay } from '@/constants/sales';
import { FontFamily, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLogCall } from '@/lib/calling';
import type { CallOutcome, Lead } from '@/lib/database.types';

type Active = { lead: Lead; startedAt: number; awayMs: number; awaySince: number | null };
type Calling = {
  /** Opens the phone's dialer for this lead and, on return, the After the call sheet. `next` is who to call after. */
  call: (lead: Lead, next?: Lead[]) => void;
  /** Opens the After the call sheet without dialling (for a call made outside the app). */
  logOnly: (lead: Lead) => void;
  whatsapp: (lead: Lead) => void;
};

const Ctx = createContext<Calling | null>(null);

export function useCalling() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCalling must be used inside CallingProvider');
  return c;
}

export function CallingProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<Active | null>(null);
  const [queue, setQueue] = useState<Lead[]>([]);

  // Time spent away in the dialer is the call length.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      setActive((a) => {
        if (!a) return a;
        if (s !== 'active' && a.awaySince == null) return { ...a, awaySince: Date.now() };
        if (s === 'active' && a.awaySince != null) return { ...a, awayMs: a.awayMs + (Date.now() - a.awaySince), awaySince: null };
        return a;
      });
    });
    return () => sub.remove();
  }, []);

  const call = useCallback((lead: Lead, next: Lead[] = []) => {
    const n = dialNumber(lead.phone);
    setQueue(next);
    setActive({ lead, startedAt: Date.now(), awayMs: 0, awaySince: null });
    if (n) Linking.openURL(`tel:+${n}`).catch(() => undefined);
  }, []);

  const logOnly = useCallback((lead: Lead) => {
    setQueue([]);
    setActive({ lead, startedAt: Date.now(), awayMs: 0, awaySince: null });
  }, []);

  const whatsapp = useCallback((lead: Lead) => {
    const n = dialNumber(lead.phone);
    if (n) Linking.openURL(`https://wa.me/${n}`).catch(() => undefined);
  }, []);

  const value = useMemo(() => ({ call, logOnly, whatsapp }), [call, logOnly, whatsapp]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <Modal visible={!!active} transparent animationType="slide" onRequestClose={() => setActive(null)}>
        {active ? (
          <AfterCallSheet
            key={`${active.lead.id}-${active.startedAt}`}
            lead={active.lead}
            measuredSec={active.awayMs > 3000 ? Math.round(active.awayMs / 1000) : null}
            nextLead={queue[0] ?? null}
            onClose={() => setActive(null)}
            onNext={() => {
              const [n, ...rest] = queue;
              setActive(null);
              if (n) call(n, rest);
            }}
          />
        ) : null}
      </Modal>
    </Ctx.Provider>
  );
}

const DATE_CHIPS = [
  { days: 0, label: 'Today' },
  { days: 1, label: 'Tomorrow' },
  { days: 2, label: 'In 2 days' },
  { days: 7, label: 'In a week' },
];

function AfterCallSheet({
  lead,
  measuredSec,
  nextLead,
  onClose,
  onNext,
}: {
  lead: Lead;
  measuredSec: number | null;
  nextLead: Lead | null;
  onClose: () => void;
  onNext: () => void;
}) {
  const c = useTheme();
  const log = useLogCall();
  const [outcome, setOutcome] = useState<CallOutcome | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [nextStep, setNextStep] = useState('');
  const [nextDate, setNextDate] = useState<string | null>(null);
  const [minutes, setMinutes] = useState(measuredSec ? String(Math.round((measuredSec / 60) * 10) / 10) : '');
  const [msg, setMsg] = useState('');

  const opt = OUTCOMES.find((o) => o.value === outcome);
  const closes = outcome === 'not_interested' || outcome === 'wrong_number' || outcome === 'order_placed';

  function pick(o: CallOutcome) {
    setOutcome(o);
    setMsg('');
    const def = OUTCOMES.find((x) => x.value === o);
    if (def?.defaultDays != null && def.needsDate) setNextDate(salesDay(def.defaultDays));
    else setNextDate(null);
    if (o === 'call_back' && !nextStep) setNextStep('Call back');
    if (o === 'send_quote' && !nextStep) setNextStep('Send quote');
    if (o === 'not_now' && !nextStep) setNextStep('Call again');
  }

  async function save(thenNext: boolean) {
    setMsg('');
    if (!outcome) return setMsg('Pick how the call went.');
    if (opt?.needsDate === 'required' && !nextDate) return setMsg(outcome === 'not_now' ? 'Pick the date to try again.' : 'Pick the date to call back.');
    if (nextDate && !/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) return setMsg('Write the date as YYYY-MM-DD.');
    const mins = minutes.trim() ? Number(minutes.replace(',', '.')) : null;
    if (mins != null && (!Number.isFinite(mins) || mins < 0 || mins > 600)) return setMsg('Call length should be minutes, like 4 or 4.5.');
    try {
      await log.mutateAsync({
        leadId: lead.id,
        outcome,
        durationSec: mins != null ? Math.round(mins * 60) : measuredSec,
        tags,
        note,
        nextStep: closes ? '' : nextStep,
        nextDate: closes ? null : nextDate,
      });
      if (thenNext) onNext();
      else onClose();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  const toggleTag = (t: string) => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]));

  return (
    <View style={styles.backdrop}>
      <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.sheet, { backgroundColor: c.card }]}>
        <View style={[styles.grab, { backgroundColor: c.line }]} />
        <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: Spacing.four }} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 2 }}>
            <Text style={[styles.title, { color: c.text }]}>{lead.company && lead.company !== lead.contact_name ? `${lead.contact_name} · ${lead.company}` : lead.contact_name}</Text>
            <Body muted size={14}>{measuredSec ? `Call ended · ${formatDuration(measuredSec)}` : 'How did the call go?'}</Body>
          </View>

          <Label>How did it go?</Label>
          <ChipPicker options={OUTCOMES.map((o) => ({ value: o.value, label: o.label }))} value={outcome} onChange={pick} />

          <Label>Quick tags</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {QUICK_TAGS.map((t) => {
              const on = tags.includes(t);
              return (
                <Pressable
                  key={t}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => toggleTag(t)}
                  style={[styles.tag, { backgroundColor: on ? c.primary : c.neutralSoft }]}>
                  <Text style={{ fontFamily: on ? FontFamily.sansMedium : FontFamily.sans, fontSize: 14, color: on ? c.onPrimary : c.text }}>{t}</Text>
                </Pressable>
              );
            })}
          </View>

          <Field label="Note" value={note} onChangeText={setNote} multiline placeholder="What did they say? Size, quantity, site, timing…" />

          {!closes ? (
            <>
              <Field label="Next step" value={nextStep} onChangeText={setNextStep} placeholder="e.g. Send revised rates" />
              <View style={{ gap: 8 }}>
                <Body weight="medium" size={14}>
                  {outcome === 'not_now' ? 'Try again on' : 'When'}
                  {opt?.needsDate === 'required' ? '' : ' (optional)'}
                  {nextDate ? ` · ${formatDay(nextDate)}` : ''}
                </Body>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {DATE_CHIPS.map((d) => {
                    const v = salesDay(d.days);
                    const on = nextDate === v;
                    return (
                      <Pressable key={d.label} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => setNextDate(v)} style={[styles.tag, { backgroundColor: on ? c.primary : c.neutralSoft }]}>
                        <Text style={{ fontFamily: FontFamily.sans, fontSize: 14, color: on ? c.onPrimary : c.text }}>{d.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Field label="Or a date" value={nextDate ?? ''} onChangeText={(t) => setNextDate(t.trim() ? t.trim() : null)} placeholder="YYYY-MM-DD" autoCapitalize="none" />
              </View>
            </>
          ) : null}

          <Field
            label="Call length in minutes (optional)"
            value={minutes}
            onChangeText={setMinutes}
            keyboard="decimal-pad"
            hint={measuredSec ? 'Measured from the time you were in the dialer. Change it if it is off.' : undefined}
          />

          <ErrorText>{msg}</ErrorText>
          {nextLead ? <Button label={`Save and call ${nextLead.contact_name.split(' ')[0]}`} onPress={() => save(true)} busy={log.isPending} /> : null}
          <Button label="Save" variant={nextLead ? 'secondary' : 'primary'} onPress={() => save(false)} busy={log.isPending} />
          <Button label="Didn’t call, close" variant="secondary" onPress={onClose} />
          <Body muted size={12} style={{ textAlign: 'center' }}>
            Saved calls count towards today’s {SALES.dailyCallTarget}.
          </Body>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(20,25,22,0.45)' },
  sheet: {
    maxHeight: '92%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 10,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  grab: { width: 44, height: 5, borderRadius: 3, alignSelf: 'center', marginBottom: 12 },
  title: { fontFamily: FontFamily.serif, fontSize: 24, lineHeight: 30 },
  tag: { minHeight: 38, paddingHorizontal: 14, borderRadius: Radius.pill, justifyContent: 'center' },
});
