import { api } from "./Api";
import { toast } from "react-toastify";

export interface ICoordenadas {
  latitude: number;
  longitude: number;
}

export interface IEnquadramento {
  id: number;
  potencial_poluidor: number;
  porte: string;
  taxa_ocupacao: string;
  area_ampliada: string;
  area_total: string;
  area_construida: string;
  area_sistema_tratamento: string;
  numero_lotes: number;
  coordenadas: ICoordenadas;
  descricao_detalhada: string;
  parecer: number;
  atividade_id: string;
  endereco: number;
}

export interface IAnexoParecer {
  id: number;
  parecer: number;
  anexo: number;
  anexo_detail?: {
    id: number;
    nome: string;
    arquivo: string;
  };
}

export interface IAutorUsuarioSistema {
  first_name?: string;
  last_name?: string;
}

export interface ICoautor {
  id: number;
  autor?: {
    cpf?: string;
    nome_fantasia?: string;
    usuario_sistema?: IAutorUsuarioSistema;
  };
  assinatura?: string | null;
}

export interface IDispensa {
  codigo_interno: number;
  avaliador: string | null;
  requerente: string;
  entidade: string;
  memorial_descritivo: string;
  vencimento: string | null;
  created_at: string;
  updated_at: string;
  status: string;
  solicitacao: any;
}

export interface IParecer {
  id: number;
  taxa_ocupacao: string;
  observacoes: string;
  parecer_final: string;
  data: string;
  finalizado?: boolean;
  licenciamento?: number | null;
  autor: number;
  autor_nome?: string;
  coautores?: ICoautor[];
  fase_empreendimento?: string[];
  tipo?: number;
  id_processo?: number;
  processo?: unknown;
}

export interface IParecerResponse {
  parecer?: IParecer;
  Parecer?: IParecer;
  enquadramento?: IEnquadramento;
  anexos?: IAnexoParecer[];
}

export type TipoProcessoParecer = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export function normalizeParecerFromApi(item: any): any {
  if (!item || typeof item !== "object") return item;
  const proc = item.processo;
  const sol = proc?.solicitacao;
  let taxa = item.taxa_ocupacao;
  if ((taxa === undefined || taxa === null || taxa === "") && sol?.taxa_ocupacao != null) {
    taxa = String(sol.taxa_ocupacao);
  } else if (taxa != null && taxa !== "") {
    taxa = String(taxa);
  } else {
    taxa = "";
  }

  if (item.enquadramento) {
    return { ...item, taxa_ocupacao: taxa };
  }

  if (!sol) {
    return {
      ...item,
      taxa_ocupacao: taxa,
      enquadramento: {
        porte: "",
        atividade_id: 0,
        area_ampliada: "",
        area_total: "",
        area_construida: "",
        area_sistema_tratamento: "",
        numero_lotes: 0,
        coordenadas: { latitude: 0, longitude: 0 },
        descricao_detalhada: "",
      },
    };
  }

  const c = sol.coordenadas;
  const lat =
    c && typeof c === "object"
      ? Number((c as Record<string, unknown>).latitude ?? (c as Record<string, unknown>).lat ?? 0)
      : 0;
  const lng =
    c && typeof c === "object"
      ? Number((c as Record<string, unknown>).longitude ?? (c as Record<string, unknown>).lng ?? 0)
      : 0;

  return {
    ...item,
    taxa_ocupacao: taxa,
    enquadramento: {
      porte: "",
      atividade_id: 0,
      area_ampliada: sol.area_ampliada != null ? String(sol.area_ampliada) : "",
      area_total: sol.area_total != null ? String(sol.area_total) : "",
      area_construida: sol.area_construida != null ? String(sol.area_construida) : "",
      area_sistema_tratamento: sol.area_sistema_tratamento != null ? String(sol.area_sistema_tratamento) : "",
      numero_lotes: sol.numero_lotes ?? 0,
      coordenadas:
        lat !== 0 || lng !== 0 ? { latitude: lat, longitude: lng } : { latitude: 0, longitude: 0 },
      descricao_detalhada: typeof sol.descricao === "string" ? sol.descricao : "",
    },
  };
}

const LEGACY_PROCESSO_ID_FIELDS = [
  "id_licenciamento",
  "id_inexigibilidade",
  "id_autorizacao",
  "id_dispensa",
  "id_manifestacao",
  "id_manifestacao_previa",
  "id_certidao_uos",
  "id_certidao",
  "id_supressao",
  "id_supressao_vegetacao",
  "id_supressao_vegetal",
] as const;

interface IPersistirParecerOptions {
  silencioso?: boolean;
}

export interface ICreateParecer {

  id_processo?: string | number;

  tipo?: TipoProcessoParecer | number;
  id_licenciamento?: string;
  id_inexigibilidade?: string;
  id_autorizacao?: string;
  id_dispensa?: string;
  id_manifestacao?: string;
  id_manifestacao_previa?: string;
  id_certidao?: string;
  id_certidao_uos?: string;
  id_supressao?: string;
  id_supressao_vegetacao?: string;
  id_supressao_vegetal?: string;

