import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Plus, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

const QTD_ITENS_POR_PAGINA = [10, 25, 50, 100];

export type Coluna<T> = {
  id?: string;
  header: React.ReactNode;
  className?: string;
  celula: (row: T) => React.ReactNode;
};

export type PaginacaoProps = {
  paginaAtual: number;
  totalPaginas: number;
  itensPorPagina: number;
  totalItens: number;
  indiceInicio: number;
  indiceFim: number;
  onItensPorPaginaChange: (value: number) => void;
  onPageChange: (page: number) => void;
  onFirstPage: () => void;
  onLastPage: () => void;
  onNextPage: () => void;
  onPreviousPage: () => void;
  itensPorPaginaOptions?: number[];
};

export type SemDadosProps = {
  hasBaseItems: boolean;
  singular: string;
  onCreate?: () => void;
  createLabel?: string;
  genero?: "masculino" | "feminino";
};

export type TipoProcessoConfig = {
  tipo: 'licenciamento';
  texto: string;
  className: string;
  prefixo?: string;
};

export type TabelaProps<T> = {
  titulo?: string;
  descricao?: React.ReactNode;
  colunas: Coluna<T>[];
  dados: T[];
  paginacao?: PaginacaoProps;
  semDados?: SemDadosProps;

  tiposProcesso?: TipoProcessoConfig[];

  extrairInfoProcesso?: (row: T) => {
    tipo?: string;
    codigo?: string | number;
    status?: string;
    classe?: string;
    [key: string]: any;
  };
};

