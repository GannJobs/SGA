export type Endereco = {
  id: number;
  logradouro: string;
  bairro: string;
  numero: string;
  cep: string;
  complemento: string | null;
  cidade: { nome: string };
  estado: { nome: string };
};

export type Atividade = {
  id: number;
  codigo: string;
  unidade: string;
  ppg: string;
  nivel: string;
  classe: { codigo: string; nome: string };
  grupo: { codigo: string; nome: string };
  tipologias: { id: number; nome: string }[];
  porte: { min: number; max?: number; tamanho: string }[];
};

export type Solicitacao = {
  id: number;
  requerente: string;
  avaliador: string;
  entidade: string;
  created_at: string;
  updated_at: string;
  descricao: string | null;
  status: string;
  renovacao: boolean;
  coordenadas: { latitude: number; longitude: number } | null;
  endereco: Endereco;
  taxa_ocupacao: string | null;
  area_ampliada: string | null;
  area_total: string | null;
  area_construida: string | null;
  area_sistema_tratamento: string | null;
  numero_lotes: number | null;
};

export type Licenciamento = {
  codigo_interno: number;
  status: string;
  classe: string | null;
  porte: string;
  descricao_detalhada: string | null;
  updated_at: string;
  vencimento: string | null;
  entidade: string;
  contribuinte: string;
  atividade: Atividade;
  solicitacao: Solicitacao;
};
