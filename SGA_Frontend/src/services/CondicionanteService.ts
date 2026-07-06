import { api } from "./Api";
import { toast } from "react-toastify";

export interface ITipologia {
  id: number;
  nome: string;
}

export interface IGrupoCondicionante {
  id: number;
  nome: string;
}

export interface ICondicionante {
  id: number;
  titulo: string;
  descricao: string;
  tipologia?: number | null;
  grupo?: number | null;
}

export interface ICreateCondicionante {
  titulo: string;
  descricao: string;
  tipologia?: number | null;
  grupo?: number | null;
}

export interface ICreateGrupo {
  nome: string;
}

export interface ICreateTipologia {
  nome: string;
}

export interface ICondicionanteLicenciamento {
  id: number;
  condicionante: ICondicionante;
  licenciamento: number;
}

export interface IVincularCondicionante {
  id_licenciamento: number;
  id_condicionante: number;
}

export class CondicionanteService {

  async getCondicionantes(): Promise<ICondicionante[]> {
    try {
      const response = await api.get<ICondicionante[]>("api/fluxo/condicionantes/");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar condicionantes ❌");
      return [];
    }
  }

  async getCondicionantesETipologias(): Promise<any> {
    try {
      const response = await api.get<any>('api/fluxo/condicionantes/');
      return response.data;
    } catch (error: any) {

      return null;
    }
  }

  async getCondicionantesETipologiasDoProcesso(processoId: number, tipo: number = 1): Promise<any> {
    try {
      const response = await api.get<any>('api/fluxo/condicionantes/listar_condicionantes/', {
        params: {
          tipo: tipo,
          id: processoId
        }
      });

      if (Array.isArray(response.data) && response.data.length === 2) {
        return {
          tipologias: response.data[0]?.tipologias || [],
          condicionantes: response.data[1] || []
        };
      }
      return response.data;
    } catch (error: any) {

      return null;
    }
  }

  async getCondicionantesByProcesso(processoId: number, tipo: number = 1): Promise<any> {
    try {
      const response = await api.get<any>('api/fluxo/condicionantes/listar_condicionantes/', {
        params: {
          tipo: tipo,
          id: processoId
        }
      });

      if (Array.isArray(response.data) && response.data.length === 2) {
        return response.data[1] || [];
      }
      return response.data?.data || response.data || [];
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar condicionantes do processo ❌");
      return [];
    }
  }

  async createTipologia(data: ICreateTipologia): Promise<ITipologia | null> {
    try {
      const response = await api.post<ITipologia>('api/fluxo/condicionantes/tipologia/', data);
      toast.success("Tipologia criada com sucesso!");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao criar tipologia ❌");
      return null;
    }
  }

  async createCondicionante(data: ICreateCondicionante): Promise<ICondicionante | null> {
    try {
      const response = await api.post<ICondicionante>('api/fluxo/condicionantes/', data);
      toast.success("Condicionante criada com sucesso!");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao criar condicionante ❌");
      return null;
    }
  }

  async updateCondicionante(id: number, data: Partial<ICreateCondicionante>): Promise<boolean> {
    try {
      await api.put(`api/fluxo/condicionantes/${id}/`, data);
      toast.success("Condicionante atualizada com sucesso!");
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao atualizar condicionante ❌");
      return false;
    }
  }

  async deleteCondicionante(id: number): Promise<boolean> {
    try {
      await api.delete(`api/fluxo/condicionantes/${id}/`);
      toast.success("Condicionante deletada com sucesso!");
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao deletar condicionante ❌");
      return false;
    }
  }

  async getCondicionantesByLicenciamento(licenciamentoId: number): Promise<ICondicionanteLicenciamento[]> {
    try {
      const response = await api.get<ICondicionanteLicenciamento[]>(
        `api/fluxo/condicionantes-licenciamento/?id=${licenciamentoId}`
      );
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar condicionantes do licenciamento ❌");
      return [];
    }
  }

  async vincularCondicionante(data: IVincularCondicionante): Promise<boolean> {
    try {
      await api.post('api/fluxo/condicionantes-licenciamento/', data);
      toast.success("Condicionante vinculada com sucesso!");
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao vincular condicionante ❌");
      return false;
    }
  }

  async desvincularCondicionante(id: number): Promise<boolean> {
    try {
      await api.delete(`api/fluxo/condicionantes-licenciamento/${id}/`);
      toast.success("Condicionante desvinculada com sucesso!");
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao desvincular condicionante ❌");
      return false;
    }
  }

  async vincularCondicionanteAoProcesso(processoId: number, tipo: number, condicionantes: Array<{ id: number, prazo: number }>): Promise<boolean> {
    try {
      await api.post('api/fluxo/condicionantes/adicionar_condicionante/', {
        tipo: tipo,
        id: processoId,
        condicionante_id: condicionantes
      });
      toast.success(`${condicionantes.length} condicionante(s) vinculada(s) com sucesso!`);
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao vincular condicionantes ❌");
      return false;
    }
  }

  async desvincularCondicionanteDoProcesso(id: number): Promise<boolean> {
    try {
      await api.delete('api/fluxo/condicionantes/remover_condicionante/', {
        data: {
          id: id
        }
      });
      toast.success("Condicionante desvinculada com sucesso!");
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao desvincular condicionante ❌");
      return false;
    }
  }

  async getGrupos(): Promise<IGrupoCondicionante[]> {
    try {
      const response = await api.get<any>('api/fluxo/condicionantes/grupos/');
      return response.data.grupos || [];
    } catch (error: any) {

      return [];
    }
  }

  async createGrupo(data: ICreateGrupo): Promise<IGrupoCondicionante | null> {
    try {
      const response = await api.post<IGrupoCondicionante>('api/fluxo/condicionantes/criar_grupo/', data);
      toast.success("Grupo criado com sucesso!");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao criar grupo ❌");
      return null;
    }
  }

  async vincularGrupo(grupoId: number, condicionanteId: number): Promise<boolean> {
    try {
      await api.post('api/fluxo/condicionantes/vincular_grupo/', {
        grupo_id: grupoId,
        condicionante_id: condicionanteId
      });
      toast.success("Condicionante vinculada ao grupo com sucesso!");
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao vincular grupo ❌");
      return false;
    }
  }

  async vincularCondicionantesAoGrupo(grupoId: number, condicionanteIds: number[]): Promise<boolean> {
    try {
      await api.post('api/fluxo/condicionantes/vincular_X_grupo/', {
        grupo_id: grupoId,
        condicionante_id: condicionanteIds
      });
      toast.success(`${condicionanteIds.length} condicionante(s) vinculada(s) ao grupo com sucesso!`);
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao vincular condicionantes ao grupo ❌");
      return false;
    }
  }
}