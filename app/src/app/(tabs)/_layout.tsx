import { View } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { CallingProvider } from '@/components/calling';
import { LeadAlerts } from '@/components/lead-alerts';

export default function TabsLayout() {
  return (
    <CallingProvider>
      <View style={{ flex: 1 }}>
        <AppTabs />
        <LeadAlerts />
      </View>
    </CallingProvider>
  );
}
