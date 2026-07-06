"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, FileText, Eye, Building, Clock, CheckCircle, XCircle, User, Calendar, XOctagon, XSquare, BookText, Search, Filter, Leaf } from "lucide-react";
import { SolicitacaoListService, ISolicitacaoList, IDashboardStats, IPaginacaoResponse } from "@/services/solicitacao/SolicitacaoListService";
import { toast } from "react-toastify";
import { Tabela, Coluna } from "@/componentes/Tabela";
import { Badge } from "@/components/ui/badge";
import { FilterTableService } from "@/services/filterTable";
import { BadgeMeuProcesso } from "@/componentes/BadgeMeuProcesso";

const TIPOS = {
  LICENCIAMENTO: 1
} as const;

const STATUS_FILTERS = {
  ALL: "all",
  EM_ANALISE: "em_analise",
  DEFERIDA: "deferida",
  INDEFERIDA: "indeferida",
  AGUARDANDO_PAGAMENTO: "aguardando_pagamento",
} as const;

const TIPO_CONFIG = {
  [TIPOS.LICENCIAMENTO]: {
    label: "Licenciamento Ambiental",
    color: "bg-blue-100 text-blue-800 border-blue-200",
    icon: FileText
  }
};

const STATUS_CONFIG = {
  [STATUS_FILTERS.EM_ANALISE]: {
    label: "Em Análise",
    color: "bg-yellow-100 text-yellow-800 border-yellow-200",
    icon: Clock,
  },
  [STATUS_FILTERS.DEFERIDA]: {
    label: "Deferida",
    color: "bg-green-100 text-green-800 border-green-200",
    icon: CheckCircle,
  },
  [STATUS_FILTERS.INDEFERIDA]: {
    label: "Indeferida",
    color: "bg-red-100 text-red-800 border-red-200",
    icon: XCircle,
  },
  [STATUS_FILTERS.AGUARDANDO_PAGAMENTO]: {
    label: "Aguardando Pagamento",
    color: "bg-orange-100 text-orange-800 border-orange-200",
    icon: Clock,
  },
} as const;

