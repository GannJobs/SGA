
import { api } from "./Api";
import { toast } from "react-toastify";

export interface IUnidadeMedidaCategoria {
  nome: string;
  minimo: number | null;
  maximo: number | null;
}

export interface IAtividade {
  id: string;
  nome: string;
  unidade_medida?: {
    categorias: IUnidadeMedidaCategoria[];
  };
  ppg: string;
}

export interface ISubclasse {
  id: string;
  nome: string;
  subclasse: any;
  atividades: IAtividade[];
}

export interface IClasse {
  id: string;
  nome: string;
  subclasse: any;
  atividades: IAtividade[];
}

export interface IGrupo {
  id: string;
  nome: string;
  classes: IClasse[];
}

export interface IDivisao {
  id: string;
  nome: string;
  grupos: IGrupo[];
}

export interface IPotencialPoluidorResponse {
  atividade: IAtividade;
  potencial_poluidor: number;
  porte: string;
}

export class AtividadeService {

  async getEstruturaAtividades(): Promise<IDivisao[]> {
    try {
      const response = await api.get<IDivisao[]>('api/fluxo/licenciamentos/enquadramentos/');
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar atividades ❌");
      return [];
    }
  }

  async calcularPotencialPoluidor(atividadeId: string, valor: number): Promise<IPotencialPoluidorResponse | null> {
    try {
      const response = await api.post<IPotencialPoluidorResponse>(
        'api/fluxo/licenciamentos/enquadramento_licenca/',
        {
          atividade_id: atividadeId,
          valor: valor
        }
      );
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao calcular potencial poluidor ❌");
      return null;
    }
  }
}