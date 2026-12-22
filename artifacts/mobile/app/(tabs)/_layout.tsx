import { Stack } from 'expo-router';

// The root layout owns the persistent, role-aware bottom navigation.
// Keep these primary screens in a nested stack so the same menu remains
// visible while browsing listings and moving between app sections.
export default function PrimaryScreensLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, headerBackTitle: 'Back' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="claims" />
      <Stack.Screen name="rewards" />
      <Stack.Screen name="account" />
    </Stack>
  );
}
