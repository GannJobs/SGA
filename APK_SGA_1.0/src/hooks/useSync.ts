import { useState, useEffect, useCallback, useRef } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { synchronizeAll } from '../services/syncService';
import { getQueueCount } from '../services/queueService';

const SYNC_INTERVAL_MS = 60_000;

export interface SyncState {
  isOnline: boolean;
  sincronizando: boolean;
  ultimoSync: Date | null;
  erroSync: string | null;
  pendentes: number;
  sincronizarAgora: () => Promise<void>;
}

export function useSync(): SyncState {
  const [isOnline, setIsOnline] = useState(true);
  const [sincronizando, setSincronizando] = useState(false);
  const [ultimoSync, setUltimoSync] = useState<Date | null>(null);
  const [erroSync, setErroSync] = useState<string | null>(null);
  const [pendentes, setPendentes] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const syncingRef = useRef(false);

  const sincronizarAgora = useCallback(async () => {
    if (syncingRef.current) return;
    syncingRef.current = true;
    setSincronizando(true);
    setErroSync(null);

    try {
      await synchronizeAll();
      setUltimoSync(new Date());
      setPendentes(getQueueCount());
    } catch (err: any) {
      const msg = err?.message || 'Erro de sincronização';
      setErroSync(msg);
      console.warn('[useSync] Erro:', msg);
    } finally {
      setSincronizando(false);
      syncingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const online = !!(state.isConnected && state.isInternetReachable);
      setIsOnline((prev) => {
        if (!prev && online) {
          sincronizarAgora();
        }
        return online;
      });
    });
    return () => unsubscribe();
  }, [sincronizarAgora]);

  useEffect(() => {
    if (isOnline) {
      sincronizarAgora();
      intervalRef.current = setInterval(sincronizarAgora, SYNC_INTERVAL_MS);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isOnline]);

  useEffect(() => {
    const timer = setInterval(() => {
      setPendentes(getQueueCount());
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return { isOnline, sincronizando, ultimoSync, erroSync, pendentes, sincronizarAgora };
}
