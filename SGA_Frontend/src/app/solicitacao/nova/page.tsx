"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import TipTapEditor from "@/componentes/TipTapEditor";
import 'react-quill-new/dist/quill.snow.css';
import { ArrowLeft, FileText, User, MapPin, Plus, Loader2, AlertTriangle, Upload } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "react-toastify";
import { SolicitacaoService, ISolicitacaoCreate } from "@/services/solicitacao/SolicitacaoService";
import { EnquadramentoService, IDivisao, IAtividade, IEnquadramentoResponse } from "@/services/licenciamento/EnquadramentoService";
import { DocumentoService, EntidadeService, LocalizacaoService, IEstadosCidadesResponse } from "@/services/DocumentoService";
import { EnderecoFormulario } from "./componentes/EnderecoFormulario";
import { EnquadramentoLicenciamento } from "./componentes/EnquadramentoLicenciamento";
import { MapeamentoEmpreendimento } from "./componentes/MapeamentoEmpreendimento";
import { DadosTecnicosEmpreendimento, DadosTecnicosForm } from "./componentes/DadosTecnicosEmpreendimento";
import { DocumentoItemRow } from "./componentes/DocumentoItemRow";
import { SelecaoTipoRequerente } from "./componentes/SelecaoTipoRequerente";
import { FormularioRequerentePF, RequerentePF } from "./componentes/FormularioRequerentePF";
import { FormularioRequerentePJ, RequerentePJ } from "./componentes/FormularioRequerentePJ";
import { TaxasEPrazos, ITaxa, IPrazo } from "./componentes/TaxasEPrazos";
import { GeocodingService } from "@/services/GeocodingService";

interface IEntidade {
  id: number;
  nome: string;
  cidade_nome: string;
  estado_nome: string;
  taxas: ITaxa[];
  prazos: IPrazo[];
}

interface EnderecoForm {
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cep: string;
  municipio?: string;
  cidade?: string;
  uf: string;
  entidade_id?: string;
}

interface ContatoForm {
  telefone: string;
  celular: string;
}

interface EnquadramentoState {
  divisao: string;
  grupo: string;
  atividade: string;
  valor: string;
  tipologiasSelecionadas: number[];
  resultado: IEnquadramentoResponse | null;
  carregando: boolean;
}

interface Coordenadas {
  lat: string;
  lng: string;
}

interface DocumentoEntidadePayload {
  id?: number;
  tipo?: number | string;
  documentos?: unknown[] | null;
}

interface DocumentoRequeridoNormalizado {
  id?: number;
  item: string;
  descricao?: string;
  Descricao?: string;
  obrigatorio: boolean;
}

interface DocumentoUnificado {
  requerido: DocumentoRequeridoNormalizado;
  tipo: "requerido";
}

interface ArquivoSolicitacaoSelecionado {
  file: File;
  item: string;
  descricao: string;
  obrigatorio: boolean;
}

interface ArquivoMapeamentoSelecionado {
  file: File;
}

const TIPOS_SOLICITACAO = [
  { value: 1, label: "Licenciamento Ambiental" }
];

