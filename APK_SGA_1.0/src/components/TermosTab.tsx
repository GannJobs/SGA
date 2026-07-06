import React, { useState } from 'react';
import {
  View, TextInput, TouchableOpacity, Modal, ScrollView,
  Alert, FlatList, StyleSheet, Text
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { adicionarTermo } from '../services/fiscalizacaoService';
import type { Modulo } from '../services/queueService';

function mascaraDataBR(texto: string): string {
  const nums = texto.replace(/\D/g, '').slice(0, 8);
  if (nums.length <= 2) return nums;
  if (nums.length <= 4) return `${nums.slice(0, 2)}/${nums.slice(2)}`;
  return `${nums.slice(0, 2)}/${nums.slice(2, 4)}/${nums.slice(4)}`;
}

function dataBRparaISO(dataBR: string): string {
  const partes = dataBR.split('/');
  if (partes.length !== 3 || partes[2].length !== 4) return dataBR;
  return `${partes[2]}-${partes[1]}-${partes[0]}`;
}

function formatarDataBR(data: string | null | undefined): string {
  if (!data) return '';
  const limpa = data.includes('T') ? data.split('T')[0] : data;
  const partes = limpa.split('-');
  if (partes.length !== 3) return data;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

const TIPOS_TERMO = [
  { id: 'notificacao' as Modulo, label: 'Notificação', icon: 'document-text-outline' as const, endpoint: 'CriartermoNotificacao' },
  { id: 'advertencia' as Modulo, label: 'Advertência', icon: 'warning-outline' as const, endpoint: 'CriartermoAdvertencia' },
  { id: 'infracao' as Modulo, label: 'Infração', icon: 'alert-circle-outline' as const, endpoint: 'CriarautoInfracao' },
  { id: 'interdicao' as Modulo, label: 'Interdição', icon: 'ban-outline' as const, endpoint: 'CriarautoInterdicao' },
  { id: 'apreensao' as Modulo, label: 'Apreensão', icon: 'hand-left-outline' as const, endpoint: 'CriartermoApreensao' },
];

const ABA_TODOS = 'todos';

interface Props {
  fiscalizacaoId: number;
  parentUuid: string | null;
  initialData: any;
  onUpdate: () => void;
}

function corDoTipo(tipo: string): string {
  const cores: Record<string, string> = {
    notificacao: '#3B82F6', advertencia: '#F59E0B', infracao: '#EF4444',
    interdicao: '#8B5CF6', apreensao: '#EC4899',
  };
  return cores[tipo] || '#94A3B8';
}

export default function TermosTab({ fiscalizacaoId, parentUuid, initialData, onUpdate }: Props) {
  const [modalVisible, setModalVisible] = useState(false);
  const [tipoSelecionado, setTipoSelecionado] = useState(TIPOS_TERMO[0]);
  const [abaAtiva, setAbaAtiva] = useState<string>(ABA_TODOS);
  const [loading, setLoading] = useState(false);
  const [itensApreendidos, setItensApreendidos] = useState<{ item: string; quantidade: string }[]>([]);
  const [novoItemNome, setNovoItemNome] = useState('');
  const [novoItemQtd, setNovoItemQtd] = useState('1');
  const [formData, setFormData] = useState({
    prazo_correcao: '', descricao: '', artigos: '',
    valor_multa: '', escopo: '', medidas: '', local_guarda: '',
  });

  const termosPorTipo: Record<string, any[]> = {
    notificacao: (initialData?.notificacoes || []).map((t: any) => ({ ...t, tipo_exibicao: 'Notificação', tipo_id: 'notificacao' })),
    advertencia: (initialData?.advertencias || []).map((t: any) => ({ ...t, tipo_exibicao: 'Advertência', tipo_id: 'advertencia' })),
    infracao: (initialData?.auto_infracoes || []).map((t: any) => ({ ...t, tipo_exibicao: 'Auto de Infração', tipo_id: 'infracao' })),
    interdicao: (initialData?.interdicoes || []).map((t: any) => ({ ...t, tipo_exibicao: 'Interdição', tipo_id: 'interdicao' })),
    apreensao: (initialData?.apreensoes || []).map((t: any) => ({ ...t, tipo_exibicao: 'Apreensão', tipo_id: 'apreensao' })),
  };

  const todosTermos = Object.values(termosPorTipo).flat();
  const termosFiltrados = abaAtiva === ABA_TODOS ? todosTermos : (termosPorTipo[abaAtiva] || []);
  const contagemPorTipo = (tipo: string) => (termosPorTipo[tipo] || []).length;

  const adicionarItemLista = () => {
    if (!novoItemNome.trim()) return;
    setItensApreendidos([...itensApreendidos, { item: novoItemNome, quantidade: novoItemQtd }]);
    setNovoItemNome(''); setNovoItemQtd('1');
  };

  const handleSalvar = async () => {
    setLoading(true);
    try {
      const now = new Date().toISOString();
      const hoje = now.split('T')[0];
      const prazoISO = formData.prazo_correcao ? dataBRparaISO(formData.prazo_correcao) : hoje;
      let payload: any = {};

      switch (tipoSelecionado.id) {
        case 'notificacao':
          payload = { data_emissao: now, prazo_correcao: prazoISO, descricao_irregularidades: formData.descricao, artigos_infraccionados: formData.artigos }; break;
        case 'advertencia':
          payload = { data_emissao: now, prazo_correcao: prazoISO, fundamentacao_legal: formData.descricao }; break;
        case 'infracao':
          payload = { data_lavratura: now, descricao_fatos: formData.descricao, artigos_infraccionados: formData.artigos, valor_multa_base: formData.valor_multa || '0.00' }; break;
        case 'interdicao':
          payload = { data_interdicao: now, prazo_regularizacao: prazoISO, escopo_interdicao: formData.escopo, medidas_necessarias: formData.medidas }; break;
        case 'apreensao':
          payload = { data_apreensao: now, local_guarda: formData.local_guarda, condicoes_devolucao: formData.artigos, itens_apreendidos: itensApreendidos.map((i) => ({ item: i.item, quantidade: parseInt(i.quantidade) })) }; break;
      }

      await adicionarTermo(fiscalizacaoId, parentUuid, tipoSelecionado.id, tipoSelecionado.endpoint, payload);
      setModalVisible(false);
      setFormData({ prazo_correcao: '', descricao: '', artigos: '', valor_multa: '', escopo: '', medidas: '', local_guarda: '' });
      setItensApreendidos([]);
      Alert.alert('✅ Salvo', `${tipoSelecionado.label} salvo e enfileirado para sincronização!`);
      onUpdate();
    } catch {
      Alert.alert('Erro', 'Falha ao registrar o termo.');
    } finally { setLoading(false); }
  };

  const renderTermoCard = ({ item }: { item: any }) => {
    const descricao = item.descricao_irregularidades || item.fundamentacao_legal || item.descricao_fatos || item.escopo_interdicao || 'Termo lavrado';
    const data = item.data_emissao || item.data_lavratura || item.data_interdicao || item.data_apreensao;
    const prazo = item.prazo_correcao || item.prazo_regularizacao;

    return (
      <View style={s.card}>
        <View style={s.cardHeader}>
          <View style={s.cardTipoRow}>
            <View style={[s.cardTipoDot, { backgroundColor: corDoTipo(item.tipo_id) }]} />
            <Text style={s.cardTipo}>{item.tipo_exibicao}</Text>
          </View>
          <Text style={s.cardData}>{formatarDataBR(data)}</Text>
        </View>
        <Text style={s.cardDesc} numberOfLines={3}>{descricao}</Text>
        {prazo ? <Text style={s.cardPrazo}>Prazo: {formatarDataBR(prazo)}</Text> : null}
      </View>
    );
  };

  return (
    <View style={s.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.abasScroll} contentContainerStyle={s.abasContent}>
        <TouchableOpacity
          style={[s.aba, abaAtiva === ABA_TODOS && s.abaAtiva]}
          onPress={() => setAbaAtiva(ABA_TODOS)}
          accessibilityRole="tab"
          accessibilityState={{ selected: abaAtiva === ABA_TODOS }}
          accessibilityLabel={`Todos os termos, ${todosTermos.length} itens`}
        >
          <Text style={[s.abaTexto, abaAtiva === ABA_TODOS && s.abaTextoAtivo]}>Todos</Text>
          {todosTermos.length > 0 && (
            <View style={[s.abaBadge, abaAtiva === ABA_TODOS && s.abaBadgeAtivo]}>
              <Text style={[s.abaBadgeTexto, abaAtiva === ABA_TODOS && s.abaBadgeTextoAtivo]}>{todosTermos.length}</Text>
            </View>
          )}
        </TouchableOpacity>
        {TIPOS_TERMO.map((tipo) => {
          const count = contagemPorTipo(tipo.id);
          const ativa = abaAtiva === tipo.id;
          return (
            <TouchableOpacity
              key={tipo.id} style={[s.aba, ativa && s.abaAtiva]}
              onPress={() => setAbaAtiva(tipo.id)}
              accessibilityRole="tab" accessibilityState={{ selected: ativa }}
              accessibilityLabel={`${tipo.label}, ${count} itens`}
            >
              <Ionicons name={tipo.icon} size={14} color={ativa ? '#FFF' : '#64748B'} />
              <Text style={[s.abaTexto, ativa && s.abaTextoAtivo]}>{tipo.label}</Text>
              {count > 0 && (
                <View style={[s.abaBadge, ativa && s.abaBadgeAtivo]}>
                  <Text style={[s.abaBadgeTexto, ativa && s.abaBadgeTextoAtivo]}>{count}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <FlatList
        data={termosFiltrados}
        keyExtractor={(item, i) => `${item.tipo_id}-${item.id ?? i}`}
        renderItem={renderTermoCard}
        ListEmptyComponent={
          <View style={s.emptyView}>
            <Ionicons name="document-outline" size={40} color="#CBD5E1" />
            <Text style={s.emptyText}>
              {abaAtiva === ABA_TODOS ? 'Nenhum termo ou auto lavrado ainda.' : `Nenhum(a) ${TIPOS_TERMO.find(t => t.id === abaAtiva)?.label || 'termo'} registrado(a).`}
            </Text>
          </View>
        }
        contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 80, paddingTop: 8 }}
      />

      <TouchableOpacity style={s.fab} onPress={() => setModalVisible(true)} accessibilityRole="button" accessibilityLabel="Criar novo termo">
        <Ionicons name="add" size={22} color="#FFF" />
        <Text style={s.fabText}>Novo Termo</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={s.overlay}>
          <View style={s.modal}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitulo}>Lavrar Novo Termo</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} accessibilityLabel="Fechar">
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tipoScroll}>
              {TIPOS_TERMO.map((tipo) => (
                <TouchableOpacity key={tipo.id} style={[s.tipoChip, tipoSelecionado.id === tipo.id && s.tipoChipAtivo]}
                  onPress={() => setTipoSelecionado(tipo)} accessibilityRole="tab" accessibilityState={{ selected: tipoSelecionado.id === tipo.id }}>
                  <Ionicons name={tipo.icon} size={14} color={tipoSelecionado.id === tipo.id ? '#FFF' : '#64748B'} style={{ marginRight: 4 }} />
                  <Text style={[s.tipoChipTexto, tipoSelecionado.id === tipo.id && s.tipoChipTextoAtivo]}>{tipo.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <ScrollView style={s.formScroll}>
              <Text style={s.formLabel}>
                {tipoSelecionado.id === 'infracao' ? 'Descrição dos Fatos' : tipoSelecionado.id === 'interdicao' ? 'Escopo da Interdição' : 'Descrição / Fundamentação'}
              </Text>
              <TextInput style={s.textarea} multiline placeholderTextColor="#94A3B8" placeholder="Descreva detalhadamente..."
                value={tipoSelecionado.id === 'interdicao' ? formData.escopo : formData.descricao}
                onChangeText={(t) => setFormData({ ...formData, [tipoSelecionado.id === 'interdicao' ? 'escopo' : 'descricao']: t })} />

              {['notificacao', 'infracao'].includes(tipoSelecionado.id) && (<>
                <Text style={s.formLabel}>Artigos Infracionados</Text>
                <TextInput style={s.input} placeholderTextColor="#94A3B8" placeholder="Ex: Art. 12, §3º" value={formData.artigos} onChangeText={(t) => setFormData({ ...formData, artigos: t })} />
              </>)}

              {tipoSelecionado.id === 'infracao' && (<>
                <Text style={s.formLabel}>Valor da Multa (R$)</Text>
                <TextInput style={s.input} keyboardType="numeric" placeholderTextColor="#94A3B8" placeholder="0,00" value={formData.valor_multa} onChangeText={(t) => setFormData({ ...formData, valor_multa: t })} />
              </>)}

              {tipoSelecionado.id === 'interdicao' && (<>
                <Text style={s.formLabel}>Medidas Necessárias</Text>
                <TextInput style={s.textarea} multiline placeholderTextColor="#94A3B8" placeholder="Descreva as medidas..." value={formData.medidas} onChangeText={(t) => setFormData({ ...formData, medidas: t })} />
              </>)}

              {['notificacao', 'advertencia', 'interdicao'].includes(tipoSelecionado.id) && (<>
                <Text style={s.formLabel}>Prazo de Correção (DD/MM/AAAA)</Text>
                <TextInput style={s.input} placeholder="Ex: 10/05/2026" placeholderTextColor="#94A3B8" keyboardType="numeric" maxLength={10}
                  value={formData.prazo_correcao} onChangeText={(t) => setFormData({ ...formData, prazo_correcao: mascaraDataBR(t) })} />
              </>)}

              {tipoSelecionado.id === 'apreensao' && (<>
                <Text style={s.formLabel}>Local de Guarda</Text>
                <TextInput style={s.input} placeholderTextColor="#94A3B8" placeholder="Onde os itens ficarão guardados" value={formData.local_guarda} onChangeText={(t) => setFormData({ ...formData, local_guarda: t })} />
                <Text style={s.formLabel}>Condições de Devolução</Text>
                <TextInput style={s.textarea} multiline placeholderTextColor="#94A3B8" placeholder="Condições para devolução" value={formData.artigos} onChangeText={(t) => setFormData({ ...formData, artigos: t })} />
                <Text style={s.formLabel}>Itens para Apreensão</Text>
                <View style={s.itemRow}>
                  <TextInput style={[s.input, { flex: 2 }]} placeholder="Nome do item" placeholderTextColor="#94A3B8" value={novoItemNome} onChangeText={setNovoItemNome} />
                  <TextInput style={[s.input, { flex: 1, marginLeft: 6 }]} placeholder="Qtd" placeholderTextColor="#94A3B8" keyboardType="numeric" value={novoItemQtd} onChangeText={setNovoItemQtd} />
                  <TouchableOpacity onPress={adicionarItemLista} style={{ marginLeft: 6 }} accessibilityLabel="Adicionar item">
                    <Ionicons name="add-circle" size={34} color="#34D399" />
                  </TouchableOpacity>
                </View>
                {itensApreendidos.map((n, i) => (
                  <View key={i} style={s.itemPreview}>
                    <Text style={s.itemPreviewTexto}>{n.quantidade}× {n.item}</Text>
                    <TouchableOpacity onPress={() => setItensApreendidos(itensApreendidos.filter((_, j) => j !== i))} accessibilityLabel={`Remover ${n.item}`}>
                      <Ionicons name="trash-outline" size={16} color="#F87171" />
                    </TouchableOpacity>
                  </View>
                ))}
              </>)}
            </ScrollView>

            <TouchableOpacity style={[s.btnSalvar, loading && { opacity: 0.7 }]} onPress={handleSalvar} disabled={loading} accessibilityRole="button">
              <Text style={s.btnSalvarTexto}>{loading ? 'Salvando...' : `Salvar ${tipoSelecionado.label}`}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  abasScroll: { maxHeight: 52, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', backgroundColor: '#FFF' },
  abasContent: { paddingHorizontal: 8, paddingVertical: 8, gap: 6 },
  aba: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F1F5F9' },
  abaAtiva: { backgroundColor: '#1D4ED8' },
  abaTexto: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  abaTextoAtivo: { color: '#FFF' },
  abaBadge: { backgroundColor: '#E2E8F0', borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1, marginLeft: 2 },
  abaBadgeAtivo: { backgroundColor: 'rgba(255,255,255,0.25)' },
  abaBadgeTexto: { fontSize: 10, fontWeight: '700', color: '#64748B' },
  abaBadgeTextoAtivo: { color: '#FFF' },
  card: { backgroundColor: '#FFF', marginBottom: 8, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  cardTipoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardTipoDot: { width: 8, height: 8, borderRadius: 4 },
  cardTipo: { fontSize: 13, fontWeight: '700', color: '#1E293B' },
  cardData: { fontSize: 11, color: '#94A3B8' },
  cardDesc: { fontSize: 13, color: '#475569', lineHeight: 18 },
  cardPrazo: { fontSize: 11, color: '#F59E0B', fontWeight: '600', marginTop: 6 },
  emptyView: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { textAlign: 'center', color: '#94A3B8', fontSize: 14 },
  fab: { position: 'absolute', bottom: 20, right: 20, backgroundColor: '#1D4ED8', flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 30, elevation: 6, shadowColor: '#1D4ED8', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.4 },
  fabText: { color: '#FFF', fontWeight: '700', marginLeft: 8 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#FFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitulo: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  tipoScroll: { maxHeight: 48, marginBottom: 16 },
  tipoChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F1F5F9', marginRight: 8 },
  tipoChipAtivo: { backgroundColor: '#1D4ED8' },
  tipoChipTexto: { fontSize: 13, color: '#475569', fontWeight: '600' },
  tipoChipTextoAtivo: { color: '#FFF' },
  formScroll: { maxHeight: 320, marginBottom: 16 },
  formLabel: { fontSize: 12, fontWeight: '700', color: '#64748B', marginTop: 12, marginBottom: 6, textTransform: 'uppercase' },
  input: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 12, fontSize: 14, color: '#0F172A', backgroundColor: '#F8FAFC' },
  textarea: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 12, fontSize: 14, minHeight: 80, textAlignVertical: 'top', color: '#0F172A', backgroundColor: '#F8FAFC' },
  itemRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  itemPreview: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F1F5F9', padding: 8, borderRadius: 8, marginBottom: 4 },
  itemPreviewTexto: { fontSize: 13, color: '#475569' },
  btnSalvar: { backgroundColor: '#34D399', padding: 15, borderRadius: 12, alignItems: 'center' },
  btnSalvarTexto: { color: '#FFF', fontWeight: '700', fontSize: 16 },
});