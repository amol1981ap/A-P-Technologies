import { Stack } from 'expo-router';

import { FontFamily } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export const unstable_settings = { initialRouteName: 'index' };

export default function MoreLayout() {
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
      <Stack.Screen name="business" options={{ title: 'Businesses' }} />
      <Stack.Screen name="products" options={{ title: 'Products & rates' }} />
      <Stack.Screen name="parties" options={{ title: 'Parties' }} />
      <Stack.Screen name="party" options={{ title: 'Party' }} />
      <Stack.Screen name="team" options={{ title: 'Team' }} />
      <Stack.Screen name="company" options={{ title: 'Company details' }} />
      <Stack.Screen name="tasks" options={{ title: 'Tasks' }} />
      <Stack.Screen name="password" options={{ title: 'Change password' }} />
      <Stack.Screen name="task" options={{ title: 'Task' }} />
      <Stack.Screen name="day-report" options={{ title: 'Day report' }} />
      <Stack.Screen name="day-reports" options={{ title: 'Day reports' }} />
      <Stack.Screen name="brain" options={{ title: 'Business Brain' }} />
      <Stack.Screen name="brain-profile" options={{ title: 'Brain profile' }} />
      <Stack.Screen name="hiring/index" options={{ title: 'Hiring' }} />
      <Stack.Screen name="hiring/add" options={{ title: 'Add candidate' }} />
      <Stack.Screen name="hiring/candidate" options={{ title: 'Candidate' }} />
      <Stack.Screen name="hiring/call" options={{ title: 'L1 call', gestureEnabled: false }} />
      <Stack.Screen name="hiring/round2" options={{ title: 'Round 2', gestureEnabled: false }} />
      <Stack.Screen name="hiring/offer" options={{ title: 'Offer' }} />
      <Stack.Screen name="hiring/hire" options={{ title: 'Joining' }} />
      <Stack.Screen name="hiring/positions" options={{ title: 'Positions' }} />
      <Stack.Screen name="hiring/position" options={{ title: 'Hiring bible' }} />
      <Stack.Screen name="hiring/position-edit" options={{ title: 'Edit position' }} />
      <Stack.Screen name="hiring/question-edit" options={{ title: 'Question' }} />
      <Stack.Screen name="hiring/insights" options={{ title: 'Hiring insights' }} />
      <Stack.Screen name="hiring/team" options={{ title: 'Interviewers' }} />
      <Stack.Screen name="hiring/reference" options={{ title: 'Reference library' }} />
      <Stack.Screen name="hiring/reference-view" options={{ title: 'Reference' }} />
    </Stack>
  );
}
