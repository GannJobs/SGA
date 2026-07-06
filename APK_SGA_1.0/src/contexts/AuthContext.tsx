import React, { createContext, useState, useEffect, useContext } from 'react';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { loginService } from '../services/auth';
import { synchronizeAll } from '../services/syncService';

interface AuthContextData {
  signed: boolean;
  loading: boolean;
  token: string | null;
  signIn: (email: string, pass: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [signed, setSigned] = useState(false);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    async function checkLogin() {
      try {
        const storedToken = await SecureStore.getItemAsync('userToken');
        if (storedToken) {
          setToken(storedToken);
          setSigned(true);
        }
      } catch (e) {
        console.warn('[Auth] Erro ao verificar token salvo:', e);
      } finally {
        setLoading(false);
      }
    }
    checkLogin();
  }, []);

  async function signIn(email: string, pass: string): Promise<void> {
    const data = await loginService(email, pass);
    setToken(data.access);
    setSigned(true);

    synchronizeAll()
      .catch((err) => console.warn('⚠️ [Auth] Falha na sincronização pós-login (offline?):', err));

    router.replace('/(tabs)/licenciamentos');
  }

  async function signOut(): Promise<void> {
    await SecureStore.deleteItemAsync('userToken');
    await SecureStore.deleteItemAsync('refreshToken');
    await SecureStore.deleteItemAsync('userCep');

    setToken(null);
    setSigned(false);
    router.replace('/(auth)/login');
  }

  return (
    <AuthContext.Provider value={{ signed, loading, token, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
