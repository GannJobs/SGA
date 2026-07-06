"use client";

import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Edit, Save, X, Clock, AlertCircle, ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "react-toastify";

export interface PrazoItem {
  nome: string;
  prazo: number;
  prazo_analise: number;
  tipoL?: number;
}

interface PrazosEditorProps {
  prazos: PrazoItem[] | string | null | undefined;
  onSave: (prazos: PrazoItem[]) => Promise<void>;
  readOnly?: boolean;
}

const TIPO_L_LABELS: Record<number, string> = {
  1: "Tipo 1 – LP",
  2: "Tipo 2 – LI",
  3: "Tipo 3 – LO",
  4: "Tipo 4 – LP/LI",
  5: "Tipo 5 – LP/LO",
  6: "Tipo 6 – LI/LO",
  7: "Tipo 7 – LP/LI/LO",
  8: "Tipo 8 – LAC",
  9: "Tipo 9 – RAS",
  10: "Tipo 10 – ALA",
};

function parsePrazos(raw: PrazoItem[] | string | null | undefined): PrazoItem[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function labelForItem(item: PrazoItem): string {
  if (item.nome === "Licenciamento Ambiental" && typeof item.tipoL === "number") {
    return TIPO_L_LABELS[item.tipoL] ?? `Tipo ${item.tipoL}`;
  }
  return item.nome;
}

function diasParaTexto(dias: number): string {
  if (dias === 0) return "Sem prazo";
  if (dias % 365 === 0) return `${dias / 365} ano${dias / 365 > 1 ? "s" : ""}`;
  if (dias % 30 === 0) return `${dias / 30} mes${dias / 30 > 1 ? "es" : ""}`;
  return `${dias} dia${dias > 1 ? "s" : ""}`;
}

interface PrazoRowProps {
  item: PrazoItem;
  index: number;
  editingIndex: number | null;
  onStartEdit: (i: number) => void;
  onCancelEdit: () => void;
  onSaveRow: (i: number, prazo: number, prazo_analise: number) => void;
  readOnly: boolean;
}

function PrazoRow({
  item,
  index,
  editingIndex,
  onStartEdit,
  onCancelEdit,
  onSaveRow,
  readOnly,
}: PrazoRowProps) {
  const isEditing = editingIndex === index;
  const [prazoVal, setPrazoVal] = useState(String(item.prazo));
  const [analiseVal, setAnaliseVal] = useState(String(item.prazo_analise));

  const handleStartEdit = () => {
    setPrazoVal(String(item.prazo));
    setAnaliseVal(String(item.prazo_analise));
    onStartEdit(index);
  };

  const handleSave = () => {
    const p = parseInt(prazoVal, 10);
    const a = parseInt(analiseVal, 10);
    if (isNaN(p) || p < 0 || isNaN(a) || a < 0) {
      toast.error("Informe valores numéricos válidos (≥ 0).");
      return;
    }
    onSaveRow(index, p, a);
  };

  return (
    <div
      className={`rounded-lg border transition-colors ${
        isEditing
          ? "border-blue-300 bg-blue-50 dark:border-blue-700 dark:bg-blue-950/30"
          : "border-gray-100 dark:border-gray-800 hover:border-gray-200 dark:hover:border-gray-700"
      }`}
      style={{ padding: "12px 14px" }}
    >
      <div className="flex items-center gap-3 flex-wrap">
        <span
          className="font-medium text-sm flex-1 min-w-0 truncate"
          style={{ color: "var(--color-text-primary)" }}
        >
          {labelForItem(item)}
        </span>

        {!isEditing ? (
          <>
            <div className="flex items-center gap-1.5" style={{ minWidth: 120 }}>
              <i className="ti ti-file-certificate" style={{ fontSize: 14, color: "var(--color-text-secondary)" }} aria-hidden />
              <span className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Validade:</span>
              <Badge
                variant="outline"
                className="text-xs font-normal"
                style={{
                  borderColor: item.prazo === 0 ? "var(--color-border-tertiary)" : undefined,
                  color: item.prazo === 0 ? "var(--color-text-secondary)" : undefined,
                }}
              >
                {diasParaTexto(item.prazo)}
              </Badge>
            </div>

            <div className="flex items-center gap-1.5" style={{ minWidth: 140 }}>
              <i className="ti ti-clock-check" style={{ fontSize: 14, color: "var(--color-text-secondary)" }} aria-hidden />
              <span className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Análise:</span>
              <Badge
                variant={item.prazo_analise === 0 ? "secondary" : "default"}
                className="text-xs font-normal"
              >
                {diasParaTexto(item.prazo_analise)}
              </Badge>
              {(
                <AlertCircle
                  className="w-3.5 h-3.5 text-amber-500"
                  title="Prazo de análise maior que a validade"
                />
              )}
            </div>

            {!readOnly && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleStartEdit}
                className="h-7 w-7 p-0 ml-auto"
                title="Editar prazos"
              >
                <Edit className="w-3.5 h-3.5" />
              </Button>
            )}
          </>
        ) : (
          <div className="flex items-end gap-3 flex-wrap w-full mt-2">
            <div className="flex flex-col gap-1" style={{ minWidth: 120 }}>
              <Label htmlFor={`prazo-${index}`} className="text-xs">
                Validade (dias)
              </Label>
              <Input
                id={`prazo-${index}`}
                type="number"
                min={0}
                value={prazoVal}
                onChange={(e) => setPrazoVal(e.target.value)}
                className="h-8 w-28 text-sm"
              />
              {prazoVal !== "" && !isNaN(Number(prazoVal)) && (
                <span className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                  ≈ {diasParaTexto(Number(prazoVal))}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1" style={{ minWidth: 120 }}>
              <Label htmlFor={`analise-${index}`} className="text-xs">
                Prazo análise (dias)
              </Label>
              <Input
                id={`analise-${index}`}
                type="number"
                min={0}
                value={analiseVal}
                onChange={(e) => setAnaliseVal(e.target.value)}
                className="h-8 w-28 text-sm"
              />
              {analiseVal !== "" && !isNaN(Number(analiseVal)) && (
                <span className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                  ≈ {diasParaTexto(Number(analiseVal))}
                </span>
              )}
            </div>

            <div className="flex gap-2 pb-0.5">
              <Button type="button" size="sm" className="h-8" onClick={handleSave}>
                <Save className="w-3.5 h-3.5 mr-1" />
                Salvar
              </Button>
              <Button type="button" variant="ghost" size="sm" className="h-8" onClick={onCancelEdit}>
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface GrupoProps {
  nome: string;
  items: { item: PrazoItem; originalIndex: number }[];
  editingIndex: number | null;
  onStartEdit: (i: number) => void;
  onCancelEdit: () => void;
  onSaveRow: (i: number, prazo: number, prazo_analise: number) => void;
  readOnly: boolean;
}

function GrupoPrazos({
  nome,
  items,
  editingIndex,
  onStartEdit,
  onCancelEdit,
  onSaveRow,
  readOnly,
}: GrupoProps) {
  const [open, setOpen] = useState(true);
  const hasSubtipos = items.some((x) => typeof x.item.tipoL === "number");

  return (
    <div className="mb-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 text-left mb-2"
      >
        {open ? (
          <ChevronDown className="w-4 h-4" style={{ color: "var(--color-text-secondary)" }} />
        ) : (
          <ChevronRight className="w-4 h-4" style={{ color: "var(--color-text-secondary)" }} />
        )}
        <span className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>
          {nome}
        </span>
        {hasSubtipos && (
          <Badge variant="secondary" className="text-xs font-normal ml-1">
            {items.length} subtipos
          </Badge>
        )}
      </button>

      {open && (
        <div className="space-y-1.5 pl-6">
          {items.map(({ item, originalIndex }) => (
            <PrazoRow
              key={`${originalIndex}`}
              item={item}
              index={originalIndex}
              editingIndex={editingIndex}
              onStartEdit={onStartEdit}
              onCancelEdit={onCancelEdit}
              onSaveRow={onSaveRow}
              readOnly={readOnly}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function PrazosEditor({ prazos, onSave, readOnly = false }: PrazosEditorProps) {
  const [items, setItems] = useState<PrazoItem[]>(() => parsePrazos(prazos));
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const grupos = useMemo(() => {
    const map = new Map<string, { item: PrazoItem; originalIndex: number }[]>();
    items.forEach((item, i) => {
      const key = item.nome;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push({ item, originalIndex: i });
    });
    return map;
  }, [items]);

  const handleSaveRow = (index: number, prazo: number, prazo_analise: number) => {
    setItems((prev) =>
      prev.map((it, i) => (i === index ? { ...it, prazo, prazo_analise } : it))
    );
    setEditingIndex(null);
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      await onSave(items);
    } finally {
      setSaving(false);
    }
  };

  if (items.length === 0) {
    return (
      <div
        className="rounded-lg border border-dashed p-6 text-center text-sm"
        style={{ color: "var(--color-text-secondary)", borderColor: "var(--color-border-tertiary)" }}
      >
        <Clock className="w-5 h-5 mx-auto mb-2 opacity-40" />
        Nenhum prazo configurado para esta entidade.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2 flex-wrap">
        <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
          Configure a validade (vigência do processo) e o prazo interno de análise para cada tipo.
        </p>
        {!readOnly && (
          <Button
            type="button"
            size="sm"
            onClick={handleSaveAll}
            disabled={saving || editingIndex !== null}
            className="shrink-0"
          >
            <Save className="w-3.5 h-3.5 mr-1.5" />
            {saving ? "Salvando..." : "Salvar todos"}
          </Button>
        )}
      </div>

      <div
        className="flex gap-4 text-xs mb-4 p-3 rounded-lg"
        style={{
          background: "var(--color-background-secondary)",
          color: "var(--color-text-secondary)",
          borderRadius: "var(--border-radius-md)",
        }}
      >
        <span className="flex items-center gap-1.5">
          <i className="ti ti-file-certificate" style={{ fontSize: 14 }} aria-hidden />
          <strong style={{ color: "var(--color-text-primary)" }}>Validade:</strong> vigência do processo após emissão
        </span>
        <span className="flex items-center gap-1.5">
          <i className="ti ti-clock-check" style={{ fontSize: 14 }} aria-hidden />
          <strong style={{ color: "var(--color-text-primary)" }}>Análise:</strong> prazo interno para técnicos concluírem a análise
        </span>
      </div>

      {[...grupos.entries()].map(([nome, groupItems]) => (
        <GrupoPrazos
          key={nome}
          nome={nome}
          items={groupItems}
          editingIndex={editingIndex}
          onStartEdit={setEditingIndex}
          onCancelEdit={() => setEditingIndex(null)}
          onSaveRow={handleSaveRow}
          readOnly={readOnly}
        />
      ))}
    </div>
  );
}