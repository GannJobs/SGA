import { api } from "../Api";
import { toast } from "react-toastify";

export interface IEndereco {
  id: number;
  logradouro: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cep: string;
  cidade: {
    id: number;
    nome: string;
    estado: {
      id: number;
      nome: string;
    };
  };
  estado?: {
    id: number;
    nome: string;
  };
}

export interface IFiscalizacao {
  id: number;
  data_inicio: string;
  data_fim?: string;
  entidade: {
    id?: number;
    nome: string;
  };
  responsavel: {
    id?: number;
    nome: string;
  };
  fiscalizado: {
    id?: number;
    nome: string;
    cpf?: string;
    cnpj?: string;
    nome_fantasia?: string;
    usuario_sistema?: {
      first_name?: string;
      username?: string;
    };
  };
  endereco: IEndereco;
  coordenadas: {
    latitude: number;
    longitude: number;
  };
  justificativa: string;
  status?: string;
  ativo: boolean;
  decisao?: boolean;
  condicionante?: any;
  solicitacao?: any;
  created_at: string;
  updated_at: string;
}

export class FiscalizacaoService {
  async createFiscalizacao(data: any): Promise<any> {
    try {
      const response = await api.post<any>(
        `/api/fluxo/fiscalizacoes/`,
        data
      );
      toast.success("Fiscalização criada com sucesso ✅");
      return response.data;
    } catch (error: any) {
      console.error('Erro ao criar fiscalização:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao criar fiscalização ❌");
      return null;
    }
  }

  async getFiscalizacaoById(id: string): Promise<IFiscalizacao | null> {
    try {
      const response = await api.get<any>(
        `/api/fluxo/fiscalizacoes/${id}/`
      );

      if (!response.data) {
        console.warn('Nenhum dado retornado para a fiscalização');
        return null;
      }

      let enderecoData = null;
      try {
        const enderecoResponse = await api.get<any>(
          `/api/fluxo/fiscalizacoes/${id}/buscar_endereco/`
        );
        enderecoData = enderecoResponse.data?.data || null;
      } catch (enderecoError) {

      }

      const fiscalizacaoData = response.data.Fiscalizacao || response.data;

      if (!fiscalizacaoData) {
        console.warn('Dados da fiscalização não encontrados na resposta');
        return null;
      }

      const transformedData = this.transformFiscalizacaoData(fiscalizacaoData, enderecoData);

      return transformedData;

    } catch (error: any) {
      console.error('Erro detalhado:', error);

      if (error.response?.status === 404 || !error.response) {
        toast.error("Fiscalização não encontrada ❌");
        return null;
      }

      toast.error(error.response?.data?.Mensagem || "Erro ao buscar fiscalização ❌");
      return null;
    }
  }

  private transformFiscalizacaoData(apiData: any, enderecoData: any): IFiscalizacao {

    let fiscalizadoNome = 'Não informado';
    let fiscalizadoCpf = undefined;
    let fiscalizadoCnpj = undefined;

    if (apiData.fiscalizado) {

      if (apiData.fiscalizado.usuario_sistema?.first_name) {
        fiscalizadoNome = apiData.fiscalizado.usuario_sistema.first_name;
      }

      else if (apiData.fiscalizado.usuario_sistema?.username) {
        fiscalizadoNome = apiData.fiscalizado.usuario_sistema.username;
      }

      else if (apiData.fiscalizado.nome_fantasia) {
        fiscalizadoNome = apiData.fiscalizado.nome_fantasia;
      }

      fiscalizadoCpf = apiData.fiscalizado.cpf;
      fiscalizadoCnpj = apiData.fiscalizado.cnpj;
    }

    let responsavelNome = 'Não informado';
    if (apiData.responsavel) {
      if (apiData.responsavel.usuario_sistema?.first_name) {
        responsavelNome = apiData.responsavel.usuario_sistema.first_name;
      } else if (typeof apiData.responsavel === 'string') {
        responsavelNome = apiData.responsavel;
      } else if (apiData.responsavel.nome) {
        responsavelNome = apiData.responsavel.nome;
      }
    }

    const entidadeNome = typeof apiData.entidade === 'string'
      ? apiData.entidade
      : apiData.entidade?.nome || 'Não informado';

    return {
      id: apiData.id || 0,
      data_inicio: apiData.data_inicio || new Date().toISOString(),
      data_fim: apiData.data_fim,
      entidade: {
        id: apiData.entidade?.id,
        nome: entidadeNome
      },
      responsavel: {
        id: apiData.responsavel?.id,
        nome: responsavelNome
      },
      fiscalizado: {
        id: apiData.fiscalizado?.id,
        nome: fiscalizadoNome,
        cpf: fiscalizadoCpf,
        cnpj: fiscalizadoCnpj,
        nome_fantasia: apiData.fiscalizado?.nome_fantasia,
        usuario_sistema: apiData.fiscalizado?.usuario_sistema
      },
      endereco: this.transformEnderecoData(apiData.endereco || enderecoData),
      coordenadas: {
        latitude: apiData.coordenadas?.latitude || apiData.coordenadas?.lat || 0,
        longitude: apiData.coordenadas?.longitude || apiData.coordenadas?.lng || 0
      },
      justificativa: apiData.justificativa || '',
      status: apiData.status,
      ativo: apiData.ativo !== undefined ? apiData.ativo : true,
      decisao: apiData.decisao,
      condicionante: apiData.condicionante,
      solicitacao: apiData.solicitacao,
      created_at: apiData.created_at || new Date().toISOString(),
      updated_at: apiData.updated_at || new Date().toISOString()
    };
  }

  private transformEnderecoData(enderecoData: any): IEndereco {
    if (!enderecoData) {
      return {
        id: 0,
        logradouro: 'Não informado',
        numero: '',
        bairro: '',
        cep: '',
        cidade: {
          id: 0,
          nome: '',
          estado: {
            id: 0,
            nome: ''
          }
        }
      };
    }

    let cidadeObj = { id: 0, nome: '', estado: { id: 0, nome: '' } };
    if (typeof enderecoData.cidade === 'string') {
      cidadeObj.nome = enderecoData.cidade;
      if (typeof enderecoData.estado === 'string') {
        cidadeObj.estado.nome = enderecoData.estado;
      }
    } else if (enderecoData.cidade && typeof enderecoData.cidade === 'object') {
      cidadeObj = enderecoData.cidade;
    } else if (enderecoData.cidade_str) {
      cidadeObj.nome = enderecoData.cidade_str;
    }

    return {
      id: enderecoData.id || 0,
      logradouro: enderecoData.logradouro || '',
      numero: enderecoData.numero || '',
      complemento: enderecoData.complemento,
      bairro: enderecoData.bairro || '',
      cep: enderecoData.cep || '',
      cidade: cidadeObj,
      estado: enderecoData.estado
    };
  }

  async updateFiscalizacao(id: string, data: Partial<IFiscalizacao>): Promise<IFiscalizacao | null> {
    try {
      const response = await api.put<IFiscalizacao>(
        `/api/fluxo/fiscalizacoes/${id}/`,
        data
      );

      if (!response.data) {
        toast.warning("Nenhum dado retornado na atualização");
        return null;
      }

      toast.success("Fiscalização atualizada com sucesso ✅");
      return response.data;
    } catch (error: any) {
      console.error('Erro ao atualizar fiscalização:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao atualizar fiscalização ❌");
      return null;
    }
  }

  async encerrarFiscalizacao(id: string, decisao: boolean): Promise<any> {
    try {
      const response = await api.post(
        `/api/fluxo/fiscalizacoes/${id}/encerrar/`,
        { decisao }
      );

      if (!response.data) {
        toast.warning("Nenhum dado retornado no encerramento");
        return null;
      }

      toast.success("Fiscalização encerrada com sucesso ✅");
      return response.data;
    } catch (error: any) {
      console.error('Erro ao encerrar fiscalização:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao encerrar fiscalização ❌");
      return null;
    }
  }
}