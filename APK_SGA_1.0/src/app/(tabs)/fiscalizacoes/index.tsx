import React, { useState, useCallback } from 'react';
import {
  FlatList, TextInput, StyleSheet,
  RefreshControl, View, TouchableOpacity, Alert, Text
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { buscarFiscalizacoes, excluirFiscalizacao } from '../../../services/fiscalizacaoService';
import { useSync } from '../../../hooks/useSync';
import BarraStatus from '../../../components/BarraStatus';

function formatarDataBR(data: string | null | undefined): string {
  if (!data) return '—';
  const limpa = data.includes('T') ? data.split('T')[0] : data;
  const partes = limpa.split('-');
  if (partes.length !== 3) return data;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

export default function FiscalizacoesScreen() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [refreshingManual, setRefreshingManual] = useState(false);
  const router = useRouter();
  const { isOnline, sincronizando, ultimoSync, sincronizarAgora } = useSync();

  const fetchData = useCallback(() => {
    setLoading(true);
    try {
      const rows = buscarFiscalizacoes();
      setData(rows);
    } catch {
      Alert.alert('Erro', 'Não foi possível carregar as fiscalizações.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(fetchData);

  const handleRefresh = useCallback(async () => {
    setRefreshingManual(true);
    try {
      await sincronizarAgora();
      fetchData();
    } finally {
      setRefreshingManual(false);
    }
  }, [sincronizarAgora, fetchData]);

  const handleExcluir = (item: any) => {
    Alert.alert(
      'Excluir fiscalização',
      `"${item.justificativa?.substring(0, 60)}"\n\nAinda não foi enviada ao servidor. Deseja excluir?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            excluirFiscalizacao(item.id, item.client_uuid);
            setData((prev) => prev.filter((f) => f.id !== item.id));
          },
        },
      ]
    );
  };

  const filteredData = data.filter(
    (item) =>
      item.justificativa?.toLowerCase().includes(search.toLowerCase()) ||
      item.entidade?.toLowerCase().includes(search.toLowerCase()) ||
      item.status?.toLowerCase().includes(search.toLowerCase())
  );

  const renderItem = ({ item }: { item: any }) => {
    const isPendente = item.sync_status === 1;
    const isEnviando = item.sync_status === 2;
    const naoSincronizado = isPendente || isEnviando;
    return (
      <TouchableOpacity
        onPress={() => router.push({ pathname: '/(tabs)/fiscalizacoes/[id]', params: { id: item.id } })}
        activeOpacity={0.75}
      >
        <View style={[s.card, naoSincronizado && s.cardPendente]}>
          <View style={s.cardHeader}>
            <Text style={s.cardTitulo} numberOfLines={1}>{item.entidade || 'Nova Fiscalização'}</Text>
            <View style={s.cardActions}>
              <View style={[s.badge, { backgroundColor: item.status === 'Em Andamento' ? '#DBEAFE' : '#F1F5F9' }]}>
                <Text style={s.badgeText}>{item.status}</Text>
              </View>
              {isPendente && (
                <TouchableOpacity onPress={() => handleExcluir(item)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Ionicons name="trash-outline" size={18} color="#F87171" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          <Text style={s.justificativa} numberOfLines={2}>{item.justificativa}</Text>

          <View style={s.footer}>
            <Text style={s.footerText}>📅 {formatarDataBR(item.data_inicio)}</Text>
            {isPendente && (
              <View style={s.pendenteBadge}>
                <Ionicons name="cloud-upload-outline" size={12} color="#F59E0B" />
                <Text style={s.pendenteText}> Pendente de envio</Text>
              </View>
            )}
            {isEnviando && (
              <View style={s.pendenteBadge}>
                <Ionicons name="hourglass-outline" size={12} color="#3B82F6" />
                <Text style={[s.pendenteText, { color: '#3B82F6' }]}> Enviando...</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={s.wrapper}>
      <BarraStatus
        isOnline={isOnline}
        sincronizando={sincronizando}
        ultimoSync={ultimoSync}
        onSync={sincronizarAgora}
      />

      <View style={s.container}>
        <View style={s.searchBox}>
          <Ionicons name="search" size={18} color="#94A3B8" />
          <TextInput
            style={s.searchInput}
            placeholder="Pesquisar fiscalizações..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={s.clearText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {loading ? (
          <View />
        ) : (
          <FlatList
            data={filteredData}
            keyExtractor={(item) => String(item.id ?? item.client_uuid)}
            renderItem={renderItem}
            contentContainerStyle={s.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshingManual}
                onRefresh={handleRefresh}
                colors={['#1D4ED8']}
              />
            }
            ListEmptyComponent={
              <View style={s.emptyView}>
                <Text style={s.emptyIcon}>🔍</Text>
                <Text style={s.emptyText}>Nenhuma fiscalização encontrada.</Text>
              </View>
            }
          />
        )}
      </View>

      <TouchableOpacity
        style={s.fab}
        onPress={() => router.push('/(tabs)/fiscalizacoes/nova')}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={32} color="#FFF" />
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: '#F8FAFC' },
  container: { flex: 1, padding: 16 },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF',
    borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0',
    paddingHorizontal: 12, height: 44, gap: 8, marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#0F172A' },
  clearText: { color: '#94A3B8', fontSize: 16 },
  listContent: { paddingBottom: 100 },
  card: {
    backgroundColor: '#FFF', padding: 16, borderRadius: 14,
    marginBottom: 10, borderWidth: 1, borderColor: '#E2E8F0',
    elevation: 2, shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08,
  },
  cardPendente: { borderColor: '#FCD34D', backgroundColor: '#FFFBEB' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  cardTitulo: { fontSize: 15, fontWeight: '700', color: '#0F172A', flex: 1, marginRight: 8 },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  badgeText: { fontSize: 11, color: '#1D4ED8', fontWeight: '700' },
  justificativa: { fontSize: 13, color: '#475569', marginBottom: 10, lineHeight: 18 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerText: { fontSize: 12, color: '#94A3B8' },
  pendenteBadge: { flexDirection: 'row', alignItems: 'center' },
  pendenteText: { fontSize: 11, color: '#F59E0B', fontWeight: '600' },
  emptyView: { alignItems: 'center', paddingTop: 60, gap: 8 },
  emptyIcon: { fontSize: 40 },
  emptyText: { fontSize: 14, color: '#94A3B8' },
  fab: {
    position: 'absolute', bottom: 28, right: 24,
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: '#1D4ED8',
    justifyContent: 'center', alignItems: 'center',
    elevation: 10, shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8,
  },
});