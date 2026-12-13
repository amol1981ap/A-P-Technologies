import { Text, View } from 'react-native';

import { FontFamily, Radius } from '@/constants/theme';
import { BADGE } from '@/lib/academy';
import type { AcademyBadge } from '@/lib/database.types';

/** Silver / Gold / Diamond pill for test results, My training and the dashboard. */
export function BadgePill({ badge, small }: { badge: AcademyBadge; small?: boolean }) {
  const b = BADGE[badge];
  return (
    <View style={{ backgroundColor: b.color, borderRadius: Radius.pill, paddingHorizontal: small ? 10 : 14, paddingVertical: small ? 3 : 6 }}>
      <Text style={{ fontFamily: FontFamily.sansSemiBold, fontSize: small ? 12 : 15, color: b.ink }}>{`◆ ${b.label}`}</Text>
    </View>
  );
}
