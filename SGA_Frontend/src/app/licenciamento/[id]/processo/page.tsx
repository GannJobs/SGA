"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, FileText, Activity, ClipboardList, Eye, MapPin, User, CheckCircle, History, Building, LifeBuoy, Calendar } from "lucide-react";
import { LicenciamentoService, ILicenciamento } from "@/services/licenciamento/LicenciamentoService";
import GerarDocumentoButton from "@/components/gerar-documento-button";
import ModalDecisao from "@/components/ui/modal-decisao";
import Solicitacao from "./abas/solicitacao";
import Vistoria from "@/componentes/licenca/ProcessoVistoria";
import Condicionantes from "@/componentes/Condicionantes";
import ContatoAba from "@/componentes/ContatoAba";
import Documentacao from "@/componentes/DocumentacaoAba";
import DocumentosApensados from "@/componentes/DocumentosApensados";
import PendenciasAba from "@/componentes/PendenciasAba";
import ParecerAba from "@/componentes/parecerAba";
import DecisaoAba from "@/componentes/DecisaoAba";
import LogsAba from "@/components/LogsAba";
import { SolicitacaoService } from "@/services/solicitacao/SolicitacaoService";


const TIPO_LICENCIAMENTO_TEXT: Record<number, string> = {
  1: "Licença Prévia (LP)",
  2: "Licença de Instalação (LI)",
  3: "Licença de Operação (LO)",
  4: "Licença Simplificada (LS)",
  5: "Licença de Operação Corretiva (LOC)",
  6: "Licença Ambiental de Recuperação (LAR)",
  7: "Licença de Instalação e Operação (LIO)",
  8: "Licença Ambiental Unificada (LAU)",
  9: "Licença de Regularização (LR)",
  10: "Licença de Alteração (LA)",
};

const getTipoLicenciamentoTexto = (tipo: number | string | undefined | null): string => {
  if (tipo === null || tipo === undefined) return "Tipo de Licença não informado";
  const key = Number(tipo);
  return TIPO_LICENCIAMENTO_TEXT[key] || `Tipo de Licença ${tipo}`;
};


interface IAtividade {
  id: string;
  classe: {
    id: string;
    nome: string;
  };
  tipologias: Array<{
    id: number;
    nome: string;
  }>;
  unidade: string;
  porte: Array<{
    tamanho: string;
    min: number;
    max?: number;
  }>;
  ppg: string;
  nivel: string;
  grupo: string;
}


interface ILicenciamentoComSolicitacao extends Omit<ILicenciamento, 'solicitacao'> {
  tipo: any;
  solicitacao: {
    id: number;
    avaliador: string;
    requerente: string;
    entidade: string;
    endereco: any;
    tipo: number;
    descricao: string;
    aprovada: boolean;
    coordenadas: {
      latitude: number;
      longitude: number;
    };
    paga: boolean;
    created_at: string;
    updated_at: string;
  };
  numero_ato: string;
}

