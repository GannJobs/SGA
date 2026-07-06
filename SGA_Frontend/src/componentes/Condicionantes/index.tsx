"use client";

import { useState, useMemo, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle } from 'lucide-react';
import { useCondicionantes } from "./hooks/useCondicionantes";
import { VincularModal } from "./VincularModal";
import { CondicionantesFilters } from "./CondicionantesFilters";
import { CondicionantesTable } from "./CondicionantesTable";
import { RelatoriosModal } from "./RelatoriosModal";
import { CondicionanteService, IGrupoCondicionante } from "@/services/CondicionanteService";
import { useLayout } from "@/componentes/ClientLayout";

interface CondicionantesProps {
  processoId: string;
  tipo?: number;
  titulo?: string;
  descricao?: string;
  statusProcesso?: string;
  readOnly?: boolean;
}

const TIPOS_PROCESSO = {
  LICENCIAMENTO: 1
};

const TITULOS_POR_TIPO: Record<number, string> = {
  [TIPOS_PROCESSO.LICENCIAMENTO]: "Condicionantes do Licenciamento"
};

const DESCRICOES_POR_TIPO: Record<number, string> = {
  [TIPOS_PROCESSO.LICENCIAMENTO]: "Condicionantes aplicadas a este processo de licenciamento."
};

export default function Condicionantes({
  processoId,
  tipo = TIPOS_PROCESSO.LICENCIAMENTO,
  titulo,
  descricao,
  statusProcesso,
  readOnly = false
}: CondicionantesProps) {
  const { condicionantes, tipologias, loading, vincularCondicionante, desvincularCondicionante } = useCondicionantes(processoId, tipo);
  const { userRole } = useLayout();
  const [grupos, setGrupos] = useState<IGrupoCondicionante[]>([]);
  const [filtroTipologia, setFiltroTipologia] = useState<number | null>(null);
  const [filtroGrupo, setFiltroGrupo] = useState<number | null>(null);
  const [filtroDescricao, setFiltroDescricao] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [relatoriosModalOpen, setRelatoriosModalOpen] = useState(false);
  const [condicionanteSelecionada, setCondicionanteSelecionada] = useState<{ id: number; titulo: string } | null>(null);
  const condicionanteService = new CondicionanteService();

  const isDeferido = !!statusProcesso &&
    statusProcesso
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .includes("deferid");

  const isReadOnly = readOnly || isDeferido;

  useEffect(() => {
    const carregarGrupos = async () => {
      try {
        const gruposData = await condicionanteService.getGrupos();
        setGrupos(gruposData);
      } catch (error) {
        console.error('Erro ao carregar grupos:', error);
      }
    };
    carregarGrupos();
  }, []);

  const tituloFinal = titulo || TITULOS_POR_TIPO[tipo] || "Condicionantes";
  const descricaoFinal = descricao || DESCRICOES_POR_TIPO[tipo] || "Condicionantes aplicadas a este processo.";

  const handleVincularCondicionante = async (condicionantes: Array<{id: number, prazo: number}>) => {
    if (isReadOnly) return;
    await vincularCondicionante(condicionantes);
  };

  const handleDesvincularCondicionante = async (id: number) => {
    if (isReadOnly) return;
    setDeletingId(id);
    try {
      await desvincularCondicionante(id);
    } catch (error) {
      console.error('Erro ao desvincular condicionante:', error);
    } finally {
      setDeletingId(null);
    }
  };

  const getTipologiaNome = (tipologiaId: number): string => {
    const tipologia = tipologias.find(t => t.id === tipologiaId);
    return tipologia?.nome || `Tipologia ${tipologiaId}`;
  };

  const condicionantesFiltradas = useMemo(() => {
    return condicionantes.filter(condicionante => {
      if (!condicionante?.condicionante) return false;

      const matchesTipologia = filtroTipologia === null ||
        condicionante.condicionante?.tipologia === filtroTipologia;

      const matchesGrupo = filtroGrupo === null ||
        condicionante.condicionante?.grupo === filtroGrupo;

      const matchesDescricao = filtroDescricao === "" ||
        (condicionante.condicionante?.titulo || "").toLowerCase().includes(filtroDescricao.toLowerCase()) ||
        (condicionante.condicionante?.descricao || "").toLowerCase().includes(filtroDescricao.toLowerCase());

      return matchesTipologia && matchesGrupo && matchesDescricao;
    });
  }, [condicionantes, filtroTipologia, filtroGrupo, filtroDescricao]);

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="space-y-3">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>{tituloFinal}</CardTitle>
          <CardDescription>
            {descricaoFinal}
            {condicionantes.length > 0 && (
              <span className="ml-2 text-blue-600">
                {condicionantes.length} condicionante(s) aplicada(s)
              </span>
            )}
          </CardDescription>
        </div>

        <Button onClick={() => !isReadOnly && setModalOpen(true)} size="sm" disabled={isReadOnly}>
          <PlusCircle className="h-4 w-4 mr-2" />
          Vincular Condicionante
        </Button>
      </CardHeader>

      <CardContent>
        <CondicionantesFilters
          tipologias={tipologias}
          grupos={grupos}
          filtroTipologia={filtroTipologia}
          filtroGrupo={filtroGrupo}
          filtroDescricao={filtroDescricao}
          onTipologiaChange={setFiltroTipologia}
          onGrupoChange={setFiltroGrupo}
          onDescricaoChange={setFiltroDescricao}
        />

        {condicionantes.length === 0 ? (
          <div className="text-center py-12 text-gray-500 border rounded-lg">
            <p className="font-medium">Nenhuma condicionante encontrada.</p>
            <p className="text-sm">Não há condicionantes aplicadas a este processo.</p>
          </div>
        ) : (
          <CondicionantesTable
            condicionantes={condicionantesFiltradas}
            tipologias={tipologias}
            deletingId={deletingId}
            onDesvincular={handleDesvincularCondicionante}
            getTipologiaNome={getTipologiaNome}
            statusProcesso={statusProcesso}
            tipo={tipo}
            readOnly={isReadOnly}
            userRole={userRole}
            onAbrirRelatorios={(condicionanteId, condicionanteTitulo) => {
              setCondicionanteSelecionada({ id: condicionanteId, titulo: condicionanteTitulo });
              setRelatoriosModalOpen(true);
            }}
          />
        )}
      </CardContent>

      <VincularModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        processoId={processoId}
        tipo={tipo}
        onVincular={handleVincularCondicionante}
      />

      {condicionanteSelecionada && (
        <RelatoriosModal
          isOpen={relatoriosModalOpen}
          onClose={() => {
            setRelatoriosModalOpen(false);
            setCondicionanteSelecionada(null);
          }}
          condicionanteId={condicionanteSelecionada.id}
          condicionanteTitulo={condicionanteSelecionada.titulo}
          tipo={tipo}
        />
      )}
    </Card>
  );
}