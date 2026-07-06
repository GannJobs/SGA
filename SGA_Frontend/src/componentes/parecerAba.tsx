"use client";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import TipTapEditor from "@/componentes/TipTapEditor";
import { FileText, PlusCircle, Save, X, Calendar } from 'lucide-react';
import { ParecerService, ICreateParecer, TipoProcessoParecer, normalizeParecerFromApi } from "@/services/ParecerService";
import { toast } from "react-toastify";
import { api } from "@/services/Api";
import { useLayout } from "@/componentes/ClientLayout";
import { AuthService } from "@/services/AuthService";

interface ParecerAbaProps {
  processoId: string;
  tipo:
  | 'licenciamento'
  | TipoProcessoParecer;
  readOnly?: boolean;
}

const TIPO_PROCESSO_MAP: Record<string, TipoProcessoParecer> = {
  licenciamento: 1
};

const resolveTipoProcesso = (tipo: ParecerAbaProps['tipo']): TipoProcessoParecer => {
  if (typeof tipo === 'number' && [1, 2, 3, 4, 5, 6, 7].includes(tipo)) {
    return tipo as TipoProcessoParecer;
  }
  return TIPO_PROCESSO_MAP[String(tipo ?? 'licenciamento')] ?? 1;
};

const dicionarioPorte = {
  "Pequeno": "P",
  "Médio": "M",
  "Grande": "G"
};

interface IResultadoVerificacaoCoautoresItem {
  cpf: string;
  valido: boolean;
  motivo: string | null;
  nome?: string;
}

interface IResultadoVerificacaoCoautores {
  resultado: IResultadoVerificacaoCoautoresItem[];
  todos_validos: boolean;
}

const converterDataBRParaDate = (dataBR: string): Date | null => {
  if (!dataBR) return null;

  const partes = dataBR.split('/');
  if (partes.length !== 3) return null;
  const [dia, mes, ano] = partes;
  return new Date(Number(ano), Number(mes) - 1, Number(dia));
};

const converterDateParaBR = (data: Date | string): string => {
  if (!data) return '';
  const dataObj = typeof data === 'string' ? converterDataBRParaDate(data) || new Date(data) : data;
  if (!dataObj || isNaN(dataObj.getTime())) return '';
  const dia = String(dataObj.getDate()).padStart(2, '0');
  const mes = String(dataObj.getMonth() + 1).padStart(2, '0');
  const ano = dataObj.getFullYear();
  return `${dia}/${mes}/${ano}`;
};

