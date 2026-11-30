import { Stack } from 'expo-router';
import { colors } from '@/constants/theme';

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: { fontWeight: '700' },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="habit/new" options={{ title: 'New Habit', presentation: 'modal' }} />
      <Stack.Screen
        name="habit/reorder"
        options={{ title: 'Reorder Habits', presentation: 'modal' }}
      />
      <Stack.Screen name="habit/new-steps" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="habit/[id]/index" options={{ headerShown: false }} />
      <Stack.Screen name="habit/[id]/edit" options={{ title: 'Edit Habit' }} />
      <Stack.Screen name="habit/[id]/steps" options={{ headerShown: false }} />
      <Stack.Screen
        name="routine/[habitId]"
        options={{ title: '', headerShown: false, presentation: 'fullScreenModal' }}
      />
      <Stack.Screen name="settings" options={{ headerShown: false }} />
      <Stack.Screen name="focus/new" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="focus/log/[id]/index" options={{ headerShown: false }} />
      <Stack.Screen
        name="focus/log/[id]/edit"
        options={{ headerShown: false, presentation: 'modal' }}
      />
      <Stack.Screen
        name="focus/[sessionId]"
        options={{ title: '', headerShown: false, presentation: 'fullScreenModal' }}
      />
    </Stack>
  );
}