  id_autor?: number;
  observacoes: string;
  parecer_final: string;
  finalizado?: boolean;
  coautoria?: boolean;
  autores?: string[];
  data?: string;
  taxa_ocupacao?: string;
  fase_empreendimento?: string[];
  anexos?: File[];
  enquadramento?: {
    porte: string;
    atividade_id: number;
    area_ampliada: string;
    area_total: string;
    area_construida: string;
    area_sistema_tratamento: string;
    numero_lotes: number;
    coordenadas: ICoordenadas;
    descricao_detalhada: string;
  };
}

export class ParecerService {

  async getParecerByLicenciamento(licencaId: string): Promise<IParecerResponse | null> {
    const raw = await this.getParecer(licencaId, 1);
    const arr: any[] = Array.isArray(raw) ? raw : raw ? [raw] : [];
    const first = arr[0];
    if (!first) return null;
    const n = normalizeParecerFromApi(first);
    return {
      parecer: n,
      enquadramento: n.enquadramento as IEnquadramento,
      anexos: [],
    };
  }

  private inferTipoProcessoFromLegacyKeys(data: Partial<ICreateParecer>): TipoProcessoParecer | null {
    if (data.id_licenciamento !== undefined && data.id_licenciamento !== "") return 1;
    if (data.id_inexigibilidade !== undefined && data.id_inexigibilidade !== "") return 2;
    if (data.id_autorizacao !== undefined && data.id_autorizacao !== "") return 3;
    if (data.id_dispensa !== undefined && data.id_dispensa !== "") return 4;
    if (
      (data.id_manifestacao !== undefined && data.id_manifestacao !== "") ||
      (data.id_manifestacao_previa !== undefined && data.id_manifestacao_previa !== "")
    )
      return 5;
    if (
      (data.id_certidao_uos !== undefined && data.id_certidao_uos !== "") ||
      (data.id_certidao !== undefined && data.id_certidao !== "")
    )
      return 6;
    if (
      (data.id_supressao_vegetacao !== undefined && data.id_supressao_vegetacao !== "") ||
      (data.id_supressao_vegetal !== undefined && data.id_supressao_vegetal !== "") ||
      (data.id_supressao !== undefined && data.id_supressao !== "")
    )
      return 7;
    return null;
  }

