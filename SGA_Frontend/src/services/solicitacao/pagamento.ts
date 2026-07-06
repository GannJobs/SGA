import { api } from "../Api";
import { toast } from "react-toastify";

export interface IPagamentoTaxa {
  id: number;
  solicitacao: number;
  valor: string;
  boleto: string | { reference_id?: string; arquivo?: string } | null;
  boleto_nome?: string;
  nf: string | { reference_id?: string; arquivo?: string } | null;
  nf_nome?: string;
  pago: boolean;
  data_pagamento: string | null;
}

export class PagamentoService {

  async buscarPagamento(idSolicitacao: string | number): Promise<IPagamentoTaxa | null> {
    try {
      const response = await api.get<{ Mensagem: string; data: IPagamentoTaxa }>(
        "api/fluxo/solicitacao/buscar_pagamento/",
        { params: { id: idSolicitacao } }
      );
      return response.data.data;
    } catch (error: any) {
      if (error.response?.status === 404) return null;
      toast.error(error.response?.data?.Mensagem || "Erro ao buscar pagamento ❌");
      return null;
    }
  }

  async registrarPagamento(data: {
    id: number;
    valor: string;
    boleto: File;
  }): Promise<boolean> {
    try {
      const formData = new FormData();
      formData.append("id", String(data.id));
      formData.append("valor", data.valor);
      formData.append("boleto", data.boleto);

      await api.post("api/fluxo/solicitacao/registrar_pagamento/", formData);
      toast.success("Boleto registrado com sucesso! ✅");
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao registrar boleto ❌");
      return false;
    }
  }

  async atualizarPagamento(data: {
    id: number;
    valor?: string;
    boleto?: File;
  }): Promise<boolean> {
    try {
      const formData = new FormData();
      formData.append("id", String(data.id));
      if (data.valor) formData.append("valor", data.valor);
      if (data.boleto) formData.append("boleto", data.boleto);

      await api.patch("api/fluxo/solicitacao/atualizar_pagamento/", formData);
      toast.success("Pagamento atualizado com sucesso! ✅");
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao atualizar pagamento ❌");
      return false;
    }
  }

  async realizarPagamento(data: {
    id: number;
    nf: File;
  }): Promise<boolean> {
    try {
      const formData = new FormData();
      formData.append("id", String(data.id));
      formData.append("nf", data.nf);

      await api.post("api/fluxo/solicitacao/realizar_pagamento/", formData);
      toast.success("Nota fiscal enviada com sucesso! ✅");
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao enviar nota fiscal ❌");
      return false;
    }
  }

  async aprovarPagamento(data: {
    id: number;
    pago: boolean;
  }): Promise<boolean> {
    try {
      await api.post("api/fluxo/solicitacao/aprovar_pagamento/", {
        id: data.id,
        pago: String(data.pago),
      });
      toast.success("Pagamento aprovado! Solicitação em análise. ✅");
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao aprovar pagamento ❌");
      return false;
    }
  }
}