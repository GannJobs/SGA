"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Loader2, Printer } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import DocumentoFiscalizacaoRenderer from "@/components/fiscalizacao-documento-renderer";
import { documentoFiscalizacaoService, DocumentoFiscalizacaoExportData, TipoDocumentoFiscalizacao } from "@/services/fiscalizacao/documentoFiscalizacaoService";

const getTipoLabel = (tipo: TipoDocumentoFiscalizacao): string => {
  const tiposMap: Record<TipoDocumentoFiscalizacao, string> = {
    "fiscalizacao": "Relatório de Fiscalização",
    "auto-infracao": "Auto de Infração",
    "auto-interdicao": "Auto de Interdição / Embargo",
    "termo-notificacao": "Termo de Notificação",
    "termo-advertencia": "Termo de Advertência",
    "termo-apreensao": "Termo de Apreensão",
  };
  return tiposMap[tipo] || tipo;
};

function DocumentoFiscalizacaoContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const fiscalizacaoId = searchParams.get("id");
  const tipo = searchParams.get("type") as TipoDocumentoFiscalizacao | null;
  const itemId = searchParams.get("itemId");

  const [documento, setDocumento] = useState<DocumentoFiscalizacaoExportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const carregar = async () => {
      if (!fiscalizacaoId || !tipo) {
        setError("ID da fiscalização e tipo do documento são obrigatórios.");
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const data = await documentoFiscalizacaoService.carregarDocumento(fiscalizacaoId, tipo, itemId);
        setDocumento(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao gerar documento de fiscalização");
      } finally {
        setLoading(false);
      }
    };

    carregar();
  }, [fiscalizacaoId, tipo, itemId]);

  const handleVoltar = () => {
    if (fiscalizacaoId) {
      router.push(`/fiscalizacao/${fiscalizacaoId}`);
      return;
    }

    router.push('/fiscalizacao');
  };

  if (!fiscalizacaoId || !tipo) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <AlertCircle className="h-12 w-12 mx-auto text-red-500 mb-4" />
            <CardTitle>Parâmetros inválidos</CardTitle>
            <CardDescription>Informe o código da fiscalização e o tipo do documento.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" onClick={handleVoltar}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b print:hidden">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Exportação de documento</h1>
            <p className="text-sm text-gray-500">Fiscalização {fiscalizacaoId} · {tipo && getTipoLabel(tipo)}</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" onClick={handleVoltar}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            {documento && (
              <Button onClick={() => window.print()} className="bg-blue-600 hover:bg-blue-700">
                <Printer className="h-4 w-4 mr-2" />
                Imprimir / Salvar PDF
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-4 print:p-0 print:max-w-none">
        {loading && (
          <Card className="text-center py-12 print:hidden">
            <CardContent>
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
              <p className="text-gray-600">Gerando documento...</p>
            </CardContent>
          </Card>
        )}

        {!loading && error && (
          <Card className="text-center py-12 print:hidden">
            <CardHeader>
              <AlertCircle className="h-12 w-12 mx-auto text-red-500 mb-4" />
              <CardTitle>Erro ao gerar documento</CardTitle>
              <CardDescription>{error}</CardDescription>
            </CardHeader>
          </Card>
        )}

        {documento && (
          <DocumentoFiscalizacaoRenderer data={documento} />
        )}
      </div>
    </div>
  );
}

export default function FiscalizacaoDocumentoPage() {
  return <DocumentoFiscalizacaoContent />;
}