import { api } from "../Api";
import { toast } from "react-toastify";

export interface IEndereco {
  id: number;
  logradouro: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cep: string;
  cidade: string | { id: number; nome: string };
  estado: string | { id: number; nome: string };
  cidade_str?: string | null;
  estado_str?: string | null;
}

export interface IFiscalizado {
  id: number;
  cpf: string | null;
  cnpj: string | null;
  nome_fantasia: string | null;
  usuario_sistema?: {
    id: number;
    username: string;
    first_name: string;
    email: string;
  };
  contato?: {
    id: number;
    telefone: string;
    celular: string;
  };
  endereco?: IEndereco;
  cadastrado: boolean;
}

export interface IFiscalizacao {
  id: number;
  data_inicio: string;
  data_fim?: string;
  entidade: string;
  responsavel?: any;
  fiscalizado: IFiscalizado;
  endereco: IEndereco;
  coordenadas: {
    lat: number;
    lng: number;
  };
  justificativa: string;
  status: string;
  ativo: boolean;
  decisao: any | null;
  created_at: string;
  updated_at: string;
  documentos?: IDocumentoFiscalizacao[];
}

export interface IDocumentoFiscalizacao {
  id: number;
  item: string;
  anexo?: {
    id?: number;
    nome: string;
    arquivo?: string;
    reference_id?: string;
  };
}

export class DadosFiscalizacaoService {
  private normalizarAnexoDocumento(d: any): IDocumentoFiscalizacao["anexo"] {
    const origem = d?.anexo_detail || d?.anexo || null;

    if (typeof origem === "string") {
      return {
        nome: d?.item || "documento",
        arquivo: origem,
      };
    }

    if (typeof origem === "object" && origem !== null) {
      return {
        id: origem.id,
        nome: origem.nome || d?.item || "documento",
        arquivo: origem.arquivo,
        reference_id: origem.reference_id,
      };
    }

    if (typeof d?.arquivo === "string" && d.arquivo) {
      return {
        nome: d?.item || "documento",
        arquivo: d.arquivo,
        reference_id: d?.reference_id,
      };
    }

    return undefined;
  }

  async getFiscalizacaoById(id: string): Promise<IFiscalizacao> {
    try {

      const response = await api.get<any>(
        `/api/fluxo/fiscalizacoes/${id}/`
      );

      let enderecoData = null;
      try {
        const enderecoResponse = await api.get<any>(
          `/api/fluxo/fiscalizacoes/${id}/buscar_endereco/`
        );
        enderecoData = enderecoResponse.data.data;
      } catch (enderecoError) {

      }

      const fiscalizacaoData = response.data.Fiscalizacao || response.data;
      const documentosData: IDocumentoFiscalizacao[] = (response.data?.Documentos || []).map((d: any) => ({
        id: d.id,
        item: d.item,
        anexo: this.normalizarAnexoDocumento(d),
      }));
      const transformedData = this.transformFiscalizacaoData(fiscalizacaoData, enderecoData, documentosData);

      return transformedData;

    } catch (error: any) {
      console.error('Erro detalhado:', error);

      throw error;
    }
  }

  async patchFiscalizacao(id: string, data: any): Promise<IFiscalizacao> {
    try {

      const response = await api.patch<any>(
        `/api/fluxo/fiscalizacoes/${id}/`,
        data,
        {
          headers: { 'Content-Type': 'multipart/form-data' }
        }
      );

      toast.success("Fiscalização atualizada com sucesso ✅");

      const fiscalizacaoData = response.data.Fiscalizacao || response.data;
      const documentosData: IDocumentoFiscalizacao[] = (response.data?.Documentos || []).map((d: any) => ({
        id: d.id,
        item: d.item,
        anexo: this.normalizarAnexoDocumento(d),
      }));

      return this.transformFiscalizacaoData(fiscalizacaoData, null, documentosData);
    } catch (error: any) {
      console.error('Erro ao atualizar fiscalização (PATCH):', error);
      toast.error(error.response?.data?.Erro || "Erro ao atualizar fiscalização ❌");
      throw error;
    }
  }

  private transformFiscalizacaoData(apiData: any, enderecoFisc: any, documentosData?: IDocumentoFiscalizacao[]): IFiscalizacao {
    return {
      ...apiData,

      entidade: apiData.entidade || 'Não informado',
      responsavel: apiData.responsavel || null,

      fiscalizado: {
        ...apiData.fiscalizado,
        nome: apiData.fiscalizado?.usuario_sistema?.first_name || apiData.fiscalizado?.nome_fantasia || 'Não informado'
      },

      endereco: this.transformEnderecoData(apiData.endereco || enderecoFisc),

      coordenadas: {
        lat: apiData.coordenadas?.lat || 0,
        lng: apiData.coordenadas?.lng || 0
      },

      documentos: documentosData || []
    };
  }

  private transformEnderecoData(enderecoData: any): IEndereco {
    if (!enderecoData) {
      return { id: 0, logradouro: 'Não informado', numero: '', bairro: '', cep: '', cidade: '', estado: '' };
    }

    return {
      id: enderecoData.id,
      logradouro: enderecoData.logradouro,
      numero: enderecoData.numero,
      complemento: enderecoData.complemento,
      bairro: enderecoData.bairro,
      cep: enderecoData.cep,

      cidade: enderecoData.cidade || enderecoData.cidade_str || '',
      estado: enderecoData.estado || enderecoData.estado_str || '',
      cidade_str: enderecoData.cidade_str,
      estado_str: enderecoData.estado_str
    };
  }

  async uploadDocumentoFiscalizacao(id: string, nome: string, arquivo: File): Promise<IDocumentoFiscalizacao | null> {
    try {
      const formData = new FormData();
      formData.append('nome', nome);
      formData.append('arquivo', arquivo);
      const response = await api.post<any>(
        `/api/fluxo/fiscalizacoes/${id}/create_documentos_fiscalizacao/`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      const d = response.data?.Documento || response.data;
      return {
        id: d.id,
        item: d.item,
        anexo: this.normalizarAnexoDocumento(d),
      };
    } catch (error: any) {
      console.error('Erro ao enviar documento da fiscalização:', error);
      toast.error(error.response?.data?.Mensagem || 'Erro ao enviar documento ❌');
      return null;
    }
  }

  async deleteDocumentoFiscalizacao(documentoId: number): Promise<boolean> {
    try {
      await api.post(`/api/fluxo/fiscalizacoes/delete_documentos_fiscalizacao/`, { id: documentoId });
      toast.success('Documento excluído com sucesso ✅');
      return true;
    } catch (error: any) {
      console.error('Erro ao excluir documento da fiscalização:', error);
      toast.error(error.response?.data?.Mensagem || 'Erro ao excluir documento ❌');
      return false;
    }
  }

  async buscarFiscalizadoPorDocumento(documento: string): Promise<any> {
    const response = await api.get(`/fiscalizados/buscar?documento=${documento}`);
    return response.data;
  }
}