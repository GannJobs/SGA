"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FilterBar } from "@/componentes/FilterBar";
import { Badge } from "@/components/ui/badge";
import { FileText, Clock, CheckCircle, XCircle, AlertTriangle, Eye, User, Building, DollarSign, Calendar } from "lucide-react";
import { MultaListService, IMultaList, IDashboardStatsMulta } from "@/services/multa/MultaListService";
import { toast } from "react-toastify";
import { Tabela, Coluna } from "@/componentes/Tabela";

export default function DashboardMulta() {
  const [stats, setStats] = useState<IDashboardStatsMulta>({
    total: 0, pendente: 0, contestada: 0, cancelada: 0, finalizada: 0, vencida: 0, valor_total: 0
  });
  const [multas, setMultas] = useState<IMultaList[]>([]);
  const [filteredMultas, setFilteredMultas] = useState<IMultaList[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const STATUS_FILTERS = {
    ALL:        "all",
    PENDENTE:   "PENDENTE",
    CONTESTADA: "CONTESTADA",
    CANCELADA:  "CANCELADA",
    FINALIZADA: "FINALIZADA",
    VENCIDA:    "VENCIDA",
  } as const;

  const statusSelectOptions = [
    { value: STATUS_FILTERS.ALL,        label: "Todos os status"  },
    { value: STATUS_FILTERS.PENDENTE,   label: "Pendente"         },
    { value: STATUS_FILTERS.CONTESTADA, label: "Contestada"       },
    { value: STATUS_FILTERS.CANCELADA,  label: "Cancelada"        },
    { value: STATUS_FILTERS.FINALIZADA, label: "Finalizada"       },
    { value: STATUS_FILTERS.VENCIDA,    label: "Vencida"          },
  ];
  const [itensPorPagina, setItensPorPagina] = useState(10);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const router = useRouter();
  const multaService = new MultaListService();

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    filterMultas();
  }, [searchTerm, statusFilter, multas]);


  useEffect(() => {
    setPaginaAtual(1);
  }, [searchTerm, statusFilter, itensPorPagina]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const data = await multaService.getDashboardData();
      setStats(data.stats);
      setMultas(data.multas);
    } catch (error) {
      console.error("Erro ao carregar dashboard:", error);
      toast.error("Erro ao carregar dados das multas");
    } finally {
      setLoading(false);
    }
  };


  const normalizeStatus = (s?: string) => (s ?? '').toUpperCase();

  const getStatusLabel = (status: string) => {
    switch (normalizeStatus(status)) {
      case 'PENDENTE':   return 'Pendente';
      case 'CONTESTADA': return 'Contestada';
      case 'CANCELADA':  return 'Cancelada';
      case 'FINALIZADA': return 'Finalizada';
      case 'VENCIDA':    return 'Vencida';
      default:           return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (normalizeStatus(status)) {
      case 'PENDENTE':   return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'CONTESTADA': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'CANCELADA':  return 'bg-red-100 text-red-800 border-red-200';
      case 'FINALIZADA': return 'bg-green-100 text-green-800 border-green-200';
      case 'VENCIDA':    return 'bg-orange-100 text-orange-800 border-orange-200';
      default:           return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (normalizeStatus(status)) {
      case 'PENDENTE':   return <Clock className="h-4 w-4" />;
      case 'CONTESTADA': return <AlertTriangle className="h-4 w-4" />;
      case 'CANCELADA':  return <XCircle className="h-4 w-4" />;
      case 'FINALIZADA': return <CheckCircle className="h-4 w-4" />;
      case 'VENCIDA':    return <AlertTriangle className="h-4 w-4" />;
      default:           return <FileText className="h-4 w-4" />;
    }
  };

  const filterMultas = () => {
    let filtered = multas;

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(multa =>
        (multa.entidade_nome?.toLowerCase() || '').includes(term) ||
        (multa.fiscalizado_nome?.toLowerCase() || '').includes(term) ||
        (multa.status?.toLowerCase() || '').includes(term) ||
        (multa.fiscalizacao_codigo?.toLowerCase() || '').includes(term)
      );
    }

    if (statusFilter !== STATUS_FILTERS.ALL) {
      filtered = filtered.filter(multa => normalizeStatus(multa.status) === statusFilter);
    }

    setFilteredMultas(filtered);
  };

  const handleViewMulta = (id: number) => {
    router.push(`/multas/${id}`);
  };

  const handleNovaMulta = () => {
    toast.info("Funcionalidade de nova multa em desenvolvimento");
  };

  const handleExport = () => {
    toast.info("Funcionalidade de exportação em desenvolvimento");
  };

  const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  };

  const totalItens = filteredMultas.length;
  const totalPaginas = Math.max(1, Math.ceil(totalItens / itensPorPagina));
  const indiceInicio = (paginaAtual - 1) * itensPorPagina;
  const indiceFim = indiceInicio + itensPorPagina;
  const currentMultas = filteredMultas.slice(indiceInicio, indiceFim);
  const currentMultasWithId = currentMultas.map((item) => ({ ...item, id: item.id }));

  function goToPage(page: number) {
    setPaginaAtual(Math.min(Math.max(page, 1), totalPaginas));
  }
  function goToFirstPage() { setPaginaAtual(1); }
  function goToLastPage() { setPaginaAtual(totalPaginas); }
  function goToNextPage() { setPaginaAtual((p) => Math.min(p + 1, totalPaginas)); }
  function goToPreviousPage() { setPaginaAtual((p) => Math.max(p - 1, 1)); }

  const colunas: Coluna<any>[] = [
    {
      id: "codigo",
      header: "Código",
      celula: (row: any) => (
        <div>
          <div className="font-medium text-gray-900">MULT-{row.id}</div>
          <div className="text-xs text-gray-500">Ref: {row.fiscalizacao_codigo}</div>
        </div>
      ),
    },
    {
      id: "entidade",
      header: (
        <span className="flex items-center gap-1"><Building className="inline-block h-4 w-4" /> Entidade</span>
      ),
      celula: (row: any) => (
        <div className="text-sm text-gray-900 font-medium">{row.entidade_nome}</div>
      ),
    },
    {
      id: "fiscalizado",
      header: (
        <span className="flex items-center gap-1"><User className="inline-block h-4 w-4" /> Fiscalizado</span>
      ),
      celula: (row: any) => (
        <div className="text-sm text-gray-900">{row.fiscalizado_nome}</div>
      ),
    },
    {
      id: "valor",
      header: "Valor",
      celula: (row: any) => (
        <div className="text-sm font-semibold text-gray-900">{formatCurrency(row.valor)}</div>
      ),
    },
    {
      id: "vencimento",
      header: (
        <span><Calendar className="inline-block h-4 w-4" /> Vencimento</span>
      ),
      celula: (row: any) => (
        <div className="text-sm text-gray-500">
          {row.data_vencimento ? row.data_vencimento : 'Não definido'}
          {row.data_vencimento && new Date(row.data_vencimento) < new Date() && row.status === 'VENCIDA' && (
            <span className="ml-2 text-xs font-medium text-orange-700 bg-orange-50 border border-orange-200 rounded px-1.5 py-0.5">
              Vencida
            </span>
          )}
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      celula: (row: any) => (
        <Badge variant="secondary" className={`flex items-center gap-1 w-fit ${getStatusColor(row.status)}`}>
          {getStatusIcon(row.status)}
          {getStatusLabel(row.status)}
        </Badge>
      ),
    },
    {
      id: "acoes",
      header: "Ações",
      celula: (row: any) => (
        <Button variant="outline" size="sm" onClick={() => handleViewMulta(row.id)} className="flex items-center gap-1">
          <Eye className="h-4 w-4" />
          Visualizar
        </Button>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen  p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse mb-8">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 mb-8">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
            ))}
          </div>

          <div className="bg-white rounded-lg border shadow-sm">
            <div className="p-6 border-b">
              <div className="h-6 bg-gray-200 rounded w-1/4"></div>
            </div>
            <div className="p-6 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-12 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen  p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Dashboard de Multas</h1>
              <p className="text-gray-600 mt-2">
                Gerencie e acompanhe todas as multas aplicadas em fiscalizações
              </p>
            </div>

          </div>
        </header>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 mb-8">
          <Card className="bg-white border-l-4 border-l-blue-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Total
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
              <p className="text-sm text-gray-600 mt-1">Multas no sistema</p>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-yellow-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Pendentes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-gray-900">{stats.pendente}</p>
              <p className="text-sm text-gray-600 mt-1">
                {stats.total > 0 ? `${Math.round((stats.pendente / stats.total) * 100)}% do total` : '0%'}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-green-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Finalizadas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-gray-900">{stats.finalizada}</p>
              <p className="text-sm text-gray-600 mt-1">
                {stats.total > 0 ? `${Math.round((stats.finalizada / stats.total) * 100)}% do total` : '0%'}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-blue-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                Contestadas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-gray-900">{stats.contestada}</p>
              <p className="text-sm text-gray-600 mt-1">
                {stats.total > 0 ? `${Math.round((stats.contestada / stats.total) * 100)}% do total` : '0%'}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-red-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <XCircle className="h-4 w-4" />
                Canceladas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-gray-900">{stats.cancelada}</p>
              <p className="text-sm text-gray-600 mt-1">
                {stats.total > 0 ? `${Math.round((stats.cancelada / stats.total) * 100)}% do total` : '0%'}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-orange-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                Vencidas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-gray-900">{stats.vencida}</p>
              <p className="text-sm text-gray-600 mt-1">
                {stats.total > 0 ? `${Math.round((stats.vencida / stats.total) * 100)}% do total` : '0%'}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-purple-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Valor Total
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xl font-bold text-gray-900 break-words">
                {formatCurrency(stats.valor_total)}
              </p>
              <p className="text-xs text-gray-600 mt-1">Soma de todas as multas</p>
            </CardContent>
          </Card>
        </div>

        <FilterBar
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          placeholder="Buscar por entidade, fiscalizado, status ou código..."
          selects={[
            { id: "status", label: "Status", options: statusSelectOptions, value: statusFilter, onChange: setStatusFilter },
          ]}
        />

        <Tabela
          titulo="Multas Aplicadas"
          descricao={<span>{filteredMultas.length} de {multas.length} multas encontradas</span>}
          colunas={colunas}
          dados={currentMultasWithId}
          semDados={{
            hasBaseItems: multas.length > 0,
            singular: "multa",
            onCreate: handleNovaMulta,
            createLabel: "Criar Multa",
          }}
          paginacao={{
            paginaAtual,
            totalPaginas,
            itensPorPagina,
            totalItens,
            indiceInicio,
            indiceFim: Math.min(indiceFim, totalItens),
            onItensPorPaginaChange: setItensPorPagina,
            onPageChange: goToPage,
            onFirstPage: goToFirstPage,
            onLastPage: goToLastPage,
            onNextPage: goToNextPage,
            onPreviousPage: goToPreviousPage,
          }}
        />
      </div>
    </div>
  );
}