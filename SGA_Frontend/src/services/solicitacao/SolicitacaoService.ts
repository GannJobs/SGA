import { api } from "../Api";
import { toast } from "react-toastify";

export interface ISolicitacao {
  id: number;
  requerente: number;
  entidade: number;
  tipo: number;
  descricao: string;
  status: 'Em Análise' | 'Aguardando Pagamento' | 'Deferido' | 'Indeferido';
  paga: boolean;
  avaliador: number | null;
  endereco: number;
  created_at: string;
  updated_at: string;
  requerente_nome?: string;
  entidade_nome?: string;
  avaliador_nome?: string;
  endereco_completo?: string;
}

export interface ISolicitacaoEnquadramento {
  id: number;
  solicitacao: number;
  atividade: string;
  classe: string;
  porte: string;
}

export interface ISolicitacaoWithEnquadramento extends ISolicitacao {
  enquadramento?: ISolicitacaoEnquadramento;
  coordenadas?: {
    latitude: string;
    longitude: string;
  };
  geobahia: string;
}

export interface ISolicitacaoCreate {
  tipo: number;
  descricao: string;
  entidade_id?: string;

  taxa_ocupacao?: string;
  area_ampliada?: string;
  area_total?: string;
  area_construida?: string;
  area_sistema_tratamento?: string;
  numero_lotes?: string;
  endereco: {
    logradouro: string;
    numero: string;
    complemento?: string;
    bairro: string;
    cep: string;
    municipio: string;
    uf: string;
    entidade_id?: string;
  };
  categoria?: number;
  requerente?: {
    cpf?: string;
    cnpj?: string;
    nome_fantasia?: string;
    data_nascimento?: string;
    tipo_estabelecimento?: number;
    comprovante_inscricao_estadual?: File | null;
    contato?: {
      telefone: string;
      celular: string;
    };
    endereco?: {
      logradouro: string;
      numero: string;
      complemento?: string;
      bairro: string;
      cep: string;
      municipio: string;
      uf: string;
    };
  };
  atividade_id?: string;
  atividade_inexigivel_id?: string;
  classe?: string;
  porte?: string;
  quantidade?: string;
  tipo_certidao?: number;
  arquivo_certidao?: File;
  categoria_supressao?: number;
  tipo_licenciamento?: number;
  geobahia?: File;
  coordenadas?: {
    latitude: string;
    longitude: string;
  };
  renovacao?: boolean;
  solicitacao_anterior?: string;
  apa?: boolean;
}

export interface ISolicitacaoUpdate {
  tipo?: number;
  descricao?: string;
  aprovada?: boolean | null;
  avaliador?: number | null;
}

export interface IDecisaoSolicitacao {
  id: number;
  decisao: 'Aprovado' | 'Rejeitada';
}

export interface IProcessoSemConsorcio {
  id: number;
  tipo: string;
  status: string;
}

export interface IResultadoSuporteMassaConsorcio {
  id: number | null;
  tipo?: string;
  status: string;
  mensagem: string;
}

export interface IEnviarSuporteMassaConsorcioResponse {
  resultados: IResultadoSuporteMassaConsorcio[];
}

export class SolicitacaoService {
  async getSolicitacaoById(id: string): Promise<any | null> {
    try {
      const response = await api.get<{
        Solicitacao: any;
        enquadramento?: any;
      }>(`/api/fluxo/solicitacao/${id}/`);

      const solicitacao = response.data;

      return solicitacao;
    } catch (error: any) {
      if (error.response?.status === 404) {
        toast.error("Solicitação não encontrada");
        return null;
      }
      toast.error(error.response?.data?.Mensagem || "Erro ao buscar solicitação ❌");
      return null;
    }
  }

  async updateSolicitacao(id: string, data: ISolicitacaoUpdate): Promise<ISolicitacao | null> {
    try {
      const response = await api.put<{
        Mensagem: string;
        Solicitacao: ISolicitacao
      }>(`/api/fluxo/solicitacao/${id}/`, data);

      toast.success("Solicitação atualizada com sucesso!");
      return response.data.Solicitacao;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao atualizar solicitação ❌");
      return null;
    }
  }

