export type OpcaoChecklist = string;

export type ItemChecklist = {
  id: number;
  pergunta: string;
  opcoes: OpcaoChecklist[];
};

export type Checklist = {
  id: number;
  nome: string;
  descricao: string;
  entidade: number;
  checklist: ItemChecklist[];
};

export type ItemRespondido = {
  id: number;
  pergunta: string;
  resposta: string | null;
  opcoes: OpcaoChecklist[];
};

export type Vistoria = {
  id_local: string;
  licenciamento: number;
  checklist_id: number;
  checklist_preenchido: string;
  contato_relacionado: string;
  observacoes: string;
  anexos_uris: string[];
  data_vistoria: string;
  sincronizado: boolean;
};
