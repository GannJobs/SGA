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
import { FileIcon, Download, CheckCircle, XCircle, Loader2, AlertCircle, CalendarIcon } from "lucide-react";
import { DocumentoService, IDocumentosResponse, IDocumentoItem, IDocumentoEnviado } from "@/services/DocumentoService";
import { toast } from "react-toastify";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { IPendenciaSolicitacaoCreate, PendenciasSolicitacaoService } from "@/services/solicitacao/PendenciasSolicitacaoService";
import { downloadArquivoFromBackend } from "@/utils/getImageFromS3";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

type DocumentoTipo =
  | "solicitacao"
  | "licenciamento"
  | "fiscalizacao"
  | "multa"
  | "parecer";

type DocumentacaoResponse = Partial<IDocumentosResponse> & {
  "Lista Documentos"?: {
    documentos?: IDocumentoItem[];
  };
  "Documentos"?: IDocumentoEnviado[];
  [key: string]: unknown;
};

function useDocumentos(idDoc: string, type: DocumentoTipo) {
  const [data, setData] = useState<DocumentacaoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchData = useCallback(async () => {
    if (!idDoc) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const documentoService = new DocumentoService();

      let response: DocumentacaoResponse | null = null;
      switch (type) {
        case "solicitacao":
          response = (await documentoService.getDocumentacaoBySolicitacao(idDoc)) as DocumentacaoResponse | null;
          break;
        case "licenciamento":
          response = (await documentoService.getDocumentacaoByLicenciamento(idDoc)) as DocumentacaoResponse | null;
          break;
        case "fiscalizacao":
          response = (await documentoService.getDocumentacaoByFiscalizacao(idDoc)) as DocumentacaoResponse | null;
          break;
        case "multa":
          response = (await documentoService.getDocumentacaoByMulta(idDoc)) as DocumentacaoResponse | null;
          break;
        case "parecer":
          response = (await documentoService.getDocumentacaoByParecer(idDoc)) as DocumentacaoResponse | null;
          break;
        default:
          throw new Error(`Tipo de documento não suportado: ${type}`);
      }

      setData(response);
    } catch (err) {
      setError(err as Error);
      console.error('Erro ao carregar documentos:', err);
    } finally {
      setLoading(false);
    }
  }, [idDoc, type]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

interface ModalPendenciaProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: any) => Promise<void>;
  item: string;
  isLoading?: boolean;
  itemSelecionado?: string;
}

function ModalPendencia({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
  itemSelecionado
}: ModalPendenciaProps) {
  const [item, setItem] = useState(itemSelecionado);
  const [justificativa, setJustificativa] = useState("");
  const [dataLimite, setDataLimite] = useState<Date | undefined>(undefined);
  const [errors, setErrors] = useState<{ item?: string; justificativa?: string; dataLimite?: string }>({});

  useEffect(() => {
    setItem(itemSelecionado);
  }, [itemSelecionado]);

  const validateForm = () => {
    const newErrors: { item?: string; justificativa?: string; dataLimite?: string } = {};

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
      const pendenciaData: IPendenciaSolicitacaoCreate = {
        item: item?.trim(),
        justificativa: justificativa.trim(),
        data_limite: dataLimite.toISOString().split('T')[0]
      };

      await onConfirm(pendenciaData);
      handleClose();
    } catch (error) {

    }
  };

  const handleClose = () => {
    setItem("");
    setJustificativa("");
    setDataLimite(undefined);
    setErrors({});
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            Nova Pendência
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div>
            <Label htmlFor="item">Item *</Label>
            <Input
              id="item"
              value={itemSelecionado || ""}
              disabled={true}
              placeholder="Digite o item da pendência"
              className={cn("mt-1", errors.item && "border-red-500")}
            />
            {errors.item && (
              <p className="text-red-500 text-sm mt-1">{errors.item}</p>
            )}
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
            <Label>Data Limite *</Label>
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
                Criando...
              </>
            ) : (
              "Criar Pendência"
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
  idDoc: string;
  typeDoc: DocumentoTipo;
  onUploadSuccess: () => void;
  onGerarPendencia: (item: IDocumentoItem) => void;
  readOnly?: boolean;
};

