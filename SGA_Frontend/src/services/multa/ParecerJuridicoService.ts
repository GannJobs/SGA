
import { api } from "../Api";
import { toast } from "react-toastify";

export interface IAnexo {
  id: number;
  nome: string;
  arquivo: string;
}

export interface IParecerJuridico {
  id: number;
  fiscalizacao: number;
  data_parecer: string;
  anexo?: IAnexo;
  advogado_responsavel: string;
  created_at: string;
  updated_at: string;
}

export class ParecerJuridicoService {
  async getParecerJuridico(multaId: string): Promise<IParecerJuridico | null> {
    try {
      const response = await api.get<{ ParecerJuridico: IParecerJuridico, Mensagem: string }>(
        `api/fluxo/multas/${multaId}/pegarparecerjuridico/`
      );
      return response.data.ParecerJuridico;
    } catch (error: any) {

      if (error.response?.status === 204) {
        return null;
      }

      if (error.response?.status !== 403 && error.response?.status !== 404) {
        toast.error(error.response?.data?.Mensagem || "Erro ao buscar parecer jurídico ❌");
      }
      return null;
    }
  }

  async createParecerJuridico(
    multaId: string, 
    data_parecer: string, 
    advogado_responsavel: string,
    arquivo?: File
  ): Promise<IParecerJuridico> {
    try {
      const formData = new FormData();
      formData.append('data_parecer', data_parecer);
      formData.append('advogado_responsavel', advogado_responsavel);
      
      if (arquivo) {
        formData.append('anexo', arquivo);
      }

      const response = await api.post<{ ParecerJuridico: IParecerJuridico, Mensagem: string }>(
        `api/fluxo/multas/${multaId}/criarparecerjuridico/`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      toast.success(response.data.Mensagem || "Parecer jurídico criado com sucesso ✅");
      return response.data.ParecerJuridico;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao criar parecer jurídico ❌");
      throw error;
    }
  }

  async updateParecerJuridico(
    multaId: string, 
    data_parecer: string, 
    advogado_responsavel: string,
    arquivo?: File
  ): Promise<IParecerJuridico> {
    try {
      const formData = new FormData();
      formData.append('data_parecer', data_parecer);
      formData.append('advogado_responsavel', advogado_responsavel);
      
      if (arquivo) {
        formData.append('anexo', arquivo);
      }

      const response = await api.post<{ ParecerJuridico: IParecerJuridico, Mensagem: string }>(
        `api/fluxo/multas/${multaId}/criarparecerjuridico/`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      toast.success(response.data.Mensagem || "Parecer jurídico atualizado com sucesso ✅");
      return response.data.ParecerJuridico;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao atualizar parecer jurídico ❌");
      throw error;
    }
  }
}