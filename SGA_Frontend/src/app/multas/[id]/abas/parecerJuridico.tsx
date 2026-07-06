"use client";

import { useState, useEffect, ChangeEvent } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Plus, Edit, Save, X, FileText, Calendar, User, Scale, Loader2, CheckCircle, AlertCircle, Download, Paperclip } from "lucide-react";
import { MultaService, IMulta } from "@/services/multa/MultaService";
import { ParecerJuridicoService, IParecerJuridico } from "@/services/multa/ParecerJuridicoService";
import { ContestacaoService } from "@/services/multa/ContestacaoService";
import { toast } from "react-toastify";
import { useLayout } from "@/componentes/ClientLayout";
import { downloadArquivoFromBackend } from "@/utils/getImageFromS3";

interface ParecerJuridicoProps {
  multaId: string;
}

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

export default function ParecerJuridico({ multaId }: ParecerJuridicoProps) {
  const { userRole } = useLayout();
  const isUsuarioExterno = userRole === "1";
  
  const [multa, setMulta] = useState<IMulta | null>(null);
  const [parecer, setParecer] = useState<IParecerJuridico | null>(null);
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [formData, setFormData] = useState({
    data_parecer: '',
    advogado_responsavel: ''
  });
  const [arquivoParecer, setArquivoParecer] = useState<File | null>(null);

  const multaService = new MultaService();
  const parecerService = new ParecerJuridicoService();
  const contestacaoService = new ContestacaoService();

  const handleDownload = async (arquivo: unknown, nomeArquivo: string) => {
    const ok = await downloadArquivoFromBackend(arquivo, nomeArquivo || "parecer-juridico", API_BASE);
    if (!ok) {
      toast.error("Erro ao fazer download do arquivo");
    }
  };

  const renderizarAnexo = (anexo: any) => {
    if (!anexo || (!anexo.arquivo && !anexo.reference_id)) return null;

    return (
      <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg border">
        <Paperclip className="h-4 w-4 text-gray-500" />
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-700">
            {anexo.nome || 'Parecer Jurídico'}
          </p>
          <p className="text-xs text-gray-500">
            Anexo do parecer jurídico
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => void handleDownload(anexo, anexo.nome || "parecer-juridico")}
        >
          <Download className="h-3 w-3 mr-1" />
          Baixar
        </Button>
      </div>
    );
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [multaData, parecerData] = await Promise.all([
          multaService.getMultaById(multaId),
          parecerService.getParecerJuridico(multaId)
        ]);

        setMulta(multaData);
        setParecer(parecerData);


        const hoje = new Date().toISOString().split('T')[0];
        setFormData({
          data_parecer: hoje,
          advogado_responsavel: parecerData?.advogado_responsavel || ''
        });
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [multaId]);

  const handleCriarOuEditar = async () => {
    if (!formData.data_parecer || !formData.advogado_responsavel.trim()) {
      toast.warning("Preencha a data e o nome do advogado responsável");
      return;
    }

    setSalvando(true);
    try {
      if (parecer) {

        const parecerAtualizado = await parecerService.updateParecerJuridico(
          multaId,
          formData.data_parecer,
          formData.advogado_responsavel,
          arquivoParecer
        );
        setParecer(parecerAtualizado);
        toast.success("Parecer jurídico atualizado com sucesso!");
      } else {

        const novoParecer = await parecerService.createParecerJuridico(
          multaId,
          formData.data_parecer,
          formData.advogado_responsavel,
          arquivoParecer
        );
        setParecer(novoParecer);
        toast.success("Parecer jurídico criado com sucesso!");
      }
      setEditando(false);
      setArquivoParecer(null);
    } catch (error) {
      console.error('Erro ao salvar parecer:', error);
      toast.error("Erro ao salvar parecer jurídico");
    } finally {
      setSalvando(false);
    }
  };

  const handleDecisaoContestacao = async (aprovada: boolean) => {
    if (!multa?.contestacao) return;

    try {
      const contestacaoAtual = multa.contestacao;
      await contestacaoService.decidirContestacao(
        contestacaoAtual.id,
        aprovada,
        `Decisão baseada no parecer jurídico de ${formData.data_parecer}`
      );


      const multaAtualizada = await multaService.getMultaById(multaId);
      setMulta(multaAtualizada);

      toast.success(`Contestação ${aprovada ? 'aprovada' : 'rejeitada'} com sucesso!`);
    } catch (error) {
      console.error('Erro ao decidir contestação:', error);
      toast.error("Erro ao registrar decisão");
    }
  };

  const handleIniciarEdicao = () => {
    setEditando(true);
  };

  const handleCancelarEdicao = () => {
    if (parecer) {
      setFormData({
        data_parecer: parecer.data_parecer,
        advogado_responsavel: parecer.advogado_responsavel
      });
    } else {

      const hoje = new Date().toISOString().split('T')[0];
      setFormData({
        data_parecer: hoje,
        advogado_responsavel: ''
      });
    }
    setArquivoParecer(null);
    setEditando(false);
  };

  const handleArquivoChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setArquivoParecer(e.target.files[0]);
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

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Scale className="h-5 w-5" />
              Parecer Jurídico
            </CardTitle>
            <CardDescription>
              Documentação jurídica da análise da multa
            </CardDescription>
          </div>
          {!editando && !isUsuarioExterno && (
            <Button variant="outline" onClick={handleIniciarEdicao}>
              {parecer ? <Edit className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
              {parecer ? 'Editar Parecer' : 'Criar Parecer'}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {!parecer && !editando ? (
          <div className="text-center py-12 text-gray-500 border-2 border-dashed rounded-lg">
            <Scale className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="font-medium text-lg mb-2">Nenhum parecer jurídico criado</p>
            <p className="text-sm mb-4">
              {multa?.status === 'CONTESTADA'
                ? 'Esta multa foi contestada e aguarda análise jurídica.'
                : 'Crie um parecer jurídico para análise desta multa.'
              }
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {editando && (
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={handleCancelarEdicao}>
                  <X className="h-4 w-4 mr-2" />
                  Cancelar
                </Button>
                <Button onClick={handleCriarOuEditar} disabled={salvando}>
                  {salvando ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  {salvando ? "Salvando..." : parecer ? "Atualizar Parecer" : "Criar Parecer"}
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="data_parecer" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Data do Parecer *
                </Label>
                {editando ? (
                  <Input
                    id="data_parecer"
                    type="date"
                    value={formData.data_parecer}
                    onChange={(e) => setFormData(prev => ({ ...prev, data_parecer: e.target.value }))}
                  />
                ) : (
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <p className="text-sm font-medium">
                      {parecer ? parecer.data_parecer : '-'}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="advogado_responsavel" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Advogado Responsável *
                </Label>
                {editando ? (
                  <Input
                    id="advogado_responsavel"
                    value={formData.advogado_responsavel}
                    onChange={(e) => setFormData(prev => ({ ...prev, advogado_responsavel: e.target.value }))}
                    placeholder="Nome do advogado responsável"
                  />
                ) : (
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <p className="text-sm font-medium">
                      {parecer?.advogado_responsavel || 'Não informado'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="anexo" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Documento do Parecer {!parecer && editando && '(Opcional)'}
              </Label>

              {editando ? (
                <div className="space-y-2">
                  <input
                    type="file"
                    id="anexo"
                    onChange={handleArquivoChange}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  />
                  {arquivoParecer && (
                    <p className="text-sm text-green-600">
                      Arquivo selecionado: {arquivoParecer.name}
                    </p>
                  )}
                  {parecer?.anexo && !arquivoParecer && (
                    <p className="text-sm text-gray-500">
                      Arquivo atual mantido: {parecer.anexo.nome}
                    </p>
                  )}
                </div>
              ) : (
                parecer?.anexo ? (
                  renderizarAnexo(parecer.anexo)
                ) : (
                  <div className="p-4 bg-gray-50 rounded-lg border text-center">
                    <p className="text-sm text-gray-500">
                      Nenhum documento anexado
                    </p>
                  </div>
                )
              )}
            </div>

            {parecer && !editando && (
              <div className="border-t pt-4 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                  <div>
                    <span className="font-medium">Criado em:</span>{' '}
                    {parecer.created_at}
                  </div>
                  <div>
                    <span className="font-medium">Última atualização:</span>{' '}
                    {parecer.updated_at}
                  </div>
                </div>
              </div>
            )}

            {parecer && multa?.contestacao?.status === 'PENDENTE' && !editando && !isUsuarioExterno && (
              <Card className="bg-blue-50 border-blue-200">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertCircle className="h-5 w-5" />
                    Decisão da Contestação
                  </CardTitle>
                  <CardDescription>
                    Com base no parecer jurídico, defina a decisão sobre a contestação
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex gap-3">
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => handleDecisaoContestacao(true)}
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Aprovar Contestação
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                        onClick={() => handleDecisaoContestacao(false)}
                      >
                        <X className="h-4 w-4 mr-2" />
                        Rejeitar Contestação
                      </Button>
                    </div>

                    <div className="text-sm text-blue-700">
                      <strong>Status atual:</strong> Contestação {multa.contestacao.status.toLowerCase()} -
                      Aguardando decisão com base no parecer jurídico.
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}