
import { api } from "../Api";
import { toast } from "react-toastify";

export interface IMulta {
  id: number;
  fiscalizacao: {
    id: number;
    entidade: {
      id: number;
      nome: string;
    };
    fiscalizado: {
      id: number;
      nome: string;
      cpf?: string;
      cnpj?: string;
    };
  };
  tecnico: {
    id: number;
    nome: string;
  };
  auto_infracao?: {
    id: number;
    descricao_fatos: string;
    artigos_infraccionados: string;
    data_lavratura: string;
    valor_multa_base: number;
    corrigido: boolean;
    tecnico: string;
  };
  valor: number;
  data_cobranca?: string;
  data_vencimento?: string;
  status: 'PENDENTE' | 'CONTESTADA' | 'CANCELADA' | 'FINALIZADA' | 'VENCIDA';
  fundamentacao_legal: string;
  contestacao?: IContestacaoMulta;
  created_at: string;
  updated_at: string;
  solicitacao: number;
}

export interface IContestacaoMulta {
  id: number;
  fiscalizacao: number;
  multa: number;
  data_contestacao: string;
  justificativa: string;
  status: 'PENDENTE' | 'APROVADA' | 'REJEITADA';
  resposta?: string;
  created_at: string;
  updated_at: string;
}

export interface IParecerJuridico {
  id: number;
  fiscalizacao: number;
  data_parecer: string;
  conteudo: string;
  justificativa_legal: string;
  advogado_responsavel: string;
  created_at: string;
  updated_at: string;
}

export class MultaService {
  async getMultaById(id: string): Promise<IMulta> {
    try {
      const response = await api.get<any>(`api/fluxo/multas/${id}/`);
      return this.transformMultaData(response.data.Multa || response.data);
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Multa não encontrada ❌");
      throw error;
    }
  }

  private transformMultaData(apiData: any): IMulta {
    const fiscalizacao = apiData.fiscalizacao || {};
    const solicitacao = fiscalizacao.solicitacao || {};
    const autoInfracao = apiData.auto_infracao || {};
    const fiscalizadoRaw = fiscalizacao.fiscalizado;


    const fiscalizadoNome = (() => {
      if (!fiscalizadoRaw) return "Fiscalizado não informado";
      if (typeof fiscalizadoRaw === "string") return fiscalizadoRaw || "Fiscalizado não informado";

      const fiscalizado = fiscalizadoRaw;
      const usuarioSistema = fiscalizado.usuario_sistema || {};
      const nomeCompleto = [usuarioSistema.first_name, usuarioSistema.last_name]
        .filter(Boolean)
        .join(" ")
        .trim();

      return (
        fiscalizado.nome_fantasia ||
        nomeCompleto ||
        usuarioSistema.username ||
        fiscalizado.cpf ||
        fiscalizado.cnpj ||
        "Fiscalizado não informado"
      );
    })();

    const fiscalizadoCpf = (() => {
      if (!fiscalizadoRaw || typeof fiscalizadoRaw === "string") return undefined;
      return typeof fiscalizadoRaw.cpf === "string" ? fiscalizadoRaw.cpf : undefined;
    })();

    const fiscalizadoCnpj = (() => {
      if (!fiscalizadoRaw || typeof fiscalizadoRaw === "string") return undefined;
      return typeof fiscalizadoRaw.cnpj === "string" ? fiscalizadoRaw.cnpj : undefined;
    })();
    
    return {
      id: apiData.id || 0,
      fiscalizacao: {
        id: fiscalizacao.id || 0,
        entidade: {
          id: 0,
          nome: fiscalizacao.entidade || solicitacao.entidade || "Entidade não informada"
        },
        fiscalizado: {
          id: typeof fiscalizadoRaw === "object" && fiscalizadoRaw ? (fiscalizadoRaw.id || 0) : 0,
          nome: fiscalizadoNome,
          ...(fiscalizadoCpf ? { cpf: fiscalizadoCpf } : {}),
          ...(fiscalizadoCnpj ? { cnpj: fiscalizadoCnpj } : {})
        }
      },
      tecnico: {
        id: 0,
        nome: apiData.tecnico || "Técnico não informado"
      },
      auto_infracao: apiData.auto_infracao ? {
        id: autoInfracao.id || 0,
        descricao_fatos: autoInfracao.descricao_fatos || "Descrição não disponível",
        artigos_infraccionados: autoInfracao.artigos_infraccionados || "Artigos não especificados",
        data_lavratura: autoInfracao.data_lavratura || "",
        valor_multa_base: parseFloat(autoInfracao.valor_multa_base) || 0,

        corrigido: !!autoInfracao.corrigido,
        tecnico: autoInfracao.tecnico || ""
      } : undefined,
      valor: parseFloat(apiData.valor) || 0,
      data_cobranca: apiData.data_cobranca || undefined,
      data_vencimento: apiData.data_vencimento || undefined,
      status: this.normalizarStatus(apiData.status),
      fundamentacao_legal: apiData.fundamentacao_legal || "",
      created_at: apiData.created_at || new Date().toISOString().split('T')[0],
      updated_at: apiData.updated_at || new Date().toISOString().split('T')[0],
    };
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

  async finalizarMulta(id: string, decisao: 'finalizada' | 'cancelada'): Promise<boolean> {
    try {
      await api.post(`api/fluxo/multas/${id}/finalizar_multa/`, { decisao });
      const msg = decisao === 'finalizada'
        ? "Multa finalizada com sucesso! ✅"
        : "Multa cancelada com sucesso! ✅";
      toast.success(msg);
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao finalizar multa ❌");
      return false;
    }
  }

  async contestarMulta(multaId: string, justificativa: string): Promise<IContestacaoMulta> {
    try {
      const response = await api.post<IContestacaoMulta>(
        `api/fluxo/multas/${multaId}/contestarMulta/`,
        { justificativa }
      );
      toast.success("Multa contestada com sucesso ✅");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao contestar multa ❌");
      throw error;
    }
  }

  async getContestacao(multaId: string): Promise<IContestacaoMulta | null> {
    try {
      const response = await api.get<IContestacaoMulta>(
        `api/fluxo/multas/${multaId}/contestacao/`
      );
      return response.data;
    } catch (error: any) {
      if (error.response?.status !== 404) {
        toast.error(error.response?.data?.Mensagem || "Erro ao buscar contestação ❌");
      }
      return null;
    }
  }
}