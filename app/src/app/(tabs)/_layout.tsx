import AppTabs from '@/components/app-tabs';
import { CallingProvider } from '@/components/calling';

export default function TabsLayout() {
  return (
    <CallingProvider>
      <AppTabs />
    </CallingProvider>
  );
}
