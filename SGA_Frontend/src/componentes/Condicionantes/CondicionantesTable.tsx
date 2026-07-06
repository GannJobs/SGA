"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Trash2,
  Calendar,
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { ITipologia } from "@/services/CondicionanteService";
import { ConfirmModal } from "@/componentes/ConfirmModal";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  relatorioCondicionanteService,
  IDilacaoRelatorio,
} from "./services/RelatorioCondicionanteService";

interface CondicionantesTableProps {
  condicionantes: any[];
  tipologias: ITipologia[];
  deletingId: number | null;
  onDesvincular: (id: number) => void;
  getTipologiaNome: (tipologiaId: number) => string;
  statusProcesso?: string;
  tipo?: number;
  onAbrirRelatorios?: (condicionanteId: number, condicionanteTitulo: string) => void;
  readOnly?: boolean;
  userRole?: string;
}

export function CondicionantesTable({
  condicionantes,
  deletingId,
  onDesvincular,
  getTipologiaNome,
  statusProcesso,
  onAbrirRelatorios,
  readOnly = false,
  userRole,
}: CondicionantesTableProps) {
  const roleStr = String(userRole ?? "");
  const isTecnico = roleStr === "2";

  const [modalConfirmOpen, setModalConfirmOpen] = useState(false);
  const [condicionanteParaDesvincular, setCondicionanteParaDesvincular] = useState<number | null>(null);

  const [dilacoes, setDilacoes] = useState<Map<number, IDilacaoRelatorio | null>>(new Map());

  const [solicitandoCondId, setSolicitandoCondId] = useState<number | null>(null);
  const [dilacaoDias, setDilacaoDias] = useState<string>("");
  const [dilacaoJustificativa, setDilacaoJustificativa] = useState("");
  const [enviandoDilacao, setEnviandoDilacao] = useState(false);

  const [avaliandoDilacao, setAvaliandoDilacao] = useState<IDilacaoRelatorio | null>(null);
  const [dilacaoAprovada, setDilacaoAprovada] = useState<boolean | null>(null);
  const [dilacaoDiasAjustados, setDilacaoDiasAjustados] = useState<string>("");
  const [dilacaoRetornoTecnico, setDilacaoRetornoTecnico] = useState("");
  const [avaliandoDilacaoLoading, setAvaliandoDilacaoLoading] = useState(false);

  const [detalhesDilacao, setDetalhesDilacao] = useState<IDilacaoRelatorio | null>(null);

  const [cancelandoDilacaoId, setCancelandoDilacaoId] = useState<number | null>(null);
  const [cancelandoCondId, setCancelandoCondId] = useState<number | null>(null);

  const isDeferido = !!statusProcesso &&
    statusProcesso
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .includes("deferid");

  useEffect(() => {
    if (!isDeferido) return;
    let cancelado = false;
    const carregar = async () => {
      const novoMapa = new Map<number, IDilacaoRelatorio | null>();
      await Promise.all(
        condicionantes.map(async (c: any) => {
          const d = await relatorioCondicionanteService.carregarDilacao(c.id);
          novoMapa.set(c.id, d);
        })
      );
      if (!cancelado) setDilacoes(novoMapa);
    };
    if (condicionantes.length > 0) carregar();
    return () => {
      cancelado = true;
    };
  }, [condicionantes, isDeferido]);

  const handleDesvincularClick = (id: number) => {
    if (readOnly) return;
    setCondicionanteParaDesvincular(id);
    setModalConfirmOpen(true);
  };

  const handleConfirmarDesvincular = () => {
    if (condicionanteParaDesvincular !== null) {
      onDesvincular(condicionanteParaDesvincular);
      setCondicionanteParaDesvincular(null);
    }
  };

  const handleAbrirSolicitar = (condId: number) => {
    setSolicitandoCondId(condId);
    setDilacaoDias("");
    setDilacaoJustificativa("");
  };

  const handleConfirmarSolicitar = async () => {
    if (!solicitandoCondId) return;
    const diasNum = parseInt(dilacaoDias);
    if (!diasNum || diasNum <= 0) {
      alert("Informe uma quantidade de dias válida (maior que zero)");
      return;
    }
    if (!dilacaoJustificativa.trim()) {
      alert("A justificativa é obrigatória");
      return;
    }

    setEnviandoDilacao(true);
    try {
      const nova = await relatorioCondicionanteService.solicitarDilacao({
        condicionante_processo: solicitandoCondId,
        dias: diasNum,
        justificativa: dilacaoJustificativa,
      });
      if (nova) {
        const novoMapa = new Map(dilacoes);
        novoMapa.set(solicitandoCondId, nova);
        setDilacoes(novoMapa);
        setSolicitandoCondId(null);
        setDilacaoDias("");
        setDilacaoJustificativa("");
      }
    } finally {
      setEnviandoDilacao(false);
    }
  };

  const handleAbrirAvaliar = (dilacao: IDilacaoRelatorio) => {
    setAvaliandoDilacao(dilacao);
    setDilacaoAprovada(null);
    setDilacaoDiasAjustados(String(dilacao.dias));
    setDilacaoRetornoTecnico("");
  };

  const handleConfirmarAvaliar = async () => {
    if (!avaliandoDilacao) return;
    if (dilacaoAprovada === null) {
      alert("Selecione uma decisão");
      return;
    }
    if (dilacaoAprovada === false && !dilacaoRetornoTecnico.trim()) {
      alert("O retorno técnico é obrigatório para reprovar");
      return;
    }
    let diasAjustadosNum: number | undefined;
    if (dilacaoAprovada === true) {
      diasAjustadosNum = parseInt(dilacaoDiasAjustados);
      if (!diasAjustadosNum || diasAjustadosNum <= 0) {
        alert("Informe uma quantidade de dias válida");
        return;
      }
    }

    setAvaliandoDilacaoLoading(true);
    try {
      const atualizada = await relatorioCondicionanteService.avaliarDilacao({
        dilacao_id: avaliandoDilacao.id,
        aprovado: dilacaoAprovada,
        retorno_tecnico: dilacaoRetornoTecnico,
        dias: diasAjustadosNum,
      });
      if (atualizada) {
        const condId = avaliandoDilacao.relatorio;
        const novoMapa = new Map(dilacoes);
        novoMapa.set(condId, atualizada);
        setDilacoes(novoMapa);
        setAvaliandoDilacao(null);
      }
    } finally {
      setAvaliandoDilacaoLoading(false);
    }
  };

  const handleAbrirCancelar = (condId: number, dilacaoId: number) => {
    setCancelandoCondId(condId);
    setCancelandoDilacaoId(dilacaoId);
  };

  const handleConfirmarCancelar = async () => {
    if (!cancelandoDilacaoId || !cancelandoCondId) return;
    const ok = await relatorioCondicionanteService.cancelarDilacao(cancelandoDilacaoId);
    if (ok) {
      const novoMapa = new Map(dilacoes);
      novoMapa.set(cancelandoCondId, null);
      setDilacoes(novoMapa);
    }
    setCancelandoDilacaoId(null);
    setCancelandoCondId(null);
  };

  const renderDilacaoCell = (condId: number) => {
    if (!isDeferido) return null;

    const dilacao = dilacoes.get(condId);

    if (!dilacao) {
      return (
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleAbrirSolicitar(condId)}
          title="Solicitar dilação de prazo"
        >
          <Clock className="h-4 w-4 text-amber-500" />
        </Button>
      );
    }

    if (dilacao.aprovado === null) {
      return (
        <div className="flex items-center gap-1">
          <Badge
            variant="secondary"
            className="bg-yellow-100 text-yellow-800 cursor-pointer"
            onClick={() => setDetalhesDilacao(dilacao)}
            title="Ver detalhes"
          >
            <Clock className="h-3 w-3 mr-1" />
            Pendente ({dilacao.dias}d)
          </Badge>
          {isTecnico && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleAbrirAvaliar(dilacao)}
              title="Avaliar dilação"
            >
              Avaliar
            </Button>
          )}
          {!isTecnico && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleAbrirCancelar(condId, dilacao.id)}
              title="Cancelar pedido"
            >
              <Trash2 className="h-4 w-4 text-red-500" />
            </Button>
          )}
        </div>
      );
    }

    if (dilacao.aprovado === true) {
      return (
        <Badge
          className="bg-green-100 text-green-800 cursor-pointer"
          onClick={() => setDetalhesDilacao(dilacao)}
          title="Ver detalhes"
        >
          <CheckCircle className="h-3 w-3 mr-1" />
          Aprovada ({dilacao.dias}d)
        </Badge>
      );
    }
    return (
      <Badge
        variant="destructive"
        className="bg-red-100 text-red-800 cursor-pointer"
        onClick={() => setDetalhesDilacao(dilacao)}
        title="Ver detalhes"
      >
        <XCircle className="h-3 w-3 mr-1" />
        Reprovada
      </Badge>
    );
  };

  if (condicionantes.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500 border rounded-lg">
        <p className="font-medium">Nenhuma condicionante corresponde aos filtros.</p>
        <p className="text-sm">Tente ajustar os filtros de pesquisa.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th scope="col" className="px-4 py-3.5 text-left text-sm font-semibold text-gray-700">Código</th>
            <th scope="col" className="px-4 py-3.5 text-left text-sm font-semibold text-gray-700">Título</th>
            <th scope="col" className="px-4 py-3.5 text-left text-sm font-semibold text-gray-700">Descrição</th>
            <th scope="col" className="px-4 py-3.5 text-left text-sm font-semibold text-gray-700">Tipologia</th>
            <th scope="col" className="px-4 py-3.5 text-left text-sm font-semibold text-gray-700">Prazo</th>
            {isDeferido && (
              <th scope="col" className="px-4 py-3.5 text-left text-sm font-semibold text-gray-700">Dilação</th>
            )}
            <th scope="col" className="px-4 py-3.5 text-left text-sm font-semibold text-gray-700">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white">
          {condicionantes.map((condicionante) => (
            <tr key={condicionante.id} className="hover:bg-gray-50">
              <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-gray-800">
                {condicionante.id}
              </td>
              <td className="px-4 py-4 text-sm font-medium text-gray-900">
                {condicionante.condicionante?.titulo || "-"}
              </td>
              <td className="px-4 py-4 text-sm text-gray-600">
                {condicionante.condicionante?.descricao || "-"}
              </td>
              <td className="whitespace-nowrap px-4 py-4">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  {getTipologiaNome(condicionante.condicionante?.tipologia || 0)}
                </span>
              </td>
              <td className="whitespace-nowrap px-4 py-4">
                {condicionante.prazo ? (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Calendar className="h-4 w-4 text-gray-500" />
                    <span>{condicionante.prazo} dias</span>
                  </div>
                ) : (
                  "-"
                )}
              </td>
              {isDeferido && (
                <td className="whitespace-nowrap px-4 py-4">
                  {renderDilacaoCell(condicionante.id)}
                </td>
              )}
              <td className="whitespace-nowrap px-4 py-4">
                <div className="flex items-center gap-2">
                  {isDeferido && onAbrirRelatorios && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onAbrirRelatorios(
                        condicionante.id,
                        condicionante.condicionante?.titulo || `Condicionante ${condicionante.id}`
                      )}
                      disabled={deletingId === condicionante.id}
                      title="Gerenciar Relatórios"
                    >
                      <FileText className="h-4 w-4 text-blue-500" />
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDesvincularClick(condicionante.id)}
                    disabled={deletingId === condicionante.id || readOnly}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ConfirmModal
        isOpen={modalConfirmOpen}
        onClose={() => {
          setModalConfirmOpen(false);
          setCondicionanteParaDesvincular(null);
        }}
        onConfirm={handleConfirmarDesvincular}
        title="Confirmar Desvinculação"
        message="Tem certeza que deseja desvincular esta condicionante?"
        type="warning"
        confirmText="Desvincular"
        cancelText="Cancelar"
        variant="destructive"
      />

      <Dialog
        open={solicitandoCondId !== null}
        onOpenChange={() => !enviandoDilacao && setSolicitandoCondId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Solicitar Dilação de Prazo</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-amber-50 border border-amber-200 rounded p-3 flex gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-amber-800">
                <strong>Atenção:</strong> só é permitido <strong>um</strong> pedido de dilação por condicionante. Escolha o prazo com cuidado, pois após o envio o ajuste só pode ocorrer no momento da aprovação pelo técnico.
              </p>
            </div>

            <div>
              <Label htmlFor="dilacao-dias">Dias solicitados *</Label>
              <Input
                id="dilacao-dias"
                type="number"
                min={1}
                value={dilacaoDias}
                onChange={(e) => setDilacaoDias(e.target.value)}
                placeholder="Ex: 30"
              />
            </div>

            <div>
              <Label htmlFor="dilacao-justificativa">Justificativa *</Label>
              <Textarea
                id="dilacao-justificativa"
                value={dilacaoJustificativa}
                onChange={(e) => setDilacaoJustificativa(e.target.value)}
                placeholder="Explique o motivo do pedido de dilação..."
                rows={4}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setSolicitandoCondId(null)}
                disabled={enviandoDilacao}
              >
                Cancelar
              </Button>
              <Button onClick={handleConfirmarSolicitar} disabled={enviandoDilacao}>
                {enviandoDilacao ? "Enviando..." : "Enviar Pedido"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={avaliandoDilacao !== null}
        onOpenChange={() => !avaliandoDilacaoLoading && setAvaliandoDilacao(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Avaliar Pedido de Dilação</DialogTitle>
          </DialogHeader>
          {avaliandoDilacao && (
            <div className="space-y-4">
              <div className="bg-gray-50 rounded p-3 text-sm space-y-1">
                <p>
                  <strong>Dias solicitados:</strong> {avaliandoDilacao.dias}
                </p>
                <p>
                  <strong>Justificativa:</strong> {avaliandoDilacao.justificativa}
                </p>
              </div>

              <div>
                <Label>Decisão *</Label>
                <div className="flex gap-4 mt-2">
                  <Button
                    type="button"
                    variant={dilacaoAprovada === true ? "default" : "outline"}
                    onClick={() => setDilacaoAprovada(true)}
                    className="flex-1"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Aprovar
                  </Button>
                  <Button
                    type="button"
                    variant={dilacaoAprovada === false ? "destructive" : "outline"}
                    onClick={() => setDilacaoAprovada(false)}
                    className="flex-1"
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Reprovar
                  </Button>
                </div>
              </div>

              {dilacaoAprovada === true && (
                <div>
                  <Label htmlFor="dilacao-dias-ajustados">
                    Dias concedidos (você pode ajustar) *
                  </Label>
                  <Input
                    id="dilacao-dias-ajustados"
                    type="number"
                    min={1}
                    value={dilacaoDiasAjustados}
                    onChange={(e) => setDilacaoDiasAjustados(e.target.value)}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    O prazo limite da condicionante será atualizado para hoje + dias concedidos.
                  </p>
                </div>
              )}

              <div>
                <Label htmlFor="dilacao-retorno">
                  Retorno técnico {dilacaoAprovada === false ? "*" : "(opcional)"}
                </Label>
                <Textarea
                  id="dilacao-retorno"
                  value={dilacaoRetornoTecnico}
                  onChange={(e) => setDilacaoRetornoTecnico(e.target.value)}
                  placeholder={
                    dilacaoAprovada === false
                      ? "Descreva o motivo da reprovação..."
                      : "Observações sobre a aprovação (opcional)"
                  }
                  rows={4}
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setAvaliandoDilacao(null)}
                  disabled={avaliandoDilacaoLoading}
                >
                  Cancelar
                </Button>
                <Button onClick={handleConfirmarAvaliar} disabled={avaliandoDilacaoLoading}>
                  {avaliandoDilacaoLoading ? "Enviando..." : "Confirmar"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={detalhesDilacao !== null}
        onOpenChange={() => setDetalhesDilacao(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Detalhes da Dilação</DialogTitle>
          </DialogHeader>
          {detalhesDilacao && (
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-semibold text-gray-700">Status</p>
                <p>
                  {detalhesDilacao.aprovado === null
                    ? "Aguardando avaliação"
                    : detalhesDilacao.aprovado
                    ? "Aprovada"
                    : "Reprovada"}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-700">Dias</p>
                <p>{detalhesDilacao.dias}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-700">Justificativa</p>
                <p className="text-gray-700">{detalhesDilacao.justificativa}</p>
              </div>
              {detalhesDilacao.retorno_tecnico && (
                <div>
                  <p className="text-xs font-semibold text-gray-700">Retorno do técnico</p>
                  <p className="text-gray-700">{detalhesDilacao.retorno_tecnico}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmModal
        isOpen={cancelandoDilacaoId !== null}
        onClose={() => {
          setCancelandoDilacaoId(null);
          setCancelandoCondId(null);
        }}
        onConfirm={handleConfirmarCancelar}
        title="Cancelar Pedido de Dilação"
        message="Deseja realmente cancelar este pedido? Após o cancelamento será possível enviar um novo pedido."
        type="warning"
        confirmText="Cancelar Pedido"
        cancelText="Voltar"
        variant="destructive"
      />
    </div>
  );
}