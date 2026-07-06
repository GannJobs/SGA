"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Calendar, User, Building, MapPin, AlertCircle, ClipboardList, NotebookPen, Bell, Megaphone, FileText, Hammer, PackageSearch, CheckCircle, XCircle, Clock } from "lucide-react";
import { FiscalizacaoService, IFiscalizacao } from "@/services/fiscalizacao/FiscalizacaoService";
import { useLayout } from "@/componentes/ClientLayout";
import Dados from "./abas/dados";
import CadernoCampo from "./abas/CadernoCampo";
import TermoNotificacaoCampo from "./abas/TermoNotificacaoCampo";
import TermoAdvertenciaCampo from "./abas/TermoAdvertenciaCampo";
import AutoInfracaoCampo from "./abas/AutoInfracaoCampo";
import AutoInterdicaoEmbargo from "./abas/AutoInterdicaoEmbargo";
import TermoApreensao from "./abas/TermoApreensao";
import ExportarDocumentosFiscalizacao from "@/components/fiscalizacao-exportar-documentos";

const renderSafeText = (text: string | undefined | null, fallback: string = 'Não informado') => {
  return text || fallback;
};

const formatCoordenada = (value: number | undefined | null): string => {
  if (value === undefined || value === null) return 'Não informado';
  return value.toFixed(6);
};

const getFiscalizadoNome = (fiscalizacao: IFiscalizacao): string => {
  if (!fiscalizacao.fiscalizado) return 'Não informado';

  if (fiscalizacao.fiscalizado.usuario_sistema?.first_name) {
    return fiscalizacao.fiscalizado.usuario_sistema.first_name;
  }

  if (fiscalizacao.fiscalizado.nome_fantasia) {
    return fiscalizacao.fiscalizado.nome_fantasia;
  }

  if (fiscalizacao.fiscalizado.nome) {
    return fiscalizacao.fiscalizado.nome;
  }

  return 'Não informado';
};