function useDocumentos(entidadeId?: string) {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchData = useCallback(async (id?: string) => {

    if (!id || id === 'undefined') {
      setLoading(false);
      setData(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const documentoService = new DocumentoService();
      const response = await documentoService.getDocumentosByEntidade(id);
      setData(response);
    } catch (err) {
      setError(err as Error);
      console.error('Erro ao carregar documentos:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(entidadeId);
  }, [entidadeId, fetchData]);

  return { data, loading, error, refetch: fetchData };
}

function useEntidades() {
  const [data, setData] = useState<IEntidade[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const entidadeService = new EntidadeService();
      const response = await entidadeService.getEntidades();

      const entidadesCompletas = response?.map(entidade => ({
        ...entidade,
        taxas: entidade.taxas || [],
        prazos: entidade.prazos || []
      })) || [];

      setData(entidadesCompletas);
    } catch (err) {
      setError(err as Error);
      console.error('Erro ao carregar municípios:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

function useEstadosCidades() {
  const [data, setData] = useState<IEstadosCidadesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const localizacaoService = new LocalizacaoService();
      const response = await localizacaoService.getEstadosCidades();
      setData(response);
    } catch (err) {
      setError(err as Error);
      console.error('Erro ao carregar estados e cidades:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

function useProcessos(entidadeId?: string) {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!entidadeId || entidadeId === 'undefined' || entidadeId === '') {
      setData(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const entidadeService = new EntidadeService();
    entidadeService
      .getProcessos(entidadeId)
      .then((response) => setData(response))
      .catch((err) => {
        console.error('Erro ao carregar processos:', err);
        setData(null);
      })
      .finally(() => setLoading(false));
  }, [entidadeId]);

  return { data, loading };
}

export default function NovaSolicitacao() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const solicitacaoService = new SolicitacaoService();
  const enquadramentoService = new EnquadramentoService();
  const { data: estadosCidades } = useEstadosCidades();

  const isRenovacao = searchParams.get('renovacao') === 'true';
  const solicitacaoAnterior = searchParams.get('solicitacao_anterior') || undefined;

  const [loading, setLoading] = useState(false);
  const [etapaEnvio, setEtapaEnvio] = useState<"criando_solicitacao" | "enviando_documentos" | null>(null);
  const [categoria, setCategoria] = useState<number>(1);
  const [tipoRequerente, setTipoRequerente] = useState<'pf' | 'pj'>('pf');
  const [tipo, setTipo] = useState<number>(1);
  const [tipoLicenciamento, setTipoLicenciamento] = useState<number | null>(null);
  const [tipoCertidao, setTipoCertidao] = useState<number | null>(null);
  const [tipoSupressao, setTipoSupressao] = useState<number | null>(null);
  const [arquivoCertidao, setArquivoCertidao] = useState<File | null>(null);
  const [descricao, setDescricao] = useState("");

  const [endereco, setEndereco] = useState<EnderecoForm>({
    logradouro: "", numero: "", complemento: "", bairro: "", cep: "",
    municipio: "", cidade: "", uf: "", entidade_id: ""
  });

  const [coordenadas, setCoordenadas] = useState<Coordenadas>({ lat: "", lng: "" });

  const [requerentePF, setRequerentePF] = useState<RequerentePF>({
    cpf: "", data_nascimento: "", nome_fantasia: "",
    contato: { telefone: "", celular: "" },
    endereco: { logradouro: "", numero: "", complemento: "", bairro: "", cep: "", cidade: "", uf: "", municipio: "" }
  });

  const [requerentePJ, setRequerentePJ] = useState<RequerentePJ>({
    cnpj: "",
    nome_fantasia: "",
    tipo_estabelecimento: 1,
    comprovante_inscricao_estadual: null,
    endereco: { logradouro: "", numero: "", complemento: "", bairro: "", cep: "", municipio: "", cidade: "", uf: "" }
  });

  const [taxasEntidade, setTaxasEntidade] = useState<ITaxa[]>([]);
  const [prazosEntidade, setPrazosEntidade] = useState<IPrazo[]>([]);

  useEffect(() => {
    if (categoria === 2) {
      if (tipoRequerente === 'pf') {
        setRequerentePJ({
          cnpj: "", nome_fantasia: "", tipo_estabelecimento: 1, comprovante_inscricao_estadual: null,
          endereco: { logradouro: "", numero: "", complemento: "", bairro: "", cep: "", cidade: "", municipio: "", uf: "" }
        });
      } else {
        setRequerentePF({
          cpf: "", data_nascimento: "", nome_fantasia: "",
          contato: { telefone: "", celular: "" },
          endereco: { logradouro: "", numero: "", complemento: "", bairro: "", cep: "", cidade: "", uf: "", municipio: "" }
        });
      }
    }
  }, [tipoRequerente, categoria]);

  useEffect(() => {
    if (categoria === 1) {
      setRequerentePF({
        cpf: "", data_nascimento: "", nome_fantasia: "",
        contato: { telefone: "", celular: "" },
        endereco: { logradouro: "", numero: "", complemento: "", bairro: "", cep: "", cidade: "", uf: "", municipio: "" }
      });
      setRequerentePJ({
        cnpj: "", nome_fantasia: "", tipo_estabelecimento: 1, comprovante_inscricao_estadual: null,
        endereco: { logradouro: "", numero: "", complemento: "", bairro: "", cep: "", cidade: "", uf: "", municipio: "" }
      });
    }
  }, [categoria]);

  const [dadosTecnicos, setDadosTecnicos] = useState<DadosTecnicosForm>({
    taxa_ocupacao: "",
    area_ampliada: "",
    area_total: "",
    area_construida: "",
    area_sistema_tratamento: "",
    numero_lotes: "",
    apa: false
  });

  const [enquadramento, setEnquadramento] = useState<EnquadramentoState>({
    divisao: "", grupo: "", atividade: "", valor: "",
    tipologiasSelecionadas: [], resultado: null, carregando: false
  });

  const [divisoes, setDivisoes] = useState<IDivisao[]>([]);
  const [carregandoEnquadramentos, setCarregandoEnquadramentos] = useState(false);
  const [selectFiles, setSelectFiles] = useState<ArquivoSolicitacaoSelecionado[]>([]);
  const [selectFilesEnquadramento, setSelectFilesEnquadramento] = useState<ArquivoMapeamentoSelecionado[]>([]);
  const [idDaCidade, setIdDaCidade] = useState<string>("0");
  const [buscandoCoordenadas, setBuscandoCoordenadas] = useState(false);
  const ultimoEnderecoGeocodificadoRef = useRef("");
  const { data: entidades } = useEntidades();
  const { data: processosData } = useProcessos(endereco.entidade_id);
  const { data: documentosData } = useDocumentos(endereco.entidade_id);

  const processosAtivos = processosData?.processos_ativos ?? null;

  const isProcessoAtivo = useCallback((processoId: number): boolean => {
    if (!processosAtivos?.length) return true;
    const proc = processosAtivos.find((p: { id: number; active: boolean }) => p.id === processoId);
    return proc ? proc.active : false;
  }, [processosAtivos]);

  const tiposSolicitacaoFiltrados = useMemo(() => {
    const tipoToProcessoIds: Record<number, number[]> = {
      1: [1],
      2: [9], 3: [10], 4: [11], 5: [12], 6: [13], 7: [14]
    };
    return TIPOS_SOLICITACAO.map(t => ({
      ...t,
      disabled: !processosAtivos ? false : !tipoToProcessoIds[t.value]?.some(id => isProcessoAtivo(id))
    }));
  }, [processosAtivos, isProcessoAtivo]);

  const tiposLicenciamentoFiltrados = useMemo(() => {
    return [
      { value: 1, label: "Licença Prévia (LP)" },
      { value: 2, label: "Licença de Instalação (LI)" },
      { value: 3, label: "Licença de Operação (LO)" },
      { value: 4, label: "Licença Simplificada (LS)" },
      { value: 5, label: "Licença de Operação Corretiva (LOC)" },
      { value: 6, label: "Licença Ambiental de Recuperação (LAR)" },
      { value: 7, label: "Licença de Instalação e Operação (LIO)" },
      { value: 8, label: "Licença Ambiental Unificada (LAU)" },
      { value: 9, label: "Licença de Regularização (LR)" },
      { value: 10, label: "Licença de Alteração (LA)" },
    ].map(t => ({
      ...t,
      disabled: !processosAtivos ? false : !isProcessoAtivo(t.value)
    }));
  }, [processosAtivos, isProcessoAtivo]);

  useEffect(() => {
    if (!processosAtivos?.length) return;
    const tipoAtual = tiposSolicitacaoFiltrados.find(t => t.value === tipo);
    if (tipoAtual?.disabled) {
      const primeiroAtivo = tiposSolicitacaoFiltrados.find(t => !t.disabled);
      if (primeiroAtivo) setTipo(primeiroAtivo.value);
    }
    if (tipo === 1 && tipoLicenciamento) {
      const licAtivo = tiposLicenciamentoFiltrados.find(t => t.value === tipoLicenciamento);
      if (licAtivo?.disabled) setTipoLicenciamento(null);
    }
  }, [processosAtivos, tiposSolicitacaoFiltrados, tiposLicenciamentoFiltrados, tipo, tipoLicenciamento]);

  useEffect(() => {
    if (tipo !== 7 && tipoSupressao !== null) {
      setTipoSupressao(null);
    }
  }, [tipo, tipoSupressao]);

  const handleEntidadeSelecionada = useCallback((entidade: IEntidade) => {
    setEndereco(prev => ({
      ...prev,
      municipio: entidade.cidade_nome,
      uf: entidade.estado_nome,
      entidade_id: entidade.id.toString()
    }));

    setTaxasEntidade(entidade.taxas || []);
    setPrazosEntidade(entidade.prazos || []);
  }, []);

  useEffect(() => {
    if (!entidades || entidades.length === 0) return;

    if (endereco.entidade_id && endereco.entidade_id !== 'undefined' && endereco.entidade_id !== '') {
      const entidadeEncontrada = entidades.find(
        ent => ent.id.toString() === endereco.entidade_id
      );
      if (entidadeEncontrada) {
        setTaxasEntidade(entidadeEncontrada.taxas || []);
        setPrazosEntidade(entidadeEncontrada.prazos || []);
        return;
      }
    }

    if (endereco.municipio && endereco.municipio.trim() !== '') {
      const entidadeEncontrada = entidades.find(
        ent => ent.cidade_nome.toLowerCase() === endereco.municipio?.toLowerCase()
      );
      if (entidadeEncontrada) {
        setTaxasEntidade(entidadeEncontrada.taxas || []);
        setPrazosEntidade(entidadeEncontrada.prazos || []);

        if (!endereco.entidade_id || endereco.entidade_id === 'undefined' || endereco.entidade_id === '') {
          setEndereco(prev => ({
            ...prev,
            entidade_id: entidadeEncontrada.id.toString()
          }));
        }
        return;
      }
    }

    if (!endereco.municipio || endereco.municipio.trim() === '') {
      setTaxasEntidade([]);
      setPrazosEntidade([]);
    }
  }, [endereco.municipio, endereco.entidade_id, entidades]);

  const formatarPrazo = useCallback((dias: number): string => {
    if (dias >= 365) {
      const anos = Math.floor(dias / 365);
      const meses = Math.floor((dias % 365) / 30);
      if (meses > 0) {
        return `${anos} ano${anos > 1 ? 's' : ''} e ${meses} mês${meses > 1 ? 'es' : ''}`;
      }
      return `${anos} ano${anos > 1 ? 's' : ''}`;
    } else if (dias >= 30) {
      const meses = Math.floor(dias / 30);
      const diasRestantes = dias % 30;
      if (diasRestantes > 0) {
        return `${meses} mês${meses > 1 ? 'es' : ''} e ${diasRestantes} dia${diasRestantes > 1 ? 's' : ''}`;
      }
      return `${meses} mês${meses > 1 ? 'es' : ''}`;
    } else if (dias == 0) {
      return `${'Sem validade'}`;
    } else {
      return `${dias} dia${dias > 1 ? 's' : ''}`;
    }
  }, []);

  const buscarDocumentosPorEntidade = useCallback(async (entidadeId: string) => {
    try {
      const documentoService = new DocumentoService();

      const response = await documentoService.getDocumentosByEntidade(entidadeId);

    } catch (error) {
      console.error('Erro ao buscar documentos:', error);
    }
  }, []);

  useEffect(() => {
    if (endereco.entidade_id) {
      buscarDocumentosPorEntidade(endereco.entidade_id);
    }
  }, [endereco.entidade_id, buscarDocumentosPorEntidade]);

  const handleEnderecoChange = useCallback((field: string, value: string) => {
    setEndereco(prev => ({ ...prev, [field]: value }));
  }, []);

  useEffect(() => {
    const logradouro = endereco.logradouro?.trim() || "";
    const numero = endereco.numero?.trim() || "";
    const bairro = endereco.bairro?.trim() || "";
    const municipio = endereco.municipio?.trim() || "";
    const uf = endereco.uf?.trim() || "";
    const cep = endereco.cep?.trim() || "";

    const enderecoCompleto = [
      `${logradouro}${numero ? `, ${numero}` : ""}`,
      bairro,
      municipio,
      uf,
      cep,
      "Brasil"
    ]
      .filter(Boolean)
      .join(", ");

    const enderecoSuficiente = !!(logradouro && numero && bairro && municipio && uf);

    if (!enderecoSuficiente) {
      if (coordenadas.lat || coordenadas.lng) {
        setCoordenadas({ lat: "", lng: "" });
      }
      return;
    }

    if (ultimoEnderecoGeocodificadoRef.current === enderecoCompleto) {
      return;
    }

    const timeoutId = setTimeout(async () => {
      setBuscandoCoordenadas(true);
      try {
        const geocoded = await GeocodingService.geocodeAddress(enderecoCompleto, cep);
        if (geocoded) {
          setCoordenadas({
            lat: geocoded.lat.toFixed(6),
            lng: geocoded.lng.toFixed(6)
          });
          ultimoEnderecoGeocodificadoRef.current = enderecoCompleto;
        } else {
          console.warn("Geocoding retornou nulo para:", enderecoCompleto);
          toast.warning("Não foi possível localizar automaticamente o endereço. Verifique se os dados estão corretos.");
        }
      } catch (error) {

      } finally {
        setBuscandoCoordenadas(false);
      }
    }, 900);

    return () => clearTimeout(timeoutId);
  }, [endereco.logradouro, endereco.numero, endereco.bairro, endereco.municipio, endereco.uf, endereco.cep]);

  const handleRequerentePFChange = useCallback((field: string, value: any) => {
    if (field === 'contato' || field === 'endereco') {

      if (typeof value === 'function') {
        setRequerentePF(prev => ({ ...prev, [field]: value(prev[field]) }));
      } else {
        setRequerentePF(prev => ({ ...prev, [field]: value }));
      }
    } else {
      setRequerentePF(prev => ({ ...prev, [field]: value }));
    }
  }, []);

  const handleRequerentePJChange = useCallback((field: string, value: any) => {
    setRequerentePJ(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleDadosTecnicosChange = useCallback((field: string, value: string | boolean) => {
    setDadosTecnicos(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleEnquadramentoChange = useCallback((field: string, value: any) => {
    setEnquadramento(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleSelectFile = useCallback((file: File, item: string, descricao: string, obrigatorio: boolean) => {
    setSelectFiles((prev) => {
      const updated = prev.filter(f => f.item !== item);
      updated.push({
        file,
        item,
        descricao,
        obrigatorio
      });
      return updated;
    });
  }, []);

  const handleSelectFileEnquadramento = useCallback((files: File[] | FileList | null) => {
    if (!files) return;
    const arquivoArray = Array.from(files);
    setSelectFilesEnquadramento(prev => {
      const updated = [...prev];
      arquivoArray.forEach(file => {
        const idx = updated.findIndex(
          f => f.file && f.file.name === file.name && f.file.size === file.size && f.file.lastModified === file.lastModified
        );
        if (idx !== -1) updated.splice(idx, 1);
        updated.push({ file });
      });
      return updated;
    });
  }, []);

  useEffect(() => {
    if (tipo === 1) {

      setEnquadramento(prev => ({
        ...prev,
        divisao: "",
        grupo: "",
        atividade: "",
        valor: "",
        tipologiasSelecionadas: [],
        resultado: null,
      }));
      carregarEnquadramentos();
    } else {
      resetarEnquadramento();
    }
  }, [tipo, endereco.entidade_id]);

  useEffect(() => {
    if (enquadramento.atividade && enquadramento.valor && !isNaN(Number(enquadramento.valor))) {
      const timeoutId = setTimeout(() => {
        verificarEnquadramento();
      }, 1000);

      return () => clearTimeout(timeoutId);
    }
  }, [enquadramento.atividade, enquadramento.valor]);

  const getGrupos = useCallback(() => {
    const divisaoId = Number(enquadramento.divisao);
    const divisaoSelecionada = divisoes.find(d => d.id === divisaoId);
    return divisaoSelecionada?.grupos || [];
  }, [divisoes, enquadramento.divisao]);

  const getAtividades = useCallback(() => {
    const grupoId = Number(enquadramento.grupo);
    const grupoSelecionado = getGrupos().find(g => g.id === grupoId);
    return grupoSelecionado?.atividades || [];
  }, [getGrupos, enquadramento.grupo]);

  const getAtividadeSelecionada = useCallback((): IAtividade | undefined => {
    const atividadeId = Number(enquadramento.atividade);
    return getAtividades().find(a => a.id === atividadeId);
  }, [getAtividades, enquadramento.atividade]);

  const getMedidas = useCallback(() => {
    return getAtividadeSelecionada()?.medidas || [];
  }, [getAtividadeSelecionada]);

  const determinarPorte = useCallback((valor: number): string => {
    const medidas = getMedidas();
    if (medidas.length === 0 || !valor) return '';

    const medidasOrdenadas = [...medidas].sort((a, b) => {
      const ordem = { 'Pequeno': 1, 'Médio': 2, 'Grande': 3 };
      return (ordem[a.tamanho as keyof typeof ordem] || 0) - (ordem[b.tamanho as keyof typeof ordem] || 0);
    });

    for (const medida of medidasOrdenadas) {
      const temMin = medida.min !== undefined;
      const temMax = medida.max !== undefined;

      if (temMin && temMax) {

        if (valor >= medida.min! && valor <= medida.max!) {
          return medida.tamanho;
        }
      } else if (temMin && !temMax) {

        if (valor >= medida.min!) {
          return medida.tamanho;
        }
      } else if (!temMin && temMax) {

        if (valor <= medida.max!) {
          return medida.tamanho;
        }
      }
    }

    return medidasOrdenadas[medidasOrdenadas.length - 1]?.tamanho || '';
  }, [getMedidas]);

  const porteAtual = useMemo(() => {

    if (tipo === 1 && enquadramento.valor && !isNaN(Number(enquadramento.valor))) {
      return determinarPorte(Number(enquadramento.valor));
    }

    return 'Pequeno Porte';
  }, [tipo, enquadramento.valor, determinarPorte]);

  const carregarEnquadramentos = useCallback(async () => {
    if (!endereco.entidade_id || endereco.entidade_id === '' || endereco.entidade_id === 'undefined') {
      setDivisoes([]);
      return;
    }
    setCarregandoEnquadramentos(true);
    try {
      const dados = await enquadramentoService.getEnquadramentos(endereco.entidade_id);
      setDivisoes(dados);
    } catch (error) {
      console.error("Erro ao carregar enquadramentos:", error);
    } finally {
      setCarregandoEnquadramentos(false);
    }
  }, [enquadramentoService, endereco.entidade_id]);

  const resetarEnquadramento = useCallback(() => {
    setDivisoes([]);
    setEnquadramento({
      divisao: "", grupo: "", atividade: "", valor: "",
      tipologiasSelecionadas: [], resultado: null, carregando: false
    });
  }, []);

  const verificarEnquadramento = useCallback(async () => {
    if (!enquadramento.atividade || !enquadramento.valor) return;

    handleEnquadramentoChange('carregando', true);

    try {
      const resultado = await enquadramentoService.verificarEnquadramento({
        atividade_id: Number(enquadramento.atividade),
        valor: Number(enquadramento.valor),
        entidade_id: endereco.entidade_id ? Number(endereco.entidade_id) : undefined,
      });
      handleEnquadramentoChange('resultado', resultado);
    } catch (error) {
      console.error("Erro ao verificar enquadramento:", error);
    } finally {
      handleEnquadramentoChange('carregando', false);
    }
  }, [enquadramento.atividade, enquadramento.valor, enquadramentoService, handleEnquadramentoChange]);

  const validarEnquadramentoLicenciamento = useCallback((): boolean => {
    if (!enquadramento.atividade || !enquadramento.valor) {
      toast.error("Para licenciamento ambiental, é necessário preencher o enquadramento");
      return false;
    }

    if (!enquadramento.resultado) {
      toast.error("Aguarde a verificação do enquadramento antes de enviar");
      return false;
    }

    if (!enquadramento.resultado.classe) {
      toast.error("Não é possível enviar: a classe do enquadramento não foi retornada.");
      return false;
    }

    if (!tipoLicenciamento) {
      toast.error("É necessário selecionar o tipo de licenciamento ambiental");
      return false;
    }

    if (enquadramento.resultado.obs?.includes("não pode ser licenciada pelo município") ||
      enquadramento.resultado.obs?.includes("Deve ser feito o pedido de licença junto ao estado")) {
      toast.error("Esta atividade não pode ser licenciada pelo município. Verifique as observações do enquadramento.");
      return false;
    }

    return true;
  }, [enquadramento, tipoLicenciamento]);

  const validarRequerentePF = useCallback((): boolean => {
    if (!requerentePF.nome_fantasia || requerentePF.nome_fantasia.trim() === '') {
      toast.error("Nome completo é obrigatório para Pessoa Física");
      return false;
    }

    if (!requerentePF.cpf || requerentePF.cpf.length !== 14) {
      toast.error("CPF é obrigatório e deve estar completo");
      return false;
    }

    if (!requerentePF.data_nascimento) {
      toast.error("Data de nascimento é obrigatória");
      return false;
    }

    if (!requerentePF.contato.telefone || requerentePF.contato.telefone.length < 14) {
      toast.error("Telefone é obrigatório");
      return false;
    }

    if (!requerentePF.contato.celular || requerentePF.contato.celular.length < 15) {
      toast.error("Celular é obrigatório");
      return false;
    }

    const camposEndereco = ['logradouro', 'numero', 'bairro', 'cep', 'cidade', 'uf'];
    const nomesCampos: Record<string, string> = {
      logradouro: 'Logradouro',
      numero: 'Número',
      bairro: 'Bairro',
      cep: 'CEP',
      cidade: 'Cidade',
      uf: 'Estado'
    };
    const camposFaltantes = camposEndereco.filter(campo => {
      const valor = requerentePF.endereco[campo as keyof typeof requerentePF.endereco];
      return !valor || (typeof valor === 'string' && valor.trim() === '');
    });

    if (camposFaltantes.length > 0) {
      const nomesCamposFaltantes = camposFaltantes.map(campo => nomesCampos[campo] || campo).join(', ');
      toast.error(`Os seguintes campos do endereço do requerente são obrigatórios: ${nomesCamposFaltantes}`);
      return false;
    }

    if (requerentePF.endereco.cep && requerentePF.endereco.cep.length !== 9) {
      toast.error("CEP do requerente deve estar completo");
      return false;
    }

    return true;
  }, [requerentePF]);

  const validarRequerentePJ = useCallback((): boolean => {
    if (!requerentePJ.nome_fantasia || requerentePJ.nome_fantasia.trim() === '') {
      toast.error("Nome fantasia é obrigatório para Pessoa Jurídica");
      return false;
    }

    if (!requerentePJ.cnpj || requerentePJ.cnpj.length !== 18) {
      toast.error("CNPJ é obrigatório e deve estar completo");
      return false;
    }

    if (!requerentePJ.tipo_estabelecimento) {
      toast.error("Tipo de estabelecimento é obrigatório");
      return false;
    }

    if (!requerentePJ.comprovante_inscricao_estadual) {
      toast.error("Comprovante de inscrição estadual é obrigatório");
      return false;
    }

    const camposEndereco = ['logradouro', 'numero', 'bairro', 'cep'];
    const camposFaltantes = camposEndereco.filter((campo) => {
      const valor = requerentePJ.endereco[campo as keyof typeof requerentePJ.endereco];
      return typeof valor !== 'string' || valor.trim() === '';
    });

    if (camposFaltantes.length > 0) {
      toast.error("Todos os campos do endereço da empresa são obrigatórios");
      return false;
    }

    if (requerentePJ.endereco.cep.length !== 9) {
      toast.error("CEP da empresa deve estar completo");
      return false;
    }

    return true;
  }, [requerentePJ]);

  const validarRequerente = useCallback((): boolean => {
    if (tipoRequerente === 'pf') {
      return validarRequerentePF();
    } else {
      return validarRequerentePJ();
    }
  }, [tipoRequerente, validarRequerentePF, validarRequerentePJ]);

  const documentosUnificados = useMemo<DocumentoUnificado[]>(() => {
    const listaDocumentos = documentosData?.["Lista Documentos"];
    if (!listaDocumentos) return [];

    const documentacoes = (Array.isArray(listaDocumentos) ? listaDocumentos : [listaDocumentos]) as DocumentoEntidadePayload[];
    const documentoCorrespondente = documentacoes.find((doc) => Number(doc?.tipo) === Number(tipo));

    if (!documentoCorrespondente || !Array.isArray(documentoCorrespondente.documentos)) return [];

    return documentoCorrespondente.documentos.reduce<DocumentoUnificado[]>((documentosNormalizados, doc, index) => {
      if (!doc || typeof doc !== "object") {
        return documentosNormalizados;
      }

      const documento = doc as Record<string, unknown>;
      const item = typeof documento.item === "string" ? documento.item.trim() : "";
      if (!item) return documentosNormalizados;

      const descricao = typeof documento.descricao === "string" ? documento.descricao : "";
      const Descricao = typeof documento.Descricao === "string" ? documento.Descricao : descricao;
      const obrigatorio = documento.obrigatorio === true || documento.obrigatorio === "true" || documento.obrigatorio === 1 || documento.obrigatorio === "1";
      const id = typeof documento.id === "number" ? documento.id : index;

      documentosNormalizados.push({
        requerido: {
          id,
          item,
          descricao,
          Descricao,
          obrigatorio
        },
        tipo: "requerido"
      });

      return documentosNormalizados;
    }, []);
  }, [documentosData, tipo]);

  const validarDocumentosObrigatorios = useCallback((): boolean => {
    if (documentosUnificados.length === 0) {
      return true;
    }

    const documentosObrigatorios = documentosUnificados.filter(
      ({ requerido }) => requerido.obrigatorio
    );

    if (documentosObrigatorios.length === 0) {
      return true;
    }

    const documentosSemAnexo = documentosObrigatorios.filter(({ requerido }) => {
      const documentoAnexado = selectFiles.find(
        (file) => file.item === requerido.item
      );
      return !documentoAnexado || !documentoAnexado.file;
    });

    if (documentosSemAnexo.length > 0) {
      const nomesDocumentos = documentosSemAnexo
        .map(({ requerido }) => requerido.item)
        .join(', ');
      toast.error(
        `Os seguintes documentos obrigatórios não foram anexados: ${nomesDocumentos}`
      );
      return false;
    }

    return true;
  }, [documentosUnificados, selectFiles]);

  const validarFormulario = useCallback((): boolean => {
    if (!descricao.trim()) {
      toast.error("A descrição da solicitação é obrigatória");
      return false;
    }

    if (dadosTecnicos.taxa_ocupacao && dadosTecnicos.taxa_ocupacao.trim() !== '') {
      const taxaOcupacao = parseFloat(dadosTecnicos.taxa_ocupacao);
      if (isNaN(taxaOcupacao) || taxaOcupacao < 0 || taxaOcupacao > 100) {
        toast.error("A taxa de ocupação deve estar entre 0% e 100%");
        return false;
      }
    }

    const camposEnderecoEmp = ['logradouro', 'numero', 'bairro', 'cep', 'uf'];
    const camposFaltantesEmp = camposEnderecoEmp.filter((campo) => {
      const valor = endereco[campo as keyof EnderecoForm];
      return typeof valor !== 'string' || valor.trim() === '';
    });

    if (camposFaltantesEmp.length > 0) {
      toast.error("Todos os campos do endereço do empreendimento são obrigatórios");
      return false;
    }

    if (endereco.cep.length !== 9) {
      toast.error("CEP do empreendimento deve estar completo");
      return false;
    }

    if (!coordenadas.lat || !coordenadas.lng) {
      toast.error("Coordenadas são obrigatórias");
      return false;
    }

    if (tipo === 6) {
      if (!tipoCertidao) {
        toast.error("Selecione o tipo de Certidão de Uso e Ocupação do Solo");
        return false;
      }

      if (!arquivoCertidao) {
        toast.error("Anexe o documento da Certidão de Uso e Ocupação do Solo");
        return false;
      }
    }

    if (tipo === 1 && !validarEnquadramentoLicenciamento()) {
      return false;
    }

    if (categoria === 2 && !validarRequerente()) {
      return false;
    }

    if (!validarDocumentosObrigatorios()) {
      return false;
    }

    return true;
  }, [descricao, dadosTecnicos.taxa_ocupacao, tipo, endereco, coordenadas, categoria, validarEnquadramentoLicenciamento, validarRequerente, validarDocumentosObrigatorios, tipoCertidao, arquivoCertidao]);

  const documentosService = new DocumentoService();

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validarFormulario()) return;
    if (tipo === 1 && !validarEnquadramentoLicenciamento()) return;

    setLoading(true);
    setEtapaEnvio("criando_solicitacao");

    try {
      const dadosParaAPI: ISolicitacaoCreate = criarDadosSolicitacao();

      const resultado = await solicitacaoService.createSolicitacao(dadosParaAPI);

      if (resultado) {
        const uploads: Promise<unknown>[] = [];

        if (selectFilesEnquadramento.length > 0) {
          uploads.push(documentosService.uploadDocumentoEmpreediento(resultado.id, selectFilesEnquadramento));
        }

        if (selectFiles.length > 0) {
          uploads.push(documentosService.uploadDocumentoSolicitacao(resultado.id, selectFiles));
        }

        if (uploads.length > 0) {
          setEtapaEnvio("enviando_documentos");
          const resultadosUploads = await Promise.allSettled(uploads);
          const houveFalhaNoUpload = resultadosUploads.some((upload) => upload.status === "rejected");

          if (houveFalhaNoUpload) {
            toast.warning("Solicitação criada, mas houve falha no envio de alguns anexos. Verifique a solicitação criada.");
          }
        }

        router.push("/solicitacao");
      } else {
        toast.error("Erro ao criar solicitação");
      }
    } catch (error) {
      console.error("Erro ao criar solicitação:", error);
      toast.error("Erro ao criar solicitação");
    } finally {
      setLoading(false);
      setEtapaEnvio(null);
    }
  }, [validarFormulario, tipo, validarEnquadramentoLicenciamento, selectFiles, selectFilesEnquadramento, solicitacaoService, documentosService, router]);

  const criarDadosSolicitacao = useCallback((): ISolicitacaoCreate => {
    const { entidade_id: _entidadeIdEndereco, cidade: _cidadeEndereco, ...enderecoSemExtras } = endereco;

    const dados: any = {
      tipo,
      descricao,
      endereco: {
        ...enderecoSemExtras,
        municipio: endereco.municipio || ''
      },
      coordenadas: { latitude: coordenadas.lat, longitude: coordenadas.lng },
      entidade_id: endereco.entidade_id,
      renovacao: isRenovacao,
      solicitacao_anterior: solicitacaoAnterior
    };

    if (dadosTecnicos.taxa_ocupacao && dadosTecnicos.taxa_ocupacao.trim() !== '') {
      dados.taxa_ocupacao = dadosTecnicos.taxa_ocupacao;
    }
    if (dadosTecnicos.area_ampliada && dadosTecnicos.area_ampliada.trim() !== '') {
      dados.area_ampliada = dadosTecnicos.area_ampliada;
    }
    if (dadosTecnicos.area_total && dadosTecnicos.area_total.trim() !== '') {
      dados.area_total = dadosTecnicos.area_total;
    }
    if (dadosTecnicos.area_construida && dadosTecnicos.area_construida.trim() !== '') {
      dados.area_construida = dadosTecnicos.area_construida;
    }
    if (dadosTecnicos.area_sistema_tratamento && dadosTecnicos.area_sistema_tratamento.trim() !== '') {
      dados.area_sistema_tratamento = dadosTecnicos.area_sistema_tratamento;
    }
    if (dadosTecnicos.numero_lotes && dadosTecnicos.numero_lotes.trim() !== '') {
      dados.numero_lotes = dadosTecnicos.numero_lotes;
    }

    dados.apa = dadosTecnicos.apa;

    if (tipo === 1 && enquadramento.resultado) {
      dados.atividade_id = enquadramento.atividade;
      dados.classe = enquadramento.resultado.classe || '';
      dados.quantidade = String(enquadramento.valor);
      dados.porte = determinarPorte(Number(enquadramento.valor));
      if (tipoLicenciamento) {
        dados.tipo_licenciamento = tipoLicenciamento;
      }
    }

    if (categoria === 2) {
      dados.categoria = 2;
      if (tipoRequerente === 'pf') {
        dados.requerente = criarDadosRequerentePF();
      } else {
        dados.requerente = criarDadosRequerentePJ();
      }
    }

    return dados as ISolicitacaoCreate;
  }, [tipo, descricao, endereco, coordenadas, dadosTecnicos, enquadramento, categoria, tipoRequerente, determinarPorte, tipoLicenciamento, isRenovacao, solicitacaoAnterior, tipoCertidao, arquivoCertidao, tipoSupressao]);

  const criarDadosRequerentePF = useCallback(() => {
    const { cidade, ...enderecoSemCidade } = requerentePF.endereco;
    return ({
      cpf: requerentePF.cpf.replace(/\D/g, ''),
      cnpj: '',
      nome_fantasia: requerentePF.nome_fantasia,
      data_nascimento: requerentePF.data_nascimento,
      contato: {
        telefone: requerentePF.contato.telefone,
        celular: requerentePF.contato.celular
      },
      endereco: {
        ...enderecoSemCidade,

        municipio: cidade || ''
      },
      tipo_estabelecimento: undefined,
      comprovante_inscricao_estadual: undefined
    });
  }, [requerentePF]);

  const criarDadosRequerentePJ = useCallback(() => {
    const { cidade, ...enderecoSemCidade } = requerentePJ.endereco;
    return ({
      cpf: '',
      cnpj: requerentePJ.cnpj.replace(/\D/g, ''),
      nome_fantasia: requerentePJ.nome_fantasia,
      data_nascimento: '',
      contato: {
        telefone: '',
        celular: ''
      },
      endereco: {
        ...enderecoSemCidade,

        municipio: cidade || ''
      },
      tipo_estabelecimento: requerentePJ.tipo_estabelecimento,
      comprovante_inscricao_estadual: requerentePJ.comprovante_inscricao_estadual
    });
  }, [requerentePJ]);

  const renderEnquadramentoLicenciamento = useCallback(() => {
    if (tipo !== 1) return null;

    return (
      <EnquadramentoLicenciamento
        enquadramento={enquadramento}
        divisoes={divisoes}
        carregandoEnquadramentos={carregandoEnquadramentos}
        handleEnquadramentoChange={handleEnquadramentoChange}
        getGrupos={getGrupos}
        getAtividades={getAtividades}
        getAtividadeSelecionada={getAtividadeSelecionada}
        getMedidas={getMedidas}
      />
    );
  }, [tipo, enquadramento, divisoes, carregandoEnquadramentos, handleEnquadramentoChange, getGrupos, getAtividades, getAtividadeSelecionada, getMedidas]);

  const isEnquadramentoInvalido = useMemo(() => {
    if (tipo !== 1) return false;

    if (enquadramento.atividade && enquadramento.valor) {
      return !enquadramento.resultado?.classe;
    }

    return false;
  }, [tipo, enquadramento.atividade, enquadramento.valor, enquadramento.resultado]);

  const totalDocumentosEnvio = selectFiles.length + selectFilesEnquadramento.length;

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <header className="flex items-center gap-4 mb-6">
          <Button
            variant="outline"
            onClick={() => router.back()}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-800">
              Nova Solicitação
            </h1>
            <p className="text-gray-600">
              Preencha os dados para criar uma nova solicitação ambiental
            </p>
          </div>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Categoria do Requerente
                </CardTitle>
                <CardDescription>
                  Selecione se você é o próprio requerente ou está atuando como procurador
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { value: 1, label: "Próprio Requerente", desc: "Eu sou o requerente da solicitação" },
                    { value: 2, label: "Procurador", desc: "Estou representando o requerente" }
                  ].map((opcao) => (
                    <div
                      key={opcao.value}
                      className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${categoria === opcao.value
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                        }`}
                      onClick={() => setCategoria(opcao.value)}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-4 h-4 rounded-full border-2 ${categoria === opcao.value ? 'border-blue-500 bg-blue-500' : 'border-gray-300'
                          }`} />
                        <div>
                          <h3 className="font-semibold text-gray-900">{opcao.label}</h3>
                          <p className="text-sm text-gray-600">{opcao.desc}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Endereço do Empreendimento
                </CardTitle>
                <CardDescription>
                  Informe o local onde será desenvolvida a atividade
                </CardDescription>
              </CardHeader>
              <CardContent>
                <EnderecoFormulario
                  setIdDaCidade={setIdDaCidade}
                  endereco={endereco}
                  onEnderecoChange={handleEnderecoChange}
                  onEntidadeChange={handleEntidadeSelecionada}
                  entidades={entidades}
                  estadosCidades={estadosCidades}
                  prefixoId="emp"
                  mostrarValidacao={true}
                />
              </CardContent>
            </Card>

            {categoria === 2 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Dados do Requerente
                  </CardTitle>
                  <CardDescription>
                    Informe os dados do requerente que você está representando
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <SelecaoTipoRequerente
                    tipoRequerente={tipoRequerente}
                    setTipoRequerente={setTipoRequerente}
                  />

                  {tipoRequerente === 'pf' && (
                    <FormularioRequerentePF
                      requerentePF={requerentePF}
                      onRequerentePFChange={handleRequerentePFChange}
                    />
                  )}

                  {tipoRequerente === 'pj' && (
                    <>
                      <FormularioRequerentePJ
                        requerentePJ={requerentePJ}
                        onRequerentePJChange={handleRequerentePJChange}
                        estadosCidades={estadosCidades}
                      />

                      <EnderecoFormulario
                        titulo="Endereço da Empresa"
                        endereco={requerentePJ.endereco}
                        onEnderecoChange={(field: string, value: string) => {
                          setRequerentePJ(prev => ({
                            ...prev,
                            endereco: {
                              ...prev.endereco,
                              [field]: value
                            }
                          }));
                        }}
                        estadosCidades={estadosCidades}
                        prefixoId="req"
                        mostrarValidacao={true}
                      />
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Tipo de Solicitação
                </CardTitle>
                <CardDescription>
                  Selecione o tipo de solicitação ambiental desejada
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {tiposSolicitacaoFiltrados.map((tipoOption) => (
                    <div
                      key={tipoOption.value}
                      className={`border-2 rounded-lg p-4 transition-all ${tipoOption.disabled
                        ? 'border-gray-100 bg-gray-50 cursor-not-allowed opacity-60'
                        : `cursor-pointer ${tipo === tipoOption.value ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`
                        }`}
                      onClick={() => !tipoOption.disabled && setTipo(tipoOption.value)}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-4 h-4 rounded-full border-2 ${tipoOption.disabled ? 'border-gray-200 bg-gray-100' :
                          tipo === tipoOption.value ? 'border-blue-500 bg-blue-500' : 'border-gray-300'
                          }`} />
                        <div>
                          <h3 className={`font-semibold ${tipoOption.disabled ? 'text-gray-400' : 'text-gray-900'}`}>
                            {tipoOption.label}
                          </h3>
                          {tipoOption.disabled && (
                            <p className="text-xs text-gray-400 mt-0.5">Não disponível neste município</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {tipo === 1 && (
              <Card>
                <CardHeader>
                  <CardTitle>Tipo de Licenciamento Ambiental *</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-7">
                    {tiposLicenciamentoFiltrados.map((tipoLic) => (
                      <div
                        key={tipoLic.value}
                        className={`border-2 rounded-lg p-4 transition-all ${tipoLic.disabled
                          ? 'border-gray-100 bg-gray-50 cursor-not-allowed opacity-60'
                          : `cursor-pointer ${tipoLicenciamento === tipoLic.value ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`
                          }`}
                        onClick={() => !tipoLic.disabled && setTipoLicenciamento(tipoLic.value)}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-4 h-4 rounded-full border-2 ${tipoLic.disabled ? 'border-gray-200 bg-gray-100' :
                            tipoLicenciamento === tipoLic.value ? 'border-blue-500 bg-blue-500' : 'border-gray-300'
                            }`} />
                          <div>
                            <h3 className={`font-semibold ${tipoLic.disabled ? 'text-gray-400' : 'text-gray-900'}`}>
                              {tipoLic.label}
                            </h3>
                            {tipoLic.disabled && (
                              <p className="text-xs text-gray-400 mt-0.5">Não disponível</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {renderEnquadramentoLicenciamento()}

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Descrição Detalhada da Solicitação
                </CardTitle>
                <CardDescription>
                  Comece informando um título para a solicitação e, em seguida, descreva os detalhes usando as ferramentas de formatação.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <TipTapEditor
                  value={descricao}
                  onChange={setDescricao}
                  label="Descrição completa da solicitação"
                  required={true}
                  placeholder="Título da solicitação: ...\n\nDescreva detalhadamente o empreendimento, atividades, localização, impactos ambientais e medidas mitigadoras..."
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Documentos da Solicitação</CardTitle>
                <CardDescription>
                  Envie os documentos necessários para a análise da sua solicitação.
                  {documentosUnificados.length === 0 && (
                    <span className="text-yellow-600 ml-2">
                      Nenhum documento encontrado para este tipo de solicitação.
                    </span>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {documentosUnificados.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>Informe o endereço do empreendimento para carregar as documentações do município.</p>
                  </div>
                ) : (
                  <div className="border rounded-lg">
                    {documentosUnificados.map((item) => (
                      <DocumentoItemRow
                        key={item.requerido.id ?? item.requerido.item}
                        documentoRequerido={item.requerido}
                        handleSelectFile={handleSelectFile}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <MapeamentoEmpreendimento
              coordenadas={coordenadas}
              onCoordenadasChange={setCoordenadas}
              onFileChange={handleSelectFileEnquadramento}
              enderecoMapa={`${endereco.logradouro}${endereco.numero ? `, ${endereco.numero}` : ""}${endereco.bairro ? ` - ${endereco.bairro}` : ""}${endereco.municipio ? `, ${endereco.municipio}` : ""}${endereco.uf ? `/${endereco.uf}` : ""}`.trim()}
              carregandoCoordenadas={buscandoCoordenadas}
            />

            <DadosTecnicosEmpreendimento
              dadosTecnicos={dadosTecnicos}
              onDadosTecnicosChange={handleDadosTecnicosChange}
            />

            <TaxasEPrazos
              taxasEntidade={taxasEntidade}
              prazosEntidade={prazosEntidade}
              tipo={tipo}
              municipio={endereco.municipio}
              formatarPrazo={formatarPrazo}
              porte={porteAtual}
              tipoLicenciamento={tipo === 1 ? tipoLicenciamento : undefined}
            />

            <div className="flex justify-end gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={loading}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={loading || enquadramento.carregando || isEnquadramentoInvalido}
                className="min-w-32"
              >
                {loading || enquadramento.carregando ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    {enquadramento.carregando ? "Verificando..." : "Criando..."}
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    Criar Solicitação
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>

      <Dialog open={loading} onOpenChange={() => {}}>
        <DialogContent
          className="sm:max-w-2xl p-0 overflow-hidden border-amber-200"
          showCloseButton={false}
          onPointerDownOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-5">
            <DialogHeader className="space-y-3">
              <div className="flex items-center justify-center gap-3">
                <div className="rounded-full bg-amber-100 p-3">
                  <AlertTriangle className="h-8 w-8 text-amber-600" />
                </div>
                <DialogTitle className="text-xl sm:text-2xl text-amber-900">
                  Aguarde — envio em andamento
                </DialogTitle>
              </div>
              <DialogDescription className="text-base text-amber-800 text-center max-w-xl mx-auto">
                {etapaEnvio === "enviando_documentos" ? (
                  <>
                    Estamos enviando todos os documentos para o servidor.
                    <strong className="block mt-2 font-semibold">
                      Não feche nem atualize esta página até que o envio seja concluído.
                    </strong>
                  </>
                ) : (
                  <>
                    Sua solicitação está sendo processada.
                    {totalDocumentosEnvio > 0 && (
                      <span className="block mt-2">
                        Em seguida, {totalDocumentosEnvio} documento{totalDocumentosEnvio > 1 ? "s" : ""} será{totalDocumentosEnvio > 1 ? "ão" : ""} enviado{totalDocumentosEnvio > 1 ? "s" : ""} ao servidor.
                      </span>
                    )}
                    <strong className="block mt-2 font-semibold">
                      Aguarde até que todos os dados cheguem ao sistema.
                    </strong>
                  </>
                )}
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="px-6 py-10 flex flex-col items-center gap-8">
            <div className="relative flex items-center justify-center">
              <div className="absolute h-28 w-28 rounded-full border-4 border-blue-100 animate-ping opacity-40" />
              <div className="absolute h-24 w-24 rounded-full border-4 border-blue-200 animate-pulse" />
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-blue-600 shadow-lg">
                {etapaEnvio === "enviando_documentos" ? (
                  <Upload className="h-9 w-9 text-white animate-bounce" />
                ) : (
                  <Loader2 className="h-10 w-10 text-white animate-spin" />
                )}
              </div>
            </div>

            <div className="text-center space-y-3 w-full max-w-md">
              <p className="text-lg font-medium text-gray-800">
                {etapaEnvio === "enviando_documentos"
                  ? "Enviando documentos..."
                  : "Criando solicitação..."}
              </p>
              <div className="flex justify-center gap-2 py-1">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-600 animate-bounce [animation-delay:-0.3s]" />
                <span className="h-2.5 w-2.5 rounded-full bg-blue-600 animate-bounce [animation-delay:-0.15s]" />
                <span className="h-2.5 w-2.5 rounded-full bg-blue-600 animate-bounce" />
              </div>
              <p className="text-sm text-gray-500">
                {etapaEnvio === "enviando_documentos"
                  ? `Aguarde enquanto ${totalDocumentosEnvio} arquivo${totalDocumentosEnvio > 1 ? "s" : ""} é${totalDocumentosEnvio > 1 ? "são" : ""} recebido${totalDocumentosEnvio > 1 ? "s" : ""} pelo sistema.`
                  : "Validando e registrando os dados da solicitação."}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}