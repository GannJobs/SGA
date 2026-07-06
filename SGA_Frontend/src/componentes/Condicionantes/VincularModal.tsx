"use client";

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Folder, Tag, CheckSquare } from 'lucide-react';
import { ITipologia, ICondicionante, IGrupoCondicionante } from "@/services/CondicionanteService";
import { condicionanteService } from "./hooks/useCondicionantes";

interface CondicionanteSelecionada {
  id: number;
  prazo: number;
}

interface VincularModalProps {
  isOpen: boolean;
  onClose: () => void;
  processoId: string;
  tipo: number;
  onVincular: (condicionantes: CondicionanteSelecionada[]) => Promise<void>;
}

export function VincularModal({ isOpen, onClose, processoId, tipo, onVincular }: VincularModalProps) {
  const [tipologias, setTipologias] = useState<ITipologia[]>([]);
  const [grupos, setGrupos] = useState<IGrupoCondicionante[]>([]);
  const [todasCondicionantes, setTodasCondicionantes] = useState<ICondicionante[]>([]);
  const [selectedTipologia, setSelectedTipologia] = useState<number | null>(null);
  const [selectedGrupo, setSelectedGrupo] = useState<number | null>(null);
  const [condicionantesSelecionadas, setCondicionantesSelecionadas] = useState<Map<number, number>>(new Map());
  const [prazoGlobal, setPrazoGlobal] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [loadingCondicionantes, setLoadingCondicionantes] = useState(false);

  useEffect(() => {
    if (isOpen) {
      carregarDados();
      setSelectedTipologia(null);
      setSelectedGrupo(null);
      setCondicionantesSelecionadas(new Map());
      setPrazoGlobal("");
    }
  }, [isOpen]);

  const carregarDados = async () => {
    setLoadingCondicionantes(true);
    try {
      const [data, gruposData] = await Promise.all([
        condicionanteService.getCondicionantesETipologias(),
        condicionanteService.getGrupos()
      ]);

      if (data && Array.isArray(data.tipologias)) {
        setTipologias(data.tipologias);
        const todas = data.tipologias.flatMap((tipologia: any) =>
          (tipologia.condicionantes || []).map((cond: any) => cond)
        );
        setTodasCondicionantes(todas);
      } else if (Array.isArray(data)) {
        setTipologias([]);
        setTodasCondicionantes(data);
      } else {
        setTipologias([]);
        setTodasCondicionantes([]);
      }

      setGrupos(gruposData || []);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoadingCondicionantes(false);
    }
  };

  const condicionantesFiltradas = useMemo(() => {
    let filtradas = todasCondicionantes;

    if (selectedTipologia) {
      filtradas = filtradas.filter((cond: any) => cond.tipologia === selectedTipologia);
    }

    if (selectedGrupo) {
      filtradas = filtradas.filter((cond: any) => cond.grupo === selectedGrupo);
    }

    return filtradas;
  }, [todasCondicionantes, selectedTipologia, selectedGrupo]);

  const handleToggleCondicionante = (condicionanteId: number) => {
    const novasSelecoes = new Map(condicionantesSelecionadas);
    if (novasSelecoes.has(condicionanteId)) {
      novasSelecoes.delete(condicionanteId);
    } else {

      const prazo = prazoGlobal ? parseInt(prazoGlobal) : 0;
      novasSelecoes.set(condicionanteId, prazo);
    }
    setCondicionantesSelecionadas(novasSelecoes);
  };

  const handleSelecionarTodasDoGrupo = () => {
    if (!selectedGrupo) return;

    const condicionantesDoGrupo = condicionantesFiltradas.filter(
      (cond: any) => cond.grupo === selectedGrupo
    );

    const novasSelecoes = new Map(condicionantesSelecionadas);
    const prazo = prazoGlobal ? parseInt(prazoGlobal) : 0;

    condicionantesDoGrupo.forEach((cond: any) => {
      novasSelecoes.set(cond.id, prazo);
    });

    setCondicionantesSelecionadas(novasSelecoes);
  };

  const handleAtualizarPrazo = (condicionanteId: number, prazo: string) => {
    const novasSelecoes = new Map(condicionantesSelecionadas);
    const prazoNum = prazo ? parseInt(prazo) : 0;
    if (prazoNum > 0) {
      novasSelecoes.set(condicionanteId, prazoNum);
    } else {
      novasSelecoes.delete(condicionanteId);
    }
    setCondicionantesSelecionadas(novasSelecoes);
  };

  const handleAplicarPrazoGlobal = () => {
    if (!prazoGlobal || parseInt(prazoGlobal) <= 0) {
      alert("Informe um prazo válido (número inteiro maior que zero)");
      return;
    }

    const novasSelecoes = new Map(condicionantesSelecionadas);
    const prazoNum = parseInt(prazoGlobal);

    condicionantesSelecionadas.forEach((_, id) => {
      novasSelecoes.set(id, prazoNum);
    });

    setCondicionantesSelecionadas(novasSelecoes);
  };

  const handleVincular = async () => {
    if (condicionantesSelecionadas.size === 0) {
      alert("Selecione pelo menos uma condicionante para vincular");
      return;
    }

    const condicionantesComPrazo: CondicionanteSelecionada[] = [];
    for (const [id, prazo] of condicionantesSelecionadas.entries()) {
      if (prazo <= 0) {
        alert(`A condicionante selecionada precisa ter um prazo válido (maior que zero)`);
        return;
      }
      condicionantesComPrazo.push({ id, prazo });
    }

    setLoading(true);
    try {
      await onVincular(condicionantesComPrazo);
      onClose();
      setSelectedTipologia(null);
      setSelectedGrupo(null);
      setCondicionantesSelecionadas(new Map());
      setPrazoGlobal("");
    } catch (error) {
      console.error('Erro ao vincular condicionantes:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-[#00000070] bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 w-full max-w-[50vw] max-h-[70vh] overflow-y-auto shadow-xl">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Vincular Condicionante</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="flex items-center gap-2 text-sm font-medium mb-1">
              <Tag className="h-4 w-4" />
              Tipologia
            </label>
            <select
              value={selectedTipologia || ''}
              onChange={(e) => {
                setSelectedTipologia(e.target.value ? parseInt(e.target.value) : null);
                setCondicionantesSelecionadas(new Map());
              }}
              className="w-full border rounded-md p-2 text-sm"
            >
              <option value="">Todas as tipologias</option>
              {tipologias.map(tipologia => (
                <option key={tipologia.id} value={tipologia.id}>
                  {tipologia.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="flex items-center gap-2 text-sm font-medium">
                <Folder className="h-4 w-4" />
                Grupo
              </label>
              {selectedGrupo && condicionantesFiltradas.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSelecionarTodasDoGrupo}
                  className="text-xs"
                >
                  <CheckSquare className="h-3 w-3 mr-1" />
                  Selecionar todas do grupo
                </Button>
              )}
            </div>
            <select
              value={selectedGrupo || ''}
              onChange={(e) => {
                setSelectedGrupo(e.target.value ? parseInt(e.target.value) : null);
                setCondicionantesSelecionadas(new Map());
              }}
              className="w-full border rounded-md p-2 text-sm"
            >
              <option value="">Todos os grupos</option>
              {grupos.map(grupo => (
                <option key={grupo.id} value={grupo.id}>
                  {grupo.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Condicionantes</label>
            {loadingCondicionantes && (
              <p className="text-xs text-gray-500 mt-1">Carregando condicionantes...</p>
            )}
            {!loadingCondicionantes && condicionantesFiltradas.length > 0 && (
              <p className="text-xs text-gray-500 mb-2">
                {condicionantesFiltradas.length} condicionante(s) encontrada(s)
              </p>
            )}
            {condicionantesFiltradas.length === 0 && !loadingCondicionantes && (
              <p className="text-sm text-gray-500 py-4 text-center border rounded-md">
                Nenhuma condicionante encontrada
              </p>
            )}
            <div className="max-h-60 overflow-y-auto border rounded-md p-2 space-y-2">
              {condicionantesFiltradas.map((condicionante: any) => {
                const isSelected = condicionantesSelecionadas.has(condicionante.id);
                const prazoAtual = condicionantesSelecionadas.get(condicionante.id) || 0;

                return (
                  <div
                    key={condicionante.id}
                    className={`p-2 border rounded-md ${isSelected ? 'bg-blue-50 border-blue-300' : 'bg-white'
                      }`}
                  >
                    <div className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleCondicionante(condicionante.id)}
                        className="mt-1"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm">{condicionante.titulo}</div>
                        {condicionante.descricao && (
                          <div className="text-xs text-gray-600 mt-1 line-clamp-2">
                            {condicionante.descricao}
                          </div>
                        )}
                        {isSelected && (
                          <div className="mt-2">
                            <label className="text-xs text-gray-600">Prazo (dias):</label>
                            <Input
                              type="number"
                              min="1"
                              value={prazoAtual || ''}
                              onChange={(e) => handleAtualizarPrazo(condicionante.id, e.target.value)}
                              className="w-full mt-1 text-sm"
                              placeholder="Digite o prazo em dias"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {condicionantesSelecionadas.size > 0 && (
            <div>
              <label className="block text-sm font-medium mb-1">Prazo Global (aplicar a todas selecionadas)</label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  min="1"
                  value={prazoGlobal}
                  onChange={(e) => setPrazoGlobal(e.target.value)}
                  className="flex-1 border rounded-md p-2 text-sm"
                  placeholder="Digite o prazo em dias"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAplicarPrazoGlobal}
                  disabled={!prazoGlobal || parseInt(prazoGlobal) <= 0}
                >
                  Aplicar
                </Button>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {condicionantesSelecionadas.size} condicionante(s) selecionada(s)
              </p>
            </div>
          )}

          <div className="flex gap-2 justify-end pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              onClick={handleVincular}
              disabled={loading || condicionantesSelecionadas.size === 0}
            >
              {loading ? 'Vinculando...' : `Vincular ${condicionantesSelecionadas.size} Condicionante(s)`}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

