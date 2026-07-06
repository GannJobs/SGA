import { api } from "../Api";
import { toast } from "react-toastify";

export interface ITecnico {
  id: number;
  nome: string;
}

export interface ITermoNotificacao {
  id: number;
  fiscalizacao: number;
  tecnico: ITecnico | string;
  data_emissao: string;
  prazo_correcao: string;
  descricao_irregularidades: string;
  artigos_infraccionados?: string;
  corrigido?: boolean | null;
  created_at: string;
  updated_at: string;
}

export class TermoNotificacaoService {

  async getTermosNotificacao(fiscalizacaoId: string): Promise<ITermoNotificacao[]> {
    try {
      const response = await api.get<any>(
        `api/fluxo/fiscalizacoes/${fiscalizacaoId}/PegartermoNotificacao/`
      );

      const data = response.data;
      if (!data) return [];

      let itensBrutos: any[] = [];

      if (Array.isArray(data)) {
        itensBrutos = data;
      } else if (Array.isArray(data['Termos de Notificação'])) {
        itensBrutos = data['Termos de Notificação'];
      } else if (Array.isArray(data['Termo de Notificação'])) {
        itensBrutos = data['Termo de Notificação'];
      } else if (data['Termo de Notificação']) {
        itensBrutos = [data['Termo de Notificação']];
      } else if (typeof data === 'object') {
        itensBrutos = [data];
      }

      return itensBrutos
        .filter(Boolean)
        .map((item) => this.transformTermoNotificacao(item));
    } catch (error: any) {
      if (error.response?.status === 404) {
        return [];
      }
      console.error('Erro ao buscar termos de notificação (lista):', error);
      return [];
    }
  }

  async createTermoNotificacao(fiscalizacaoId: string, data: {
    data_emissao: string;
    prazo_correcao: string;
    descricao_irregularidades: string;
    artigos_infraccionados?: string;
  }): Promise<ITermoNotificacao> {
    try {

      const response = await api.post<any>(
        `api/fluxo/fiscalizacoes/${fiscalizacaoId}/CriartermoNotificacao/`,
        data
      );

      toast.success("Termo de notificação criado com sucesso ✅");

      if (response.data && response.data['Termo de Notificação']) {
        return this.transformTermoNotificacao(response.data['Termo de Notificação']);
      }

      return response.data;
    } catch (error: any) {
      console.error('Erro ao criar termo de notificação:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao criar termo de notificação ❌");
      throw error;
    }
  }

  async updateTermoNotificacao(termoId: number, data: {
    prazo_correcao?: string;
    descricao_irregularidades?: string;
    artigos_infraccionados?: string;
    corrigido?: boolean | null;
  }): Promise<ITermoNotificacao> {
    try {

      const dadosComId = {
        id_termo: termoId,
        ...data
      };

      const response = await api.put<any>(
        `api/fluxo/fiscalizacoes/EditartermoNotificacao/`,
        dadosComId
      );

      toast.success("Termo de notificação atualizado com sucesso ✅");

      if (response.data && response.data['Termo de Notificação']) {
        return this.transformTermoNotificacao(response.data['Termo de Notificação']);
      }

      return response.data;
    } catch (error: any) {
      console.error('Erro ao atualizar termo de notificação:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao atualizar termo de notificação ❌");
      throw error;
    }
  }

  private transformTermoNotificacao(apiData: any): ITermoNotificacao {
    const tecnico = typeof apiData.tecnico === 'string'
      ? { id: 0, nome: apiData.tecnico }
      : apiData.tecnico;

    return {
      id: apiData.id,
      fiscalizacao: apiData.fiscalizacao,
      tecnico: tecnico,
      data_emissao: apiData.data_emissao,
      prazo_correcao: apiData.prazo_correcao,
      descricao_irregularidades: apiData.descricao_irregularidades,
      artigos_infraccionados: apiData.artigos_infraccionados,
      corrigido: apiData.corrigido,
      created_at: apiData.created_at,
      updated_at: apiData.updated_at
    };
  }
}