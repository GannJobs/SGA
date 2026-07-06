import db from './db';
import { enqueueAction } from './queueService';
import { generateUUID } from './syncService';
import type { Licenciamento } from '../types/licenciamento';
import type { Vistoria } from '../types/vistoria';

export function buscarLicenciamentosLocal(): Licenciamento[] {
  const rows = db.getAllSync<any>(
    `SELECT raw_json FROM licenciamentos ORDER BY codigo_interno DESC`
  );
  return rows.map((r) => {
    try { return JSON.parse(r.raw_json); }
    catch { return null; }
  }).filter(Boolean);
}

export function buscarVistoriasLocal(): Vistoria[] {
  const rows = db.getAllSync<any>(`SELECT * FROM vistorias`);
  return rows.map((v) => ({
    ...v,
    anexos_uris: JSON.parse(v.anexos_uris || '[]'),
    sincronizado: v.sync_status === 0,
  }));
}

export function buscarVistoriasPendentes(): Vistoria[] {
  return buscarVistoriasLocal().filter((v) => !v.sincronizado);
}

export function buscarVistoriasPorLicenciamento(licenciamentoId: number): Vistoria[] {
  const rows = db.getAllSync<any>(
    `SELECT * FROM vistorias WHERE licenciamento_id = ? ORDER BY data_vistoria DESC`,
    [licenciamentoId]
  );
  return rows.map((v) => ({
    ...v,
    anexos_uris: JSON.parse(v.anexos_uris || '[]'),
    sincronizado: v.sync_status === 0,
  }));
}

export async function salvarVistoriaLocal(vistoria: Vistoria): Promise<void> {
  db.runSync(
    `INSERT OR REPLACE INTO vistorias
       (id_local, licenciamento_id, checklist_id, checklist_preenchido,
        contato_relacionado, observacoes, anexos_uris, data_vistoria, sync_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    [
      vistoria.id_local,
      vistoria.licenciamento,
      vistoria.checklist_id,
      vistoria.checklist_preenchido,
      vistoria.contato_relacionado,
      vistoria.observacoes,
      JSON.stringify(vistoria.anexos_uris),
      vistoria.data_vistoria,
    ]
  );
}

export function gerarIdLocal(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function dataHoje(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function buscarChecklistsLocal(): any[] {
  const rows = db.getAllSync<any>(`SELECT id, raw_json FROM checklists`);
  return rows.map((r) => {
    try {
      const parsed = JSON.parse(r.raw_json);

      return { ...parsed, id: parsed.id ?? r.id };
    } catch { return null; }
  }).filter(Boolean);
}