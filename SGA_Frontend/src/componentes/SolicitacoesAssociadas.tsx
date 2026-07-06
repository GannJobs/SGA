"use client";

import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Link as LinkIcon, ArrowRight, ExternalLink } from "lucide-react";
import { getRotaProcesso } from "@/services/filterTable";

interface ProcessoInfo {
  id_solicitacao: number;
  id_processo: number;
  tipo_processo: number;
  label: string;
  status: string;
}

interface SolicitacaoInfo {
  id_solicitacao: number;
  tipo: number;
  status: string;

  id_processo?: number;
  tipo_processo?: number;
  label?: string;
}

interface Relacionamento {
  pai?: ProcessoInfo | null;
  filho?: ProcessoInfo | null;
  solicitacao_antiga?: SolicitacaoInfo | null;
  solicitacoes_novas?: SolicitacaoInfo[];
  contexto: "solicitacao" | "processo";
}

interface Props {
  relacionamento: Relacionamento;
}

const TIPO_LABEL: Record<number, string> = {
  0: "Solicitação",
  1: "Licenciamento Ambiental"
};

const TIPO_COLOR: Record<number, string> = {
  0: "bg-gray-100 text-gray-800",
  1: "bg-blue-100 text-blue-800",
};

const getTipoLabel = (tipo: number) => TIPO_LABEL[tipo] ?? "Tipo Desconhecido";
const getTipoColor = (tipo: number) => TIPO_COLOR[tipo] ?? "bg-gray-100 text-gray-800";

export default function SolicitacoesAssociadas({ relacionamento }: Props) {
  const contexto = relacionamento.contexto;
  const router = useRouter();

  const irParaProcesso = (tipo_processo: number, id_processo: number) => {
    const rota = getRotaProcesso(tipo_processo, id_processo);
    if (rota) router.push(rota);
  };

  const temConteudo =
    (contexto === "processo" && relacionamento.pai) ||
    (contexto === "solicitacao" && relacionamento.filho) ||
    relacionamento.solicitacao_antiga ||
    (relacionamento.solicitacoes_novas?.length ?? 0) > 0;

  if (!temConteudo) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <LinkIcon className="h-5 w-5" />
          Vínculos
        </CardTitle>
        <CardDescription>
          Relações hierárquicas e derivações desta solicitação
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">

        {contexto === "processo" && relacionamento.pai && (
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">Solicitação do Processo</Label>
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    Solicitação - Código Interno: {relacionamento.pai.id_solicitacao}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/solicitacao/${relacionamento.pai!.id_solicitacao}`)}
                    className="flex items-center gap-2"
                  >
                    <ArrowRight className="h-4 w-4" />
                    Ver Solicitação
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {contexto === "solicitacao" && relacionamento.filho && (
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">Processo Derivado</Label>
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <Badge className={getTipoColor(relacionamento.filho.tipo_processo)}>
                      {relacionamento.filho.label}
                    </Badge>
                    <span className="text-sm text-gray-600">{relacionamento.filho.status}</span>
                  </div>
                  <p className="text-sm font-medium text-gray-900">
                    Processo - Código Interno: {relacionamento.filho.id_processo}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => irParaProcesso(relacionamento.filho!.tipo_processo, relacionamento.filho!.id_processo)}
                  className="flex items-center gap-2"
                >
                  <ExternalLink className="h-4 w-4" />
                  Ver Processo
                </Button>
              </div>
            </div>
          </div>
        )}

        {relacionamento.solicitacao_antiga && (
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">Solicitação Anterior</Label>
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <Badge className={getTipoColor(relacionamento.solicitacao_antiga.tipo)}>
                      {getTipoLabel(relacionamento.solicitacao_antiga.tipo)}
                    </Badge>
                    <span className="text-sm text-gray-600">{relacionamento.solicitacao_antiga.status}</span>
                  </div>
                  <p className="text-sm font-medium text-gray-900">
                    Solicitação - Código Interno: {relacionamento.solicitacao_antiga.id_solicitacao}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/solicitacao/${relacionamento.solicitacao_antiga!.id_solicitacao}`)}
                    className="flex items-center gap-2"
                  >
                    <ArrowRight className="h-4 w-4" />
                    Ver Solicitação
                  </Button>
                  {relacionamento.solicitacao_antiga.id_processo && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => irParaProcesso(relacionamento.solicitacao_antiga!.tipo_processo!, relacionamento.solicitacao_antiga!.id_processo!)}
                      className="flex items-center gap-2"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Ver Processo
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {(relacionamento.solicitacoes_novas?.length ?? 0) > 0 && (
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">
              Renovações Derivadas ({relacionamento.solicitacoes_novas!.length})
            </Label>
            <div className="space-y-3">
              {relacionamento.solicitacoes_novas!.map((nova, index) => (
                <div
                  key={index}
                  className="p-4 bg-gray-50 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge className={getTipoColor(nova.tipo)}>
                          {getTipoLabel(nova.tipo)}
                        </Badge>
                        <span className="text-sm text-gray-600">{nova.status}</span>
                      </div>
                      <p className="text-sm font-medium text-gray-900">
                        Solicitação - Código Interno: {nova.id_solicitacao}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/solicitacao/${nova.id_solicitacao}`)}
                        className="flex items-center gap-2"
                      >
                        <ArrowRight className="h-4 w-4" />
                        Ver Solicitação
                      </Button>
                      {nova.id_processo && nova.tipo_processo && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => irParaProcesso(nova.tipo_processo!, nova.id_processo!)}
                          className="flex items-center gap-2"
                        >
                          <ExternalLink className="h-4 w-4" />
                          Ver Processo
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </CardContent>
    </Card>
  );
}