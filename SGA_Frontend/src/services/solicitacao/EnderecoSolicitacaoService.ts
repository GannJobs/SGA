import { api } from "../Api";
import { toast } from "react-toastify";

export interface IEstado {
  id: number;
  nome: string;
}

export interface ICidade {
  id: number;
  estado: IEstado;
  nome: string;
}

export interface IEndereco {
  id: number;
  estado: IEstado;
  cidade: ICidade;
  is_deleted: boolean;
  logradouro: string;
  bairro: string;
  numero: string;
  cep: string;
  complemento: string;
}

export class EnderecoSolicitacaoService {
  async getEnderecoBySolicitacao(solicitacaoId: string): Promise<IEndereco | null> {
    try {
      const response = await api.get<{
        Mensagem: string;
        data: IEndereco
      }>(`api/fluxo/solicitacao/${solicitacaoId}/buscar_endereco/`);

      return response.data.data;
    } catch (error: any) {
      if (error.response?.status === 404) {
      } else {
        toast.error(error.response?.data?.Mensagem || "Erro ao buscar endereço ❌");
      }
      return null;
    }
  }
}