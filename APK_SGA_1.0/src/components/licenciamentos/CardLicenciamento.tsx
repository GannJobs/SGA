import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { Licenciamento } from '@/types/licenciamento';

const STATUS_COR: Record<string, { borda: string; badge: string; texto: string }> = {
  'Em Análise':   { borda: '#F59E0B', badge: '#FEF3C7', texto: '#92400E' },
  'Deferido':     { borda: '#10B981', badge: '#D1FAE5', texto: '#065F46' },
  'Indeferido':   { borda: '#EF4444', badge: '#FEE2E2', texto: '#991B1B' },
  'Em Renovação': { borda: '#3B82F6', badge: '#DBEAFE', texto: '#1E40AF' },
  'Vencida':      { borda: '#DC2626', badge: '#FEE2E2', texto: '#991B1B' },
};

function formatarData(str: string | null) {
  if (!str) return '—';
  if (str.includes('/')) return str;
  const limpa = str.includes('T') ? str.split('T')[0] : str;
  const [y, m, d] = limpa.split('-');
  if (!y || !m || !d) return str;
  return `${d}/${m}/${y}`;
}

type Props = {
  item: Licenciamento;
  onPress?: (item: Licenciamento) => void;
};

export function CardLicenciamento({ item, onPress }: Props) {
  const cfg = STATUS_COR[item.status] ?? { borda: '#94A3B8', badge: '#F1F5F9', texto: '#475569' };
  const atv = item.atividade;

  return (
    <TouchableOpacity style={s.card} onPress={() => onPress?.(item)} activeOpacity={0.75}>
      <View style={[s.acento, { backgroundColor: cfg.borda }]} />
      <View style={s.corpo}>
        <View style={s.topo}>
          <Text style={s.entidade} numberOfLines={1}>{item.entidade}</Text>
          <View style={[s.badge, { backgroundColor: cfg.badge }]}>
            <Text style={[s.badgeTexto, { color: cfg.texto }]}>{item.status}</Text>
          </View>
        </View>

        <Text style={s.codigo}>Cód. Interno: #{item.codigo_interno}</Text>

        {atv?.codigo && (
          <View style={s.infoRow}>
            <Text style={s.infoLabel}>Atividade:</Text>
            <Text style={s.infoValor}>{atv.codigo}</Text>
          </View>
        )}

        <View style={s.chips}>
          {item.classe && <View style={s.chip}><Text style={s.chipTexto}>{item.classe}</Text></View>}
          {item.porte && <View style={s.chip}><Text style={s.chipTexto}>{item.porte}</Text></View>}
        </View>

        <View style={s.rodape}>
          <Text style={s.dataTexto}>Vencimento: <Text style={s.dataValor}>{formatarData(item.vencimento)}</Text></Text>
          <Text style={s.dataTexto}>Atualizado: <Text style={s.dataValor}>{formatarData(item.updated_at)}</Text></Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  card:       { flexDirection: 'row', backgroundColor: '#FFF', borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0', elevation: 2 },
  acento:     { width: 4, borderTopLeftRadius: 12, borderBottomLeftRadius: 12 },
  corpo:      { flex: 1, padding: 14, gap: 4 },
  topo:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  entidade:   { fontSize: 14, fontWeight: '700', color: '#0F172A', flex: 1, marginRight: 8 },
  badge:      { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  badgeTexto: { fontSize: 11, fontWeight: '600' },
  codigo:     { fontSize: 12, fontWeight: '600', color: '#1D4ED8', marginBottom: 2 },
  infoRow:    { flexDirection: 'row', gap: 4, alignItems: 'center' },
  infoLabel:  { fontSize: 11, color: '#94A3B8' },
  infoValor:  { fontSize: 11, fontWeight: '600', color: '#475569' },
  chips:      { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 4 },
  chip:       { backgroundColor: '#F1F5F9', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  chipTexto:  { fontSize: 11, color: '#475569' },
  rodape:     { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8, marginTop: 4, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  dataTexto:  { fontSize: 11, color: '#94A3B8' },
  dataValor:  { fontWeight: '600', color: '#64748B' },
});