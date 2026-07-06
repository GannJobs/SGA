
"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Calendar, User, Building, DollarSign, AlertCircle, CreditCard, CheckCircle, XCircle, Info, Ban, Loader2 } from "lucide-react";
import { MultaService, IMulta } from "@/services/multa/MultaService";
import { PagamentoMultaService } from "@/services/multa/Pagamentomultaservice";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";


import Dados from "./abas/dados";
import Contestacao from "./abas/contestacao";
import ParecerJuridico from "./abas/parecerJuridico";
import Documentacao from "@/componentes/DocumentacaoAba";
import DocumentosApensados from "@/componentes/DocumentosApensados";
import PagamentoMulta from "./abas/pagamento";

export default function TelaProcessoMulta() {
  const [multa, setMulta] = useState<IMulta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagamentoExiste, setPagamentoExiste] = useState(false);
  const [pagamentoPago, setPagamentoPago] = useState(false);
  const [modalEncerrar, setModalEncerrar] = useState(false);
  const [submittingEncerrar, setSubmittingEncerrar] = useState(false);

  const userRole: number = 2;
  const { id } = useParams();
  const router = useRouter();
  const multaService = new MultaService();
  const pagamentoService = new PagamentoMultaService();

  const carregarMulta = async () => {
    if (!id) {
      setError("ID não fornecido");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await multaService.getMultaById(id as string);
      setMulta(data);

      const pag = await pagamentoService.buscarPagamento(id as string);
      setPagamentoExiste(!!pag);
      setPagamentoPago(pag?.pago ?? false);
    } catch (error) {
      console.error("Erro ao carregar multa:", error);
      setError("Erro ao carregar os dados da multa");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadMulta = async () => {
      await carregarMulta();
    };
    loadMulta();
  }, [id]);

  const handleFinalizar = async (decisao: 'finalizada' | 'cancelada') => {
    setSubmittingEncerrar(true);
    const ok = await multaService.finalizarMulta(id as string, decisao);
    setSubmittingEncerrar(false);
    if (ok) {
      setModalEncerrar(false);
      await carregarMulta();
    }
  };


  const multaEncerrada = multa?.status === 'CANCELADA' || multa?.status === 'FINALIZADA';

  const getStatusColor = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'FINALIZADA':  return 'bg-green-100 text-green-800 border-green-200';
      case 'PENDENTE':    return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'CONTESTADA':  return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'CANCELADA':   return 'bg-red-100 text-red-800 border-red-200';
      case 'VENCIDA':     return 'bg-orange-100 text-orange-800 border-orange-200';
      default:            return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const STATUS_INFO: Record<string, { label: string; descricao: string; cor: string }> = {
    PENDENTE:   { label: 'Pendente',   descricao: 'A multa está aguardando pagamento.',                                                cor: 'yellow' },
    CONTESTADA: { label: 'Contestada', descricao: 'A multa foi contestada pelo fiscalizado e aguarda análise da contestação.',         cor: 'blue'   },
    CANCELADA:  { label: 'Cancelada',  descricao: 'A multa foi cancelada administrativamente.',                                        cor: 'red'    },
    FINALIZADA: { label: 'Finalizada', descricao: 'A multa foi paga e o processo foi encerrado com sucesso.',                          cor: 'green'  },
    VENCIDA:    { label: 'Vencida',    descricao: 'A multa não foi paga até a data de vencimento e está com pagamento em atraso.',     cor: 'orange' },
  };

  const getStatusText = (status: string) => {
    return STATUS_INFO[status?.toUpperCase()]?.label ?? (status.charAt(0).toUpperCase() + status.slice(1).toLowerCase());
  };

  const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  };

  if (loading) {
    return (
      <div className="bg-gray-50 min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-32 bg-gray-200 rounded"></div>
              ))}
            </div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-gray-50 min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <AlertCircle className="h-12 w-12 mx-auto text-red-500 mb-4" />
            <CardTitle>Erro ao carregar</CardTitle>
            <CardDescription>
              {error}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.back()}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!multa) {
    return (
      <div className="bg-gray-50 min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle>Multa não encontrada</CardTitle>
            <CardDescription>
              A multa solicitada não foi encontrada.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.back()}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar para a Lista
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const tabs = [
    { value: "dados", label: "Dados da Multa", content: <Dados multaId={id as string} /> },
    { value: "contestacao", label: "Contestação", content: <Contestacao multaId={id as string} /> },
    { value: "parecer", label: "Parecer Jurídico", content: <ParecerJuridico multaId={id as string} /> },
  ];

  return (
    <div className="min-h-screen  p-4 sm:p-6 lg:p-8">
      <main className="max-w-7xl mx-auto">
        <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6 gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl lg:text-3xl font-bold text-gray-800">
                Processo de Multa
              </h1>
              <Badge variant="secondary" className={getStatusColor(multa.status)}>
                {getStatusText(multa.status)}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-4 text-gray-600">
              <p className="flex items-center gap-2">
                <Building className="h-4 w-4" />
                Entidade: {multa.fiscalizacao.entidade.nome}
              </p>
              <p className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Fiscalizado: {multa.fiscalizacao.fiscalizado.nome}
              </p>
              <p className="flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Valor: {formatCurrency(multa.valor)}
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={() => router.back()} className="lg:w-auto w-full">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar para a Lista
          </Button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card className="bg-white border-l-4 border-l-purple-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Valor da Multa
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(multa.valor)}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-blue-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Data de Cobrança
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-gray-900">
                {multa.data_cobranca 
                  ? multa.data_cobranca
                  : 'Não definida'
                }
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-green-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Data de Vencimento
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-gray-900">
                {multa.data_vencimento 
                  ? multa.data_vencimento
                  : 'Não definida'
                }
              </p>
              {multa.data_vencimento && multa.status === 'VENCIDA' && (
                <p className="text-xs text-orange-700 font-medium mt-1">⚠ Vencida sem pagamento</p>
              )}
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-orange-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <User className="h-4 w-4" />
                Técnico
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-gray-900">
                {multa.tecnico.nome}
              </p>
            </CardContent>
          </Card>
        </div>

        {userRole === 2 && !multaEncerrada && (
          <div className="flex flex-wrap items-center gap-3 mb-4 p-4 bg-white border rounded-lg shadow-sm">
            <span className="text-sm font-medium text-gray-600 mr-1">Ações:</span>
            <Button
              variant="outline"
              className="border-red-300 text-red-700 hover:bg-red-50"
              onClick={() => setModalEncerrar(true)}
            >
              <Ban className="h-4 w-4 mr-2" />
              Encerrar Multa
            </Button>
            {pagamentoPago && (
              <Button
                className="bg-green-600 hover:bg-green-700 text-white"
                onClick={() => handleFinalizar('finalizada')}
                disabled={submittingEncerrar}
              >
                {submittingEncerrar
                  ? <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  : <CheckCircle className="h-4 w-4 mr-2" />
                }
                Finalizar Multa (Paga)
              </Button>
            )}
          </div>
        )}

        {(() => {
          const info = STATUS_INFO[multa.status?.toUpperCase()];
          if (!info) return null;
          const colorMap: Record<string, string> = {
            yellow: 'bg-yellow-50 border-yellow-200 text-yellow-800',
            blue:   'bg-blue-50 border-blue-200 text-blue-800',
            red:    'bg-red-50 border-red-200 text-red-800',
            green:  'bg-green-50 border-green-200 text-green-800',
            orange: 'bg-orange-50 border-orange-200 text-orange-800',
          };
          return (
            <div className={`flex items-start gap-3 p-4 rounded-lg border mb-4 ${colorMap[info.cor]}`}>
              <Info className="h-4 w-4 mt-0.5 shrink-0" />
              <div className="text-sm">
                <span className="font-semibold">{info.label}: </span>
                {info.descricao}
              </div>
            </div>
          );
        })()}

        <Tabs defaultValue="dados" className="w-full">
          <TabsList className="flex w-full pb-2 mb-4">
            {tabs.map(tab => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="flex-1 data-[state=active]:bg-blue-600 data-[state=active]:text-white"
              >
                {tab.label}
              </TabsTrigger>
            ))}
            {(userRole === 2 || pagamentoExiste) && (
              <TabsTrigger
                value="pagamento"
                className="flex-1 data-[state=active]:bg-blue-600 data-[state=active]:text-white flex items-center justify-center gap-1"
              >
                <CreditCard className="h-4 w-4" />
                Pagamento
                {pagamentoExiste && (
                  <span
                    className={`ml-1 h-2 w-2 rounded-full ${pagamentoPago ? "bg-green-400" : "bg-yellow-400"}`}
                  />
                )}
              </TabsTrigger>
            )}
          </TabsList>

          {tabs.map(tab => (
            <TabsContent key={tab.value} value={tab.value} className="mt-0">
              {tab.content}
            </TabsContent>
          ))}

          {(userRole === 2 || pagamentoExiste) && (
            <TabsContent value="pagamento" className="mt-0">
              <PagamentoMulta
                multaId={id as string}
                userRole={userRole}
                onAtualizado={carregarMulta}
              />
            </TabsContent>
          )}
        </Tabs>
      </main>

      <Dialog open={modalEncerrar} onOpenChange={setModalEncerrar}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-full bg-red-100">
                <Ban className="h-5 w-5 text-red-600" />
              </div>
              <DialogTitle>Encerrar Multa</DialogTitle>
            </div>
            <DialogDescription className="pt-3">
              Selecione como deseja encerrar esta multa. Esta ação não poderá ser desfeita.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm text-gray-700 space-y-2">
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-gray-500" />
                <div>
                  <p className="font-medium">Sobre as opções de encerramento:</p>
                  <ul className="mt-1 space-y-1 text-gray-600">
                    <li><span className="font-medium text-red-700">Cancelar:</span> encerra a multa independente do pagamento — pode ser usada quando a multa é cancelada administrativamente, com ou sem pagamento.</li>
                    <li><span className="font-medium text-green-700">Finalizar (Paga):</span> disponível apenas quando o pagamento foi aprovado — confirma que a multa foi quitada.</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <Button
                onClick={() => handleFinalizar('cancelada')}
                disabled={submittingEncerrar}
                variant="outline"
                className="border-red-300 text-red-700 hover:bg-red-50 hover:border-red-400 h-16 flex-col gap-1"
              >
                {submittingEncerrar
                  ? <Loader2 className="h-4 w-4 animate-spin" />
                  : <XCircle className="h-5 w-5" />
                }
                <span className="text-xs font-medium">Cancelar Multa</span>
                <span className="text-xs font-normal opacity-70">Paga ou não</span>
              </Button>

              <Button
                onClick={() => handleFinalizar('finalizada')}
                disabled={submittingEncerrar || !pagamentoPago}
                className="bg-green-600 hover:bg-green-700 text-white h-16 flex-col gap-1 disabled:opacity-40"
              >
                {submittingEncerrar
                  ? <Loader2 className="h-4 w-4 animate-spin" />
                  : <CheckCircle className="h-5 w-5" />
                }
                <span className="text-xs font-medium">Finalizar Multa</span>
                <span className="text-xs font-normal opacity-80">Somente se paga</span>
              </Button>
            </div>

            {!pagamentoPago && (
              <p className="text-xs text-gray-500 flex items-center gap-1">
                <Info className="h-3 w-3" />
                "Finalizar Multa" só fica disponível após aprovação do pagamento.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setModalEncerrar(false)}
              disabled={submittingEncerrar}
              className="w-full"
            >
              Cancelar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}