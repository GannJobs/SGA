"use client";

import { useState, useEffect, ChangeEvent } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import TipTapEditor from "@/componentes/TipTapEditor";
import { Badge } from "@/components/ui/badge";
import { Plus, Save, X, FileText, CheckCircle, XCircle, Loader2, AlertTriangle, DollarSign, ChevronDown, ChevronUp, Clock, Download, Paperclip, Shield } from "lucide-react";
import { MultaService, IMulta } from "@/services/multa/MultaService";
import { ContestacaoService, IContestacaoMulta } from "@/services/multa/ContestacaoService";
import { toast } from "react-toastify";
import { useLayout } from "@/componentes/ClientLayout";
import { downloadArquivoFromBackend } from "@/utils/getImageFromS3";

interface ContestacaoProps {
  multaId: string;
}

export default function Contestacao({ multaId }: ContestacaoProps) {
  const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
  const { userRole } = useLayout();
  const isUsuarioExterno = userRole === "1";
  const [multa, setMulta] = useState<IMulta | null>(null);
  const [contestacoes, setContestacoes] = useState<IContestacaoMulta[]>([]);
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [decidindo, setDecidindo] = useState<string | null>(null);


  const [justificativa, setJustificativa] = useState("");
  const [arquivoContestacao, setArquivoContestacao] = useState<File | null>(null);


  const [mostrarModalDecisao, setMostrarModalDecisao] = useState<number | null>(null);
  const [mostrarModalResposta, setMostrarModalResposta] = useState<number | null>(null);
  const [justificativaDecisao, setJustificativaDecisao] = useState("");
  const [arquivoDecisao, setArquivoDecisao] = useState<File | null>(null);
  const [tipoDecisao, setTipoDecisao] = useState<'APROVAR' | 'REJEITAR' | null>(null);

  const [contestacaoExpandida, setContestacaoExpandida] = useState<number | null>(null);

  const multaService = new MultaService();
  const contestacaoService = new ContestacaoService();

  const renderizarAnexo = (anexo: any, tipo: string) => {
    if (!anexo) return null;

    const handleDownload = async () => {
      const ok = await downloadArquivoFromBackend(
        anexo,
        anexo?.nome || `Anexo ${tipo}`,
        API_BASE
      );
      if (!ok) {
        toast.error("Não foi possível baixar o anexo.");
      }
    };

    return (
      <div className="flex items-center gap-2 p-2 bg-gray-50 rounded border">
        <Paperclip className="h-4 w-4 text-gray-500" />
        <span className="text-sm text-gray-700 flex-1">
          {anexo.nome || `Anexo ${tipo}`}
        </span>
        <Button
          size="sm"
          variant="outline"
          onClick={() => void handleDownload()}
        >
          <Download className="h-3 w-3 mr-1 cursor-pointer" />
          Baixar
        </Button>
      </div>
    );
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'aprovada':
        return 'bg-green-100 text-green-800';
      case 'rejeitada':
        return 'bg-red-100 text-red-800';
      case 'pendente':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'aprovada':
        return <CheckCircle className="h-4 w-4" />;
      case 'rejeitada':
        return <XCircle className="h-4 w-4" />;
      case 'pendente':
        return <Clock className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [multaData, contestacoesData] = await Promise.all([
          multaService.getMultaById(multaId),
          contestacaoService.getContestacoes(multaId)
        ]);

        setMulta(multaData);
        setContestacoes(contestacoesData);

        if (contestacoesData.length > 0) {
          setContestacaoExpandida(contestacoesData[0].id);
        }
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [multaId]);

  const contestacaoAtual = contestacoes.length > 0 ? contestacoes[contestacoes.length - 1] : null;

  const renderConteudoOrganizado = (conteudo?: string) => {
    if (!conteudo) return null;
    const temHTML = /<\w+[^>]*>/.test(conteudo);
    return temHTML ? (
      <div
        className="tiptap-content text-sm text-gray-700"
        dangerouslySetInnerHTML={{ __html: conteudo }}
      />
    ) : (
      <p className="text-sm text-gray-700 whitespace-pre-wrap">{conteudo}</p>
    );
  };

  const handleCriarContestacao = async () => {
    if (!justificativa.trim()) {
      toast.warning("Digite a justificativa para a contestação");
      return;
    }

    setSalvando(true);
    try {
      const novaContestacao = await contestacaoService.contestarMulta(
        multaId,
        justificativa,
        arquivoContestacao || undefined
      );

      setContestacoes(prev => [...prev, novaContestacao]);
      setEditando(false);
      setJustificativa("");
      setArquivoContestacao(null);

      const multaAtualizada = await multaService.getMultaById(multaId);
      setMulta(multaAtualizada);

      setContestacaoExpandida(novaContestacao.id);

      toast.success("Contestação enviada com sucesso!");
    } catch (error) {
      console.error('Erro ao criar contestação:', error);
    } finally {
      setSalvando(false);
    }
  };

  const handleDecisaoContestacao = async (contestacaoId: number, aprovada: boolean) => {
    setDecidindo(contestacaoId.toString());
    try {

      const texto = aprovada ?
        (justificativaDecisao || "Contestação aprovada") :
        justificativaDecisao;

      const contestacaoAtualizada = await contestacaoService.decidirContestacao(
        contestacaoId,
        aprovada,
        texto,
        arquivoDecisao || undefined
      );

      setContestacoes(prev =>
        prev.map(contest =>
          contest.id === contestacaoAtualizada.id ? contestacaoAtualizada : contest
        )
      );

      const multaAtualizada = await multaService.getMultaById(multaId);
      setMulta(multaAtualizada);

      setMostrarModalResposta(null);
      setJustificativaDecisao("");
      setArquivoDecisao(null);
      setTipoDecisao(null);

      toast.success(`Contestação ${aprovada ? 'aprovada' : 'rejeitada'} com sucesso!`);
    } catch (error) {
      console.error('Erro ao decidir contestação:', error);
      toast.error("Erro ao registrar decisão");
    } finally {
      setDecidindo(null);
    }
  };

  const handleIniciarContestacao = () => {
    setJustificativa("");
    setArquivoContestacao(null);
    setEditando(true);
  };

  const handleCancelarContestacao = () => {
    setJustificativa("");
    setArquivoContestacao(null);
    setEditando(false);
  };

  const handlePagarMulta = async () => {
    try {
      await contestacaoService.pagarMulta(multaId);
      const multaAtualizada = await multaService.getMultaById(multaId);
      setMulta(multaAtualizada);
      toast.success("Pagamento registrado com sucesso!");
    } catch (error) {
      console.error('Erro ao registrar pagamento:', error);
    }
  };

  const handleArquivoContestacaoChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setArquivoContestacao(e.target.files[0]);
    }
  };

  const handleArquivoDecisaoChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setArquivoDecisao(e.target.files[0]);
    }
  };

  const handleAbrirModalResposta = (contestacaoId: number, tipo: 'APROVAR' | 'REJEITAR') => {
    setTipoDecisao(tipo);
    setMostrarModalDecisao(null);
    setMostrarModalResposta(contestacaoId);
    setJustificativaDecisao("");
    setArquivoDecisao(null);
  };

  const toggleContestacaoExpandida = (id: number) => {
    setContestacaoExpandida(prev => prev === id ? null : id);
  };


  const podeContestar =
    multa?.status === 'PENDENTE' &&
    (!contestacaoAtual || contestacaoAtual.status === 'REJEITADA');

  const podePagar = !isUsuarioExterno && contestacaoAtual?.status === 'APROVADA';

  const podeDecidir = (contestacao: IContestacaoMulta) =>
    contestacao.status === 'PENDENTE';

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-200 rounded w-1/4"></div>
            <div className="space-y-2">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            </div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Contestação da Multa
            </CardTitle>
            <CardDescription>
              Sistema de contestação e análise de recursos
            </CardDescription>
          </div>
          <div className="flex items-center gap-3">
            {podePagar && (
              <Button onClick={handlePagarMulta} className="bg-green-600 hover:bg-green-700">
                <DollarSign className="h-4 w-4 mr-2" />
                Registrar Pagamento
              </Button>
            )}

            {!editando && podeContestar && (
              <Button onClick={handleIniciarContestacao}>
                <Plus className="h-4 w-4 mr-2" />
                {contestacoes.length > 0 ? 'Nova Contestação' : 'Contestar Multa'}
              </Button>
            )}

            {editando && (
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleCancelarContestacao}>
                  <X className="h-4 w-4 mr-2" />
                  Cancelar
                </Button>
                <Button onClick={handleCriarContestacao} disabled={salvando}>
                  {salvando ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  {salvando ? "Enviando..." : "Enviar Contestação"}
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <Card className={
          contestacaoAtual?.status === 'APROVADA' ? "bg-green-50 border-green-200" :
            contestacaoAtual?.status === 'REJEITADA' ? "bg-orange-50 border-orange-200" :
              contestacaoAtual?.status === 'PENDENTE' ? "bg-blue-50 border-blue-200" :
                "bg-gray-50"
        }>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${contestacaoAtual?.status === 'APROVADA' ? "bg-green-100" :
                contestacaoAtual?.status === 'REJEITADA' ? "bg-orange-100" :
                  contestacaoAtual?.status === 'PENDENTE' ? "bg-blue-100" :
                    "bg-gray-100"
                }`}>
                <FileText className={`h-5 w-5 ${contestacaoAtual?.status === 'APROVADA' ? "text-green-600" :
                  contestacaoAtual?.status === 'REJEITADA' ? "text-orange-600" :
                    contestacaoAtual?.status === 'PENDENTE' ? "text-blue-600" :
                      "text-gray-600"
                  }`} />
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">
                  {contestacaoAtual?.status === 'APROVADA'
                    ? 'Contestação Aprovada - Aguardando Pagamento'
                    : contestacaoAtual?.status === 'REJEITADA'
                      ? 'Contestação Rejeitada'
                      : contestacaoAtual?.status === 'PENDENTE'
                        ? 'Contestação em Análise'
                        : 'Nenhuma Contestação Enviada'
                  }
                </h4>
                <p className="text-sm text-gray-600 mt-1">
                  {contestacaoAtual?.status === 'APROVADA'
                    ? 'Sua contestação foi aprovada. Você pode realizar o pagamento da multa.'
                    : contestacaoAtual?.status === 'REJEITADA'
                      ? 'Sua contestação foi rejeitada. Você pode enviar uma nova contestação se desejar.'
                      : contestacaoAtual?.status === 'PENDENTE'
                        ? 'Aguardando análise técnica da contestação.'
                        : 'Você pode contestar esta multa apresentando sua justificativa.'
                  }
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {editando && (
          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="text-lg">
                {contestacoes.length > 0 ? 'Nova Contestação' : 'Contestar Multa'}
              </CardTitle>
              <CardDescription>
                Descreva detalhadamente os motivos para contestar esta multa
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="justificativa">Justificativa da Contestação *</Label>
                  <div className="mt-2">
                    <TipTapEditor
                      value={justificativa}
                      onChange={setJustificativa}
                      placeholder="Descreva os motivos para contestar a multa, apresentando fatos, documentos e argumentos que fundamentem seu pedido..."
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="arquivo">Anexo (Opcional)</Label>
                  <input
                    type="file"
                    id="arquivo"
                    onChange={handleArquivoContestacaoChange}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 mt-1"
                  />
                  {arquivoContestacao && (
                    <p className="text-sm text-green-600 mt-1">
                      Arquivo selecionado: {arquivoContestacao.name}
                    </p>
                  )}
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-yellow-800">Atenção</h4>
                      <p className="text-sm text-yellow-700 mt-1">
                        Ao enviar esta contestação, a multa terá seu status alterado para "CONTESTADA"
                        e aguardará análise técnica. Você será notificado sobre o resultado da análise.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {contestacoes.length > 0 && (
          <div className="mt-6 space-y-4">
            <h3 className="text-lg font-semibold">
              Histórico de Contestações ({contestacoes.length})
            </h3>

            {contestacoes.map((contestacao, index) => (
              <Card key={contestacao.id} className={
                contestacao.id === contestacaoExpandida ? "border-blue-300" : ""
              }>
                <CardContent className="p-0">
                  <div
                    className="p-4 cursor-pointer hover:bg-gray-50 flex justify-between items-center"
                    onClick={() => toggleContestacaoExpandida(contestacao.id)}
                  >
                    <div className="flex items-center gap-3">
                      <Badge variant="secondary" className={getStatusColor(contestacao.status)}>
                        {getStatusIcon(contestacao.status)}
                        {contestacao.status}
                      </Badge>
                      <div>
                        <p className="font-medium">
                          Contestação #{contestacoes.length - index} - {new Date(contestacao.data_contestacao).toLocaleDateString('pt-BR')}
                        </p>
                        <p className="text-sm text-gray-500">
                          Enviada em {new Date(contestacao.created_at).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {!isUsuarioExterno && podeDecidir(contestacao) && (
                        <Button
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMostrarModalDecisao(contestacao.id);
                          }}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Tomar Decisão
                        </Button>
                      )}
                      {contestacao.id === contestacaoExpandida ? (
                        <ChevronUp className="h-4 w-4 text-gray-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                  </div>

                  {contestacao.id === contestacaoExpandida && (
                    <div className="px-4 pb-4 border-t">
                      <div className="mt-4 space-y-4">
                        <div>
                          <Label className="text-sm font-medium">Justificativa da Contestação</Label>
                          <div className="p-3 bg-gray-50 rounded-lg border mt-1 min-h-[80px]">
                            {renderConteudoOrganizado(contestacao.justificativa)}
                          </div>
                        </div>

                        {contestacao.documento_justificativa && (
                          <div>
                            <Label className="text-sm font-medium">Anexo da Contestação</Label>
                            {renderizarAnexo(contestacao.documento_justificativa, 'contestação')}
                          </div>
                        )}

                        {contestacao.resposta !== null && contestacao.resposta !== undefined && (
                          <div className="space-y-3">
                            <Label className="text-sm font-medium">Decisão Técnica</Label>
                            <div className="p-3 bg-gray-50 rounded-lg border">
                              {contestacao.retorno && (
                                <div className="mt-3">
                                  <Label className="text-sm font-medium">Justificativa da Decisão</Label>
                                  <div className="mt-1 p-2 bg-white rounded border">
                                    {renderConteudoOrganizado(contestacao.retorno)}
                                  </div>
                                </div>
                              )}

                              {contestacao.documento_retorno && (
                                <div className="mt-3">
                                  <Label className="text-sm font-medium">Anexo da Decisão</Label>
                                  {renderizarAnexo(contestacao.documento_retorno, 'decisão')}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {contestacoes.length === 0 && !editando && podeContestar && (
          <div className="text-center py-8 border-2 border-dashed rounded-lg mt-4">
            <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="font-medium text-lg mb-2">Nenhuma contestação enviada</p>
            <p className="text-sm text-gray-600 mb-4">
              Se você discorda da aplicação desta multa, clique no botão abaixo para enviar uma contestação.
            </p>
          </div>
        )}

        {!isUsuarioExterno && mostrarModalDecisao && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-2xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5" />
                  Tomar Decisão sobre Contestação
                </CardTitle>
                <CardDescription>
                  Analise a contestação e tome uma decisão
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium">Justificativa da Contestação</Label>
                    <div className="p-3 bg-gray-50 rounded-lg border mt-1 min-h-[80px]">
                      {renderConteudoOrganizado(contestacoes.find(c => c.id === mostrarModalDecisao)?.justificativa)}
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4 border-t">
                    <Button
                      variant="outline"
                      onClick={() => setMostrarModalDecisao(null)}
                      className="flex-1"
                    >
                      <X className="h-4 w-4 mr-2" />
                      Cancelar
                    </Button>
                    <Button
                      className="flex-1 bg-red-600 hover:bg-red-700"
                      onClick={() => handleAbrirModalResposta(mostrarModalDecisao, 'REJEITAR')}
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Rejeitar Contestação
                    </Button>
                    <Button
                      className="flex-1 bg-green-600 hover:bg-green-700"
                      onClick={() => handleAbrirModalResposta(mostrarModalDecisao, 'APROVAR')}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Aprovar Contestação
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {!isUsuarioExterno && mostrarModalResposta && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-2xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {tipoDecisao === 'APROVAR' ?
                    <CheckCircle className="h-5 w-5 text-green-600" /> :
                    <XCircle className="h-5 w-5 text-red-600" />
                  }
                  {tipoDecisao === 'APROVAR' ? 'Aprovar Contestação' : 'Rejeitar Contestação'}
                </CardTitle>
                <CardDescription>
                  {tipoDecisao === 'APROVAR'
                    ? 'Você pode adicionar uma justificativa e anexar documentos (opcionais)'
                    : 'Informe o motivo da rejeição (obrigatório) e anexe documentos (opcional)'
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium">
                      Justificativa {tipoDecisao === 'REJEITAR' && '*'}
                    </Label>
                    <Textarea
                      value={justificativaDecisao}
                      onChange={e => setJustificativaDecisao(e.target.value)}
                      placeholder={
                        tipoDecisao === 'APROVAR'
                          ? 'Justificativa da aprovação (opcional)...'
                          : 'Descreva detalhadamente o motivo da rejeição...'
                      }
                      className="mt-1 min-h-[120px]"
                    />
                  </div>

                  <div>
                    <Label className="text-sm font-medium">Documentos Apensados (Opcional)</Label>
                    <input
                      type="file"
                      onChange={handleArquivoDecisaoChange}
                      className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                    {arquivoDecisao && (
                      <p className="text-sm text-green-600 mt-1">
                        Arquivo selecionado: {arquivoDecisao.name}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-3 pt-4 border-t">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setMostrarModalResposta(null);
                        setJustificativaDecisao("");
                        setArquivoDecisao(null);
                        setTipoDecisao(null);
                      }}
                      className="flex-1"
                    >
                      <X className="h-4 w-4 mr-2" />
                      Cancelar
                    </Button>
                    <Button
                      className={`flex-1 text-white ${tipoDecisao === 'APROVAR'
                        ? 'bg-green-600 hover:bg-green-700'
                        : 'bg-red-600 hover:bg-red-700'
                        }`}
                      onClick={() => handleDecisaoContestacao(
                        mostrarModalResposta,
                        tipoDecisao === 'APROVAR'
                      )}
                      disabled={
                        (tipoDecisao === 'REJEITAR' && !justificativaDecisao.trim()) ||
                        decidindo === mostrarModalResposta.toString()
                      }
                    >
                      {decidindo === mostrarModalResposta.toString() ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : tipoDecisao === 'APROVAR' ? (
                        <CheckCircle className="h-4 w-4 mr-2" />
                      ) : (
                        <XCircle className="h-4 w-4 mr-2" />
                      )}
                      {decidindo === mostrarModalResposta.toString()
                        ? "Processando..."
                        : tipoDecisao === 'APROVAR'
                          ? "Confirmar Aprovação"
                          : "Confirmar Rejeição"
                      }
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </CardContent>
    </Card>
  );
}