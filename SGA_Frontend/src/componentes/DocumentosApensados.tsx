"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, FileText, Download, Trash2, Plus, Loader2 } from "lucide-react";
import { DocumentoApensadoService, DocumentoApensadoTipo, IDocumentoApensado } from "@/services/solicitacao/DocumentoApensadoService";
import { ConfirmModal } from "./ConfirmModal";
import { downloadArquivoFromBackend } from "@/utils/getImageFromS3";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

interface DocumentosApensadosProps {
  idDoc: string;
  tipoDoc: DocumentoApensadoTipo;
  readOnly?: boolean;
}

export default function DocumentosApensados({ idDoc, tipoDoc, readOnly = false }: DocumentosApensadosProps) {
  const [documentos, setDocumentos] = useState<IDocumentoApensado[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [formData, setFormData] = useState({
    nome: "",
    arquivo: null as File | null,
  });
  const [modalConfirmOpen, setModalConfirmOpen] = useState(false);
  const [documentoParaDeletar, setDocumentoParaDeletar] = useState<number | null>(null);

  const documentoApensadoService = new DocumentoApensadoService();
  const labels: Record<DocumentoApensadoTipo, { titulo: string; descricao: string }> = {
    solicitacao: {
      titulo: "solicitação",
      descricao: "Adicione documentos complementares à solicitação",
    },
    licenciamento: {
      titulo: "licenciamento",
      descricao: "Adicione documentos complementares ao licenciamento",
    },
    fiscalizacao: {
      titulo: "fiscalização",
      descricao: "Adicione documentos complementares à fiscalização",
    },
    multa: {
      titulo: "multa",
      descricao: "Adicione documentos complementares à multa",
    },
    parecer: {
      titulo: "parecer",
      descricao: "Adicione documentos complementares ao parecer",
    },
  };

  useEffect(() => {
    loadDocumentos();
  }, [idDoc, tipoDoc]);

  const loadDocumentos = async () => {
    setLoading(true);
    try {
      const data = await documentoApensadoService.getDocumentosApensados(idDoc, tipoDoc);

      setDocumentos(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Erro ao carregar documentos apensados:", error);
      setDocumentos([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (readOnly) return;
    const file = e.target.files?.[0];
    if (file) {
      setFormData(prev => ({
        ...prev,
        arquivo: file,
        nome: prev.nome || file.name
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    if (!formData.arquivo || !formData.nome.trim()) {
      alert("Preencha todos os campos obrigatórios");
      return;
    }

    setUploading(true);
    try {
      await documentoApensadoService.createDocumentoApensado(tipoDoc, idDoc, {
        nome: formData.nome,
        arquivo: formData.arquivo
      });

      setFormData({ nome: "", arquivo: null });
      setShowUploadForm(false);
      loadDocumentos();
    } catch (error) {
      console.error("Erro ao enviar documento:", error);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = (documentoId: number) => {
    if (readOnly) return;
    setDocumentoParaDeletar(documentoId);
    setModalConfirmOpen(true);
  };

  const handleConfirmarDeletar = async () => {
    if (readOnly) return;
    if (!documentoParaDeletar) return;

    try {
      await documentoApensadoService.deleteDocumentoApensado(tipoDoc, documentoParaDeletar);
      loadDocumentos();
      setDocumentoParaDeletar(null);
    } catch (error) {
      console.error("Erro ao excluir documento:", error);
    }
  };

  const handleDownload = async (anexo: IDocumentoApensado["anexo"], nome: string) => {
    const ok = await downloadArquivoFromBackend(anexo, nome, API_BASE);
    if (!ok) {
      alert("Erro ao baixar arquivo");
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
            <span className="ml-2 text-gray-600">Carregando documentos...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const hasDocumentos = documentos.length > 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Adicionar Documento Apensado
            </span>
            <Button
              onClick={() => !readOnly && setShowUploadForm(!showUploadForm)}
              disabled={readOnly}
              variant={showUploadForm ? "outline" : "default"}
            >
              <Plus className="h-4 w-4 mr-2" />
              {showUploadForm ? "Cancelar" : "Novo Documento"}
            </Button>
          </CardTitle>
          <CardDescription>
            {labels[tipoDoc]?.descricao ?? "Adicione documentos complementares ao processo"}
          </CardDescription>
        </CardHeader>

        {showUploadForm && !readOnly && (
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="nome">Nome do Documento *</Label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) => setFormData(prev => ({ ...prev, nome: e.target.value }))}
                  placeholder="Ex: Laudo Técnico Complementar"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="arquivo">Arquivo *</Label>
                <Input
                  id="arquivo"
                  type="file"
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.tiff"
                  required
                />
                <p className="text-sm text-gray-500">
                  Formatos aceitos: PDF, DOC, DOCX, JPG, JPEG, PNG, TIFF
                </p>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowUploadForm(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={uploading || readOnly}>
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Enviar Documento
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Documentos Apensados ({documentos.length})
          </CardTitle>
          <CardDescription>
            Lista de documentos complementares anexados à {labels[tipoDoc]?.titulo ?? "solicitação"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!hasDocumentos ? (
            <div className="text-center py-8 text-gray-500">
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Nenhum documento apensado encontrado</p>
              {!readOnly && (
                <p className="text-sm">Clique em "Novo Documento" para adicionar o primeiro</p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {documentos.map((documento) => (
                <div
                  key={documento.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <FileText className="h-8 w-8 text-blue-500" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {documento.item}
                      </p>
                      <p className="text-sm text-gray-500 truncate">
                        {documento.anexo.nome}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleDownload(documento.anexo, documento.anexo.nome)}
                    >
                      <Download className="h-4 w-4 mr-1" />
                      Download
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(documento.id)}
                      disabled={readOnly}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmModal
        isOpen={modalConfirmOpen}
        onClose={() => {
          setModalConfirmOpen(false);
          setDocumentoParaDeletar(null);
        }}
        onConfirm={handleConfirmarDeletar}
        title="Confirmar Exclusão"
        message="Tem certeza que deseja excluir este documento apensado?"
        type="warning"
        confirmText="Excluir"
        cancelText="Cancelar"
        variant="destructive"
      />
    </div>
  );
}