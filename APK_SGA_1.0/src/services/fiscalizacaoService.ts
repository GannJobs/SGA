import db from './db';
import { enqueueAction, Modulo } from './queueService';
import { generateUUID } from './syncService';

export interface Fiscalizacao {
  id: number;
  client_uuid: string | null;
  entidade: string;
  status: string;
  justificativa: string;
  sync_status: number;
  data_inicio: string;
  latitude: number;
  longitude: number;
  raw_json?: string;
}

export function buscarFiscalizacoes(): Fiscalizacao[] {
  const rows = db.getAllSync<Fiscalizacao>(
    `SELECT id, client_uuid, entidade, status, justificativa, sync_status, data_inicio, raw_json
     FROM fiscalizacoes ORDER BY id DESC`
  );

  return rows.map((row: any) => {
    try {
      const full = JSON.parse(row.raw_json || '{}');
      return {
        ...row,
        entidade: row.entidade || full.fiscalizado?.nome_fantasia || 'Fiscalização Avulsa',
        data_inicio: row.data_inicio || full.data_inicio?.split('T')[0] || '',
        endereco: full.endereco || { logradouro: '', cidade: '' },
      };
    } catch {
      return { ...row, endereco: { logradouro: '', cidade: '' } };
    }
  });
}

export function buscarFiscalizacaoPorId(id: string | number): any | null {
  const row: any = db.getFirstSync(
    `SELECT raw_json, sync_status FROM fiscalizacoes WHERE id = ? OR client_uuid = ?`,
    [id, id]
  );

  if (!row) return null;

  try {
    return { ...JSON.parse(row.raw_json || '{}'), sync_status: row.sync_status };
  } catch {
    return null;
  }
}

export async function criarFiscalizacaoAvulsa(dados: {
  doc: string;
  isCpf: boolean;
  nomeFantasia: string;
  justificativa: string;
  latitude: number;
  longitude: number;
  endereco?: {
    logradouro: string;
    numero: string;
    cep: string;
    suplemento: string;
  };
}): Promise<string> {
  const clientUuid = generateUUID();
  const now = new Date().toISOString();

  const payload: any = {
    client_uuid: clientUuid,
    data_inicio: now,
    justificativa: dados.justificativa,
    coordenadas: { latitude: dados.latitude, longitude: dados.longitude },
    status: 'Em Andamento',
    fiscalizado: {
      ...(dados.isCpf ? { cpf: dados.doc } : { cnpj: dados.doc }),
      nome_fantasia: dados.nomeFantasia,
    },
  };

  if (dados.endereco && dados.endereco.logradouro) {
    payload.endereco = {
      logradouro: dados.endereco.logradouro,
      numero: dados.endereco.numero,
      cep: dados.endereco.cep,
      suplemento: dados.endereco.suplemento,
    };
  }

  db.runSync(
    `INSERT INTO fiscalizacoes
       (client_uuid, entidade, status, justificativa, latitude, longitude, raw_json, sync_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
    [
      clientUuid,
      dados.nomeFantasia || 'Fiscalização Avulsa',
      'Em Andamento',
      dados.justificativa,
      dados.latitude,
      dados.longitude,
      JSON.stringify(payload),
    ]
  );

  await enqueueAction(
    'fiscalizacao_avulsa',
    clientUuid,
    'api/fluxo/fiscalizacoes/avulsa/',
    'POST',
    payload
  );

  return clientUuid;
}

export async function adicionarCadernoCampo(
  fiscalizacaoId: number,
  parentUuid: string | null,
  anotacao: string
): Promise<void> {
  const clientUuid = generateUUID();
  const now = new Date().toISOString();

  db.runSync(
    `INSERT INTO caderno_campo (client_uuid, fiscalizacao_id, anotacao, created_at, sync_status)
     VALUES (?, ?, ?, ?, 1)`,
    [clientUuid, fiscalizacaoId, anotacao, now]
  );

  const endpoint = `api/fluxo/fiscalizacoes/${fiscalizacaoId}/Criarcaderno/`;
  await enqueueAction('caderno', clientUuid, endpoint, 'POST', { anotacao }, parentUuid ?? undefined);
}

export async function adicionarTermo(
  fiscalizacaoId: number,
  parentUuid: string | null,
  modulo: Modulo,
  endpointSuffix: string,
  payload: any
): Promise<void> {
  const clientUuid = generateUUID();

  const tabela: Record<string, string> = {
    notificacao: 'termo_notificacao',
    advertencia: 'termo_advertencia',
    infracao: 'auto_infracao',
    interdicao: 'auto_interdicao_embargo',
    apreensao: 'termo_apreensao',
  };

  const nomeTabela = tabela[modulo];
  if (!nomeTabela) throw new Error(`Módulo desconhecido: ${modulo}`);

  db.runSync(
    `INSERT INTO ${nomeTabela} (client_uuid, fiscalizacao_id, sync_status)
     VALUES (?, ?, 1)`,
    [clientUuid, fiscalizacaoId]
  );

  const endpoint = `api/fluxo/fiscalizacoes/${fiscalizacaoId}/${endpointSuffix}/`;
  await enqueueAction(modulo, clientUuid, endpoint, 'POST', payload, parentUuid ?? undefined);
}

export function excluirFiscalizacao(id: number, clientUuid: string | null): void {
  if (clientUuid) {
    db.runSync(
      `DELETE FROM sync_queue WHERE referencia_id = ? OR parent_uuid = ?`,
      [clientUuid, clientUuid]
    );
  }
  db.runSync(`DELETE FROM fiscalizacoes WHERE id = ?`, [id]);
}