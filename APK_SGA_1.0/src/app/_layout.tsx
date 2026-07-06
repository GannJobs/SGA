import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { initDB } from '../services/db';
import { synchronizeAll } from '../services/syncService';

function RootLayoutNav() {
  const { signed, loading, token } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    initDB();
    if (token) {
      synchronizeAll()
        .catch((err) => console.warn('⚠️ Sync automático falhou (offline?):', err));
    }
  }, [token]);

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!signed && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (signed && inAuthGroup) {

      router.replace('/(tabs)/licenciamentos');
    }
  }, [signed, loading, segments]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0F172A' }}>
        <ActivityIndicator size="large" color="#00E5FF" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}
