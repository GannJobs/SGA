import { api } from "../Api";
import { toast } from "react-toastify";



export interface ICompensacaoAmbiental {
  id: number;
  pagamento: number;
  valor: string;
  descritivo: string;
  aprovado: boolean | null;
  justificativa?: string | null;
}



export class CompensacaoService {

  async hasCompensacao(idPagamento: number): Promise<boolean> {
    try {
      const response = await api.get<boolean | boolean[]>(
        "api/fluxo/solicitacao/hasCompensacao/",
        { params: { id_pagamento: idPagamento } }
      );
      const data = response.data;

      if (Array.isArray(data)) return data[0] === true;
      return data === true;
    } catch {
      return false;
    }
  }


  async buscarCompensacao(idPagamento: number): Promise<ICompensacaoAmbiental[]> {
    try {
      const response = await api.get<{ Mensagem: string; compensacao: ICompensacaoAmbiental[] }>(
        "api/fluxo/solicitacao/buscarCompensacao/",
        { params: { id_pagamento: idPagamento } }
      );
      return response.data.compensacao ?? [];
    } catch (error: any) {
      if (error.response?.status === 404) return [];
      toast.error(error.response?.data?.Mensagem || "Erro ao buscar compensação ❌");
      return [];
    }
  }


  async solicitarCompensacao(data: {
    id_pagamento: number;
    valor: string;
    descritivo: string;
  }): Promise<boolean> {
    try {
      await api.post("api/fluxo/solicitacao/solicitarCompensacao/", data);
      toast.success("Compensação ambiental solicitada com sucesso! ✅");
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao solicitar compensação ❌");
      return false;
    }
  }


  async decisaoCompensacao(data: {
    id_compensacao: number;
    decisao: "true" | "false";
    justificativa?: string;
  }): Promise<boolean> {
    try {
      await api.post("api/fluxo/solicitacao/decisaoCompensacao/", data);
      toast.success(
        data.decisao === "true"
          ? "Compensação aprovada! ✅"
          : "Compensação reprovada."
      );
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao registrar decisão ❌");
      return false;
    }
  }
}