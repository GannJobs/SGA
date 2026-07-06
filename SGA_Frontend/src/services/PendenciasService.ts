
import { api } from "./Api";
import { toast } from "react-toastify";

export interface IPendencia {
  id: number;
  item: string;
  justificativa: string;
  data_limite: string;
  data_criacao: string;
  data_entrega: string | null;
  resolvido: boolean;
  licenciamento: number;
  anexo: number | null;
  autor: number;
}

export interface IPendenciaCreate {
  licenciamento_id: number;
  item: string;
  justificativa: string;
  data_limite: string;
}

export interface IPendenciaUpdate {
  item?: string;
  justificativa?: string;
  data_limite?: string;
}

export interface IPendenciaFinalizar {
  resolvido: boolean;
  arquivo?: File;
}

export class PendenciaService {
  async getPendenciasByLicenciamento(licenciamentoId: string): Promise<IPendencia[]> {
    try {
      const response = await api.get<IPendencia[]>(`api/fluxo/pendencias/?licenciamento_id=${licenciamentoId}`);
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar pendências ❌");
      return [];
    }
  }

  async createPendencia(pendenciaData: IPendenciaCreate): Promise<{status: string, data?: IPendencia}> {
    try {
      const response = await api.post<{status: string, data: IPendencia}>('api/fluxo/pendencias/', pendenciaData);
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 409) {
        return { status: 'pendencia_existente' };
      }
      if (error.response?.status === 404) {
        toast.error("Licenciamento não encontrado");
      } else if (error.response?.status === 400) {
        toast.error("Dados inválidos para criar pendência");
      } else {
        toast.error(error.response?.data?.message || "Erro ao criar pendência ❌");
      }
      throw error;
    }
  }

  async updatePendencia(pendenciaId: number, updateData: IPendenciaUpdate): Promise<{status: string, data: IPendencia}> {
    try {
      const response = await api.put<{status: string, data: IPendencia}>(`api/fluxo/pendencias/${pendenciaId}/`, updateData);
      toast.success("Pendência atualizada com sucesso!");
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 409) {
        toast.error("Já existe uma pendência com este item");
      } else {
        toast.error(error.response?.data?.message || "Erro ao atualizar pendência ❌");
      }
      throw error;
    }
  }

  async finalizarPendencia(pendenciaId: number, finalizarData: IPendenciaFinalizar): Promise<{status: string, data: IPendencia, message: string}> {
    try {
      const formData = new FormData();
      formData.append('resolvido', finalizarData.resolvido.toString());

      if (finalizarData.arquivo) {
        formData.append('arquivo', finalizarData.arquivo);
      }

      const response = await api.post<{status: string, data: IPendencia, message: string}>(
        `api/fluxo/pendencias/${pendenciaId}/finalizar/`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      if (finalizarData.resolvido) {
        toast.success("Pendência marcada como resolvida!");
      } else {
        toast.success("Pendência mantida como pendente!");
      }

      return response.data;
    } catch (error: any) {
      if (error.response?.status === 400 && error.response.data.status === 'limite_expirado') {
        toast.error("Data limite expirada, não é possível enviar arquivos");
      } else {
        toast.error(error.response?.data?.message || "Erro ao finalizar pendência ❌");
      }
      throw error;
    }
  }

  async deletePendencia(pendenciaId: number): Promise<{status: string}> {
    try {
      await api.delete(`api/fluxo/pendencias/${pendenciaId}/`);
      toast.success("Pendência excluída com sucesso!");
      return { status: 'deleted' };
    } catch (error: any) {
      if (error.response?.status === 404) {
        toast.error("Pendência não encontrada");
      } else {
        toast.error(error.response?.data?.message || "Erro ao excluir pendência ❌");
      }
      throw error;
    }
  }
}