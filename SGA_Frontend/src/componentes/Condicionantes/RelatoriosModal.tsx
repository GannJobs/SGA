"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PlusCircle, Calendar } from "lucide-react";
import { relatorioCondicionanteService, IRelatorioCondicionante } from "./services/RelatorioCondicionanteService";
import { RelatoriosList } from "./RelatoriosList";
import { RelatorioForm } from "./RelatorioForm";
import { ConfirmModal } from "@/componentes/ConfirmModal";
import { useLayout } from "@/componentes/ClientLayout";

interface RelatoriosModalProps {
  isOpen: boolean;
  onClose: () => void;
  condicionanteId: number;
  condicionanteTitulo: string;
  tipo: number;
}

export function RelatoriosModal({
  isOpen,
  onClose,
  condicionanteId,
  condicionanteTitulo,
  tipo
}: RelatoriosModalProps) {
  const { userRole } = useLayout();
  const [relatorios, setRelatorios] = useState<IRelatorioCondicionante[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [relatorioEditando, setRelatorioEditando] = useState<IRelatorioCondicionante | null>(null);
  const [modalConfirmOpen, setModalConfirmOpen] = useState(false);
  const [relatorioParaRemover, setRelatorioParaRemover] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadRelatorios();
    }
  }, [isOpen, condicionanteId]);

  const loadRelatorios = async () => {
    setLoading(true);
    try {
      const data = await relatorioCondicionanteService.carregarRelatorios(condicionanteId);
      setRelatorios(data);
    } catch (error) {
      console.error("Erro ao carregar relatórios:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleNovoRelatorio = () => {
    setRelatorioEditando(null);
    setShowForm(true);
  };

  const handleEditarRelatorio = (relatorio: IRelatorioCondicionante) => {

    if (relatorio.status !== 1 || relatorio.avaliador) {
      alert("Não é possível editar relatórios que já foram avaliados");
      return;
    }
    setRelatorioEditando(relatorio);
    setShowForm(true);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setRelatorioEditando(null);
    loadRelatorios();
  };

  const handleRemoverRelatorio = (relatorioId: number) => {

    const relatorio = relatorios.find(r => r.id === relatorioId);
    if (relatorio && (relatorio.status !== 1 || relatorio.avaliador)) {
      alert("Não é possível remover relatórios que já foram avaliados");
      return;
    }

    setRelatorioParaRemover(relatorioId);
    setModalConfirmOpen(true);
  };

  const handleConfirmarRemover = async () => {
    if (!relatorioParaRemover) return;

    const sucesso = await relatorioCondicionanteService.removerRelatorio(relatorioParaRemover);
    if (sucesso) {
      loadRelatorios();
      setRelatorioParaRemover(null);
    }
  };

  const handleAvaliarRelatorio = async (relatorioId: number, aprovado: number, justificativa: string) => {

    const relatorio = relatorios.find(r => r.id === relatorioId);
    if (relatorio && relatorio.avaliador) {
      alert("Este relatório já foi avaliado e não pode ser avaliado novamente");
      return;
    }

    if (aprovado !== 2 && !justificativa.trim()) {
      alert("Justificativa é obrigatória para reprovação");
      return;
    }

    const sucesso = await relatorioCondicionanteService.avaliarRelatorio({
      relatorio_id: relatorioId,
      aprovado: aprovado === 2 ? 1 : 0,
      justificativa
    });

    if (sucesso) {
      loadRelatorios();
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Relatórios de Condicionante: {condicionanteTitulo}
          </DialogTitle>
          {relatorios.length > 0 && !loading && (
            <div className="text-sm text-gray-600 mt-2 flex items-center gap-1">
              <Calendar className="h-4 w-4 text-gray-500" />
              <span>
                {relatorios.length} relatório(s) cadastrado(s)
              </span>
            </div>
          )}
        </DialogHeader>

        {showForm ? (
          <RelatorioForm
            condicionanteId={condicionanteId}
            tipo={tipo}
            relatorio={relatorioEditando}
            onClose={handleFormClose}
            onSuccess={handleFormClose}
          />
        ) : (
          <>
            <div className="flex justify-end mb-4">
              <Button onClick={handleNovoRelatorio} size="sm">
                <PlusCircle className="h-4 w-4 mr-2" />
                Enviar Relatório
              </Button>
            </div>

            {loading ? (
              <div className="text-center py-8">
                <p className="text-gray-500">Carregando relatórios...</p>
              </div>
            ) : (
              <RelatoriosList
                relatorios={relatorios}
                userRole={userRole}
                onEditar={handleEditarRelatorio}
                onRemover={handleRemoverRelatorio}
                onAvaliar={handleAvaliarRelatorio}
              />
            )}
          </>
        )}
      </DialogContent>

      <ConfirmModal
        isOpen={modalConfirmOpen}
        onClose={() => {
          setModalConfirmOpen(false);
          setRelatorioParaRemover(null);
        }}
        onConfirm={handleConfirmarRemover}
        title="Confirmar Remoção"
        message="Tem certeza que deseja remover este relatório?"
        type="warning"
        confirmText="Remover"
        cancelText="Cancelar"
        variant="destructive"
      />
    </Dialog>
  );
}
