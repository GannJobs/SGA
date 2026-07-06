import { api } from "./Api";
import { toast } from "react-toastify";

interface IPrazo {
  id: number;
  nome: string;
  prazo: number;
}

interface IEntidade {
  id: number;
  nome: string;
  cidade_nome: string;
  estado_nome: string;
  taxas: ITaxa[];
  prazos: IPrazo[];
}

interface ITaxa {
  id: number;
  nome: string;
  valor: number;
  tipo?: number;
  tipoL?: number;
  porte?: string;
}

export interface IDocumentoItem {
  item: string;
  Descricao: string;
  obrigatorio: boolean;
  id: number;
}

export interface IDocumentoLista {
  id: number;
  documento: {
    id: number;
    documentos: IDocumentoItem[];
    entidade: number;
  };
  licenciamento: number;
}

export interface IAnexo {
  id: number;
  nome: string;
  arquivo: string;
  reference_id?: string;
}

export interface IDocumentoEnviado {
  id: number;
  anexo: IAnexo;
  item: string;
  licenciamento: number;
}

export interface IDocumentosResponse {
  "Lista Documentos": IDocumentoLista;
  "Documentos": IDocumentoEnviado[];
}

interface IDocumentoUploadSolicitacao {
  file: File;
  item: string;
  descricao?: string;
  obrigatorio?: boolean;
}

interface IDocumentoUploadMapeamento {
  file: File;
}

export interface IPendenciaData {
  licenciamento_id: number;
  item: string;
  justificativa: string;
  data_limite: string;
}

export interface IPendenciaResponse {
  status: 'success' | 'pendencia_existente';
}

export interface IEstado {
  id: number;
  nome: string;
}

export interface ICidade {
  id: number;
  estado: IEstado;
  nome: string;
}

export interface IEstadosCidadesResponse {
  estados: Array<{
    estado: IEstado;
    cidades: ICidade[];
  }>;
}

export class LocalizacaoService {
  async getEstadosCidades(): Promise<IEstadosCidadesResponse | null> {
    try {
      const response = await api.get<IEstadosCidadesResponse>(`api/entidades/estadosCidades/`);
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar estados e cidades ❌");
      return null;
    }
  }
}

export class EntidadeService {
  async getEntidades(): Promise<IEntidade[] | null> {
    try {
      const response = await api.get<IEntidade[]>(`api/entidades/`);
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar municípios ❌");
      return null;
    }
  }

  async getProcessos(entidadeId: string): Promise<any> {
    try {
      const response = await api.get<any>(`api/entidades/${entidadeId}/processos/`);
      return response.data;
    } catch (error: any) {
      console.error('Erro ao buscar processos da entidade:', error);
      return null;
    }
  }
}

export class DocumentoService {
  async getDocumentosByLicenciamento(licenciamentoId: string): Promise<IDocumentosResponse | null> {
    try {
      const response = await api.get<IDocumentosResponse>(`api/fluxo/licenciamentos/${licenciamentoId}/documentos/`);
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar documentos ❌");
      return null;
    }
  }

  async getDocumentosByEntidade(entidadeId: string): Promise<any | null> {
    try {
      const response = await api.get<any>(`api/fluxo/solicitacao/documentos_entidade/?id_entidade=${entidadeId}`);
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar documentos da entidade ❌");
      return null;
    }
  }

