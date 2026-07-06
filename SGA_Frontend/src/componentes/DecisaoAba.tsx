"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/services/Api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  RefreshCw,
  TriangleAlert,
  ArrowLeftRight,
  Loader2,
  Upload,
  Download,
  CheckCircle,
  XCircle,
  Clock,
  User,
  AlertTriangle,
  FileText,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "react-toastify";
import { ConfirmModal } from "@/componentes/ConfirmModal";
import { formatarData } from "@/utils/dateUtils";
import { downloadArquivoFromBackend } from "@/utils/getImageFromS3";
import { AuthService } from "@/services/AuthService";

interface DecisaoAbaProps {
  processoId: string;
  tipo: "licenciamento";
  idSolicitacao?: string;
  isIndeferido?: boolean;
  readOnly?: boolean;
  userRole?: number;
}

interface IDecisao {
  id: number;
  data_decisao: string;
  aprovado: boolean;
  justificativa: string;
  licenciamento?: number;
  autor: number;
}

const TIPOS_PROCESSO = {
  licenciamento: "1"
} as const;

function formatarMoeda(valor: string | null | undefined) {
  if (!valor) return "R$ 0,00";
  const num = parseFloat(valor);
  if (isNaN(num)) return valor;
  return num.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function InputArquivo({
  label,
  accept,
  onChange,
  arquivo,
}: {
  label: string;
  accept?: string;
  onChange: (f: File | null) => void;
  arquivo: File | null;
}) {
  const ref = useState<HTMLInputElement | null>(null);
  const inputRef = { current: null as HTMLInputElement | null };
  return (
    <div className="space-y-1">
      <p className="text-sm font-medium text-gray-700">{label}</p>
      <div
        className="flex items-center gap-3 border-2 border-dashed border-gray-300 rounded-lg px-4 py-3 cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors"
        onClick={() => inputRef.current?.click()}
      >
        <Upload className="h-4 w-4 text-gray-400 shrink-0" />
        <span className="text-sm text-gray-500 truncate">
          {arquivo ? arquivo.name : "Clique para selecionar um arquivo"}
        </span>
        {arquivo && (
          <button
            type="button"
            className="ml-auto text-xs text-red-500 hover:underline shrink-0"
            onClick={(e) => {
              e.stopPropagation();
              onChange(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
          >
            Remover
          </button>
        )}
      </div>
      <input
        ref={(el) => { inputRef.current = el; }}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
      />
    </div>
  );
}

function aplicarMascaraCPF(value: string): string {
  return value
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function aplicarMascaraCNPJ(value: string): string {
  return value
    .replace(/\D/g, "")
    .slice(0, 14)
    .replace(/(\d{2})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}

function aplicarMascaraTelefone(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 10)
    return digits.replace(/(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3").trim();
  return digits.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3").trim();
}

function aplicarMascaraCEP(value: string): string {
  return value.replace(/\D/g, "").slice(0, 8).replace(/(\d{5})(\d{1,3})$/, "$1-$2");
}

function soDigitos(value: string): string {
  return value.replace(/\D/g, "");
}

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

function BotaoDownloadAnexo({
  anexo,
  label,
}: {
  anexo: { id: number; nome: string; reference_id: string } | null;
  label: string;
}) {
  const [baixando, setBaixando] = useState(false);
  if (!anexo) return null;

  const handleDownload = async () => {
    setBaixando(true);
    await downloadArquivoFromBackend(anexo, anexo.nome || label, API_BASE);
    setBaixando(false);
  };

  return (
    <Button
      size="sm"
      variant="outline"
      className="border-gray-300 text-gray-700 hover:bg-gray-50 gap-1.5"
      onClick={handleDownload}
      disabled={baixando}
    >
      {baixando
        ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
        : <Download className="h-3.5 w-3.5" />}
      {label}
    </Button>
  );
}

function BadgeTransferencia({ aprovado }: { aprovado: boolean | null }) {
  if (aprovado === null)
    return (
      <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200" variant="outline">
        <Clock className="h-3 w-3 mr-1" /> Pendente
      </Badge>
    );
  if (aprovado)
    return (
      <Badge className="bg-green-100 text-green-800 border-green-200" variant="outline">
        <CheckCircle className="h-3 w-3 mr-1" /> Aprovada
      </Badge>
    );
  return (
    <Badge className="bg-red-100 text-red-800 border-red-200" variant="outline">
      <XCircle className="h-3 w-3 mr-1" /> Reprovada
    </Badge>
  );
}

const textosAprovado = {
  licenciamento:   { deferido: "Licenciamento Deferido",           indeferido: "Licenciamento Indeferido" }
};

export default function DecisaoAba({
  processoId,
  tipo,
  idSolicitacao,
  isIndeferido,
  readOnly = false,
  userRole: userRoleProp,
}: DecisaoAbaProps) {
  const router = useRouter();
  const tipoCodigo = TIPOS_PROCESSO[tipo];

  const [isTecnico, setIsTecnico] = useState<boolean>(
    userRoleProp !== undefined ? userRoleProp === 2 : false
  );

  useEffect(() => {
    if (userRoleProp !== undefined) {
      setIsTecnico(userRoleProp === 2);
      return;
    }
    const authService = new AuthService();
    authService.getMe().then((me) => {

      if (me?.role?.id !== undefined) {
        setIsTecnico(Number(me.role.id) === 2);
      }
    });
  }, [userRoleProp]);

  const [decisao, setDecisao]           = useState<IDecisao | null>(null);
  const [loading, setLoading]           = useState(true);
  const [podeRenovar, setPodeRenovar]   = useState(false);
  const [modalReabrirOpen, setModalReabrirOpen]         = useState(false);
  const [reabrirLoading, setReabrirLoading]             = useState(false);
  const [reabrirOpcao, setReabrirOpcao]                 = useState<1 | 2 | 3 | null>(null);
  const [justificativaReabrir, setJustificativaReabrir] = useState("");
  const [confirmReabrirOpen, setConfirmReabrirOpen]     = useState(false);

  useEffect(() => {
    fetchDecisao();
    fetchPodeRenovar();
  }, [processoId, tipo, idSolicitacao]);

  const fetchDecisao = async () => {
    try {
      setLoading(true);
      const response = await api.get<any>("api/fluxo/decisao/get_decisao/", {
        params: { id: processoId, tipo: tipoCodigo },
      });
      setDecisao(response.data?.Decisao ?? null);
    } catch {
      setDecisao(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchPodeRenovar = async () => {
    try {
      const response = await api.get<any>(`api/fluxo/solicitacao/${idSolicitacao}/pode_renovar/`);
      setPodeRenovar(response.data?.pode_renovar ?? false);
    } catch {
      setPodeRenovar(false);
    }
  };

  const handleReabrir = async () => {
    if (!decisao || reabrirOpcao === null) return;
    if (reabrirOpcao === 3 && !justificativaReabrir.trim()) {
      toast.error("Justificativa é obrigatória para indeferir.");
      return;
    }
    try {
      setReabrirLoading(true);
      const payload: { id: number; decisao: number; justificativa?: string } = { id: decisao.id, decisao: reabrirOpcao };
      if (reabrirOpcao === 3) payload.justificativa = justificativaReabrir.trim();
      await api.post("api/fluxo/decisao/reabrir/", payload);
      toast.success("Decisão alterada com sucesso.");
      closeModalReabrir();
      await fetchDecisao();
      if (idSolicitacao) await fetchPodeRenovar();
      router.refresh();
    } catch (error: any) {
      toast.error(error.response?.data?.detail || error.response?.data?.mensagem || "Erro ao alterar decisão.");
    } finally {
      setReabrirLoading(false);
      window.location.reload();
    }
  };

  const closeModalReabrir = () => {
    setModalReabrirOpen(false);
    setConfirmReabrirOpen(false);
    setReabrirOpcao(null);
    setJustificativaReabrir("");
  };

  const opcoesReabrir = decisao
    ? decisao.aprovado
      ? [
          { valor: 1 as const, label: "Devolver Processo para Análise",      desc: "Deferido → Em análise" },
          { valor: 3 as const, label: "Alterar Decisão para Indeferido",     desc: "Deferido → Indeferido" },
        ]
      : [{ valor: 2 as const, label: "Devolver Processo para Em Análise",   desc: "Indeferido → Em análise" }]
    : [];

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Decisão do Processo</CardTitle>
          <CardDescription>Carregando...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/4" />
            <div className="h-32 bg-gray-200 rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!decisao) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Decisão do Processo</CardTitle>
          <CardDescription>Nenhuma decisão registrada</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">Aguardando decisão do processo...</div>
        </CardContent>
      </Card>
    );
  }

  const textos = textosAprovado[tipo];

  return (
    <div className="space-y-6">

      <Card>
        <CardHeader>
          <CardTitle>Status da Decisão</CardTitle>
        </CardHeader>
        <CardContent>
          <div className={`p-4 rounded-lg border ${decisao.aprovado ? "bg-green-50 border-green-200 text-green-800" : "bg-red-50 border-red-200 text-red-800"}`}>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-lg">
                {decisao.aprovado ? textos.deferido : textos.indeferido}
              </span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${decisao.aprovado ? "bg-green-200 text-green-800" : "bg-red-200 text-red-800"}`}>
                {decisao.aprovado ? "Deferido" : "Indeferido"}
              </span>
            </div>
            <div className="mt-3">
              <p className="text-sm"><strong>Data da decisão:</strong> {decisao.data_decisao}</p>
            </div>
          </div>

          {isTecnico && (
            <div className="flex pt-3 w-full">
              <Button
                variant="default"
                size="sm"
                className="shrink-0 bg-yellow-500 hover:bg-orange-600 text-white"
                onClick={() => setModalReabrirOpen(true)}
                disabled={readOnly}
              >
                <TriangleAlert className="h-4 w-4 mr-2" />
                Mudar Decisão
              </Button>
            </div>
          )}

          <Dialog open={modalReabrirOpen} onOpenChange={(open) => !open && closeModalReabrir()}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Mudar Decisão</DialogTitle>
                <DialogDescription>Selecione a opção desejada para alterar este processo.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <div className="space-y-2">
                  {opcoesReabrir.map((op) => (
                    <Button
                      key={op.valor}
                      variant={reabrirOpcao === op.valor ? "default" : "outline"}
                      className="w-full justify-start h-auto py-3"
                      onClick={() => setReabrirOpcao(op.valor)}
                      disabled={reabrirLoading}
                    >
                      <div className="text-left">
                        <div className="font-medium">{op.label}</div>
                        <div className="text-xs opacity-80">{op.desc}</div>
                      </div>
                    </Button>
                  ))}
                </div>
                {reabrirOpcao === 3 && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-orange-800">Justificativa *</label>
                    <textarea
                      placeholder="Descreva os motivos para o indeferimento..."
                      value={justificativaReabrir}
                      onChange={(e) => setJustificativaReabrir(e.target.value)}
                      disabled={reabrirLoading}
                      className="min-h-[100px] w-full rounded-md border px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={closeModalReabrir} disabled={reabrirLoading}>Cancelar</Button>
                <Button
                  onClick={() => setConfirmReabrirOpen(true)}
                  disabled={reabrirLoading || reabrirOpcao === null || (reabrirOpcao === 3 && !justificativaReabrir.trim())}
                >
                  Confirmar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <ConfirmModal
            isOpen={confirmReabrirOpen}
            onClose={() => setConfirmReabrirOpen(false)}
            onConfirm={handleReabrir}
            title="Confirmar alteração"
            message="Tem certeza que deseja alterar esta decisão? Esta ação irá gerar outro número de ato."
            type="warning"
            confirmText="Sim, confirmar"
            cancelText="Cancelar"
            isLoading={reabrirLoading}
          />
        </CardContent>
      </Card>

      {decisao.justificativa && (
        <Card>
          <CardHeader><CardTitle>Justificativa da Decisão</CardTitle></CardHeader>
          <CardContent>
            <div className="p-4 bg-gray-50 rounded-lg border">
              <p className="whitespace-pre-wrap">{decisao.justificativa}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {podeRenovar && (
        <Card className="border-blue-200 bg-blue-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-900">
              <RefreshCw className="h-5 w-5" />
              Renovação Disponível
            </CardTitle>
            <CardDescription className="text-blue-700">
              Esta decisão pode ser renovada. Clique no botão abaixo para iniciar o processo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white"
              onClick={() => router.push(`/solicitacao/nova?renovacao=true&solicitacao_anterior=${idSolicitacao}`)}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Renovar Decisão
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}