import { api } from "../Api";
import { toast } from "react-toastify";

export interface IDocumentoApensado {
  id: number;
  anexo: {
    id: number;
    nome: string;
    arquivo: string;
    reference_id?: string;
  };
  item: string;
  apensado: boolean;
  solicitacao: number;
}

export type DocumentoApensadoTipo =
  | "solicitacao"
  | "licenciamento"
  | "fiscalizacao"
  | "multa"
  | "parecer";

export interface IDocumentoApensadoCreate {
  nome: string;
  arquivo: File;
  solicitacao_id?: number;
  licenciamento_id?: number;
  inexigibilidade_id?: number;
  dispensa_id?: number;
  autorizacao_id?: number;
  fiscalizacao_id?: number;
  multa_id?: number;
  parecer_id?: number;
}

export class DocumentoApensadoService {
  private getEndpoints(tipo: DocumentoApensadoTipo, id: string) {
    switch (tipo) {
      case "solicitacao":
        return {
          list: `api/fluxo/solicitacao/documentos_apensados/?id_solicitacao=${id}`,
          create: `api/fluxo/solicitacao/${id}/documento_apensados_create/`,
          delete: `api/fluxo/solicitacao/documento_apensados_delete/`,
        };
      case "licenciamento":
        return {
          list: `api/fluxo/licenciamento/documentos_apensados/?id_licenciamento=${id}`,
          create: `api/fluxo/licenciamento/${id}/documento_apensados_create/`,
          delete: `api/fluxo/licenciamento/documento_apensados_delete/`,
        };
      case "fiscalizacao":
        return {
          list: `api/fluxo/fiscalizacoes/${id}/documentos_apensados/`,
          create: `api/fluxo/fiscalizacoes/${id}/documento_apensados_create/`,
          delete: `api/fluxo/fiscalizacoes/documento_apensados_delete/`,
        };
      case "multa":
        return {
          list: `api/fluxo/multas/${id}/documentos_apensados/`,
          create: `api/fluxo/multas/${id}/documento_apensados_create/`,
          delete: `api/fluxo/multas/documento_apensados_delete/`,
        };
      case "parecer":
        return {
          list: `api/fluxo/pareceres/${id}/documentos_apensados/`,
          create: `api/fluxo/pareceres/${id}/documento_apensados_create/`,
          delete: `api/fluxo/pareceres/documento_apensados_delete/`,
        };
      default:
        throw new Error(`Tipo de documento apensado não suportado: ${tipo}`);
    }
  }

  private normalizarResposta(response: any): IDocumentoApensado[] {
    if (Array.isArray(response?.data)) {
      return response.data;
    }

    if (response?.data && Array.isArray(response.data.Documentos)) {
      return response.data.Documentos;
    }

    return [];
  }

  async getDocumentosApensados(id: string, tipo: DocumentoApensadoTipo): Promise<IDocumentoApensado[]> {
    try {
      const endpoints = this.getEndpoints(tipo, id);
      const response = await api.get<any>(endpoints.list);
      return this.normalizarResposta(response);
    } catch (error: any) {
      if (error.response?.status === 404) {
        return [];
      }

      toast.error(error.response?.data?.message || "Erro ao buscar documentos apensados ❌");
      return [];
    }
  }

  async createDocumentoApensado(tipo: DocumentoApensadoTipo, id: string, data: IDocumentoApensadoCreate): Promise<any> {
    const formData = new FormData();
    formData.append("nome", data.nome);
    formData.append("arquivo", data.arquivo);

    try {
      const endpoints = this.getEndpoints(tipo, id);
      const response = await api.post(endpoints.create, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      toast.success("Documento apensado criado com sucesso!");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao criar documento apensado ❌");
      return null;
    }
  }

  async deleteDocumentoApensado(tipo: DocumentoApensadoTipo, id_anexo: number): Promise<any> {
    try {
      const endpoints = this.getEndpoints(tipo, "");
      const response = await api.delete(endpoints.delete, {
        data: { id_anexo },
      });
      toast.success("Documento apensado deletado com sucesso!");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao deletar documento apensado ❌");
      return null;
    }
  }
}