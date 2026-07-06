
import { api } from "./Api";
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

export interface IContato {
  id: number;
  usuario: IUsuario;
  tipo: number;
  licenciamento: number;
}

export class ContatoService {

  async getContatosByLicenciamento(licenciamentoId: string): Promise<IContato[]> {
    try {
      const response = await api.get<IContato[]>(`api/fluxo/licenciamentos/${licenciamentoId}/contatos/`);
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar contatos ❌");
      return [];
    }
  }
}