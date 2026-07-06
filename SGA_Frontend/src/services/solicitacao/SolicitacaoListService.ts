import { api } from "../Api";
import { toast } from "react-toastify";

export interface ISolicitacaoList {
  id: number;
  requerente: number;
  entidade: number;
  tipo: number;
  descricao: string;
  status: 'Em Análise' | 'Aguardando Pagamento' | 'Deferido' | 'Indeferido';
  avaliador: number | null;
  endereco: number;
  created_at: string;
  updated_at: string;
  requerente_nome?: string;
  entidade_nome?: string;
  avaliador_nome?: string;
  endereco_completo?: string;
}

export interface IDashboardStats {
  total: number;
  licenciamento: number;
  deferidas: number;
  indeferidas: number;
  sem_decisao: number;
  aguardando_pagamento: number;
}

export interface IPaginacaoResponse<T> {
  pagina: number;
  total_pagina: number;
  quantidade_por_pagina: number;
  total_objetos: number;
  objetos: T[];
}

export class SolicitacaoListService {

  async getSolicitacoesPaginated(
    page: number = 1,
    quantidadePorPagina: number = 10
  ): Promise<any> {
    try {
      const response = await api.get<any>(
        'api/fluxo/solicitacao/',
        {
          params: {
            page,
            quantidade_por_pagina: quantidadePorPagina
          }
        }
      );

      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao carregar solicitações ❌");
      return {
        pagina: 1,
        total_pagina: 0,
        quantidade_por_pagina: quantidadePorPagina,
        total_objetos: 0,
        objetos: []
      };
    }
  }

  async getDashboardData(): Promise<{
    stats: IDashboardStats;
    solicitacoes: ISolicitacaoList[];
  }> {
    try {

      const response = await api.get<IPaginacaoResponse<ISolicitacaoList>>(
        'api/fluxo/solicitacao/',
        {
          params: {
            page: 1,
            quantidade_por_pagina: 100
          }
        }
      );

      const solicitacoes = response.data.objetos || [];

      const stats = this.calculateStats(solicitacoes, response.data.total_objetos);

      return { stats, solicitacoes };
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao carregar dashboard ❌");
      return {
        stats: {
          total: 0,
          licenciamento: 0,
          deferidas: 0,
          indeferidas: 0,
          sem_decisao: 0,
          aguardando_pagamento: 0
        },
        solicitacoes: []
      };
    }
  }

  private calculateStats(solicitacoes: ISolicitacaoList[], totalObjetos?: number): IDashboardStats {
    const stats: IDashboardStats = {
      total: totalObjetos ?? solicitacoes.length,
      licenciamento: 0,
      deferidas: 0,
      indeferidas: 0,
      sem_decisao: 0,
      aguardando_pagamento: 0
    };

    solicitacoes.forEach(sol => {

      switch (sol.tipo) {
        case 1:
          stats.licenciamento++;
          break;
      }

      const statusNormalizado = (sol.status || '').toLowerCase().trim();
      if (statusNormalizado === 'deferido' || statusNormalizado === 'deferida') {
        stats.deferidas++;
      } else if (statusNormalizado === 'indeferido' || statusNormalizado === 'indeferida') {
        stats.indeferidas++;
      } else if (statusNormalizado === 'aguardando_pagamento' || statusNormalizado === 'aguardando pagamento') {
        stats.aguardando_pagamento++;
      } else {
        stats.sem_decisao++;
      }
    });

    return stats;
  }

  async searchSolicitacoes(searchTerm: string): Promise<ISolicitacaoList[]> {
    try {
      const { solicitacoes } = await this.getDashboardData();

      if (!searchTerm.trim()) {
        return solicitacoes;
      }

      const term = searchTerm.toLowerCase();
      return solicitacoes.filter(sol =>
        sol.id.toString().toLowerCase().includes(term) ||
        sol.descricao.toLowerCase().includes(term) ||
        (sol.requerente_nome && sol.requerente_nome.toLowerCase().includes(term)) ||
        (sol.entidade_nome && sol.entidade_nome.toLowerCase().includes(term))
      );
    } catch (error) {
      console.error('Erro na busca:', error);
      return [];
    }
  }
}