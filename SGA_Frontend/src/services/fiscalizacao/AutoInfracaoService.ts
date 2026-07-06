import { api } from "../Api";
import { toast } from "react-toastify";

export interface ITecnico {
  id: number;
  nome: string;
}

export interface IAutoInfracao {
  id: number;
  fiscalizacao: number;
  tecnico: ITecnico | string;
  data_lavratura: string;
  artigos_infraccionados: string;
  descricao_fatos: string;
  valor_multa_base?: number;
  corrigido?: boolean | null;
  created_at: string;
  updated_at: string;
}

export class AutoInfracaoService {
  private parseMoneyValue(value: unknown): number | undefined {
    if (value === undefined || value === null || value === "") return undefined;
    if (typeof value === "number") {
      return Number.isNaN(value) ? undefined : value;
    }
    if (typeof value === "string") {
      const cleanValue = value.replace(/\s|R\$/g, "").trim();
      const normalized = cleanValue.includes(",")
        ? cleanValue.replace(/\./g, "").replace(",", ".")
        : cleanValue;
      const parsed = Number.parseFloat(normalized);
      return Number.isNaN(parsed) ? undefined : parsed;
    }
    return undefined;
  }

  async getAutosInfracao(fiscalizacaoId: string): Promise<IAutoInfracao[]> {
    try {
      const response = await api.get<any>(
        `api/fluxo/fiscalizacoes/${fiscalizacaoId}/PegarautoInfracao/`
      );

      const data = response.data;
      if (!data) return [];

      let itensBrutos: any[] = [];

      if (Array.isArray(data)) {
        itensBrutos = data;
      } else if (Array.isArray(data["Autos de Infração"])) {
        itensBrutos = data["Autos de Infração"];
      } else if (Array.isArray(data["Autos de Infracao"])) {
        itensBrutos = data["Autos de Infracao"];
      } else if (Array.isArray(data["AutosInfracao"])) {
        itensBrutos = data["AutosInfracao"];
      } else if (Array.isArray(data["Auto de Infração"])) {
        itensBrutos = data["Auto de Infração"];
      } else if (Array.isArray(data["Auto de Infracao"])) {
        itensBrutos = data["Auto de Infracao"];
      } else if (Array.isArray(data["AutoInfracao"])) {
        itensBrutos = data["AutoInfracao"];
      } else if (data["Auto de Infração"]) {
        itensBrutos = [data["Auto de Infração"]];
      } else if (data["Auto de Infracao"]) {
        itensBrutos = [data["Auto de Infracao"]];
      } else if (data["AutoInfracao"]) {
        itensBrutos = [data["AutoInfracao"]];
      } else if (typeof data === "object") {

        const possible =
          data["Autos de Infração"] ||
          data["Autos de Infracao"] ||
          data["AutosInfracao"] ||
          data["Auto de Infração"] ||
          data["Auto de Infracao"] ||
          data["AutoInfracao"];

        if (possible) {
          itensBrutos = Array.isArray(possible) ? possible : [possible];
        } else {
          itensBrutos = [data];
        }
      }

      return itensBrutos.filter(Boolean).map((item) => this.transformAutoInfracao(item));
    } catch (error: any) {
      if (error.response?.status === 404) {
        return [];
      }
      console.error("Erro ao buscar autos de infração (lista):", error);
      return [];
    }
  }

  async getAutoInfracao(fiscalizacaoId: string): Promise<IAutoInfracao | null> {
    try {
      const response = await api.get<any>(
        `api/fluxo/fiscalizacoes/${fiscalizacaoId}/PegarautoInfracao/`
      );

      const data = response.data;
      if (!data) return null;

      let item: any = null;

      if (Array.isArray(data)) {
        item = data[data.length - 1] || null;
      } else {
        const possible =
          data['Auto de Infração'] ||
          data['Auto de Infracao'] ||
          data['AutoInfracao'] ||
          data['Auto'];

        if (Array.isArray(possible)) {
          item = possible[possible.length - 1] || null;
        } else if (possible) {
          item = possible;
        } else {
          item = data;
        }
      }

      return item ? this.transformAutoInfracao(item) : null;
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      console.error('Erro ao buscar auto de infração:', error);

      return null;
    }
  }

  async createAutoInfracao(fiscalizacaoId: string, data: {
    data_lavratura: string;
    artigos_infraccionados: string;
    descricao_fatos: string;
    valor_multa_base?: number;
  }): Promise<IAutoInfracao> {
    try {

      const response = await api.post<any>(
        `api/fluxo/fiscalizacoes/${fiscalizacaoId}/CriarautoInfracao/`,
        data
      );

      toast.success("Auto de infração criado com sucesso ✅");

      if (response.data && response.data['Auto de Infração']) {
        return this.transformAutoInfracao(response.data['Auto de Infração']);
      }

      return this.transformAutoInfracao(response.data);
    } catch (error: any) {
      console.error('Erro ao criar auto de infração:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao criar auto de infração ❌");
      throw error;
    }
  }

  async updateAutoInfracao(autoId: number, data: {
    artigos_infraccionados?: string;
    data_lavratura?: string;
    descricao_fatos?: string;
    valor_multa_base?: number;
    corrigido?: boolean | null;
  }): Promise<IAutoInfracao> {
    try {

      const dadosComId = {
        id_infracao: autoId,
        ...data
      };

      const response = await api.put<any>(
        `api/fluxo/fiscalizacoes/EditarautoInfracao/`,
        dadosComId
      );

      toast.success("Auto de infração atualizado com sucesso ✅");

      if (response.data && response.data['Auto de Infração']) {
        return this.transformAutoInfracao(response.data['Auto de Infração']);
      }

      return this.transformAutoInfracao(response.data);
    } catch (error: any) {
      console.error('Erro ao atualizar auto de infração:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao atualizar auto de infração ❌");
      throw error;
    }
  }

  private transformAutoInfracao(apiData: any): IAutoInfracao {
    const tecnico = typeof apiData.tecnico === 'string'
      ? { id: 0, nome: apiData.tecnico }
      : apiData.tecnico;

    return {
      id: apiData.id,
      fiscalizacao: apiData.fiscalizacao,
      tecnico: tecnico,
      data_lavratura: apiData.data_lavratura,
      artigos_infraccionados: apiData.artigos_infraccionados,
      descricao_fatos: apiData.descricao_fatos,
      valor_multa_base: this.parseMoneyValue(apiData.valor_multa_base),
      corrigido: apiData.corrigido,
      created_at: apiData.created_at,
      updated_at: apiData.updated_at
    };
  }
}