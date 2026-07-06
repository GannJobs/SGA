"use client";

import { Input } from "@/components/ui/input";
import { Filter, Search, Folder } from 'lucide-react';
import { ITipologia, IGrupoCondicionante } from "@/services/CondicionanteService";

interface CondicionantesFiltersProps {
  tipologias: ITipologia[];
  grupos?: IGrupoCondicionante[];
  filtroTipologia: number | null;
  filtroGrupo?: number | null;
  filtroDescricao: string;
  onTipologiaChange: (tipologia: number | null) => void;
  onGrupoChange?: (grupo: number | null) => void;
  onDescricaoChange: (descricao: string) => void;
}

export function CondicionantesFilters({
  tipologias,
  grupos = [],
  filtroTipologia,
  filtroGrupo,
  filtroDescricao,
  onTipologiaChange,
  onGrupoChange,
  onDescricaoChange
}: CondicionantesFiltersProps) {
  return (
    <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-3">
      <div className="flex flex-col space-y-2">
        <label htmlFor="tipologia" className="text-sm font-medium flex items-center gap-2">
          <Filter className="h-4 w-4" />
          Tipologia
        </label>
        <select
          id="tipologia"
          name="tipologia"
          value={filtroTipologia || ''}
          onChange={(e) => onTipologiaChange(e.target.value ? parseInt(e.target.value) : null)}
          className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <option value="">Todas as tipologias</option>
          {tipologias.map(tipologia => (
            <option key={tipologia.id} value={tipologia.id}>
              {tipologia.nome}
            </option>
          ))}
        </select>
      </div>
      {grupos.length > 0 && onGrupoChange && (
        <div className="flex flex-col space-y-2">
          <label htmlFor="grupo" className="text-sm font-medium flex items-center gap-2">
            <Folder className="h-4 w-4" />
            Grupo
          </label>
          <select
            id="grupo"
            name="grupo"
            value={filtroGrupo || ''}
            onChange={(e) => onGrupoChange(e.target.value ? parseInt(e.target.value) : null)}
            className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="">Todos os grupos</option>
            {grupos.map(grupo => (
              <option key={grupo.id} value={grupo.id}>
                {grupo.nome}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="flex flex-col space-y-2">
        <label htmlFor="descricao" className="text-sm font-medium flex items-center gap-2">
          <Search className="h-4 w-4" />
          Descrição
        </label>
        <Input
          type="text"
          id="descricao"
          name="descricao"
          value={filtroDescricao}
          onChange={(e) => onDescricaoChange(e.target.value)}
          placeholder="Pesquisar por título ou descrição..."
        />
      </div>
    </div>
  );
}

