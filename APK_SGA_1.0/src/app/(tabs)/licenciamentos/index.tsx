import React, { useState, useMemo, useCallback } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, RefreshControl, Modal, ScrollView, Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { buscarLicenciamentosLocal, buscarVistoriasPorLicenciamento, salvarVistoriaLocal } from '../../../services/licenciamentoService';
import type { Licenciamento } from '../../../types/licenciamento';
import type { Vistoria } from '../../../types/vistoria';
import BarraStatus from "@/components/BarraStatus";
import { CardLicenciamento } from "@/components/licenciamentos/CardLicenciamento";
import { useSync } from '../../../hooks/useSync';
import NovaVistoriaModal from '../../../components/NovaVistoriaModal';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Alert } from 'react-native';

function formatarDataBR(data: string | null | undefined): string {
  if (!data) return '—';
  const limpa = data.includes('T') ? data.split('T')[0] : data;
  const partes = limpa.split('-');
  if (partes.length !== 3) return data;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

const FILTROS = ['Todos', 'Em Análise', 'Deferido', 'Indeferido', 'Em Renovação', 'Vencida'];

function stripHtml(html: string | null) {
  if (!html) return '—';
  return html.replace(/<[^>]*>/g, '').trim();
}

function Linha({ label, valor }: { label: string; valor?: string | number | null }) {
  return (
    <View style={s.linha}>
      <Text style={s.label}>{label}</Text>
      <Text style={s.valor}>{valor ?? '—'}</Text>
    </View>
  );
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <View style={s.secao}>
      <Text style={s.secaoTitulo}>{titulo}</Text>
      {children}
    </View>
  );
}

