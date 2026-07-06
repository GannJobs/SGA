import React, { useState, useEffect } from 'react';
import {
  ScrollView, TextInput, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, View, Text, Platform,
} from 'react-native';
import * as Location from 'expo-location';
import MapView, { Marker, PROVIDER_DEFAULT, PROVIDER_GOOGLE } from 'react-native-maps';
import { useRouter } from 'expo-router';
import { criarFiscalizacaoAvulsa } from '../../../services/fiscalizacaoService';

function formatDocumento(val: string) {
  const d = val.replace(/\D/g, '');
  if (d.length <= 11)
    return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4').substring(0, 14);
  return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5').substring(0, 18);
}

function formatCEP(val: string) {
  const d = val.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 5) return d;
  return `${d.slice(0, 5)}-${d.slice(5)}`;
}

function validarCPF(cpf: string): boolean {
  const c = cpf.replace(/\D/g, '');
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  let s = 0;
  for (let i = 0; i < 9; i++) s += +c[i] * (10 - i);
  let r = (s * 10) % 11;
  if (r === 10 || r === 11) r = 0;
  if (r !== +c[9]) return false;
  s = 0;
  for (let i = 0; i < 10; i++) s += +c[i] * (11 - i);
  r = (s * 10) % 11;
  if (r === 10 || r === 11) r = 0;
  return r === +c[10];
}

function validarCNPJ(cnpj: string): boolean {
  const c = cnpj.replace(/\D/g, '');
  if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
  const calc = (s: string, len: number) => {
    let soma = 0, pos = len - 7;
    for (let i = len; i >= 1; i--) {
      soma += +s[len - i] * pos--;
      if (pos < 2) pos = 9;
    }
    const res = soma % 11 < 2 ? 0 : 11 - (soma % 11);
    return res === +s[len];
  };
  return calc(c, 12) && calc(c, 13);
}

