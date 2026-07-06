
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  Filter,
} from "lucide-react";
import React, { JSX } from "react";

export function FiltragemGeral({
  searchTerm,
  onSearchChange,
  tipoFilter,
  onTipoFilterChange,
  onClearTipoFilters,
  onSelectAllTipoFilters,
  statusFilter,
  onStatusFilterChange,
  showTipoFilters,
  onShowTipoFiltersChange,
  TIPO_CONFIG,
  statusFiltro,
  placeholder,
}: {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  tipoFilter?: number[];
  onTipoFilterChange?: (tipo: number) => void;
  onClearTipoFilters?: () => void;
  onSelectAllTipoFilters?: () => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  showTipoFilters?: boolean;
  onShowTipoFiltersChange?: (value: boolean) => void;
  TIPO_CONFIG?: Record<string, { label: string; color: string; icon: any }>;
  statusFiltro: JSX.Element[];
  placeholder?: string;}) {
  return (
    <Card className="mb-6">
      <CardContent className="p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder={placeholder || "Buscar..."}
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <div className="relative">
                {tipoFilter &&
              <Button
                variant="outline"
                className="flex items-center gap-2"
                onClick={() => onShowTipoFiltersChange?.(!showTipoFilters)}
              >
                <Filter className="h-4 w-4" />
                Tipos {tipoFilter.length > 0 && `(${tipoFilter.length})`}
              </Button>
}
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

            <select
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              className="border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
                {statusFiltro.map((option, index) => (
                   <React.Fragment key={index}>{option}</React.Fragment>

                ))}
           </select>
          </div>
        </div>

        {((TIPO_CONFIG && tipoFilter && tipoFilter.length > 0) || statusFilter !== 'all') && (
            <div className="mt-4 flex flex-wrap gap-2">
                {TIPO_CONFIG && tipoFilter &&
                    tipoFilter
                        .filter((tipo) => TIPO_CONFIG[String(tipo)])
                        .map((tipo) => {
                            const tipoInfo = TIPO_CONFIG[String(tipo)];
                            return (
                                <Badge key={tipo} variant="secondary" className={tipoInfo.color}>
                                    {tipoInfo.label}
                                    <button
                                        onClick={() => onTipoFilterChange?.(tipo)}
                                        className="ml-1 hover:text-red-600"
                                    >
                                        ×
                                    </button>
                                </Badge>
                            );
                        })}

                {statusFilter !== 'all' && (
                    <Badge variant="secondary" className="bg-gray-100 text-gray-800">
                        Status:{" "}
                        {statusFilter === "deferida"
                            ? "Deferidas"
                            : statusFilter === "indeferida"
                            ? "Indeferidas"
                            : "Sem Decisão"}
                        <button
                            onClick={() => onStatusFilterChange("all")}
                            className="ml-1 hover:text-red-600"
                        >
                            ×
                        </button>
                    </Badge>
                )}
            </div>
        )}
      </CardContent>
    </Card>
  );
}
