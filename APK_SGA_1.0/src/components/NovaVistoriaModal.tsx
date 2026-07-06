import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, Modal, ActivityIndicator, Alert, Platform, Image
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import type { Licenciamento } from '../types/licenciamento';
import type { Checklist, ItemRespondido, Vistoria } from '../types/vistoria';
import { buscarChecklistsLocal, salvarVistoriaLocal, gerarIdLocal, dataHoje } from '../services/licenciamentoService';
import { synchronizeAll } from '../services/syncService';

type Props = {
  visivel: boolean;
  licenciamentos: Licenciamento[];
  onFechar: () => void;
  onSalvo: () => void;
};

function ResumoLicenciamento({ item }: { item: Licenciamento }) {
  const [expandido, setExpandido] = useState(false);
  const sol = item.solicitacao;
  return (
    <TouchableOpacity style={s.resumo} onPress={() => setExpandido((e) => !e)} activeOpacity={0.8}>
      <View style={s.resumoTopo}>
        <Text style={s.resumoTitulo}>#{item.codigo_interno} — {item.entidade}</Text>
        <Text style={s.resumoSeta}>{expandido ? '▲' : '▼'}</Text>
      </View>
      {expandido && (
        <View style={s.resumoDetalhes}>
          <Text style={s.resumoLinha}>👤 Requerente: <Text style={s.resumoValor}>{sol?.requerente}</Text></Text>
          <Text style={s.resumoLinha}>📋 Status: <Text style={s.resumoValor}>{item.status}</Text></Text>
          <Text style={s.resumoLinha}>📅 Vencimento: <Text style={s.resumoValor}>{item.vencimento ?? '—'}</Text></Text>
          <Text style={s.resumoLinha}>📍 Cidade: <Text style={s.resumoValor}>{sol?.endereco?.cidade?.nome}</Text></Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function NovaVistoriaModal({ visivel, licenciamentos, onFechar, onSalvo }: Props) {
  const [etapa, setEtapa] = useState(1);
  const [checklists, setChecklists] = useState<Checklist[]>([]);
  const [licSelecionado, setLicSelecionado] = useState<Licenciamento | null>(null);
  const [checkSelecionado, setCheckSelecionado] = useState<Checklist | null>(null);
  const [respostas, setRespostas] = useState<ItemRespondido[]>([]);
  const [contato, setContato] = useState('');
  const [observacoes, setObservacoes] = useState('');

  const [anexosUris, setAnexosUris] = useState<string[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [buscaLic, setBuscaLic] = useState('');
  const [buscaCheck, setBuscaCheck] = useState('');

  useEffect(() => {
    if (!visivel) return;
    setChecklists(buscarChecklistsLocal());
  }, [visivel]);

  function resetar() {
    setEtapa(1);
    setLicSelecionado(null);
    setCheckSelecionado(null);
    setRespostas([]);
    setContato('');
    setObservacoes('');
    setAnexosUris([]);
  }

  function fechar() { resetar(); onFechar(); }

  function selecionarChecklist(ck: Checklist) {
    setCheckSelecionado(ck);
    setRespostas(ck.checklist.map((item) => ({
      id: item.id, pergunta: item.pergunta, resposta: null, opcoes: item.opcoes,
    })));
  }

  function responder(id: number, resposta: string) {
    setRespostas((prev) => prev.map((r) => (r.id === id ? { ...r, resposta } : r)));
  }

  async function tirarFoto() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão negada', 'Permita o acesso à câmera nas configurações.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!result.canceled) {
      setAnexosUris((prev) => [...prev, result.assets[0].uri]);
    }
  }

  async function escolherFotoGaleria() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão negada', 'Permita o acesso à galeria nas configurações.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsMultipleSelection: true,
    });
    if (!result.canceled) {
      setAnexosUris((prev) => [...prev, ...result.assets.map((a) => a.uri)]);
    }
  }

  async function escolherDocumento() {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (!result.canceled) {
        setAnexosUris((prev) => [...prev, ...result.assets.map((a) => a.uri)]);
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível selecionar o documento.');
    }
  }

  async function executarSalvar() {
    if (!licSelecionado || !checkSelecionado) return;

    const checkId = checkSelecionado.id;
    const licId = licSelecionado.codigo_interno;

    if (checkId == null) {
      Alert.alert('Erro', 'Checklist sem ID válido. Sincronize novamente os checklists.');
      return;
    }
    if (licId == null) {
      Alert.alert('Erro', 'Licenciamento sem código interno válido.');
      return;
    }

    setSalvando(true);
    try {
      const vistoria: Vistoria = {
        id_local: gerarIdLocal(),
        licenciamento: licId,
        checklist_id: checkId,
        checklist_preenchido: JSON.stringify(
          respostas.map((r) => ({
            id: r.id, pergunta: r.pergunta, resposta: r.resposta ?? '', opcoes: r.opcoes,
          }))
        ),
        contato_relacionado: contato,
        observacoes,
        anexos_uris: anexosUris,
        data_vistoria: dataHoje(),
        sincronizado: false,
      };
      await salvarVistoriaLocal(vistoria);
      Alert.alert('✅ Salvo!', 'Vistoria salva! Será sincronizada quando online.');
      resetar();
      onSalvo();

      synchronizeAll().catch((err) =>
        console.warn('[NovaVistoria] Sync pós-save falhou:', err?.message)
      );
    } catch (e) {
      console.error('Erro ao salvar vistoria:', e);
      Alert.alert('Erro', 'Não foi possível salvar a vistoria.');
    } finally {
      setSalvando(false);
    }
  }

  async function salvar() {
    const naoRespondidas = respostas.filter((r) => !r.resposta);
    if (naoRespondidas.length > 0) {
      Alert.alert(
        'Checklist incompleto',
        `Ainda faltam ${naoRespondidas.length} pergunta(s) sem resposta. Todas as perguntas devem ser preenchidas.`
      );
      return;
    }
    executarSalvar();
  }

  function podeProsseguir() {
    if (etapa === 1) return !!licSelecionado && !!checkSelecionado;
    return true;
  }

  function renderEtapa() {
    switch (etapa) {
      case 1:
        const licFiltrados = licenciamentos.filter((lic) =>
          String(lic.codigo_interno).includes(buscaLic) ||
          lic.entidade?.toLowerCase().includes(buscaLic.toLowerCase()) ||
          lic.contribuinte?.toLowerCase().includes(buscaLic.toLowerCase())
        );
        const checkFiltrados = checklists.filter((ck) =>
          ck.nome?.toLowerCase().includes(buscaCheck.toLowerCase())
        );
        return (
          <ScrollView contentContainerStyle={s.etapa}>
            <Text style={s.etapaTitulo}>1️⃣ Selecione o Licenciamento</Text>
            <TextInput
              style={s.searchInput}
              placeholder="Buscar por código interno..."
              placeholderTextColor="#94A3B8"
              value={buscaLic}
              onChangeText={setBuscaLic}
              keyboardType="numeric"
            />
            {licenciamentos.length === 0 && (
              <Text style={s.aviso}>Sincronize para carregar licenciamentos.</Text>
            )}
            {licFiltrados.map((lic) => (
              <TouchableOpacity
                key={lic.codigo_interno}
                style={[s.opcaoBtn, licSelecionado?.codigo_interno === lic.codigo_interno && s.opcaoBtnAtivo]}
                onPress={() => setLicSelecionado(lic)}
              >
                <Text style={[s.opcaoBtnTexto, licSelecionado?.codigo_interno === lic.codigo_interno && s.opcaoBtnTextoAtivo]}>
                  #{lic.codigo_interno} — {lic.contribuinte}
                </Text>
              </TouchableOpacity>
            ))}
            {licSelecionado && (
              <>
                <ResumoLicenciamento item={licSelecionado} />
                <Text style={[s.etapaTitulo, { marginTop: 20 }]}>2️⃣ Selecione o Checklist</Text>
                <TextInput
                  style={s.searchInput}
                  placeholder="Buscar por nome do checklist..."
                  placeholderTextColor="#94A3B8"
                  value={buscaCheck}
                  onChangeText={setBuscaCheck}
                />
                {checklists.length === 0
                  ? <Text style={s.aviso}>Nenhum checklist disponível offline.</Text>
                  : checkFiltrados.map((ck) => (
                    <TouchableOpacity
                      key={ck.id}
                      style={[s.opcaoBtn, checkSelecionado?.id === ck.id && s.opcaoBtnAtivo]}
                      onPress={() => selecionarChecklist(ck)}
                    >
                      <Text style={[s.opcaoBtnTexto, checkSelecionado?.id === ck.id && s.opcaoBtnTextoAtivo]}>{ck.nome}</Text>
                      <Text style={s.opcaoBtnSub}>{ck.descricao}</Text>
                    </TouchableOpacity>
                  ))
                }
              </>
            )}
          </ScrollView>
        );

      case 2:
        return (
          <ScrollView contentContainerStyle={s.etapa}>
            <Text style={s.etapaTitulo}>3️⃣ Preencha o Checklist</Text>
            <Text style={s.etapaSubtitulo}>{checkSelecionado?.nome}</Text>
            {respostas.map((item, idx) => (
              <View key={item.id} style={s.perguntaBox}>
                <Text style={s.pergunta}>{idx + 1}. {item.pergunta}</Text>
                <View style={s.opcoesRow}>
                  {item.opcoes.map((op) => (
                    <TouchableOpacity
                      key={op}
                      style={[s.opcaoChip, item.resposta === op && s.opcaoChipAtivo]}
                      onPress={() => responder(item.id, op)}
                    >
                      <Text style={[s.opcaoChipTexto, item.resposta === op && s.opcaoChipTextoAtivo]}>{op}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>
        );

      case 3:
        return (
          <ScrollView contentContainerStyle={s.etapa}>
            <Text style={s.etapaTitulo}>4️⃣ Contato durante a vistoria</Text>
            <TextInput
              style={s.input}
              placeholder="Nome de quem atendeu..."
              placeholderTextColor="#94A3B8"
              value={contato}
              onChangeText={setContato}
            />
            <Text style={[s.etapaTitulo, { marginTop: 16 }]}>5️⃣ Observações</Text>
            <TextInput
              style={[s.input, s.inputGrande]}
              placeholder="Observações da vistoria..."
              placeholderTextColor="#94A3B8"
              value={observacoes}
              onChangeText={setObservacoes}
              multiline
            />
            <Text style={[s.etapaTitulo, { marginTop: 16 }]}>6️⃣ Anexos (opcional)</Text>
            <View style={s.anexoBotoesRow}>
              <TouchableOpacity style={s.anexoBtn} onPress={tirarFoto}>
                <Text style={s.anexoBtnIcone}>📷</Text>
                <Text style={s.anexoBtnTexto}>Câmera</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.anexoBtn} onPress={escolherFotoGaleria}>
                <Text style={s.anexoBtnIcone}>🖼️</Text>
                <Text style={s.anexoBtnTexto}>Galeria</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.anexoBtn} onPress={escolherDocumento}>
                <Text style={s.anexoBtnIcone}>📄</Text>
                <Text style={s.anexoBtnTexto}>PDF</Text>
              </TouchableOpacity>
            </View>
            {anexosUris.length > 0 && (
              <View style={{ gap: 8, marginTop: 8 }}>
                {anexosUris.map((uri) => (
                  <View key={uri} style={s.anexoItem}>
                    {uri.toLowerCase().endsWith('.pdf')
                      ? <View style={s.anexoPdfIcone}><Text style={{ fontSize: 22 }}>📄</Text></View>
                      : <Image source={{ uri }} style={s.anexoThumb} />
                    }
                    <Text style={s.anexoNome} numberOfLines={2}>{uri.split('/').pop()}</Text>
                    <TouchableOpacity onPress={() => setAnexosUris((prev) => prev.filter((u) => u !== uri))}>
                      <Text style={s.anexoRemover}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        );
    }
  }

  return (
    <Modal visible={visivel} animationType="slide" onRequestClose={fechar}>
      <View style={s.container}>
        <View style={s.header}>
          <TouchableOpacity onPress={fechar}>
            <Text style={s.btnCancelar}>✕ Cancelar</Text>
          </TouchableOpacity>
          <Text style={s.headerTitulo}>Nova Vistoria Técnica</Text>
          <View style={s.etapasIndicador}>
            {[1, 2, 3].map((n) => (
              <View key={n} style={[s.etapaDot, etapa >= n && s.etapaDotAtivo]} />
            ))}
          </View>
        </View>
        <View style={{ flex: 1 }}>{renderEtapa()}</View>
        <View style={s.rodape}>
          {etapa > 1 && (
            <TouchableOpacity style={s.btnSecundario} onPress={() => setEtapa((e) => e - 1)}>
              <Text style={s.btnSecundarioTexto}>← Voltar</Text>
            </TouchableOpacity>
          )}
          {etapa < 3 ? (
            <TouchableOpacity
              style={[s.btnPrimario, !podeProsseguir() && s.btnDisabled]}
              disabled={!podeProsseguir()}
              onPress={() => setEtapa((e) => e + 1)}
            >
              <Text style={s.btnPrimarioTexto}>Próximo →</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[s.btnPrimario, salvando && s.btnDisabled]}
              disabled={salvando}
              onPress={salvar}
            >
              {salvando ? <ActivityIndicator color="#FFF" /> : <Text style={s.btnPrimarioTexto}>💾 Salvar Vistoria</Text>}
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    backgroundColor: '#FFF', paddingTop: Platform.OS === 'android' ? 40 : 56,
    paddingBottom: 12, paddingHorizontal: 20,
    borderBottomWidth: 1, borderBottomColor: '#E2E8F0', gap: 4,
  },
  btnCancelar: { color: '#F87171', fontSize: 14, fontWeight: '600' },
  headerTitulo: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  etapasIndicador: { flexDirection: 'row', gap: 6, marginTop: 8 },
  etapaDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#E2E8F0' },
  etapaDotAtivo: { backgroundColor: '#1D4ED8' },
  etapa: { padding: 16, gap: 10, paddingBottom: 32 },
  etapaTitulo: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  etapaSubtitulo: { fontSize: 13, color: '#64748B', marginTop: -6 },
  aviso: { fontSize: 13, color: '#F59E0B', fontStyle: 'italic', textAlign: 'center', marginTop: 8 },
  searchInput: {
    backgroundColor: '#FFF', borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0',
    padding: 12, fontSize: 14, color: '#0F172A', marginBottom: 6,
  },
  opcaoBtn: { backgroundColor: '#FFF', borderRadius: 10, padding: 14, borderWidth: 1.5, borderColor: '#E2E8F0' },
  opcaoBtnAtivo: { borderColor: '#1D4ED8', backgroundColor: '#EFF6FF' },
  opcaoBtnTexto: { fontSize: 14, color: '#475569', fontWeight: '500' },
  opcaoBtnTextoAtivo: { color: '#1D4ED8', fontWeight: '700' },
  opcaoBtnSub: { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  resumo: { backgroundColor: '#EFF6FF', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: '#BFDBFE' },
  resumoTopo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  resumoTitulo: { fontSize: 13, fontWeight: '700', color: '#1D4ED8', flex: 1 },
  resumoSeta: { color: '#1D4ED8', fontSize: 12 },
  resumoDetalhes: { marginTop: 10, gap: 4 },
  resumoLinha: { fontSize: 12, color: '#475569' },
  resumoValor: { fontWeight: '600', color: '#0F172A' },
  perguntaBox: { backgroundColor: '#FFF', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', gap: 10 },
  pergunta: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  opcoesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  opcaoChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: '#FFF' },
  opcaoChipAtivo: { backgroundColor: '#1D4ED8', borderColor: '#1D4ED8' },
  opcaoChipTexto: { fontSize: 13, color: '#475569' },
  opcaoChipTextoAtivo: { color: '#FFF', fontWeight: '600' },
  input: { backgroundColor: '#FFF', borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', padding: 14, fontSize: 14, color: '#0F172A' },
  inputGrande: { minHeight: 120, textAlignVertical: 'top' },
  anexoBotoesRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  anexoBtn: {
    flex: 1, backgroundColor: '#FFF', borderRadius: 10, borderWidth: 1.5,
    borderColor: '#1D4ED8', borderStyle: 'dashed', padding: 14, alignItems: 'center', gap: 4,
  },
  anexoBtnIcone: { fontSize: 22 },
  anexoBtnTexto: { color: '#1D4ED8', fontWeight: '600', fontSize: 12 },
  anexoItem: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFF', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  anexoThumb: { width: 48, height: 48, borderRadius: 6 },
  anexoPdfIcone: { width: 48, height: 48, borderRadius: 6, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center' },
  anexoNome: { fontSize: 13, color: '#0F172A', fontWeight: '500', flex: 1 },
  anexoRemover: { color: '#F87171', fontSize: 18, paddingLeft: 8 },
  rodape: { flexDirection: 'row', gap: 10, padding: 16, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  btnPrimario: { flex: 1, backgroundColor: '#1D4ED8', borderRadius: 10, padding: 14, alignItems: 'center' },
  btnPrimarioTexto: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  btnSecundario: { backgroundColor: '#F1F5F9', borderRadius: 10, padding: 14, alignItems: 'center', paddingHorizontal: 20 },
  btnSecundarioTexto: { color: '#475569', fontWeight: '600' },
  btnDisabled: { opacity: 0.5 },
});