export function Tabela<T>({
  titulo,
  descricao,
  colunas,
  dados,
  paginacao,
  semDados,
  tiposProcesso,
  extrairInfoProcesso
}: TabelaProps<T>) {

  if (!dados || dados.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <SemDados
            hasBaseItems={!!semDados?.hasBaseItems}
            singular={semDados?.singular || "registro"}
            onCreate={semDados?.onCreate}
            createLabel={semDados?.createLabel || "Criar"}
            genero={semDados?.genero}
          />
        </CardContent>
      </Card>
    );
  }

  const formatarCodigoProcesso = (row: T): React.ReactNode => {
    if (!extrairInfoProcesso || !tiposProcesso) {

      const colunaCodigo = colunas.find(col => col.id === 'codigo');
      if (colunaCodigo) {
        return colunaCodigo.celula(row);
      }
      return '-';
    }

    const info = extrairInfoProcesso(row);
    const tipoConfig = tiposProcesso.find(t => t.tipo === info.tipo);

    if (!info.codigo) return '-';

    const prefixo = tipoConfig?.prefixo || '';
    const codigoFormatado = `${prefixo}${info.codigo}`;

    return <span className="font-medium">{codigoFormatado}</span>;
  };

  const renderizarTipoProcesso = (row: T): React.ReactNode => {
    if (!extrairInfoProcesso || !tiposProcesso) {

      const colunaTipo = colunas.find(col => col.id === 'tipo');
      if (colunaTipo) {
        return colunaTipo.celula(row);
      }
      return '-';
    }

    const info = extrairInfoProcesso(row);
    const tipoConfig = tiposProcesso.find(t => t.tipo === info.tipo);

    if (!tipoConfig) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
          {info.tipo || '-'}
        </span>
      );
    }

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${tipoConfig.className}`}>
        {tipoConfig.texto}
      </span>
    );
  };

  const colunasRenderizadas = colunas.map(col => {

    if (col.id === 'codigo' && tiposProcesso && extrairInfoProcesso) {
      return {
        ...col,
        celula: (row: T) => formatarCodigoProcesso(row)
      };
    }

    if (col.id === 'tipo' && tiposProcesso && extrairInfoProcesso) {
      return {
        ...col,
        celula: (row: T) => renderizarTipoProcesso(row)
      };
    }

    return col;
  });

  return (
    <Card>
      {(titulo || descricao || paginacao) && (
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              {titulo && <CardTitle>{titulo}</CardTitle>}
              {descricao && (
                <CardDescription>
                  {descricao}
                </CardDescription>
              )}
            </div>

            {paginacao && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Itens por página:</span>
                <select
                  value={paginacao.itensPorPagina}
                  onChange={(e) => paginacao.onItensPorPaginaChange(Number(e.target.value))}
                  className="border rounded-md px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {(paginacao.itensPorPaginaOptions || QTD_ITENS_POR_PAGINA).map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </CardHeader>
      )}

      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-gray-50">
                {colunasRenderizadas.map((col, idx) => (
                  <th key={col.id || idx} className={`text-left py-3 px-4 font-medium text-gray-500 ${col.className || ""}`}>
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dados.map((row, rIdx) => (
                <tr key={(row as any).id || rIdx} className="border-b hover:bg-gray-50 transition-colors">
                  {colunasRenderizadas.map((col, cIdx) => (
                    <td key={(col.id || cIdx) + "-" + rIdx} className={`py-3 px-4 ${col.className || ""}`}>
                      {col.celula(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {paginacao && (
          <PaginationControls
            paginaAtual={paginacao.paginaAtual}
            totalPaginas={paginacao.totalPaginas}
            totalItens={paginacao.totalItens}
            indiceInicio={paginacao.indiceInicio}
            indiceFim={paginacao.indiceFim}
            onPageChange={paginacao.onPageChange}
            onFirstPage={paginacao.onFirstPage}
            onLastPage={paginacao.onLastPage}
            onNextPage={paginacao.onNextPage}
            onPreviousPage={paginacao.onPreviousPage}
          />
        )}
      </CardContent>
    </Card>
  );
}

function SemDados({ hasBaseItems, singular, onCreate, createLabel, genero }: SemDadosProps) {
  const isMasc = genero === "masculino";
  const nenhum = isMasc ? "Nenhum" : "Nenhuma";
  const encontrado = isMasc ? "encontrado" : "encontrada";
  const primeiroArtigo = isMasc ? "o primeiro" : "a primeira";
  return (
    <div className="text-center py-12 text-gray-500">
      <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
      <p className="font-medium text-lg mb-2">
        {hasBaseItems ? `${nenhum} ${singular} corresponde aos filtros` : `${nenhum} ${singular} ${encontrado}`}
      </p>
      <p className="text-sm">
        {hasBaseItems ? 'Tente ajustar os termos de busca ou filtros' : `Comece criando ${primeiroArtigo} ${singular}.`}
      </p>
    </div>
  );
}

function PaginationControls({
  paginaAtual,
  totalPaginas,
  totalItens,
  indiceInicio,
  indiceFim,
  onPageChange,
  onFirstPage,
  onLastPage,
  onNextPage,
  onPreviousPage
}: {
  paginaAtual: number;
  totalPaginas: number;
  totalItens: number;
  indiceInicio: number;
  indiceFim: number;
  onPageChange: (page: number) => void;
  onFirstPage: () => void;
  onLastPage: () => void;
  onNextPage: () => void;
  onPreviousPage: () => void;
}) {

  const getPageNumbers = () => {
    const pages: number[] = [];
    const maxVisiblePages = 5;

    if (totalPaginas <= maxVisiblePages) {
      for (let i = 1; i <= totalPaginas; i++) pages.push(i);
    } else {
      const start = Math.max(1, paginaAtual - 2);
      const end = Math.min(totalPaginas, start + maxVisiblePages - 1);
      for (let i = start; i <= end; i++) pages.push(i);
    }
    return pages;
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-4 border-t">
      <div className="text-sm text-gray-600">
        Mostrando <span className="font-medium">{indiceInicio}</span> a{" "}
        <span className="font-medium">{Math.min(indiceFim, totalItens)}</span> de{" "}
        <span className="font-medium">{totalItens}</span> resultados
      </div>
      <div className="flex items-center gap-1">
        <Button variant="outline" size="sm" onClick={onFirstPage} disabled={paginaAtual === 1} className="hidden sm:flex">
          <ChevronsLeft className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="sm" onClick={onPreviousPage} disabled={paginaAtual === 1}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="flex gap-1">
          {getPageNumbers().map(page => (
            <Button key={page} variant={paginaAtual === page ? "default" : "outline"} size="sm" onClick={() => onPageChange(page)} className="w-10">
              {page}
            </Button>
          ))}
        </div>
        <Button variant="outline" size="sm" onClick={onNextPage} disabled={paginaAtual === totalPaginas}>
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="sm" onClick={onLastPage} disabled={paginaAtual === totalPaginas} className="hidden sm:flex">
          <ChevronsRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}