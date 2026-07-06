"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { X, CheckCircle, XCircle, AlertTriangle } from "lucide-react";

interface ModalDecisaoProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (aprovado: boolean, justificativa: string, dataVencimento?: string) => void;
  loading?: boolean;

  variant?: "processo" | "solicitacao";

  showValidade?: boolean;
}

export default function ModalDecisao({
  isOpen,
  onClose,
  onConfirm,
  loading = false,
  variant = "processo",
  showValidade,
}: ModalDecisaoProps) {

  const exibirValidade = showValidade !== undefined ? showValidade : variant === "processo";
  const [aprovado, setAprovado] = useState<boolean | null>(null);
  const [justificativa, setJustificativa] = useState("");
  const [dataVencimento, setDataVencimento] = useState("");

  const handleSubmit = () => {
    if (aprovado === null) {
      alert("Selecione uma decisão");
      return;
    }

    if (!aprovado && variant !== "solicitacao" && !justificativa.trim()) {
      alert("Justificativa é obrigatória para indeferimento");
      return;
    }

    onConfirm(aprovado, justificativa, aprovado && exibirValidade ? dataVencimento || undefined : undefined);
  };

  const handleClose = () => {
    setAprovado(null);
    setJustificativa("");
    setDataVencimento("");
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {variant === "solicitacao" ? "Tomar Decisão da Solicitação" : "Tomar Decisão do Processo"}
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors rounded-full p-1 hover:bg-gray-100"
            disabled={loading}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-4">
            <div className="space-y-3">
              <Button
                onClick={() => setAprovado(true)}
                disabled={loading}
                variant={aprovado === true ? "default" : "outline"}
                className={`w-full h-12 text-left justify-start ${aprovado === true
                  ? "bg-green-600 hover:bg-green-700 text-white border-green-600"
                  : "border-green-200 text-green-700 hover:bg-green-50 hover:border-green-300"
                  } transition-all duration-200`}
              >
                <CheckCircle className="h-5 w-5 mr-3" />
                <div className="flex-1 text-left">
                  <div className="font-semibold">
                    {variant === "solicitacao" ? "Deferir Solicitação" : "Deferir Processo"}
                  </div>
                  <div className="text-xs opacity-90">
                    {variant === "solicitacao" ? "Aprovar e dar andamento à solicitação" : "Aprovar e dar andamento ao processo"}
                  </div>
                </div>
                {aprovado === true && (
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                )}
              </Button>

              <Button
                onClick={() => setAprovado(false)}
                disabled={loading}
                variant={aprovado === false ? "default" : "outline"}
                className={`w-full h-12 text-left justify-start ${aprovado === false
                  ? "bg-red-600 hover:bg-red-700 text-white border-red-600"
                  : "border-red-200 text-red-700 hover:bg-red-50 hover:border-red-300"
                  } transition-all duration-200`}
              >
                <XCircle className="h-5 w-5 mr-3" />
                <div className="flex-1 text-left">
                  <div className="font-semibold">
                    {variant === "solicitacao" ? "Indeferir Solicitação" : "Indeferir Processo"}
                  </div>
                  <div className="text-xs opacity-90">
                    {variant === "solicitacao" ? "Recusar e encerrar a solicitação" : "Recusar e encerrar o processo"}
                  </div>
                </div>
                {aprovado === false && (
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                )}
              </Button>
            </div>
          </div>

          {aprovado === true && exibirValidade && (
            <div className="space-y-2 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <label htmlFor="dataVencimento" className="text-sm font-medium text-blue-800 flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-blue-500" />
                Validade do Documento
                <span className="text-xs text-blue-500 font-normal">(opcional — usa padrão do sistema se vazio)</span>
              </label>
              <input
                id="dataVencimento"
                type="date"
                value={dataVencimento}
                onChange={(e) => setDataVencimento(e.target.value)}
                disabled={loading}
                min={new Date().toISOString().split('T')[0]}
                className="w-full rounded-md border border-blue-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
              />
              <p className="text-xs text-blue-600">
                Se não informado, o sistema calculará automaticamente com base no tipo de processo.
              </p>
            </div>
          )}

          {aprovado === false && variant !== "solicitacao" && (
            <div className="space-y-3 p-4 bg-orange-50 border border-orange-200 rounded-lg">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-orange-500" />
                <label htmlFor="justificativa" className="text-sm font-medium text-orange-800">
                  Justificativa para Indeferimento*
                </label>
              </div>
              <textarea
                id="justificativa"
                placeholder="Descreva detalhadamente os motivos técnicos e legais para o indeferimento deste processo..."
                value={justificativa}
                onChange={(e) => setJustificativa(e.target.value)}
                disabled={loading}
                className="min-h-[120px] w-full rounded-md border border-orange-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none transition-colors"
              />
              <p className="text-xs text-orange-700 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                Justificativa é obrigatória para decisão reprovatória
              </p>
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center py-2">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-sm text-gray-600">
                {aprovado
                  ? "Deferindo"
                  : "Indeferindo"} {variant === "solicitacao" ? "solicitação" : "processo"} ...
              </span>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 p-6 border-t bg-gray-50 rounded-b-lg">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={loading}
            className="min-w-20"
          >
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={
              loading ||
              aprovado === null ||
              (aprovado === false && variant !== "solicitacao" && !justificativa.trim())
            }
            className="min-w-24 bg-blue-600 hover:bg-blue-700 text-white"
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                Registrando...
              </div>
            ) : (
              "Confirmar"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}