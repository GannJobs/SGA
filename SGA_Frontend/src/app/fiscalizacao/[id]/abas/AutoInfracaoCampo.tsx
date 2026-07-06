"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import TipTapEditor from "@/componentes/TipTapEditor";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Save, X, Calendar, CheckCircle, XCircle, Loader2, AlertTriangle, DollarSign } from "lucide-react";
import { AutoInfracaoService, IAutoInfracao } from "@/services/fiscalizacao/AutoInfracaoService";
import { toast } from "react-toastify";
import { useLayout } from "@/componentes/ClientLayout";

interface AutoInfracaoCampoProps {
  fiscalizacaoId: string;
  disabled?: boolean;
}

export default function AutoInfracaoCampo({ fiscalizacaoId, disabled = false }: AutoInfracaoCampoProps) {
  const { userRole } = useLayout();
  const isUsuarioExterno = userRole === "1";

  const [autoInfracao, setAutoInfracao] = useState<IAutoInfracao | null>(null);
  const [autosInfracao, setAutosInfracao] = useState<IAutoInfracao[]>([]);
  const [autoSelecionadoId, setAutoSelecionadoId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState(false);
  const [criandoNovo, setCriandoNovo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [formData, setFormData] = useState({
    data_lavratura: '',
    artigos_infraccionados: '',
    descricao_fatos: '',
    valor_multa_base: '',
    corrigido: undefined as boolean | undefined
  });

  const autoInfracaoService = new AutoInfracaoService();

  const toCurrencyInputRaw = (value?: number | null) => {
    if (value === undefined || value === null || Number.isNaN(Number(value))) return '';
    return Math.round(Number(value) * 100).toString();
  };

  const parseCurrencyInputToNumber = (value: string) => {
    const onlyNumbers = value.replace(/\D/g, '');
    if (!onlyNumbers) return undefined;
    return Number(onlyNumbers) / 100;
  };

  useEffect(() => {
    const loadAutoInfracao = async () => {
      setLoading(true);
      try {
        const lista = await autoInfracaoService.getAutosInfracao(fiscalizacaoId);

        setAutosInfracao(lista);

        const ultimo = lista.length > 0 ? lista[lista.length - 1] : null;
        setAutoInfracao(ultimo);
        setAutoSelecionadoId(ultimo ? ultimo.id : null);

        if (ultimo) {
          setFormData({
            data_lavratura: normalizeDateForInput(ultimo.data_lavratura),
            artigos_infraccionados: ultimo.artigos_infraccionados,
            descricao_fatos: ultimo.descricao_fatos,
            valor_multa_base: toCurrencyInputRaw(ultimo.valor_multa_base),
            corrigido: ultimo.corrigido ?? undefined
          });
        } else {
          setFormData({
            data_lavratura: '',
            artigos_infraccionados: '',
            descricao_fatos: '',
            valor_multa_base: '',
            corrigido: undefined
          });
        }
      } catch (error) {
        console.error('Erro ao carregar auto de infração:', error);
      } finally {
        setLoading(false);
      }
    };

    loadAutoInfracao();
  }, [fiscalizacaoId]);

  const handleCriarOuEditar = async () => {
    if (disabled) return;

    if (!formData.data_lavratura || !formData.artigos_infraccionados || !formData.descricao_fatos) {
      toast.warning("Preencha todos os campos obrigatórios");
      return;
    }

    setSalvando(true);
    try {
      if (autoInfracao && !criandoNovo) {

        const dadosAtualizacao = {
          artigos_infraccionados: formData.artigos_infraccionados,
          data_lavratura: formData.data_lavratura,
          descricao_fatos: formData.descricao_fatos,
          valor_multa_base: parseCurrencyInputToNumber(formData.valor_multa_base),
          corrigido: formData.corrigido
        };

        const autoAtualizado = await autoInfracaoService.updateAutoInfracao(autoInfracao.id, dadosAtualizacao);
        setAutoInfracao(autoAtualizado);
        setAutosInfracao(prev => prev.map(a => a.id === autoAtualizado.id ? autoAtualizado : a));
      } else {

        const dadosCriacao = {
          data_lavratura: formData.data_lavratura,
          artigos_infraccionados: formData.artigos_infraccionados,
          descricao_fatos: formData.descricao_fatos,
          valor_multa_base: parseCurrencyInputToNumber(formData.valor_multa_base)
        };

        const novoAuto = await autoInfracaoService.createAutoInfracao(
          fiscalizacaoId,
          dadosCriacao
        );
        setAutoInfracao(novoAuto);
        setAutosInfracao(prev => [...prev, novoAuto]);
        setAutoSelecionadoId(novoAuto.id);
      }
      setEditando(false);
      setCriandoNovo(false);
    } catch (error) {
      console.error('Erro ao salvar auto de infração:', error);
      toast.error("Erro ao salvar auto de infração");
    } finally {
      setSalvando(false);
    }
  };

  const handleIniciarEdicao = (novo: boolean = !autoInfracao) => {
    if (disabled) return;

    if (novo) {
      setFormData({
        data_lavratura: '',
        artigos_infraccionados: '',
        descricao_fatos: '',
        valor_multa_base: '',
        corrigido: undefined
      });
      setCriandoNovo(true);
    } else if (autoInfracao) {
      setFormData({
        data_lavratura: normalizeDateForInput(autoInfracao.data_lavratura),
        artigos_infraccionados: autoInfracao.artigos_infraccionados,
        descricao_fatos: autoInfracao.descricao_fatos,
        valor_multa_base: toCurrencyInputRaw(autoInfracao.valor_multa_base),
        corrigido: autoInfracao.corrigido ?? undefined
      });
      setCriandoNovo(false);
    }

    setEditando(true);
  };

  const handleCancelarEdicao = () => {
    if (autoInfracao && !criandoNovo) {
      setFormData({
        data_lavratura: normalizeDateForInput(autoInfracao.data_lavratura),
        artigos_infraccionados: autoInfracao.artigos_infraccionados,
        descricao_fatos: autoInfracao.descricao_fatos,
        valor_multa_base: toCurrencyInputRaw(autoInfracao.valor_multa_base),
        corrigido: autoInfracao.corrigido ?? undefined
      });
    } else {
      setFormData({
        data_lavratura: '',
        artigos_infraccionados: '',
        descricao_fatos: '',
        valor_multa_base: '',
        corrigido: undefined
      });
    }
    setCriandoNovo(false);
    setEditando(false);
  };

  const handleSelecionarAuto = (id: number) => {
    const selecionado = autosInfracao.find(a => a.id === id) || null;
    setAutoInfracao(selecionado);
    setAutoSelecionadoId(selecionado ? selecionado.id : null);

    if (selecionado) {
      setFormData({
        data_lavratura: normalizeDateForInput(selecionado.data_lavratura),
        artigos_infraccionados: selecionado.artigos_infraccionados,
        descricao_fatos: selecionado.descricao_fatos,
        valor_multa_base: toCurrencyInputRaw(selecionado.valor_multa_base),
        corrigido: selecionado.corrigido ?? undefined
      });
      setCriandoNovo(false);
      setEditando(false);
    }
  };

  const normalizeDateForInput = (value?: string | null) => {
    if (!value) return '';

    const raw = value.split('T')[0].trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      return raw;
    }

    const matchSlash = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (matchSlash) {
      const [, d, m, y] = matchSlash;
      return `${y}-${m}-${d}`;
    }

    const matchDash = raw.match(/^(\d{2})-(\d{2})-(\d{4})$/);
    if (matchDash) {
      const [, d, m, y] = matchDash;
      return `${y}-${m}-${d}`;
    }

    return raw;
  };

  const formatDateForDisplay = (value?: string | null) => {
    if (!value) return '';

    const raw = value.split('T')[0].trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const [y, m, d] = raw.split('-');
      return `${d}/${m}/${y}`;
    }

    const matchSlash = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (matchSlash) {
      const [, d, m, y] = matchSlash;
      return `${d}/${m}/${y}`;
    }

    const matchDash = raw.match(/^(\d{2})-(\d{2})-(\d{4})$/);
    if (matchDash) {
      const [, d, m, y] = matchDash;
      return `${d}/${m}/${y}`;
    }

    return raw;
  };

  const getStatusColor = (corrigido?: boolean | null) => {
    if (corrigido === true) return 'bg-green-100 text-green-800';
    if (corrigido === false) return 'bg-red-100 text-red-800';
    return 'bg-orange-100 text-orange-800';
  };

  const getStatusText = (corrigido?: boolean | null) => {
    if (corrigido === true) return 'Infração Corrigida';
    if (corrigido === false) return 'Infração Pendente';
    return 'Aguardando Análise';
  };

  const renderTecnicoNome = (tecnico: any) => {
    if (typeof tecnico === 'string') return tecnico;
    return tecnico?.nome || 'Não informado';
  };

  const formatCurrency = (value: string) => {

    const onlyNumbers = value.replace(/\D/g, '');

    if (!onlyNumbers) return '';

    const number = parseFloat(onlyNumbers) / 100;
    return number.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  };

  const handleValorChange = (value: string) => {

    const rawValue = value.replace(/\D/g, '');
    setFormData(prev => ({
      ...prev,
      valor_multa_base: rawValue
    }));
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
              <AlertTriangle className="h-5 w-5" />
              Auto de Infração
            </CardTitle>
            <CardDescription>
              Lavratura de auto de infração por descumprimento da legislação ambiental
            </CardDescription>
          </div>
          <div className="flex items-center gap-3">
            {autoInfracao && (
              <Badge variant="secondary" className={getStatusColor(autoInfracao.corrigido)}>
                {autoInfracao.corrigido === true ? (
                  <CheckCircle className="h-3 w-3 mr-1" />
                ) : autoInfracao.corrigido === false ? (
                  <XCircle className="h-3 w-3 mr-1" />
                ) : null}
                {getStatusText(autoInfracao.corrigido)}
              </Badge>
            )}
            {autosInfracao.length > 1 && !editando && (
              <div className="flex flex-col mr-3 text-xs text-gray-600">
                <select
                  className="border rounded px-2 py-1 text-xs bg-white"
                  value={autoSelecionadoId ?? ''}
                  onChange={(e) => handleSelecionarAuto(Number(e.target.value))}
                  disabled={disabled}
                >
                  {autosInfracao.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.created_at} - {getStatusText(a.corrigido)}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {!editando && !disabled && !isUsuarioExterno ? (
              autoInfracao ? (
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => handleIniciarEdicao(false)}>
                    <Edit className="h-4 w-4 mr-2" />
                    Editar auto atual
                  </Button>
                  <Button onClick={() => handleIniciarEdicao(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Novo auto
                  </Button>
                </div>
              ) : (
                <Button variant="outline" onClick={() => handleIniciarEdicao(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Lavrar Auto
                </Button>
              )
            ) : editando ? (
              <div className="flex gap-2">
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
                  {salvando ? "Salvando..." : "Salvar Auto"}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {!autoInfracao && !editando ? (
          <div className="text-center py-12 text-gray-500 border-2 border-dashed rounded-lg">
            <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="font-medium text-lg mb-2">Nenhum auto de infração lavrado</p>
            <p className="text-sm mb-4">Clique em "Lavrar Auto" para registrar um auto de infração</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="data_lavratura" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Data de Lavratura *
                </Label>
                {editando ? (
                  <Input
                    id="data_lavratura"
                    type="date"
                    value={formData.data_lavratura}
                    onChange={(e) => setFormData(prev => ({ ...prev, data_lavratura: e.target.value }))}

                  />
                ) : (
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <p className="text-sm">
                      {autoInfracao ? formatDateForDisplay(autoInfracao.data_lavratura) : '-'}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="valor_multa_base" className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Valor da Multa Base
                </Label>
                {editando ? (
                  <Input
                    id="valor_multa_base"
                    type="text"
                    value={formatCurrency(formData.valor_multa_base)}
                    onChange={(e) => handleValorChange(e.target.value)}
                    placeholder="R$ 0,00"
                  />
                ) : (
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <p className="text-sm font-medium">
                      {autoInfracao?.valor_multa_base
                        ? autoInfracao.valor_multa_base.toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL'
                        })
                        : 'Não definido'
                      }
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="artigos_infraccionados">Artigos e Dispositivos Legais Infraccionados</Label>
              {editando ? (
                <TipTapEditor
                  value={formData.artigos_infraccionados}
                  onChange={(val) => setFormData(prev => ({ ...prev, artigos_infraccionados: val }))}
                  placeholder="Cite os artigos, leis, decretos ou normas técnicas que foram descumpridos..."
                />
              ) : (
                <div className="p-3 bg-gray-50 rounded-lg border min-h-[80px]">
                  {autoInfracao?.artigos_infraccionados ? (
                    <div
                      className="tiptap-content text-gray-700"
                      dangerouslySetInnerHTML={{ __html: autoInfracao.artigos_infraccionados }}
                    />
                  ) : (
                    <p className="text-sm text-gray-500">Não informado</p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="descricao_fatos">Descrição Detalhada dos Fatos</Label>
              {editando ? (
                <TipTapEditor
                  value={formData.descricao_fatos}
                  onChange={(val) => setFormData(prev => ({ ...prev, descricao_fatos: val }))}
                  placeholder="Descreva minuciosamente os fatos constatados, incluindo local, horário, equipamentos utilizados, testemunhas, etc..."
                />
              ) : (
                <div className="p-3 bg-gray-50 rounded-lg border min-h-[150px]">
                  {autoInfracao?.descricao_fatos ? (
                    <div
                      className="tiptap-content text-gray-700"
                      dangerouslySetInnerHTML={{ __html: autoInfracao.descricao_fatos }}
                    />
                  ) : (
                    <p className="text-sm text-gray-500">Não informado</p>
                  )}
                </div>
              )}
            </div>

            {autoInfracao && (
              <div className="space-y-2">
                <Label>Status da Infração</Label>
                {editando ? (
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="corrigido"
                        className="h-4 w-4 accent-green-600"
                        checked={formData.corrigido === true}
                        onChange={() => setFormData(prev => ({ ...prev, corrigido: true }))}
                      />
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>Corrigida</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="corrigido"
                        className="h-4 w-4 accent-red-600"
                        checked={formData.corrigido === false}
                        onChange={() => setFormData(prev => ({ ...prev, corrigido: false }))}
                      />
                      <XCircle className="h-4 w-4 text-red-600" />
                      <span>Pendente</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <Input
                        type="radio"
                        name="corrigido"
                        className="h-4 w-4 accent-gray-500"
                        checked={formData.corrigido === undefined}
                        onChange={() => setFormData(prev => ({ ...prev, corrigido: undefined }))}
                      />
                      <span>Em Análise</span>
                    </label>
                  </div>
                ) : (
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <Badge variant="secondary" className={getStatusColor(autoInfracao.corrigido)}>
                      {getStatusText(autoInfracao.corrigido)}
                    </Badge>
                  </div>
                )}
              </div>
            )}

            {autoInfracao?.valor_multa_base && (
              <Card className="bg-blue-50 border-blue-200">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <DollarSign className="h-5 w-5" />
                    Informações da Multa
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                      <Label className="text-sm font-medium">Valor Base</Label>
                      <p className="text-lg font-bold text-blue-700">
                        {autoInfracao.valor_multa_base.toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL'
                        })}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label className="text-sm font-medium">Status</Label>
                      <Badge variant="outline" className="bg-white">
                        {autoInfracao.corrigido ? 'Multa Cancelada' : 'Multa Pendente'}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {autoInfracao && !editando && (
              <div className="border-t pt-4 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                  <div>
                    <span className="font-medium">Técnico responsável:</span>{' '}
                    {renderTecnicoNome(autoInfracao.tecnico)}
                  </div>
                  <div>
                    <span className="font-medium">Criado em:</span>{' '}
                    {autoInfracao.created_at}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}