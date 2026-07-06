
import { api } from '../Api';
import { toast } from 'react-toastify';

type IContestacaoMulta = any;

export interface ICoordenadas {
  latitude: number;
  longitude: number;
}

export interface IAtividade {
  id: string;
  codigo: string;
  classe: {
    id: string;
    nome: string;
  };
  tipologias: Array<{
    id: number;
    nome: string;
  }>;
  unidade: string;
  porte: Array<{
    tamanho: string;
    min: number;
    max?: number;
  }>;
  ppg: string;
  nivel: string;
  grupo: string;
}

export interface ISolicitacao {
  id: number;
  avaliador: string;
  requerente: string;
  entidade: string;
  endereco: {
    id: number;
    estado: {
      id: number;
      nome: string;
    };
    cidade: {
      id: number;
      estado: {
        id: number;
        nome: string;
      };
      nome: string;
    };
    is_deleted: boolean;
    logradouro: string;
    bairro: string;
    numero: string;
    cep: string;
    complemento: string;
  };
  tipo: number;
  descricao: string;
  aprovada: boolean | null;
  coordenadas: {
    latitude?: number;
    longitude?: number;
    lat?: string;
    long?: string;
  };
  paga: boolean;
  created_at: string;
  updated_at: string;
  geobahia?: string | null;
}

export interface IAutorizacao {
  codigo_interno: number;
  avaliador: string | null;
  requerente: string;
  entidade: string;
  memorial_descritivo: string;
  data_prazo: string;
  created_at: string;
  updated_at: string;
  status: string;
  solicitacao: ISolicitacao;
}

export interface ILicenciamentoParecer {
  codigo_interno: number;
  status: string;
  requerente: {
    id: number;
    usuario_sistema: {
      id: number;
      username: string;
      first_name: string;
      last_name: string;
      email: string;
    };
    contato: {
      id: number;
      telefone: string;
      celular: string;
    };
    endereco: {
      id: number;
      estado: {
        id: number;
        nome: string;
      };
      cidade: {
        id: number;
        estado: {
          id: number;
          nome: string;
        };
        nome: string;
      };
      is_deleted: boolean;
      logradouro: string;
      bairro: string;
      numero: string;
      cep: string;
      complemento: string;
    };
    is_deleted: boolean;
    interno: boolean;
    cadastrado: boolean;
    cpf: string | null;
    data_nascimento: string;
    cnpj: string | null;
    nome_fantasia: string | null;
    tipo: string | null;
    comprovante_inscricao_estadual: string | null;
  };
  solicitacao: ISolicitacao;
  atividade: IAtividade;
  entidade: string;
  data_prazo: string;
  created_at: string;
  updated_at: string;
  porte: string;
  area_total: string | null;
  area_construida: string | null;
  area_ampliada: string | null;
  numero_lotes: number | null;
  coordenadas: any | null;
  descricao_detalhada: string;
  classe: string;
}

export interface IDispensa {
  codigo_interno: number;
  avaliador: string | null;
  requerente: string;
  entidade: string;
  memorial_descritivo: string;
  vencimento: string | null;
  created_at: string;
  updated_at: string;
  status: string;
  solicitacao: ISolicitacao;
  assinatura?: string;
  assinatura_entidade?: string | null;
}

export interface IManifestacaoParecer {
  codigo_interno: number | string;
  avaliador: string | null;
  requerente: string;
  entidade: string;
  memorial_descritivo: string;
  data_prazo: string | null;
  created_at: string;
  updated_at: string;
  status: string;
  solicitacao: ISolicitacao;
}

export interface ICertidaoParecer {
  codigo_interno: number | string;
  avaliador: string | null;
  requerente: string;
  entidade: string;
  memorial_descritivo: string;
  vencimento: string | null;
  created_at: string;
  updated_at: string;
  status: string;
  solicitacao: ISolicitacao;
}

export interface ISupressaoParecer {
  codigo_interno: number | string;
  avaliador: string | null;
  requerente: string;
  entidade: string;
  memorial_descritivo: string;
  data_prazo: string | null;
  created_at: string;
  updated_at: string;
  status: string;
  solicitacao: ISolicitacao;
}

export interface IParecer {
  id: number;
  licenciamento: ILicenciamentoParecer | null;
  autor: {
    id: number;
    usuario_sistema: {
      id: number;
      username: string;
      first_name: string;
      last_name: string;
      email: string;
    };
    contato: {
      id: number;
      telefone: string;
      celular: string;
    };
    endereco: {
      id: number;
      estado: {
        id: number;
        nome: string;
      };
      cidade: {
        id: number;
        estado: {
          id: number;
          nome: string;
        };
        nome: string;
      };
      is_deleted: boolean;
      logradouro: string;
      bairro: string;
      numero: string;
      cep: string;
      complemento: string;
    };
    is_deleted: boolean;
    interno: boolean;
    cadastrado: boolean;
    cpf: string | null;
    data_nascimento: string;
    cnpj: string | null;
    nome_fantasia: string | null;
    tiop: string | null;
    comprovante_inscricao_estadual: string | null;
  };
  observacoes: string;
  parecer_final: string | null;
  data: string;
  entidade: string;
}

