import { useState, useEffect, useCallback } from "react";
import { ITipologia, CondicionanteService } from "@/services/CondicionanteService";
import { toast } from "sonner";

export const condicionanteService = new CondicionanteService();

export interface UseCondicionantesReturn {
  condicionantes: any[];
  tipologias: ITipologia[];
  loading: boolean;
  refetch: () => Promise<void>;
  vincularCondicionante: (condicionantes: Array<{ id: number, prazo: number }>) => Promise<boolean>;
  desvincularCondicionante: (id: number) => Promise<boolean>;
}

export function useCondicionantes(processoId: string, tipo: number = 1): UseCondicionantesReturn {
  const [condicionantes, setCondicionantes] = useState<any[]>([]);
  const [tipologias, setTipologias] = useState<ITipologia[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCondicionantes = useCallback(async () => {
    if (!processoId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const processoIdNum = parseInt(processoId);
      const data = await Promise.all([
        condicionanteService.getCondicionantesETipologias(),
        condicionanteService.getCondicionantesByProcesso(processoIdNum, tipo)
      ]);

      setTipologias(data[0]?.tipologias || []);
      setCondicionantes(Array.isArray(data[1]) ? data[1] : (data[1]?.data || []));
    } catch (error) {
      console.error('Erro ao carregar condicionantes:', error);
    } finally {
      setLoading(false);
    }
  }, [processoId, tipo]);

  useEffect(() => {
    loadCondicionantes();
  }, [loadCondicionantes]);

  const vincularCondicionante = useCallback(async (condicionantes: Array<{ id: number, prazo: number }>): Promise<boolean> => {
    const processoIdNum = parseInt(processoId);
    const sucesso = await condicionanteService.vincularCondicionanteAoProcesso(processoIdNum, tipo, condicionantes);

    if (sucesso) {
      await loadCondicionantes();
    }
    return sucesso;
  }, [processoId, tipo, loadCondicionantes]);

  const desvincularCondicionante = useCallback(async (id: number): Promise<boolean> => {
    const sucesso = await condicionanteService.desvincularCondicionanteDoProcesso(id);
    if (sucesso) {
      await loadCondicionantes();
    }
    return sucesso;
  }, [loadCondicionantes]);

  return {
    condicionantes,
    tipologias,
    loading,
    refetch: loadCondicionantes,
    vincularCondicionante,
    desvincularCondicionante
  };
}

