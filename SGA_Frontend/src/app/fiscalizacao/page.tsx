"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, FileText, Clock, CheckCircle, Eye, Building, User, Calendar, XCircle } from "lucide-react";
import { FiscalizacaoListService, IFiscalizacaoList, IDashboardStats } from "@/services/fiscalizacao/FiscalizacaoListService";
import { toast } from "react-toastify";
import { Tabela, Coluna } from "@/componentes/Tabela";
import { FilterBar } from "@/componentes/FilterBar";
import { BadgeMeuProcesso } from "@/componentes/BadgeMeuProcesso";

const STATUS_FILTERS = {
  ALL: "all",
  EM_ANDAMENTO: "em_andamento",
  CONCLUIDA: "concluida",
  CANCELADA: "cancelada"
} as const;

const statusSelectOptions = [
  { value: STATUS_FILTERS.ALL, label: "Todos os status" },
  { value: STATUS_FILTERS.EM_ANDAMENTO, label: "Em Andamento" },
  { value: STATUS_FILTERS.CONCLUIDA, label: "Concluída" },
  { value: STATUS_FILTERS.CANCELADA, label: "Cancelada" }
];

const removeAccents = (s?: string) =>
  (s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const normalizeKey = (s?: string) =>
  removeAccents(s).toLowerCase().trim().replace(/\s+/g, "_");

const normalizeStatus = (s?: string) => {
  const key = normalizeKey(s);
  switch (key) {
    case "em_andamento":
    case "andamento":
      return STATUS_FILTERS.EM_ANDAMENTO;
    case "concluida":
    case "concluido":
      return STATUS_FILTERS.CONCLUIDA;
    case "cancelada":
    case "cancelado":
      return STATUS_FILTERS.CANCELADA;
    default:
      return key;
  }
};

const getStatusLabel = (key: string) => {
  switch (key) {
    case STATUS_FILTERS.EM_ANDAMENTO: return "Em Andamento";
    case STATUS_FILTERS.CONCLUIDA: return "Concluída";
    case STATUS_FILTERS.CANCELADA: return "Cancelada";
    default: return key;
  }
};

export default function DashboardFiscalizacao() {
  const [stats, setStats] = useState<IDashboardStats>({
    total: 0,
    em_andamento: 0,
    finalizadas: 0
  });
  const [fiscalizacoes, setFiscalizacoes] = useState<IFiscalizacaoList[]>([]);
  const [filteredFiscalizacoes, setFilteredFiscalizacoes] = useState<IFiscalizacaoList[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [itensPorPagina, setItensPorPagina] = useState(10);
  const router = useRouter();
  const fiscalizacaoService = new FiscalizacaoListService();

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    filterFiscalizacoes();
    setPaginaAtual(1);
  }, [searchTerm, statusFilter, fiscalizacoes]);

  const totalPaginas = Math.ceil(filteredFiscalizacoes.length / itensPorPagina);
  const indiceInicio = (paginaAtual - 1) * itensPorPagina;
  const indiceFim = indiceInicio + itensPorPagina;
  const currentFiscalizacoes = filteredFiscalizacoes.slice(indiceInicio, indiceFim);
  const currentFiscalizacoesWithId = currentFiscalizacoes.map((item) => ({ ...item, id: item.id }));

  const colunas: Coluna<any>[] = [
    {
      id: "codigo",
      header: "Código",
      celula: (row: any) => (
        <div className="space-y-1">
          <div className="font-medium text-gray-900">FISC-{row.id}</div>
          <BadgeMeuProcesso isMeu={row.is_meu} />
        </div>
      ),
    },
    {
      id: "entidade",
      header: (
        <span className="flex items-center gap-1">
          <Building className="inline-block h-4 w-4" />Entidade
        </span>
      ),
      celula: (row: any) => (
        <div className="text-sm text-gray-900 font-medium">{row.entidade_nome}</div>
      ),
    },
    {
      id: "fiscalizado",
      header: (
        <span className="flex items-center gap-1">
          <User className="inline-block h-4 w-4" />Fiscalizado
        </span>
      ),
      celula: (row: any) => (
        <div className="text-sm text-gray-900">{row.fiscalizado_nome}</div>
      ),
    },
    {
      id: "data",
      header: (
        <span className="flex items-center gap-1">
          <Calendar className="inline-block h-4 w-4" />Data de Início
        </span>
      ),
      celula: (row: any) => (
        <div className="text-sm text-gray-500">
          {row.data_inicio}
          {row.data_fim && (
            <div className="text-xs text-gray-400">Fim: {row.data_fim}</div>
          )}
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      celula: (row: any) => {
        const info = getStatusInfo(row.status);
        const Icon = info.icon as any;
        return (
          <Badge variant="secondary" className={`flex items-center gap-1 w-fit ${info.color}`}>
            <Icon className="h-4 w-4" />
            {info.label}
          </Badge>
        );
      },
    },
    {
      id: "acoes",
      header: "Ações",
      celula: (row: any) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleViewFiscalizacao(row.id)}
          className="flex items-center gap-1"
        >
          <Eye className="h-4 w-4" />
          Visualizar
        </Button>
      ),
    },
  ];

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const data = await fiscalizacaoService.getDashboardData();
      setStats(data.stats);
      setFiscalizacoes(data.fiscalizacoes);
    } catch (error) {
      console.error("Erro ao carregar dashboard:", error);
      toast.error("Erro ao carregar dados das fiscalizações");
    } finally {
      setLoading(false);
    }
  };

  const filterFiscalizacoes = () => {
    let filtered = fiscalizacoes;

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(fisc =>
        (fisc.entidade_nome?.toLowerCase() || '').includes(term) ||
        (fisc.fiscalizado_nome?.toLowerCase() || '').includes(term) ||
        (fisc.status?.toLowerCase() || '').includes(term)
      );
    }

    if (statusFilter !== STATUS_FILTERS.ALL) {
      filtered = filtered.filter(fisc => normalizeStatus(fisc.status) === statusFilter);
    }
    setFilteredFiscalizacoes(filtered);
  };

  const getStatusColor = (status: string) => {
    switch (normalizeStatus(status)) {
      case STATUS_FILTERS.CONCLUIDA:
        return 'bg-green-100 text-green-800 border-green-200';
      case STATUS_FILTERS.CANCELADA:
        return 'bg-red-100 text-red-800 border-red-200';
      case STATUS_FILTERS.EM_ANDAMENTO:
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (normalizeStatus(status)) {
      case STATUS_FILTERS.CONCLUIDA:
        return CheckCircle;
      case STATUS_FILTERS.CANCELADA:
        return XCircle;
      case STATUS_FILTERS.EM_ANDAMENTO:
        return Clock;
      default:
        return FileText;
    }
  };

  const getStatusInfo = (status: string) => ({
    icon: getStatusIcon(status),
    color: getStatusColor(status),
    label: getStatusLabel(normalizeStatus(status))
  });

  const handleViewFiscalizacao = (id: number) => {
    router.push(`/fiscalizacao/${id}`);
  };

  const handleNovaFiscalizacao = () => {
    router.push(`/fiscalizacao/nova`);
  };

  const handleExport = () => {
    toast.info("Funcionalidade de exportação em desenvolvimento");
  };

  function goToPage(page: number) {
    setPaginaAtual(Math.max(1, Math.min(page, totalPaginas)));
  }
  function goToFirstPage() { setPaginaAtual(1); }
  function goToLastPage() { setPaginaAtual(totalPaginas); }
  function goToNextPage() { setPaginaAtual(prev => Math.min(prev + 1, totalPaginas)); }
  function goToPreviousPage() { setPaginaAtual(prev => Math.max(prev - 1, 1)); }

  const calculatePercentage = (value: number, total: number): string => {
    return total > 0 ? `${Math.round((value / total) * 100)}%` : '0%';
  };

  if (loading) {
    return <LoadingSkeleton />;
  }

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <Header
          title="Dashboard de Fiscalizações"
          description="Gerencie e acompanhe todos os processos de fiscalização ambiental"
          buttonText="Nova Fiscalização"
          onButtonClick={handleNovaFiscalizacao}
        />
        <StatsGrid stats={stats} calculatePercentage={calculatePercentage} />
        <FilterBar
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          placeholder="Buscar por entidade, fiscalizado ou status..."
          selects={[{
            id: "status",
            label: "Status",
            value: statusFilter,
            onChange: (v) => setStatusFilter(v),
            options: statusSelectOptions,
          }]}
        />

        <Tabela
          titulo="Processos de Fiscalização"
          descricao={<span>{filteredFiscalizacoes.length} de {fiscalizacoes.length} fiscalizações encontradas</span>}
          colunas={colunas}
          dados={currentFiscalizacoesWithId}
          semDados={{
            hasBaseItems: fiscalizacoes.length > 0,
            singular: "fiscalização",
            onCreate: handleNovaFiscalizacao,
            createLabel: "Nova Fiscalização",
          }}
          paginacao={{
            paginaAtual: paginaAtual,
            totalPaginas: totalPaginas,
            itensPorPagina: itensPorPagina,
            totalItens: filteredFiscalizacoes.length,
            indiceInicio: indiceInicio,
            indiceFim: Math.min(indiceFim, filteredFiscalizacoes.length),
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

function LoadingSkeleton() {
  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto">
        <div className="animate-pulse mb-8">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          {[...Array(5)].map((_, i) => (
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

function Header({
  title,
  description,
  buttonText,
  onButtonClick
}: {
  title: string;
  description: string;
  buttonText: string;
  onButtonClick: () => void;
}) {
  return (
    <header className="mb-8">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
          <p className="text-gray-600 mt-2">{description}</p>
        </div>
        <Button onClick={onButtonClick}>
          <Plus className="h-4 w-4 mr-2" />
          {buttonText}
        </Button>
      </div>
    </header>
  );
}

function StatsGrid({
  stats,
  calculatePercentage
}: {
  stats: IDashboardStats;
  calculatePercentage: (value: number, total: number) => string;
}) {
  const statCards = [
    {
      key: 'total' as const,
      label: 'Total',
      icon: FileText,
      borderColor: 'border-l-blue-500',
      description: 'Processos no sistema'
    },
    {
      key: 'em_andamento' as const,
      label: 'Em Andamento',
      icon: Clock,
      borderColor: 'border-l-blue-500',
      description: calculatePercentage(stats.em_andamento, stats.total)
    },
    {
      key: 'finalizadas' as const,
      label: 'Finalizadas',
      icon: CheckCircle,
      borderColor: 'border-l-green-500',
      description: calculatePercentage(stats.finalizadas, stats.total)
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
      {statCards.map(({ key, label, icon: Icon, borderColor, description }) => (
        <Card key={key} className={`bg-white border-l-4 ${borderColor}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
              <Icon className="h-4 w-4" />
              {label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-gray-900">{stats[key]}</p>
            <p className="text-sm text-gray-600 mt-1">{description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}