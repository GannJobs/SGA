"use client";

import { memo } from "react";
import { XCircle, AlertTriangle, CheckCircle } from "lucide-react";
import { IEnquadramentoResponse } from "@/services/licenciamento/EnquadramentoService";

interface ResultadoEnquadramentoProps {
  resultado: IEnquadramentoResponse;
}

export const ResultadoEnquadramento = memo(({ resultado }: ResultadoEnquadramentoProps) => {
  const isDispensa  = resultado.obs?.includes("pedido de dispensa");
  const isEstado    = resultado.obs?.includes("INEMA") || resultado.obs?.includes("junto ao estado");
  const isInvalido  = isEstado && !isDispensa;
  const isSucesso   = !!resultado.classe;

  const bgColor  = isInvalido  ? 'bg-red-50 border-red-200'
                : isDispensa  ? 'bg-yellow-50 border-yellow-200'
                : isSucesso   ? 'bg-green-50 border-green-200'
                :               'bg-yellow-50 border-yellow-200';

  const Icon      = isInvalido ? XCircle
                : isDispensa  ? AlertTriangle
                :               CheckCircle;

  const iconColor = isInvalido ? 'text-red-500'
                : isDispensa  ? 'text-yellow-500'
                :               'text-green-500';

  return (
    <div className={`border rounded-lg p-4 ${bgColor}`}>
      <div className="flex items-start gap-3">
        <Icon className={`h-5 w-5 mt-0.5 ${iconColor}`} />
        <div className="flex-1">
          <h4 className="font-semibold text-gray-900 mb-2">Resultado do Enquadramento</h4>
          <div className="space-y-2 text-sm">
            {resultado.classe          && <p><strong>Classe:</strong> {resultado.classe}</p>}
            {resultado.porte           && <p><strong>Porte:</strong> {resultado.porte}</p>}
            {resultado.potencial_poluidor && <p><strong>Potencial Poluidor:</strong> {resultado.potencial_poluidor}</p>}
            {resultado.unidade_medida  && <p><strong>Unidade de Medida:</strong> {resultado.unidade_medida}</p>}

            {isInvalido && (
              <p className="font-medium text-red-700">
                Enquadramento fora dos Limites
              </p>
            )}

            {resultado.obs && (
              <p className={`font-medium ${
                isInvalido  ? 'text-red-700' :
                isDispensa  ? 'text-yellow-700' :
                'text-green-700'
              }`}>
                {resultado.obs}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

ResultadoEnquadramento.displayName = 'ResultadoEnquadramento';

