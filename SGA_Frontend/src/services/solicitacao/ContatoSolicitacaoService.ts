import { api } from "../Api";
import { toast } from "react-toastify";

export interface IUsuarioSistema {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
}

export interface IUsuario {
  id: number;
  usuario_sistema: IUsuarioSistema;
  cpf: string;
  cnpj: string | null;
}

export interface IContatoSolicitacao {
  id: number;
  usuario: IUsuario;
  tipo: number;
  solicitacao: number;
}

export class ContatoSolicitacaoService {
  async getContatosBySolicitacao(solicitacaoId: string): Promise<IContatoSolicitacao[]> {
    try {
      const response = await api.get<{ data: IContatoSolicitacao[] }>(
        `/api/fluxo/solicitacao/${solicitacaoId}/buscar_contatos/`
      );
      return response.data.data;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao buscar contatos ❌");
      return [];
    }
  }
}