
import { api } from "@/services/Api";

export interface IUsuarioLog {
  id: number;
  usuario_sistema: {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
    email: string;
  };
  is_deleted: boolean;
  interno: boolean;
  assinatura?: string;
  cadastrado: boolean;
  cpf?: string;
  data_nascimento?: string;
  cnpj?: string | null;
  nome_fantasia?: string | null;
  tipo?: number | null;
  comprovante_inscricao_estadual?: string | null;
  contato: number;
  endereco: number;
}

export interface ILog {
  id: number;
  created_at: string;
  requerente: IUsuarioLog | null;
  procurador: IUsuarioLog | null;
  tecnico: IUsuarioLog | null;
  estagio: number;
  descricao: string;
  acao: number;
  solicitacao: number;
}

export class LogsService {
  async getLogsBySolicitacaoId(solicitacaoId: string | number): Promise<ILog[]> {
    try {
      const response = await api.get(`/api/fluxo/notificacoes/vizualizar_logs/?id=${solicitacaoId}`);
      return response.data.logs;
    } catch (error) {
      console.error("Erro ao buscar logs:", error);
      throw error;
    }
  }
}