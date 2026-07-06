
import { api } from "../Api";
import { toast } from "react-toastify";

export interface IAnexo {
  id: number;
  nome: string;
  arquivo?: string;
  reference_id?: string;
}

export interface IContestacaoMulta {
  id: number;
  fiscalizacao: number;
  multa: number;
  data_contestacao: string;
  justificativa: string;
  status: 'PENDENTE' | 'APROVADA' | 'REJEITADA';
  resposta?: boolean | null;
  retorno?: string;
  documento_justificativa?: IAnexo;
  documento_retorno?: IAnexo;
  created_at: string;
  updated_at: string;
}

export class ContestacaoService {
  async getContestacoes(multaId: string): Promise<IContestacaoMulta[]> {
    try {
      const response = await api.get<{ Contestacoes: IContestacaoMulta[], Mensagem: string }>(
        `api/fluxo/multas/${multaId}/PegarcontestarMulta/`
      );
      
      return response.data.Contestacoes || [];
    } catch (error: any) {

      if (error.response?.status === 204) {
        return [];
      }

      if (error.response?.status !== 403 && error.response?.status !== 404) {
        toast.error(error.response?.data?.Mensagem || "Erro ao buscar contestações ❌");
      }
      return [];
    }
  }

  async contestarMulta(multaId: string, justificativa: string, arquivo?: File): Promise<IContestacaoMulta> {
    try {
      const formData = new FormData();
      formData.append('justificativa', justificativa);
      if (arquivo) {
        formData.append('anexo', arquivo);
      }

      const response = await api.post<{ Contestacao: IContestacaoMulta, Mensagem: string }>(
        `api/fluxo/multas/${multaId}/contestarMulta/`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      toast.success(response.data.Mensagem || "Multa contestada com sucesso ✅");
      return response.data.Contestacao;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao contestar multa ❌");
      throw error;
    }
  }

  async decidirContestacao(
    contestacaoId: number,
    resposta: boolean,
    texto?: string,
    arquivo?: File
  ): Promise<IContestacaoMulta> {
    try {
      const formData = new FormData();
      formData.append('id_contestacao', contestacaoId.toString());
      formData.append('resposta', resposta.toString());
      
      if (texto) {
        formData.append('texto', texto);
      }
      
      if (arquivo) {
        formData.append('anexo', arquivo);
      }

      const response = await api.post<{ Contestacao: IContestacaoMulta, Mensagem: string }>(
        `api/fluxo/multas/decisaocontestacaoMulta/`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      toast.success(response.data.Mensagem || "Decisão registrada com sucesso ✅");
      return response.data.Contestacao;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao registrar decisão ❌");
      throw error;
    }
  }

  async pagarMulta(multaId: string): Promise<void> {
    try {
      const response = await api.post<{ Mensagem: string }>(
        `api/fluxo/multas/${multaId}/pagamentoMulta/`
      );
      toast.success(response.data.Mensagem || "Multa paga com sucesso ✅");
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao registrar pagamento ❌");
      throw error;
    }
  }
}