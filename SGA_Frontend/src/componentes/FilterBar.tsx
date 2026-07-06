"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Search, Filter } from "lucide-react";

export type SelectOption = {
  value: string;
  label: string;
};

type SelectFilter = {
  id: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
};

export type FilterBarProps = {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  placeholder?: string;
  selects?: SelectFilter[];
  className?: string;
  tipoFilter?: number[];
  onTipoFilterChange?: (tipo: number) => void;
  onClearTipoFilters?: () => void;
  onSelectAllTipoFilters?: () => void;
  showTipoFilters?: boolean;
  onShowTipoFiltersChange?: (value: boolean) => void;
  TIPO_CONFIG?: Record<string, { label: string; color: string; icon: any }>;
  onSearchClick?: () => void;
};

export function FilterBar({
  searchTerm,
  onSearchChange,
  placeholder = "Buscar...",
  selects = [],
  className,
  tipoFilter,
  onTipoFilterChange,
  onClearTipoFilters,
  onSelectAllTipoFilters,
  showTipoFilters,
  onShowTipoFiltersChange,
  TIPO_CONFIG,
  onSearchClick,
}: FilterBarProps) {
  return (
    <Card className={className}>
      <CardContent className="p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder={placeholder}
              value={searchTerm ?? ""}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex gap-2 items-center flex-wrap">
            <div className="relative">
              {tipoFilter && (
                <Button
                  variant="outline"
                  className="flex items-center gap-2"
                  onClick={() => onShowTipoFiltersChange?.(!showTipoFilters)}
                >
                  <Filter className="h-4 w-4" />
                  Tipos {tipoFilter.length > 0 && `(${tipoFilter.length})`}
                </Button>
              )}
              {showTipoFilters && (
                <div className="absolute top-full left-0 mt-2 w-64 bg-white border rounded-md shadow-lg z-10 p-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">Filtrar por Tipo</span>
                    <div className="flex gap-1">
                      <Button variant="outline" size="sm" onClick={onSelectAllTipoFilters}>
                        Todos
                      </Button>
                      <Button variant="outline" size="sm" onClick={onClearTipoFilters}>
                        Limpar
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {TIPO_CONFIG && Object.entries(TIPO_CONFIG).map(([tipo, config]) => (
                      <label key={tipo} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tipoFilter?.includes(Number(tipo))}
                          onChange={() => onTipoFilterChange?.(Number(tipo))}
                          className="rounded border-gray-300"
                        />
                        <div className={`flex items-center gap-1 text-sm ${config.color} px-2 py-1 rounded`}>
                          <config.icon className="h-3 w-3" />
                          <span>{config.label}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {selects.map((select) => (
              <select
                key={select.id}
                aria-label={select.label || select.id}
                value={select.value}
                onChange={(e) => select.onChange(e.target.value)}
                className="border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {select.label && (
                  <option value="" disabled hidden>
                    {select.label}
                  </option>
                )}
                {select.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={onSearchClick} className="p-5">
              Buscar
              <Search className="h-4 w-4" />
            </Button>
        </div>

      </CardContent>
    </Card>
  );
}