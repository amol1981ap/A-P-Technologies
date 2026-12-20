import { router, useGlobalSearchParams, usePathname } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { navFor, type NavItem } from '@/constants/nav';
import { salesDay } from '@/constants/sales';
import { FontFamily, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ROLE_LABEL, useAuth } from '@/lib/auth';
import { callQueue } from '@/lib/calling';
import { useHiringAccess } from '@/lib/hiring/queries';
import { recoveryList } from '@/lib/ledger';
import { useInvoices } from '@/lib/money-queries';
import { useLeads } from '@/lib/sales-queries';

/** Left-hand menu on a computer: every section and page, always in view. */
export function Sidebar() {
  const c = useTheme();
  const { role, profile, signOut } = useAuth();
  const pathname = usePathname();
  const search = useGlobalSearchParams<{ view?: string }>();
  const hiring = useHiringAccess();
  const groups = navFor(role, { hiring: hiring.allowed });

  const isActive = (item: NavItem) => {
    if (item.also?.includes(pathname)) return true;
    if (pathname !== item.path) return false;
    if (!item.params?.view) return true;
    return (search.view ?? 'leads') === item.params.view;
  };

  return (
    <View style={[styles.side, { backgroundColor: c.card, borderRightColor: c.line }]}>
      <View style={styles.brandBox}>
        <Text style={[styles.brand, { color: c.text }]}>Control Centre</Text>
        <Text style={[styles.sub, { color: c.textSecondary }]}>A P Technologies</Text>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: Spacing.two, paddingBottom: Spacing.three, gap: Spacing.one }}>
        {groups.map((g) => (
          <View key={g.label} style={{ gap: 2 }}>
            <Text style={[styles.group, { color: c.textSecondary }]}>{g.label}</Text>
            {g.items.map((item) => {
              const on = isActive(item);
              return (
                <Pressable
                  key={`${item.path}-${item.label}`}
                  accessibilityRole="link"
                  accessibilityState={{ selected: on }}
                  onPress={() => router.navigate({ pathname: item.path as never, params: item.params })}
                  style={(state) => {
                    // react-native-web also reports hover.
                    const { hovered, pressed } = state as typeof state & { hovered?: boolean };
                    return [styles.item, { backgroundColor: on ? c.primarySoft : hovered ? c.neutralSoft : 'transparent', opacity: pressed ? 0.7 : 1 }];
                  }}>
                  <Text style={[styles.itemText, { color: on ? c.primaryText : c.text, fontFamily: on ? FontFamily.sansSemiBold : FontFamily.sans }]}>
                    {item.label}
                  </Text>
                  {item.badge === 'calls' ? <CallsBadge /> : null}
                  {item.badge === 'recovery' ? <RecoveryBadge /> : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
      <View style={[styles.footer, { borderTopColor: c.line }]}>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={[styles.itemText, { color: c.text, fontFamily: FontFamily.sansMedium }]}>{profile?.full_name ?? 'You'}</Text>
          {role ? <Text style={[styles.sub, { color: c.textSecondary }]}>{ROLE_LABEL[role]}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" onPress={signOut} hitSlop={6}>
          <Text style={[styles.sub, { color: c.primaryText, fontFamily: FontFamily.sansMedium }]}>Sign out</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Badge({ n, urgent }: { n: number; urgent?: boolean }) {
  const c = useTheme();
  if (!n) return null;
  return (
    <View style={[styles.badge, { backgroundColor: urgent ? c.attentionSoft : c.primarySoft }]}>
      <Text style={[styles.badgeText, { color: urgent ? c.attentionText : c.primarySoftText }]}>{n}</Text>
    </View>
  );
}

/** People on today's calling list. */
function CallsBadge() {
  const leads = useLeads();
  return <Badge n={callQueue(leads.data ?? []).length} />;
}

/** Late invoices and broken payment promises. */
function RecoveryBadge() {
  const invoices = useInvoices();
  return <Badge n={recoveryList(invoices.data ?? [], salesDay()).filter((r) => r.tone === 'attention').length} urgent />;
}

const styles = StyleSheet.create({
  side: { width: 248, borderRightWidth: 1 },
  brandBox: { paddingHorizontal: Spacing.four, paddingTop: Spacing.four, paddingBottom: Spacing.three, gap: 2 },
  brand: { fontFamily: FontFamily.serif, fontSize: 22 },
  sub: { fontFamily: FontFamily.sans, fontSize: 12 },
  group: { fontFamily: FontFamily.sansMedium, fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase', paddingHorizontal: 12, paddingTop: Spacing.one, paddingBottom: 2 },
  item: { minHeight: 34, paddingHorizontal: 12, borderRadius: Radius.pill, flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemText: { flex: 1, fontSize: 14 },
  badge: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: FontFamily.sansSemiBold, fontSize: 12 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, paddingHorizontal: Spacing.four, paddingVertical: Spacing.three },
});
