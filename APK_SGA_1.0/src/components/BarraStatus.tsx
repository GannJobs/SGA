import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Props {
  isOnline: boolean;
  sincronizando: boolean;
  ultimoSync: Date | null;
  onSync: () => void;
}

export default function BarraStatus({ isOnline, sincronizando, ultimoSync, onSync }: Props) {
  const horaSync = ultimoSync
    ? `${ultimoSync.getHours().toString().padStart(2, '0')}:${ultimoSync.getMinutes().toString().padStart(2, '0')}`
    : null;

  return (
    <View style={[s.barra, isOnline ? s.barraOnline : s.barraOffline]}>
      <View style={s.left}>
        <View style={[s.dot, isOnline ? s.dotOnline : s.dotOffline]} />
        <Text style={s.texto}>
          {isOnline ? (sincronizando ? 'Sincronizando...' : `Online${horaSync ? ` · ${horaSync}` : ''}`) : 'Offline — dados salvos localmente'}
        </Text>
      </View>
      {isOnline && (
        <TouchableOpacity onPress={onSync} disabled={sincronizando} style={s.btnSync}>
          <Ionicons name="sync-outline" size={16} color="#FFF" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  barra: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 8,
  },
  barraOnline: { backgroundColor: '#1D4ED8' },
  barraOffline: { backgroundColor: '#B45309' },
  left: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotOnline: { backgroundColor: '#86EFAC' },
  dotOffline: { backgroundColor: '#FCD34D' },
  texto: { fontSize: 12, color: '#FFF', fontWeight: '500' },
  btnSync: { padding: 4 },
});