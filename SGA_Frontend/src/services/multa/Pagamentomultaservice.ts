import { api } from "../Api";
import { toast } from "react-toastify";



export interface IPagamentoMulta {
  id: number;
  multa: number;
  valor: string;
  boleto: string | null;
  boleto_nome?: string;
  nf: string | null;
  nf_nome?: string;
  pago: boolean;
  data_pagamento: string | null;
}



export class PagamentoMultaService {

  async buscarPagamento(idMulta: string | number): Promise<IPagamentoMulta | null> {
    try {
      const response = await api.get<{ Mensagem: string; data: IPagamentoMulta }>(
        "api/fluxo/multas/buscar_pagamento/",
        { params: { id: idMulta } }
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

      await api.post("api/fluxo/multas/registrar_pagamento/", formData);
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

      await api.patch("api/fluxo/multas/atualizar_pagamento/", formData);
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

      await api.post("api/fluxo/multas/realizar_pagamento/", formData);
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
      await api.post("api/fluxo/multas/aprovar_pagamento/", {
        id: data.id,
        pago: String(data.pago),
      });
      toast.success(
        data.pago
          ? "Pagamento aprovado! ✅"
          : "Pagamento reprovado — NF removida. ✅"
      );
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao avaliar pagamento ❌");
      return false;
    }
  }
}