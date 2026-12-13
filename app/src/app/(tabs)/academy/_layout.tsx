import { Stack } from 'expo-router';

import { FontFamily } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export const unstable_settings = { initialRouteName: 'index' };

export default function AcademyLayout() {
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
      <Stack.Screen name="lesson" options={{ title: 'Lesson' }} />
      <Stack.Screen name="dashboard" options={{ title: 'Training dashboard' }} />
      <Stack.Screen name="studio" options={{ title: 'Studio' }} />
      <Stack.Screen name="path" options={{ title: 'Path' }} />
      <Stack.Screen name="module" options={{ title: 'Module & rules' }} />
      <Stack.Screen name="lesson-edit" options={{ title: 'Video' }} />
      <Stack.Screen name="questions" options={{ title: 'Questions' }} />
      <Stack.Screen name="test" options={{ title: 'Test', gestureEnabled: false }} />
      <Stack.Screen name="result" options={{ title: 'Result' }} />
      <Stack.Screen name="rewards" options={{ title: 'My points' }} />
      <Stack.Screen name="certificate" options={{ title: 'Certificate' }} />
      <Stack.Screen name="transparency" options={{ title: 'Transparency Centre' }} />
      <Stack.Screen name="levels" options={{ title: 'Levels' }} />
      <Stack.Screen name="ask" options={{ title: 'Ask the Academy' }} />
      <Stack.Screen name="doubts" options={{ title: 'Questions to answer' }} />
    </Stack>
  );
}
