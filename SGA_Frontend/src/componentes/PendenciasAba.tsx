"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { CheckCircle, XCircle, Clock, FileIcon, Download, Plus, Edit, Trash2, CalendarIcon, Check, Loader2 } from "lucide-react";
import { api } from "@/services/Api";
import { toast } from "react-toastify";
import { cn } from "@/lib/utils";
import { useLayout } from "./ClientLayout";
import { formatarData, parseDataDDMMYYYY, formatarDataParaDDMMYYYY, converterDDMMYYYYParaYYYYMMDD } from "@/utils/dateUtils";
import { ConfirmModal } from "./ConfirmModal";
import { composeAnexoLabel, downloadArquivoFromBackend } from "@/utils/getImageFromS3";

export interface IPendencia {
  id: number;
  item: string;
  justificativa: string;
  data_limite: string;
  data_criacao: string;
  data_entrega: string | null;
  resolvido: boolean;
  anexo:
    | number
    | string
    | {
      id?: number;
      nome?: string;
      arquivo?: string;
      reference_id?: string;
    }
    | null;
  autor: number;
  status: number;
}

export interface IPendenciaCreate {
  item: string;
  justificativa: string;
  data_limite: string;
}

export interface IPendenciaUpdate {
  id?: any;
  item?: string;
  justificativa?: string;
  data_limite?: string;
}

export interface IPendenciaFinalizar {
  resolvido: boolean;
  arquivo?: File;
}

interface PendenciasAbaProps {
  id: string;
  tipoNome: string;
  rotaNome?: string;
  readOnly?: boolean;
}

const PROCESSO_LABELS: Record<string, string> = {
  solicitacao: "solicitação",
  solicitacoes: "solicitação",
  licenciamento: "licenciamento"
};

const normalizarChaveProcesso = (valor: string) =>
  valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

const obterTipoNomeExibicao = (tipoNome: string, rotaNome?: string) => {
  const candidatos = [tipoNome, rotaNome].filter(Boolean) as string[];

  for (const candidato of candidatos) {
    const chave = normalizarChaveProcesso(candidato);
    if (PROCESSO_LABELS[chave]) {
      return PROCESSO_LABELS[chave];
    }
  }

  return tipoNome;
};

interface ModalPendenciaProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: IPendenciaCreate) => Promise<void>;
  isLoading?: boolean;
  pendenciaExistente?: IPendencia | null;
}

