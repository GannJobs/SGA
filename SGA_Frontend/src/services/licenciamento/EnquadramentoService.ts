import { api } from "../Api";
import { toast } from "react-toastify";

export interface IDivisao {
  id: number;
  nome: string;
  grupos: IGrupo[];
}

export interface IGrupo {
  id: number;
  nome: string;
  atividades: IAtividade[];
}

export interface IAtividade {
  id: number;
  codigo: string;
  classes_licenciadas: string;
  nome?: string;
  subclasse: ISubclasse | null;
  unidade_medida: string;
  medidas: IMedida[];
  ppg: string;
  entidade_id: number | null;
  entidade_nome: string | null;
  tipologias: ITipologia[];
}

export interface ISubclasse {
  id: number;
  nome: string;
}

export interface IMedida {
  tamanho: string;
  min?: number;
  max?: number;
}

export interface ITipologia {
  id: number;
  nome: string;
}

export interface IEnquadramentoRequest {
  atividade_id: number;
  valor: number;
  entidade_id?: number;
}

export interface IEnquadramentoResponse {
  classe: string | null;
  obs: string;
  porte?: string;
  potencial_poluidor?: number;
  unidade_medida?: string;
}

export class EnquadramentoService {
  async getEnquadramentos(id: string | number): Promise<IDivisao[]> {
    try {
      const response = await api.get<IDivisao[]>(
        `api/fluxo/licenciamentos/enquadramentos/?id=${id}`
      );
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao carregar enquadramentos ❌");
      return [];
    }
  }

  async verificarEnquadramento(data: IEnquadramentoRequest): Promise<IEnquadramentoResponse | null> {
    try {
      const response = await api.post<IEnquadramentoResponse>(
        'api/fluxo/licenciamentos/enquadramento_licenca/',
        data
      );
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao verificar enquadramento ❌");
      return null;
    }
  }
}