export interface ICondicionante {
  id: number;
  titulo: string;
  descricao: string;
  tipologia: number;
}

export interface ICondicionanteAplicada {
  id: number;
  condicionante: ICondicionante;
  prazo: number | null;
  licenciamento?: number;
}

export interface IAnexo {
  id: number;
  nome: string;
  arquivo: string;
}

export interface IDocumentacao {
  id: number;
  anexo: IAnexo;
  item: string;
  apensado: boolean;
  solicitacao: number;
}

export interface IChecklistItem {
  id: number;
  pergunta: string;
  opcoes: string[];
  resposta?: string;
}

export interface IChecklist {
  id: number;
  checklist: IChecklistItem[];
  descricao: string;
  nome: string;
  entidade: number;
}

export interface IVistoriaTecnica {
  id: number;
  licenciamento: number;
  autor: number;
  autor_nome: string;
  checklist: IChecklist;
  checklist_preenchido: string;
  observacoes: string;
  contato_relacionado: string;
  data_vistoria: string;
  anexos: any[];
}

export interface IPareceresResponse {
  Pareceres: IParecer[];
}

export interface IPaginatedResponse<T> {
  pagina: number;
  total_pagina: number;
  quantidade_por_pagina: number;
  total_objetos: number;
  objetos: T[];
}

export interface IProcessoListaParecer {
  codigo_interno: number;
  status?: string;
  tipo?: number;
  tipo_nome?: string;
  avaliador?: string | null;
  requerente?: string;
  entidade?: string;
  solicitacao?: ISolicitacao | number | null;
  vencimento?: string | null;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
}

export interface IParecerListaItem {
  id: number;
  tipo: number;
  id_processo: number;
  processo: IProcessoListaParecer;
  entidade?: { id?: number; nome?: string };
  autor?: IParecer["autor"];
  assinatura?: { id: number; nome: string; reference_id: string } | null;
  data: string;
  vencimento?: string | null;
  observacoes?: string;
  parecer_final?: string | null;
  fase_empreendimento?: string[];
  coautores?: unknown[];
}

export interface IGetPareceresParams {
  pagina?: number;
  quantidade_por_pagina?: number;
}

export interface IParecerResponse {
  Parecer: IParecer;
}

export interface IParecerCompletoResponse {
  Parecer: IParecer;
  Condicionantes: ICondicionanteAplicada[];
  "Documentacao analisada": IDocumentacao[];
  "Documentacao Apensada": IDocumentacao[];
  "Vistoria Tecnica"?: IVistoriaTecnica;
}

export class ParecerService {
  private static readonly BASE_PATH = '/api/fluxo/pareceres';