function ModalPendencia({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
  pendenciaExistente = null
}: ModalPendenciaProps) {
  const [item, setItem] = useState("");
  const [justificativa, setJustificativa] = useState("");
  const [dataLimite, setDataLimite] = useState<Date | undefined>(undefined);
  const [errors, setErrors] = useState<{ item?: string; justificativa?: string; dataLimite?: string }>({});

  useEffect(() => {
    if (pendenciaExistente) {
      setItem(pendenciaExistente.item);
      setJustificativa(pendenciaExistente.justificativa);
      setDataLimite(pendenciaExistente.data_limite ? parseDataDDMMYYYY(pendenciaExistente.data_limite) || undefined : undefined);
    } else {
      setItem("");
      setJustificativa("");
      setDataLimite(undefined);
    }
  }, [pendenciaExistente, isOpen]);

  const inicioDoDia = (date: Date) => {
    const data = new Date(date);
    data.setHours(0, 0, 0, 0);
    return data;
  };

  const validateForm = () => {
    const newErrors: { item?: string; justificativa?: string; dataLimite?: string } = {};

    if (!item.trim()) {
      newErrors.item = "Item é obrigatório";
    }

    if (!justificativa.trim()) {
      newErrors.justificativa = "Justificativa é obrigatória";
    } else if (justificativa.trim().length < 10) {
      newErrors.justificativa = "Justificativa deve ter pelo menos 10 caracteres";
    }

    if (!dataLimite) {
      newErrors.dataLimite = "Data limite é obrigatória";
    } else if (inicioDoDia(dataLimite) < inicioDoDia(new Date())) {
      newErrors.dataLimite = "Data limite não pode ser no passado";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleConfirm = async () => {
    if (!validateForm() || !dataLimite) return;

    try {
      const pendenciaData: IPendenciaCreate = {
        item: item.trim(),
        justificativa: justificativa.trim(),
        data_limite: formatarDataParaDDMMYYYY(dataLimite)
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
            {pendenciaExistente ? "Editar Pendência" : "Nova Pendência"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div>
            <Label htmlFor="item">Item *</Label>
            <Input
              id="item"
              value={item}
              onChange={(e) => setItem(e.target.value)}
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
                    formatarDataParaDDMMYYYY(dataLimite)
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
                  disabled={(date) => inicioDoDia(date) < inicioDoDia(new Date())}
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
                {pendenciaExistente ? "Salvando..." : "Criando..."}
              </>
            ) : (
              pendenciaExistente ? "Salvar Alterações" : "Criar Pendência"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface ModalResolucaoProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (resolvido: boolean, arquivo?: File) => Promise<void>;
  isLoading?: boolean;
  pendencia: any | null;
}

interface ModalFinalizarPendenciaProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (deferido: boolean, justificativa?: string) => Promise<void>;
  isLoading?: boolean;
  pendencia: any | null;
}

function ModalResolucao({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
  pendencia
}: ModalResolucaoProps) {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [erroArquivo, setErroArquivo] = useState("");

  const handleConfirm = async (resolvido: boolean) => {
    if (resolvido && !arquivo) {
      setErroArquivo("O anexo é obrigatório para resolver a pendência.");
      return;
    }

    try {
      await onConfirm(resolvido, resolvido ? arquivo || undefined : undefined);
      setArquivo(null);
      setErroArquivo("");
      onClose();
    } catch (error) {

    }
  };

  const handleClose = () => {
    setArquivo(null);
    setErroArquivo("");
    onClose();
  };

  if (!pendencia) return null;

  const dataLimite = parseDataDDMMYYYY(pendencia.data_limite);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const dataExpirada = dataLimite ? hoje > dataLimite : false;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Resolver Pendência</DialogTitle>
          <DialogDescription>
            {dataExpirada && (
              <div className="bg-red-50 border border-red-200 rounded-md p-3 mb-2">
                <p className="text-red-700 text-sm font-medium">
                  ⚠️ Data limite expirada! Não é possível enviar arquivos.
                </p>
              </div>
            )}
            Marque esta pendência como resolvida ou mantenha como pendente.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-4">
          <div>
            <Label className="font-semibold">Item:</Label>
            <p className="text-sm text-gray-600 mt-1">{pendencia.item}</p>
          </div>

          <div>
            <Label className="font-semibold">Justificativa:</Label>
            <p className="text-sm text-gray-600 mt-1">{pendencia.justificativa}</p>
          </div>

          {pendencia?.retorno && (
            <div className="mb-2">
              <Label className="text-sm font-medium text-gray-700">Justificativa do Indeferimento dado a tentativa de resolução:</Label>
              <p className="text-sm text-red-500">{pendencia.retorno}</p>
            </div>
          )}

          <div>
            <Label className="font-semibold">Data Limite:</Label>
            <p className="text-sm text-gray-600 mt-1">
              {formatarData(pendencia.data_limite)}
              {dataExpirada && <span className="text-red-500 ml-2">(Expirada)</span>}
            </p>
          </div>

          {!dataExpirada && (
            <div>
              <Label className="font-semibold">Anexo para resolução *:</Label>
              <div className="mt-2 border rounded-md p-3">
                <Input
                  type="file"
                  onChange={(e) => {
                    setArquivo(e.target.files?.[0] || null);
                    setErroArquivo("");
                  }}
                  className="text-sm"
                />
                {arquivo && (
                  <p className="text-xs text-green-600 mt-1">
                    Arquivo selecionado: {arquivo.name}
                  </p>
                )}
                {erroArquivo && (
                  <p className="text-xs text-red-600 mt-1">{erroArquivo}</p>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            onClick={() => handleConfirm(true)}
            disabled={isLoading || dataExpirada || !arquivo}
            className="flex-1"
            title={dataExpirada ? "Data limite expirada - não é possível enviar arquivos" : "Anexe um arquivo para resolver"}
          >
            <Check className="h-4 w-4 mr-2" />
            Marcar como Resolvida
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ModalFinalizarPendencia({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
  pendencia
}: ModalFinalizarPendenciaProps) {
  const [modalConfirmOpen, setModalConfirmOpen] = useState(false);
  const [acaoSelecionada, setAcaoSelecionada] = useState<boolean | null>(null);
  const [justificativaIndeferimento, setJustificativaIndeferimento] = useState("");

  const handleConfirm = (deferido: boolean) => {
    setAcaoSelecionada(deferido);
    setModalConfirmOpen(true);
  };

  const handleConfirmarAcao = async () => {
    if (acaoSelecionada === null) return;

    try {
      await onConfirm(acaoSelecionada, acaoSelecionada ? undefined : justificativaIndeferimento.trim());
      setModalConfirmOpen(false);
      setAcaoSelecionada(null);
      setJustificativaIndeferimento("");
      onClose();
    } catch (error) {

    }
  };

  const handleClose = () => {
    setJustificativaIndeferimento("");
    onClose();
  };

  if (!pendencia) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Finalizar Pendência</DialogTitle>
          <DialogDescription>
            Escolha uma ação para finalizar esta pendência.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-4">
          <div>
            <Label className="font-semibold">Item:</Label>
            <p className="text-sm text-gray-600 mt-1">{pendencia.item}</p>
          </div>

          <div>
            <Label className="font-semibold">Justificativa:</Label>
            <p className="text-sm text-gray-600 mt-1">{pendencia.justificativa}</p>
          </div>

          <div>
            <Label className="font-semibold">Data Limite:</Label>
            <p className="text-sm text-gray-600 mt-1">
              {formatarData(pendencia.data_limite)}
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => handleConfirm(false)}
            disabled={isLoading}
            className="flex-1 border-red-300 text-red-700 hover:bg-red-50 hover:text-red-800"
          >
            <XCircle className="h-4 w-4 mr-2" />
            Indeferir
          </Button>
          <Button
            onClick={() => handleConfirm(true)}
            disabled={isLoading}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <CheckCircle className="h-4 w-4 mr-2" />
            Deferir
          </Button>
        </DialogFooter>
      </DialogContent>

      <ConfirmModal
        inputTextarea={(e) => setJustificativaIndeferimento(e.target.value)}
        inputTextareaValue={justificativaIndeferimento}
        inputTextareaActivate={acaoSelecionada === false}
        isOpen={modalConfirmOpen}
        onClose={() => {
          setModalConfirmOpen(false);
          setAcaoSelecionada(null);
          setJustificativaIndeferimento("");
        }}
        onConfirm={handleConfirmarAcao}
        title="Confirmar Ação"
        message={`Tem certeza que deseja ${acaoSelecionada ? "deferir" : "indeferir"} esta pendência?\n\nItem: ${pendencia?.item}`}
        type="warning"
        confirmText={acaoSelecionada ? "Deferir" : "Indeferir"}
        cancelText="Cancelar"
        variant={acaoSelecionada ? "default" : "destructive"}
        isLoading={isLoading}
      />
    </Dialog>
  );
}

function ModalIndeferirPendencia({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
  pendencia
}: ModalResolucaoProps) {
  const [modalConfirmOpen, setModalConfirmOpen] = useState(false);
  const [justificativaIndeferimento, setJustificativaIndeferimento] = useState("");

  const handleConfirm = () => {
    setModalConfirmOpen(true);
  };

  const handleConfirmarIndeferir = async () => {
    try {
      await onConfirm(false, undefined);
      setModalConfirmOpen(false);
      onClose();
    } catch (error) {

    }
  };

  const handleClose = () => {
    onClose();
  };

  if (!pendencia) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Indeferir Pendência</DialogTitle>
          <DialogDescription>
            Indefira a pendência por atraso.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-4">
          <div>
            <Label className="font-semibold">Item:</Label>
            <p className="text-sm text-gray-600 mt-1">{pendencia.item}</p>
          </div>

          <div>
            <Label className="font-semibold">Justificativa:</Label>
            <p className="text-sm text-gray-600 mt-1">{pendencia.justificativa}</p>
          </div>

          <div>
            <Label className="font-semibold">Data Limite:</Label>
            <p className="text-sm text-gray-600 mt-1">
              {formatarData(pendencia.data_limite)}
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={handleConfirm}
            disabled={isLoading}
            className="flex-1 border-red-300 text-red-700 hover:bg-red-50 hover:text-red-800"
          >
            <XCircle className="h-4 w-4 mr-2" />
            Indeferir
          </Button>
        </DialogFooter>
      </DialogContent>

      <ConfirmModal
        inputTextareaActivate={true}
        inputTextarea={(e) => setJustificativaIndeferimento(e.target.value)}
        inputTextareaValue={justificativaIndeferimento}
        isOpen={modalConfirmOpen}
        onClose={() => setModalConfirmOpen(false)}
        onConfirm={handleConfirmarIndeferir}
        title="Confirmar Indeferimento"
        message={`Tem certeza que deseja indeferir esta pendência?\n\nItem: ${pendencia?.item}`}
        type="warning"
        confirmText="Indeferir"
        cancelText="Cancelar"
        variant="destructive"
        isLoading={isLoading}
      />
    </Dialog>
  );
}

export default function PendenciasAba({ id, tipoNome, rotaNome, readOnly = false }: PendenciasAbaProps) {
  const [pendencias, setPendencias] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalPendenciaOpen, setModalPendenciaOpen] = useState(false);
  const [modalResolucaoOpen, setModalResolucaoOpen] = useState(false);
  const [modalFinalizarPendenciaOpen, setModalFinalizarPendenciaOpen] = useState(false);
  const [modalIndeferirPendenciaOpen, setModalIndeferirPendenciaOpen] = useState(false);
  const [pendenciaSelecionada, setPendenciaSelecionada] = useState<IPendencia | null>(null);
  const [isLoadingAction, setIsLoadingAction] = useState(false);
  const [modalConfirmOpen, setModalConfirmOpen] = useState(false);
  const [pendenciaParaDeletar, setPendenciaParaDeletar] = useState<IPendencia | null>(null);
  const tipoNomeExibicao = obterTipoNomeExibicao(tipoNome, rotaNome);

  const loadPendencias = useCallback(async () => {
    if (!id) return;

    setLoading(true);
    try {
      const response = await api.get<{ data: IPendencia[] }>(
        `api/fluxo/solicitacao/${id}/buscar_pendencias/`
      );
      setPendencias(response.data.data);
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || `Erro ao buscar pendências da ${tipoNomeExibicao} ❌`);
      setPendencias([]);
    } finally {
      setLoading(false);
    }
  }, [id, tipoNomeExibicao]);

  useEffect(() => {
    loadPendencias();
  }, [loadPendencias]);

  const isAtrasada = (pendencia: IPendencia): boolean => {
    if (pendencia.status == 2 || pendencia.status == 3 || pendencia.status == 4) return false;
    if (!pendencia.data_limite) return false;

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const dataLimite = parseDataDDMMYYYY(pendencia.data_limite);
    if (!dataLimite) return false;
    dataLimite.setHours(0, 0, 0, 0);
    return hoje > dataLimite;
  };

  const getStatus = (pendencia: IPendencia) => {
    if (pendencia.status === 3)
      return {
        text: 'Finalizada',
        color: 'text-emerald-700',
        bg: 'bg-emerald-50',
        border: 'border-emerald-200',
        icon: CheckCircle
      };

    if (pendencia.status === 2)
      return {
        text: 'Aguardando Análise',
        color: 'text-blue-700',
        bg: 'bg-blue-50',
        border: 'border-blue-200',
        icon: Clock
      };

    if (pendencia.status === 4)
      return {
        text: 'Processo Indeferido',
        color: 'text-red-700',
        bg: 'bg-red-50',
        border: 'border-red-200',
        icon: XCircle
      };

    return {
      text: 'Pendente',
      color: 'text-amber-700',
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      icon: Clock
    };
  };

  const handleNovaPendencia = () => {
    if (readOnly) return;
    setPendenciaSelecionada(null);
    setModalPendenciaOpen(true);
  };

  const handleEditarPendencia = (pendencia: IPendencia) => {
    if (readOnly) return;
    setPendenciaSelecionada(pendencia);
    setModalPendenciaOpen(true);
  };

  const handleResolverPendencia = (pendencia: IPendencia) => {
    if (readOnly) return;
    setPendenciaSelecionada(pendencia);
    setModalResolucaoOpen(true);
  };

  const handleFinalizarPendencia = (pendencia: IPendencia) => {
    if (readOnly) return;
    setPendenciaSelecionada(pendencia);
    setModalFinalizarPendenciaOpen(true);
  };

  const handleIndeferirPendencia = (pendencia: IPendencia) => {
    if (readOnly) return;
    setPendenciaSelecionada(pendencia);
    setModalIndeferirPendenciaOpen(true);
  };

  const handleDeletarPendencia = (pendencia: IPendencia) => {
    if (readOnly) return;
    setPendenciaParaDeletar(pendencia);
    setModalConfirmOpen(true);
  };

  const handleConfirmarDeletar = async () => {
    if (!pendenciaParaDeletar) return;
    if (readOnly) return;

    setIsLoadingAction(true);
    try {
      await api.delete(`api/fluxo/solicitacao/excluir_pendencia/`, {
        data: { id: pendenciaParaDeletar.id }
      });
      toast.success("Pendência excluída com sucesso!");
      await loadPendencias();
      setPendenciaParaDeletar(null);
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || "Erro ao excluir pendência ❌");
    } finally {
      setIsLoadingAction(false);
    }
  };

  const handleCriarPendencia = async (pendenciaData: IPendenciaCreate) => {
    if (readOnly) return;
    setIsLoadingAction(true);
    try {

      if (pendenciaSelecionada) {
        const updateData: IPendenciaUpdate = {
          id: pendenciaSelecionada.id,
          item: pendenciaData.item,
          justificativa: pendenciaData.justificativa,
          data_limite: converterDDMMYYYYParaYYYYMMDD(pendenciaData.data_limite)
        };

        const response = await api.put<{
          Mensagem: string;
          data: IPendencia
        }>(`api/fluxo/solicitacao/atualizar_pendencia/`, updateData);

        toast.success("Pendência atualizada com sucesso!");
        await loadPendencias();
      } else {

        try {
          const pendenciaDataFormatada: IPendenciaCreate = {
            ...pendenciaData,
            data_limite: converterDDMMYYYYParaYYYYMMDD(pendenciaData.data_limite)
          };
          const response = await api.post<{
            Mensagem: string;
            data: IPendencia
          }>(`api/fluxo/solicitacao/${id}/criar_pendencia/`, pendenciaDataFormatada);

          toast.success("Pendência criada com sucesso!");
          await loadPendencias();
        } catch (error: any) {
          if (error.response?.status === 409) {
            toast.warning("Já existe uma pendência para este item!");
          } else {
            throw error;
          }
        }
      }
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || `Erro ao salvar pendência da ${tipoNomeExibicao} ❌`);
    } finally {
      setIsLoadingAction(false);
    }
  };

  const handleResolverConfirm = async (resolvido: boolean, arquivo?: File) => {
    if (!pendenciaSelecionada) return;
    if (readOnly) return;
    setIsLoadingAction(true);
    try {
      const formData = new FormData();
      formData.append('resolvido', resolvido.toString());

      if (arquivo) {
        formData.append('arquivo', arquivo);
      }
      formData.append('id', pendenciaSelecionada.id.toString());

      const response = await api.post<{
        status: string;
        data: IPendencia;
        message: string
      }>(
        `api/fluxo/solicitacao/resolver_pendencia/`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      if (resolvido) {
        toast.success("Pendência resolvida com sucesso!");
      }

      await loadPendencias();
    } catch (error: any) {
      if (error.response?.status === 400 && error.response.data.status === 'limite_expirado') {
        toast.error("Data limite expirada, não é possível enviar arquivos");
      } else {
        toast.error(error.response?.data?.message || "Erro ao finalizar pendência ❌");
      }
    } finally {
      setIsLoadingAction(false);
    }
  };

  const handleFinalizarPendenciaConfirm = async (deferido: boolean, justificativa?: string) => {
    if (!pendenciaSelecionada) return;
    if (readOnly) return;

    setIsLoadingAction(true);
    try {
      const formData = new FormData();
      formData.append('resolvido', deferido.toString());
      formData.append('id', pendenciaSelecionada.id.toString());
      if (!deferido && justificativa?.trim()) {
        formData.append('retorno', justificativa.trim());
      }

      const response = await api.post<{
        status: string;
        data: IPendencia;
        message: string
      }>(
        `api/fluxo/solicitacao/finalizar_pendencia/`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      if (response) {
        const acao = deferido ? "deferida" : "indeferida";
        toast.success(`Pendência ${acao} com sucesso!`);
      }

      await loadPendencias();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao finalizar pendência ❌");
    } finally {
      setIsLoadingAction(false);
    }
  };

  const handleIndeferirPendenciaConfirm = async (deferido: boolean) => {
    if (!pendenciaSelecionada) return;
    if (readOnly) return;

    setIsLoadingAction(true);
    try {
      const formData = new FormData();
      formData.append('resolvido', deferido.toString());
      formData.append('id', pendenciaSelecionada.id.toString());

      const response = await api.post<{
        status: string;
        data: IPendencia;
        message: string
      }>(
        `api/fluxo/solicitacao/indeferir_via_pendencia/`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      if (response) {
        const acao = deferido ? "deferida" : "indeferida";
        toast.success(`Pendência ${acao} com sucesso!`);
      }

      await loadPendencias();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao finalizar pendência ❌");
    } finally {
      setIsLoadingAction(false);
    }
  };

  const handleDownload = async (anexo: unknown, fallbackName: string) => {
    if (anexo == null || typeof anexo === "number") {
      toast.error("Anexo indisponível para download.");
      return;
    }
    const baseUrl = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
    const name =
      typeof anexo === "object" && anexo !== null
        ? composeAnexoLabel(anexo as { nome?: string; arquivo?: string }, fallbackName)
        : fallbackName;
    const ok = await downloadArquivoFromBackend(anexo, name, baseUrl);
    if (!ok) {
      toast.error("Não foi possível baixar o anexo.");
    }
  };
  const { userRole } = useLayout();
  const isUsuarioExterno = userRole === "1";

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="space-y-3">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const pendenciasResolvidas = pendencias.filter(p => p.status == 3).length;
  const pendenciasAtrasadas = pendencias.filter(p => p.status == 1 && isAtrasada(p)).length;
  const pendenciasPendentes = pendencias.filter(p => p.status == 1).length;
  const pendenciasAguardandoRevisao = pendencias.filter(p => p.status == 2).length;

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Controle de Pendências</CardTitle>
              <CardDescription>
                Gerencie as pendências da {tipoNomeExibicao}
                {pendencias.length > 0 && (
                  <span className={`ml-2 ${pendenciasResolvidas === pendencias.length
                    ? 'text-green-600'
                    : 'text-yellow-600'
                    }`}>
                    {pendenciasResolvidas} de {pendencias.length} resolvidas
                  </span>
                )}
              </CardDescription>
            </div>
            {!isUsuarioExterno && (
              <Button onClick={handleNovaPendencia} disabled={readOnly}>
                <Plus className="h-4 w-4 mr-2" />
                Nova Pendência
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {pendencias.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg text-center border border-blue-200">
                <div className="text-2xl font-bold text-blue-600">{pendencias.length}</div>
                <div className="text-blue-700 text-sm">Total</div>
              </div>

              <div className="bg-green-50 p-4 rounded-lg text-center border border-green-200">
                <div className="text-2xl font-bold text-green-600">{pendenciasResolvidas}</div>
                <div className="text-green-700 text-sm">Resolvidas</div>
              </div>

              <div className="bg-yellow-50 p-4 rounded-lg text-center border border-yellow-200">
                <div className="text-2xl font-bold text-yellow-600">
                  {pendenciasPendentes}
                </div>
                <div className="text-yellow-700 text-sm">Pendentes</div>
              </div>

              <div className="bg-yellow-50 p-4 rounded-lg text-center border border-yellow-200">
                <div className="text-2xl font-bold text-yellow-600">
                  {pendenciasAguardandoRevisao}
                </div>
                <div className="text-yellow-700 text-sm">Aguardando Revisão</div>
              </div>

              <div className="bg-red-50 p-4 rounded-lg text-center border border-red-200">
                <div className="text-2xl font-bold text-red-600">{pendenciasAtrasadas}</div>
                <div className="text-red-700 text-sm">Atrasadas</div>
              </div>
            </div>
          )}

          {pendencias.length === 0 ? (
            <div className="text-center py-12 text-gray-500 border-2 border-dashed rounded-lg">
              <FileIcon className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <p className="font-medium text-lg mb-2">Nenhuma pendência encontrada</p>
              <p className="text-sm mb-4">Comece criando a primeira pendência da {tipoNomeExibicao}.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendencias.map((pendencia) => {
                const status = getStatus(pendencia);
                const StatusIcon = status.icon;
                const atrasada = isAtrasada(pendencia);

                return (
                  <div key={pendencia.id} className="border border-gray-200 rounded-xl p-4 md:p-5 hover:shadow-md transition-shadow bg-white">
                    <div className="flex flex-col gap-3 md:flex-row md:justify-between md:items-start mb-4">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h3 className="font-semibold text-lg text-gray-900 leading-tight">{pendencia.item}</h3>
                        <Badge
                          className={`${status.bg} ${status.color} ${status.border} border font-medium`}
                        >
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {status.text}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-2 md:justify-end">
                        {!isUsuarioExterno && isAtrasada(pendencia) && <Button
                          className="bg-red-50"
                          variant="outline"
                          size="sm"
                          onClick={() => handleIndeferirPendencia(pendencia)}
                          disabled={isLoadingAction || !isAtrasada(pendencia) || readOnly}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Indeferir
                        </Button>}

                        {userRole == "2" && pendencia.status > 1 && <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleFinalizarPendencia(pendencia)}
                          disabled={isLoadingAction || pendencia.status != 2 || readOnly}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Finalizar
                        </Button>}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleResolverPendencia(pendencia)}
                          disabled={pendencia.status != 1 || isAtrasada(pendencia) || readOnly}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Resolver
                        </Button>

                        {!isUsuarioExterno && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditarPendencia(pendencia)}
                            disabled={isLoadingAction || readOnly}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        )}
                        {!isUsuarioExterno && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDeletarPendencia(pendencia)}
                            disabled={isLoadingAction || readOnly}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="rounded-lg border border-gray-100 bg-gray-50/50 p-3">
                        <Label className="text-sm font-medium text-gray-700">Justificativa</Label>
                        <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{pendencia.justificativa}</p>
                      </div>

                      {pendencia?.retorno && (
                        <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                          <Label className="text-sm font-medium text-red-700">Justificativa do indeferimento da tentativa de resolução</Label>
                          <p className="text-sm text-red-700 mt-1 whitespace-pre-wrap">{pendencia.retorno}</p>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-sm font-medium text-gray-700">Data Limite</Label>
                          <p className="text-sm text-gray-600 mt-1">
                            {formatarData(pendencia.data_limite)}
                            {atrasada && !pendencia.resolvido && (
                              <span className="text-red-500 text-xs ml-2">(Atrasada)</span>
                            )}
                          </p>
                        </div>
                        <div>
                          <Label className="text-sm font-medium text-gray-700">Criação</Label>
                          <p className="text-sm text-gray-600 mt-1">
                            {formatarData(pendencia.data_criacao)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {pendencia.data_entrega && (
                      <div className="mt-4">
                        <Label className="text-sm font-medium text-gray-700">Data de Entrega</Label>
                        <p className="text-sm text-gray-600">
                          {formatarData(pendencia.data_entrega)}
                        </p>
                      </div>
                    )}

                    {pendencia.anexo && (
                      <div className="flex items-center gap-2 mt-3">
                        <Label className="text-sm font-medium text-gray-700">Anexo</Label>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleDownload(pendencia.anexo, pendencia.item || "anexo")}
                          className="h-auto p-1"
                        >
                          <FileIcon className="h-4 w-4 mr-1" />
                          <Download className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <ModalPendencia
        isOpen={modalPendenciaOpen}
        onClose={() => setModalPendenciaOpen(false)}
        onConfirm={handleCriarPendencia}
        isLoading={isLoadingAction}
        pendenciaExistente={pendenciaSelecionada}
      />

      <ModalResolucao
        isOpen={modalResolucaoOpen}
        onClose={() => setModalResolucaoOpen(false)}
        onConfirm={handleResolverConfirm}
        isLoading={isLoadingAction}
        pendencia={pendenciaSelecionada}
      />

      <ModalFinalizarPendencia
        isOpen={modalFinalizarPendenciaOpen}
        onClose={() => setModalFinalizarPendenciaOpen(false)}
        onConfirm={handleFinalizarPendenciaConfirm}
        isLoading={isLoadingAction}
        pendencia={pendenciaSelecionada}
      />
      <ModalIndeferirPendencia
        isOpen={modalIndeferirPendenciaOpen}
        onClose={() => setModalIndeferirPendenciaOpen(false)}
        onConfirm={handleIndeferirPendenciaConfirm}
        isLoading={isLoadingAction}
        pendencia={pendenciaSelecionada}
      />

      <ConfirmModal
        isOpen={modalConfirmOpen}
        onClose={() => {
          setModalConfirmOpen(false);
          setPendenciaParaDeletar(null);
        }}
        onConfirm={handleConfirmarDeletar}
        title="Confirmar Exclusão"
        message={`Tem certeza que deseja excluir a pendência "${pendenciaParaDeletar?.item}"?`}
        type="warning"
        confirmText="Excluir"
        cancelText="Cancelar"
        variant="destructive"
        isLoading={isLoadingAction}
      />
    </>
  );
}