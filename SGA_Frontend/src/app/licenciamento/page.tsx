"use client"
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { FileCheck, Clock, CheckCircle, XCircle, Eye, FileText, Calendar } from "lucide-react";
import { formatarData } from "@/utils/dateUtils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabela, Coluna } from "@/componentes/Tabela";
import { LicenciamentoService, ILicenciamento } from "@/services/licenciamento/LicenciamentoService";
import { FilterBar } from "@/componentes/FilterBar";
import { toast } from "react-toastify";
import { FilterTableService } from "@/services/filterTable";
import { BadgeMeuProcesso } from "@/componentes/BadgeMeuProcesso";

const STATUS_COLORS: Record<string, string> = {
  em_analise: "bg-yellow-100 text-yellow-800 border-yellow-200",
  deferida: "bg-green-100 text-green-800 border-green-200",
  indeferida: "bg-red-100 text-red-800 border-red-200",
  em_renovacao: "bg-gray-100 text-gray-800 border-gray-200",
  expirada: "bg-red-100 text-red-800 border-red-200",
  vencida: "bg-red-100 text-red-800 border-red-200",
};

const IMPACTO_COLORS: Record<string, string> = {
  "C1": "bg-green-100 text-green-800 border-green-200",
  "C2": "bg-green-200 text-green-900 border-green-300",
  "C3": "bg-yellow-200 text-yellow-900 border-yellow-300",
  "C4": "bg-yellow-100 text-yellow-800 border-yellow-200",
  "C5": "bg-orange-200 text-orange-900 border-orange-300",
  "C6": "bg-orange-300 text-orange-900 border-orange-400",
  "C7": "bg-red-100 text-red-800 border-red-200",
};

const PORTE_TEXT: Record<string, string> = {
  "P": "Porte Pequeno",
  "M": "Porte Médio",
  "G": "Porte Grande",
};