  async getPareceres(params?: IGetPareceresParams): Promise<IPaginatedResponse<IParecer>> {
    try {
      const queryParams = new URLSearchParams();
      if (params?.pagina) {
        queryParams.append("page", params.pagina.toString());
      }
      if (params?.quantidade_por_pagina) {
        queryParams.append("quantidade_por_pagina", params.quantidade_por_pagina.toString());
      }

      const url = `${ParecerService.BASE_PATH}/${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;
      const response = await api.get<IPaginatedResponse<IParecer>>(url);

      return response.data;
    } catch (error: any) {
      console.error('Erro ao buscar pareceres:', error);
      toast.error(error.response?.data?.Mensagem || error.response?.data?.message || "Erro ao buscar pareceres ❌");
      return {
        pagina: 1,
        total_pagina: 1,
        quantidade_por_pagina: 10,
        total_objetos: 0,
        objetos: []
      };
    }
  }

  async getContestacoesListaPareceres(): Promise<IContestacaoMulta[]> {
    try {
      const response = await api.get<{ Contestacoes?: IContestacaoMulta[]; Mensagem?: string }>(
        `${ParecerService.BASE_PATH}/pareceres/`
      );
      return response.data.Contestacoes ?? [];
    } catch (error: any) {
      console.error('Erro ao buscar contestações:', error);
      toast.error(
        error.response?.data?.Mensagem || error.response?.data?.message || 'Erro ao buscar contestações ❌'
      );
      return [];
    }
  }

  async getPareceresList(
    params?: IGetPareceresParams
  ): Promise<IPaginatedResponse<IParecerListaItem | IContestacaoMulta>> {
    try {
      const queryParams = new URLSearchParams();
      if (params?.pagina) {
        queryParams.append("page", params.pagina.toString());
      }
      if (params?.quantidade_por_pagina) {
        queryParams.append("quantidade_por_pagina", params.quantidade_por_pagina.toString());
      }

      const url = `${ParecerService.BASE_PATH}/pareceres/${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;
      const response = await api.get<
        IPaginatedResponse<IParecerListaItem> | { Contestacoes?: IContestacaoMulta[]; Mensagem?: string }
      >(url);

      const data = response.data as
        | IPaginatedResponse<IParecerListaItem>
        | { Contestacoes?: IContestacaoMulta[]; Mensagem?: string };

      if (Array.isArray((data as { Contestacoes?: IContestacaoMulta[] }).Contestacoes)) {
        const todas = (data as { Contestacoes: IContestacaoMulta[] }).Contestacoes;
        const pagina = params?.pagina ?? 1;
        const quantidade_por_pagina = params?.quantidade_por_pagina ?? 10;
        const total_objetos = todas.length;
        const total_pagina = Math.max(1, Math.ceil(total_objetos / quantidade_por_pagina));
        const inicio = (pagina - 1) * quantidade_por_pagina;
        const objetos = todas.slice(inicio, inicio + quantidade_por_pagina);

        return {
          pagina,
          total_pagina,
          quantidade_por_pagina,
          total_objetos,
          objetos,
        };
      }

      return data as IPaginatedResponse<IParecerListaItem>;
    } catch (error: any) {
      console.error('Erro ao buscar pareceres:', error);
      toast.error(error.response?.data?.Mensagem || error.response?.data?.message || "Erro ao buscar pareceres ❌");
      return {
        pagina: 1,
        total_pagina: 1,
        quantidade_por_pagina: 10,
        total_objetos: 0,
        objetos: []
      };
    }
  }

  async getParecerById(id: string): Promise<IParecerCompletoResponse | null> {
    try {
      const response = await api.get<IParecerCompletoResponse>(`${ParecerService.BASE_PATH}/${id}/`);
      return response.data;
    } catch (error: any) {
      console.error('Erro ao buscar parecer:', error);
      toast.error(error.response?.data?.message || "Erro ao buscar parecer ❌");
      return null;
    }
  }

  async createParecer(data: Partial<IParecer>): Promise<IParecer | null> {
    try {
      const response = await api.post<IParecer>(`${ParecerService.BASE_PATH}/`, data);
      toast.success("Parecer criado com sucesso ✅");
      return response.data;
    } catch (error: any) {
      console.error('Erro ao criar parecer:', error);
      toast.error(error.response?.data?.message || "Erro ao criar parecer ❌");
      return null;
    }
  }

  async updateParecer(id: string, data: Partial<IParecer>): Promise<IParecer | null> {
    try {
      const response = await api.put<IParecer>(`${ParecerService.BASE_PATH}/${id}/`, data);
      toast.success("Parecer atualizado com sucesso ✅");
      return response.data;
    } catch (error: any) {
      console.error('Erro ao atualizar parecer:', error);
      toast.error(error.response?.data?.message || "Erro ao atualizar parecer ❌");
      return null;
    }
  }

  async deleteParecer(id: string): Promise<boolean> {
    try {
      await api.delete(`${ParecerService.BASE_PATH}/${id}/`);
      toast.success("Parecer excluído com sucesso ✅");
      return true;
    } catch (error: any) {
      console.error('Erro ao excluir parecer:', error);
      toast.error(error.response?.data?.message || "Erro ao excluir parecer ❌");
      return false;
    }
  }

  getStatusLicenca(licenca: ILicenciamentoParecer): string {
    if (!licenca?.status) return 'Status não disponível';

    const status = licenca.status.toLowerCase();

    if (status.includes('análise') || status.includes('analise')) {
      return 'Licença em Análise';
    } else if (status.includes('aprovado') || status.includes('deferido')) {
      return 'Licença Deferida';
    } else if (status.includes('negado') || status.includes('indeferido')) {
      return 'Licença Indeferida';
    } else {
      return `Licença ${licenca.status}`;
    }
  }

  getStatusColor(licenca: ILicenciamentoParecer): string {
    if (!licenca?.status) return 'bg-gray-100 text-gray-800 border-gray-200';

    const status = licenca.status.toLowerCase();

    if (status.includes('análise') || status.includes('analise')) {
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    } else if (status.includes('aprovado') || status.includes('deferido')) {
      return 'bg-green-100 text-green-800 border-green-200';
    } else if (status.includes('negado') || status.includes('indeferido')) {
      return 'bg-red-100 text-red-800 border-red-200';
    } else {
      return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  }
}