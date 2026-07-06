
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
import {
  CheckCircle,
  XCircle,
  Clock,
  FileIcon,
  Download,
  Plus,
  Edit,
  Trash2,
  CalendarIcon,
  Check,
  X,
  Loader2
} from "lucide-react";
import {
  PendenciaService,
  IPendencia,
  IPendenciaCreate,
  IPendenciaUpdate,
  IPendenciaFinalizar
} from "@/services/PendenciasService";
import { toast } from "react-toastify";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { ConfirmModal } from "@/componentes/ConfirmModal";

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
      setDataLimite(pendenciaExistente.data_limite ? new Date(pendenciaExistente.data_limite) : undefined);
    } else {
      setItem("");
      setJustificativa("");
      setDataLimite(undefined);
    }
  }, [pendenciaExistente, isOpen]);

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
    } else if (dataLimite < new Date()) {
      newErrors.dataLimite = "Data limite não pode ser no passado";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleConfirm = async () => {
    if (!validateForm() || !dataLimite) return;

    try {
      const pendenciaData: IPendenciaCreate = {
        licenciamento_id: parseInt(pendenciaExistente?.licenciamento.toString() || "0"),
        item: item.trim(),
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
  pendencia: IPendencia | null;
}

function ModalResolucao({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
  pendencia
}: ModalResolucaoProps) {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [mostrarUpload, setMostrarUpload] = useState(false);

  const handleConfirm = async (resolvido: boolean) => {
    try {
      await onConfirm(resolvido, resolvido ? arquivo || undefined : undefined);
      setArquivo(null);
      setMostrarUpload(false);
      onClose();
    } catch (error) {

    }
  };

  const handleClose = () => {
    setArquivo(null);
    setMostrarUpload(false);
    onClose();
  };

  if (!pendencia) return null;

  const dataLimite = new Date(pendencia.data_limite);
  const hoje = new Date();
  const dataExpirada = hoje > dataLimite;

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

          <div>
            <Label className="font-semibold">Data Limite:</Label>
            <p className="text-sm text-gray-600 mt-1">
              {format(new Date(pendencia.data_limite), "PPP", { locale: ptBR })}
              {dataExpirada && <span className="text-red-500 ml-2">(Expirada)</span>}
            </p>
          </div>

          {!dataExpirada && (
            <div>
              <Label className="font-semibold">Anexo para resolução (opcional):</Label>
              <div className="mt-2 space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setMostrarUpload(!mostrarUpload)}
                >
                  {arquivo ? "Arquivo selecionado" : "Adicionar arquivo"}
                </Button>

                {mostrarUpload && (
                  <div className="border rounded-md p-3">
                    <Input
                      type="file"
                      onChange={(e) => setArquivo(e.target.files?.[0] || null)}
                      className="text-sm"
                    />
                    {arquivo && (
                      <p className="text-xs text-green-600 mt-1">
                        Arquivo selecionado: {arquivo.name}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            onClick={() => handleConfirm(true)}
            disabled={isLoading || (dataExpirada && arquivo !== null)}
            className="flex-1"
            title={dataExpirada ? "Data limite expirada - não é possível enviar arquivos" : ""}
          >
            <Check className="h-4 w-4 mr-2" />
            Marcar como Resolvida
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface PendenciasProps {
  licencaId: string;
}

export default function Pendencias({ licencaId }: PendenciasProps) {
  const [pendencias, setPendencias] = useState<IPendencia[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalPendenciaOpen, setModalPendenciaOpen] = useState(false);
  const [modalResolucaoOpen, setModalResolucaoOpen] = useState(false);
  const [pendenciaSelecionada, setPendenciaSelecionada] = useState<IPendencia | null>(null);
  const [isLoadingAction, setIsLoadingAction] = useState(false);
  const [modalConfirmOpen, setModalConfirmOpen] = useState(false);
  const [pendenciaParaDeletar, setPendenciaParaDeletar] = useState<IPendencia | null>(null);

  const pendenciaService = new PendenciaService();

  const loadPendencias = useCallback(async () => {
    if (!licencaId) return;

    setLoading(true);
    try {
      const data = await pendenciaService.getPendenciasByLicenciamento(licencaId);
      setPendencias(data);
    } catch (error) {
      console.error('Erro ao carregar pendências:', error);
    } finally {
      setLoading(false);
    }
  }, [licencaId]);

  useEffect(() => {
    loadPendencias();
  }, [loadPendencias]);

  const isAtrasada = (pendencia: IPendencia): boolean => {
    if (pendencia.resolvido) return false;
    if (!pendencia.data_limite) return false;

    const hoje = new Date();
    const dataLimite = new Date(pendencia.data_limite);
    return hoje > dataLimite;
  };

  const getStatus = (pendencia: IPendencia) => {
    if (pendencia.resolvido) {
      return { text: 'Resolvido', color: 'text-green-600', bg: 'bg-green-100', icon: CheckCircle };
    }
    if (isAtrasada(pendencia)) {
      return { text: 'Atrasada', color: 'text-red-600', bg: 'bg-red-100', icon: XCircle };
    }
    return { text: 'Pendente', color: 'text-yellow-600', bg: 'bg-yellow-100', icon: Clock };
  };

  const handleNovaPendencia = () => {
    setPendenciaSelecionada(null);
    setModalPendenciaOpen(true);
  };

  const handleEditarPendencia = (pendencia: IPendencia) => {
    setPendenciaSelecionada(pendencia);
    setModalPendenciaOpen(true);
  };

  const handleResolverPendencia = (pendencia: IPendencia) => {
    setPendenciaSelecionada(pendencia);
    setModalResolucaoOpen(true);
  };

  const handleDeletarPendencia = (pendencia: IPendencia) => {
    setPendenciaParaDeletar(pendencia);
    setModalConfirmOpen(true);
  };

  const handleConfirmarDeletar = async () => {
    if (!pendenciaParaDeletar) return;

    setIsLoadingAction(true);
    try {
      await pendenciaService.deletePendencia(pendenciaParaDeletar.id);
      toast.success("Pendência excluída com sucesso!");
      await loadPendencias();
      setPendenciaParaDeletar(null);
    } catch (error) {
      console.error('Erro ao excluir pendência:', error);
      toast.error("Erro ao excluir pendência. Tente novamente.");
    } finally {
      setIsLoadingAction(false);
    }
  };

  const handleCriarPendencia = async (pendenciaData: IPendenciaCreate) => {
    setIsLoadingAction(true);
    try {

      if (pendenciaSelecionada) {
        const updateData: IPendenciaUpdate = {
          item: pendenciaData.item,
          justificativa: pendenciaData.justificativa,
          data_limite: pendenciaData.data_limite
        };

        const resultado = await pendenciaService.updatePendencia(pendenciaSelecionada.id, updateData);

        if (resultado.status === 'pendencia_existente') {
          toast.warning("Já existe uma pendência com este item!");
        } else {
          toast.success("Pendência atualizada com sucesso!");
          await loadPendencias();
        }
      } else {

        const dataCorrigida = {
          ...pendenciaData,
          licenciamento_id: parseInt(licencaId)
        };

        const resultado = await pendenciaService.createPendencia(dataCorrigida);

        if (resultado.status === 'pendencia_existente') {
          toast.warning("Já existe uma pendência para este item!");
        } else {
          toast.success("Pendência criada com sucesso!");
          await loadPendencias();
        }
      }
    } catch (error) {
      console.error('Erro ao salvar pendência:', error);
    } finally {
      setIsLoadingAction(false);
    }
  };

  const handleResolverConfirm = async (resolvido: boolean, arquivo?: File) => {
    if (!pendenciaSelecionada) return;

    setIsLoadingAction(true);
    try {
      const finalizarData: IPendenciaFinalizar = {
        resolvido: resolvido,
        arquivo: arquivo
      };

      await pendenciaService.finalizarPendencia(pendenciaSelecionada.id, finalizarData);
      await loadPendencias();
    } catch (error) {
      console.error('Erro ao finalizar pendência:', error);
    } finally {
      setIsLoadingAction(false);
    }
  };

  const handleDownload = (anexoId: number, nomeArquivo: string) => {
    const arquivoUrl = `/api/anexos/${anexoId}/download/`;
    const link = document.createElement('a');
    link.href = arquivoUrl;
    link.download = nomeArquivo;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
              <div className="h-4 bg-gray-200 rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const pendenciasResolvidas = pendencias.filter(p => p.resolvido).length;
  const pendenciasAtrasadas = pendencias.filter(p => !p.resolvido && isAtrasada(p)).length;

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Controle de Pendências</CardTitle>
              <CardDescription>
                Gerencie as pendências do processo
                {pendencias.length > 0 && (
                  <span className={`ml-2 ${
                    pendenciasResolvidas === pendencias.length
                      ? 'text-green-600'
                      : 'text-yellow-600'
                  }`}>
                    {pendenciasResolvidas} de {pendencias.length} resolvidas
                  </span>
                )}
              </CardDescription>
            </div>
            <Button onClick={handleNovaPendencia}>
              <Plus className="h-4 w-4 mr-2" />
              Nova Pendência
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {pendencias.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-blue-600">{pendencias.length}</div>
                <div className="text-blue-700 text-sm">Total</div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-green-600">{pendenciasResolvidas}</div>
                <div className="text-green-700 text-sm">Resolvidas</div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-yellow-600">
                  {pendencias.length - pendenciasResolvidas - pendenciasAtrasadas}
                </div>
                <div className="text-yellow-700 text-sm">Pendentes</div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-red-600">{pendenciasAtrasadas}</div>
                <div className="text-red-700 text-sm">Atrasadas</div>
              </div>
            </div>
          )}

          {pendencias.length === 0 ? (
            <div className="text-center py-12 text-gray-500 border-2 border-dashed rounded-lg">
              <FileIcon className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <p className="font-medium text-lg mb-2">Nenhuma pendência encontrada</p>
              <p className="text-sm mb-4">Comece criando a primeira pendência do processo</p>
              <Button onClick={handleNovaPendencia}>
                <Plus className="h-4 w-4 mr-2" />
                Criar Primeira Pendência
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {pendencias.map((pendencia) => {
                const status = getStatus(pendencia);
                const StatusIcon = status.icon;
                const atrasada = isAtrasada(pendencia);

                return (
                  <div key={pendencia.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold text-lg">{pendencia.item}</h3>
                        <Badge variant={pendencia.resolvido ? "default" : atrasada ? "destructive" : "secondary"}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {status.text}
                        </Badge>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleResolverPendencia(pendencia)}
                          disabled={isLoadingAction}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Resolver
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditarPendencia(pendencia)}
                          disabled={isLoadingAction}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeletarPendencia(pendencia)}
                          disabled={isLoadingAction}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                      <div>
                        <Label className="text-sm font-medium">Justificativa:</Label>
                        <p className="text-sm text-gray-600 mt-1">{pendencia.justificativa}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-sm font-medium">Data Limite:</Label>
                          <p className="text-sm text-gray-600 mt-1">
                            {format(new Date(pendencia.data_limite), "dd/MM/yyyy")}
                            {atrasada && !pendencia.resolvido && (
                              <span className="text-red-500 text-xs ml-2">(Atrasada)</span>
                            )}
                          </p>
                        </div>
                        <div>
                          <Label className="text-sm font-medium">Criação:</Label>
                          <p className="text-sm text-gray-600 mt-1">
                            {format(new Date(pendencia.data_criacao), "dd/MM/yyyy")}
                          </p>
                        </div>
                      </div>
                    </div>

                    {pendencia.data_entrega && (
                      <div className="mb-2">
                        <Label className="text-sm font-medium">Data de Entrega:</Label>
                        <p className="text-sm text-gray-600">
                          {format(new Date(pendencia.data_entrega), "dd/MM/yyyy")}
                        </p>
                      </div>
                    )}

                    {pendencia.anexo && (
                      <div className="flex items-center gap-2">
                        <Label className="text-sm font-medium">Anexo:</Label>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDownload(pendencia.anexo!, `Anexo-${pendencia.id}`)}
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