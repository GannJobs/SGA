import { api } from "./Api";
import { toast } from "react-toastify";

export interface IChecklistItem {
  id: number;
  pergunta: string;
  opcoes: string[];
  resposta?: string;
}

export interface IChecklist {
  id: number;
  checklist: IChecklistItem[];
  descricao: string;
  nome: string;
  entidade: number;
}

export interface IAnexoDetail {
  id: number;
  nome: string;
  arquivo: string;
}

export interface IAnexoVistoria {
  id: number;
  anexo_detail: IAnexoDetail;
  vistoria: number;
  anexo: number;
}

export type TipoProcessoVistoria = 1;

const LEGACY_PROCESSO_ID_FIELDS = [
  "id_licenciamento"
] as const;

export interface IVistoria {
  id: number;
  id_processo?: number | string;
  tipo?: TipoProcessoVistoria;
  licenciamento?: number;
  autor: number;
  autor_nome: string;
  checklist: number | IChecklist;
  checklist_preenchido: IChecklistItem[];
  observacoes: string;
  contato_relacionado: string;
  data_vistoria: string;
  anexos: IAnexoVistoria[];
}

export interface ICreateVistoria {
  id_processo?: number | string;
  tipo?: TipoProcessoVistoria;
  id_licenciamento?: number | string;
  id_autor: number;
  id_checklist: number;
  checklist: any;
  observacoes: string;
  contato_relacionado: string;
  data_vistoria: string;
  anexos?: File[];
}

export class VistoriaService {
  private inferTipoProcessoFromLegacyKeys(data: Partial<ICreateVistoria>): TipoProcessoVistoria | null {
    return 1;
  }

  private inferIdProcessoFromLegacyKeys(data: Partial<ICreateVistoria>): number | string | undefined {
    for (const key of LEGACY_PROCESSO_ID_FIELDS) {
      const val = (data as any)[key];
      if (val !== undefined && val !== null && String(val).trim() !== "") {
        return val;
      }
    }
    return undefined;
  }

  private resolveProcessoPayload(data: Partial<ICreateVistoria>): { idProcesso?: number | string; tipoProcesso?: TipoProcessoVistoria } {
    const idProcesso = data.id_processo ?? this.inferIdProcessoFromLegacyKeys(data);
    const tipoProcesso = data.tipo ?? this.inferTipoProcessoFromLegacyKeys(data) ?? undefined;
    return { idProcesso, tipoProcesso };
  }

  private isProcessoPayloadValido(data: Partial<ICreateVistoria>): boolean {
    const { idProcesso, tipoProcesso } = this.resolveProcessoPayload(data);
    const hasIdProcesso = idProcesso !== undefined && idProcesso !== null && String(idProcesso).trim() !== "";

    if (!hasIdProcesso) {
      toast.error("Não foi possível identificar o processo para criar a vistoria");
      return false;
    }

    if (tipoProcesso === undefined) {
      toast.error("Tipo de processo não informado para criação da vistoria");
      return false;
    }

    if (![1].includes(Number(tipoProcesso))) {
      toast.error("Tipo de processo inválido para criação da vistoria");
      return false;
    }

    return true;
  }

  private appendProcessoId(formData: FormData, data: Partial<ICreateVistoria>) {
    const { idProcesso, tipoProcesso } = this.resolveProcessoPayload(data);

    if (idProcesso !== undefined && idProcesso !== null) {
      formData.append("id", String(idProcesso));
    }

    if (tipoProcesso !== undefined) {
      formData.append("tipo", String(tipoProcesso));
    }
  }

  async getVistoriasByProcesso(processoId: string, tipo: TipoProcessoVistoria): Promise<IVistoria[]> {
    const normalizeItem = (item: any): IVistoria => {
      const tipoProcesso = Number(item?.tipo ?? item?.tipoProcesso ?? item?.tipo ?? tipo) as TipoProcessoVistoria;

      const idProcesso =
        item?.id_processo ??
        item?.idProcesso ??
        item?.processo_id ??
        item?.processoId ??
        item?.licenciamento ??
        processoId;

      return {
        ...item,
        id_processo: idProcesso,
        tipo: tipoProcesso,
      };
    };

    const normalizeList = (data: any): IVistoria[] => {
      if (!data) return [];

      const lista =
        (Array.isArray(data) ? data : undefined) ??
        data.results ??
        data.data ??
        data.vistorias ??
        data.Vistorias ??
        data.vistoria ??
        data.Vistoria ??
        [];

      if (!Array.isArray(lista)) return [];

      return lista
        .map(normalizeItem)
        .sort((a, b) => this.parseDateTime(b.data_vistoria) - this.parseDateTime(a.data_vistoria));
    };

    const paramsFallback = [
      `?id=${processoId}&tipo=${tipo}`,
    ];

    let ultimoErro: any = null;

    for (const query of paramsFallback) {
      try {
        const response = await api.get<any>(`/api/fluxo/vistorias/${query}`);
        const lista = normalizeList(response.data);
        if (lista.length > 0) {
          return lista;
        }
      } catch (error: any) {

        ultimoErro = error;
      }
    }

    if (ultimoErro) {
      console.error("Erro ao listar vistorias:", ultimoErro?.response?.data || ultimoErro?.message);
      toast.error(ultimoErro?.response?.data?.message || "Erro ao listar vistorias ❌");
    }

    return [];
  }