  private inferIdProcessoFromLegacyKeys(data: Partial<ICreateParecer>): string | undefined {
    for (const key of LEGACY_PROCESSO_ID_FIELDS) {
      const v = data[key as keyof ICreateParecer];
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        return String(v);
      }
    }
    return undefined;
  }

  private resolveProcessoPayload(data: Partial<ICreateParecer>): { idProcesso?: string; tipoProcesso?: TipoProcessoParecer } {
    const idProcesso =
      data.id_processo !== undefined && data.id_processo !== null
        ? String(data.id_processo).trim()
        : this.inferIdProcessoFromLegacyKeys(data);
    const tipoRaw = data.tipo ?? this.inferTipoProcessoFromLegacyKeys(data);
    const tipoProcesso = tipoRaw !== undefined && tipoRaw !== null ? (Number(tipoRaw) as TipoProcessoParecer) : undefined;
    return { idProcesso, tipoProcesso };
  }

  private isProcessoPayloadValido(data: Partial<ICreateParecer>): boolean {
    const { idProcesso, tipoProcesso } = this.resolveProcessoPayload(data);
    const hasId = idProcesso !== undefined && idProcesso !== "";
    if (!hasId) {
      toast.error("Não foi possível identificar o processo para o parecer");
      return false;
    }
    if (tipoProcesso === undefined || Number.isNaN(Number(tipoProcesso))) {
      toast.error("Tipo de processo não informado para o parecer");
      return false;
    }
    if (![1, 2, 3, 4, 5, 6, 7].includes(Number(tipoProcesso))) {
      toast.error("Tipo de processo inválido para o parecer");
      return false;
    }
    return true;
  }

  async getParecer(processoId: string, tipoNumerico: TipoProcessoParecer): Promise<any[] | any | null> {
    try {
      const id = String(processoId ?? "").trim();
      const tipo = Number(tipoNumerico);
      const response = await api.get<any>(
        `/api/fluxo/pareceres/componente_parecer/?tipo=${tipo}&id_processo=${encodeURIComponent(id)}`
      );

      const parecerData = response.data?.Parecer ?? response.data?.parecer;

      if (Array.isArray(parecerData)) {
        return parecerData.map(normalizeParecerFromApi);
      }
      if (parecerData && typeof parecerData === "object") {
        return [normalizeParecerFromApi(parecerData)];
      }
      return null;
    } catch (error: any) {
      if (
        error.response?.status === 403 ||
        error.response?.status === 404 ||
        error.response?.status === 204 ||
        error.response?.status === 400
      ) {
        return null;
      }
      console.error("Erro detalhado ao buscar parecer:", error);
      if (error.response?.status >= 500) {
        toast.error("Erro interno ao buscar parecer ❌");
      }
      return null;
    }
  }

  async createParecer(
    data: ICreateParecer,
    options: IPersistirParecerOptions = {}
  ): Promise<IParecerResponse | { Parecer: unknown } | unknown | null> {
    const autores = (data.autores || [])
      .map((v) => (typeof v === "string" ? v : String(v)))
      .map((cpf) => cpf.replace(/\D/g, ""))
      .filter(Boolean);

    if (!this.isProcessoPayloadValido(data)) {
      return null;
    }

    const { idProcesso, tipoProcesso } = this.resolveProcessoPayload(data);
    const idNum = parseInt(String(idProcesso), 10);
    if (Number.isNaN(idNum)) {
      toast.error("ID do processo inválido");
      return null;
    }

    const temAnexos = !!(data.anexos && data.anexos.length > 0);

    const fases = Array.isArray(data.fase_empreendimento) ? data.fase_empreendimento : [];

    if (!temAnexos) {
      const payload: Record<string, unknown> = {
        tipo: Number(tipoProcesso),
        id: idNum,
        observacoes: data.observacoes,
        parecer_final: data.parecer_final,
        fase_empreendimento: fases,
      };

      if (data.finalizado !== undefined) {
        payload.finalizado = data.finalizado;
      }

      if (data.coautoria) {
        payload.coautoria = "true";
        payload.autores = autores;
      }

      const response = await api.post<IParecerResponse | { Parecer: unknown }>("/api/fluxo/pareceres/", payload);
      if (!options.silencioso) {
        toast.success("Parecer criado com sucesso!");
      }
      return response.data;
    }

    const formData = new FormData();
    formData.append("tipo", String(tipoProcesso));
    formData.append("id", String(idNum));
    formData.append("observacoes", data.observacoes);
    formData.append("parecer_final", data.parecer_final);
    if (data.finalizado !== undefined) {
      formData.append("finalizado", String(data.finalizado));
    }
    if (fases.length > 0) {
      formData.append("fase_empreendimento", JSON.stringify(fases));
    }
    if (data.coautoria) {
      formData.append("coautoria", "true");
      autores.forEach((cpf) => formData.append("autores", cpf));
    }
    if (data.anexos) {
      data.anexos.forEach((file) => formData.append("anexos", file));
    }

    const response = await api.post<IParecerResponse | { Parecer: unknown }>("/api/fluxo/pareceres/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    if (!options.silencioso) {
      toast.success("Parecer criado com sucesso!");
    }
    return response.data;
  }

  async updateParecer(
    id: number | string,
    data: Partial<ICreateParecer>,
    options: IPersistirParecerOptions = {}
  ): Promise<IParecerResponse | { Parecer: unknown } | unknown | null> {

    const payload: Record<string, unknown> = {};
    if (data.observacoes !== undefined) payload.observacoes = data.observacoes;
    if (data.parecer_final !== undefined) payload.parecer_final = data.parecer_final;
    if (data.fase_empreendimento !== undefined) payload.fase_empreendimento = data.fase_empreendimento;
    if (data.finalizado !== undefined) payload.finalizado = data.finalizado;

    if (data.coautoria) {
      payload.coautoria = "true";
      const autores = (data.autores || [])
        .map((v) => (typeof v === "string" ? v : String(v)))
        .map((cpf) => cpf.replace(/\D/g, ""))
        .filter(Boolean);
      if (autores.length > 0) {
        payload.autores = autores;
      }
    }

    try {
      if (data.anexos && data.anexos.length > 0) {
        const form = new FormData();
        if (payload.observacoes !== undefined) form.append("observacoes", String(payload.observacoes));
        if (payload.parecer_final !== undefined) form.append("parecer_final", String(payload.parecer_final));
        if (payload.finalizado !== undefined) form.append("finalizado", String(payload.finalizado));
        if (payload.fase_empreendimento !== undefined) form.append("fase_empreendimento", JSON.stringify(payload.fase_empreendimento));
        if (payload.coautoria) form.append("coautoria", "true");
        if (payload.autores && Array.isArray(payload.autores)) {
          (payload.autores as string[]).forEach((cpf) => form.append("autores", cpf));
        }
        data.anexos.forEach((file) => form.append("anexos", file));
        const response = await api.patch<IParecerResponse | { Parecer: unknown }>(`/api/fluxo/pareceres/${id}/`, form, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        if (!options.silencioso) {
          toast.success("Parecer atualizado com sucesso!");
        }
        return response.data;
      }

      const response = await api.patch<IParecerResponse | { Parecer: unknown }>(`/api/fluxo/pareceres/${id}/`, payload);
      if (!options.silencioso) {
        toast.success("Parecer atualizado com sucesso!");
      }
      return response.data;
    } catch (error: any) {
      const apiError = error?.response?.data;
      console.error("Erro ao atualizar parecer:", apiError || error?.message);

      const message = apiError?.Mensagem || apiError?.message || apiError?.detail || "Erro ao atualizar parecer ❌";
      const err = new Error(message);
      (err as any).response = error?.response;
      throw err;
    }
  }
}