function DocumentoItemRow({
  documentoRequerido,
  documentoEnviado,
  onGerarPendencia,
  readOnly = false,
}: DocumentoItemRowProps) {

  const handleDownload = async (anexo: IDocumentoEnviado["anexo"], nomeArquivo: string) => {
    const ok = await downloadArquivoFromBackend(anexo, nomeArquivo, API_BASE);
    if (!ok) {
      toast.error("Erro ao baixar arquivo");
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 border-b last:border-b-0">
      <div className="mb-2 sm:mb-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm">{documentoRequerido.item}</span>
          {documentoRequerido.obrigatorio && <span className="text-red-500 text-xs">*</span>}
          {documentoEnviado ? (
            <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />
          ) : (
            <XCircle className="h-4 w-4 text-red-500 shrink-0" />
          )}
        </div>
        {documentoRequerido.Descricao && <p className="text-xs text-gray-500 mt-1">{documentoRequerido.Descricao}</p>}
      </div>

      <div className="w-full sm:w-auto sm:min-w-fit">
        {documentoEnviado ? (
          <div className="flex items-center gap-2 bg-gray-100 p-2 rounded-md w-90">
            <FileIcon className="h-4 w-4 text-gray-600" />
            <span className="text-sm text-gray-700 truncate flex-1">{documentoEnviado.anexo.nome}</span>
            <button
              type="button"
              onClick={() => void handleDownload(documentoEnviado.anexo, documentoEnviado.anexo.nome)}
              className="p-1 hover:bg-gray-200 rounded shrink-0"
              title="Baixar arquivo"
            >
              <Download className="h-4 w-4 text-blue-500" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2 pt-4 pb-4 w-48">
            <Button
              variant="outline"
              size="sm"
              onClick={() => !readOnly && onGerarPendencia(documentoRequerido)}
              disabled={readOnly}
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
  idDoc: string;
  typeDoc: DocumentoTipo;
  readOnly?: boolean;
};

export default function Documentacao({ idDoc, typeDoc, readOnly = false }: DocumentacaoProps) {
  const { data: documentosData, loading, refetch } = useDocumentos(idDoc, typeDoc);
  const [modalPendenciaOpen, setModalPendenciaOpen] = useState(false);
  const [itemSelecionado, setItemSelecionado] = useState<any | null>(null);
  const [isCriandoPendencia, setIsCriandoPendencia] = useState(false);

  const documentosUnificados = useMemo(() => {
    if (!documentosData) {
      return [];
    }

    const listaRequeridos = documentosData["Lista Documentos"]?.documentos ?? [];
    const listaEnviados = documentosData["Documentos"] ?? [];

    const itensEnviados = listaEnviados.map(doc => doc.item);
    const itensUnicos = [...new Set(itensEnviados)];

    const enviadosMap = new Map<string, IDocumentoEnviado>();
    listaEnviados.forEach((doc) => enviadosMap.set(doc.item, doc));

    const unificados: {
      requerido: IDocumentoItem | null;
      enviado: IDocumentoEnviado | null;
      tipo: "requerido" | "extra";
    }[] = [];

    listaRequeridos.forEach((requerido) => {
      const documentoEnviado = enviadosMap.get(requerido.item) || null;
      unificados.push({
        requerido,
        enviado: documentoEnviado,
        tipo: 'requerido'
      });
    });

    listaEnviados.forEach((enviado) => {
      const jaExiste = listaRequeridos.some((req) => req.item === enviado.item);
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
    if (readOnly) return;
    setItemSelecionado(item);
    setModalPendenciaOpen(true);
  };

  const [isLoadingAction, setIsLoadingAction] = useState(false);
  const pendenciaService = new PendenciasSolicitacaoService();

  const handleCriarPendencia = async (pendenciaData: any) => {
    setIsLoadingAction(true);
    try {
      {

        const resultado = await pendenciaService.createPendencia(idDoc, pendenciaData);

        if (resultado.status === 'pendencia_existente') {
          toast.warning("Já existe uma pendência para este item!");
        } else {
          toast.success("Pendência criada com sucesso!");
        }
      }
    } catch (error) {
      console.error('Erro ao salvar pendência:', error);
    } finally {
      setIsLoadingAction(false);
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

  const totalRequeridos = documentosData["Lista Documentos"]?.documentos?.length ?? 0;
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
                  idDoc={idDoc}
                  typeDoc={typeDoc}
                  onUploadSuccess={refetch}
                  onGerarPendencia={handleGerarPendencia}
                  readOnly={readOnly}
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
        itemSelecionado={itemSelecionado?.item || ""}
      />
    </>
  );
}