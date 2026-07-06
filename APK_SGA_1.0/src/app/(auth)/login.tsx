import React, { useState } from 'react';
import {
  StyleSheet, TextInput, TouchableOpacity,
  ActivityIndicator, Alert, View, Text,
  KeyboardAvoidingView, Platform, Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientText } from '@/components/mascara';
import { useAuth } from '@/contexts/AuthContext';

export default function LoginScreen() {
  const [email, setEmail] = useState(process.env.EXPO_PUBLIC_USER_EMAIL || '');
  const [password, setPassword] = useState(process.env.EXPO_PUBLIC_USER_PASSWORD || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { signIn } = useAuth();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Atenção', 'Preencha todos os campos.');
      return;
    }
    setIsSubmitting(true);
    try {
      await signIn(email, password);
    } catch {
      Alert.alert('Erro no Login', 'Verifique suas credenciais e tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={s.container}>
      <SafeAreaView style={s.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={s.inner}
        >
          <View style={s.header}>
            <Image
              source={require('../../../assets/images/logo.png')}
              style={s.logo}
              resizeMode="contain"
            />
            <GradientText style={s.title}>SGA</GradientText>
            <Text style={s.subtitle}>Acesso Técnico — Vistorias e Fiscalizações</Text>
          </View>

          <View style={s.form}>
            <Text style={s.label}>E-mail</Text>
            <TextInput
              style={s.input}
              placeholder="Digite o seu e-mail"
              placeholderTextColor="#888"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              returnKeyType="next"
            />

            <Text style={s.label}>Senha</Text>
            <TextInput
              style={s.input}
              placeholder="Digite a sua senha"
              placeholderTextColor="#888"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />

            <TouchableOpacity
              style={[s.button, isSubmitting && s.buttonDisabled]}
              onPress={handleLogin}
              disabled={isSubmitting}
              activeOpacity={0.85}
            >
              {isSubmitting
                ? <ActivityIndicator color="#333" />
                : <Text style={s.buttonText}>Entrar</Text>
              }
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  safe: { flex: 1 },
  inner: { flex: 1, paddingHorizontal: 28, justifyContent: 'center', gap: 32 },
  header: { alignItems: 'center', gap: 8 },
  logo: { width: 120, height: 120, marginBottom: 8 },
  title: { fontSize: 72, fontWeight: '900', letterSpacing: -2 },
  subtitle: { fontSize: 15, color: '#94A3B8', textAlign: 'center' },
  form: { gap: 12 },
  label: { fontSize: 13, fontWeight: '600', color: '#CBD5E1', marginBottom: -4 },
  input: {
    height: 52, backgroundColor: '#1E293B', borderRadius: 12,
    paddingHorizontal: 16, fontSize: 16, color: '#F1F5F9',
    borderWidth: 1, borderColor: '#334155',
  },
  button: {
    backgroundColor: '#00ff6a', height: 52, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', marginTop: 8,
  },
  buttonDisabled: { backgroundColor: '#334155' },
  buttonText: { color: '#333333', fontWeight: '700', fontSize: 22 },
});