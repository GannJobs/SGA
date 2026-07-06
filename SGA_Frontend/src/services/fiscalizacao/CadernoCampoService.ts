import { api } from "../Api";
import { toast } from "react-toastify";

export interface ITecnico {
  id: number;
  nome: string;
}

export interface ICadernoCampo {
  id: number;
  fiscalizacao: number;
  tecnico: ITecnico | string;
  anotacao: string;
  created_at: string;
  updated_at: string;
}

export class CadernoCampoService {

  async getCadernosCampo(fiscalizacaoId: string): Promise<ICadernoCampo[]> {
    try {
      const response = await api.get<any>(
        `api/fluxo/fiscalizacoes/${fiscalizacaoId}/Pegarcaderno/`
      );

      if (response.data && response.data.Cadernos) {
        return response.data.Cadernos.map((caderno: any) =>
          this.transformCadernoCampo(caderno)
        );
      }

      return [];
    } catch (error: any) {
      if (error.response?.status === 404) {
        return [];
      }
      console.error('Erro ao buscar cadernos de campo:', error);

      return [];
    }
  }

  async createCadernoCampo(fiscalizacaoId: string, data: {
    anotacao: string;
  }): Promise<ICadernoCampo> {
    try {

      const response = await api.post<any>(
        `api/fluxo/fiscalizacoes/${fiscalizacaoId}/Criarcaderno/`,
        data
      );

      toast.success("Caderno de campo criado com sucesso ✅");

      if (response.data && response.data.Caderno) {
        return this.transformCadernoCampo(response.data.Caderno);
      }

      return response.data;
    } catch (error: any) {
      console.error('Erro ao criar caderno de campo:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao criar caderno de campo ❌");
      throw error;
    }
  }

  async updateCadernoCampo(cadernoId: number, data: {
    anotacao: string;
  }): Promise<ICadernoCampo> {
    try {

      const dadosComId = {
        id_caderno: cadernoId,
        ...data
      };

      const response = await api.put<any>(
        `api/fluxo/fiscalizacoes/Editarcaderno/`,
        dadosComId
      );

      toast.success("Caderno de campo atualizado com sucesso ✅");

      if (response.data && response.data.Caderno) {
        return this.transformCadernoCampo(response.data.Caderno);
      }

      return response.data;
    } catch (error: any) {
      console.error('Erro ao atualizar caderno de campo:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao atualizar caderno de campo ❌");
      throw error;
    }
  }

  async deleteCadernoCampo(fiscalizacaoId: string, cadernoId: number): Promise<void> {
    try {

      const response = await api.delete<any>(
        `api/fluxo/fiscalizacoes/${fiscalizacaoId}/Excluircaderno/`,
        { data: { id_caderno: cadernoId } }
      );

      toast.success("Caderno de campo excluído com sucesso ✅");
    } catch (error: any) {
      console.error('Erro ao excluir caderno de campo:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao excluir caderno de campo ❌");
      throw error;
    }
  }

  private transformCadernoCampo(apiData: any): ICadernoCampo {
    const tecnico = typeof apiData.tecnico === 'string'
      ? { id: 0, nome: apiData.tecnico }
      : apiData.tecnico;

    return {
      id: apiData.id,
      fiscalizacao: apiData.fiscalizacao,
      tecnico: tecnico,
      anotacao: apiData.anotacao,
      created_at: apiData.created_at,
      updated_at: apiData.updated_at
    };
  }
}