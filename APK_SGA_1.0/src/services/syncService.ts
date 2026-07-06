import * as SecureStore from 'expo-secure-store';
import db from './db';
import api from './api';
import { processQueue } from './queueService';

export function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

async function sincronizarFiscalizacoes(): Promise<void> {
  const lastSync = (await SecureStore.getItemAsync('ultimo_sync_fiscalizacoes')) || '';

  const response = await api.get('api/fluxo/fiscalizacoes/sincronizar/', {
    params: { ultimo_sincronismo: lastSync },
  });

  const { dados_servidor, timestamp_servidor } = response.data;

  if (!dados_servidor || dados_servidor.length === 0) return;

  db.withTransactionSync(() => {
    for (const f of dados_servidor) {
      db.runSync(
        `INSERT OR REPLACE INTO fiscalizacoes
           (id, client_uuid, entidade, status, justificativa, data_inicio, latitude, longitude, raw_json, sync_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          f.id, f.client_uuid ?? null, f.entidade, f.status,
          f.justificativa, f.data_inicio,
          f.coordenadas?.latitude ?? 0, f.coordenadas?.longitude ?? 0,
          JSON.stringify(f),
        ]
      );
    }
  });

  await SecureStore.setItemAsync('ultimo_sync_fiscalizacoes', timestamp_servidor);
}

function inferirMimeEExtensao(uri: string): { mimeType: string; extensao: string } {
  const lower = uri.toLowerCase();
  if (lower.endsWith('.pdf'))  return { mimeType: 'application/pdf', extensao: '.pdf' };
  if (lower.endsWith('.png'))  return { mimeType: 'image/png',       extensao: '.png' };
  if (lower.endsWith('.webp')) return { mimeType: 'image/webp',      extensao: '.webp' };
  if (lower.endsWith('.heic')) return { mimeType: 'image/heic',      extensao: '.heic' };
  if (lower.endsWith('.gif'))  return { mimeType: 'image/gif',       extensao: '.gif' };
  return { mimeType: 'image/jpeg', extensao: '.jpg' };
}

async function enviarVistoriasPendentes(): Promise<void> {

  const vistoriasPendentes: any[] = db.getAllSync(
    `SELECT * FROM vistorias WHERE sync_status = 1`
  );

  if (vistoriasPendentes.length === 0) return;

  for (const v of vistoriasPendentes) {

    db.runSync(`UPDATE vistorias SET sync_status = 2 WHERE id_local = ? AND sync_status = 1`, [v.id_local]);

    const travou = db.getFirstSync<any>(
      `SELECT id_local FROM vistorias WHERE id_local = ? AND sync_status = 2`, [v.id_local]
    );
    if (!travou) {
      continue;
    }

    try {
      const anexosUris: string[] = JSON.parse(v.anexos_uris || '[]');

      const idLic = v.licenciamento_id;
      const idCheck = v.checklist_id;

      if (idLic == null || idCheck == null) {
        console.warn(`[Sync] Vistoria ${v.id_local} sem licenciamento_id ou checklist_id, pulando.`);

        db.runSync(`UPDATE vistorias SET sync_status = 1 WHERE id_local = ?`, [v.id_local]);
        continue;
      }

      let response: any;

      if (anexosUris.length > 0) {
        const form = new FormData();
        form.append('id_licenciamento', String(idLic));
        form.append('id_checklist', String(idCheck));
        form.append('checklist', v.checklist_preenchido);
        form.append('contato_relacionado', v.contato_relacionado ?? '');
        form.append('observacoes', v.observacoes ?? '');
        form.append('data_vistoria', v.data_vistoria);

        for (const uri of anexosUris) {
          const { mimeType, extensao } = inferirMimeEExtensao(uri);
          let nomeArquivo = uri.split('/').pop() ?? `arquivo_${Date.now()}`;
          if (!nomeArquivo.includes('.')) {
            nomeArquivo += extensao;
          }
          form.append('anexos', { uri, name: nomeArquivo, type: mimeType } as any);
        }

        response = await api.post('api/fluxo/vistorias/', form, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        response = await api.post('api/fluxo/vistorias/', {
          id_licenciamento: idLic,
          id_checklist: idCheck,
          checklist: v.checklist_preenchido,
          contato_relacionado: v.contato_relacionado ?? '',
          observacoes: v.observacoes ?? '',
          data_vistoria: v.data_vistoria,
        });
      }

      db.runSync(`UPDATE vistorias SET sync_status = 0 WHERE id_local = ?`, [v.id_local]);
    } catch (e: any) {

      db.runSync(`UPDATE vistorias SET sync_status = 1 WHERE id_local = ?`, [v.id_local]);

      if (e?.response) {
        console.error(`[Sync] ❌ ERRO ${e.response.status} ao enviar vistoria ${v.id_local}`);
        console.error('[Sync] RESPONSE STATUS:', e.response.status);
        console.error('[Sync] RESPONSE DATA:', JSON.stringify(e.response.data));
        console.error('[Sync] RESPONSE HEADERS:', JSON.stringify(e.response.headers));
      } else {
        console.warn(`[Sync] Falha ao enviar vistoria ${v.id_local}:`, e?.message ?? e);
      }
    }
  }
}

async function sincronizarLicenciamentos(): Promise<void> {
  const lastSync = (await SecureStore.getItemAsync('ultimo_sync_licenciamentos')) || '';

  const response = await api.post('api/fluxo/licenciamentos/sincronizar/', {
    dados_app: [],
    ultimo_sincronismo: lastSync,
    vistorias: [],
  });

  const { dados_servidor, timestamp_servidor } = response.data;

  if (dados_servidor && dados_servidor.length > 0) {
    db.withTransactionSync(() => {
      for (const lic of dados_servidor) {
        db.runSync(
          `INSERT OR REPLACE INTO licenciamentos (codigo_interno, entidade, status, raw_json, updated_at)
           VALUES (?, ?, ?, ?, ?)`,
          [lic.codigo_interno, lic.entidade, lic.status, JSON.stringify(lic), lic.updated_at]
        );
      }
    });
  }

  if (timestamp_servidor) {
    await SecureStore.setItemAsync('ultimo_sync_licenciamentos', timestamp_servidor);
  }
}

async function sincronizarChecklists(): Promise<void> {
  const response = await api.get('api/estrutura/checklists/');
  const checklists: any[] = response.data;

  if (!checklists || checklists.length === 0) {
    db.runSync(`DELETE FROM checklists`);
    return;
  }

  db.withTransactionSync(() => {

    for (const ck of checklists) {
      db.runSync(
        `INSERT OR REPLACE INTO checklists (id, raw_json) VALUES (?, ?)`,
        [ck.id, JSON.stringify(ck)]
      );
    }

    const idsServidor = checklists.map((ck) => ck.id);
    const placeholders = idsServidor.map(() => '?').join(',');
    const removidos = db.runSync(
      `DELETE FROM checklists WHERE id NOT IN (${placeholders})`,
      idsServidor
    );

    if (removidos.changes > 0) {
    }
  });

}

export const synchronizeAll = async (): Promise<void> => {

  const filaResult = await processQueue();
  if (filaResult.sucesso > 0 || filaResult.falhas > 0) {
  }

  await enviarVistoriasPendentes().catch((e) =>
    console.warn('[SyncService] Vistorias pendentes:', e?.message)
  );

  const resultados = await Promise.allSettled([
    sincronizarFiscalizacoes(),
    sincronizarLicenciamentos(),
    sincronizarChecklists(),
  ]);

  resultados.forEach((r, i) => {
    const nomes = ['Fiscalizações', 'Licenciamentos', 'Checklists'];
    if (r.status === 'rejected') {
      console.warn(`[SyncService] ${nomes[i]}: ⚠️ ${r.reason?.message || r.reason}`);
    } else {
    }
  });

};