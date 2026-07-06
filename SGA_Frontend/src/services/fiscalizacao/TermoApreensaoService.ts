import { api } from "../Api";
import { toast } from "react-toastify";

export interface ITecnico {
  id: number;
  nome: string;
}

export interface IItemApreendido {
  item: string;
  quantidade?: number;
  descricao?: string;
}

export interface ITermoApreensao {
  id: number;
  fiscalizacao: number;
  tecnico: ITecnico | string;
  data_apreensao: string;
  itens_apreendidos: IItemApreendido[];
  local_guarda: string;
  condicoes_devolucao?: string;
  realizado: boolean;
  created_at: string;
  updated_at: string;
}

export class TermoApreensaoService {

  async getTermosApreensao(fiscalizacaoId: string): Promise<ITermoApreensao[]> {
    try {
      const response = await api.get<any>(
        `api/fluxo/fiscalizacoes/${fiscalizacaoId}/PegartermoApreensao/`
      );

      const data = response.data;
      if (!data) return [];

      let itensBrutos: any[] = [];

      if (Array.isArray(data)) {
        itensBrutos = data;
      } else if (Array.isArray(data['Termos de Apreensao'])) {
        itensBrutos = data['Termos de Apreensao'];
      } else if (Array.isArray(data['Termos de Apreensão'])) {
        itensBrutos = data['Termos de Apreensão'];
      } else if (Array.isArray(data['TermosApreensao'])) {
        itensBrutos = data['TermosApreensao'];
      } else if (Array.isArray(data['Termo de Apreensao'])) {
        itensBrutos = data['Termo de Apreensao'];
      } else if (Array.isArray(data['Termo de Apreensão'])) {
        itensBrutos = data['Termo de Apreensão'];
      } else if (Array.isArray(data['TermoApreensao'])) {
        itensBrutos = data['TermoApreensao'];
      } else if (data['Termo de Apreensao']) {
        itensBrutos = [data['Termo de Apreensao']];
      } else if (data['Termo de Apreensão']) {
        itensBrutos = [data['Termo de Apreensão']];
      } else if (data['TermoApreensao']) {
        itensBrutos = [data['TermoApreensao']];
      } else if (typeof data === 'object') {

        const possible =
          data['Termo de Apreensao'] ||
          data['Termo de Apreensão'] ||
          data['TermoApreensao'];

        if (possible) {
          itensBrutos = [possible];
        } else {
          itensBrutos = [data];
        }
      }

      return itensBrutos
        .filter(Boolean)
        .map((item) => this.transformTermoApreensao(item));
    } catch (error: any) {
      if (error.response?.status === 404) {
        return [];
      }
      console.error('Erro ao buscar termos de apreensão (lista):', error);
      return [];
    }
  }

  async createTermoApreensao(fiscalizacaoId: string, data: {
    data_apreensao: string;
    itens_apreendidos: IItemApreendido[];
    local_guarda: string;
    condicoes_devolucao?: string;
    realizado: boolean;
  }): Promise<ITermoApreensao> {
    try {

      const response = await api.post<any>(
        `api/fluxo/fiscalizacoes/${fiscalizacaoId}/CriartermoApreensao/`,
        data
      );

      toast.success("Termo de apreensão criado com sucesso ✅");

      const resp = response.data;

      const termoRaw =
        resp?.TermoApreensao ||
        resp?.['Termo de Apreensao'] ||
        resp?.['Termo de Apreensão'] ||
        resp;

      const termo = this.transformTermoApreensao(termoRaw);

      if (data.realizado !== undefined) {
        termo.realizado = !!data.realizado;
      }

      return termo;
    } catch (error: any) {
      console.error('Erro ao criar termo de apreensão:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao criar termo de apreensão ❌");
      throw error;
    }
  }

  async updateTermoApreensao(termoId: number, data: {
    itens_apreendidos?: IItemApreendido[];
    local_guarda?: string;
    condicoes_devolucao?: string;
    realizado?: boolean;
  }): Promise<ITermoApreensao> {
    try {

      const dadosComId = {
        id_apreensao: termoId,
        ...data
      };

      const response = await api.put<any>(
        `api/fluxo/fiscalizacoes/EditartermoApreensao/`,
        dadosComId
      );

      toast.success("Termo de apreensão atualizado com sucesso ✅");

      const resp = response.data;
      const termoRaw =
        resp?.TermoApreensao ||
        resp?.['Termo de Apreensao'] ||
        resp?.['Termo de Apreensão'] ||
        resp;

      const termo = this.transformTermoApreensao(termoRaw);
      if (data.realizado !== undefined) {
        termo.realizado = !!data.realizado;
      }

      return termo;
    } catch (error: any) {
      console.error('Erro ao atualizar termo de apreensão:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao atualizar termo de apreensão ❌");
      throw error;
    }
  }

  private transformTermoApreensao(apiData: any): ITermoApreensao {
    const tecnico = typeof apiData.tecnico === 'string'
      ? { id: 0, nome: apiData.tecnico }
      : apiData.tecnico;

    let itensApreendidos: IItemApreendido[] = [];
    if (Array.isArray(apiData.itens_apreendidos)) {
      itensApreendidos = apiData.itens_apreendidos.map((item: any) => ({
        item: item.item || 'Item não especificado',
        quantidade: item.quantidade || 1,
        descricao: item.descricao
      }));
    }

    return {
      id: apiData.id,
      fiscalizacao: apiData.fiscalizacao,
      tecnico: tecnico,
      data_apreensao: apiData.data_apreensao,
      itens_apreendidos: itensApreendidos,
      local_guarda: apiData.local_guarda || '',
      condicoes_devolucao: apiData.condicoes_devolucao,
      realizado: apiData.realizado || false,
      created_at: apiData.created_at,
      updated_at: apiData.updated_at
    };
  }
}