  async createSolicitacao(data: ISolicitacaoCreate): Promise<ISolicitacao | null> {
    const formData = new FormData();

    if (data.tipo !== undefined) formData.append('tipo', String(data.tipo));
    if (data.descricao) formData.append('descricao', data.descricao);
    if (data.categoria !== undefined) formData.append('categoria', String(data.categoria));
    if (data.entidade_id) formData.append('entidade_id', data.entidade_id);

    if (data.taxa_ocupacao) formData.append('taxa_ocupacao', data.taxa_ocupacao);
    if (data.area_ampliada) formData.append('area_ampliada', data.area_ampliada);
    if (data.area_total) formData.append('area_total', data.area_total);
    if (data.area_construida) formData.append('area_construida', data.area_construida);
    if (data.area_sistema_tratamento) formData.append('area_sistema_tratamento', data.area_sistema_tratamento);
    if (data.numero_lotes) formData.append('numero_lotes', data.numero_lotes);

    if (data.endereco) {
      const e = data.endereco;
      Object.entries(e).forEach(([key, value]) => {
        if (value !== undefined) formData.append(`${key}`, value as string);
      });
    }

    if (data.requerente) {
      const r = data.requerente;

      if (r.nome_fantasia) formData.append('requerente', r.nome_fantasia);

      if (r.cpf) formData.append('cpf', r.cpf);
      if (r.cnpj) formData.append('cnpj', r.cnpj);
      if (r.data_nascimento) formData.append('data_nascimento', r.data_nascimento);
      if (r.tipo_estabelecimento !== undefined) formData.append('Rtipo', String(r.tipo_estabelecimento));

      if (r.contato) {
        if (r.contato.telefone) formData.append('telefone', r.contato.telefone);
        if (r.contato.celular) formData.append('celular', r.contato.celular);
      }

      if (r.endereco) {
        Object.entries(r.endereco).forEach(([key, value]) => {
          if (value !== undefined) formData.append(`R${key}`, value as string);
        });
      }

      if (r.comprovante_inscricao_estadual instanceof File) {
        formData.append('comprovante', r.comprovante_inscricao_estadual);
      }
    }

    if (data.atividade_id) formData.append('atividade_id', data.atividade_id);
    if (data.atividade_inexigivel_id) formData.append('atividade_inexigivel_id', data.atividade_inexigivel_id);
    if (data.classe) formData.append('classe', data.classe);
    if (data.porte) formData.append('porte', data.porte);
    if (data.quantidade) formData.append('quantidade', data.quantidade);
    if (data.tipo_licenciamento !== undefined) formData.append('tipoL', String(data.tipo_licenciamento));

    if (data.geobahia instanceof File) {
      formData.append('geobahia', data.geobahia);
    }

    if (data.arquivo_certidao instanceof File) {
      formData.append('arquivo_certidao', data.arquivo_certidao);
    }

    if (data.coordenadas) {
      if (data.coordenadas.latitude && data.coordenadas.longitude) formData.append('coordenadas', `{latitude:${data.coordenadas.latitude}, longitude:${data.coordenadas.longitude}}`);
    }

    if (data.renovacao !== undefined) {
      formData.append('renovar', String(data.renovacao));
    }

    if (data.solicitacao_anterior) {
      formData.append('solicitacao_anterior', data.solicitacao_anterior);
    }

    if (data.apa !== undefined) {
      formData.append('apa', String(data.apa));
    }

    for (const [key, value] of formData.entries()) {
    }

    try {
      const response = await api.post<{
        Mensagem: string;
        Solicitacao: ISolicitacao
      }>('/api/fluxo/solicitacao/', formData);

      toast.success("Solicitação criada com sucesso!");
      return response.data.Solicitacao;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao criar solicitação ❌");
      return null;
    }
  }

  async deferir(id: number): Promise<{ Mensagem: string; Item?: any } | null> {
    try {
      const response = await api.post<{
        Mensagem: string;
        Item?: any
      }>('/api/fluxo/solicitacao/deferimento/', { id });

      toast.success("Solicitação deferida com sucesso!");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao deferir solicitação ❌");
      return null;
    }
  }

  async tomarDecisao(data: IDecisaoSolicitacao): Promise<{ Mensagem: string; Item?: any } | null> {
    try {
      const response = await api.post<{
        Mensagem: string;
        Item?: any
      }>('/api/fluxo/solicitacao/decisao/', data);

      toast.success("Decisão registrada com sucesso!");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao registrar decisão ❌");
      return null;
    }
  }

  async getDocumentacaoBySolicitacao(solicitacao: string): Promise<any> {
    try {
      const response = await api.get<any>(`/api/fluxo/solicitacao/documentos/?id_solicitacao=${solicitacao}`);
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar documentos ❌");
      return null;
    }
  }
}