function ModalEncerrarFiscalizacao({
  isOpen,
  onClose,
  onConfirm
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (decisao: boolean) => void;
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-6 w-6 text-blue-600" />
            Encerrar Fiscalização
          </CardTitle>
          <CardDescription>
            Selecione o resultado desta fiscalização
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Button
              onClick={() => onConfirm(true)}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Deferir - Fiscalização Concluída
            </Button>
            <Button
              onClick={() => onConfirm(false)}
              className="w-full bg-red-600 hover:bg-red-700 text-white"
            >
              <XCircle className="h-4 w-4 mr-2" />
              Cancelar - Fiscalização Interrompida
            </Button>
          </div>
          <Button
            onClick={onClose}
            variant="outline"
            className="w-full"
          >
            Cancelar
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export default function TelaProcessoFiscalizacao() {
  const { userRole } = useLayout();
  const isUsuarioExterno = userRole === "1";
  const [fiscalizacao, setFiscalizacao] = useState<IFiscalizacao | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalEncerrarOpen, setModalEncerrarOpen] = useState(false);
  const { id } = useParams();
  const router = useRouter();
  const fiscalizacaoService = new FiscalizacaoService();

  useEffect(() => {
    const loadFiscalizacao = async () => {
      if (!id) {
        setError("ID não fornecido");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const data = await fiscalizacaoService.getFiscalizacaoById(id as string);
        setFiscalizacao(data);
      } catch (error) {
        console.error("Erro ao carregar fiscalização:", error);
        setError("Erro ao carregar os dados da fiscalização");
      } finally {
        setLoading(false);
      }
    };

    loadFiscalizacao();
  }, [id]);

  const handleEncerrarFiscalizacao = async (decisao: boolean) => {
    if (!id || !fiscalizacao) return;

    try {
      await fiscalizacaoService.encerrarFiscalizacao(id as string, decisao);

      const updatedData = await fiscalizacaoService.getFiscalizacaoById(id as string);
      setFiscalizacao(updatedData);

      setModalEncerrarOpen(false);
    } catch (error) {
      console.error("Erro ao encerrar fiscalização:", error);
    }
  };

  useEffect(() => {
    if (fiscalizacao) {
    }
  }, [fiscalizacao]);

  const normalizeStatus = (status?: string): string => {
    if (!status) return '';
    return status
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '_');
  };

  const getStatusKey = (fisc: IFiscalizacao): 'em_andamento' | 'concluida' | 'cancelada' => {
    const key = normalizeStatus(fisc.status);

    if (key === 'concluida' || key === 'concluido') return 'concluida';
    if (key === 'cancelada' || key === 'cancelado') return 'cancelada';

    if (fisc.data_fim) return 'concluida';

    return 'em_andamento';
  };

  const getStatusColor = (fisc: IFiscalizacao) => {
    const key = getStatusKey(fisc);
    switch (key) {
      case 'concluida':
        return 'bg-green-100 text-green-800';
      case 'cancelada':
        return 'bg-red-100 text-red-800';
      case 'em_andamento':
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  const getStatusText = (fisc: IFiscalizacao) => {
    const key = getStatusKey(fisc);
    switch (key) {
      case 'concluida':
        return 'Concluída';
      case 'cancelada':
        return 'Cancelada';
      case 'em_andamento':
      default:
        return 'Em Andamento';
    }
  };

  const getStatusIcon = (fisc: IFiscalizacao) => {
    const key = getStatusKey(fisc);
    switch (key) {
      case 'concluida':
        return <CheckCircle className="h-4 w-4" />;
      case 'cancelada':
        return <XCircle className="h-4 w-4" />;
      case 'em_andamento':
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const isFiscalizacaoAtiva = fiscalizacao ? getStatusKey(fiscalizacao) === 'em_andamento' : true;
  const podeExportarDocumentos = fiscalizacao
    ? getStatusKey(fiscalizacao) === 'concluida' || fiscalizacao.decisao === true
    : false;

  if (loading) {
    return (
      <div className="bg-gray-50 min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-24 mb-6"></div>

            <div className="h-8 bg-gray-200 rounded w-1/3 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-24 bg-gray-200 rounded"></div>
              ))}
            </div>

            <div className="h-12 bg-gray-200 rounded mb-4"></div>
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

  if (!fiscalizacao) {
    return (
      <div className="bg-gray-50 min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle>Processo não encontrado</CardTitle>
            <CardDescription>
              O processo de fiscalização solicitado não foi encontrado.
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

  const tabs = [
    { value: "dados", label: "Dados Gerais", icon: ClipboardList, content: <Dados fiscalizacaoId={id as string} disabled={!isFiscalizacaoAtiva} /> },
    { value: "caderno", label: "Caderno de Campo", icon: NotebookPen, content: <CadernoCampo fiscalizacaoId={id as string} disabled={!isFiscalizacaoAtiva} /> },
    { value: "notificacao", label: "Termo de Notificação", icon: Bell, content: <TermoNotificacaoCampo fiscalizacaoId={id as string} disabled={!isFiscalizacaoAtiva} /> },
    { value: "advertencia", label: "Termo de Advertência", icon: Megaphone, content: <TermoAdvertenciaCampo fiscalizacaoId={id as string} disabled={!isFiscalizacaoAtiva} /> },
    { value: "infracao", label: "Auto de Infração", icon: Hammer, content: <AutoInfracaoCampo fiscalizacaoId={id as string} disabled={!isFiscalizacaoAtiva} /> },
    { value: "interdicao", label: "Interdição/Embargo", icon: PackageSearch, content: <AutoInterdicaoEmbargo fiscalizacaoId={id as string} disabled={!isFiscalizacaoAtiva} /> },
    { value: "apreensao", label: "Termo de Apreensão", icon: FileText, content: <TermoApreensao fiscalizacaoId={id as string} disabled={!isFiscalizacaoAtiva} /> },
  ];

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8 overflow-x-hidden w-full">
      <main className="max-w-7xl mx-auto w-full">
        <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6 gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl lg:text-3xl font-bold text-gray-800">
                Processo de Fiscalização
              </h1>
              <Badge variant="secondary" className={`flex items-center gap-2 ${getStatusColor(fiscalizacao)}`}>
                {getStatusIcon(fiscalizacao)}
                {getStatusText(fiscalizacao)}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-4 text-gray-600">
              <p className="flex items-center gap-2">
                <Building className="h-4 w-4" />
                Entidade: {renderSafeText(fiscalizacao.entidade?.nome)}
              </p>
              <p className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Fiscalizado: {getFiscalizadoNome(fiscalizacao)}
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Código: FISC-{fiscalizacao.id}
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            {podeExportarDocumentos && (
              <ExportarDocumentosFiscalizacao fiscalizacaoId={id as string} />
            )}
            <Button variant="outline" onClick={() => router.back()} className="lg:w-auto w-full">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar para a Lista
            </Button>
            {isFiscalizacaoAtiva && !isUsuarioExterno && (
              <Button
                onClick={() => setModalEncerrarOpen(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white lg:w-auto w-full"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Encerrar Fiscalização
              </Button>
            )}
          </div>
        </header>

        {!isFiscalizacaoAtiva && (
          <Card className="mb-6 border-l-4 border-l-yellow-500">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <AlertCircle className="h-5 w-5 text-yellow-600" />
                <div>
                  <p className="font-medium text-yellow-800">
                    Fiscalização Encerrada
                  </p>
                  <p className="text-sm text-yellow-700">
                    Esta fiscalização foi encerrada e não permite mais alterações.
                    {fiscalizacao.decisao === true && " Resultado: Concluída"}
                    {fiscalizacao.decisao === false && " Resultado: Cancelada"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card className="bg-white border-l-4 border-l-blue-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Data de Início
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-gray-900">
                {fiscalizacao.data_inicio}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-indigo-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Coordenadas (SIRGAS 2000)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm font-semibold text-gray-900">
                Latitude: {formatCoordenada(fiscalizacao.coordenadas?.latitude || fiscalizacao.coordenadas?.latitude)}
              </p>
              <p className="text-sm font-semibold text-gray-900">
                Longitude: {formatCoordenada(fiscalizacao.coordenadas?.longitude || fiscalizacao.coordenadas?.longitude)}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-green-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Data de Fim
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-gray-900">
                {fiscalizacao.data_fim
                  ? fiscalizacao.data_fim
                  : 'Em andamento'
                }
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-orange-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Última Atualização
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-gray-900">
                {new Date(fiscalizacao.updated_at).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
              </p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="dados" className="w-full">
          <div className="w-full overflow-x-auto pb-2">
            <TabsList className=" gap-2 rounded-lg bg-muted/40 ">
              {tabs.map(({ value, label, icon: Icon }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="flex items-center  whitespace-nowrap rounded-md text-sm font-medium transition-colors data-[state=active]:bg-blue-600 data-[state=active]:text-white"
                >
                  {Icon && <Icon className="h-4 w-4" />}
                  {label}

                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {tabs.map(tab => (
            <TabsContent key={tab.value} value={tab.value} className="mt-0">
              {tab.content}
            </TabsContent>
          ))}
        </Tabs>

        <ModalEncerrarFiscalizacao
          isOpen={modalEncerrarOpen}
          onClose={() => setModalEncerrarOpen(false)}
          onConfirm={handleEncerrarFiscalizacao}
        />
      </main>
    </div>
  );
}