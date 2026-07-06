"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { FileText, Eye, Calendar, CheckCircle, XCircle, Clock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterBar } from "@/componentes/FilterBar";
import { Badge } from "@/components/ui/badge";
import { Tabela, Coluna } from "@/componentes/Tabela";
import { ParecerService, IParecerListaItem } from "@/services/parecer/ParecerService";

type IContestacaoMulta = any;
import { toast } from "react-toastify";
import { useLayout } from "@/componentes/ClientLayout";

function isParecerListaRow(o: IParecerListaItem | IContestacaoMulta): o is IParecerListaItem {
  if (!o || typeof o !== "object") return false;
  if ("multa" in o) return false;
  const proc = (o as IParecerListaItem).processo;
  return typeof proc === "object" && proc != null && "codigo_interno" in proc;
}

function nomeRequerente(row: IParecerListaItem): string {
  const p = row.processo;
  if (!p) return "—";
  if (typeof p.requerente === "string" && p.requerente.trim()) return p.requerente.trim();
  const sol = p.solicitacao;
  if (sol && typeof sol === "object" && "requerente" in sol) {
    const r = (sol as { requerente?: string }).requerente;
    if (typeof r === "string" && r.trim()) return r.trim();
  }
  const requerenteObj = typeof p.requerente === "object" && p.requerente ? (p.requerente as any) : undefined;
  const u = requerenteObj?.usuario_sistema;
  if (u) {
    const nome = [u.first_name, u.last_name].filter(Boolean).join(" ").trim();
    if (nome) return nome;
    if (u.email) return u.email;
  }
  return "—";
}

function nomeEntidade(row: IParecerListaItem): string {
  const p = row.processo;
  if (typeof p?.entidade === "string" && p.entidade.trim()) return p.entidade.trim();
  if (row.entidade?.nome) return row.entidade.nome;
  return "—";
}

const TIPO_PARECER_RAIZ: Record<number, string> = {
  1: "Licenciamento ambiental"
};

function labelTipoParecer(row: IParecerListaItem): string {
  const nome = row.processo?.tipo_nome;
  if (typeof nome === "string" && nome.trim()) return nome.trim();
  return TIPO_PARECER_RAIZ[row.tipo] ?? `Tipo ${row.tipo}`;
}

function nomeAutor(row: IParecerListaItem): string {
  const u = row.autor?.usuario_sistema;
  if (!u) return "—";
  const nome = [u.first_name, u.last_name].filter(Boolean).join(" ").trim();
  return nome || u.email || u.username || "—";
}

function statusProcesso(row: IParecerListaItem): string {
  return row.processo?.status?.trim() || "—";
}

