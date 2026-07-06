"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Edit, Trash2, CheckCircle, XCircle, File, ExternalLink, Calendar, User } from "lucide-react";
import { IRelatorioCondicionante } from "./services/RelatorioCondicionanteService";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface RelatoriosListProps {
  relatorios: IRelatorioCondicionante[];
  userRole: string;
  onEditar: (relatorio: IRelatorioCondicionante) => void;
  onRemover: (relatorioId: number) => void;
  onAvaliar: (relatorioId: number, aprovado: number, justificativa: string) => void;
}

export function RelatoriosList({
  relatorios,
  userRole,
  onEditar,
  onRemover,
  onAvaliar
}: RelatoriosListProps) {
  const isUsuarioExterno = userRole === "1";
  const [avaliandoId, setAvaliandoId] = useState<number | null>(null);
  const [aprovado, setAprovado] = useState<boolean | null>(null);
  const [justificativa, setJustificativa] = useState("");

  const handleAvaliarClick = (relatorioId: number) => {
    setAvaliandoId(relatorioId);
    setAprovado(null);
    setJustificativa("");
  };

  const handleConfirmarAvaliacao = () => {
    if (aprovado === null) {
      alert("Selecione uma avaliação");
      return;
    }

    if (aprovado === false && !justificativa.trim()) {
      alert("Justificativa é obrigatória para reprovação");
      return;
    }

    if (avaliandoId) {

      const aprovadoNumero = aprovado ? 2 : 0;
      onAvaliar(avaliandoId, aprovadoNumero, justificativa);
      setAvaliandoId(null);
      setAprovado(null);
      setJustificativa("");
    }
  };

  const handleOpenDocument = (arquivoUrl: string) => {
    if (!arquivoUrl) return;

    const baseUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
    const fullUrl = arquivoUrl.startsWith('http')
      ? arquivoUrl
      : `${baseUrl}${arquivoUrl.startsWith('/') ? '' : '/'}${arquivoUrl}`;

    window.open(fullUrl, '_blank', 'noopener,noreferrer');
  };

  if (relatorios.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <p className="font-medium">Nenhum relatório encontrado.</p>
        <p className="text-sm">Envie o primeiro relatório de cumprimento desta condicionante.</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {relatorios.map((relatorio) => (
          <Card key={relatorio.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg">{relatorio.titulo}</CardTitle>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge
                      variant={relatorio.status === 2 ? "default" : relatorio.status === 3 ? "destructive" : "secondary"}
                      className={
                        relatorio.status === 2
                          ? "bg-green-100 text-green-800"
                          : relatorio.status === 3
                            ? "bg-red-100 text-red-800"
                            : "bg-yellow-100 text-yellow-800"
                      }
                    >
                      {relatorio.status === 2 ? (
                        <>
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Relatório Aprovado
                        </>
                      ) : relatorio.status === 3 ? (
                        <>
                          <XCircle className="h-3 w-3 mr-1" />
                          Relatório Reprovado
                        </>
                      ) : (
                        "Aguardando Avaliação"
                      )}
                    </Badge>
                    {relatorio.avaliador && (
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <User className="h-3 w-3" />
                        {relatorio.avaliador.first_name} {relatorio.avaliador.last_name}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  {!isUsuarioExterno && relatorio.status === 1 && !relatorio.avaliador && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEditar(relatorio)}
                      title="Editar relatório"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  )}
                  {!isUsuarioExterno && relatorio.status === 1 && !relatorio.avaliador && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onRemover(relatorio.id)}
                      title="Remover relatório"
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-700 mb-4">{relatorio.descricao}</p>

              {relatorio.anexo && (
                <div className="flex items-center gap-2 mb-4">
                  <File className="h-4 w-4 text-gray-500" />
                  <span className="text-sm text-gray-600">{relatorio.anexo.nome}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenDocument(relatorio.anexo!.arquivo)}
                    title="Abrir documento em nova aba"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              )}

              {relatorio.justificativa && (
                <div className="bg-gray-50 p-3 rounded mb-4">
                  <p className="text-xs font-semibold text-gray-700 mb-1">Justificativa:</p>
                  <p className="text-sm text-gray-600">{relatorio.justificativa}</p>
                </div>
              )}

              <div className="flex items-center gap-4 text-xs text-gray-500">
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Criado em: {relatorio.created_at}
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Última edição: {relatorio.updated_at ? relatorio.updated_at : 'Não editado'}
                </div>
                {relatorio.vencimento && (
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    Vencimento: {relatorio.vencimento}
                  </div>
                )}
              </div>

              {!isUsuarioExterno && relatorio.status === 1 && !relatorio.avaliador && (
                <div className="mt-4 pt-4 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleAvaliarClick(relatorio.id)}
                  >
                    Avaliar Relatório
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={avaliandoId !== null} onOpenChange={() => setAvaliandoId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Avaliar Relatório</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Decisão *</Label>
              <div className="flex gap-4 mt-2">
                <Button
                  type="button"
                  variant={aprovado === true ? "default" : "outline"}
                  onClick={() => setAprovado(true)}
                  className="flex-1"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Aprovar
                </Button>
                <Button
                  type="button"
                  variant={aprovado === false ? "destructive" : "outline"}
                  onClick={() => setAprovado(false)}
                  className="flex-1"
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Reprovar
                </Button>
              </div>
            </div>

            {aprovado === false && (
              <div>
                <Label htmlFor="justificativa">Justificativa *</Label>
                <Textarea
                  id="justificativa"
                  value={justificativa}
                  onChange={(e) => setJustificativa(e.target.value)}
                  placeholder="Descreva o motivo da reprovação..."
                  rows={4}
                  className="mt-1"
                />
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setAvaliandoId(null);
                  setAprovado(null);
                  setJustificativa("");
                }}
              >
                Cancelar
              </Button>
              <Button onClick={handleConfirmarAvaliacao}>
                Confirmar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}