export default function LicenciamentosScreen() {
  const [licenciamentos, setLicenciamentos] = useState<Licenciamento[]>([]);
  const [busca, setBusca] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState('Todos');
  const [selecionado, setSelecionado] = useState<Licenciamento | null>(null);
  const [novaVistoriaVisivel, setNovaVistoriaVisivel] = useState(false);
  const [refreshingManual, setRefreshingManual] = useState(false);
  const { isOnline, sincronizando, ultimoSync, sincronizarAgora } = useSync();

  const carregar = useCallback(() => {
    setLicenciamentos(buscarLicenciamentosLocal());
  }, []);

  useFocusEffect(carregar);

  const handleRefresh = useCallback(async () => {
    setRefreshingManual(true);
    try {
      await sincronizarAgora();
      carregar();
    } finally {
      setRefreshingManual(false);
    }
  }, [sincronizarAgora, carregar]);

  const dadosFiltrados = useMemo(() => {
    return licenciamentos.filter((l) => {
      const passaFiltro = filtroAtivo === 'Todos' || l.status === filtroAtivo;
      const q = busca.toLowerCase();
      const passaBusca = !q
        || String(l.codigo_interno).includes(q)
        || l.entidade?.toLowerCase().includes(q)
        || l.status?.toLowerCase().includes(q)
        || l.classe?.toLowerCase().includes(q);
      return passaFiltro && passaBusca;
    });
  }, [licenciamentos, filtroAtivo, busca]);

  const [abaDetalhe, setAbaDetalhe] = useState<'resumo' | 'vistorias'>('resumo');
  const [vistorias, setVistorias] = useState<any[]>([]);
  const [vistoriaSelecionada, setVistoriaSelecionada] = useState<any>(null);

  const carregarVistorias = useCallback(() => {
    if (!selecionado) return;
    setVistorias(buscarVistoriasPorLicenciamento(selecionado.codigo_interno));
  }, [selecionado]);

  const adicionarAnexoVistoria = async (tipo: 'camera' | 'galeria' | 'pdf') => {
    if (!vistoriaSelecionada) return;
    let uris: string[] = [];

    if (tipo === 'camera') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') return Alert.alert('Permissão negada');
      const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
      if (!result.canceled) uris = [result.assets[0].uri];
    } else if (tipo === 'galeria') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') return Alert.alert('Permissão negada');
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsMultipleSelection: true });
      if (!result.canceled) uris = result.assets.map(a => a.uri);
    } else {
      const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', multiple: true, copyToCacheDirectory: true });
      if (!result.canceled) uris = result.assets.map(a => a.uri);
    }

    if (uris.length > 0) {
      const novosAnexos = [...(vistoriaSelecionada.anexos_uris || []), ...uris];
      const atualizada = { ...vistoriaSelecionada, anexos_uris: novosAnexos };
      await salvarVistoriaLocal({ ...atualizada, licenciamento: atualizada.licenciamento_id, sincronizado: false });
      setVistoriaSelecionada(atualizada);
      carregarVistorias();
      Alert.alert('✅', `${uris.length} anexo(s) adicionado(s)!`);
    }
  };

  function renderDetalhe() {
    if (!selecionado) return null;
    const sol = selecionado.solicitacao;
    const end = sol?.endereco;
    const atv = selecionado.atividade;
    const cord = sol?.coordenadas;

    const enderecoFormatado = end
      ? `${end.logradouro}, ${end.numero} - ${end.bairro}, ${end.cidade?.nome}/${end.estado?.nome}`
      : '—';
    const tipologias = atv?.tipologias?.map((t: any) => t.nome).join(', ') ?? '—';

    return (
      <Modal visible animationType="slide" onRequestClose={() => { setSelecionado(null); setAbaDetalhe('resumo'); }}>
        <View style={s.detalheContainer}>
          <View style={s.detalheHeader}>
            <TouchableOpacity onPress={() => { setSelecionado(null); setAbaDetalhe('resumo'); }}>
              <Text style={s.btnVoltar}>← Voltar</Text>
            </TouchableOpacity>
            <Text style={s.detalheTitulo}>Licenciamento #{selecionado.codigo_interno}</Text>
            <Text style={s.detalheSubtitulo}>{selecionado.entidade}</Text>
          </View>

          <View style={s.abasRow}>
            <TouchableOpacity
              style={[s.abaBtn, abaDetalhe === 'resumo' && s.abaBtnAtivo]}
              onPress={() => setAbaDetalhe('resumo')}
            >
              <Text style={[s.abaBtnTexto, abaDetalhe === 'resumo' && s.abaBtnTextoAtivo]}>Resumo</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.abaBtn, abaDetalhe === 'vistorias' && s.abaBtnAtivo]}
              onPress={() => { setAbaDetalhe('vistorias'); carregarVistorias(); }}
            >
              <Text style={[s.abaBtnTexto, abaDetalhe === 'vistorias' && s.abaBtnTextoAtivo]}>Vistorias</Text>
            </TouchableOpacity>
          </View>

          {abaDetalhe === 'resumo' ? (
            <ScrollView contentContainerStyle={s.detalheScroll}>
              <Secao titulo="📋 Dados da Solicitação">
                <Linha label="Requerente" valor={sol?.requerente} />
                <Linha label="Avaliador" valor={sol?.avaliador} />
                <Linha label="Status" valor={selecionado.status} />
                <Linha label="Classe" valor={selecionado.classe} />
                <Linha label="Porte" valor={selecionado.porte} />
                <Linha label="Renovação" valor={sol?.renovacao ? 'Sim' : 'Não'} />
              </Secao>

              <Secao titulo="📅 Datas">
                <Linha label="Criado em" valor={formatarDataBR(sol?.created_at)} />
                <Linha label="Atualizado" valor={formatarDataBR(sol?.updated_at)} />
                <Linha label="Vencimento" valor={formatarDataBR(selecionado.vencimento)} />
              </Secao>

              <Secao titulo="📍 Localização">
                <Linha label="Endereço" valor={enderecoFormatado} />
                {cord && <Linha label="Coordenadas" valor={`${cord.latitude}, ${cord.longitude}`} />}
              </Secao>

              <Secao titulo="📐 Áreas">
                <Linha label="Área Total" valor={sol?.area_total ? `${sol.area_total} ha` : null} />
                <Linha label="Área Construída" valor={sol?.area_construida ? `${sol.area_construida} ha` : null} />
                <Linha label="Nº de Lotes" valor={sol?.numero_lotes} />
                <Linha label="Taxa Ocupação" valor={sol?.taxa_ocupacao ? `${sol.taxa_ocupacao}%` : null} />
              </Secao>

              <Secao titulo="🏭 Atividade">
                <Linha label="Código" valor={atv?.codigo} />
                <Linha label="Classe" valor={atv?.classe?.nome} />
                <Linha label="Grupo" valor={atv?.grupo?.nome} />
                <Linha label="Tipologia" valor={tipologias} />
              </Secao>

              <Secao titulo="📝 Descrição">
                <Text style={s.descricao}>{stripHtml(sol?.descricao)}</Text>
              </Secao>
            </ScrollView>
          ) : (
            <View style={{ flex: 1 }}>
              <FlatList
                data={vistorias}
                keyExtractor={(v) => v.id_local}
                contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
                renderItem={({ item: v }) => (
                  <TouchableOpacity style={s.vistoriaCard} onPress={() => setVistoriaSelecionada(v)}>
                    <View style={s.vistoriaHeader}>
                      <Text style={s.vistoriaData}>📅 {formatarDataBR(v.data_vistoria)}</Text>
                      <View style={[s.vistoriaBadge, { backgroundColor: v.sincronizado ? '#D1FAE5' : '#FEF3C7' }]}>
                        <Text style={{ fontSize: 10, fontWeight: '700', color: v.sincronizado ? '#065F46' : '#92400E' }}>
                          {v.sincronizado ? 'Sincronizado' : 'Pendente'}
                        </Text>
                      </View>
                    </View>
                    {v.contato_relacionado ? <Text style={s.vistoriaInfo}>Contato: {v.contato_relacionado}</Text> : null}
                    {v.observacoes ? <Text style={s.vistoriaInfo} numberOfLines={2}>Obs: {v.observacoes}</Text> : null}
                    <Text style={s.vistoriaAnexos}>{(v.anexos_uris || []).length} anexo(s)</Text>
                  </TouchableOpacity>
                )}
                ListEmptyComponent={
                  <View style={{ alignItems: 'center', paddingTop: 60, gap: 8 }}>
                    <Ionicons name="clipboard-outline" size={40} color="#CBD5E1" />
                    <Text style={{ color: '#94A3B8', fontSize: 14 }}>Nenhuma vistoria para este licenciamento.</Text>
                  </View>
                }
              />
            </View>
          )}
        </View>

        {vistoriaSelecionada && (
          <Modal visible animationType="slide" onRequestClose={() => setVistoriaSelecionada(null)}>
            <View style={s.detalheContainer}>
              <View style={s.detalheHeader}>
                <TouchableOpacity onPress={() => setVistoriaSelecionada(null)}>
                  <Text style={s.btnVoltar}>← Voltar</Text>
                </TouchableOpacity>
                <Text style={s.detalheTitulo}>Detalhes da Vistoria</Text>
                <Text style={s.detalheSubtitulo}>{formatarDataBR(vistoriaSelecionada.data_vistoria)}</Text>
              </View>
              <ScrollView contentContainerStyle={s.detalheScroll}>
                <Secao titulo="📋 Informações">
                  <Linha label="Data" valor={formatarDataBR(vistoriaSelecionada.data_vistoria)} />
                  <Linha label="Contato" valor={vistoriaSelecionada.contato_relacionado || '—'} />
                  <Linha label="Status" valor={vistoriaSelecionada.sincronizado ? 'Sincronizado' : 'Pendente'} />
                </Secao>

                {vistoriaSelecionada.observacoes ? (
                  <Secao titulo="📝 Observações">
                    <Text style={s.descricao}>{vistoriaSelecionada.observacoes}</Text>
                  </Secao>
                ) : null}

                {vistoriaSelecionada.checklist_preenchido ? (
                  <Secao titulo="✅ Checklist">
                    {(() => {
                      try {
                        const items = JSON.parse(vistoriaSelecionada.checklist_preenchido);
                        return items.map((item: any, i: number) => (
                          <View key={i} style={s.checkItem}>
                            <Text style={s.checkPergunta}>{i + 1}. {item.pergunta}</Text>
                            <Text style={s.checkResposta}>{item.resposta || '—'}</Text>
                          </View>
                        ));
                      } catch { return <Text style={s.descricao}>Erro ao carregar checklist</Text>; }
                    })()}
                  </Secao>
                ) : null}

                <Secao titulo="📎 Anexos">
                  <View style={s.anexoBotoesRow}>
                    <TouchableOpacity style={s.anexoBtn} onPress={() => adicionarAnexoVistoria('camera')}>
                      <Text style={{ fontSize: 20 }}>📷</Text>
                      <Text style={s.anexoBtnLabel}>Câmera</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={s.anexoBtn} onPress={() => adicionarAnexoVistoria('galeria')}>
                      <Text style={{ fontSize: 20 }}>🖼️</Text>
                      <Text style={s.anexoBtnLabel}>Galeria</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={s.anexoBtn} onPress={() => adicionarAnexoVistoria('pdf')}>
                      <Text style={{ fontSize: 20 }}>📄</Text>
                      <Text style={s.anexoBtnLabel}>PDF</Text>
                    </TouchableOpacity>
                  </View>
                  {(vistoriaSelecionada.anexos_uris || []).length === 0 && (
                    <Text style={{ color: '#94A3B8', fontSize: 13, textAlign: 'center', marginTop: 8 }}>Nenhum anexo</Text>
                  )}
                  {(vistoriaSelecionada.anexos_uris || []).map((uri: string, i: number) => (
                    <View key={i} style={s.anexoItem}>
                      {uri.toLowerCase().endsWith('.pdf')
                        ? <View style={s.anexoPdf}><Text style={{ fontSize: 22 }}>📄</Text></View>
                        : <Image source={{ uri }} style={s.anexoThumb} />
                      }
                      <Text style={s.anexoNome} numberOfLines={1}>{uri.split('/').pop()}</Text>
                    </View>
                  ))}
                </Secao>
              </ScrollView>
            </View>
          </Modal>
        )}
      </Modal>
    );
  }

  return (
    <View style={s.container}>
      {renderDetalhe()}

      <NovaVistoriaModal
        visivel={novaVistoriaVisivel}
        licenciamentos={licenciamentos}
        onFechar={() => setNovaVistoriaVisivel(false)}
        onSalvo={() => { setNovaVistoriaVisivel(false); }}
      />

      <BarraStatus
        isOnline={isOnline}
        sincronizando={sincronizando}
        ultimoSync={ultimoSync}
        onSync={sincronizarAgora}
      />

      <TouchableOpacity
        style={s.btnNovaVistoria}
        onPress={() => setNovaVistoriaVisivel(true)}
      >
        <Text style={s.btnNovaVistoriaTexto}>+ Nova Vistoria Técnica</Text>
      </TouchableOpacity>

      <View style={s.buscaBox}>
        <Text>🔍</Text>
        <TextInput
          style={s.buscaInput}
          placeholder="Buscar por código, entidade, status..."
          placeholderTextColor="#94A3B8"
          value={busca}
          onChangeText={setBusca}
        />
        {busca.length > 0 && (
          <TouchableOpacity onPress={() => setBusca('')}>
            <Text style={s.limpar}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        horizontal
        data={FILTROS}
        keyExtractor={(f) => f}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.filtrosLista}
        style={{ flexGrow: 0, marginBottom: 4 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => setFiltroAtivo(item)}
            style={[s.filtroBtn, filtroAtivo === item && s.filtroBtnAtivo]}
          >
            <Text style={[s.filtroBtnTexto, filtroAtivo === item && s.filtroBtnTextoAtivo]}>
              {item}
            </Text>
          </TouchableOpacity>
        )}
      />

      <Text style={s.contagem}>{dadosFiltrados.length} resultado(s)</Text>

      <FlatList
        data={dadosFiltrados}
        keyExtractor={(item) => String(item.codigo_interno)}
        renderItem={({ item }) => (
          <CardLicenciamento item={item} onPress={setSelecionado} />
        )}
        contentContainerStyle={s.lista}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshingManual}
            onRefresh={handleRefresh}
            colors={['#1D4ED8']}
          />
        }
        ListEmptyComponent={
          <View style={s.vazio}>
            <Text style={s.vazioIcone}>📋</Text>
            <Text style={s.vazioTexto}>Nenhum licenciamento encontrado</Text>
            <Text style={s.vazioSub}>Sincronize para baixar os dados</Text>
          </View>
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  btnNovaVistoria: {
    backgroundColor: '#1D4ED8', marginHorizontal: 16, marginTop: 10,
    marginBottom: 4, borderRadius: 12, padding: 13, alignItems: 'center',
  },
  btnNovaVistoriaTexto: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  buscaBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF',
    margin: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0',
    paddingHorizontal: 12, height: 44, gap: 8,
  },
  buscaInput: { flex: 1, fontSize: 14, color: '#0F172A' },
  limpar: { color: '#94A3B8', fontSize: 16 },
  filtrosLista: { paddingHorizontal: 12, paddingVertical: 4, gap: 8 },
  filtroBtn: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: '#FFF',
    marginHorizontal: 3,
  },
  filtroBtnAtivo: { backgroundColor: '#1D4ED8', borderColor: '#1D4ED8' },
  filtroBtnTexto: { fontSize: 13, color: '#475569' },
  filtroBtnTextoAtivo: { color: '#FFF', fontWeight: '600' },
  contagem: { fontSize: 12, color: '#94A3B8', paddingHorizontal: 20, paddingVertical: 4 },
  lista: { paddingHorizontal: 16, paddingBottom: 32 },
  card: {
    backgroundColor: '#FFF', borderRadius: 14, padding: 14,
    marginBottom: 10, borderWidth: 1, borderColor: '#E2E8F0',
    elevation: 1,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  cardTitulo: { fontSize: 14, fontWeight: '700', color: '#0F172A', flex: 1, marginRight: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  cardSub: { fontSize: 12, color: '#64748B', marginBottom: 2 },
  cardClasse: { fontSize: 12, color: '#94A3B8' },
  vazio: { alignItems: 'center', paddingTop: 60, gap: 8 },
  vazioIcone: { fontSize: 48 },
  vazioTexto: { fontSize: 15, color: '#475569', fontWeight: '600' },
  vazioSub: { fontSize: 13, color: '#94A3B8' },

  detalheContainer: { flex: 1, backgroundColor: '#F8FAFC' },
  detalheHeader: {
    backgroundColor: '#FFF', paddingTop: 56, paddingBottom: 16,
    paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', gap: 4,
  },
  btnVoltar: { color: '#1D4ED8', fontSize: 14, fontWeight: '600', marginBottom: 4 },
  detalheTitulo: { fontSize: 20, fontWeight: '700', color: '#0F172A' },
  detalheSubtitulo: { fontSize: 13, color: '#64748B' },
  detalheScroll: { padding: 16, gap: 12, paddingBottom: 40 },
  secao: {
    backgroundColor: '#FFF', borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 12,
  },
  secaoTitulo: { fontSize: 13, fontWeight: '700', color: '#0F172A', marginBottom: 10 },
  linha: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9',
  },
  label: { fontSize: 13, color: '#64748B', flex: 1 },
  valor: { fontSize: 13, fontWeight: '600', color: '#0F172A', flex: 1, textAlign: 'right' },
  descricao: { fontSize: 13, color: '#475569', lineHeight: 20 },

  abasRow: { flexDirection: 'row', backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  abaBtn: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  abaBtnAtivo: { borderBottomWidth: 2, borderBottomColor: '#1D4ED8' },
  abaBtnTexto: { fontSize: 14, fontWeight: '600', color: '#94A3B8' },
  abaBtnTextoAtivo: { color: '#1D4ED8' },

  vistoriaCard: { backgroundColor: '#FFF', borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  vistoriaHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  vistoriaData: { fontSize: 13, fontWeight: '600', color: '#0F172A' },
  vistoriaBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  vistoriaInfo: { fontSize: 12, color: '#475569', marginBottom: 2 },
  vistoriaAnexos: { fontSize: 11, color: '#94A3B8', marginTop: 4 },

  checkItem: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  checkPergunta: { fontSize: 13, color: '#475569' },
  checkResposta: { fontSize: 13, fontWeight: '600', color: '#0F172A', marginTop: 2 },

  anexoBotoesRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  anexoBtn: { flex: 1, backgroundColor: '#F8FAFC', borderRadius: 10, borderWidth: 1.5, borderColor: '#1D4ED8', borderStyle: 'dashed', padding: 12, alignItems: 'center', gap: 4 },
  anexoBtnLabel: { color: '#1D4ED8', fontWeight: '600', fontSize: 11 },
  anexoItem: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F8FAFC', borderRadius: 10, padding: 8, marginBottom: 4, borderWidth: 1, borderColor: '#E2E8F0' },
  anexoThumb: { width: 44, height: 44, borderRadius: 6 },
  anexoPdf: { width: 44, height: 44, borderRadius: 6, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center' },
  anexoNome: { fontSize: 12, color: '#0F172A', flex: 1 },
});