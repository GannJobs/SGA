

import { api } from "./Api";
import { toast } from "react-toastify";

export interface IChecklistItem {
  id: number;
  pergunta: string;
  opcoes: string[];
}

export interface IChecklist {
  id: number;
  checklist: IChecklistItem[];
  descricao: string;
  nome: string;
  entidade: number;
}

export interface ICreateChecklist {
  nome: string;
  descricao: string;
  checklist: IChecklistItem[];
}

export class ChecklistService {

  async getChecklists(): Promise<IChecklist[]> {
    try {
      const response = await api.get<IChecklist[]>('api/estrutura/checklists/');
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao buscar formulários ❌");
      return [];
    }
  }

  async createChecklist(data: ICreateChecklist): Promise<IChecklist | null> {
    try {

      const checklistComIds = data.checklist.map((item, index) => ({
        ...item,
        id: index + 1
      }));

      const payload = {
        ...data,
        checklist: checklistComIds
      };

      const response = await api.post<IChecklist>('api/estrutura/checklists/', payload);
      toast.success("Formulário criado com sucesso!");
      return response.data;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao criar formulário ❌");
      return null;
    }
  }

  async updateChecklist(id: number, data: Partial<ICreateChecklist>): Promise<boolean> {
    try {

      if (data.checklist) {
        const checklistComIds = data.checklist.map((item, index) => ({
          ...item,
          id: index + 1
        }));
        data.checklist = checklistComIds;
      }

      await api.put(`api/estrutura/checklists/${id}/`, data);
      toast.success("Formulário atualizado com sucesso!");
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao atualizar formulário ❌");
      return false;
    }
  }

  async deleteChecklist(id: number): Promise<boolean> {
    try {
      await api.delete(`api/estrutura/checklists/${id}/`);
      toast.success("Formulário deletado com sucesso!");
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao deletar formulário ❌");
      return false;
    }
  }
}