export default function Licenciamento() {
  const [licencasData, setLicencasData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [itensPorPagina, setItensPorPagina] = useState(10);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalObjetos, setTotalObjetos] = useState(0);
  const [totalObjetosFiltrados, setTotalObjetosFiltrados] = useState(0);
  const router = useRouter();
  const licencasService = new LicenciamentoService();
  const isInitialMount = useRef(true);
  const STATUS_FILTERS = {
    ALL: "",
    EM_ANALISE: "em análise",
    DEFERIDA: "deferida",
    INDEFERIDA: "indeferida",
    EM_RENOVACAO: "em renovação",
    EXPIRADA: "expirada",
    VENCIDA: "vencida",
  } as const;
  const statusSelectOptions = [
    { value: STATUS_FILTERS.ALL, label: "Todos os status" },
    { value: STATUS_FILTERS.EM_ANALISE, label: "Em Análise" },
    { value: STATUS_FILTERS.DEFERIDA, label: "Deferida" },
    { value: STATUS_FILTERS.INDEFERIDA, label: "Indeferida" },
    { value: STATUS_FILTERS.EM_RENOVACAO, label: "Em Renovação" },
    { value: STATUS_FILTERS.EXPIRADA, label: "Expirada" },
    { value: STATUS_FILTERS.VENCIDA, label: "Vencida" },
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
      case "em_analise":
      case "analise":
        return STATUS_FILTERS.EM_ANALISE;
      case "deferido":
      case "aprovado":
        return STATUS_FILTERS.DEFERIDA;
      case "indeferido":
      case "negado":
        return STATUS_FILTERS.INDEFERIDA;
      case "em_renovacao":
      case "renovacao":
        return STATUS_FILTERS.EM_RENOVACAO;
      case "expirada":
      case "expirado":
        return STATUS_FILTERS.EXPIRADA;
      case "vencida":
      case "vencido":
        return STATUS_FILTERS.VENCIDA;
      default:
        return key;
    }
  };

  const getStatusLabel = (key: string) => {
    switch (key) {
      case STATUS_FILTERS.EM_ANALISE: return "Em Análise";
      case STATUS_FILTERS.DEFERIDA: return "Deferida";
      case STATUS_FILTERS.INDEFERIDA: return "Indeferida";
      case STATUS_FILTERS.EM_RENOVACAO: return "Em Renovação";
      case STATUS_FILTERS.EXPIRADA: return "Expirada";
      case STATUS_FILTERS.VENCIDA: return "Vencida";
      default: return key;
    }
  };

  useEffect(() => {

    if (isInitialMount.current) {
      loadData();
      isInitialMount.current = false;
      return;
    }

    loadData();

  }, [paginaAtual, itensPorPagina]);

  const FilterService = new FilterTableService();

  const loadData = async () => {
    setLoading(true);
    try {

      if (searchTerm || statusFilter) {
        setPaginaAtual(1);
        const texto = searchTerm.trim() || "";
        const response = await FilterService.getListaFiltrada(
          "1",
          texto,
          statusFilter || undefined,
          paginaAtual,
          itensPorPagina
        );

        if (response) {
          setLicencasData({
            total: licencasData?.total || 0,
            aprovadas: licencasData?.aprovadas || 0,
            analise: licencasData?.analise || 0,
            rejeitadas: licencasData?.rejeitadas || 0,
            objetos: response.objetos || [],
            total_pagina: response.total_pagina || 1,
            quantidade_por_pagina: response.quantidade_por_pagina || 10,
            total_objetos: response.total_objetos || 0,
          });
          setTotalObjetosFiltrados(response.total_objetos || 0);
        }
      } else {

        const response = await licencasService.getLicenciamentos({
          pagina: paginaAtual,
          quantidade_por_pagina: itensPorPagina,
        });

        if (response) {
          setLicencasData({
            total: response.total,
            aprovadas: response.aprovadas || 0,
            analise: response.analise || 0,
            rejeitadas: response.rejeitadas || 0,
            objetos: response.objetos || [],
            total_pagina: response.total_pagina || 1,
            quantidade_por_pagina: response.quantidade_por_pagina || 10,
            total_objetos: response.total_objetos || 0,
          });
        }

        setTotalObjetos(response.total_objetos || 0);
      }
    } catch (error) {
      console.error("Erro ao carregar licenciamentos:", error);
      toast.error("Erro ao carregar dados paginados");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchClick = () => {

    if (paginaAtual !== 1) {
      setPaginaAtual(1);
    } else {

      loadData();
    }
  };

  const getStatusIconByKey = (key: string) => {
    switch (key) {
      case STATUS_FILTERS.DEFERIDA:
        return <CheckCircle className="h-4 w-4" />;
      case STATUS_FILTERS.INDEFERIDA:
        return <XCircle className="h-4 w-4" />;
      case STATUS_FILTERS.EM_ANALISE:
      case STATUS_FILTERS.EM_RENOVACAO:
        return <Clock className="h-4 w-4" />;
      case STATUS_FILTERS.EXPIRADA:
      case STATUS_FILTERS.VENCIDA:
        return <FileText className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const getRequerenteInfo = (licenca: ILicenciamento) => {
    if (licenca.requerente.cnpj) {
      return licenca.requerente.cnpj;
    }
    if (licenca.requerente.cpf) {
      return licenca.requerente.cpf;
    }
    return "Não informado";
  };

  const colunas: Coluna<ILicenciamento>[] = [
    {
      id: "codigo",
      header: "Cód. Interno",
      celula: (row) => (
        <div className="space-y-1">
          <div className="font-medium">LIC-{row.codigo_interno}</div>
          <div className="text-xs text-gray-500">
            {`Ref: SOL-${row.solicitacao?.id ?? row.solicitacao ?? "Não informado"}`}
          </div>
          <BadgeMeuProcesso isMeu={(row as any).is_meu} />
        </div>
      )
    },
    {
      id: "documento",
      header: "CPF/CNPJ",
      celula: (row) => <div className="font-medium">{getRequerenteInfo(row)}</div>,
    },
    {
      id: "atividade",
      header: "Atividade",
      celula: (row) => (
        <div>
          <div className="text-sm text-gray-900">
            {typeof row.atividade === 'object' && row.atividade
              ? (row.atividade.codigo || (row.atividade.classe as any)?.codigo || 'Atividade')
              : (typeof row.atividade === 'string' ? row.atividade : 'Atividade não informada')}
          </div>
          <div className="text-xs text-gray-500 truncate">
            {row.atividade && typeof row.atividade === 'object'
              ? (row.atividade.classe?.nome || 'Sem tipologias')
              : 'Sem tipologias'}
          </div>
        </div>
      ),
    },
    {
      id: "porte",
      header: "Porte",
      celula: (row) => <span>{row.porte || 'Porte Desconhecido'}</span>,
    },
    {
      id: "status",
      header: "Status",
      celula: (row) => (
        (() => {
          const key = normalizeStatus(row.status);
          return (
            <Badge
              variant="secondary"
              className={`flex items-center gap-1 w-fit ${STATUS_COLORS[key] || STATUS_COLORS.em_analise}`}
            >
              {getStatusIconByKey(key)}
              {getStatusLabel(key)}
            </Badge>
          );
        })()
      ),
    },
    {
      id: "impacto",
      header: "Impacto",
      celula: (row) => (
        <Badge className={IMPACTO_COLORS[row.classe] || IMPACTO_COLORS["C1"]}>
          {row.classe}
        </Badge>
      ),
    },
    {
      id: "vencimento",
      header: (
        <span>
          <Calendar className="inline-block h-4 w-4" /> Vencimento
        </span>
      ),
      celula: (row) => (
        <span>
          {row.vencimento ? formatarData(row.vencimento) : "Não informado"}
        </span>
      ),
    },
    {
      id: "acoes",
      header: "Ações",
      celula: (row) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/licenciamento/${row.codigo_interno}/processo/`)}
          className="flex items-center gap-1"
        >
          <Eye className="h-4 w-4" />
          Visualizar
        </Button>
      ),
    },
  ];

  function calculatePercentage(value: number, total: number): string {
    return total > 0 ? `${Math.round((value / total) * 100)}%` : '0%';
  }

  if (loading) {
    return <LoadingSkeleton />;
  }

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <Header />
        <StatsGrid
          licencasData={licencasData}
          calculatePercentage={calculatePercentage}
        />
        <FilterBar
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          placeholder="Buscar por código, atividade, CPF ou CNPJ..."
          selects={[{
            id: "status",
            label: "Status",
            value: statusFilter,
            onChange: (v) => setStatusFilter(v),
            options: statusSelectOptions,
          }]}
          onSearchClick={handleSearchClick}
        />

        <Tabela
          titulo="Licenças Registradas"
          descricao={
            <span>
              {searchTerm || statusFilter !== STATUS_FILTERS.ALL
                ? `${totalObjetosFiltrados} de ${totalObjetos} licenças encontradas`
                : `${totalObjetos} licenças no total`}
            </span>
          }
          colunas={colunas}
          dados={licencasData?.objetos || []}
          semDados={{
            hasBaseItems: totalObjetos > 0,
            singular: "licenciamento",
            genero: "masculino",
          }}
          paginacao={{
            paginaAtual,
            totalPaginas: licencasData?.total_pagina || 1,
            itensPorPagina,
            totalItens: (searchTerm || statusFilter) ? totalObjetosFiltrados : (licencasData?.total_objetos || 0),
            indiceInicio: (paginaAtual - 1) * itensPorPagina + 1,
            indiceFim: Math.min(paginaAtual * itensPorPagina, (searchTerm || statusFilter) ? totalObjetosFiltrados : (licencasData?.total_objetos || 0)),
            onItensPorPaginaChange: (v) => {
              setItensPorPagina(v);
              setPaginaAtual(1);
            },
            onPageChange: (v) => setPaginaAtual(v),
            onFirstPage: () => setPaginaAtual(1),
            onLastPage: () => setPaginaAtual(licencasData?.total_pagina || 1),
            onNextPage: () => setPaginaAtual(paginaAtual + 1),
            onPreviousPage: () => setPaginaAtual(paginaAtual - 1),
          }}
        />
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="animate-pulse mb-8">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => (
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

function Header() {
  return (
    <header className="mb-8">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard de Licenciamentos Ambientais</h1>
          <p className="text-gray-600 mt-2">
            Gerencie e acompanhe todos os processos de licenciamento ambiental do sistema
          </p>
        </div>
      </div>
    </header>
  );
}

function StatsGrid({ licencasData, calculatePercentage }: {
  licencasData: any;
  calculatePercentage: (value: number, total: number) => string;
}) {
  const statCards = [
    {
      key: 'total' as const,
      label: 'Total de Licenças',
      icon: FileCheck,
      borderColor: 'border-l-emerald-500',
      value: licencasData?.total || 0,
      subtitle: 'Processos no sistema',
    },
    {
      key: 'aprovadas' as const,
      label: 'Aprovadas',
      icon: CheckCircle,
      borderColor: 'border-l-green-500',
      value: licencasData?.aprovadas || 0,
      subtitle: licencasData?.total ? `${calculatePercentage(licencasData.aprovadas, licencasData.total)} do total` : '0%',
    },
    {
      key: 'analise' as const,
      label: 'Em Análise',
      icon: Clock,
      borderColor: 'border-l-yellow-500',
      value: licencasData?.analise || 0,
      subtitle: licencasData?.total ? `${calculatePercentage(licencasData.analise, licencasData.total)} do total` : '0%',
    },
    {
      key: 'rejeitadas' as const,
      label: 'Rejeitadas',
      icon: XCircle,
      borderColor: 'border-l-red-500',
      value: licencasData?.rejeitadas || 0,
      subtitle: licencasData?.total ? `${calculatePercentage(licencasData.rejeitadas, licencasData.total)} do total` : '0%',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {statCards.map(({ key, label, icon: Icon, borderColor, value, subtitle }) => (
        <Card key={key} className={`bg-white border-l-4 ${borderColor}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
              <Icon className="h-4 w-4" />
              {label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-gray-900">{value}</p>
            <p className="text-sm text-gray-600 mt-1">{subtitle}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}