export default function NovaFiscalizacao() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [doc, setDoc] = useState('');
  const [justificativa, setJustificativa] = useState('');
  const [nomeFantasia, setNomeFantasia] = useState('');
  const [logradouro, setLogradouro] = useState('');
  const [numero, setNumero] = useState('');
  const [cep, setCep] = useState('');
  const [suplemento, setSuplemento] = useState('');
  const [region, setRegion] = useState<any>(null);
  const [markerPos, setMarkerPos] = useState<any>(null);
  const [mapReady, setMapReady] = useState(false);

  const cleanDoc = doc.replace(/\D/g, '');
  const isCpf = cleanDoc.length <= 11;
  const docValido =
    cleanDoc.length === 0
      ? null
      : isCpf
        ? cleanDoc.length === 11 ? validarCPF(cleanDoc) : false
        : cleanDoc.length === 14 ? validarCNPJ(cleanDoc) : false;

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permissão negada', 'Localização necessária para registrar a fiscalização.');
          return;
        }
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const pos = {
          latitude: loc.coords.latitude, longitude: loc.coords.longitude,
          latitudeDelta: 0.005, longitudeDelta: 0.005,
        };
        setRegion(pos);
        setMarkerPos({ latitude: pos.latitude, longitude: pos.longitude });
      } catch {
        const fallback = { latitude: -12.9714, longitude: -38.5014 };
        setMarkerPos(fallback);
        setRegion({ ...fallback, latitudeDelta: 0.05, longitudeDelta: 0.05 });
      }
    })();
  }, []);

  const handleSalvar = async () => {
    if (!doc) return Alert.alert('Erro', 'Preencha o CPF ou CNPJ.');
    if (docValido === false) return Alert.alert('Documento inválido', `O ${isCpf ? 'CPF' : 'CNPJ'} informado não é válido.`);
    if (!justificativa.trim()) return Alert.alert('Erro', 'Preencha a justificativa.');
    if (!markerPos) return Alert.alert('Aguarde', 'Obtendo localização GPS...');

    setLoading(true);
    try {
      await criarFiscalizacaoAvulsa({
        doc: cleanDoc,
        isCpf,
        nomeFantasia,
        justificativa,
        latitude: markerPos.latitude,
        longitude: markerPos.longitude,
        endereco: {
          logradouro,
          numero,
          cep: cep.replace(/\D/g, ''),
          suplemento,
        },
      });

      Alert.alert('✅ Sucesso', 'Fiscalização salva! Será sincronizada quando online.', [
        { text: 'OK', onPress: () => router.replace('/(tabs)/fiscalizacoes') },
      ]);
    } catch {
      Alert.alert('Erro', 'Falha ao salvar fiscalização localmente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">

      <Text style={s.sectionLabel}>Identificação do Fiscalizado</Text>

      <View style={[s.docWrapper, docValido === true && s.docValido, docValido === false && s.docInvalido]}>
        <TextInput
          style={s.docInput}
          placeholder="CPF ou CNPJ"
          placeholderTextColor="#94A3B8"
          keyboardType="numeric"
          value={doc}
          onChangeText={(t) => setDoc(formatDocumento(t))}
        />
        {docValido === true && <Text style={{ color: '#34D399', fontWeight: 'bold' }}>✓</Text>}
        {docValido === false && <Text style={{ color: '#F87171', fontWeight: 'bold' }}>✗</Text>}
      </View>
      {docValido === false && cleanDoc.length > 0 && (
        <Text style={s.docError}>
          {isCpf ? (cleanDoc.length < 11 ? 'CPF incompleto' : 'CPF inválido') : (cleanDoc.length < 14 ? 'CNPJ incompleto' : 'CNPJ inválido')}
        </Text>
      )}

      <TextInput
        style={s.input}
        placeholder="Nome / Razão Social"
        placeholderTextColor="#94A3B8"
        value={nomeFantasia}
        onChangeText={setNomeFantasia}
      />

      <Text style={s.sectionLabel}>Endereço</Text>

      <TextInput
        style={s.input}
        placeholder="Logradouro"
        placeholderTextColor="#94A3B8"
        value={logradouro}
        onChangeText={setLogradouro}
      />

      <View style={s.rowInputs}>
        <TextInput
          style={[s.input, { flex: 1 }]}
          placeholder="Número"
          placeholderTextColor="#94A3B8"
          keyboardType="numeric"
          value={numero}
          onChangeText={setNumero}
        />
        <TextInput
          style={[s.input, { flex: 1, marginLeft: 10 }]}
          placeholder="CEP"
          placeholderTextColor="#94A3B8"
          keyboardType="numeric"
          maxLength={9}
          value={cep}
          onChangeText={(t) => setCep(formatCEP(t))}
        />
      </View>

      <TextInput
        style={s.input}
        placeholder="Suplemento (apto, bloco, sala...)"
        placeholderTextColor="#94A3B8"
        value={suplemento}
        onChangeText={setSuplemento}
      />

      <Text style={s.sectionLabel}>Localização</Text>
      <View style={s.mapContainer}>
        {region ? (
          <MapView
            style={s.map}
            initialRegion={region}
            provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
            onMapReady={() => setMapReady(true)}
            onPress={(e) => setMarkerPos(e.nativeEvent.coordinate)}
          >
            {mapReady && markerPos && (
              <Marker
                coordinate={markerPos}
                draggable
                onDragEnd={(e) => setMarkerPos(e.nativeEvent.coordinate)}
              />
            )}
          </MapView>
        ) : (
          <View style={s.mapPlaceholder}>
            <ActivityIndicator size="large" color="#1D4ED8" />
            <Text style={{ marginTop: 8, color: '#94A3B8', fontSize: 13 }}>Obtendo localização...</Text>
          </View>
        )}
      </View>
      {markerPos && (
        <Text style={s.coordText}>
          📍 {markerPos.latitude.toFixed(5)}, {markerPos.longitude.toFixed(5)} · toque para ajustar
        </Text>
      )}

      <Text style={s.sectionLabel}>Justificativa</Text>
      <TextInput
        style={s.textarea}
        multiline
        placeholder="Descreva o motivo da fiscalização..."
        placeholderTextColor="#94A3B8"
        value={justificativa}
        onChangeText={setJustificativa}
      />

      <TouchableOpacity
        style={[s.button, (loading || docValido === false) && s.buttonDisabled]}
        onPress={handleSalvar}
        disabled={loading || docValido === false}
        activeOpacity={0.85}
      >
        {loading
          ? <ActivityIndicator color="#FFF" />
          : <Text style={s.buttonText}>Iniciar Fiscalização</Text>
        }
      </TouchableOpacity>

    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { padding: 20, paddingBottom: 48, backgroundColor: '#F8FAFC' },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: '#475569', marginTop: 20, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  docWrapper: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: '#E2E8F0', borderRadius: 10,
    backgroundColor: '#FFF', paddingRight: 12, marginBottom: 4,
  },
  docValido: { borderColor: '#34D399' },
  docInvalido: { borderColor: '#F87171' },
  docInput: { flex: 1, padding: 14, fontSize: 15, color: '#0F172A' },
  docError: { color: '#F87171', fontSize: 12, marginBottom: 8, marginLeft: 2 },
  input: {
    borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10,
    padding: 14, backgroundColor: '#FFF', fontSize: 15, color: '#0F172A', marginTop: 8,
  },
  rowInputs: { flexDirection: 'row', marginTop: 0 },
  mapContainer: { height: 220, borderRadius: 14, overflow: 'hidden', backgroundColor: '#E2E8F0' },
  map: { flex: 1 },
  mapPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  coordText: { fontSize: 12, color: '#64748B', marginTop: 6, marginBottom: 4 },
  textarea: {
    borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10,
    padding: 14, minHeight: 110, textAlignVertical: 'top',
    backgroundColor: '#FFF', fontSize: 15, color: '#0F172A',
  },
  button: {
    backgroundColor: '#1D4ED8', padding: 16, borderRadius: 12,
    alignItems: 'center', marginTop: 24,
  },
  buttonDisabled: { backgroundColor: '#93C5FD' },
  buttonText: { color: '#FFF', fontWeight: '700', fontSize: 16 },
});