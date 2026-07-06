import { api } from './Api';
import { toast } from 'react-toastify';

export interface Documento {
  id: number;
  item: string;
  Descricao: string;
  obrigatorio: boolean;
}

export interface Entidade {
  id: number;
  nome: string;
  descricao?: string;
  endereco?: number;
  secretaria_nome?: string;
  secreatria_sigla?: string;
  logo?: File | null;
  imagem?: File | null;
  prazos?: any;
  taxas?: any;
}

export interface Documentacao {
  id?: number;
  entidade: number;
  documentos: Documento[];
}

export interface EntidadeComDocumentacao {
  entidade: Entidade;
  documentacao: Documentacao;
}

export class EntidadeService {

  static async getEntidadesComDocumentacao(): Promise<EntidadeComDocumentacao[]> {
    try {
      const response = await api.get<EntidadeComDocumentacao[]>('/api/documentacoes/por_entidade/');
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar entidades:', error);
      throw error;
    }
  }

  static async getDocumentacaoEntidade(entidadeId: number): Promise<Documentacao> {
    try {
      const response = await api.get<Documentacao>(`/api/entidades/${entidadeId}/documentacao/`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar documentação da entidade:', error);
      throw error;
    }
  }

  static async atualizarDocumentacao(entidadeId: number, documentos: Documento[]): Promise<Documentacao> {
    try {
      const response = await api.put<Documentacao>(`/api/entidades/${entidadeId}/documentacao/`, {
        documentos
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao atualizar documentação:', error);
      throw error;
    }
  }

  static async adicionarDocumento(entidadeId: number, documento: Partial<Documento>): Promise<Documentacao> {
    try {
      const response = await api.post<Documentacao>(`/api/entidades/${entidadeId}/adicionar_documento/`, documento);
      return response.data;
    } catch (error) {
      console.error('Erro ao adicionar documento:', error);
      throw error;
    }
  }

  static async removerDocumento(entidadeId: number, documentoId: number): Promise<Documentacao> {
    try {
      const response = await api.delete<Documentacao>(`/api/entidades/${entidadeId}/remover_documento/`, {
        data: { documento_id: documentoId }
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao remover documento:', error);
      throw error;
    }
  }

  static async getLicenciamentosEntidade(entidadeId: number): Promise<any[]> {
    try {
      const response = await api.get<any[]>(`/api/entidades/${entidadeId}/licenciamentos/`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar licenciamentos da entidade:', error);
      throw error;
    }
  }

  static async getEntidades(): Promise<Entidade[]> {
    try {
      const response = await api.get<Entidade[]>('/api/entidades/');
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar entidades:', error);
      throw error;
    }
  }

  static async getEntidade(entidadeId: number): Promise<Entidade> {
    try {
      const response = await api.get<Entidade>(`/api/entidades/${entidadeId}/`);
      return response.data;
    } catch (error: any) {
      console.error('Erro ao buscar entidade:', error);
      toast.error(error.response?.data?.message || 'Erro ao buscar entidade ❌');
      throw error;
    }
  }

  static async atualizarEntidade(entidadeId: number, data: Partial<Entidade> & { nome_secretario?: string; assinatura_secretario?: File }): Promise<Entidade> {
    try {
      const hasFiles = !!data.logo || !!data.imagem || !!data.assinatura_secretario;

      if (hasFiles) {
        const formData = new FormData();
        if (typeof data.nome !== 'undefined') formData.append('nome', data.nome);
        if (typeof data.descricao !== 'undefined') formData.append('descricao', data.descricao ?? '');
        if (typeof data.endereco !== 'undefined') formData.append('endereco', String(data.endereco));
        if (typeof data.secretaria_nome !== 'undefined') formData.append('secretaria_nome', data.secretaria_nome ?? '');
        if (typeof data.secreatria_sigla !== 'undefined') formData.append('secreatria_sigla', data.secreatria_sigla ?? '');
        if (typeof data.nome_secretario !== 'undefined') formData.append('nome_secretario', data.nome_secretario ?? '');
        if (typeof data.prazos !== 'undefined') formData.append('prazos', typeof data.prazos === 'string' ? data.prazos : JSON.stringify(data.prazos ?? {}));
        if (typeof data.taxas !== 'undefined') formData.append('taxas', typeof data.taxas === 'string' ? data.taxas : JSON.stringify(data.taxas ?? {}));
        if (data.logo) formData.append('logo', data.logo);
        if (data.imagem) formData.append('imagem', data.imagem);
        if (data.assinatura_secretario) formData.append('assinatura_secretario', data.assinatura_secretario);

        const response = await api.patch(`/api/entidades/${entidadeId}/`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Entidade atualizada com sucesso ✅');
        return response.data as Entidade;
      } else {
        const payload: any = { ...data };
        if (typeof payload.prazos !== 'undefined' && typeof payload.prazos !== 'string') {
          payload.prazos = JSON.stringify(payload.prazos ?? {});
        }
        if (typeof payload.taxas !== 'undefined' && typeof payload.taxas !== 'string') {
          payload.taxas = JSON.stringify(payload.taxas ?? {});
        }

        delete payload.logo;
        delete payload.imagem;
        delete payload.assinatura_secretario;
        const response = await api.patch(`/api/entidades/${entidadeId}/`, payload);
        toast.success('Entidade atualizada com sucesso ✅');
        return response.data as Entidade;
      }
    } catch (error: any) {
      console.error('Erro ao atualizar entidade:', error);
      toast.error(error.response?.data?.message || 'Erro ao atualizar entidade ❌');
      throw error;
    }
  }

  static async getPrazos(): Promise<{
    "Prazos Processos": {
      "Licenciamentos Ambientais": Array<{ codigo_interno: string; tipo: string; vencimento: string }>;
      "Autorizacoes Ambientais": Array<{ codigo_interno: string; vencimento: string }>;
      "Dispensas de Licenciamento": Array<{ codigo_interno: string; vencimento: string }>;
    };
    "Prazos Pendências": Array<{ solicitacao_id: number; item: string; data_limite: string }>;
    "Prazos Condicionantes": Array<{ tipo_processo: string; codigo: number; condicionante: string; prazo: string }>;
    "Prazos Fiscalizações": {
      "Termos de Notificação": Array<{ fiscalizacao_id: number; data_emissao: string; prazo_correcao: string }>;
      "Termos de Advertência": Array<{ fiscalizacao_id: number; data_emissao: string; prazo_correcao: string }>;
      "Autos de Interdição/Embargo": Array<{ fiscalizacao_id: number; data_interdicao: string; prazo_correcao: string }>;
      "Multas": Array<{ fiscalizacao_id: number; data_emissao: string; prazo_correcao: string }>;
    };
  }> {
    try {
      const response = await api.get<any>('/api/entidades/prazos/');
      return response.data;
    } catch (error: any) {
      console.error('Erro ao buscar prazos:', error);
      if (error?.response?.status === 403) {
        toast.error('Sem autorização para consultar prazos');
      } else {
        toast.error(error.response?.data?.Mensagem || error.response?.data?.message || 'Erro ao buscar prazos ❌');
      }
      throw error;
    }
  }
}
