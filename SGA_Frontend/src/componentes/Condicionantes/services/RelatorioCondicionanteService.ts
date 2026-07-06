import { api } from "@/services/Api";
import { toast } from "react-toastify";

export interface IRelatorioCondicionante {
  id: number;
  created_at: string;
  updated_at: string;
  codigo: number;
  titulo: string;
  descricao: string;
  anexo: {
    id: number;
    nome: string;
    arquivo: string;
  } | null;
  aprovado: boolean;
  justificativa: string | null;
  avaliador: {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
  } | null;
  vencimento: string | null;
  status?: number;
}

export interface ICreateRelatorio {
  condicionante_processo_id: number;
  tipo: number;
  titulo: string;
  descricao: string;
  nome_arquivo: string;
  arquivo: File;
  status?: string;
}

export interface IUpdateRelatorio {
  relatorio_id: number;
  titulo?: string;
  descricao?: string;
  nome_arquivo?: string;
  arquivo?: File;
}

export interface IAvaliarRelatorio {
  relatorio_id: number;
  aprovado: number;
  justificativa?: string;
}

export interface IDilacaoRelatorio {
  id: number;
  dias: number;
  relatorio: number;
  justificativa: string;
  aprovado: boolean | null;
  retorno_tecnico: string | null;
}

export interface ISolicitarDilacao {
  condicionante_processo: number;
  dias: number;
  justificativa: string;
}

export interface IAvaliarDilacao {
  dilacao_id: number;
  aprovado: boolean;
  retorno_tecnico?: string;
  dias?: number;
}

export class RelatorioCondicionanteService {

  async carregarRelatorios(condicionanteId: number): Promise<IRelatorioCondicionante[]> {
    try {
      const response = await api.get<IRelatorioCondicionante[]>(
        `api/fluxo/condicionantes/carregar_relatorios/`,
        {
          params: {
            condicionante_id: condicionanteId
          }
        }
      );
      return Array.isArray(response.data) ? response.data : [];
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao carregar relatórios ❌");
      return [];
    }
  }

  async enviarRelatorio(data: ICreateRelatorio): Promise<IRelatorioCondicionante | null> {
    try {
      const formData = new FormData();
      formData.append("condicionante_processo_id", data.condicionante_processo_id.toString());
      formData.append("tipo", data.tipo.toString());
      formData.append("titulo", data.titulo);
      formData.append("descricao", data.descricao);
      formData.append("nome_arquivo", data.nome_arquivo);
      formData.append("arquivo", data.arquivo);
      formData.append("status", data.status || "1");

      const response = await api.post<IRelatorioCondicionante>(
        `api/fluxo/condicionantes/enviar_relatorio/`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );
      toast.success("Relatório enviado com sucesso ✅");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao enviar relatório ❌");
      return null;
    }
  }

  async editarRelatorio(data: IUpdateRelatorio): Promise<IRelatorioCondicionante | null> {
    try {
      const formData = new FormData();
      formData.append("relatorio_id", data.relatorio_id.toString());

      if (data.titulo) {
        formData.append("titulo", data.titulo);
      }
      if (data.descricao) {
        formData.append("descricao", data.descricao);
      }
      if (data.nome_arquivo) {
        formData.append("nome_arquivo", data.nome_arquivo);
      }
      if (data.arquivo) {
        formData.append("arquivo", data.arquivo);
      }

      const response = await api.post<IRelatorioCondicionante>(
        `api/fluxo/condicionantes/editar_relatorio/`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );
      toast.success("Relatório editado com sucesso ✅");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao editar relatório ❌");
      return null;
    }
  }

  async removerRelatorio(relatorioId: number): Promise<boolean> {
    try {
      await api.delete(`api/fluxo/condicionantes/remover_relatorio/`, {
        data: {
          relatorio_id: relatorioId
        }
      });
      toast.success("Relatório removido com sucesso ✅");
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao remover relatório ❌");
      return false;
    }
  }

  async avaliarRelatorio(data: IAvaliarRelatorio): Promise<boolean> {
    try {
      const response = await api.post(
        `api/fluxo/condicionantes/avaliar_relatorio/`,
        {
          relatorio_id: data.relatorio_id,
          aprovado: data.aprovado,
          justificativa: data.justificativa || ""
        }
      );
      toast.success(data.aprovado === 0 ? "Relatório reprovado ❌" : "Relatório aprovado ✅");
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || error.response?.data?.message || "Erro ao avaliar relatório ❌");
      return false;
    }
  }

  async carregarDilacao(condicionanteProcessoId: number): Promise<IDilacaoRelatorio | null> {
    try {
      const response = await api.get<IDilacaoRelatorio | null>(
        `api/fluxo/condicionantes/listar_dilacao/`,
        { params: { relatorio: condicionanteProcessoId } }
      );
      return response.data || null;
    } catch (error: any) {
      console.error("Erro ao carregar dilação:", error);
      return null;
    }
  }

  async solicitarDilacao(data: ISolicitarDilacao): Promise<IDilacaoRelatorio | null> {
    try {
      const response = await api.post<IDilacaoRelatorio>(
        `api/fluxo/condicionantes/solicitar_dilacao/`,
        data
      );
      toast.success("Pedido de dilação enviado com sucesso ✅");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || error.response?.data?.message || "Erro ao solicitar dilação ❌");
      return null;
    }
  }

  async avaliarDilacao(data: IAvaliarDilacao): Promise<IDilacaoRelatorio | null> {
    try {
      const payload: any = {
        dilacao_id: data.dilacao_id,
        aprovado: data.aprovado,
        retorno_tecnico: data.retorno_tecnico || ""
      };
      if (data.aprovado && data.dias !== undefined) {
        payload.dias = data.dias;
      }

      const response = await api.post<IDilacaoRelatorio>(
        `api/fluxo/condicionantes/avaliar_dilacao/`,
        payload
      );
      toast.success(data.aprovado ? "Dilação aprovada ✅" : "Dilação reprovada ❌");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || error.response?.data?.message || "Erro ao avaliar dilação ❌");
      return null;
    }
  }

  async cancelarDilacao(dilacaoId: number): Promise<boolean> {
    try {
      await api.delete(`api/fluxo/condicionantes/cancelar_dilacao/`, {
        data: { dilacao_id: dilacaoId }
      });
      toast.success("Pedido de dilação cancelado ✅");
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || error.response?.data?.message || "Erro ao cancelar dilação ❌");
      return false;
    }
  }
}

export const relatorioCondicionanteService = new RelatorioCondicionanteService();