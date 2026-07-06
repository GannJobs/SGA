import React, { useCallback, useState } from 'react';
import { View, StyleSheet, ScrollView, Text } from 'react-native';
import { useLocalSearchParams, Stack, useFocusEffect } from 'expo-router';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { buscarFiscalizacaoPorId } from '../../../services/fiscalizacaoService';
import CadernoTab from '../../../components/CadernoTab';
import TermosTab from '../../../components/TermosTab';

function formatarDataBR(data: string | null | undefined): string {
  if (!data) return '—';
  const limpa = data.includes('T') ? data.split('T')[0] : data;
  const partes = limpa.split('-');
  if (partes.length !== 3) return data;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

const Tab = createMaterialTopTabNavigator();

export default function FiscalizacaoDetalhes() {
  const { id } = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  const carregar = useCallback(() => {
    try {
      const idVal = Array.isArray(id) ? id[0] : id;
      const result = buscarFiscalizacaoPorId(idVal);
      setData(result);
    } catch (e) {
      console.error('[Detalhe] Erro ao carregar:', e);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(carregar);

  if (loading) {
    return (
      <View style={s.center} />
    );
  }

  if (!data) {
    return (
      <View style={s.center}>
        <Text style={s.emptyText}>Fiscalização não encontrada.</Text>
      </View>
    );
  }

  const isPendente = data.sync_status === 1;

  return (
    <>
      <Stack.Screen
        options={{
          title: `Fiscalização #${id}`,
          headerStyle: { backgroundColor: '#0F172A' },
          headerTintColor: '#F1F5F9',
        }}
      />
      <View style={s.container}>
        <View style={s.header}>
          <Text style={s.headerTitulo}>{data.entidade || 'Fiscalização Avulsa'}</Text>
          <View style={s.headerRow}>
            <View style={[s.statusBadge, { backgroundColor: isPendente ? '#FEF3C7' : '#DBEAFE' }]}>
              <Text style={[s.statusText, { color: isPendente ? '#B45309' : '#1D4ED8' }]}>
                {isPendente ? '⏳ Pendente de envio' : data.status}
              </Text>
            </View>
          </View>
        </View>

        <Tab.Navigator
          screenOptions={{
            tabBarLabelStyle: { fontSize: 13, fontWeight: '700' },
            tabBarIndicatorStyle: { backgroundColor: '#1D4ED8' },
            tabBarStyle: { backgroundColor: '#FFF' },
            tabBarActiveTintColor: '#1D4ED8',
            tabBarInactiveTintColor: '#94A3B8',
          }}
        >
          <Tab.Screen name="Geral">
            {() => (
              <ScrollView style={{ backgroundColor: '#F8FAFC' }} contentContainerStyle={s.tabContent}>
                <View style={s.section}>
                  <Text style={s.sectionTitle}>Justificativa</Text>
                  <Text style={s.sectionText}>{data.justificativa || '—'}</Text>
                </View>
                <View style={s.section}>
                  <Text style={s.sectionTitle}>Localização</Text>
                  <Text style={s.sectionText}>
                    {data.endereco?.logradouro
                      ? `${data.endereco.logradouro}, ${data.endereco.numero} — ${data.endereco.cidade}`
                      : data.coordenadas
                        ? `📍 ${data.coordenadas.latitude?.toFixed(5)}, ${data.coordenadas.longitude?.toFixed(5)}`
                        : '—'
                    }
                  </Text>
                </View>
                {data.fiscalizado && (
                  <View style={s.section}>
                    <Text style={s.sectionTitle}>Fiscalizado</Text>
                    <Text style={s.sectionText}>
                      {data.fiscalizado.nome_fantasia || '—'}
                      {'\n'}
                      {data.fiscalizado.cpf ? `CPF: ${data.fiscalizado.cpf}` : `CNPJ: ${data.fiscalizado.cnpj}`}
                    </Text>
                  </View>
                )}
                <View style={s.section}>
                  <Text style={s.sectionTitle}>Data de Início</Text>
                  <Text style={s.sectionText}>{formatarDataBR(data.data_inicio) || '—'}</Text>
                </View>
              </ScrollView>
            )}
          </Tab.Screen>

          <Tab.Screen name="Caderno">
            {() => (
              <CadernoTab
                fiscalizacaoId={Number(id)}
                parentUuid={data.client_uuid}
                initialData={data.cadernos_campo || []}
                onUpdate={carregar}
              />
            )}
          </Tab.Screen>

          <Tab.Screen name="Termos">
            {() => (
              <TermosTab
                fiscalizacaoId={Number(id)}
                parentUuid={data.client_uuid}
                initialData={data}
                onUpdate={carregar}
              />
            )}
          </Tab.Screen>
        </Tab.Navigator>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: '#94A3B8', fontSize: 15 },
  header: {
    padding: 16, backgroundColor: '#FFF',
    borderBottomWidth: 1, borderBottomColor: '#E2E8F0',
  },
  headerTitulo: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 6 },
  headerRow: { flexDirection: 'row', gap: 8 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 12, fontWeight: '700' },
  tabContent: { padding: 16, gap: 12 },
  section: {
    backgroundColor: '#FFF', borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: '#E2E8F0',
  },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', marginBottom: 6, letterSpacing: 0.5 },
  sectionText: { fontSize: 14, color: '#334155', lineHeight: 20 },
});