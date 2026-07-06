import { api } from "../Api";
import { toast } from "react-toastify";

export interface IPendenciaSolicitacao {
  id: number;
  item: string;
  justificativa: string;
  data_limite: string;
  data_criacao: string;
  data_entrega: string | null;
  resolvido: boolean;
  solicitacao: number;
  anexo: number | null;
  autor: number;
  status: number;
}

export interface IPendenciaSolicitacaoCreate {
  item?: string;
  justificativa: string;
  data_limite: string;
}

export interface IPendenciaSolicitacaoUpdate {
  id: any;
  item?: string;
  justificativa?: string;
  data_limite?: string;
}

export interface IPendenciaSolicitacaoFinalizar {
  id: number;
  resolvido: boolean;
  arquivo?: File;
}

export class PendenciasSolicitacaoService {
  async getPendenciasBySolicitacao(solicitacaoId: string): Promise<IPendenciaSolicitacao[]> {
    try {
      const response = await api.get<{ data: IPendenciaSolicitacao[] }>(
        `api/fluxo/solicitacao/${solicitacaoId}/buscar_pendencias_solicitacao/`
      );
      return response.data.data;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao buscar pendências ❌");
      return [];
    }
  }

  async createPendencia(solicitacaoId: string, pendenciaData: IPendenciaSolicitacaoCreate): Promise<{status: string, data?: IPendenciaSolicitacao}> {
    try {
      const response = await api.post<{
        Mensagem: string;
        data: IPendenciaSolicitacao
      }>(`api/fluxo/solicitacao/${solicitacaoId}/criar_pendencia/`, pendenciaData);

      toast.success("Pendência criada com sucesso!");
      return { status: 'success', data: response.data.data };
    } catch (error: any) {
      if (error.response?.status === 409) {
        return { status: 'pendencia_existente' };
      }
      toast.error(error.response?.data?.Mensagem || "Erro ao criar pendência ❌");
      throw error;
    }
  }

  async updatePendencia(pendenciaId: number, updateData: IPendenciaSolicitacaoUpdate): Promise<{status: string, data: IPendenciaSolicitacao}> {
    try {
      updateData.id = pendenciaId;
      const response = await api.put<{
        Mensagem: string;
        data: IPendenciaSolicitacao
      }>(`api/fluxo/solicitacao/atualizar_pendencia/`, updateData);

      toast.success("Pendência atualizada com sucesso!");
      return { status: 'success', data: response.data.data };
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao atualizar pendência ❌");
      throw error;
    }
  }

  async deletePendencia(pendenciaId: number): Promise<{status: string}> {
    try {
      await api.delete(`api/fluxo/solicitacao/excluir_pendencia/`, { data: { id: pendenciaId } });
      toast.success("Pendência excluída com sucesso!");
      return { status: 'deleted' };
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao excluir pendência ❌");
      throw error;
    }
  }

  async finalizarPendencia(pendenciaId: number, finalizarData: IPendenciaSolicitacaoFinalizar): Promise<{status: string, data: IPendenciaSolicitacao, message: string}> {
      try {
        const formData = new FormData();
        formData.append('resolvido', finalizarData.resolvido.toString());

        if (finalizarData.arquivo) {
          formData.append('arquivo', finalizarData.arquivo);
        }
        formData.append('id', pendenciaId.toString());

        const response = await api.post<{
          status: string;
          data: IPendenciaSolicitacao;
          message: string
        }>(
          `api/fluxo/solicitacao/resolver_pendencia/`,
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          }
        );

        if (finalizarData.resolvido) {
          toast.success("Pendência resolvida com sucesso!");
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

    async finalizarPendenciaDeferir(pendenciaId: number, finalizarData: any): Promise<{status: string, data: any, message: string}> {
      try {
        const formData = new FormData();
        formData.append('resolvido', finalizarData.resolvido.toString());
        formData.append('id', pendenciaId.toString());

        const response = await api.post<{
          status: string;
          data: any;
          message: string
        }>(
          `api/fluxo/solicitacao/finalizar_pendencia/`,
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          }
        );

        if (finalizarData.resolvido) {
          toast.success("Pendência resolvida com sucesso!");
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

    async finalizarPendenciaDeferirViaProcesso(pendenciaId: number): Promise<{status: string, data: any, message: string}> {
      try {
        const formData = new FormData();
        formData.append('id', pendenciaId.toString());

        const response = await api.post<{
          status: string;
          data: any;
          message: string
        }>(
          `api/fluxo/solicitacao/indeferir_via_pendencia/`,
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          }
        );

          toast.success("Pendência indeferida com sucesso!");

        return response.data;
      } catch (error: any) {

          toast.error(error.response?.data?.message || "Erro ao finalizar pendência ❌");
        throw error;
      }
    }
}