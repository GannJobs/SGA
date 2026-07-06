"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, FileText, User, Calendar, Building, MapPin, Download, Mail, Phone, Home, Map, CheckCircle, FileCheck, DownloadCloud } from "lucide-react";
import { ParecerService, IParecerCompletoResponse, ICondicionanteAplicada, IDocumentacao, IVistoriaTecnica } from "@/services/parecer/ParecerService";
import GerarParecerButton from "@/components/gerar-parecer-button";
import { useLayout } from "@/componentes/ClientLayout";
import { downloadArquivoFromBackend } from "@/utils/getImageFromS3";

const parecerCache = new globalThis.Map<string, IParecerCompletoResponse>();
const parecerInFlight = new globalThis.Map<string, Promise<IParecerCompletoResponse | null>>();
const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

const IMPACTO_COLORS: Record<string, string> = {
  "C1": "bg-green-100 text-green-800 border-green-200",
  "C2": "bg-green-200 text-green-900 border-green-300",
  "C3": "bg-yellow-200 text-yellow-900 border-yellow-300",
  "C4": "bg-yellow-100 text-yellow-800 border-yellow-200",
  "C5": "bg-orange-200 text-orange-900 border-orange-300"
};

const PORTE_TEXT: Record<string, string> = {
  "P": "Porte Pequeno",
  "M": "Porte Médio",
  "G": "Porte Grande",
};

const TIPO_SOLICITACAO: Record<number, string> = {
  1: "Licenciamento Ambiental"
};

const TIPO_PROCESSO_LABEL: Record<number, string> = {
  1: "Licenciamento Ambiental"
};

