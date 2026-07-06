import React from "react";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Plus,
    FileText,
    Eye,
    Building,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    User,
    Calendar
} from "lucide-react";

const ITEMS_PER_PAGE_OPTIONS = [10, 25, 50, 100];

interface ListagemGeralProps {

    titulo?: string;
    nomeItem: string;
    nomeItens: string;
    TitulosDeColuna?: any[];
    prefixoCodigo?: string;

    listaDeITens: any[];
    itensAtuais: any[];
    itensFiltrados: any[];
    onViewItem: (id: number) => void;
    onNovoItem: () => void;
    getTipoInfo: (tipo: number) => any;
    getStatusInfo: (aprovada: boolean | null) => any;

    currentPage: number;
    totalPages: number;
    itemsPerPage: number;
    totalItems: number;
    startIndex: number;
    endIndex: number;
    onItemsPerPageChange: (value: number) => void;
    onPageChange: (page: number) => void;
    onFirstPage: () => void;
    onLastPage: () => void;
    onNextPage: () => void;
    onPreviousPage: () => void;

    ItemRow: React.FC<any>;
}

export function ListagemGeral({

    titulo,
    nomeItem,
    nomeItens,
    TitulosDeColuna,
    prefixoCodigo,

    listaDeITens,
    itensAtuais,
    itensFiltrados,
    onViewItem,
    onNovoItem,
    getTipoInfo,
    getStatusInfo,

    currentPage,
    totalPages,
    itemsPerPage,
    totalItems,
    startIndex,
    endIndex,
    onItemsPerPageChange,
    onPageChange,
    onFirstPage,
    onLastPage,
    onNextPage,
    onPreviousPage

    , ItemRow
}: ListagemGeralProps) {

    if (itensFiltrados.length === 0) {
        return (
            <Card>
                <CardContent className="p-6">
                    <EmptyState
                        hasSolicitacoes={listaDeITens?.length > 0}
                        onNovoItem={onNovoItem}
                        nomeItem={nomeItem}
                    />
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <CardTitle>{titulo}</CardTitle>
                        <CardDescription>
                            Mostrando {startIndex + 1}-{Math.min(endIndex, totalItems)} de {totalItems} {nomeItens}
                            {listaDeITens?.length !== itensFiltrados.length &&
                                ` (filtrado de ${listaDeITens.length} total)`
                            }
                        </CardDescription>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-600">Itens por página:</span>
                        <select
                            value={itemsPerPage}
                            onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
                            className="border rounded-md px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            {ITEMS_PER_PAGE_OPTIONS.map(option => (
                                <option key={option} value={option}>{option}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b bg-gray-50">
                                {TitulosDeColuna?.map((titulo, index) => (
                                    <React.Fragment key={index}>{titulo}</React.Fragment>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {itensAtuais?.map((item) => (
                                <ItemRow
                                    key={item.id}
                                    item={item}
                                    onViewItem={onViewItem}
                                    getTipoInfo={getTipoInfo}
                                    getStatusInfo={getStatusInfo}
                                    prefixoCodigo={prefixoCodigo}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>

                <PaginationControls
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={totalItems}
                    startIndex={startIndex}
                    endIndex={endIndex}
                    onPageChange={onPageChange}
                    onFirstPage={onFirstPage}
                    onLastPage={onLastPage}
                    onNextPage={onNextPage}
                    onPreviousPage={onPreviousPage}
                />
            </CardContent>
        </Card>

    )
}

function EmptyState({
    hasSolicitacoes,
    onNovoItem,
    nomeItem,
}: {
    hasSolicitacoes: boolean;
    onNovoItem: () => void;
    nomeItem: string;
}) {
    return (
        <div className="text-center py-12 text-gray-500">
            <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="font-medium text-lg mb-2">
                {hasSolicitacoes ? `Nenhuma ${nomeItem} corresponde aos filtros` : `Nenhuma ${nomeItem} encontrada`}
            </p>
            <p className="text-sm">
                {hasSolicitacoes
                    ? 'Tente ajustar os termos de busca ou filtros'
                    : `Comece criando a primeira ${nomeItem}.`
                }
            </p>
            {!hasSolicitacoes && (
                <Button onClick={onNovoItem} className="mt-4">
                    <Plus className="h-4 w-4 mr-2" />
                    Criar Primeiro(a) {nomeItem}
                </Button>
            )}
        </div>
    );
}

function PaginationControls({
    currentPage,
    totalPages,
    totalItems,
    startIndex,
    endIndex,
    onPageChange,
    onFirstPage,
    onLastPage,
    onNextPage,
    onPreviousPage
}: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    startIndex: number;
    endIndex: number;
    onPageChange: (page: number) => void;
    onFirstPage: () => void;
    onLastPage: () => void;
    onNextPage: () => void;
    onPreviousPage: () => void;
}) {

    const getPageNumbers = () => {
        const pages = [];
        const maxVisiblePages = 5;

        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) pages.push(i);
        } else {
            const start = Math.max(1, currentPage - 2);
            const end = Math.min(totalPages, start + maxVisiblePages - 1);

            for (let i = start; i <= end; i++) pages.push(i);
        }

        return pages;
    };

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-4 border-t">
            <div className="text-sm text-gray-600">
                Mostrando <span className="font-medium">{startIndex + 1}</span> a{" "}
                <span className="font-medium">{Math.min(endIndex, totalItems)}</span> de{" "}
                <span className="font-medium">{totalItems}</span> resultados
            </div>

            <div className="flex items-center gap-1">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={onFirstPage}
                    disabled={currentPage === 1}
                    className="hidden sm:flex"
                >
                    <ChevronsLeft className="h-4 w-4" />
                </Button>

                <Button
                    variant="outline"
                    size="sm"
                    onClick={onPreviousPage}
                    disabled={currentPage === 1}
                >
                    <ChevronLeft className="h-4 w-4" />
                </Button>

                <div className="flex gap-1">
                    {getPageNumbers().map(page => (
                        <Button
                            key={page}
                            variant={currentPage === page ? "default" : "outline"}
                            size="sm"
                            onClick={() => onPageChange(page)}
                            className="w-10"
                        >
                            {page}
                        </Button>
                    ))}
                </div>

                <Button
                    variant="outline"
                    size="sm"
                    onClick={onNextPage}
                    disabled={currentPage === totalPages}
                >
                    <ChevronRight className="h-4 w-4" />
                </Button>

                <Button
                    variant="outline"
                    size="sm"
                    onClick={onLastPage}
                    disabled={currentPage === totalPages}
                    className="hidden sm:flex"
                >
                    <ChevronsRight className="h-4 w-4" />
                </Button>
            </div>
        </div>
    );
}