  async uploadDocumento(licenciamentoId: string, documentoItem: IDocumentoItem, file: File): Promise<any> {
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("item", documentoItem.item);
      formData.append("descricao", documentoItem.Descricao);
      formData.append("obrigatorio", String(documentoItem.obrigatorio));
      await api.post(`api/fluxo/licenciamentos/${licenciamentoId}/upload_documento/`, formData);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao enviar documento ❌");
      throw error;
    }
  }

  async uploadDocumentoSolicitacaoDocs(licenciamentoId: string, documentoItem: IDocumentoItem, file: File): Promise<any> {
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("item", documentoItem.item);
      formData.append("descricao", documentoItem.Descricao);
      formData.append("obrigatorio", String(documentoItem.obrigatorio));
      await api.post(`api/fluxo/solicitacao/${licenciamentoId}/upload_documento/`, formData);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao enviar documento ❌");
      throw error;
    }
  }

  async uploadDocumentoSolicitacao(idSolicitacao: number | string, docsItens: IDocumentoUploadSolicitacao[] = []): Promise<any> {
    try {
      const documentosValidos = docsItens.filter((item) => item?.file instanceof File && Boolean(item.item));
      if (documentosValidos.length === 0) {
        return null;
      }

      const formData = new FormData();

      const payload = {
        documentos: documentosValidos.map((item) => ({
          item: item.item,
          descricao: item.descricao || "",
          obrigatorio: Boolean(item.obrigatorio)
        }))
      };

      formData.append("payload", JSON.stringify(payload));

      documentosValidos.forEach((item, index) => {
        formData.append(`anexo_${index}`, item.file);
      });

      await api.post(`api/fluxo/solicitacao/${idSolicitacao}/enviar_documentos/`, formData);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao enviar documento ❌");
      throw error;
    }
  }

  async uploadDocumentoEmpreediento(idSolicitacao: number | string, docsItens: IDocumentoUploadMapeamento[] = []): Promise<any> {
    try {
      const documentosValidos = docsItens.filter((item) => item?.file instanceof File);
      if (documentosValidos.length === 0) {
        return null;
      }

      const formData = new FormData();

      const payload = {
        documentos: documentosValidos.map((item) => ({
          item: item.file.name,
          descricao: item.file.name,
          obrigatorio: false
        }))
      };

      formData.append("payload", JSON.stringify(payload));

      documentosValidos.forEach((item, index) => {
        formData.append(`anexo_${index}`, item.file);
      });
      await api.post(`api/fluxo/solicitacao/${idSolicitacao}/enviar_mapeamento/`, formData);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao enviar documento ❌");
      throw error;
    }
  }

  async criarPendencia(pendenciaData: IPendenciaData): Promise<IPendenciaResponse> {
    try {
      const response = await api.post<IPendenciaResponse>('api/fluxo/pendencias/', pendenciaData);
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 409) {
        return { status: 'pendencia_existente' };
      }
      toast.error(error.response?.data?.message || "Erro ao criar pendência ❌");
      throw error;
    }
  }

  async criarPendenciaSolicitacao(pendenciaData: IPendenciaData): Promise<IPendenciaResponse> {
    return this.criarPendencia(pendenciaData);
  }

  async getDocumentacaoBySolicitacao(idDoc: string): Promise<any> {
    try {
      const response = await api.get<any>(`api/fluxo/solicitacao/documentos/?id_solicitacao=${idDoc}`);
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar documentos ❌");
      return null;
    }
  }

  async getDocumentacaoByLicenciamento(idDoc: string): Promise<any> {
    try {
      const response = await api.get<any>(`api/fluxo/licenciamento/documentos/?id_licenciamento=${idDoc}`);
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar documentos ❌");
      return null;
    }
  }

  async getDocumentacaoByFiscalizacao(idDoc: string): Promise<any> {
    try {
      const response = await api.get<any>(`api/fluxo/fiscalizacoes/${idDoc}/documentos/`);
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar documentos ❌");
      return null;
    }
  }

  async getDocumentacaoByMulta(idDoc: string): Promise<any> {
    try {
      const response = await api.get<any>(`api/fluxo/multas/${idDoc}/documentos/`);
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar documentos ❌");
      return null;
    }
  }

  async getDocumentacaoByParecer(idDoc: string): Promise<any> {
    try {
      const response = await api.get<any>(`api/fluxo/pareceres/${idDoc}/documentos/`);
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar documentos ❌");
      return null;
    }
  }
}