export default function DashboardSolicitacao() {
  const [stats, setStats] = useState<IDashboardStats>(getInitialStats());
  const [solicitacoesData, setSolicitacoesData] = useState<any>(null);
  const [paginacao, setPaginacao] = useState<IPaginacaoResponse<ISolicitacaoList> | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [tipoFilter, setTipoFilter] = useState<number[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>(STATUS_FILTERS.ALL);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [itensPorPagina, setItensPorPagina] = useState(10);
  const [showTipoFilters, setShowTipoFilters] = useState(false);
  const router = useRouter();
  const solicitacaoService = new SolicitacaoListService();
  const isInitialMount = useRef(true);

  const statusSelectOptions = [
    { value: STATUS_FILTERS.ALL, label: "Todos os status" },
    { value: STATUS_FILTERS.EM_ANALISE, label: "Em Análise" },
    { value: STATUS_FILTERS.DEFERIDA, label: "Deferida" },
    { value: STATUS_FILTERS.INDEFERIDA, label: "Indeferida" },
    { value: STATUS_FILTERS.AGUARDANDO_PAGAMENTO, label: "Aguardando Pagamento" },
  ];

  const [filtrosAtivos, setFiltrosAtivos] = useState(false);

  useEffect(() => {
    if (isInitialMount.current) {
      solicitacaoService.getDashboardData().then((data) => {
        setStats(data.stats);
      });

      loadSolicitacoesPaginated();
      isInitialMount.current = false;
      return;
    }

    if (filtrosAtivos) {
      loadData();
    } else {
      loadSolicitacoesPaginated();
    }

  }, [paginaAtual, itensPorPagina]);

  const totalPaginas = paginacao?.total_pagina || 0;
  const totalItens = paginacao?.total_objetos || 0;
  const indiceInicio = paginacao ? (paginacao.pagina - 1) * paginacao.quantidade_por_pagina + 1 : 0;
  const indiceFim = paginacao ? Math.min(indiceInicio + paginacao.quantidade_por_pagina - 1, paginacao.total_objetos) : 0;

  const colunas: Coluna<any>[] = [
    {
      id: "codigo",
      header: "Código",
      celula: (row: any) => (
        <div className="space-y-1">
          <div className="font-medium text-gray-900">SOL-{row.id}</div>
          <BadgeMeuProcesso isMeu={row.is_meu} />
        </div>
      ),
    },
    {
      id: "requerente",
      header: (
        <span className="flex items-center gap-1">
          <User className="inline-block h-4 w-4" /> Requerente
        </span>
      ),
      celula: (row: any) => (
        <div className="text-sm text-gray-900">{row.requerente_nome || String(row.requerente)}</div>
      ),
    },
    {
      id: "entidade",
      header: (
        <span className="flex items-center gap-1">
          <Building className="inline-block h-4 w-4" /> Entidade
        </span>
      ),
      celula: (row: any) => (
        <div className="text-sm text-gray-900">{row.entidade_nome || String(row.entidade)}</div>
      ),
    },
    {
      id: "tipo",
      header: "Tipo",
      celula: (row: any) => {
        const tipoInfo = getTipoInfo(row.tipo);
        const Icon = tipoInfo.icon;
        return (
          <Badge variant="secondary" className={`flex items-center gap-1 w-fit ${tipoInfo.color}`}>
            <Icon className="h-4 w-4" />
            {tipoInfo.label}
          </Badge>
        );
      },
    },
    {
      id: "status",
      header: "Status",
      celula: (row: any) => {
        const statusKey = getRowStatusKey(row);
        const statusInfo = getStatusInfoByKey(statusKey);
        const Icon = statusInfo.icon;
        return (
          <Badge variant="secondary" className={`flex items-center gap-1 w-fit ${statusInfo.color}`}>
            <Icon className="h-4 w-4" />
            {statusInfo.label}
          </Badge>
        );
      },
    },
    {
      id: "data",
      header: (
        <span>
          <Calendar className="inline-block h-4 w-4" /> Data de Criação
        </span>
      ),
      celula: (row: any) => (
        <div className="text-sm text-gray-500">{formatarData(row.created_at)}</div>
      ),
    },
    {
      id: "acoes",
      header: "Ações",
      celula: (row: any) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleViewSolicitacao(row.id)}
          className="flex items-center gap-1"
        >
          <Eye className="h-4 w-4" />
          Visualizar
        </Button>
      ),
    },
  ];

  async function loadSolicitacoesPaginated() {
    try {
      setLoading(true);
      const response = await solicitacaoService.getSolicitacoesPaginated(paginaAtual, itensPorPagina);

      setPaginacao({
        pagina: response.pagina || paginaAtual,
        total_pagina: response.total_pagina || 1,
        quantidade_por_pagina: response.quantidade_por_pagina || itensPorPagina,
        total_objetos: response.total_objetos || 0,
        objetos: response.objetos || [],
      });

      setSolicitacoesData({
        total: response.total || 0,
        aprovadas: response.aprovadas || 0,
        analise: response.analise || 0,
        rejeitadas: response.rejeitadas || 0,
        aguardando_pagamento: response.aguardando_pagamento || 0,
        objetos: response.objetos || [],
        total_pagina: response.total_pagina || 1,
        quantidade_por_pagina: response.quantidade_por_pagina || 10,
        total_objetos: response.total_objetos || 0,
      });

    } catch (error) {
      console.error("Erro ao carregar solicitações:", error);
      toast.error("Erro ao carregar solicitações");
    } finally {
      setLoading(false);
    }
  }

  function normalizeKey(input?: string) {
    if (!input) return "";
    return String(input)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "_");
  }

  function formatarData(dataString: string | null | undefined): string {
    if (!dataString) return 'Data não informada';

    const formatoDDMMYYYY = /^\d{2}\/\d{2}\/\d{4}$/;
    if (formatoDDMMYYYY.test(dataString)) {

      return dataString;
    }

    try {
      const data = new Date(dataString);
      if (isNaN(data.getTime())) {
        return dataString;
      }
      return data.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch {
      return dataString;
    }
  }

  function getRowStatusKey(sol: any): keyof typeof STATUS_CONFIG | typeof STATUS_FILTERS.ALL {
    const raw = sol.status || sol.situacao || sol.status_solicitacao;
    if (raw) {
      const key = normalizeKey(raw);

      if (key === "em_análise" || key === "em_analise" || key === "analise") {
        return STATUS_FILTERS.EM_ANALISE;
      }
      if (key === "deferido" || key === "deferida") {
        return STATUS_FILTERS.DEFERIDA;
      }
      if (key === "indeferido" || key === "indeferida") {
        return STATUS_FILTERS.INDEFERIDA;
      }
      if (key === "aguardando_pagamento" || key === "aguardando pagamento") {
        return STATUS_FILTERS.AGUARDANDO_PAGAMENTO;
      }

      if (key in STATUS_CONFIG) return key as keyof typeof STATUS_CONFIG;
    }

    return STATUS_FILTERS.EM_ANALISE;
  }

  const FilterService = new FilterTableService();

  const mapStatusFilterToApi = (status: string): string | undefined => {
    if (status === STATUS_FILTERS.ALL) return undefined;

    switch (status) {
      case STATUS_FILTERS.EM_ANALISE:
        return "em análise";
      case STATUS_FILTERS.DEFERIDA:
        return "deferida";
      case STATUS_FILTERS.INDEFERIDA:
        return "indeferida";
      case STATUS_FILTERS.AGUARDANDO_PAGAMENTO:
        return "aguardando pagamento";
      default:
        return undefined;
    }
  };

  const loadData = async () => {
    const texto = searchTerm.trim();
    const statusApi = mapStatusFilterToApi(statusFilter);
    const hasFilters = !!texto || !!statusApi || tipoFilter.length > 0;

    if (!hasFilters) {

      setFiltrosAtivos(false);
      await loadSolicitacoesPaginated();
      return;
    }

    setLoading(true);
    try {
      const response = await FilterService.getListaFiltrada(
        "0",
        texto,
        statusApi,
        paginaAtual,
        itensPorPagina,
        tipoFilter.map(Number).join(",")
      );

      if (response) {

        let objetosFiltrados = response.objetos || [];
        let totalObjetosFiltrados = response.total_objetos || 0;
        let totalPaginasCalculado = response.total_pagina || 1;

        const quantidadePorPagina = response.quantidade_por_pagina || itensPorPagina;
        totalPaginasCalculado = Math.ceil(totalObjetosFiltrados / quantidadePorPagina) || 1;

        setPaginacao({
          pagina: response.pagina || paginaAtual,
          total_pagina: totalPaginasCalculado,
          quantidade_por_pagina: quantidadePorPagina,
          total_objetos: totalObjetosFiltrados,
          objetos: objetosFiltrados,
        });

        setSolicitacoesData((prev: any) => ({
          total: prev?.total || 0,
          aprovadas: prev?.aprovadas || 0,
          analise: prev?.analise || 0,
          rejeitadas: prev?.rejeitadas || 0,
          aguardando_pagamento: prev?.aguardando_pagamento || 0,
          objetos: objetosFiltrados,
          total_pagina: totalPaginasCalculado,
          quantidade_por_pagina: quantidadePorPagina,
          total_objetos: totalObjetosFiltrados,
        }));

        setFiltrosAtivos(true);
      }
    } catch (error) {
      console.error("Erro ao carregar solicitações filtradas:", error);
      toast.error("Erro ao carregar solicitações filtradas");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchClick = () => {

    const texto = searchTerm.trim();
    const statusApi = mapStatusFilterToApi(statusFilter);
    const hasFilters = !!texto || !!statusApi || tipoFilter.length > 0;

    if (!hasFilters) {

      setFiltrosAtivos(false);
      setPaginaAtual(1);

      return;
    }

    if (paginaAtual !== 1) {
      setPaginaAtual(1);
    } else {
      loadData();
    }
  };

  function handleTipoFilterChange(tipo: number) {
    setTipoFilter(prev =>
      prev.includes(tipo)
        ? prev.filter((t) => t !== tipo)
        : [...prev, tipo]
    );
  }

  function clearTipoFilters() {
    setTipoFilter([]);
  }

  function selectAllTipoFilters() {
    const allTipos = Object.keys(TIPO_CONFIG).map(Number);
    setTipoFilter(allTipos);
  }

  function getTipoInfo(tipo: number) {
    return TIPO_CONFIG[tipo as keyof typeof TIPO_CONFIG] || {
      label: "Tipo Desconhecido",
      color: "bg-gray-100 text-gray-800 border-gray-200",
      icon: FileText
    };
  }

  function getStatusInfoByKey(key: keyof typeof STATUS_CONFIG | typeof STATUS_FILTERS.ALL) {
    const fallback = STATUS_CONFIG[STATUS_FILTERS.EM_ANALISE];
    return (STATUS_CONFIG as any)[key] || fallback;
  }

  function handleViewSolicitacao(id: number) {
    router.push(`/solicitacao/${id}`);
  }

  function handleNovaSolicitacao() {
    router.push("/solicitacao/nova");
  }

  function calculatePercentage(value: number, total: number): string {
    return total > 0 ? `${Math.round((value / total) * 100)}%` : '0%';
  }

  function goToPage(page: number) {
    const validPage = Math.max(1, Math.min(page, totalPaginas));
    if (validPage !== paginaAtual) {
      setPaginaAtual(validPage);
    }
  }
  function goToFirstPage() {
    if (paginaAtual !== 1) {
      setPaginaAtual(1);
    }
  }
  function goToLastPage() {
    if (paginaAtual !== totalPaginas) {
      setPaginaAtual(totalPaginas);
    }
  }
  function goToNextPage() {
    if (paginaAtual < totalPaginas) {
      setPaginaAtual(prev => prev + 1);
    }
  }
  function goToPreviousPage() {
    if (paginaAtual > 1) {
      setPaginaAtual(prev => prev - 1);
    }
  }

  function handleItensPorPaginaChange(newValue: number) {
    setItensPorPagina(newValue);
    setPaginaAtual(1);
  }

  if (loading) {
    return <LoadingSkeleton />;
  }

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <Header onNovaSolicitacao={handleNovaSolicitacao} />
        <StatsGrid
          stats={stats}
          calculatePercentage={calculatePercentage}
        />
        <StatusStats
          stats={stats}
          calculatePercentage={calculatePercentage}
        />
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar por código, requerente ou entidade..."
                  value={searchTerm ?? ""}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <div className="flex gap-2 items-center flex-wrap">
                <div className="relative">
                  {tipoFilter && (
                    <Button
                      variant="outline"
                      className="flex items-center gap-2"
                      onClick={() => setShowTipoFilters(!showTipoFilters)}
                    >
                      <Filter className="h-4 w-4" />
                      Tipos {tipoFilter.length > 0 && `(${tipoFilter.length})`}
                    </Button>
                  )}
                  {showTipoFilters && (
                    <div className="absolute top-full left-0 mt-2 w-64 bg-white border rounded-md shadow-lg z-10 p-3" onMouseLeave={() => setShowTipoFilters(false)}>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">Filtrar por Tipo</span>
                        <div className="flex gap-1">
                          <Button variant="outline" size="sm" onClick={selectAllTipoFilters}>
                            Todos
                          </Button>
                          <Button variant="outline" size="sm" onClick={clearTipoFilters}>
                            Limpar
                          </Button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        {Object.entries(Object.fromEntries(
                          Object.entries(TIPO_CONFIG).map(([k, v]) => [String(k), v])
                        )).map(([tipo, config]) => (
                          <label key={tipo} className="flex items-center space-x-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={tipoFilter?.includes(Number(tipo))}
                              onChange={() => handleTipoFilterChange(Number(tipo))}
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

                {[{
                  id: "status",
                  label: "Status",
                  value: statusFilter,
                  onChange: (v: string) => setStatusFilter(v),
                  options: statusSelectOptions,
                }].map((select) => (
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
              <Button variant="outline" size="sm" onClick={handleSearchClick} className="p-5">
                Buscar
                <Search className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        <Tabela
          titulo="Lista de Solicitações"
          colunas={colunas}
          dados={solicitacoesData?.objetos || []}
          semDados={{
            hasBaseItems: totalItens > 0,
            singular: "solicitação",
            onCreate: handleNovaSolicitacao,
            createLabel: "Nova Solicitação",
          }}
          paginacao={{
            paginaAtual: paginaAtual,
            totalPaginas: totalPaginas,
            itensPorPagina: itensPorPagina,
            totalItens: totalItens,
            indiceInicio: indiceInicio,
            indiceFim: indiceFim,
            onItensPorPaginaChange: handleItensPorPaginaChange,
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

function getInitialStats(): IDashboardStats {
  return {
    total: 0,
    licenciamento: 0,
    deferidas: 0,
    indeferidas: 0,
    sem_decisao: 0,
    aguardando_pagamento: 0
  };
}

function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="animate-pulse mb-8">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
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

function Header({ onNovaSolicitacao }: { onNovaSolicitacao: () => void }) {
  return (
    <header className="mb-8">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard de Solicitações</h1>
          <p className="text-gray-600 mt-2">
            Gerencie e acompanhe todas as solicitações do sistema
          </p>
        </div>
        <Button onClick={onNovaSolicitacao}>
          <Plus className="h-4 w-4 mr-2" />
          Nova Solicitação
        </Button>
      </div>
    </header>
  );
}

function StatsGrid({ stats, calculatePercentage }: {
  stats: IDashboardStats;
  calculatePercentage: (value: number, total: number) => string;
}) {
  const statCards = [
    { key: 'total' as const, label: 'Total', icon: FileText, borderColor: 'border-l-blue-500' },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
      {statCards.map(({ key, label, icon: Icon, borderColor }) => (
        <Card key={key} className={`bg-white border-l-4 ${borderColor}`}>
          <CardContent>
            <div className="flex items-center gap-2 mt-4">
              <Icon className="h-4 w-4" />
              {label}
            </div>
            <p className="text-3xl font-bold text-gray-900 ">{stats[key]}</p>
            <p className="text-sm text-gray-600">
              {key === 'total' ? 'Solicitações' : calculatePercentage(stats[key] || 0, stats.total)}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function StatusStats({ stats, calculatePercentage }: {
  stats: IDashboardStats;
  calculatePercentage: (value: number, total: number) => string;
}) {
  const statusCards = [
    { key: 'deferidas' as const, label: 'Deferidas', icon: CheckCircle, borderColor: 'border-l-green-500' },
    { key: 'indeferidas' as const, label: 'Indeferidas', icon: XCircle, borderColor: 'border-l-red-500' },
    { key: 'sem_decisao' as const, label: 'Sem Decisão', icon: Clock, borderColor: 'border-l-yellow-500' },
    { key: 'aguardando_pagamento' as const, label: 'Aguardando Pagamento', icon: Clock, borderColor: 'border-l-orange-500' }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {statusCards.map(({ key, label, icon: Icon, borderColor }) => (
        <Card key={key} className={`bg-white border-l-4 ${borderColor}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
              <Icon className="h-4 w-4" />
              {label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-gray-900">{stats[key]}</p>
            <p className="text-sm text-gray-600 mt-1">
              {calculatePercentage(stats[key] || 0, stats.total)}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}