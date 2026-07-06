import { differenceInDays, parseISO } from "date-fns";
import { CalendarClock, AlertTriangle, FileWarning, ShieldAlert, FileText, Ban, Gavel } from "lucide-react";
import React from "react";
import { getRotaProcesso } from "@/services/filterTable";

export interface PrazoItem {
  id: string;
  categoria: string;
  tipo: string;
  descricao: string;
  prazo: Date;
  icon: React.ComponentType<{ className?: string }>;
  dias: number;
  href?: string;
}

const parseDateOnly = (value?: string) => {
  if (!value) return null;
  const d = parseISO(value);
  if (Number.isNaN(d.getTime())) return null;
  d.setHours(0, 0, 0, 0);
  return d;
};

const normalizeKey = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const findKey = (obj: any, target: string) => {
  if (!obj || typeof obj !== "object") return undefined;
  const normTarget = normalizeKey(target);
  return Object.keys(obj).find((k) => normalizeKey(String(k)) === normTarget);
};

const getByPath = (obj: any, ...segments: string[]) => {
  let cur = obj;
  for (const seg of segments) {
    if (!cur || typeof cur !== "object") return undefined;
    const k = findKey(cur, seg);
    cur = k ? cur[k] : undefined;
  }
  return cur;
};

const buildProcessHref = (rota: string, id: string | number) => `/${rota}/${id}`;

const normalizeTipoProcesso = (tipo?: string) => {
  if (!tipo) return null;

  const normalized = tipo
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

  if (normalized.includes("licenciamento")) return 1;

  return null;
};

export const mapPrazosToItems = (data: any): PrazoItem[] => {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const itens: PrazoItem[] = [];
  let sequence = 0;
  const makeId = (base: string | number) => {
    sequence += 1;
    return `${base}-${sequence}`;
  };

  (getByPath(data, "Prazos Processos", "Licenciamentos Ambientais") || []).forEach((lic: any) => {
    const prazo = parseDateOnly(lic.vencimento);
    if (!prazo) return;
    itens.push({
      id: makeId(`lic-${lic.codigo_interno}`),
      categoria: "Processos",
      tipo: "Licenciamento Ambiental",
      descricao: `${lic.codigo_interno} - ${lic.tipo}`,
      prazo,
      icon: AlertTriangle,
      dias: differenceInDays(prazo, hoje),
      href: buildProcessHref("licenciamento", lic.codigo_interno),
    });
  });

  (getByPath(data, "Prazos Pendências") || []).forEach((pend: any) => {
    const prazo = parseDateOnly(pend.data_limite);
    if (!prazo) return;
    itens.push({
      id: makeId(`pendencia-${pend.solicitacao_id}-${pend.item}`),
      categoria: "Pendências",
      tipo: "Pendência",
      descricao: `Solicitação #${pend.solicitacao_id} - ${pend.item}`,
      prazo,
      icon: FileWarning,
      dias: differenceInDays(prazo, hoje),
      href: buildProcessHref("solicitacao", pend.solicitacao_id),
    });
  });

  (getByPath(data, "Prazos Condicionantes") || []).forEach((cond: any) => {
    const prazo = parseDateOnly(cond.prazo_limite || cond.prazo);
    if (!prazo) return;
    const tipoProcesso = normalizeTipoProcesso(cond.tipo_processo);
    const href = tipoProcesso ? getRotaProcesso(tipoProcesso, cond.codigo) ?? undefined : undefined;
    itens.push({
      id: makeId(`condicionante-${cond.codigo}-${cond.condicionante}`),
      categoria: "Condicionantes",
      tipo: `Condicionante - ${cond.tipo_processo}`,
      descricao: `Processo #${cond.codigo}: ${cond.condicionante}`,
      prazo,
      icon: ShieldAlert,
      dias: differenceInDays(prazo, hoje),
      href,
    });
  });

  (getByPath(data, "Prazos Fiscalizações", "Termos de Notificação") || []).forEach((termo: any) => {
    const prazo = parseDateOnly(termo.prazo_correcao);
    if (!prazo) return;
    itens.push({
      id: makeId(`termo-notificacao-${termo.fiscalizacao_id}-${termo.prazo_correcao || "sem-prazo"}`),
      categoria: "Fiscalizações",
      tipo: "Termo de Notificação",
      descricao: `Fiscalização #${termo.fiscalizacao_id}`,
      prazo,
      icon: Gavel,
      dias: differenceInDays(prazo, hoje),
      href: buildProcessHref("fiscalizacao", termo.fiscalizacao_id),
    });
  });

  (getByPath(data, "Prazos Fiscalizações", "Termos de Advertência") || []).forEach((termo: any) => {
    const prazo = parseDateOnly(termo.prazo_correcao);
    if (!prazo) return;
    itens.push({
      id: makeId(`termo-advertencia-${termo.fiscalizacao_id}-${termo.prazo_correcao || "sem-prazo"}`),
      categoria: "Fiscalizações",
      tipo: "Termo de Advertência",
      descricao: `Fiscalização #${termo.fiscalizacao_id}`,
      prazo,
      icon: Gavel,
      dias: differenceInDays(prazo, hoje),
      href: buildProcessHref("fiscalizacao", termo.fiscalizacao_id),
    });
  });

  (getByPath(data, "Prazos Fiscalizações", "Autos de Interdição/Embargo") || []).forEach((auto: any) => {
    const prazo = parseDateOnly(auto.prazo_correcao);
    if (!prazo) return;
    itens.push({
      id: makeId(`auto-interdicao-${auto.fiscalizacao_id}-${auto.prazo_correcao || "sem-prazo"}`),
      categoria: "Fiscalizações",
      tipo: "Auto de Interdição/Embargo",
      descricao: `Fiscalização #${auto.fiscalizacao_id}`,
      prazo,
      icon: ShieldAlert,
      dias: differenceInDays(prazo, hoje),
      href: buildProcessHref("fiscalizacao", auto.fiscalizacao_id),
    });
  });

  (getByPath(data, "Prazos Fiscalizações", "Multas") || []).forEach((multa: any) => {
    const prazo = parseDateOnly(multa.prazo_correcao);
    if (!prazo) return;
    itens.push({
      id: makeId(`multa-${multa.fiscalizacao_id}-${multa.prazo_correcao || "sem-prazo"}`),
      categoria: "Fiscalizações",
      tipo: "Multa",
      descricao: `Fiscalização #${multa.fiscalizacao_id}`,
      prazo,
      icon: CalendarClock,
      dias: differenceInDays(prazo, hoje),
      href: buildProcessHref("fiscalizacao", multa.fiscalizacao_id),
    });
  });

  return itens.sort((a, b) => a.dias - b.dias);
};