const renderAtividade = (atividade: any) => {
  if (!atividade) return null;

  return (
    <div className="bg-gray-50 p-3 rounded-lg border space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <span className="text-sm text-gray-600">Código:</span>
        <span className="text-sm font-medium">{atividade.codigo || 'Não informado'}</span>

        <span className="text-sm text-gray-600">Classe:</span>
        <span className="text-sm font-medium">
          {atividade.classe?.nome || 'Não informado'}
        </span>

        <span className="text-sm text-gray-600">Grupo:</span>
        <span className="text-sm font-medium">
          {typeof atividade.grupo === 'object'
            ? atividade.grupo?.nome || 'Não informado'
            : atividade.grupo || 'Não informado'}
        </span>

        <span className="text-sm text-gray-600">PPG:</span>
        <span className="text-sm font-medium">{atividade.ppg || 'Não informado'}</span>

        <span className="text-sm text-gray-600">Nível:</span>
        <span className="text-sm font-medium">{atividade.nivel || 'Não informado'}</span>

        <span className="text-sm text-gray-600">Unidade:</span>
        <span className="text-sm font-medium">{atividade.unidade || 'Não informado'}</span>
      </div>

      {atividade.tipologias && atividade.tipologias.length > 0 && (
        <div>
          <span className="text-sm text-gray-600">Tipologias:</span>
          <div className="flex flex-wrap gap-1 mt-1">
            {atividade.tipologias.map((tipologia: any) => (
              <Badge key={tipologia.id} variant="outline" className="text-xs">
                {tipologia?.nome}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const getProcessoInfo = (parecerData: IParecerCompletoResponse) => {
  const parecer: any = parecerData.Parecer;

  if (parecer?.processo) {
    const processo = parecer.processo;
    const tipo = Number(parecer.tipo);
    const tipoMap: Record<number, string> = {
      1: "licenciamento"
    };

    return {
      tipo: tipoMap[tipo],
      codigo: processo.codigo_interno,
      atividade: tipo === 1 ? processo.atividade : TIPO_PROCESSO_LABEL[tipo] || "Processo Ambiental",
      descricao: processo.descricao_detalhada || processo.memorial_descritivo || "",
      status: processo.status || "Não informado",
      classe: processo.classe || "Não informado",
      porte: processo.porte || "Não informado",
      data_prazo: processo.data_prazo || processo.vencimento || null,
      created_at: processo.created_at || null,
      updated_at: processo.updated_at || null,
      requerente: processo.requerente || null,
      solicitacao: processo.solicitacao || {},
      area_total: processo.area_total || null,
      area_construida: processo.area_construida || null,
      area_ampliada: processo.area_ampliada || null,
      numero_lotes: processo.numero_lotes || null,
      coordenadas: processo.coordenadas || processo.solicitacao?.coordenadas || null,
      entidade: processo.entidade || parecer.entidade?.nome || "Não informado",
    };
  }

  if (parecer.licenciamento) {
    return {
      tipo: 'licenciamento',
      codigo: parecer.licenciamento.codigo_interno,
      atividade: parecer.licenciamento.atividade,
      descricao: parecer.licenciamento.descricao_detalhada,
      status: parecer.licenciamento.status,
      classe: parecer.licenciamento.classe,
      porte: parecer.licenciamento.porte,
      data_prazo: parecer.licenciamento.data_prazo,
      created_at: parecer.licenciamento.created_at,
      updated_at: parecer.licenciamento.updated_at,
      requerente: parecer.licenciamento.requerente,
      solicitacao: parecer.licenciamento.solicitacao,
      area_total: parecer.licenciamento.area_total,
      area_construida: parecer.licenciamento.area_construida,
      area_ampliada: parecer.licenciamento.area_ampliada,
      numero_lotes: parecer.licenciamento.numero_lotes,
      coordenadas: parecer.licenciamento.coordenadas,
      entidade: parecer.licenciamento.entidade
    };
  }
  return null;
};

export default function ParecerDetalhesPage() {
  const { userRole } = useLayout();
  const isTecnico = userRole === "2";

  if (!isTecnico) {
    return (
      <div className="p-6 text-sm text-gray-700">
        Você não tem permissão para visualizar os detalhes deste parecer.
      </div>
    );
  }

  const params = useParams();
  const router = useRouter();
  const [parecerData, setParecerData] = useState<IParecerCompletoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const parecerId = params.id as string;
  const parecerService = new ParecerService();

  useEffect(() => {
    if (parecerId) {

      const cached = parecerCache.get(parecerId);
      if (cached) {
        setParecerData(cached);
        setLoading(false);
        setError(null);
        return;
      }

      const inflight = parecerInFlight.get(parecerId);
      if (inflight) {
        setLoading(true);
        setError(null);
        inflight
          .then((data) => setParecerData(data))
          .catch((err) => {
            console.error("Erro ao carregar parecer (inflight):", err);
            setError("Erro ao carregar dados do parecer");
          })
          .finally(() => setLoading(false));
        return;
      }

      setLoading(true);
      setError(null);
      const promise = parecerService.getParecerById(parecerId)
        .then((data) => {
          if (data) parecerCache.set(parecerId, data);
          return data;
        })
        .catch((err) => {
          console.error("Erro ao carregar parecer:", err);
          setError("Erro ao carregar dados do parecer");
          return null;
        })
        .finally(() => {
          parecerInFlight.delete(parecerId);
        });

      parecerInFlight.set(parecerId, promise);

      promise.then((data) => setParecerData(data));
    }
  }, [parecerId]);

  const abrirNoGoogleMaps = (coordenadas: any) => {
    if (!coordenadas) return;

    let lat, lng;

    if (coordenadas.latitude && coordenadas.longitude) {
      lat = coordenadas.latitude;
      lng = coordenadas.longitude;
    } else if (coordenadas.lat && coordenadas.long) {
      lat = parseFloat(coordenadas.lat);
      lng = parseFloat(coordenadas.long);
    } else {
      return;
    }

    window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank');
  };

  const getStatusColor = (status: string) => {
    const statusLower = status.toLowerCase();

    if (statusLower.includes('deferido') && !statusLower.includes('in')) {
      return 'bg-green-100 text-green-800 border-green-200';
    } else if (statusLower.includes('análise') || statusLower.includes('analise')) {
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    } else if (statusLower.includes('indeferido')) {
      return 'bg-red-100 text-red-800 border-red-200';
    } else {
      return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatEndereco = (endereco: any) => {
    if (!endereco) return "Não informado";

    const parts = [
      endereco.logradouro,
      endereco.numero,
      endereco.bairro,
      endereco.cidade?.nome,
      endereco.estado?.nome,
      endereco.cep
    ].filter(Boolean);

    return parts.join(', ');
  };

  const formatarData = (dataString?: string | null): string => {
    if (!dataString) return "Não informado";

    try {

      if (typeof dataString === 'string' && dataString.includes('/')) {
        const [day, month, year] = dataString.split('/').map(Number);
        const date = new Date(year, month - 1, day);
        if (!isNaN(date.getTime())) {
          return date.toLocaleDateString('pt-BR');
        }
      }

      const date = new Date(dataString);
      if (!isNaN(date.getTime())) {
        return date.toLocaleDateString('pt-BR');
      }

      return dataString;
    } catch (error) {
      console.error('Erro ao formatar data:', error);
      return dataString;
    }
  };

  const handleDownload = async (arquivo: unknown, nomeArquivo: string) => {
    const ok = await downloadArquivoFromBackend(arquivo, nomeArquivo || "arquivo", API_BASE);
    if (!ok) {
      console.error("Erro ao fazer download");
    }
  };

  const downloadArquivo = (arquivo: unknown, nomeArquivo: string) => {
    void handleDownload(arquivo, nomeArquivo);
  };

  const renderCondicionantes = (condicionantes: ICondicionanteAplicada[]) => {
    if (!condicionantes || condicionantes.length === 0) {
      return <p className="text-gray-500">Nenhuma condicionante aplicada.</p>;
    }

    return (
      <div className="space-y-4">
        {condicionantes.map((condicionante) => (
          <div key={condicionante.id} className="border rounded-lg p-4 bg-white">
            <div className="flex justify-between items-start mb-2">
              <h4 className="font-semibold text-gray-800">{condicionante.condicionante.titulo}</h4>
              {condicionante.prazo && (
                <Badge variant="outline" className="bg-blue-50 text-blue-700">
                  Prazo: {condicionante.prazo} dias
                </Badge>
              )}
            </div>
            <p className="text-gray-600 text-sm">{condicionante.condicionante.descricao}</p>
          </div>
        ))}
      </div>
    );
  };

  const renderDocumentacao = (documentacao: IDocumentacao[], titulo: string) => {
    if (!documentacao || documentacao.length === 0) {
      return <p className="text-gray-500">Nenhum documento {titulo.toLowerCase()}.</p>;
    }

    return (
      <div className="space-y-3">
        {documentacao.map((doc) => (
          <div key={doc.id} className="flex justify-between items-center border rounded-lg p-3 bg-white">
            <div>
              <p className="font-medium text-gray-800">{doc.item}</p>
              <p className="text-sm text-gray-600">{doc.anexo?.nome}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadArquivo(doc.anexo, doc.anexo?.nome)}
              className="flex items-center gap-1"
            >
              <DownloadCloud className="h-3 w-3" />
              Baixar
            </Button>
          </div>
        ))}
      </div>
    );
  };

  const renderVistoriaTecnica = (vistoria: IVistoriaTecnica) => {
    if (!vistoria) return null;

    const checklistPreenchido = JSON.parse(vistoria.checklist_preenchido || '[]');

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <span className="font-medium text-gray-500 block">Data da Vistoria</span>
            <p className="text-gray-800">
              {formatarData(vistoria.data_vistoria)}
            </p>
          </div>
          <div>
            <span className="font-medium text-gray-500 block">Contato no Local</span>
            <p className="text-gray-800">{vistoria.contato_relacionado}</p>
          </div>
        </div>

        <div>
          <span className="font-medium text-gray-500 block">Autor da Vistoria</span>
          <p className="text-gray-800">{vistoria.autor_nome}</p>
        </div>

        {vistoria.observacoes && (
          <div>
            <span className="font-medium text-gray-500 block">Observações da Vistoria</span>
            <p className="text-gray-800 bg-gray-50 p-3 rounded-lg border">{vistoria.observacoes}</p>
          </div>
        )}

        {checklistPreenchido.length > 0 && (
          <div>
            <span className="font-medium text-gray-500 block mb-3">Checklist da Vistoria</span>
            <div className="space-y-3">
              {checklistPreenchido.map((item: any) => (
                <div key={item.id} className="border rounded-lg p-3 bg-white">
                  <p className="font-medium text-gray-800 mb-2">{item.pergunta}</p>
                  <div className="flex items-center gap-2">
                    <Badge
                      className={
                        item.resposta === 'Sim' ? 'bg-green-100 text-green-800' :
                          item.resposta === 'Não' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                      }
                    >
                      {item.resposta}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {vistoria.anexos && vistoria.anexos.length > 0 && (
          <div>
            <span className="font-medium text-gray-500 block mb-3">Anexos da Vistoria</span>
            <div className="space-y-2">
              {vistoria.anexos.map((anexo: any, index: number) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  onClick={() => downloadArquivo(anexo, anexo?.nome)}
                  className="flex items-center gap-1"
                >
                  <DownloadCloud className="h-3 w-3" />
                  {anexo?.nome}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="flex items-center gap-4">
              <div className="h-8 w-8 bg-gray-200 rounded"></div>
              <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            </div>
            <div className="h-96 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !parecerData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 p-6">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            {error || "Parecer não encontrado"}
          </h1>
          <Button onClick={() => router.push('/pareceres')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar para a lista
          </Button>
        </div>
      </div>
    );
  }

  const processoInfo = getProcessoInfo(parecerData);
  if (!processoInfo) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 p-6">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Dados do processo não disponíveis
          </h1>
          <Button onClick={() => router.push('/pareceres')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar para a lista
          </Button>
        </div>
      </div>
    );
  }

  const parecer = parecerData.Parecer;
  const condicionantes = parecerData.Condicionantes || [];
  const documentacaoAnalisada = parecerData["Documentacao analisada"] || [];
  const documentacaoApensada = parecerData["Documentacao Apensada"] || [];
  const vistoriaTecnica = parecerData["Vistoria Tecnica"];

  const geobahiaUrl = processoInfo.solicitacao?.geobahia || null;
  const tipoInfo = { nome: 'Licença', label: 'licenciamento', statusLabel: 'do Licenciamento' };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => router.push('/pareceres')}
              className="bg-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Parecer Técnico #{parecer.id}
              </h1>
              <p className="text-gray-600 mt-1">
                {`${tipoInfo.nome} #${processoInfo.codigo}`} - {processoInfo.entidade}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <GerarParecerButton
              parecerId={parecerId}
              variant="default"
              size="default"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Parecer Técnico
                </CardTitle>
                <CardDescription>
                  Análise técnica do processo de {tipoInfo.label} ambiental
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex justify-between items-center pb-4 border-b">
                  <span className="font-semibold text-gray-500 text-xl">
                    Status {tipoInfo.statusLabel}
                  </span>
                  <Badge className={`px-3 py-2 text-base font-semibold ${getStatusColor(processoInfo.status)}`}>
                    {processoInfo.status}
                  </Badge>
                </div>

                <div>
                  <span className="font-medium text-gray-500 block mb-2">Observações Técnicas</span>
                  <div
                    className="bg-gray-50 p-4 rounded-lg border min-h-[120px] prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: parecer.observacoes || "Nenhuma observação registrada." }}
                  />
                </div>

                <div>
                  <span className="font-medium text-gray-500 block mb-2">Parecer Final</span>
                  <div
                    className="bg-blue-50 p-4 rounded-lg border min-h-[120px] prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: parecer.parecer_final || "Nenhum parecer final registrado." }}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                  <div>
                    <span className="font-medium text-gray-500 block">Autor do Parecer</span>
                    <p className="text-gray-800 font-semibold">
                      {parecer.autor.usuario_sistema.first_name} {parecer.autor.usuario_sistema.last_name}
                    </p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-500 block">Data do Parecer</span>
                    <p className="text-gray-800">
                      {formatarData(parecer.data)}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <span className="font-medium text-gray-500 block mb-2">Fases do Empreendimento</span>
                  {(() => {
                    const fasesApi: string[] = Array.isArray((parecer as any).fase_empreendimento)
                      ? (parecer as any).fase_empreendimento.filter((f: any) => typeof f === 'string' && f.trim() !== '')
                      : [];

                    const nomesFases = [
                      { label: 'Localização', value: 'localizacao' },
                      { label: 'Implantação', value: 'implantacao' },
                      { label: 'Operação', value: 'operacao' }
                    ];

                    if (fasesApi.length === 0) {
                      return <span className="text-gray-400">Não informado</span>;
                    }

                    return (
                      <div className="space-y-1 text-sm text-gray-800">
                        <div className="flex flex-col gap-1">
                          {nomesFases.map(fase => (
                            <span key={fase.value}>
                              ({fasesApi.includes(fase.value) ? 'X' : ' '}) {fase.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {(parecer as any).coautores && (parecer as any).coautores.length > 0 && (
                  <div className="pt-4 border-t">
                    <span className="font-medium text-gray-500 block mb-2">Coautores</span>
                    <div className="space-y-2">
                      {(parecer as any).coautores.map((c: any) => {
                        const nome =
                          c?.autor?.nome_fantasia ||
                          (c?.autor?.usuario_sistema?.first_name || c?.autor?.usuario_sistema?.last_name
                            ? `${c?.autor?.usuario_sistema?.first_name ?? ''} ${c?.autor?.usuario_sistema?.last_name ?? ''}`.trim()
                            : '') ||
                          c?.autor?.cpf ||
                          'Coautor';

                        return (
                          <div key={c?.id ?? nome} className="bg-gray-50 p-3 rounded-lg border">
                            <div className="font-semibold text-gray-800">{nome}</div>
                            {c?.autor?.cpf && (
                              <div className="text-sm text-gray-600">CPF: {c.autor.cpf}</div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Dados da Solicitação
                </CardTitle>
                <CardDescription>
                  Informações da solicitação original
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="font-medium text-gray-500 block">Nº da Solicitação</span>
                    <p className="text-gray-800 font-semibold">{processoInfo.solicitacao.id}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-500 block">Tipo de Solicitação</span>
                    <p className="text-gray-800">{TIPO_SOLICITACAO[processoInfo.solicitacao.tipo] || `Tipo ${processoInfo.solicitacao.tipo}`}</p>
                  </div>
                </div>

                <div>
                  <span className="font-medium text-gray-500 block">Descrição da Solicitação</span>
                  <div
                    className="bg-gray-50 p-3 rounded-lg border prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: processoInfo.solicitacao.descricao || "Nenhuma descrição informada." }}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="font-medium text-gray-500 block">Requerente</span>
                    <p className="text-gray-800">{processoInfo.solicitacao.requerente}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-500 block">Avaliador</span>
                    <p className="text-gray-800">{processoInfo.solicitacao.avaliador || "Não informado"}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="font-medium text-gray-500 block">Data de Criação</span>
                    <p className="text-gray-800">
                      {formatarData(processoInfo.solicitacao.created_at)}
                    </p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-500 block">Última Atualização</span>
                    <p className="text-gray-800">
                      {formatarData(processoInfo.solicitacao.updated_at)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building className="h-5 w-5" />
                  Dados {tipoInfo.statusLabel}
                </CardTitle>
                <CardDescription>
                  Informações detalhadas do processo
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="font-medium text-gray-500 block">
                      Código {tipoInfo.statusLabel}
                    </span>
                    <p className="text-gray-800 font-semibold">{processoInfo.codigo}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-500 block">Entidade</span>
                    <p className="text-gray-800">{processoInfo.entidade}</p>
                  </div>
                </div>

                {processoInfo.tipo === 'licenciamento' && processoInfo.atividade && (
                  <>
                    <div>
                      <span className="font-medium text-gray-500 block">Atividade de Enquadramento</span>
                      {renderAtividade(processoInfo.atividade)}
                    </div>
                  </>
                )}

                {processoInfo.coordenadas && (
                  <div>
                    <span className="font-medium text-gray-500 block">Coordenadas Geográficas (SIRGAS 2000)</span>
                    <div className="flex items-center gap-2">
                      <span className="text-gray-800">
                        {processoInfo.coordenadas.latitude || processoInfo.coordenadas.lat}, {processoInfo.coordenadas.longitude || processoInfo.coordenadas.long}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => abrirNoGoogleMaps(processoInfo.coordenadas)}
                        className="flex items-center gap-1"
                      >
                        <MapPin className="h-3 w-3" />
                        Ver no Maps
                      </Button>
                    </div>
                  </div>
                )}

                {geobahiaUrl && (
                  <div>
                    <span className="font-medium text-gray-500 block">Documento Geobahia</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownload(geobahiaUrl, 'documento-geobahia')}
                      className="flex items-center gap-1"
                    >
                      <Download className="h-3 w-3" />
                      Baixar Geobahia
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5" />
                  Condicionantes Aplicadas
                </CardTitle>
                <CardDescription>
                  Condicionantes técnicas aplicadas ao processo
                </CardDescription>
              </CardHeader>
              <CardContent>
                {renderCondicionantes(condicionantes)}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileCheck className="h-5 w-5" />
                  Documentação Analisada
                </CardTitle>
                <CardDescription>
                  Documentos analisados durante o processo técnico
                </CardDescription>
              </CardHeader>
              <CardContent>
                {renderDocumentacao(documentacaoAnalisada, "analisada")}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Documentação Apensada
                </CardTitle>
                <CardDescription>
                  Documentos apensados ao processo
                </CardDescription>
              </CardHeader>
              <CardContent>
                {renderDocumentacao(documentacaoApensada, "apensada")}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  {processoInfo.requerente ? 'Requerente' : 'Requerente'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {processoInfo.requerente ? (
                  <>
                    <div>
                      <span className="text-sm font-medium text-gray-500">Nome</span>
                      <p className="text-gray-800">
                        {processoInfo.requerente.usuario_sistema.first_name} {processoInfo.requerente.usuario_sistema.last_name}
                      </p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-500">
                        {processoInfo.requerente.cnpj ? 'CNPJ' : 'CPF'}
                      </span>
                      <p className="text-gray-800">
                        {processoInfo.requerente.cnpj || processoInfo.requerente.cpf}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-800">{processoInfo.requerente.usuario_sistema.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-800">
                        {processoInfo.requerente.contato.telefone} / {processoInfo.requerente.contato.celular}
                      </span>
                    </div>
                  </>
                ) : (
                  <div>
                    <span className="text-sm font-medium text-gray-500">Documento</span>
                    <p className="text-gray-800">{processoInfo.solicitacao.requerente}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Home className="h-5 w-5" />
                  Endereço do Empreendimento
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-start gap-2">
                  <Map className="h-4 w-4 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-800">{formatEndereco(processoInfo.solicitacao.endereco)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Datas
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <span className="text-sm font-medium text-gray-500">Data do Parecer</span>
                  <p className="text-gray-800">
                    {formatarData(parecer.data)}
                  </p>
                </div>
                {processoInfo.data_prazo && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">Prazo do Processo</span>
                    <p className="text-gray-800">
                      {formatarData(processoInfo.data_prazo)}
                    </p>
                  </div>
                )}
                {processoInfo.created_at && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">Criação do Processo</span>
                    <p className="text-gray-800">
                      {formatarData(processoInfo.created_at)}
                    </p>
                  </div>
                )}
                {processoInfo.updated_at && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">Última Atualização</span>
                    <p className="text-gray-800">
                      {formatarData(processoInfo.updated_at)}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Autor do Parecer
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <span className="text-sm font-medium text-gray-500">Nome</span>
                  <p className="text-gray-800">
                    {parecer.autor.usuario_sistema.first_name} {parecer.autor.usuario_sistema.last_name}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-gray-400" />
                  <span className="text-sm text-gray-800">
                    {parecer.autor.contato.telefone} / {parecer.autor.contato.celular}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}