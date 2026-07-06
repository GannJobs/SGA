"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import TipTapEditor from "@/componentes/TipTapEditor";
import { Label } from "@/components/ui/label";
import { Calendar, FileText, User, Building, Edit, Save, X, CheckCircle, XCircle, AlertTriangle, Activity, ClipboardList, DollarSign, BookText, Leaf } from "lucide-react";
import { SolicitacaoService } from "@/services/solicitacao/SolicitacaoService";
import { EnderecoSolicitacaoService, IEndereco } from "@/services/solicitacao/EnderecoSolicitacaoService";
import { toast } from "react-toastify";
import EnderecoCard from "@/componentes/EnderecoCard";
import SolicitacoesAssociadas from "@/componentes/SolicitacoesAssociadas";

interface SolicitacaoProps {
  solicitacaoId: string;
  userRole: number;
}

export default function Solicitacao({ solicitacaoId, userRole }: SolicitacaoProps) {
  const [solicitacao, setSolicitacao] = useState<any | null>(null);
  const [endereco, setEndereco] = useState<IEndereco | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingEndereco, setLoadingEndereco] = useState(true);
  const [editando, setEditando] = useState(false);
  const [descricaoEditada, setDescricaoEditada] = useState("");
  const [tipoEditado, setTipoEditado] = useState<number>(1);
  const [salvando, setSalvando] = useState(false);
  const [mapeamento, setMapeamento] = useState<any>(null);
  const [dadosCompletos, setDadosCompletos] = useState<any>(null);
  const solicitacaoService = new SolicitacaoService();
  const enderecoService = new EnderecoSolicitacaoService();

  const loadData = async () => {
    setLoading(true);
    try {

      const data = await solicitacaoService.getSolicitacaoById(solicitacaoId);

      const buffer = data.Solicitacao;

      const bufferMapeamento = data?.mapeamento;

      setSolicitacao(buffer);
      setDescricaoEditada(data?.descricao || "");
      setTipoEditado(data?.tipo || 1);
      setMapeamento(bufferMapeamento);
      setDadosCompletos(data);

      if (data) {
        const enderecoData = await enderecoService.getEnderecoBySolicitacao(solicitacaoId);
        setEndereco(enderecoData);
      }
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setLoading(false);
      setLoadingEndereco(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [solicitacaoId]);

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
    if (!status) return <AlertTriangle className="h-4 w-4" />;

    switch (status) {
      case 'Deferido':
        return <CheckCircle className="h-4 w-4" />;
      case 'Indeferido':
        return <XCircle className="h-4 w-4" />;
      case 'Aguardando Pagamento':
        return <DollarSign className="h-4 w-4" />;
      case 'Em Análise':
      default:
        return <AlertTriangle className="h-4 w-4" />;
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
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dataString;
    }
  };

  const podeEditar = userRole === 2 && solicitacao?.status === 'Em Análise';
  const podeEditarTipo = solicitacao?.tipo !== 2 && solicitacao?.tipo !== 3 && solicitacao?.tipo !== 4 && podeEditar;

  const handleIniciarEdicao = () => {
    setDescricaoEditada(solicitacao?.descricao || "");
    setTipoEditado(solicitacao?.tipo || 1);
    setEditando(true);
  };

  const handleCancelarEdicao = () => {
    setDescricaoEditada(solicitacao?.descricao || "");
    setTipoEditado(solicitacao?.tipo || 1);
    setEditando(false);
  };

  const handleSalvar = async () => {
    if (!solicitacao) return;

    setSalvando(true);
    try {
      const dataAtualizada = await solicitacaoService.updateSolicitacao(
        solicitacaoId,
        {
          descricao: descricaoEditada,
          tipo: tipoEditado
        }
      );

      if (dataAtualizada) {

        const dataCompleta = await solicitacaoService.getSolicitacaoById(solicitacaoId);
        setSolicitacao(dataCompleta?.Solicitacao ?? null);
        setDadosCompletos(dataCompleta ?? null);

        setDescricaoEditada(dataCompleta?.Solicitacao?.descricao ?? "");
        setTipoEditado(dataCompleta?.Solicitacao?.tipo ?? 1);
        setMapeamento(dataCompleta?.mapeamento ?? null);
        setEditando(false);
        toast.success("Solicitação atualizada com sucesso!");
      }
    } catch (error) {
      console.error("Erro ao salvar solicitação:", error);
    } finally {
      setSalvando(false);
    }
  };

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

  if (!solicitacao) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-gray-500">Dados não encontrados</p>
        </CardContent>
      </Card>
    );
  }

  const renderEnquadramento = () => {
    if (!dadosCompletos?.enquadramento || solicitacao?.tipo !== 1) return null;

    const { enquadramento } = dadosCompletos;
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Enquadramento Técnico
          </CardTitle>
          <CardDescription>
            Dados de enquadramento para licenciamento ambiental
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-500">Atividade</Label>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-sm font-medium text-gray-900">
                  {enquadramento?.atividade?.classe?.codigo || 'Não informado'}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-500">Classe</Label>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <Badge className="bg-blue-100 text-blue-800 text-sm font-medium">
                  {enquadramento.classe || 'Não informado'}
                </Badge>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-500">Porte</Label>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-sm font-medium text-gray-900">
                  {enquadramento.porte || 'Não informado'}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-500">Quantidade</Label>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-sm font-medium text-gray-900">
                  {enquadramento.quantidade || 'Não informado'}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Dados da Solicitação
            </CardTitle>
            <div className="flex gap-2">
              {!editando ? (
                <>
                  {podeEditar && (
                    <Button variant="outline" onClick={handleIniciarEdicao}>
                      <Edit className="h-4 w-4 mr-2" />
                      Editar
                    </Button>
                  )}
                </>
              ) : (
                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleCancelarEdicao}>
                    <X className="h-4 w-4 mr-2" />
                    Cancelar
                  </Button>
                  <Button onClick={handleSalvar} disabled={salvando}>
                    <Save className="h-4 w-4 mr-2" />
                    {salvando ? "Salvando..." : "Salvar"}
                  </Button>
                </div>
              )}
            </div>
          </div>
          <CardDescription>
            Informações principais da solicitação de processo ambiental
            {solicitacao.status !== 'Em Análise' && (
              <span className="ml-2 text-orange-600 font-medium">
                • Solicitação {solicitacao.status === 'Deferido' ? 'deferida' : solicitacao.status === 'Indeferido' ? 'indeferida' : 'com status definido'} - não é possível editar
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-500">Status</label>
              <div className="mt-1">
                <Badge className={getStatusColor(solicitacao.status)}>
                  <span className="flex items-center gap-1">
                    {getStatusIcon(solicitacao.status)}
                    {getStatusLabel(solicitacao.status)}
                  </span>
                </Badge>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Tipo de Solicitação</label>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Badge className={getTipoColor(solicitacao.tipo)}>
                  <span className="flex items-center gap-1">
                    {getTipoIcon(solicitacao.tipo)}
                    {getTipoLabel(solicitacao.tipo)}
                  </span>
                </Badge>

                {dadosCompletos?.enquadramento?.tipo_nome && (
                  <Badge className="bg-gray-100 text-gray-800 border border-dashed border-gray-300">
                    <span className="flex items-center gap-1">
                      <Activity className="h-4 w-4" />
                      {dadosCompletos.enquadramento.tipo_nome}
                    </span>
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <User className="h-4 w-4" />
                Requerente
              </label>
              <p className="mt-1 text-sm text-gray-900">
                {solicitacao.requerente_nome || `${solicitacao.requerente}`}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <Building className="h-4 w-4" />
                Entidade
              </label>
              <p className="mt-1 text-sm text-gray-900">
                {solicitacao.entidade_nome || `${solicitacao.entidade}`}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Data de Criação
              </label>
              <p className="mt-1 text-sm text-gray-900">
                {formatarData(solicitacao.created_at)}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Última Atualização
              </label>
              <p className="mt-1 text-sm text-gray-900">
                {formatarData(solicitacao.updated_at)}
              </p>
            </div>
          </div>

          {solicitacao.avaliador && (
            <div>
              <label className="text-sm font-medium text-gray-500">Avaliador</label>
              <p className="mt-1 text-sm text-gray-900">
                {solicitacao.avaliador_nome || `${solicitacao.avaliador}`}
              </p>
            </div>
          )}

          <div>
            <label className="text-sm font-medium text-gray-500">Descrição</label>
            {editando ? (
              <div className="mt-2">
                <TipTapEditor
                  value={descricaoEditada}
                  onChange={setDescricaoEditada}
                  placeholder="Descreva detalhadamente a solicitação..."
                />
              </div>
            ) : (
              <div className="mt-2 p-4 bg-gray-50 rounded-lg border">
                {solicitacao.descricao ? (
                  <div
                    className="tiptap-content text-gray-700"
                    dangerouslySetInnerHTML={{ __html: solicitacao.descricao_html || solicitacao.descricao }}
                  />
                ) : (
                  <p className="text-sm text-gray-700">Nenhuma descrição informada.</p>
                )}
              </div>
            )}
          </div>

          {solicitacao.apa !== undefined && solicitacao.apa !== null && (
            <div className={`flex items-start gap-3 rounded-lg border p-3 ${solicitacao.apa ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50'}`}>
              <Leaf className={`h-4 w-4 mt-0.5 shrink-0 ${solicitacao.apa ? 'text-green-700' : 'text-gray-400'}`} />
              <div>
                <p className="text-sm font-medium text-gray-700">APA — Área de Proteção Ambiental</p>
                <p className={`text-sm mt-0.5 font-semibold ${solicitacao.apa ? 'text-green-700' : 'text-gray-500'}`}>
                  {solicitacao.apa ? 'Sim — O empreendimento está inserido em APA' : 'Não — O empreendimento não está em APA'}
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {dadosCompletos.Solicitacao?.SolicitacoesAssociadas && (
        <SolicitacoesAssociadas relacionamento={dadosCompletos.Solicitacao?.SolicitacoesAssociadas} />
      )}

      {solicitacao.tipo === 1 && renderEnquadramento()}

      <EnderecoCard
        endereco={endereco}
        loadingEndereco={loadingEndereco}
        solicitacao={solicitacao}
        mapeamento={mapeamento}
      />
    </div>
  );
}