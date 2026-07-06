import { api } from "../Api";
import { toast } from "react-toastify";

export interface IFiscalizacaoList {
  id: number;
  entidade_nome: string;
  requerente_nome: string;
  fiscalizado_nome: string;
  data_inicio: string;
  data_fim?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface IDashboardStats {
  total: number;
  em_andamento: number;
  finalizadas: number;
}

export class FiscalizacaoListService {
  async getDashboardData(): Promise<{ stats: IDashboardStats; fiscalizacoes: IFiscalizacaoList[] }> {
    try {
      const response = await api.get<{ Fiscalizacoes: any[] }>('/api/fluxo/fiscalizacoes/');
      return this.transformDashboardData(response.data);
    } catch (error: any) {
      console.error('Erro detalhado:', error);
      toast.error(error.response?.data?.Mensagem || "Erro ao carregar dados do dashboard ❌");
      return { stats: this.getEmptyStats(), fiscalizacoes: [] };
    }
  }

  private transformDashboardData(apiData: { Fiscalizacoes: any[] }): { stats: IDashboardStats; fiscalizacoes: IFiscalizacaoList[] } {
    if (!apiData.Fiscalizacoes || !Array.isArray(apiData.Fiscalizacoes)) {
      console.warn('Fiscalizacoes não é um array ou não existe');
      return { stats: this.getEmptyStats(), fiscalizacoes: [] };
    }

    const fiscalizacoes: IFiscalizacaoList[] = apiData.Fiscalizacoes.map((item: any) => {

      const entidadeNome = typeof item.entidade === 'string' ? item.entidade : item.entidade?.nome || 'Não informado';
      const responsavelNome = typeof item.responsavel === 'string' ? item.responsavel : item.responsavel?.nome || 'Não informado';
      const fiscalizadoNome = typeof item.fiscalizado === 'string' ? item.fiscalizado : item.fiscalizado?.usuario_sistema.first_name || 'Não informado';

      const rawStatus: string = item.status || this.getStatus(item);

      return {
        id: item.id || 0,
        entidade_nome: entidadeNome,
        requerente_nome: responsavelNome,
        fiscalizado_nome: fiscalizadoNome,
        data_inicio: item.data_inicio || new Date().toISOString().split('T')[0],
        data_fim: item.data_fim || undefined,
        status: rawStatus,
        created_at: item.created_at || new Date().toISOString(),
        updated_at: item.updated_at || new Date().toISOString(),
      };
    });

    const stats: IDashboardStats = {
      total: fiscalizacoes.length,
      em_andamento: fiscalizacoes.filter(f => this.normalizeStatus(f.status) === 'em_andamento').length,
      finalizadas: fiscalizacoes.filter(f => {
        const s = this.normalizeStatus(f.status);
        return s === 'concluida' || s === 'cancelada';
      }).length
    };

    return { stats, fiscalizacoes };
  }

  private getEmptyStats(): IDashboardStats {
    return {
      total: 0,
      em_andamento: 0,
      finalizadas: 0
    };
  }

  private normalizeStatus(status?: string): string {
    if (!status) return 'pendente';
    const key = this.normalizeKey(status);

    switch (key) {
      case 'em_andamento':
      case 'andamento':
        return 'em_andamento';
      case 'concluida':
      case 'concluido':
        return 'concluida';
      case 'cancelada':
      case 'cancelado':
        return 'cancelada';
      default:
        return key;
    }
  }

  private normalizeKey(s: string): string {
    return this.removeAccents(s).toLowerCase().trim().replace(/\s+/g, '_');
  }

  private removeAccents(s: string): string {
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  private getStatus(fiscalizacao: any): string {
    if (fiscalizacao.data_fim) return 'FINALIZADA';
    if (fiscalizacao.data_inicio) return 'EM_ANDAMENTO';
    return 'PENDENTE';
  }
}