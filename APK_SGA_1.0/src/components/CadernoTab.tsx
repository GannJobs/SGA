import React, { useState } from 'react';
import {
  View, TextInput, TouchableOpacity, FlatList,
  StyleSheet, Alert, Text, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { adicionarCadernoCampo } from '../services/fiscalizacaoService';
import db from '../services/db';

interface Props {
  fiscalizacaoId: number;
  parentUuid: string | null;
  initialData: any[];
  onUpdate: () => void;
}

export default function CadernoTab({ fiscalizacaoId, parentUuid, initialData, onUpdate }: Props) {
  const [anotacao, setAnotacao] = useState('');
  const [salvando, setSalvando] = useState(false);

  const localRows = db.getAllSync<any>(
    `SELECT anotacao, created_at, sync_status FROM caderno_campo WHERE fiscalizacao_id = ? ORDER BY created_at DESC`,
    [fiscalizacaoId]
  );

  const todos = [
    ...localRows.filter((r) => r.sync_status === 1).map((r) => ({ ...r, origem: 'local' })),
    ...(initialData || []).map((r: any) => ({ ...r, origem: 'servidor' })),
  ];

  const handleSalvar = async () => {
    if (!anotacao.trim()) return;
    setSalvando(true);
    try {
      await adicionarCadernoCampo(fiscalizacaoId, parentUuid, anotacao.trim());
      setAnotacao('');
      onUpdate();
    } catch {
      Alert.alert('Erro', 'Falha ao salvar anotação.');
    } finally {
      setSalvando(false);
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={[s.card, item.sync_status === 1 && s.cardPendente]}>
      <View style={s.cardHeader}>
        <Text style={s.cardData}>{item.created_at || 'Agora'}</Text>
        {item.sync_status === 1 && (
          <View style={s.badgePendente}>
            <Ionicons name="cloud-upload-outline" size={10} color="#F59E0B" />
            <Text style={s.badgeText}> pendente</Text>
          </View>
        )}
      </View>
      <Text style={s.cardTexto}>{item.anotacao}</Text>
    </View>
  );

  return (
    <View style={s.container}>
      <View style={s.inputArea}>
        <TextInput
          style={s.input}
          placeholder="Digite sua anotação de campo..."
          placeholderTextColor="#94A3B8"
          multiline
          value={anotacao}
          onChangeText={setAnotacao}
        />
        <TouchableOpacity
          style={[s.btnSalvar, (!anotacao.trim() || salvando) && s.btnDisabled]}
          onPress={handleSalvar}
          disabled={!anotacao.trim() || salvando}
        >
          {salvando
            ? <ActivityIndicator size={16} color="#FFF" />
            : <Ionicons name="send" size={18} color="#FFF" />
          }
        </TouchableOpacity>
      </View>

      <FlatList
        data={todos}
        keyExtractor={(_, i) => String(i)}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 20 }}
        ListEmptyComponent={
          <Text style={s.emptyText}>Nenhuma anotação ainda. Adicione a primeira!</Text>
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  inputArea: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 8,
    padding: 12, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0',
  },
  input: {
    flex: 1, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10,
    padding: 10, minHeight: 70, maxHeight: 120, textAlignVertical: 'top',
    fontSize: 14, color: '#0F172A', backgroundColor: '#F8FAFC',
  },
  btnSalvar: {
    backgroundColor: '#1D4ED8', width: 44, height: 44, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center',
  },
  btnDisabled: { backgroundColor: '#93C5FD' },
  card: {
    backgroundColor: '#FFF', margin: 12, marginBottom: 0,
    padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0',
  },
  cardPendente: { borderColor: '#FCD34D', backgroundColor: '#FFFBEB' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  cardData: { fontSize: 11, color: '#94A3B8' },
  badgePendente: { flexDirection: 'row', alignItems: 'center' },
  badgeText: { fontSize: 10, color: '#F59E0B', fontWeight: '600' },
  cardTexto: { fontSize: 14, color: '#334155', lineHeight: 20 },
  emptyText: { textAlign: 'center', marginTop: 40, color: '#94A3B8', fontSize: 14 },
});