const converterBRParaISO = (dataBR: string): string => {
  if (!dataBR) return '';
  const date = converterDataBRParaDate(dataBR);
  if (!date || isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
};

const converterISOParaBR = (dataISO: string): string => {
  if (!dataISO) return '';

  if (dataISO.includes('/')) return dataISO;

  const date = new Date(dataISO);
  if (isNaN(date.getTime())) return '';
  return converterDateParaBR(date);
};

const formatarCpf = (cpf: string): string => {
  if (!cpf) return '';
  const apenasDigitos = cpf.replace(/\D/g, '');
  if (apenasDigitos.length !== 11) return cpf;
  return `${apenasDigitos.slice(0, 3)}.${apenasDigitos.slice(3, 6)}.${apenasDigitos.slice(6, 9)}-${apenasDigitos.slice(9)}`;
};

const normalizarDigitos = (valor: unknown): string => String(valor ?? '').replace(/\D/g, '');

const extrairIdsNumericos = (...valores: unknown[]): number[] => {
  const ids = valores
    .map((valor) => Number(valor))
    .filter((id) => Number.isFinite(id) && id > 0);
  return Array.from(new Set(ids));
};

const extrairParecerPersistido = (resultado: unknown): any | null => {
  if (!resultado || typeof resultado !== 'object') {
    return null;
  }

  const objeto = resultado as Record<string, unknown>;
  const parecer = objeto.Parecer ?? objeto.parecer ?? resultado;
  if (!parecer || typeof parecer !== 'object') {
    return null;
  }

  return normalizeParecerFromApi(parecer);
};

const formatarMensagemErroApi = (raw: unknown): string => {
  if (!raw) return 'Erro ao salvar o parecer. Tente novamente.';
  const text = typeof raw === 'string'
    ? raw
    : (raw as any)?.Mensagem || (raw as any)?.message || (raw as any)?.detail || JSON.stringify(raw);

  if (!text) return 'Erro ao salvar o parecer. Tente novamente.';

  const mAttr = text.match(/has no attribute\s+'(\w+)'/i) || text.match(/attribute\s+`(\w+)`/i);
  if (mAttr && mAttr[1]) {
    const campo = mAttr[1];
    return `Erro no servidor ao processar coautoria: campo '${campo}' ausente no registro (contate o suporte).`;
  }

  if (/cpf/i.test(text) || /autores/i.test(text) || /coautor/i.test(text)) {

    const matches = Array.from((text as string).matchAll(/(\d{3}\.\d{3}\.\d{3}-\d{2}|\d{11})/g) as Iterable<RegExpMatchArray>);
    const cpfs = matches.map((m: RegExpMatchArray) => m[0]);
    if (cpfs.length > 0) {
      return `Alguns CPFs não puderam ser registrados: ${cpfs.join(', ')}.`;
    }
    return 'Erro ao registrar coautores. Verifique os CPFs e tente novamente.';
  }

  const firstLine = String(text).split('\n').map((l) => l.trim()).filter(Boolean)[0];
  if (firstLine && firstLine.length < 300) return firstLine;

  return 'Erro ao salvar o parecer. Verifique os dados e tente novamente.';
};

export default function ParecerAba({ processoId, tipo, readOnly = false }: ParecerAbaProps) {
  const { userRole } = useLayout();
  const isTecnico = userRole === "2";
  const idProcesso = String(processoId ?? '').trim();
  const idProcessoValido = idProcesso !== '' && idProcesso !== 'undefined' && idProcesso !== 'null';
  const tipoProcessoQuery = resolveTipoProcesso(tipo);

  if (!isTecnico) {
    return null;
  }

  const [parecerData, setParecerData] = useState<any | null>(null);
  const [pareceresLista, setPareceresLista] = useState<any[]>([]);
  const [parecerSelecionadoIndex, setParecerSelecionadoIndex] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [fasesEmpreendimento, setFasesEmpreendimento] = useState<string[]>([]);
  const [fasesPorParecer, setFasesPorParecer] = useState<Record<number, string[]>>({});
  const [formData, setFormData] = useState<Partial<ICreateParecer>>({
    observacoes: '',
    parecer_final: '',
    data: new Date().toISOString().split('T')[0],
    taxa_ocupacao: '',
    enquadramento: {
      porte: '',
      atividade_id: 0,
      area_ampliada: '',
      area_total: '',
      area_construida: '',
      area_sistema_tratamento: '',
      numero_lotes: 0,
      coordenadas: { latitude: 0, longitude: 0 },
      descricao_detalhada: ''
    }
  });
  const [submitError, setSubmitError] = useState("");
  const parecerService = new ParecerService();
  const autoSaveEmAndamentoRef = useRef(false);
  const ultimoSnapshotSalvoRef = useRef<string>("");
  const persistirParecerRef = useRef<null | ((args: { finalizado: boolean; silencioso?: boolean }) => Promise<unknown>)>(null);
  const parecerAnteriorAoNovoRef = useRef<{
    parecerData: any | null;
    parecerSelecionadoIndex: number;
    formData: Partial<ICreateParecer>;
    fasesEmpreendimento: string[];
    coautoriaAtiva: boolean;
    cpfsCoautores: string;
    coordenadas: { lat: number; lng: number };
    submitError: string;
  } | null>(null);

  const [enquadramentoData, setEnquadramentoData] = useState<any[]>([]);

  const [coautoriaAtiva, setCoautoriaAtiva] = useState(false);

  const [cpfsCoautores, setCpfsCoautores] = useState<string>("");
  const [verificandoCoautores, setVerificandoCoautores] = useState(false);
  const [resultadoVerificacaoCoautores, setResultadoVerificacaoCoautores] = useState<IResultadoVerificacaoCoautores | null>(null);
  const [erroVerificacaoCoautores, setErroVerificacaoCoautores] = useState<string>("");
  const [usuarioAtualCpf, setUsuarioAtualCpf] = useState<string>('');
  const [usuarioAtualIds, setUsuarioAtualIds] = useState<number[]>([]);

  const [coordenadas, setCoordenadas] = useState<{ lat: number; lng: number }>({
    lat: -23.5505,
    lng: -46.6333
  });
  const parecerFinalizado = Boolean(parecerData?.finalizado);
  const autorCpf = normalizarDigitos((parecerData as any)?.autor?.cpf);
  const coautores = Array.isArray((parecerData as any)?.coautores) ? (parecerData as any).coautores : [];
  const autorIds = extrairIdsNumericos(
    (parecerData as any)?.autor,
    (parecerData as any)?.autor_id,
    (parecerData as any)?.autor?.id,
    (parecerData as any)?.autor?.usuario_sistema?.id,
    (parecerData as any)?.autor?.usuario?.id
  );
  const isAutor = (
    (Boolean(usuarioAtualCpf) && Boolean(autorCpf) && usuarioAtualCpf === autorCpf) ||
    (usuarioAtualIds.length > 0 && autorIds.some((id) => usuarioAtualIds.includes(id)))
  );
  const isCoautor = coautores.some((coautor: any) => {
    const cpfCoautor = normalizarDigitos(coautor?.autor?.cpf);
    const idsCoautor = extrairIdsNumericos(
      coautor?.autor,
      coautor?.autor_id,
      coautor?.autor?.id,
      coautor?.autor?.usuario_sistema?.id,
      coautor?.autor?.usuario?.id
    );

    if (Boolean(usuarioAtualCpf) && Boolean(cpfCoautor) && usuarioAtualCpf === cpfCoautor) {
      return true;
    }

    if (usuarioAtualIds.length > 0 && idsCoautor.some((id) => usuarioAtualIds.includes(id))) {
      return true;
    }

    return false;
  });
  const podeGerenciarParecerSelecionado = Boolean(parecerData?.id) && !readOnly && !parecerFinalizado && (isAutor || isCoautor);
  const podeEditarParecer = podeGerenciarParecerSelecionado;

  useEffect(() => {
    const carregarUsuarioAtual = async () => {
      try {
        const authService = new AuthService();
        const me = await authService.getMe();
        const cpf = normalizarDigitos(me?.usuario?.cpf);
        const ids = extrairIdsNumericos(
          me?.usuario?.id,
          me?.usuario?.usuario_sistema?.id,
          me?.id,
          me?.user?.id
        );

        setUsuarioAtualCpf(cpf);
        setUsuarioAtualIds(ids);
      } catch {
        setUsuarioAtualCpf('');
        setUsuarioAtualIds([]);
      }
    };

    void carregarUsuarioAtual();
  }, []);

  useEffect(() => {
    carregarEnquadramentoOptions();
    carregarParecer();
  }, [processoId, tipo]);

  const carregarEnquadramentoOptions = async () => {
    try {
      const response = await api.get('/api/fluxo/licenciamentos/enquadramentos');
      setEnquadramentoData(response.data as any[]);
    } catch (error) {
      console.error('Erro ao carregar dados de enquadramento:', error);
      toast.error("Falha ao carregar opções de enquadramento.");
    }
  };

  const carregarParecer = async () => {
    if (!idProcessoValido) {
      setPareceresLista([]);
      setParecerData(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const response = await parecerService.getParecer(idProcesso, tipoProcessoQuery);
      const lista: any[] = Array.isArray(response) ? response : response ? [response] : [];

      if (lista.length > 0) {
        setPareceresLista(lista);
        const pareceresOrdenados = [...lista].sort((a, b) => {
          const dataA = converterDataBRParaDate(a.data);
          const dataB = converterDataBRParaDate(b.data);
          if (!dataA || !dataB) return 0;
          return dataB.getTime() - dataA.getTime();
        });
        setParecerSelecionadoIndex(0);
        const parecerSelecionado = pareceresOrdenados[0];
        setParecerData(parecerSelecionado);
        setEditando(false);
        const fasesSelecionadas = Array.isArray((parecerSelecionado as any).fase_empreendimento)
          ? (parecerSelecionado as any).fase_empreendimento
          : [];

        if (parecerSelecionado.id) {
          setFasesEmpreendimento(fasesSelecionadas);
          setFasesPorParecer(prev => ({ ...prev, [parecerSelecionado.id]: fasesSelecionadas }));
        } else {
          setFasesEmpreendimento([]);
        }

        const coautores = parecerSelecionado?.coautores || [];
        setCoautoriaAtiva(coautores.length > 0);
        setCpfsCoautores(
          coautores
            .map((c: any) => c?.autor?.cpf)
            .filter(Boolean)
            .join(", ")
        );

        if (parecerSelecionado && parecerSelecionado.id) {
          const dataISO = parecerSelecionado.data
            ? (parecerSelecionado.data.includes('/')
              ? converterBRParaISO(parecerSelecionado.data)
              : converterISOParaBR(parecerSelecionado.data) ? parecerSelecionado.data : new Date().toISOString().split('T')[0])
            : new Date().toISOString().split('T')[0];

          setFormData({
            observacoes: parecerSelecionado.observacoes || '',
            parecer_final: parecerSelecionado.parecer_final || '',
            data: dataISO,
            taxa_ocupacao: parecerSelecionado.taxa_ocupacao || '',
            enquadramento: {
              porte: parecerSelecionado.enquadramento?.porte || '',
              atividade_id: Number(parecerSelecionado.enquadramento?.atividade_id) || 0,
              area_ampliada: parecerSelecionado.enquadramento?.area_ampliada || '',
              area_total: parecerSelecionado.enquadramento?.area_total || '',
              area_construida: parecerSelecionado.enquadramento?.area_construida || '',
              area_sistema_tratamento: parecerSelecionado.enquadramento?.area_sistema_tratamento || '',
              numero_lotes: parecerSelecionado.enquadramento?.numero_lotes || 0,
              coordenadas: parecerSelecionado.enquadramento?.coordenadas || { latitude: 0, longitude: 0 },
              descricao_detalhada: parecerSelecionado.enquadramento?.descricao_detalhada || ''
            }
          });

          if (parecerSelecionado.enquadramento?.coordenadas?.latitude !== 0 && parecerSelecionado.enquadramento?.coordenadas?.latitude) {
            setCoordenadas({
              lat: parecerSelecionado.enquadramento.coordenadas.latitude,
              lng: parecerSelecionado.enquadramento.coordenadas.longitude
            });
          }

          ultimoSnapshotSalvoRef.current = JSON.stringify({
            observacoes: parecerSelecionado.observacoes || '',
            parecer_final: parecerSelecionado.parecer_final || '',
            fasesEmpreendimento: fasesSelecionadas,
            finalizado: Boolean(parecerSelecionado.finalizado),
          });
        }
      } else {
        setPareceresLista([]);
        setParecerData(null);
        setEditando(false);
        setCoautoriaAtiva(false);
        setCpfsCoautores("");
        setFormData({
          observacoes: '',
          parecer_final: '',
          data: new Date().toISOString().split('T')[0],
          taxa_ocupacao: '',
          enquadramento: {
            porte: '',
            atividade_id: 0,
            area_ampliada: '',
            area_total: '',
            area_construida: '',
            area_sistema_tratamento: '',
            numero_lotes: 0,
            coordenadas: { latitude: 0, longitude: 0 },
            descricao_detalhada: ''
          }
        });
        ultimoSnapshotSalvoRef.current = "";
      }
    } catch (error) {
      console.error('Erro ao carregar parecer:', error);

      setPareceresLista([]);
      setParecerData(null);
      setEditando(false);
      setCoautoriaAtiva(false);
      setCpfsCoautores("");
      setFormData({
        observacoes: '',
        parecer_final: '',
        data: new Date().toISOString().split('T')[0],
        taxa_ocupacao: '',
        enquadramento: {
          porte: '',
          atividade_id: 0,
          area_ampliada: '',
          area_total: '',
          area_construida: '',
          area_sistema_tratamento: '',
          numero_lotes: 0,
          coordenadas: { latitude: 0, longitude: 0 },
          descricao_detalhada: ''
        }
      });
    } finally {
      ultimoSnapshotSalvoRef.current = "";
      setLoading(false);
    }
  };

  const construirSnapshotParecer = () => JSON.stringify({
    observacoes: formData.observacoes || '',
    parecer_final: formData.parecer_final || '',
    fasesEmpreendimento: [...fasesEmpreendimento].sort(),
    finalizado: false,
  });

  const aplicarParecerPersistido = (resultado: unknown, manterEdicao = false) => {
    const parecerPersistido = extrairParecerPersistido(resultado);
    if (!parecerPersistido) {
      return null;
    }

    const fasesPersistidas = Array.isArray(parecerPersistido.fase_empreendimento)
      ? parecerPersistido.fase_empreendimento
      : [];

    setParecerData(parecerPersistido);
    setPareceresLista((prev) => {
      const semAtual = prev.filter((item) => item?.id !== parecerPersistido.id);
      return [parecerPersistido, ...semAtual];
    });
    setParecerSelecionadoIndex(0);
    setFasesEmpreendimento(fasesPersistidas);
    if (parecerPersistido.id) {
      setFasesPorParecer((prev) => ({ ...prev, [parecerPersistido.id]: fasesPersistidas }));
    }
    setCoautoriaAtiva((parecerPersistido.coautores || []).length > 0);
    setCpfsCoautores(
      (parecerPersistido.coautores || [])
        .map((c: any) => c?.autor?.cpf)
        .filter(Boolean)
        .join(", ")
    );
    setFormData({
      observacoes: parecerPersistido.observacoes || '',
      parecer_final: parecerPersistido.parecer_final || '',
      data: parecerPersistido.data || new Date().toISOString().split('T')[0],
      taxa_ocupacao: parecerPersistido.taxa_ocupacao || '',
      enquadramento: {
        porte: parecerPersistido.enquadramento?.porte || '',
        atividade_id: Number(parecerPersistido.enquadramento?.atividade_id) || 0,
        area_ampliada: parecerPersistido.enquadramento?.area_ampliada || '',
        area_total: parecerPersistido.enquadramento?.area_total || '',
        area_construida: parecerPersistido.enquadramento?.area_construida || '',
        area_sistema_tratamento: parecerPersistido.enquadramento?.area_sistema_tratamento || '',
        numero_lotes: parecerPersistido.enquadramento?.numero_lotes || 0,
        coordenadas: parecerPersistido.enquadramento?.coordenadas || { latitude: 0, longitude: 0 },
        descricao_detalhada: parecerPersistido.enquadramento?.descricao_detalhada || ''
      }
    });

    if (parecerPersistido.enquadramento?.coordenadas?.latitude) {
      setCoordenadas({
        lat: parecerPersistido.enquadramento.coordenadas.latitude,
        lng: parecerPersistido.enquadramento.coordenadas.longitude
      });
    }

    ultimoSnapshotSalvoRef.current = JSON.stringify({
      observacoes: parecerPersistido.observacoes || '',
      parecer_final: parecerPersistido.parecer_final || '',
      fasesEmpreendimento: [...fasesPersistidas].sort(),
      finalizado: Boolean(parecerPersistido.finalizado),
    });

    if (!manterEdicao || parecerPersistido.finalizado) {
      setEditando(false);
    }

    return parecerPersistido;
  };

  const persistirParecer = async ({ finalizado, silencioso }: { finalizado: boolean; silencioso?: boolean }) => {
    if (!idProcessoValido) {
      if (!silencioso) {
        toast.error('Processo inválido para salvar parecer');
      }
      return null;
    }

    const snapshotAtual = construirSnapshotParecer();
    if (!finalizado && snapshotAtual === ultimoSnapshotSalvoRef.current) {
      return null;
    }

    if (parecerData?.id && !podeGerenciarParecerSelecionado) {
      if (!silencioso) {
        const mensagem = 'Você só pode editar/finalizar pareceres em que é autor ou coautor.';
        setSubmitError(mensagem);
        toast.error(mensagem);
      }
      return null;
    }

    if (autoSaveEmAndamentoRef.current) {
      return null;
    }

    const temConteudo = Boolean(
      (formData.observacoes && formData.observacoes.trim()) ||
      (formData.parecer_final && formData.parecer_final.trim()) ||
      (fasesEmpreendimento && fasesEmpreendimento.length > 0)
    );

    if (!finalizado && !temConteudo && !parecerData?.id) {
      return null;
    }

    if (finalizado && (!formData.observacoes || !formData.observacoes.trim() || !formData.parecer_final || !formData.parecer_final.trim())) {
      const mensagem = 'Observações e Parecer Final são campos obrigatórios para finalizar.';
      if (!silencioso) {
        setSubmitError(mensagem);
        toast.error(mensagem);
      }
      return null;
    }

    autoSaveEmAndamentoRef.current = true;
    if (!silencioso) {
      setEnviando(true);
    }
    try {
      const cpfsList = cpfsCoautores
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)
        .map((cpf) => cpf.replace(/\D/g, ''))
        .filter(Boolean);

      const isCriando = !parecerData?.id || Boolean(parecerAnteriorAoNovoRef.current);
      const payload: ICreateParecer = {
        id_processo: idProcesso,
        tipo: tipoProcessoQuery,
        observacoes: formData.observacoes || '',
        parecer_final: formData.parecer_final || '',
        fase_empreendimento: fasesEmpreendimento,
        finalizado,
        ...(coautoriaAtiva && cpfsList.length > 0 ? { coautoria: true, autores: cpfsList } : {}),
      };

      let resultado: unknown = null;
      if (isCriando) {
        resultado = await parecerService.createParecer(payload, { silencioso });
      } else if (parecerData?.id) {
        resultado = await parecerService.updateParecer(parecerData.id, payload, { silencioso });
      }

      if (resultado) {
        parecerAnteriorAoNovoRef.current = null;
        const parecerPersistido = aplicarParecerPersistido(resultado, !finalizado);
        if (!finalizado && !silencioso) {
          setSubmitError('');
        }

        if (coautoriaAtiva && cpfsList.length > 0) {
          const persistidosCpfs: string[] = (parecerPersistido?.coautores || [])
            .map((c: any) => c?.autor?.cpf)
            .filter(Boolean)
            .map((cpf: string) => cpf.replace(/\D/g, ''));

          const esperados = cpfsList.map((c) => c.replace(/\D/g, ''));
          const faltantes = esperados.filter((e) => !persistidosCpfs.includes(e));

          if (faltantes.length > 0 && !silencioso) {
            const mensagem = `Erro ao registrar coautores: CPF(s) ${faltantes.join(', ')} não foram adicionados.`;
            setSubmitError(mensagem);
            toast.error(mensagem);
          }
        }

        return resultado;
      }

      return resultado;
    } catch (error) {
      console.error('Erro ao salvar parecer:', error);
      const raw = (error as any).response?.data || (error as any).message || error;
      const mensagem = formatarMensagemErroApi(raw);
      if (!silencioso) {
        setSubmitError(mensagem);
        toast.error(mensagem);
      }
      return null;
    } finally {
      autoSaveEmAndamentoRef.current = false;
      if (!silencioso) {
        setEnviando(false);
      }
    }
  };

  const iniciarNovoParecer = () => {
    parecerAnteriorAoNovoRef.current = {
      parecerData,
      parecerSelecionadoIndex,
      formData: {
        ...formData,
        enquadramento: formData.enquadramento ? { ...formData.enquadramento } : undefined,
      },
      fasesEmpreendimento: [...fasesEmpreendimento],
      coautoriaAtiva,
      cpfsCoautores,
      coordenadas: { ...coordenadas },
      submitError,
    };

    setParecerData(null);
    setEditando(true);
    setCoautoriaAtiva(false);
    setCpfsCoautores("");
    setFormData({
      observacoes: '',
      parecer_final: '',
      data: new Date().toISOString().split('T')[0],
      taxa_ocupacao: '',
      enquadramento: {
        porte: '',
        atividade_id: 0,
        area_ampliada: '',
        area_total: '',
        area_construida: '',
        area_sistema_tratamento: '',
        numero_lotes: 0,
        coordenadas: { latitude: 0, longitude: 0 },
        descricao_detalhada: ''
      }
    });
    setCoordenadas({
      lat: -23.5505,
      lng: -46.6333
    });
    setFasesEmpreendimento([]);
    setSubmitError('');
    ultimoSnapshotSalvoRef.current = "";
  };

  const iniciarEdicaoParecerAtual = () => {
    if (!podeGerenciarParecerSelecionado) {
      const mensagem = 'Você só pode editar/finalizar pareceres em que é autor ou coautor.';
      setSubmitError(mensagem);
      toast.error(mensagem);
      return;
    }

    setSubmitError('');
    setEditando(true);
  };

  const cancelarEdicao = () => {
    setEditando(false);
    setSubmitError('');
    if (parecerAnteriorAoNovoRef.current) {
      const anterior = parecerAnteriorAoNovoRef.current;
      parecerAnteriorAoNovoRef.current = null;

      setParecerData(anterior.parecerData);
      setParecerSelecionadoIndex(anterior.parecerSelecionadoIndex);
      setFormData(anterior.formData);
      setFasesEmpreendimento(anterior.fasesEmpreendimento);
      setCoautoriaAtiva(anterior.coautoriaAtiva);
      setCpfsCoautores(anterior.cpfsCoautores);
      setCoordenadas(anterior.coordenadas);
      setSubmitError(anterior.submitError);
      return;
    }

    if (parecerData) carregarParecer();
  };

  const selecionarParecer = (index: number) => {

    const pareceresOrdenados = [...pareceresLista].sort((a, b) => {
      const dataA = converterDataBRParaDate(a.data);
      const dataB = converterDataBRParaDate(b.data);
      if (!dataA || !dataB) return 0;
      return dataB.getTime() - dataA.getTime();
    });

    if (index >= 0 && index < pareceresOrdenados.length) {
      setParecerSelecionadoIndex(index);
      const parecerSelecionado = pareceresOrdenados[index];
      setParecerData(parecerSelecionado);

      if (parecerSelecionado.id) {
        const fasesSelecionadas = Array.isArray((parecerSelecionado as any).fase_empreendimento)
          ? (parecerSelecionado as any).fase_empreendimento
          : [];

        setFasesEmpreendimento(fasesSelecionadas);
        setFasesPorParecer(prev => ({ ...prev, [parecerSelecionado.id]: fasesSelecionadas }));
      } else {
        setFasesEmpreendimento([]);
      }

      const coautores = parecerSelecionado?.coautores || [];
      setCoautoriaAtiva(coautores.length > 0);
      setCpfsCoautores(
        coautores
          .map((c: any) => c?.autor?.cpf)
          .filter(Boolean)
          .join(", ")
      );

      if (parecerSelecionado && parecerSelecionado.id) {

        const dataISO = parecerSelecionado.data
          ? (parecerSelecionado.data.includes('/')
            ? converterBRParaISO(parecerSelecionado.data)
            : converterISOParaBR(parecerSelecionado.data) ? parecerSelecionado.data : new Date().toISOString().split('T')[0])
          : new Date().toISOString().split('T')[0];

        setFormData({
          observacoes: parecerSelecionado.observacoes || '',
          parecer_final: parecerSelecionado.parecer_final || '',
          data: dataISO,
          taxa_ocupacao: parecerSelecionado.taxa_ocupacao || '',
          enquadramento: {
            porte: parecerSelecionado.enquadramento?.porte || '',
            atividade_id: Number(parecerSelecionado.enquadramento?.atividade_id) || 0,
            area_ampliada: parecerSelecionado.enquadramento?.area_ampliada || '',
            area_total: parecerSelecionado.enquadramento?.area_total || '',
            area_construida: parecerSelecionado.enquadramento?.area_construida || '',
            area_sistema_tratamento: parecerSelecionado.enquadramento?.area_sistema_tratamento || '',
            numero_lotes: parecerSelecionado.enquadramento?.numero_lotes || 0,
            coordenadas: parecerSelecionado.enquadramento?.coordenadas || { latitude: 0, longitude: 0 },
            descricao_detalhada: parecerSelecionado.enquadramento?.descricao_detalhada || ''
          }
        });

        if (parecerSelecionado.enquadramento?.coordenadas?.latitude !== 0 && parecerSelecionado.enquadramento?.coordenadas?.latitude) {
          setCoordenadas({
            lat: parecerSelecionado.enquadramento.coordenadas.latitude,
            lng: parecerSelecionado.enquadramento.coordenadas.longitude
          });
        }
      }
    }
  };

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSalvarRascunho = async () => {
    setSubmitError('');

    const temConteudoLocal = Boolean(
      (formData.observacoes && formData.observacoes.trim()) ||
      (formData.parecer_final && formData.parecer_final.trim()) ||
      (fasesEmpreendimento && fasesEmpreendimento.length > 0) ||
      (coautoriaAtiva && cpfsCoautores && cpfsCoautores.trim())
    );

    if (!temConteudoLocal && !ultimoSnapshotSalvoRef.current) {
      const mensagem = 'Nenhuma alteração detectada para salvar como rascunho.';
      setSubmitError(mensagem);
      toast.error(mensagem);
      return;
    }

    const resultado = await persistirParecer({ finalizado: false });
    if (resultado) {
      setEditando(false);
      return;
    }

  };

  const handleFinalizarParecer = async () => {
    setSubmitError('');
    const resultado = await persistirParecer({ finalizado: true });

    if (resultado) {
      setEditando(false);
      return;
    }

    if (!formData.observacoes || !formData.observacoes.trim() || !formData.parecer_final || !formData.parecer_final.trim()) {
      const mensagem = 'Observações e Parecer Final são campos obrigatórios para finalizar.';
      setSubmitError(mensagem);
      toast.error(mensagem);
    }
  };

  useEffect(() => {
    persistirParecerRef.current = persistirParecer;
  });

  useEffect(() => {
    if (!editando || readOnly || parecerFinalizado || !idProcessoValido || (Boolean(parecerData?.id) && !podeGerenciarParecerSelecionado)) {
      return;
    }

    const timer = window.setInterval(() => {
      void persistirParecerRef.current?.({ finalizado: false, silencioso: true });
    }, 60000);

    return () => window.clearInterval(timer);
  }, [editando, readOnly, parecerFinalizado, idProcessoValido, parecerData?.id, podeGerenciarParecerSelecionado]);

  const inputStyle = "w-full rounded border-gray-300 bg-white py-2 pl-3 pr-10 text-gray-900 shadow-sm transition duration-150 ease-in-out hover:border-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50";

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-200 rounded w-1/4"></div>
            <div className="space-y-2">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            </div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Parecer Técnico
              </CardTitle>
              {parecerData && (
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${parecerFinalizado ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                  {parecerFinalizado ? 'Finalizado' : 'Rascunho'}
                </span>
              )}
            </div>
            <CardDescription>
              {parecerData
                ? `Parecer emitido em ${parecerData.data?.includes('/') ? parecerData.data : converterDateParaBR(new Date(parecerData.data))}`
                : 'Emissão de parecer técnico para autorização ambiental'
              }
            </CardDescription>
            {parecerData && !readOnly && !parecerFinalizado && !podeGerenciarParecerSelecionado && (
              <p className="text-xs text-amber-700 mt-1">
                Edição/finalização permitidas apenas para autor ou coautor do parecer.
              </p>
            )}
          </div>

          {!readOnly && (editando ? (
            <div className="flex gap-2">
              <Button onClick={cancelarEdicao} variant="outline" size="sm" disabled={enviando}>
                <X className="h-4 w-4 mr-2" />
                Cancelar
              </Button>
              <Button onClick={handleSalvarRascunho} variant="outline" size="sm" disabled={enviando}>
                <Save className="h-4 w-4 mr-2" />
                {enviando ? 'Salvando...' : 'Salvar rascunho'}
              </Button>
              <Button onClick={handleFinalizarParecer} size="sm" disabled={enviando}>
                <Save className="h-4 w-4 mr-2" />
                {enviando ? 'Finalizando...' : 'Finalizar parecer'}
              </Button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button onClick={iniciarNovoParecer} size="sm" disabled={enviando || !idProcessoValido}>
                <PlusCircle className="h-4 w-4 mr-2" />
                Novo Parecer
              </Button>
              {parecerData && podeEditarParecer && (
                <Button onClick={iniciarEdicaoParecerAtual} size="sm">
                  <Save className="h-4 w-4 mr-2" />
                  Continuar edição
                </Button>
              )}
            </div>
          ))}
        </CardHeader>

        {pareceresLista.length > 1 && !editando && (
          <div className="px-6 pb-4 border-b">
            <label className="text-sm font-medium text-gray-700 mb-2 block">
              Selecionar Parecer ({pareceresLista.length} pareceres encontrados)
            </label>
            <select
              value={parecerSelecionadoIndex}
              onChange={(e) => selecionarParecer(Number(e.target.value))}
              className={inputStyle}
            >
              {[...pareceresLista]
                .sort((a, b) => {
                  const dataA = converterDataBRParaDate(a.data);
                  const dataB = converterDataBRParaDate(b.data);
                  if (!dataA || !dataB) return 0;
                  return dataB.getTime() - dataA.getTime();
                })
                .map((parecer, index) => (
                  <option key={parecer.id} value={index}>
                    Parecer #{parecer.id} - {parecer.data?.includes('/') ? parecer.data : converterDateParaBR(new Date(parecer.data))}
                    {parecer.autor?.nome_fantasia || parecer.autor?.usuario_sistema?.first_name
                      ? ` - ${parecer.autor?.nome_fantasia || (parecer.autor?.usuario_sistema?.first_name + ' ' + parecer.autor?.usuario_sistema?.last_name)}`
                      : ''}
                  </option>
                ))}
            </select>
          </div>
        )}

        <CardContent className="space-y-6">
          {editando ? (

            <div className="space-y-6">
              {parecerData ? (

                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-500 flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Data do Parecer
                      </label>
                      <p className="mt-1 text-sm font-semibold text-gray-900">
                        {parecerData.data?.includes('/') ? parecerData.data : converterDateParaBR(new Date(parecerData.data))}
                      </p>
                    </div>
                  </div>

                </div>
              ) : (
                <></>
              )}

              <div className="space-y-2">
                <label className="text-sm font-medium">Fases do Empreendimento</label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {[
                    { value: 'localizacao', label: 'Localização' },
                    { value: 'implantacao', label: 'Implantação' },
                    { value: 'operacao', label: 'Operação' }
                  ].map((fase) => (
                    <label key={fase.value} className="flex items-center space-x-2 text-sm">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                        checked={fasesEmpreendimento.includes(fase.value)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFasesEmpreendimento(prev => [...prev, fase.value]);
                          } else {
                            setFasesEmpreendimento(prev => prev.filter(f => f !== fase.value));
                          }
                        }}
                      />
                      <span>{fase.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {!parecerData && (
                <div className="flex flex-col space-y-2">
                  <label className="flex items-center gap-3 text-sm font-medium text-gray-700">
                    <input
                      type="checkbox"
                      checked={coautoriaAtiva}
                      onChange={(e) => setCoautoriaAtiva(e.target.checked)}
                      disabled={readOnly}
                    />
                    Coautoria (adicionar coautores)
                  </label>

                  {coautoriaAtiva && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-500">CPFs dos coautores</label>
                      <input
                        value={cpfsCoautores}
                        onChange={(e) => setCpfsCoautores(e.target.value)}
                        placeholder="Ex: 123.456.789-00, 111.222.333-44"
                        className={inputStyle}
                        disabled={readOnly}
                      />
                      <p className="text-xs text-gray-500">
                        Separe os CPFs por vírgula. O sistema irá validar existência e assinatura.
                      </p>

                      {verificandoCoautores && (
                        <div className="text-xs text-gray-600 mt-2">Validando coautores...</div>
                      )}

                      {erroVerificacaoCoautores && (
                        <div className="border border-red-200 bg-red-50 rounded-md p-3 mt-2">
                          <p className="text-xs font-semibold text-red-700 mb-1">Erro ao validar coautores</p>
                          <p className="text-xs text-red-800">{erroVerificacaoCoautores}</p>
                        </div>
                      )}

                      {resultadoVerificacaoCoautores && (
                        <div className="border rounded-md bg-gray-50 p-3 mt-2 space-y-3">
                          <div>
                            <p className={`text-xs font-semibold ${resultadoVerificacaoCoautores.todos_validos ? 'text-green-700' : 'text-red-700'}`}>
                              {resultadoVerificacaoCoautores.todos_validos ? "Todos os coautores são válidos." : "Há coautores inválidos."}
                            </p>
                            <p className="text-xs text-gray-600">
                              {resultadoVerificacaoCoautores.resultado.filter((r) => !r.valido).length} inválido(s) de {resultadoVerificacaoCoautores.resultado.length}.
                            </p>
                          </div>

                          <div className="space-y-2">
                            {resultadoVerificacaoCoautores.resultado.map((item) => (
                              <div
                                key={item.cpf}
                                className={`flex items-start justify-between gap-4 rounded-md p-2 border ${item.valido ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"
                                  }`}
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-gray-900">
                                    CPF: {formatarCpf(item.cpf)}
                                  </p>
                                  {item.nome && (
                                    <p className="text-xs text-gray-700 truncate">
                                      {item.nome}
                                    </p>
                                  )}
                                  {!item.valido && item.motivo && (
                                    <p className="text-xs text-red-800 mt-1">
                                      {item.motivo}
                                    </p>
                                  )}
                                  {item.valido && item.motivo === null && (
                                    <p className="text-xs text-green-800 mt-1">Válido</p>
                                  )}
                                </div>
                                <div className="text-xs font-semibold whitespace-nowrap">
                                  {item.valido ? "OK" : "ERRO"}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col space-y-2">
                <label className="text-sm font-medium">Observações</label>
                <div className="border rounded-lg">
                  <TipTapEditor
                    value={formData.observacoes || ''}
                    onChange={(value) => handleInputChange('observacoes', value)}
                    placeholder="Digite suas observações"
                  />
                </div>
              </div>

              <div className="flex flex-col space-y-2">
                <label className="text-sm font-medium">Parecer Final</label>
                <div className="border rounded-lg">
                  <TipTapEditor
                    value={formData.parecer_final || ''}
                    onChange={(value) => handleInputChange('parecer_final', value)}
                    placeholder="Digite o parecer final"
                  />
                </div>
              </div>
            </div>
          ) : parecerData ? (

            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500 flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Data do Parecer
                  </label>
                  <p className="mt-1 text-sm font-semibold text-gray-900">
                    {parecerData.data?.includes('/') ? parecerData.data : converterDateParaBR(new Date(parecerData.data))}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Fases do Empreendimento</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {(() => {
                      const nomesFases = [
                        { label: 'Localização', value: 'localizacao' },
                        { label: 'Implantação', value: 'implantacao' },
                        { label: 'Operação', value: 'operacao' }
                      ];
                      if (fasesEmpreendimento && fasesEmpreendimento.length > 0) {
                        const selecionadas = nomesFases
                          .filter(fase => fasesEmpreendimento.includes(fase.value))
                          .map(fase => fase.label);
                        return selecionadas.length > 0
                          ? selecionadas.join(', ')
                          : <span className="text-gray-400">Não informado</span>;
                      }
                      return <span className="text-gray-400">Não informado</span>;
                    })()}
                  </p>
                </div>
              </div>

              {parecerData?.coautores && parecerData.coautores.length > 0 && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Coautores</label>
                  <div className="mt-2 p-4 bg-gray-50 rounded-lg border space-y-3">
                    {parecerData.coautores.map((c: any) => {
                      const nome =
                        c?.autor?.nome_fantasia ||
                        (c?.autor?.usuario_sistema?.first_name || c?.autor?.usuario_sistema?.last_name
                          ? `${c.autor.usuario_sistema.first_name ?? ''} ${c.autor.usuario_sistema.last_name ?? ''}`.trim()
                          : '') ||
                        c?.autor?.cpf ||
                        'Coautor';

                      return (
                        <div key={c?.id ?? nome} className="flex items-center justify-between gap-4">
                          <div>
                            <p className="text-sm font-semibold text-gray-900">{nome}</p>
                            {c?.autor?.cpf && (
                              <p className="text-xs text-gray-500">CPF: {c.autor.cpf}</p>
                            )}
                          </div>

                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="text-sm font-medium text-gray-500">Observações</label>
                <div className="mt-2 p-4 bg-gray-50 rounded-lg border">
                  {parecerData.observacoes ? (
                    <div
                      className="prose prose-sm max-w-none tiptap-content"
                      dangerouslySetInnerHTML={{ __html: parecerData.observacoes }}
                    />
                  ) : (
                    <p className="text-sm text-gray-700">Nenhuma observação registrada.</p>
                  )}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Parecer Final</label>
                <div className="mt-2 p-4 bg-gray-50 rounded-lg border">
                  {parecerData.parecer_final ? (
                    <div
                      className="prose prose-sm max-w-none tiptap-content"
                      dangerouslySetInnerHTML={{ __html: parecerData.parecer_final }}
                    />
                  ) : (
                    <p className="text-sm text-gray-700">Nenhum parecer final registrado.</p>
                  )}
                </div>
              </div>
            </div>
          ) : (

            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <FileText className="h-12 w-12 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum parecer registrado</h3>
              <p className="text-gray-500 mb-6">Esta autorização ainda não possui um parecer técnico registrado.</p>
              {!readOnly && (
                <></>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
