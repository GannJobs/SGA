import { api } from "../Api";
import { toast } from "react-toastify";

export interface ITecnico {
  id: number;
  nome: string;
}

export interface IAutoInterdicao {
  id: number;
  fiscalizacao: number;
  tecnico: ITecnico | string;
  data_interdicao: string;
  escopo_interdicao: string;
  prazo_regularizacao: string;
  medidas_necessarias: string;
  corrigido?: boolean | null;
  created_at: string;
  updated_at: string;
}

export class AutoInterdicaoService {

  async getAutosInterdicao(fiscalizacaoId: string): Promise<IAutoInterdicao[]> {
    try {
      const response = await api.get<any>(
        `api/fluxo/fiscalizacoes/${fiscalizacaoId}/PegarautoInterdicao/`
      );

      const data = response.data;
      let itensBrutos: any[] = [];

      if (Array.isArray(data)) {
        itensBrutos = data;
      } else if (data && typeof data === "object") {
        const possiveisChaves = [
          'Autos de Interdição',
          'Autos de Interdicao',
          'AutosInterdicao',
          'Auto de Interdição',
          'Auto de Interdicao',
          'AutoInterdicao',
          'Auto'
        ];

        for (const chave of possiveisChaves) {
          const valor = (data as any)[chave];
          if (!valor) continue;

          if (Array.isArray(valor)) {
            itensBrutos = valor;
            break;
          }

          itensBrutos = [valor];
          break;
        }
      }

      if (!itensBrutos || itensBrutos.length === 0) {
        return [];
      }

      return itensBrutos.map(item => this.transformAutoInterdicao(item));
    } catch (error: any) {
      if (error.response?.status === 404) {
        return [];
      }
      console.error('Erro ao buscar autos de interdição:', error);

      return [];
    }
  }

  async createAutoInterdicao(fiscalizacaoId: string, data: {
    data_interdicao: string;
    escopo_interdicao: string;
    prazo_regularizacao: string;
    medidas_necessarias: string;
  }): Promise<IAutoInterdicao> {
    try {

      const response = await api.post<any>(
        `api/fluxo/fiscalizacoes/${fiscalizacaoId}/CriarautoInterdicao/`,
        data
      );

      toast.success("Auto de interdição/embargo criado com sucesso ✅");

      if (response.data) {
        const possiveisChaves = [
          'Auto de Interdição',
          'Auto de Interdicao',
          'AutoInterdicao',
          'Auto'
        ];

        let autoBruto: any = null;

        for (const chave of possiveisChaves) {
          const valor = (response.data as any)[chave];
          if (!valor) continue;

          autoBruto = Array.isArray(valor) ? valor[valor.length - 1] : valor;
          break;
        }

        if (!autoBruto) {
          autoBruto = response.data;
        }

        return this.transformAutoInterdicao(autoBruto);
      }

      throw new Error('Resposta inválida ao criar auto de interdição');
    } catch (error: any) {
      console.error('Erro ao criar auto de interdição:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao criar auto de interdição ❌");
      throw error;
    }
  }

  async updateAutoInterdicao(autoId: number, data: {
    data_interdicao?: string;
    escopo_interdicao?: string;
    prazo_regularizacao?: string;
    medidas_necessarias?: string;
    corrigido?: boolean | null;
  }): Promise<IAutoInterdicao> {
    try {

      const dadosComId = {
        id_interdicao: autoId,
        ...data
      };

      const response = await api.put<any>(
        `api/fluxo/fiscalizacoes/EditarautoInterdicao/`,
        dadosComId
      );

      toast.success("Auto de interdição/embargo atualizado com sucesso ✅");

      if (response.data) {
        const possiveisChaves = [
          'Auto de Interdição',
          'Auto de Interdicao',
          'AutoInterdicao',
          'Auto'
        ];

        let autoBruto: any = null;

        for (const chave of possiveisChaves) {
          const valor = (response.data as any)[chave];
          if (!valor) continue;

          autoBruto = Array.isArray(valor) ? valor[valor.length - 1] : valor;
          break;
        }

        if (!autoBruto) {
          autoBruto = response.data;
        }

        return this.transformAutoInterdicao(autoBruto);
      }

      throw new Error('Resposta inválida ao atualizar auto de interdição');
    } catch (error: any) {
      console.error('Erro ao atualizar auto de interdição:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao atualizar auto de interdição ❌");
      throw error;
    }
  }

  private transformAutoInterdicao(apiData: any): IAutoInterdicao {
    const tecnico = typeof apiData.tecnico === 'string'
      ? { id: 0, nome: apiData.tecnico }
      : apiData.tecnico;

    return {
      id: apiData.id,
      fiscalizacao: apiData.fiscalizacao,
      tecnico: tecnico,
      data_interdicao: apiData.data_interdicao,
      escopo_interdicao: apiData.escopo_interdicao,
      prazo_regularizacao: apiData.prazo_regularizacao,
      medidas_necessarias: apiData.medidas_necessarias,
      corrigido: apiData.corrigido,
      created_at: apiData.created_at,
      updated_at: apiData.updated_at
    };
  }
}