
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { FileIcon, Download, CheckCircle, XCircle, Upload, Loader2, AlertCircle, CalendarIcon } from "lucide-react";
import { DocumentoService, IDocumentosResponse, IDocumentoItem, IDocumentoEnviado, IPendenciaData } from "@/services/DocumentoService";
import { toast } from "react-toastify";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

function useDocumentos(licencaId: string) {
  const [data, setData] = useState<IDocumentosResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchData = useCallback(async () => {
    if (!licencaId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const documentoService = new DocumentoService();
      const response = await documentoService.getDocumentosByLicenciamento(licencaId);
      setData(response);
    } catch (err) {
      setError(err as Error);
      console.error('Erro ao carregar documentos:', err);
    } finally {
      setLoading(false);
    }
  }, [licencaId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

interface ModalPendenciaProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (justificativa: string, dataLimite: Date) => Promise<void>;
  item: string;
  isLoading?: boolean;
}

function ModalPendencia({
  isOpen,
  onClose,
  onConfirm,
  item,
  isLoading = false
}: ModalPendenciaProps) {
  const [justificativa, setJustificativa] = useState("");
  const [dataLimite, setDataLimite] = useState<Date | undefined>(undefined);
  const [errors, setErrors] = useState<{ justificativa?: string; dataLimite?: string }>({});

  const validateForm = () => {
    const newErrors: { justificativa?: string; dataLimite?: string } = {};

    if (!justificativa.trim()) {
      newErrors.justificativa = "Justificativa é obrigatória";
    } else if (justificativa.trim().length < 10) {
      newErrors.justificativa = "Justificativa deve ter pelo menos 10 caracteres";
    }

    if (!dataLimite) {
      newErrors.dataLimite = "Data limite é obrigatória";
    } else if (dataLimite < new Date()) {
      newErrors.dataLimite = "Data limite não pode ser no passado";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleConfirm = async () => {
    if (!validateForm() || !dataLimite) return;

    try {
      await onConfirm(justificativa, dataLimite);
      handleClose();
    } catch (error) {

    }
  };

  const handleClose = () => {
    setJustificativa("");
    setDataLimite(undefined);
    setErrors({});
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Gerar Pendência</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div>
            <Label htmlFor="item">Documento</Label>
            <Input
              id="item"
              value={item}
              disabled
              className="mt-1 bg-gray-50"
            />
            <p className="text-sm text-gray-500 mt-1">
              Documento selecionado para geração de pendência
            </p>
          </div>

          <div>
            <Label htmlFor="justificativa">Justificativa *</Label>
            <Textarea
              id="justificativa"
              value={justificativa}
              onChange={(e) => setJustificativa(e.target.value)}
              placeholder="Descreva a justificativa para esta pendência..."
              className={cn("mt-1 min-h-[100px]", errors.justificativa && "border-red-500")}
            />
            {errors.justificativa && (
              <p className="text-red-500 text-sm mt-1">{errors.justificativa}</p>
            )}
          </div>

          <div>
            <Label>Data Limite para Entrega *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal mt-1",
                    !dataLimite && "text-muted-foreground",
                    errors.dataLimite && "border-red-500"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dataLimite ? (
                    format(dataLimite, "PPP", { locale: ptBR })
                  ) : (
                    <span>Selecione uma data</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={dataLimite}
                  onSelect={setDataLimite}
                  initialFocus
                  disabled={(date) => date < new Date()}
                />
              </PopoverContent>
            </Popover>
            {errors.dataLimite && (
              <p className="text-red-500 text-sm mt-1">{errors.dataLimite}</p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Gerando...
              </>
            ) : (
              "Gerar Pendência"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type DocumentoItemRowProps = {
  documentoRequerido: IDocumentoItem;
  documentoEnviado: IDocumentoEnviado | null;
  licencaId: string;
  onUploadSuccess: () => void;
  onGerarPendencia: (item: IDocumentoItem) => void;
};

function DocumentoItemRow({
  documentoRequerido,
  documentoEnviado,
  licencaId,
  onUploadSuccess,
  onGerarPendencia,
}: DocumentoItemRowProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setSelectedFile(event.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Por favor, selecione um arquivo.");
      return;
    }
    setIsUploading(true);
    try {
      const documentoService = new DocumentoService();
      await documentoService.uploadDocumento(licencaId, documentoRequerido, selectedFile);
      toast.success("Documento enviado com sucesso!");
      onUploadSuccess();
    } catch (error) {
      toast.error("Falha ao enviar o documento.");
      console.error("Erro no upload:", error);
    } finally {
      setIsUploading(false);
      setSelectedFile(null);
    }
  };

  const handleDownload = (arquivoUrl: string, nomeArquivo: string) => {
    const link = document.createElement('a');
    link.href = arquivoUrl;
    link.download = nomeArquivo;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 border-b last:border-b-0">
      <div className="mb-2 sm:mb-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm">{documentoRequerido.item}</span>
          {documentoRequerido.obrigatorio && <span className="text-red-500 text-xs">*</span>}
          {documentoEnviado ? (
            <CheckCircle className="h-4 w-4 text-green-500" />
          ) : (
            <XCircle className="h-4 w-4 text-red-500" />
          )}
        </div>
        {documentoRequerido.Descricao && <p className="text-xs text-gray-500 mt-1">{documentoRequerido.Descricao}</p>}
      </div>

      <div className="w-full sm:w-auto sm:min-w-[300px]">
        {documentoEnviado ? (
          <div className="flex items-center gap-2 bg-gray-100 p-2 rounded-md">
            <FileIcon className="h-4 w-4 text-gray-600" />
            <span className="text-sm text-gray-700 truncate flex-1">{documentoEnviado.anexo.nome}</span>
            <button
              onClick={() => handleDownload(documentoEnviado.anexo.arquivo, documentoEnviado.anexo.nome)}
              className="p-1 hover:bg-gray-200 rounded"
              title="Baixar arquivo"
            >
              <Download className="h-4 w-4 text-blue-500" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Input type="file" onChange={handleFileChange} className="text-xs h-9 flex-1" />
              <Button size="sm" onClick={handleUpload} disabled={!selectedFile || isUploading}>
                {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              </Button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onGerarPendencia(documentoRequerido)}
              className="text-xs"
            >
              <AlertCircle className="h-3 w-3 mr-1" />
              Gerar Pendência
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

type DocumentacaoProps = {
  licencaId: string;
};

export default function Documentacao({ licencaId }: DocumentacaoProps) {
  const { data: documentosData, loading, refetch } = useDocumentos(licencaId);
  const [modalPendenciaOpen, setModalPendenciaOpen] = useState(false);
  const [itemSelecionado, setItemSelecionado] = useState<IDocumentoItem | null>(null);
  const [isCriandoPendencia, setIsCriandoPendencia] = useState(false);

  const documentosUnificados = useMemo(() => {
    if (!documentosData) {
      return [];
    }

    const listaRequeridos = documentosData["Lista Documentos"]?.documento?.documentos || [];
    const listaEnviados = documentosData["Documentos"] || [];

    const itensEnviados = listaEnviados.map(doc => doc.item);
    const itensUnicos = [...new Set(itensEnviados)];

    const enviadosMap = new Map();
    listaEnviados.forEach(doc => enviadosMap.set(doc.item, doc));

    const unificados = [];

    listaRequeridos.forEach(requerido => {
      const documentoEnviado = enviadosMap.get(requerido.item) || null;
      unificados.push({
        requerido,
        enviado: documentoEnviado,
        tipo: 'requerido'
      });
    });

    listaEnviados.forEach(enviado => {
      const jaExiste = listaRequeridos.some(req => req.item === enviado.item);
      if (!jaExiste) {
        unificados.push({
          requerido: null,
          enviado: enviado,
          tipo: 'extra'
        });
      }
    });

    return unificados;
  }, [documentosData]);

  const handleGerarPendencia = (item: IDocumentoItem) => {
    setItemSelecionado(item);
    setModalPendenciaOpen(true);
  };

  const handleCriarPendencia = async (justificativa: string, dataLimite: Date) => {
    if (!itemSelecionado) return;

    setIsCriandoPendencia(true);
    try {
      const documentoService = new DocumentoService();
      const pendenciaData: IPendenciaData = {
        licenciamento_id: parseInt(licencaId),
        item: String(itemSelecionado.id),
        justificativa: justificativa,
        data_limite: dataLimite.toISOString().split('T')[0]
      };

      const resultado = await documentoService.criarPendencia(pendenciaData);

      if (resultado.status === 'pendencia_existente') {
        toast.warning("Já existe uma pendência aberta para este documento!");
      } else {
        toast.success("Pendência gerada com sucesso!");
      }
    } catch (error) {
      toast.error("Erro ao gerar pendência. Tente novamente.");
      console.error("Erro ao criar pendência:", error);
    } finally {
      setIsCriandoPendencia(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="space-y-3">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!documentosData) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-gray-500">
          Não foi possível carregar os documentos. Verifique a licença e tente novamente.
        </CardContent>
      </Card>
    );
  }

  const totalRequeridos = documentosData["Lista Documentos"]?.documento?.documentos?.length ?? 0;
  const totalEnviados = documentosData["Documentos"]?.length ?? 0;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Documentos do Processo</CardTitle>
          <CardDescription>
            Acompanhe os documentos exigidos e envie os arquivos pendentes.
            <span className="ml-2 font-semibold text-green-600">
              {totalEnviados} de {totalRequeridos} documentos enviados
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg">
            {documentosUnificados
              .filter(({ requerido }) => requerido !== null)
              .map(({ requerido, enviado }) => (
                <DocumentoItemRow
                  key={requerido!.id}
                  documentoRequerido={requerido!}
                  documentoEnviado={enviado}
                  licencaId={licencaId}
                  onUploadSuccess={refetch}
                  onGerarPendencia={handleGerarPendencia}
                />
              ))}
          </div>
        </CardContent>
      </Card>

      <ModalPendencia
        isOpen={modalPendenciaOpen}
        onClose={() => setModalPendenciaOpen(false)}
        onConfirm={handleCriarPendencia}
        item={itemSelecionado?.item || ""}
        isLoading={isCriandoPendencia}
      />
    </>
  );
}