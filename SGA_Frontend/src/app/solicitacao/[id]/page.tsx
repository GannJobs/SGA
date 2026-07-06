"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Calendar, User, Building, FileText, CheckCircle, XCircle, Clock, DollarSign, History, ClipboardList, Activity, BookText, Leaf } from "lucide-react";
import { SolicitacaoService, ISolicitacao } from "@/services/solicitacao/SolicitacaoService";
import { PagamentoService } from "@/services/solicitacao/pagamento";
import Solicitacao from "./abas/solicitacao";
import PendenciasAba from "@/componentes/PendenciasAba";
import Documentacao from "@/componentes/DocumentacaoAba";
import Pagamento from "./abas/pagamento";
import ContatoAba from "@/componentes/ContatoAba";
import LogsAba from "@/components/LogsAba";
import DocumentosApensados from "@/componentes/DocumentosApensados";
import ModalDecisao from "@/components/ui/modal-decisao";

export default function TelaProcessoSolicitacao() {
  const [papelNoProcesso, setPapelNoProcesso] = useState<number>(1);
  const userRole = papelNoProcesso;
  const isExternalUser = userRole === 1;

  const [solicitacao, setSolicitacao] = useState<ISolicitacao | null>(null);
  const [dadosCompletos, setDadosCompletos] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("solicitacao");
  const [modalDecisaoOpen, setModalDecisaoOpen] = useState(false);
  const [submittingDecisao, setSubmittingDecisao] = useState(false);

  const [pagamentoExiste, setPagamentoExiste] = useState(false);
  const [pagamentoPago, setPagamentoPago] = useState(false);
  const { id } = useParams();
  const router = useRouter();
  const solicitacaoService = new SolicitacaoService();
  const pagamentoService = new PagamentoService();


  const recarregarSolicitacao = async () => {
    if (!id) return;

    setLoading(true);
    try {
      const data = await solicitacaoService.getSolicitacaoById(id as string);
      setSolicitacao(data.Solicitacao);
      setDadosCompletos(data);
      setPapelNoProcesso(data?.papel_no_processo || 1);


      const pag = await pagamentoService.buscarPagamento(id as string);
      setPagamentoExiste(!!pag);
      setPagamentoPago(pag?.pago ?? false);
    } catch (error) {
      console.error("Erro ao recarregar solicitação:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    recarregarSolicitacao();
  }, [id]);

  const getTipoLabel = (tipo: number): string => {
    switch (tipo) {
      case 1:
        return "Licenciamento Ambiental";
      default:
        return "Tipo Desconhecido";
    }
  };

  const getTipoColor = (tipo: number): string => {
    switch (tipo) {
      case 1:
        return 'bg-blue-100 text-blue-800';
      case 2:
        return 'bg-purple-100 text-purple-800';
      case 3:
        return 'bg-green-100 text-green-800';
      case 4:
        return 'bg-orange-100 text-orange-800';
      case 5:
        return 'bg-red-100 text-red-800';
      case 6:
        return 'bg-yellow-100 text-yellow-800';
      case 7:
        return 'bg-emerald-100 text-emerald-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTipoIcon = (tipo: number) => {
    switch (tipo) {
      case 1:
        return <FileText className="h-4 w-4" />;
      case 2:
        return <Building className="h-4 w-4" />;
      case 3:
        return <CheckCircle className="h-4 w-4" />;
      case 4:
        return <XCircle className="h-4 w-4" />;
      case 5:
        return <BookText className="h-4 w-4" />;
      case 6:
        return <FileText className="h-4 w-4" />;
      case 7:
        return <Leaf className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const getStatusLabel = (status: string | null | undefined): string => {
    if (!status) return "Em Análise";
    return status;
  };

  const getStatusColor = (status: string | null | undefined): string => {
    if (!status) return 'bg-yellow-100 text-yellow-800';

    switch (status) {
      case 'Deferido':
        return 'bg-green-100 text-green-800';
      case 'Indeferido':
        return 'bg-red-100 text-red-800';
      case 'Aguardando Pagamento':
        return 'bg-yellow-100 text-yellow-800';
      case 'Em Análise':
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getStatusIcon = (status: string | null | undefined) => {
    if (!status) return <Clock className="h-4 w-4" />;

    switch (status) {
      case 'Deferido':
        return <CheckCircle className="h-4 w-4" />;
      case 'Indeferido':
        return <XCircle className="h-4 w-4" />;
      case 'Aguardando Pagamento':
        return <DollarSign className="h-4 w-4" />;
      case 'Em Análise':
      default:
        return <Clock className="h-4 w-4" />;
    }
  };


  const formatarData = (dataString: string | null | undefined): string => {
    if (!dataString) return 'Data não informada';


    const formatoDDMMYYYY = /^\d{2}\/\d{2}\/\d{4}$/;
    if (formatoDDMMYYYY.test(dataString)) {

      return dataString;
    }


    try {
      const data = new Date(dataString);
      if (isNaN(data.getTime())) {
        return dataString;
      }
      return data.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch {
      return dataString;
    }
  };


  const isProcessoEmAnalise = () => {
    const status = solicitacao?.status?.toLowerCase();
    return status === 'Em Análise' || status === 'Em Analise' || status === 'Em_Analise' || status === 'Em_Análise' ||
      status === 'Em análise' || status === 'Em analise' || status === 'Em_analise' || status === 'Em_análise' ||
      status === 'em análise' || status === 'em analise' || status === 'em_analise' || status === 'em_análise' ||
      status === 'em Análise' || status === 'em Analise' || status === 'em_Analise' || status === 'em_Análise' ||
      status === 'Análise' || status === 'Analise' || status === 'analise' || status === 'análise';
  };


  const handleConfirmarDecisao = async (aprovado: boolean) => {
    try {
      setSubmittingDecisao(true);

      const result = aprovado
        ? await solicitacaoService.deferir(Number(id))
        : await solicitacaoService.tomarDecisao({ id: Number(id), decisao: 'Rejeitada' });

      if (result) {
        setModalDecisaoOpen(false);
        await recarregarSolicitacao();
      }
    } catch (error) {
      console.error("Erro ao registrar decisão:", error);
    } finally {
      setSubmittingDecisao(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-green-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="flex items-center gap-4">
              <div className="h-8 w-8 bg-gray-200 rounded"></div>
              <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-24 bg-gray-200 rounded-lg"></div>
              ))}
            </div>

            <div className="h-12 bg-gray-200 rounded"></div>
            <div className="h-96 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-green-50 p-6">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Erro ao carregar</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
        </div>
      </div>
    );
  }

  if (!solicitacao) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-green-50 p-6">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Solicitação não encontrada</h1>
          <p className="text-gray-600 mb-4">A solicitação solicitada não foi encontrada.</p>
          <Button onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar para a lista
          </Button>
        </div>
      </div>
    );
  }


  const isModoVisualizacao = solicitacao.status !== 'Em Análise';

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-green-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6 gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl lg:text-3xl font-bold text-gray-800">
                Solicitação #{solicitacao.id}
              </h1>
              <div className="flex gap-2">
                <Badge variant="secondary" className={getTipoColor(solicitacao.tipo)}>
                  <span className="flex items-center gap-1">
                    {getTipoIcon(solicitacao.tipo)}
                    {getTipoLabel(solicitacao.tipo)}
                  </span>
                </Badge>
                <Badge variant="secondary" className={getStatusColor(solicitacao.status)}>
                  <span className="flex items-center gap-1">
                    {getStatusIcon(solicitacao.status)}
                    {getStatusLabel(solicitacao.status)}
                  </span>
                </Badge>
                {userRole === 2 && (
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                    Técnico
                  </Badge>
                )}
              </div>
            </div>
            <p className="text-gray-600">
              Detalhes da solicitação de processo ambiental
              {isModoVisualizacao && (
                <span className="ml-2 text-orange-600 font-medium">
                  • {getStatusLabel(solicitacao.status)} - Modo de visualização
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            {isProcessoEmAnalise() && pagamentoPago && !isExternalUser && (
              <Button
                onClick={() => setModalDecisaoOpen(true)}
                variant="default"
                size="default"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Tomar Decisão
              </Button>
            )}
            {isProcessoEmAnalise() && !pagamentoPago && pagamentoExiste && (
              <div className="flex items-center gap-2 text-sm text-yellow-700 bg-yellow-50 border border-yellow-200 rounded-md px-3 py-2">
                <Clock className="h-4 w-4 shrink-0" />
                Aguardando confirmação do pagamento para liberar decisão
              </div>
            )}
            <Button variant="outline" onClick={() => router.back()} className="lg:w-auto w-full">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar para a Lista
            </Button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          <Card className="bg-white border-l-4 border-l-blue-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <User className="h-4 w-4" />
                Requerente
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-gray-900">
                {solicitacao.requerente_nome || `${solicitacao.requerente}`}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-green-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <Building className="h-4 w-4" />
                Entidade
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-gray-900">
                {solicitacao.entidade_nome || `${solicitacao.entidade}`}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-purple-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Data de Criação
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-gray-900">
                {formatarData(solicitacao.created_at)}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <CardHeader>
              <div className="w-full overflow-x-auto pb-2">
                <TabsList className="flex flex-nowrap min-w-max gap-4 rounded-lg bg-muted/40 p-1 pr-6">
                  <TabsTrigger value="solicitacao" className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    <span className="hidden sm:inline">Solicitação</span>
                  </TabsTrigger>
                  <TabsTrigger value="documentacao" className="flex items-center gap-2">
                    <ClipboardList className="h-4 w-4" />
                    <span className="hidden sm:inline">Documentação</span>
                  </TabsTrigger>
                  <TabsTrigger value="documentos-apensados" className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    <span className="hidden sm:inline">Docs. Apensados</span>
                  </TabsTrigger>
                  <TabsTrigger value="pendencias" className="flex items-center gap-2">
                    <Activity className="h-4 w-4" />
                    <span className="hidden sm:inline">Pendências</span>
                  </TabsTrigger>
                  {(userRole === 2 || pagamentoExiste) && (
                    <TabsTrigger value="pagamento" className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4" />
                      <span className="hidden sm:inline">Pagamento</span>
                      {pagamentoExiste && (
                        <span
                          className={`ml-1 h-2 w-2 rounded-full ${pagamentoPago ? "bg-green-500" : "bg-yellow-400"}`}
                        />
                      )}
                    </TabsTrigger>
                  )}
                  <TabsTrigger value="contato" className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    <span className="hidden sm:inline">Contato</span>
                  </TabsTrigger>
                  <TabsTrigger value="logs" className="flex items-center gap-2">
                    <History className="h-4 w-4" />
                    <span className="hidden sm:inline">Histórico</span>
                  </TabsTrigger>
                </TabsList>
              </div>
            </CardHeader>

            <CardContent className="p-6">
              <TabsContent value="solicitacao" className="m-0">
                <Solicitacao solicitacaoId={id as string} userRole={userRole} />
              </TabsContent>

              <TabsContent value="documentacao" className="m-0">
                <Documentacao idDoc={id as string} typeDoc="solicitacao" readOnly={isExternalUser} />
              </TabsContent>

              <TabsContent value="documentos-apensados" className="m-0">
                <DocumentosApensados idDoc={id as string} tipoDoc="solicitacao" readOnly={isExternalUser} />
              </TabsContent>

              <TabsContent value="pendencias" className="m-0">
                <PendenciasAba id={id as string} tipoNome="solicitacao" rotaNome="solicitacoes" />
              </TabsContent>

              {(userRole === 2 || pagamentoExiste) && (
                <TabsContent value="pagamento" className="m-0">
                  <Pagamento
                    solicitacaoId={id as string}
                    userRole={userRole}
                    onAtualizado={recarregarSolicitacao}
                  />
                </TabsContent>
              )}

              <TabsContent value="contato" className="m-0">
                <ContatoAba processoId={solicitacao.id.toString()} descricaoContexto="Solicitação" />
              </TabsContent>

              <TabsContent value="logs" className="m-0">
                <LogsAba
                  id={solicitacao.id}
                  titulo="Linha do Tempo"
                  descricao="Todas as atividades realizadas nesta solicitação"
                />
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>
      </div>

      <ModalDecisao
        isOpen={modalDecisaoOpen}
        onClose={() => setModalDecisaoOpen(false)}
        onConfirm={handleConfirmarDecisao}
        loading={submittingDecisao}
        variant="solicitacao"
      />
    </div>
  );
}