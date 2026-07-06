import { Stack } from 'expo-router';

export default function FiscalizacoesLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="nova" options={{ presentation: 'modal', headerShown: true, title: 'Nova Fiscalização' }} />
      <Stack.Screen name="[id]" options={{ headerShown: true }} />
    </Stack>
  );
}
