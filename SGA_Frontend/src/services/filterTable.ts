import { api } from "./Api";

export interface IInput {
  tipo: any
}

export const DICIONARIO_TIPOS_PROCESSO: Record<number, string> = {
  0: "Solicitação",
  1: "Licenciamento Ambiental",
};

export const ROTAS_PROCESSO: Record<number, (idProcesso: number) => string> = {
  1: (id) => `/licenciamento/${id}/processo`,
};

export function getRotaProcesso(tipoProcesso: number, idProcesso: number | null): string | null {
  if (idProcesso == null) return null;
  const builder = ROTAS_PROCESSO[tipoProcesso];
  return builder ? builder(idProcesso) : null;
}

export class FilterTableService {
  async getListaFiltrada(
    tipo: string,
    parametro: string,
    status?: string,
    pagina?: number,
    quantidade_por_pagina?: number,
    tipoS?: string
  ): Promise<any> {
    try {

      const params: any = {};

      if (status) {
        params.status = status;
      }

      if (pagina) {
        params.page = pagina;
      }

      if (quantidade_por_pagina) {
        params.quantidade_por_pagina = quantidade_por_pagina;
      }

      const response = await api.get<any>(
        `api/fluxo/geral/pesquisa/?tipo=${tipo}&parametro=${parametro}&tipoS=${tipoS}`,
        { params }
      );
      return response.data;
    } catch (error: any) {
      return [];
    }
  }
}