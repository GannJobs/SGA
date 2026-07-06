import db from './db';
import api from './api';

export type Modulo =
  | 'fiscalizacao_avulsa'
  | 'vistoria'
  | 'caderno'
  | 'notificacao'
  | 'advertencia'
  | 'infracao'
  | 'interdicao'
  | 'apreensao';

export const enqueueAction = async (
  modulo: Modulo,
  referenciaId: string,
  endpoint: string,
  metodo: 'POST' | 'PATCH' | 'PUT',
  payload: any,
  parentUuid?: string
): Promise<void> => {
  const payloadStr = JSON.stringify(payload);
  const now = new Date().toISOString();

  db.runSync(
    `INSERT INTO sync_queue
       (modulo, referencia_id, parent_uuid, endpoint, metodo, payload, created_at, tentativas)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
    [modulo, referenciaId, parentUuid ?? null, endpoint, metodo, payloadStr, now]
  );

  await processQueue().catch(() => {});
};

export const processQueue = async (): Promise<{ sucesso: number; falhas: number; erros: string[] }> => {

  const queue: any[] = db.getAllSync(`
    SELECT * FROM sync_queue
    ORDER BY
      CASE WHEN modulo = 'fiscalizacao_avulsa' THEN 0 ELSE 1 END ASC,
      created_at ASC
  `);

  const resultado = { sucesso: 0, falhas: 0, erros: [] as string[] };
  if (queue.length === 0) return resultado;

  for (const item of queue) {
    try {
      const payload = JSON.parse(item.payload);

      let response;
      if (item.metodo === 'POST') {
        response = await api.post(item.endpoint, payload);
      } else if (item.metodo === 'PATCH') {
        response = await api.patch(item.endpoint, payload);
      } else {
        response = await api.put(item.endpoint, payload);
      }

      db.runSync('DELETE FROM sync_queue WHERE id = ?', [item.id]);

      _atualizarStatusLocal(item.modulo, item.referencia_id, response?.data);

      resultado.sucesso++;

    } catch (error: any) {
      const httpStatus = error?.response?.status;
      const errorMsg = error?.response?.data?.error || error?.message || 'Erro desconhecido';

      db.runSync(
        'UPDATE sync_queue SET tentativas = tentativas + 1, ultimo_erro = ? WHERE id = ?',
        [JSON.stringify(error?.response?.data || errorMsg), item.id]
      );

      resultado.falhas++;
      resultado.erros.push(`[${item.modulo}][${httpStatus || 'rede'}] ${errorMsg}`);

      if (!httpStatus) break;

      if (item.parent_uuid && !_fiscalizacaoSincronizada(item.parent_uuid)) break;
    }
  }

  return resultado;
};

function _fiscalizacaoSincronizada(parentUuid: string): boolean {
  const pendente: any = db.getFirstSync(
    `SELECT id FROM sync_queue WHERE referencia_id = ? AND modulo = 'fiscalizacao_avulsa'`,
    [parentUuid]
  );
  return !pendente;
}

function _atualizarStatusLocal(modulo: Modulo, referenciaId: string, responseData?: any): void {
  try {
    switch (modulo) {
      case 'fiscalizacao_avulsa': {
        const idServidor = responseData?.id_servidor;
        const statusServidor = responseData?.dados?.status || 'Em Andamento';
        db.runSync(
          `UPDATE fiscalizacoes
           SET sync_status = 0, status = ?, id = COALESCE(?, id)
           WHERE client_uuid = ?`,
          [statusServidor, idServidor ?? null, referenciaId]
        );
        break;
      }
      case 'vistoria':
        db.runSync(
          `UPDATE vistorias SET sync_status = 0 WHERE id_local = ?`,
          [referenciaId]
        );
        break;
      case 'caderno':
        db.runSync(
          `UPDATE caderno_campo SET sync_status = 0 WHERE client_uuid = ?`,
          [referenciaId]
        );
        break;
      case 'notificacao':
        db.runSync(
          `UPDATE termo_notificacao SET sync_status = 0 WHERE client_uuid = ?`,
          [referenciaId]
        );
        break;
      case 'advertencia':
        db.runSync(
          `UPDATE termo_advertencia SET sync_status = 0 WHERE client_uuid = ?`,
          [referenciaId]
        );
        break;
      case 'infracao':
        db.runSync(
          `UPDATE auto_infracao SET sync_status = 0 WHERE client_uuid = ?`,
          [referenciaId]
        );
        break;
      case 'interdicao':
        db.runSync(
          `UPDATE auto_interdicao_embargo SET sync_status = 0 WHERE client_uuid = ?`,
          [referenciaId]
        );
        break;
      case 'apreensao':
        db.runSync(
          `UPDATE termo_apreensao SET sync_status = 0 WHERE client_uuid = ?`,
          [referenciaId]
        );
        break;
    }
  } catch (e) {
    console.warn('[Queue] Erro ao atualizar status local:', e);
  }
}

export const getQueueCount = (): number => {
  const result: any = db.getFirstSync('SELECT COUNT(*) as total FROM sync_queue');
  return result?.total ?? 0;
};

export const getQueueItems = (): any[] => {
  return db.getAllSync('SELECT modulo, referencia_id, created_at, tentativas FROM sync_queue ORDER BY created_at ASC');
};
