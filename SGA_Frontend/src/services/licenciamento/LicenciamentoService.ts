
import { api } from '../Api';
import { toast } from 'react-toastify';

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
  grupo: {
    id: string;
    codigo: string;
    nome: string;
  }
}

export interface ILicenciamento {
  codigo_interno: number;
  tipo_nome?: string;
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
      complemento: string | null;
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
  data_prazo: string;
  created_at: string;
  updated_at: string;
  porte: string;
  area_total: string;
  area_construida: string;
  area_ampliada: string;
  numero_lotes: number;
  coordenadas: string | null;
  descricao_detalhada: string;
  classe: string;
  vencimento: string;
  solicitacao: {
    id: number;
    avaliador: string;
    requerente: string;
    entidade: string;
    endereco: any;
    created_at: string;
    updated_at: string;
    tipo: number;
    renovacao: boolean;
    descricao: string;
    coordenadas: {
      latitude: number;
      longitude: number;
    };
    status: string;
    taxa_ocupacao: string;
    area_ampliada: string;
    area_total: string;
    area_construida: string;
    area_sistema_tratamento: string;
    numero_lotes: number;
    apa: boolean;
  };
  entidade: string;
  atividade: IAtividade;
  is_meu?: 0 | 1;
  papel_no_processo?: number;
}

export interface IPaginatedResponse<T> {
  pagina: number;
  total_pagina: number;
  quantidade_por_pagina: number;
  total_objetos: number;
  objetos: T[];
  total?: number;
  aprovadas?: number;
  analise?: number;
  rejeitadas?: number;
}

export interface IGetLicenciamentosParams {
  pagina?: number;
  quantidade_por_pagina?: number;
}

export class LicenciamentoService {
  private static readonly BASE_PATH = '/api/fluxo/licenciamentos';

  async getLicenciamento(id: string): Promise<any | null> {
    try {
      const response = await api.get<any>(`${LicenciamentoService.BASE_PATH}/${id}/`);

      if (!response.data.Licenciamento) return null;
      return {
        ...response.data.Licenciamento,
        papel_no_processo: response.data.papel_no_processo,
      };
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar licenciamento ❌");
      return null;
    }
  }

  async getLicenciamentos(params?: IGetLicenciamentosParams): Promise<IPaginatedResponse<ILicenciamento>> {
    try {
      const queryParams = new URLSearchParams();
      if (params?.pagina) {
        queryParams.append('page', params.pagina.toString());
      }
      if (params?.quantidade_por_pagina) {
        queryParams.append('quantidade_por_pagina', params.quantidade_por_pagina.toString());
      }

      const url = `${LicenciamentoService.BASE_PATH}/${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      const response = await api.get<IPaginatedResponse<ILicenciamento>>(url);

      return response.data;
    } catch (error: any) {
      console.error('Erro ao carregar licenciamentos:', error);
      toast.error(error.response?.data?.Mensagem || error.response?.data?.message || "Erro ao carregar licenciamentos ❌");
      return {
        pagina: 1,
        total_pagina: 1,
        quantidade_por_pagina: 10,
        total_objetos: 0,
        objetos: [],
        total: 0,
        aprovadas: 0,
        analise: 0,
        rejeitadas: 0
      };
    }
  }

  async getAllLicenciamentos(): Promise<any> {
    try {
      const response = await this.getLicenciamentos({ pagina: 1, quantidade_por_pagina: 1000 });
      return {
        total: response.total || 0,
        aprovadas: response.aprovadas || 0,
        analise: response.analise || 0,
        rejeitadas: response.rejeitadas || 0,
        licenciamentos: response.objetos || []
      };
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar licenciamentos ❌");
      return {
        total: 0,
        aprovadas: 0,
        analise: 0,
        rejeitadas: 0,
        licenciamentos: []
      };
    }
  }

  async updateLicenciamento(id: string, data: Partial<ILicenciamento>): Promise<any> {
    try {
      const response = await api.put<any>(`${LicenciamentoService.BASE_PATH}/${id}/`, data);
      toast.success("Licenciamento atualizado com sucesso ✅");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao atualizar licenciamento ❌");
      return null;
    }
  }

  async CreateDecisao(id: any, aprovado: boolean, justificativa: string, dataVencimento?: string): Promise<any | null> {
    try {
      const response = await api.post<any>(`api/fluxo/decisao/`, {
        id: id,
        tipo:1,
        decisao:aprovado,
        data_vencimento: dataVencimento,
        justificativa
      });
      toast.success("Decisão registrada com sucesso ✅");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao registrar decisão ❌");
      return null;
    }
  }

  async getDecisao(id: any, tipo: string): Promise<any | null> {
    try {
      const response = await api.get<any>(`api/fluxo/decisao/get_decisao/`, {
        params: {
          id: id,
          tipo: tipo
        }
      });
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar decisão ❌");
      return null;
    }
  }

  async UpdateDecisao(id: any, aprovado: boolean, justificativa: string): Promise<any | null> {
    try {
      const response = await api.put<any>(`api/fluxo/decisoes/`, {
        id: id,
        aprovado,
        justificativa
      });
      toast.success("Decisão atualizada com sucesso ✅");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao atualizar decisão ❌");
      return null;
    }
  }
}