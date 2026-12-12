import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCalling } from '@/components/calling';
import { Body, Button } from '@/components/ui';
import { FontFamily, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import type { Lead } from '@/lib/database.types';
import { LEAD_SOURCE_LABEL } from '@/lib/sales-queries';
import { supabase } from '@/lib/supabase';

const canNotify = () => Platform.OS === 'web' && typeof window !== 'undefined' && 'Notification' in window;

/**
 * Listens for new leads while the app is open and shows a banner at the top, with Call and
 * Open. On a computer it can also raise a desktop notification when the tab is in the
 * background. Row security decides who hears about a lead: the owner hears every new lead,
 * a salesperson hears about their own and unassigned ones. Leads you add yourself stay quiet.
 */
export function LeadAlerts() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const calling = useCalling();
  const { profile, role } = useAuth();
  const userId = profile?.id;
  const listens = role === 'owner' || role === 'sales';
  const [alerts, setAlerts] = useState<Lead[]>([]);
  const [permission, setPermission] = useState(() => (canNotify() ? Notification.permission : 'denied'));

  useEffect(() => {
    if (!userId || !listens) return;
    const channel = supabase
      .channel(`new-leads-${userId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'leads' }, (payload) => {
        const lead = payload.new as Lead;
        qc.invalidateQueries({ queryKey: ['leads'] });
        if (lead.created_by === userId) return;
        setAlerts((cur) => [lead, ...cur.filter((x) => x.id !== lead.id)].slice(0, 3));
        if (canNotify() && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
          const n = new Notification(`New lead: ${lead.contact_name}`, {
            body: [LEAD_SOURCE_LABEL[lead.source], lead.company, lead.location].filter(Boolean).join(' · '),
            tag: lead.id,
          });
          n.onclick = () => {
            window.focus();
            router.push({ pathname: '/leads/lead', params: { id: lead.id } });
          };
        }
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, listens, qc]);

  if (alerts.length === 0) return null;
  const lead = alerts[0];
  const dismiss = () => setAlerts((cur) => cur.slice(1));

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { top: insets.top + Spacing.two }]}>
      <View accessibilityRole="alert" style={[styles.card, { backgroundColor: c.card, borderColor: c.attention }]}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.eyebrow, { color: c.attentionText }]}>
              New lead · {LEAD_SOURCE_LABEL[lead.source]}
              {alerts.length > 1 ? ` · ${alerts.length - 1} more` : ''}
            </Text>
            <Body weight="semibold" size={16}>{lead.contact_name}</Body>
            {lead.company || lead.location || lead.quantity_note ? (
              <Body muted size={13}>{[lead.company, lead.location, lead.quantity_note].filter(Boolean).join(' · ')}</Body>
            ) : null}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close alert" hitSlop={10} onPress={dismiss} style={styles.close}>
            <Text style={{ fontSize: 18, color: c.textSecondary }}>×</Text>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {lead.phone ? (
            <Button
              label="Call now"
              size="small"
              onPress={() => {
                dismiss();
                calling.call(lead, []);
              }}
            />
          ) : null}
          <Button
            label="Open"
            size="small"
            variant="secondary"
            onPress={() => {
              dismiss();
              router.push({ pathname: '/leads/lead', params: { id: lead.id } });
            }}
          />
          {canNotify() && permission === 'default' ? (
            <Button
              label="Alert me on this computer"
              size="small"
              variant="secondary"
              onPress={async () => setPermission(await Notification.requestPermission())}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: Spacing.three, right: Spacing.three, alignItems: 'center', zIndex: 50 },
  card: {
    width: '100%',
    maxWidth: MaxContentWidth,
    borderRadius: Radius.card,
    borderWidth: 2,
    padding: Spacing.three,
    gap: Spacing.two,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  eyebrow: { fontFamily: FontFamily.sansMedium, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.6 },
  close: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
});