export default function LicenciamentoProcessoPage() {
  const [papelNoProcesso, setPapelNoProcesso] = useState<number>(1);
  const isTecnico = papelNoProcesso === 2;
  const isExternalUser = papelNoProcesso === 1;

  const params = useParams();
  const router = useRouter();
  const [licenca, setLicenca] = useState<ILicenciamentoComSolicitacao | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("solicitacao");
  const [modalDecisaoOpen, setModalDecisaoOpen] = useState(false);
  const [submittingDecisao, setSubmittingDecisao] = useState(false);
  const [decisaoExistente, setDecisaoExistente] = useState<any>(null);
  const [suporteModalOpen, setSuporteModalOpen] = useState(false);
  const [suporteConfirmado, setSuporteConfirmado] = useState(false);
  const [suporteLoading, setSuporteLoading] = useState(false);
  const solicitacaoService = new SolicitacaoService();

  const licencaId = params.id as string;

  useEffect(() => {
    const fetchLicenca = async () => {
      try {
        setLoading(true);
        const service = new LicenciamentoService();
        const data = await service.getLicenciamento(licencaId);
        setLicenca(data);
        setPapelNoProcesso(data?.papel_no_processo || 1);

        const decisaoData = await service.getDecisao(licencaId, "1");

        if (decisaoData) {
          setDecisaoExistente(decisaoData.Decisao);
        }

      } catch (error) {
        console.error("Erro ao carregar licenciamento:", error);
      } finally {
        setLoading(false);
      }
    };

    if (licencaId) {
      fetchLicenca();
    }
  }, [licencaId]);

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'aprovado':
        return "✅";
      case 'negado':
        return "❌";
      case 'em análise':
        return "⏳";
      default:
        return "📄";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'aprovado':
      case 'deferido':
      case 'Deferido':
        return 'bg-green-100 text-green-800';
      case 'negado':
      case 'indeferido':
      case 'Indeferido':
        return 'bg-red-100 text-red-800';
      case 'Em Análise':
      case 'Em Analise':
      case 'Em_Analise':
      case 'Em_Análise':
      case 'Em análise':
      case 'Em analise':
      case 'Em_analise':
      case 'Em_análise':
      case 'em análise':
      case 'em analise':
      case 'em_analise':
      case 'em_análise':
      case 'em Análise':
      case 'em Analise':
      case 'em_Analise':
      case 'em_Análise':
      case 'Análise':
      case 'Analise':
      case 'analise':
      case 'análise':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'deferido':
      case 'Deferido':
        return 'Deferido';
      case 'indeferido':
      case 'Indeferido':
        return 'Indeferido';
      case 'Em Análise':
      case 'Em Analise':
      case 'Em_Analise':
      case 'Em_Análise':
      case 'Em análise':
      case 'Em analise':
      case 'Em_analise':
      case 'Em_análise':
      case 'em análise':
      case 'em analise':
      case 'em_analise':
      case 'em_análise':
      case 'em Análise':
      case 'em Analise':
      case 'em_Analise':
      case 'em_Análise':
      case 'Análise':
      case 'Analise':
      case 'analise':
      case 'análise':
        return 'Em Análise';
      default:
        return status;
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


  const isProcessoFinalizado = () => {
    const status = licenca?.status?.toLowerCase();
    return status === 'deferido' || status === 'indeferido' || status === 'aprovado' || status === 'negado';
  };

  const isIndeferido = () => {
    const status = licenca?.status?.toLowerCase();
    return status === 'indeferido';
  }


  const isProcessoEmAnalise = () => {
    const status = licenca?.status?.toLowerCase();
    return status === 'Em Análise' || status === 'Em Analise' || status === 'Em_Analise' || status === 'Em_Análise' ||
      status === 'Em análise' || status === 'Em analise' || status === 'Em_analise' || status === 'Em_análise' ||
      status === 'em análise' || status === 'em analise' || status === 'em_analise' || status === 'em_análise' ||
      status === 'em Análise' || status === 'em Analise' || status === 'em_Analise' || status === 'em_Análise' ||
      status === 'Análise' || status === 'Analise' || status === 'analise' || status === 'análise';
  };


  const hasDecisao = () => {
    return decisaoExistente !== null;
  };


  const isProcessoDecidido = () => {
    const status = licenca?.status?.toLowerCase();
    return status === 'deferido' || status === 'indeferido';
  }


  const getSolicitacaoId = () => {
    if (!licenca) return licencaId;


    if (typeof licenca.solicitacao === 'object' && licenca.solicitacao !== null) {
      return licenca.solicitacao.id?.toString() || licencaId;
    }


    const solicitacao = licenca.solicitacao as number | string | undefined;
    if (typeof solicitacao === 'number') {
      return solicitacao.toString();
    }


    if (typeof solicitacao === 'string') {
      return solicitacao;
    }


    return licencaId;
  };


  const handleConfirmarDecisao = async (aprovado: boolean, justificativa: string, dataVencimento?: string) => {
    try {
      setSubmittingDecisao(true);
      const service = new LicenciamentoService();

      const result = await service.CreateDecisao(licencaId, aprovado, justificativa, dataVencimento);

      if (result) {
        setModalDecisaoOpen(false);


        const data = await service.getLicenciamento(licencaId);
        setLicenca(data as ILicenciamentoComSolicitacao);

        const decisaoData = await service.getDecisao(licencaId, "1");
        if (decisaoData && decisaoData.length > 0) {
          setDecisaoExistente(decisaoData[0]);
        }
      }
    } catch (error) {
      console.error("Erro ao registrar decisão:", error);
    } finally {
      setSubmittingDecisao(false);
    }
  };


  const isReadOnlyAbas = isProcessoDecidido();
  const licenciamentoProcessoId = String((licenca as any)?.id ?? licencaId);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-green-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="flex items-center gap-4">
              <div className="h-8 w-8 bg-gray-200 rounded"></div>
              <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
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

  if (!licenca) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-green-50 p-6">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Licenciamento não encontrado</h1>
          <Button onClick={() => router.push('/licenciamento')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar para a lista
          </Button>
        </div>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-green-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6 gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl lg:text-3xl font-bold text-gray-800">
                Processo de Licenciamento Ambiental
              </h1>
              <Badge variant="secondary" className={getStatusColor(licenca.status)}>
                {getStatusText(licenca.status)}
              </Badge>
            </div>
            <p className="text-gray-600 flex items-center gap-2">
              <Building className="h-4 w-4" />
              Código: {licenca.codigo_interno}
            </p>
            <p className="text-gray-600 flex items-center gap-2">
              <FileText className="h-4 w-4" />
              {getTipoLicenciamentoTexto(licenca.tipo)}
            </p>
            {licenca?.numero_ato && (
              <p className="text-gray-600 flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Número de ato: {licenca?.numero_ato}/{licenca.created_at.replace(/\D/g, '').slice(-4)}
              </p>)}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            {isProcessoFinalizado() && !isIndeferido() && (
              <GerarDocumentoButton
                solicitacaoId={parseInt(getSolicitacaoId()) || 0}
                tipoProcesso={1}
                disabled={!isProcessoFinalizado()}
                variant="default"
                size="default"
              />
            )}

            {isProcessoEmAnalise() && !isExternalUser && (
              <Button
                onClick={() => setModalDecisaoOpen(true)}
                variant="default"
                size="default"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Tomar Decisão
              </Button>
            )}

            <Button variant="outline" onClick={() => router.back()} className="lg:w-auto w-full">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar para a Lista
            </Button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card className="bg-white border-l-4 border-l-blue-500 gap-3">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Data de Criação
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-gray-900">
                {formatarData(licenca.created_at)}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-green-500 gap-3">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Última Atualização
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-gray-900">
                {formatarData(licenca.updated_at)}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-purple-500 gap-3">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <User className="h-4 w-4" />
                Avaliador
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-gray-900">
                {licenca.solicitacao.avaliador ? "Designado" : "Não designado"}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-orange-500 gap-3">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Status do Documento
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-gray-900">
                {isProcessoFinalizado() ? "Disponível" : "Aguardando deferimento"}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <CardHeader>
              <div className="w-full overflow-x-auto pb-2">
                <TabsList className="flex flex-nowrap min-w-max gap-2 rounded-lg bg-muted/40 p-1 pr-6">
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
                  {isTecnico && (
                    <TabsTrigger value="vistoria" className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      <span className="hidden sm:inline">Vistoria</span>
                    </TabsTrigger>
                  )}
                  {isTecnico && (
                    <TabsTrigger value="parecer" className="flex items-center gap-2">
                      <Eye className="h-4 w-4" />
                      <span className="hidden sm:inline">Parecer</span>
                    </TabsTrigger>
                  )}
                  <TabsTrigger value="condicionantes" className="flex items-center gap-2">
                    <ClipboardList className="h-4 w-4" />
                    <span className="hidden sm:inline">Condicionantes</span>
                  </TabsTrigger>
                  <TabsTrigger value="contato" className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    <span className="hidden sm:inline">Contato</span>
                  </TabsTrigger>
                  <TabsTrigger value="historico" className="flex items-center gap-2">
                    <History className="h-4 w-4" />
                    <span className="hidden sm:inline">Histórico</span>
                  </TabsTrigger>
                  {hasDecisao() && (
                    <TabsTrigger value="decisao" className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4" />
                      <span className="hidden sm:inline">Decisão</span>
                    </TabsTrigger>
                  )}
                </TabsList>
              </div>
            </CardHeader>

            <CardContent className="p-6">
              <TabsContent value="solicitacao" className="m-0">
                <Solicitacao licencaId={licencaId} status={licenca.status} />
              </TabsContent>

              <TabsContent value="documentacao" className="m-0">
                <Documentacao idDoc={licenca?.solicitacao?.id?.toString()} typeDoc="solicitacao" readOnly={isReadOnlyAbas || isExternalUser} />
              </TabsContent>

              <TabsContent value="documentos-apensados" className="m-0">
                <DocumentosApensados idDoc={licenca?.solicitacao?.id?.toString()} tipoDoc="solicitacao" readOnly={isReadOnlyAbas || isExternalUser} />
              </TabsContent>

              <TabsContent value="pendencias" className="m-0">
                <PendenciasAba id={licenca?.solicitacao?.id?.toString()} tipoNome="licenciamento" rotaNome="licenciamentos" readOnly={isReadOnlyAbas} />
              </TabsContent>

              {isTecnico && (
                <TabsContent value="parecer" className="m-0">
                  <ParecerAba processoId={licencaId} tipo="licenciamento" readOnly={isReadOnlyAbas} />
                </TabsContent>
              )}

              {isTecnico && (
                <TabsContent value="vistoria" className="m-0">
                  <Vistoria processoId={licenciamentoProcessoId} tipoProcesso="licenciamento" readOnly={isReadOnlyAbas} />
                </TabsContent>
              )}

              <TabsContent value="condicionantes" className="m-0">
                <Condicionantes processoId={licencaId} tipo={1} statusProcesso={licenca?.status} readOnly={isReadOnlyAbas || isExternalUser} />
              </TabsContent>

              <TabsContent value="contato" className="m-0">
                <ContatoAba
                  processoId={licenca.solicitacao.id.toString()}
                  descricaoContexto="Licenciamento"
                />
              </TabsContent>

              <TabsContent value="historico" className="m-0">
                <LogsAba id={getSolicitacaoId()} />
              </TabsContent>

              {hasDecisao() && (
                <TabsContent value="decisao" className="m-0">
                  <DecisaoAba
                    processoId={licencaId}
                    tipo="licenciamento"
                    idSolicitacao={licenca.solicitacao.id.toString()}
                    isIndeferido={isIndeferido()}
                    readOnly={isExternalUser}
                  />
                </TabsContent>
              )}
            </CardContent>
          </Tabs>
        </Card>
      </div>

      <ModalDecisao
        isOpen={modalDecisaoOpen}
        onClose={() => setModalDecisaoOpen(false)}
        onConfirm={handleConfirmarDecisao}
        loading={submittingDecisao}
      />
    </div>
  );
}