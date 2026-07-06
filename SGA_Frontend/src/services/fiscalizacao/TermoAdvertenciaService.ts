import { api } from "../Api";
import { toast } from "react-toastify";

export interface ITecnico {
  id: number;
  nome: string;
}

export interface ITermoAdvertencia {
  id: number;
  fiscalizacao: number;
  tecnico: ITecnico | string;
  data_emissao: string;
  fundamentacao_legal: string;
  prazo_correcao: string;
  corrigido?: boolean | null;
  created_at: string;
  updated_at: string;
}

export class TermoAdvertenciaService {

  async getTermosAdvertencia(fiscalizacaoId: string): Promise<ITermoAdvertencia[]> {
    try {
      const response = await api.get<any>(
        `api/fluxo/fiscalizacoes/${fiscalizacaoId}/PegartermoAdvertencia/`
      );

      const data = response.data;
      if (!data) return [];

      let itensBrutos: any[] = [];

      if (Array.isArray(data)) {
        itensBrutos = data;
      } else if (Array.isArray(data['Termos de Advertência'])) {
        itensBrutos = data['Termos de Advertência'];
      } else if (Array.isArray(data['Termo de Advertência'])) {
        itensBrutos = data['Termo de Advertência'];
      } else if (data['Termo de Advertência']) {
        itensBrutos = [data['Termo de Advertência']];
      } else if (typeof data === 'object') {
        itensBrutos = [data];
      }

      return itensBrutos
        .filter(Boolean)
        .map((item) => this.transformTermoAdvertencia(item));
    } catch (error: any) {
      if (error.response?.status === 404) {
        return [];
      }
      console.error('Erro ao buscar termos de notificação (lista):', error);
      return [];
    }
  }

  async createTermoAdvertencia(fiscalizacaoId: string, data: {
    data_emissao: string;
    prazo_correcao: string;
    fundamentacao_legal: string;
  }): Promise<ITermoAdvertencia> {
    try {

      const response = await api.post<any>(
        `api/fluxo/fiscalizacoes/${fiscalizacaoId}/CriartermoAdvertencia/`,
        data
      );

      toast.success("Termo de advertência criado com sucesso ✅");

      if (response.data && response.data['Termo de Advertência']) {
        return this.transformTermoAdvertencia(response.data['Termo de Advertência']);
      }

      return response.data;
    } catch (error: any) {
      console.error('Erro ao criar termo de advertência:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao criar termo de advertência ❌");
      throw error;
    }
  }

  async updateTermoAdvertencia(termoId: number, data: {
    fundamentacao_legal?: string;
    prazo_correcao?: string;
    corrigido?: boolean | null;
  }): Promise<ITermoAdvertencia> {
    try {

      const dadosComId = {
        id_termo: termoId,
        ...data
      };

      const response = await api.put<any>(
        `api/fluxo/fiscalizacoes/EditartermoAdvertencia/`,
        dadosComId
      );

      toast.success("Termo de advertência atualizado com sucesso ✅");

      if (response.data && response.data['Termo de Advertência']) {
        return this.transformTermoAdvertencia(response.data['Termo de Advertência']);
      }

      return response.data;
    } catch (error: any) {
      console.error('Erro ao atualizar termo de advertência:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao atualizar termo de advertência ❌");
      throw error;
    }
  }

  private transformTermoAdvertencia(apiData: any): ITermoAdvertencia {
    const tecnico = typeof apiData.tecnico === 'string'
      ? { id: 0, nome: apiData.tecnico }
      : apiData.tecnico;

    return {
      id: apiData.id,
      fiscalizacao: apiData.fiscalizacao,
      tecnico: tecnico,
      data_emissao: apiData.data_emissao,
      fundamentacao_legal: apiData.fundamentacao_legal,
      prazo_correcao: apiData.prazo_correcao,
      corrigido: apiData.corrigido,
      created_at: apiData.created_at,
      updated_at: apiData.updated_at
    };
  }
}