  private parseDateTime(dateStr: string | null | undefined): number {
    if (!dateStr) return 0;

    if (dateStr.includes("/")) {
      const [dia, mes, ano] = dateStr.split("/");
      const d = new Date(Number(ano), Number(mes) - 1, Number(dia));
      return isNaN(d.getTime()) ? 0 : d.getTime();
    }

    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? 0 : d.getTime();
  }

  async getChecklists(): Promise<IChecklist[]> {
    try {
      const response = await api.get<IChecklist[]>("/api/estrutura/checklists/");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar checklists ❌");
      return [];
    }
  }

  async createVistoria(data: ICreateVistoria): Promise<IVistoria | null> {
    try {
      if (!this.isProcessoPayloadValido(data)) {
        return null;
      }

      const formData = new FormData();

      this.appendProcessoId(formData, data);
      if (data.id_autor !== undefined) formData.append("autor", String(data.id_autor));
      if (data.id_checklist !== undefined) formData.append("id_checklist", String(data.id_checklist));
      if (data.checklist !== undefined) formData.append("checklist_preenchido", JSON.stringify(data.checklist));
      if (data.checklist !== undefined) formData.append("checklist", JSON.stringify(data.checklist));
      if (data.observacoes !== undefined) formData.append("observacoes", String(data.observacoes));
      if (data.contato_relacionado !== undefined) formData.append("contato_relacionado", String(data.contato_relacionado));
      if (data.data_vistoria !== undefined) formData.append("data_vistoria", String(data.data_vistoria));

      if (data.anexos) {
        data.anexos.forEach((file) => {
          formData.append("anexos", file);
        });
      }

      const response = await api.post<IVistoria>("/api/fluxo/vistorias/", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      toast.success("Vistoria criada com sucesso!");
      return response.data;
    } catch (error: any) {
      const apiError = error?.response?.data;
      console.error("Erro ao criar vistoria:", apiError || error.message);
      toast.error(apiError?.message || apiError?.detail || "Erro ao criar vistoria ❌");
      return null;
    }
  }

  async updateVistoria(id: string, data: Partial<ICreateVistoria>): Promise<IVistoria | null> {
    try {
      const formData = new FormData();

      if (
        data.id_processo !== undefined ||
        data.tipo !== undefined ||
        data.id_licenciamento !== undefined
      ) {
        this.appendProcessoId(formData, data as ICreateVistoria);
      }

      if (data.id_autor !== undefined) formData.append("autor", String(data.id_autor));
      if (data.id_checklist !== undefined) formData.append("id_checklist", String(data.id_checklist));
      if (data.checklist !== undefined) formData.append("checklist_preenchido", JSON.stringify(data.checklist));
      if (data.checklist !== undefined) formData.append("checklist", JSON.stringify(data.checklist));
      if (data.observacoes !== undefined) formData.append("observacoes", String(data.observacoes));
      if (data.contato_relacionado !== undefined) formData.append("contato_relacionado", String(data.contato_relacionado));
      if (data.data_vistoria !== undefined) formData.append("data_vistoria", String(data.data_vistoria));

      if (data.anexos) {
        data.anexos.forEach((file) => {
          formData.append("anexos", file);
        });
      }

      const response = await api.patch<IVistoria>(`/api/fluxo/vistorias/${id}/`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      toast.success("Vistoria atualizada com sucesso!");
      return response.data;
    } catch (error: any) {
      const apiError = error?.response?.data;
      console.error("Erro ao atualizar vistoria:", apiError || error.message);
      toast.error(apiError?.message || apiError?.detail || "Erro ao atualizar vistoria ❌");
      return null;
    }
  }
}
