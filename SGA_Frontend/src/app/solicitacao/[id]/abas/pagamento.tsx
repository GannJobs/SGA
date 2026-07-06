"use client";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, CreditCard, Loader2, Upload, Download, FileText, AlertTriangle, RefreshCw, Receipt, Edit2, Clock, Leaf, Info } from "lucide-react";
import { PagamentoService, IPagamentoTaxa } from "@/services/solicitacao/pagamento";
import { CompensacaoService } from "@/services/solicitacao/compensacao";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { downloadArquivoFromBackend } from "@/utils/getImageFromS3";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");



interface PagamentoProps {
  solicitacaoId: string;
  
  userRole: number;
  onAtualizado: () => void;
}



function formatarMoeda(valor: string | null | undefined) {
  if (!valor) return "—";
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
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-1 w-full max-w-full overflow-hidden">
      <p className="text-sm font-medium text-gray-700">{label}</p>
      <div
        className="flex items-center gap-3 border-2 border-dashed border-gray-300 rounded-lg px-4 py-3 cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors w-full overflow-hidden"
        onClick={() => inputRef.current?.click()}
      >
        <Upload className="h-4 w-4 text-gray-400 shrink-0" />

        <div className="flex-1 min-w-0 overflow-hidden">
          <p
            className="text-sm text-gray-500 truncate w-full block"
            title={arquivo ? arquivo.name : "Clique para selecionar um arquivo"}
          >
            {arquivo ? arquivo.name : "Clique para selecionar um arquivo"}
          </p>
        </div>

        {arquivo && (
          <button
            type="button"
            className="ml-auto text-xs font-semibold text-red-500 hover:underline shrink-0 pl-1"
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
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
      />
    </div>
  );
}



function BadgeStatusCompensacao({ aprovado }: { aprovado: boolean | null }) {
  if (aprovado === null) {
    return (
      <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200" variant="outline">
        <Clock className="h-3 w-3 mr-1" />
        Aguardando Decisão
      </Badge>
    );
  }
  if (aprovado) {
    return (
      <Badge className="bg-green-100 text-green-800 border-green-200" variant="outline">
        <CheckCircle className="h-3 w-3 mr-1" />
        Aprovada
      </Badge>
    );
  }
  return (
    <Badge className="bg-red-100 text-red-800 border-red-200" variant="outline">
      <XCircle className="h-3 w-3 mr-1" />
      Reprovada
    </Badge>
  );
}



export default function Pagamento({ solicitacaoId, userRole, onAtualizado }: PagamentoProps) {
  const isTecnico = userRole === 2;
  const service = new PagamentoService();
  const compensacaoService = new CompensacaoService();

  const [pagamento, setPagamento] = useState<IPagamentoTaxa | null>(null);
  const [loadingBusca, setLoadingBusca] = useState(true);


  const [entidadePermiteCompensacao, setEntidadePermiteCompensacao] = useState<boolean | null>(null);


  const [modalRegistrar, setModalRegistrar] = useState(false);
  const [modalEditar, setModalEditar] = useState(false);
  const [modalNF, setModalNF] = useState(false);
  const [modalAprovar, setModalAprovar] = useState(false);

  const [valor, setValor] = useState("");
  const [boleto, setBoleto] = useState<File | null>(null);
  const [novoValor, setNovoValor] = useState("");
  const [novoBoleto, setNovoBoleto] = useState<File | null>(null);
  const [nf, setNf] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);


  const buscar = async () => {
    setLoadingBusca(true);
    setEntidadePermiteCompensacao(null);
    const data = await service.buscarPagamento(solicitacaoId);
    setPagamento(data);
    setLoadingBusca(false);


    if (data?.boleto) {
      const permite = await compensacaoService.hasCompensacao(data.id);
      setEntidadePermiteCompensacao(permite);
    } else {
      setEntidadePermiteCompensacao(false);
    }
  };

  useEffect(() => {
    buscar();
  }, [solicitacaoId]);



  const handleRegistrar = async () => {
    if (!boleto) return;
    setSubmitting(true);
    const ok = await service.registrarPagamento({
      id: parseInt(solicitacaoId),
      valor: valor.trim() || "0",
      boleto,
    });
    setSubmitting(false);
    if (ok) {
      setModalRegistrar(false);
      setValor("");
      setBoleto(null);
      await buscar();
      onAtualizado();
    }
  };

  const handleAtualizar = async () => {
    if (!pagamento) return;
    setSubmitting(true);
    const ok = await service.atualizarPagamento({
      id: pagamento.id,
      valor: novoValor || undefined,
      boleto: novoBoleto || undefined,
    });
    setSubmitting(false);
    if (ok) {
      setModalEditar(false);
      setNovoValor("");
      setNovoBoleto(null);
      await buscar();
    }
  };

  const handleEnviarNF = async () => {
    if (!pagamento || !nf) return;
    setSubmitting(true);
    const ok = await service.realizarPagamento({ id: pagamento.id, nf });
    setSubmitting(false);
    if (ok) {
      setModalNF(false);
      setNf(null);
      await buscar();
      onAtualizado();
    }
  };

  const handleAprovar = async (pago: boolean) => {
    if (!pagamento) return;
    setSubmitting(true);
    const ok = await service.aprovarPagamento({ id: pagamento.id, pago });
    setSubmitting(false);
    if (ok) {
      setModalAprovar(false);
      await buscar();
      onAtualizado();
    }
  };

  const handleDownloadArquivo = async (anexo: unknown, nomeArquivo?: string | null) => {
    const ok = await downloadArquivoFromBackend(anexo, nomeArquivo?.trim() || "arquivo", API_BASE);
    if (!ok) {
      window.alert("Não foi possível baixar o arquivo.");
    }
  };



  if (loadingBusca) {
    return (
      <Card>
        <CardContent className="p-10 flex items-center justify-center gap-3 text-gray-400">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Carregando dados de pagamento...</span>
        </CardContent>
      </Card>
    );
  }



  if (!pagamento) {
    return (
      <>
        <Card className="border-dashed border-2 border-gray-200">
          <CardContent className="p-10 flex flex-col items-center gap-4 text-center">
            <div className="p-4 rounded-full bg-gray-100">
              <CreditCard className="h-8 w-8 text-gray-400" />
            </div>
            <div>
              <p className="font-semibold text-gray-700 text-lg">Nenhum boleto registrado</p>
              <p className="text-sm text-gray-500 mt-1">
                {isTecnico
                  ? "Registre o boleto de pagamento para esta solicitação."
                  : "Aguardando o técnico registrar o boleto de pagamento."}
              </p>
            </div>
            {isTecnico && (
              <Button onClick={() => setModalRegistrar(true)} className="bg-blue-600 hover:bg-blue-700">
                <Upload className="h-4 w-4 mr-2" />
                Registrar Boleto
              </Button>
            )}
          </CardContent>
        </Card>

        <Dialog open={modalRegistrar} onOpenChange={setModalRegistrar}>
          <DialogContent className="sm:max-w-md w-[95vw]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-blue-600" />
                Registrar Boleto de Pagamento
              </DialogTitle>
              <DialogDescription>
                Informe o valor da taxa e faça o upload do boleto.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2 w-full overflow-hidden">
              <div className="space-y-1 w-full">
                <label className="text-sm font-medium text-gray-700">
                  Valor da Taxa
                  <span className="ml-1 text-xs font-normal text-gray-400">(opcional — o sistema usará o valor fixo se vazio)</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">R$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={valor}
                    onChange={(e) => setValor(e.target.value)}
                    placeholder="Deixe vazio para usar o valor automático"
                    className="w-full pl-9 pr-3 py-2 rounded-md border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <InputArquivo
                label="Boleto (PDF) *"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={setBoleto}
                arquivo={boleto}
              />
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setModalRegistrar(false)} disabled={submitting}>
                Cancelar
              </Button>
              <Button
                onClick={handleRegistrar}
                disabled={submitting}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                Registrar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
    );
  }



  const statusPago = pagamento.pago;
  const temNF = !!pagamento.nf;
  const temBoleto = !!pagamento.boleto;


  if (!isTecnico && !temBoleto) {
    return (
      <Card>
        <CardContent className="p-10 flex flex-col items-center gap-3 text-center text-gray-500">
          <Clock className="h-10 w-10 text-yellow-400" />
          <p className="font-medium text-gray-700">Aguardando boleto do técnico</p>
          <p className="text-sm">O boleto ainda está sendo preparado. Você será notificado quando estiver disponível.</p>
        </CardContent>
      </Card>
    );
  }


  const mostrarCompensacao = entidadePermiteCompensacao === true && temBoleto;

  return (
    <>
      <div className="space-y-5">

        <Card className={`border-l-4 ${statusPago ? "border-l-green-500" : "border-l-yellow-400"}`}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Receipt className="h-5 w-5" />
                Resumo do Pagamento
              </CardTitle>
              <Badge
                className={
                  statusPago
                    ? "bg-green-100 text-green-800 border-green-200"
                    : temNF
                      ? "bg-blue-100 text-blue-800 border-blue-200"
                      : "bg-yellow-100 text-yellow-800 border-yellow-200"
                }
                variant="outline"
              >
                {statusPago ? "Pago e Aprovado" : temNF ? "NF Enviada — Aguard. Aprovação" : "Aguardando Pagamento"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-gray-50 border">
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Valor da Taxa</p>
                <p className="text-2xl font-bold text-gray-900">{formatarMoeda(pagamento.valor)}</p>
              </div>
              <div className="p-4 rounded-lg bg-gray-50 border">
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Data do Pagamento</p>
                <p className="text-lg font-semibold text-gray-900">
                  {pagamento.data_pagamento ?? "—"}
                </p>
              </div>
            </div>

            {temBoleto && (
              <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50 border border-blue-200">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-800">
                    {pagamento.boleto_nome ?? "Boleto de Pagamento"}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-blue-300 text-blue-700 hover:bg-blue-100"
                  onClick={() => void handleDownloadArquivo(pagamento.boleto, pagamento.boleto_nome)}
                >
                  <Download className="h-3.5 w-3.5 mr-1" />
                  Download
                </Button>
              </div>
            )}

            {temNF && (
              <div className="flex items-center justify-between p-3 rounded-lg bg-green-50 border border-green-200">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium text-green-800">
                    {pagamento.nf_nome ?? "Nota Fiscal"}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-green-300 text-green-700 hover:bg-green-100"
                  onClick={() => void handleDownloadArquivo(pagamento.nf, pagamento.nf_nome)}
                >
                  <Download className="h-3.5 w-3.5 mr-1" />
                  Download
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {isTecnico && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 uppercase tracking-wide">
                Ações do Técnico
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              {!statusPago && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setNovoValor(pagamento.valor ?? "");
                    setModalEditar(true);
                  }}
                >
                  <Edit2 className="h-4 w-4 mr-2" />
                  Editar Boleto / Valor
                </Button>
              )}

              {temNF && !statusPago && (
                <Button
                  className="bg-green-600 hover:bg-green-700 text-white"
                  onClick={() => setModalAprovar(true)}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Aprovar Pagamento
                </Button>
              )}

              {statusPago && (
                <p className="text-sm text-green-700 flex items-center gap-2">
                  <CheckCircle className="h-4 w-4" />
                  Pagamento já aprovado — nenhuma ação necessária.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 uppercase tracking-wide">
              Ações do Requerente/Procurador
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statusPago ? (
              <p className="text-sm text-green-700 flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Pagamento confirmado pelos técnicos. O processo seguirá para análise.
              </p>
            ) : temNF ? (
              <div className="flex items-center gap-2 text-sm text-blue-700 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <Clock className="h-4 w-4 shrink-0" />
                <span>Nota fiscal enviada. Aguardando aprovação do técnico.</span>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>
                      Realize o pagamento do boleto e faça o upload da nota fiscal para dar continuidade ao processo.
                    </span>
                  </div>
                </div>
                <Button
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={() => setModalNF(true)}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Enviar Nota Fiscal
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={modalEditar} onOpenChange={setModalEditar}>
        <DialogContent className="sm:max-w-md w-[95vw]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit2 className="h-5 w-5 text-blue-600" />
              Editar Boleto / Valor
            </DialogTitle>
            <DialogDescription>
              Deixe um campo vazio para manter o valor atual.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 w-full overflow-hidden">
            <div className="space-y-1 w-full">
              <label className="text-sm font-medium text-gray-700">Novo Valor (R$)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">R$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={novoValor}
                  onChange={(e) => setNovoValor(e.target.value)}
                  placeholder={pagamento.valor ?? "0,00"}
                  className="w-full pl-9 pr-3 py-2 rounded-md border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <InputArquivo
              label="Novo Boleto (substitui o atual)"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={setNovoBoleto}
              arquivo={novoBoleto}
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setModalEditar(false)} disabled={submitting}>
              Cancelar
            </Button>
            <Button
              onClick={handleAtualizar}
              disabled={submitting || (!novoValor.trim() && !novoBoleto)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}
              Atualizar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={modalNF} onOpenChange={setModalNF}>
        <DialogContent className="sm:max-w-md w-[95vw]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              Enviar Nota Fiscal
            </DialogTitle>
            <DialogDescription>
              Faça o upload da nota fiscal referente ao pagamento do boleto.
            </DialogDescription>
          </DialogHeader>

          <div className="py-2 space-y-4 w-full overflow-hidden">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
              <strong>Valor a pagar:</strong> {formatarMoeda(pagamento.valor)}
            </div>
            <InputArquivo
              label="Nota Fiscal *"
              accept=".pdf,.png,.jpg,.jpeg,.xml"
              onChange={setNf}
              arquivo={nf}
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setModalNF(false)} disabled={submitting}>
              Cancelar
            </Button>
            <Button
              onClick={handleEnviarNF}
              disabled={submitting}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
              Enviar NF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={modalAprovar} onOpenChange={setModalAprovar}>
        <DialogContent className="sm:max-w-md w-[95vw]">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-full bg-blue-100">
                <Receipt className="h-5 w-5 text-blue-600" />
              </div>
              <DialogTitle>Avaliar Pagamento</DialogTitle>
            </div>
            <DialogDescription className="pt-3">
              Verifique a nota fiscal enviada e confirme se o pagamento está correto.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 w-full overflow-hidden">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              Reprovar apaga a nota fiscal enviada — o requerente precisará enviá-la novamente.
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <Button
                onClick={() => handleAprovar(false)}
                disabled={submitting}
                variant="outline"
                className="border-red-300 text-red-700 hover:bg-red-50 hover:border-red-400 h-14 flex-col gap-1"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-5 w-5" />}
                <span className="text-xs font-medium">Reprovar</span>
              </Button>

              <Button
                onClick={() => handleAprovar(true)}
                disabled={submitting}
                className="bg-green-600 hover:bg-green-700 text-white h-14 flex-col gap-1"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-5 w-5" />}
                <span className="text-xs font-medium">Aprovar</span>
              </Button>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setModalAprovar(false)} disabled={submitting} className="w-full">
              Cancelar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}