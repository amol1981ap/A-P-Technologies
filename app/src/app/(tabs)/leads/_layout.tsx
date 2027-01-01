import { Stack } from 'expo-router';

import { FontFamily } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export const unstable_settings = { initialRouteName: 'index' };

export default function LeadsLayout() {
  const c = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: c.background },
        headerTintColor: c.primaryText,
        headerTitleStyle: { fontFamily: FontFamily.sansSemiBold, color: c.text },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: c.background },
      }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="lead" options={{ title: 'Lead' }} />
      <Stack.Screen name="quote" options={{ title: 'Quote' }} />
      <Stack.Screen name="prospects" options={{ title: 'Prospects' }} />
      <Stack.Screen name="calculator" options={{ title: 'Steel vs GFRP' }} />
      <Stack.Screen name="share" options={{ title: 'WhatsApp lead' }} />
    </Stack>
  );
}