export default function PareceresPage() {
  const { userRole } = useLayout();
  const isTecnico = userRole === "2";

  if (!isTecnico) {
    return (
      <div className="p-6 text-sm text-gray-700">
        Você não tem permissão para visualizar os pareceres.
      </div>
    );
  }

  const [pareceres, setPareceres] = useState<IParecerListaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [itensPorPagina, setItensPorPagina] = useState(10);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const router = useRouter();
  const parecerService = new ParecerService();

  const STATUS_FILTERS = {
    ALL: "",
    EM_ANALISE: "em_analise",
    DEFERIDO: "deferido",
    INDEFERIDO: "indeferido",
  } as const;

  const statusSelectOptions = [
    { value: STATUS_FILTERS.ALL, label: "Todos os status" },
    { value: STATUS_FILTERS.EM_ANALISE, label: "Em análise" },
    { value: STATUS_FILTERS.DEFERIDO, label: "Deferido" },
    { value: STATUS_FILTERS.INDEFERIDO, label: "Indeferido" },
  ];

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const first = await parecerService.getPareceresList({
          pagina: 1,
          quantidade_por_pagina: 50,
        });
        if (cancelled) return;

        const acc: IParecerListaItem[] = first.objetos.filter(isParecerListaRow);
        const totalPag = first.total_pagina ?? 1;
        let pag = 2;

        while (pag <= totalPag) {
          const next = await parecerService.getPareceresList({
            pagina: pag,
            quantidade_por_pagina: first.quantidade_por_pagina || 50,
          });
          if (cancelled) return;
          acc.push(...next.objetos.filter(isParecerListaRow));
          pag++;
        }

        if (!cancelled) {
          setPareceres(acc);
        }
      } catch (error) {
        console.error("Erro ao carregar pareceres:", error);
        if (!cancelled) {
          toast.error("Erro ao carregar pareceres");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const removeAccents = (s?: string) =>
    (s ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const normalizeKey = (s?: string) =>
    removeAccents(s).toLowerCase().trim().replace(/\s+/g, "_");

  const normalizeStatus = (s?: string) => {
    const key = normalizeKey(s);
    if (key.includes("analise") || key.includes("análise")) return STATUS_FILTERS.EM_ANALISE;
    if (key.includes("deferido") || key.includes("aprovad")) return STATUS_FILTERS.DEFERIDO;
    if (key.includes("indeferido") || key.includes("negad") || key.includes("rejeitad"))
      return STATUS_FILTERS.INDEFERIDO;
    return key;
  };

  const getStatusLabel = (key: string) => {
    switch (key) {
      case STATUS_FILTERS.EM_ANALISE:
        return "Em análise";
      case STATUS_FILTERS.DEFERIDO:
        return "Deferido";
      case STATUS_FILTERS.INDEFERIDO:
        return "Indeferido";
      default:
        return key;
    }
  };

  const getStatusColor = (status: string) => {
    switch (normalizeStatus(status)) {
      case STATUS_FILTERS.DEFERIDO:
        return "bg-green-100 text-green-800 border-green-200";
      case STATUS_FILTERS.INDEFERIDO:
        return "bg-red-100 text-red-800 border-red-200";
      case STATUS_FILTERS.EM_ANALISE:
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (normalizeStatus(status)) {
      case STATUS_FILTERS.DEFERIDO:
        return <CheckCircle className="h-4 w-4" />;
      case STATUS_FILTERS.INDEFERIDO:
        return <XCircle className="h-4 w-4" />;
      case STATUS_FILTERS.EM_ANALISE:
        return <Clock className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const getStatusInfo = (status: string) => ({
    icon: getStatusIcon(status),
    color: getStatusColor(status),
    label: getStatusLabel(normalizeStatus(status)),
  });

  const filtradas = useMemo(() => {
    let lista = pareceres;
    const termo = searchTerm.trim().toLowerCase();
    if (termo) {
      lista = lista.filter((row) => {
        const texto = [
          String(row.id),
          String(row.id_processo),
          String(row.processo?.codigo_interno ?? ""),
          nomeRequerente(row),
          nomeEntidade(row),
          labelTipoParecer(row),
          statusProcesso(row),
          nomeAutor(row),
          row.observacoes?.replace(/<[^>]+>/g, " ") ?? "",
          row.parecer_final?.replace(/<[^>]+>/g, " ") ?? "",
        ]
          .join(" ")
          .toLowerCase();
        return texto.includes(termo);
      });
    }
    if (statusFilter) {
      lista = lista.filter((row) => normalizeStatus(statusProcesso(row)) === statusFilter);
    }
    return lista;
  }, [pareceres, searchTerm, statusFilter]);

  const totalPareceres = pareceres.length;
  const totalFiltradas = filtradas.length;
  const totalPaginas = Math.max(1, Math.ceil(totalFiltradas / itensPorPagina) || 1);

  const paginadas = useMemo(() => {
    const inicio = (paginaAtual - 1) * itensPorPagina;
    return filtradas.slice(inicio, inicio + itensPorPagina);
  }, [filtradas, paginaAtual, itensPorPagina]);

  useEffect(() => {
    setPaginaAtual(1);
  }, [searchTerm, statusFilter]);

  useEffect(() => {
    if (paginaAtual > totalPaginas) {
      setPaginaAtual(totalPaginas);
    }
  }, [paginaAtual, totalPaginas]);

  const handleSearchClick = () => {
    setPaginaAtual(1);
  };

  const colunas: Coluna<IParecerListaItem>[] = [
    {
      id: "id",
      header: "Parecer",
      celula: (row) => <span className="font-medium">#{row.id}</span>,
    },
    {
      id: "processo",
      header: "Processo",
      celula: (row) => (
        <span className="font-medium">{row.processo?.codigo_interno ?? row.id_processo}</span>
      ),
    },
    {
      id: "tipo",
      header: "Tipo",
      celula: (row) => <span className="text-sm">{labelTipoParecer(row)}</span>,
    },
    {
      id: "requerente",
      header: "Requerente / requerente",
      celula: (row) => <span className="text-sm">{nomeRequerente(row)}</span>,
    },
    {
      id: "entidade",
      header: "Entidade",
      celula: (row) => <span className="text-sm">{nomeEntidade(row)}</span>,
    },
    {
      id: "data",
      header: (
        <span>
          <Calendar className="inline-block h-4 w-4" /> Data do parecer
        </span>
      ),
      celula: (row) => <span>{row.data}</span>,
    },
    {
      id: "autor",
      header: (
        <span>
          <User className="inline-block h-4 w-4" /> Autor
        </span>
      ),
      celula: (row) => <span className="text-sm">{nomeAutor(row)}</span>,
    },
    {
      id: "status",
      header: "Status do processo",
      celula: (row) => {
        const st = statusProcesso(row);
        const info = getStatusInfo(st);
        return (
          <Badge className={`flex items-center gap-1 w-fit ${info.color}`}>
            {info.icon}
            {info.label}
          </Badge>
        );
      },
    },
    {
      id: "acoes",
      header: "Ações",
      celula: (row) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/pareceres/${row.id}`)}
          className="flex items-center gap-1"
        >
          <Eye className="h-4 w-4" />
          Abrir
        </Button>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse mb-8">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Pareceres Técnicos</h1>
            <p className="text-gray-600 mt-2">
              Pareceres registrados no sistema (lista paginada retornada pela API)
            </p>
          </div>
        </header>

        <FilterBar
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          placeholder="Buscar por ID, processo, requerente, entidade, tipo, status ou autor..."
          selects={[
            {
              id: "status",
              label: "Status do processo",
              value: statusFilter,
              onChange: (v) => setStatusFilter(v),
              options: statusSelectOptions,
            },
          ]}
          onSearchClick={handleSearchClick}
        />

        <Tabela
          titulo="Pareceres registrados"
          descricao={
            <span>
              {searchTerm || statusFilter !== STATUS_FILTERS.ALL
                ? `${totalFiltradas} de ${totalPareceres} pareceres encontrados`
                : `${totalPareceres} pareceres no total`}
            </span>
          }
          colunas={colunas}
          dados={paginadas}
          semDados={{
            hasBaseItems: totalPareceres > 0,
            singular: "parecer",
            genero: "masculino",
          }}
          paginacao={{
            paginaAtual,
            totalPaginas,
            itensPorPagina,
            totalItens: totalFiltradas,
            indiceInicio: totalFiltradas === 0 ? 0 : (paginaAtual - 1) * itensPorPagina + 1,
            indiceFim: Math.min(paginaAtual * itensPorPagina, totalFiltradas),
            onItensPorPaginaChange: (v) => {
              setItensPorPagina(v);
              setPaginaAtual(1);
            },
            onPageChange: (v) => setPaginaAtual(v),
            onFirstPage: () => setPaginaAtual(1),
            onLastPage: () => setPaginaAtual(totalPaginas),
            onNextPage: () => setPaginaAtual((p) => Math.min(p + 1, totalPaginas)),
            onPreviousPage: () => setPaginaAtual((p) => Math.max(p - 1, 1)),
          }}
        />
      </div>
    </div>
  );
}
