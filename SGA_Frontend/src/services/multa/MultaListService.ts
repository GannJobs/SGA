
import { api } from "../Api";
import { toast } from "react-toastify";

export interface IMultaList {
  id: number;
  fiscalizacao_id: number;
  fiscalizacao_codigo: string;
  entidade_nome: string;
  fiscalizado_nome: string;
  valor: number;
  data_cobranca?: string;
  data_vencimento?: string;
  status: string;
  created_at: string;
  updated_at: string;
  fundamentacao_legal: string;
  auto_infracao: number;
  tecnico: string;
}

export interface IDashboardStatsMulta {
  total: number;
  pendente: number;
  contestada: number;
  cancelada: number;
  finalizada: number;
  vencida: number;
  valor_total: number;
}

export class MultaListService {
  async getDashboardData(): Promise<{ stats: IDashboardStatsMulta; multas: IMultaList[] }> {
    try {
      const response = await api.get<{ Multas: any[] }>('api/fluxo/multas/');
      return this.transformDashboardData(response.data);
    } catch (error: any) {
      console.error("Erro detalhado:", error);
      toast.error(error.response?.data?.Mensagem || "Erro ao carregar dados de multas ❌");
      return { stats: this.getEmptyStats(), multas: [] };
    }
  }

  private transformDashboardData(apiData: { Multas: any[] }): { stats: IDashboardStatsMulta; multas: IMultaList[] } {
    if (!apiData.Multas || !Array.isArray(apiData.Multas)) {
      console.warn("Dados da API inválidos ou vazios:", apiData);
      return { stats: this.getEmptyStats(), multas: [] };
    }

    const multas: IMultaList[] = apiData.Multas.map((item: any) => {

      const statusNormalizado = this.normalizarStatus(item.status);
      

      const fiscalizacao = item.fiscalizacao || {};
      const solicitacao = fiscalizacao.solicitacao || {};
      const fiscalizado = fiscalizacao.fiscalizado || {};

      const usuarioSistema = fiscalizado.usuario_sistema || {};
      const nomeCompleto = [usuarioSistema.first_name, usuarioSistema.last_name]
        .filter(Boolean)
        .join(" ")
        .trim();
      const fiscalizadoNome =
        fiscalizado.nome_fantasia ||
        nomeCompleto ||
        usuarioSistema.username ||
        fiscalizado.cpf ||
        "Fiscalizado não informado";

      const autoInfracaoId = item.auto_infracao?.id ?? 0;
      
      return {
        id: item.id || 0,
        fiscalizacao_id: fiscalizacao.id || 0,
        fiscalizacao_codigo: `FISC-${fiscalizacao.id || 'Não informado'}`,
        entidade_nome: fiscalizacao.entidade || solicitacao.entidade || "Entidade não informada",

        fiscalizado_nome: fiscalizadoNome,
        valor: parseFloat(item.valor) || 0,
        data_cobranca: item.data_cobranca || undefined,
        data_vencimento: item.data_vencimento || undefined,
        status: statusNormalizado,
        fundamentacao_legal: item.fundamentacao_legal || "",
        auto_infracao: autoInfracaoId,
        tecnico: item.tecnico || "",
        created_at: item.created_at || new Date().toISOString().split('T')[0],
        updated_at: item.updated_at || new Date().toISOString().split('T')[0],
      };
    });

    const stats = this.calcularStats(multas);
    
    return { stats, multas };
  }

  private normalizarStatus(status: string): 'PENDENTE' | 'CONTESTADA' | 'CANCELADA' | 'FINALIZADA' | 'VENCIDA' {
    if (!status) return 'PENDENTE';
    switch (status.toUpperCase()) {
      case 'PENDENTE':              return 'PENDENTE';
      case 'CONTESTADA':            return 'CONTESTADA';
      case 'CANCELADA':             return 'CANCELADA';
      case 'FINALIZADA':            return 'FINALIZADA';
      case 'VENCIDA':               return 'VENCIDA';
      case 'PAGA':
      case 'AGUARDANDO PAGAMENTO':  return 'FINALIZADA';
      default:                      return 'PENDENTE';
    }
  }

  private calcularStats(multas: IMultaList[]): IDashboardStatsMulta {
    return {
      total:      multas.length,
      pendente:   multas.filter(m => m.status === 'PENDENTE').length,
      contestada: multas.filter(m => m.status === 'CONTESTADA').length,
      cancelada:  multas.filter(m => m.status === 'CANCELADA').length,
      finalizada: multas.filter(m => m.status === 'FINALIZADA').length,
      vencida:    multas.filter(m => m.status === 'VENCIDA').length,
      valor_total: multas.reduce((total, multa) => total + multa.valor, 0),
    };
  }

  private getEmptyStats(): IDashboardStatsMulta {
    return { total: 0, pendente: 0, contestada: 0, cancelada: 0, finalizada: 0, vencida: 0, valor_total: 0 };
  }
}