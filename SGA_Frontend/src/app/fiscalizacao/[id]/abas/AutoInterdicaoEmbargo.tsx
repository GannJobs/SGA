"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import TipTapEditor from "@/componentes/TipTapEditor";
import { AlertTriangle, Calendar, CheckCircle, Edit, Loader2, Plus, Save, X, XCircle } from "lucide-react";
import { AutoInterdicaoService, IAutoInterdicao } from "@/services/fiscalizacao/AutoInterdicaoService";
import { toast } from "react-toastify";
import { useLayout } from "@/componentes/ClientLayout";

interface AutoInterdicaoEmbargoProps {
  fiscalizacaoId: string;
  disabled?: boolean;
}

export default function AutoInterdicaoEmbargo({ fiscalizacaoId, disabled = false }: AutoInterdicaoEmbargoProps) {
  const { userRole } = useLayout();
  const isUsuarioExterno = userRole === "1";

  const [autosInterdicao, setAutosInterdicao] = useState<IAutoInterdicao[]>([]);
  const [autoInterdicao, setAutoInterdicao] = useState<IAutoInterdicao | null>(null);
  const [autoSelecionadoId, setAutoSelecionadoId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState(false);
  const [criandoNovo, setCriandoNovo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [formData, setFormData] = useState({
    data_interdicao: "",
    prazo_regularizacao: "",
    escopo_interdicao: "",
    medidas_necessarias: "",
    corrigido: undefined as boolean | undefined
  });

  const service = new AutoInterdicaoService();

  useEffect(() => {
    const carregarAutos = async () => {
      setLoading(true);
      try {
        const lista = await service.getAutosInterdicao(fiscalizacaoId);
        setAutosInterdicao(lista);

        if (lista && lista.length > 0) {
          const ultimo = lista[lista.length - 1];
          setAutoInterdicao(ultimo);
          setAutoSelecionadoId(ultimo.id);
          setFormData({
            data_interdicao: normalizeDateForInput(ultimo.data_interdicao),
            prazo_regularizacao: normalizeDateForInput(ultimo.prazo_regularizacao),
            escopo_interdicao: ultimo.escopo_interdicao || "",
            medidas_necessarias: ultimo.medidas_necessarias || "",
            corrigido: ultimo.corrigido ?? undefined
          });
        } else {
          setAutoInterdicao(null);
          setAutoSelecionadoId(null);
          setFormData({
            data_interdicao: "",
            prazo_regularizacao: "",
            escopo_interdicao: "",
            medidas_necessarias: "",
            corrigido: undefined
          });
        }
      } catch (error) {
        console.error("Erro ao carregar autos de interdição/embargo:", error);
      } finally {
        setLoading(false);
      }
    };

    carregarAutos();
  }, [fiscalizacaoId]);

  const handleSelecionarAuto = (id: number) => {
    const selecionado = autosInterdicao.find(a => a.id === id) || null;
    setAutoInterdicao(selecionado);
    setAutoSelecionadoId(selecionado ? selecionado.id : null);

    if (selecionado) {
      setFormData({
        data_interdicao: normalizeDateForInput(selecionado.data_interdicao),
        prazo_regularizacao: normalizeDateForInput(selecionado.prazo_regularizacao),
        escopo_interdicao: selecionado.escopo_interdicao || "",
        medidas_necessarias: selecionado.medidas_necessarias || "",
        corrigido: selecionado.corrigido ?? undefined
      });
    }

    setEditando(false);
    setCriandoNovo(false);
  };

  const handleIniciarEdicao = (novo: boolean) => {
    if (disabled) return;

    setEditando(true);
    setCriandoNovo(novo);

    if (novo || !autoInterdicao) {
      setFormData({
        data_interdicao: "",
        prazo_regularizacao: "",
        escopo_interdicao: "",
        medidas_necessarias: "",
        corrigido: undefined
      });
    } else {
      setFormData({
        data_interdicao: normalizeDateForInput(autoInterdicao.data_interdicao),
        prazo_regularizacao: normalizeDateForInput(autoInterdicao.prazo_regularizacao),
        escopo_interdicao: autoInterdicao.escopo_interdicao || "",
        medidas_necessarias: autoInterdicao.medidas_necessarias || "",
        corrigido: autoInterdicao.corrigido ?? undefined
      });
    }
  };

  const handleCancelarEdicao = () => {
    if (autoInterdicao && !criandoNovo) {
      setFormData({
        data_interdicao: normalizeDateForInput(autoInterdicao.data_interdicao),
        prazo_regularizacao: normalizeDateForInput(autoInterdicao.prazo_regularizacao),
        escopo_interdicao: autoInterdicao.escopo_interdicao || "",
        medidas_necessarias: autoInterdicao.medidas_necessarias || "",
        corrigido: autoInterdicao.corrigido ?? undefined
      });
    } else {
      setFormData({
        data_interdicao: "",
        prazo_regularizacao: "",
        escopo_interdicao: "",
        medidas_necessarias: "",
        corrigido: undefined
      });
    }

    setEditando(false);
    setCriandoNovo(false);
  };

  const handleCriarOuEditar = async () => {
    if (disabled) return;

    if (!formData.data_interdicao || !formData.escopo_interdicao || !formData.medidas_necessarias) {
      toast.warning("Preencha os campos obrigatórios da interdição/embargo");
      return;
    }

    setSalvando(true);
    try {
      if (autoInterdicao && !criandoNovo) {
        const dadosAtualizacao = {
          data_interdicao: formData.data_interdicao,
          prazo_regularizacao: formData.prazo_regularizacao,
          escopo_interdicao: formData.escopo_interdicao,
          medidas_necessarias: formData.medidas_necessarias,
          corrigido: formData.corrigido
        };

        const atualizado = await service.updateAutoInterdicao(autoInterdicao.id, dadosAtualizacao);
        setAutoInterdicao(atualizado);
        setAutosInterdicao(prev => prev.map(a => (a.id === atualizado.id ? atualizado : a)));
        setAutoSelecionadoId(atualizado.id);
      } else {
        const dadosCriacao = {
          data_interdicao: formData.data_interdicao,
          prazo_regularizacao: formData.prazo_regularizacao,
          escopo_interdicao: formData.escopo_interdicao,
          medidas_necessarias: formData.medidas_necessarias
        };

        const criado = await service.createAutoInterdicao(fiscalizacaoId, dadosCriacao);
        setAutosInterdicao(prev => [...prev, criado]);
        setAutoInterdicao(criado);
        setAutoSelecionadoId(criado.id);
      }

      setEditando(false);
      setCriandoNovo(false);
    } catch (error) {
      console.error("Erro ao salvar auto de interdição/embargo:", error);
      toast.error("Erro ao salvar auto de interdição/embargo");
    } finally {
      setSalvando(false);
    }
  };

  const getStatusColor = (corrigido?: boolean | null) => {
    if (corrigido === true) return "bg-green-100 text-green-800";
    if (corrigido === false) return "bg-red-100 text-red-800";
    return "bg-orange-100 text-orange-800";
  };

  const getStatusText = (corrigido?: boolean | null) => {
    if (corrigido === true) return "Interdição Regularizada";
    if (corrigido === false) return "Interdição Pendente";
    return "Aguardando Análise";
  };

  const renderTecnicoNome = (tecnico: any) => {
    if (typeof tecnico === "string") return tecnico;
    return tecnico?.nome || "Não informado";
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
              Auto de Interdição / Embargo
            </CardTitle>
            <CardDescription>
              Lavratura de auto de interdição/embargo em decorrência de infração ambiental
              {disabled && " (Somente leitura)"}
            </CardDescription>
          </div>
          <div className="flex items-center gap-3">
            {autoInterdicao && (
              <Badge variant="secondary" className={getStatusColor(autoInterdicao.corrigido)}>
                {autoInterdicao.corrigido === true ? (
                  <CheckCircle className="h-3 w-3 mr-1" />
                ) : autoInterdicao.corrigido === false ? (
                  <XCircle className="h-3 w-3 mr-1" />
                ) : null}
                {getStatusText(autoInterdicao.corrigido)}
              </Badge>
            )}
            {autosInterdicao.length > 1 && !editando && (
              <div className="flex flex-col mr-3 text-xs text-gray-600">
                <select
                  className="border rounded px-2 py-1 text-xs bg-white"
                  value={autoSelecionadoId ?? ""}
                  onChange={(e) => handleSelecionarAuto(Number(e.target.value))}
                  disabled={disabled}
                >
                  {autosInterdicao.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.created_at} - {getStatusText(a.corrigido)}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {!editando && !disabled && !isUsuarioExterno ? (
              autoInterdicao ? (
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
        {!autoInterdicao && !editando ? (
          <div className="text-center py-12 text-gray-500 border-2 border-dashed rounded-lg">
            <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="font-medium text-lg mb-2">Nenhum auto de interdição/embargo lavrado</p>
            <p className="text-sm mb-4">
              {disabled
                ? "Não há auto de interdição/embargo registrado para esta fiscalização"
                : "Clique em 'Lavrar Auto' para registrar um auto de interdição/embargo"}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="data_interdicao" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Data da Interdição/Embargo *
                </Label>
                {editando ? (
                  <Input
                    id="data_interdicao"
                    type="date"
                    value={formData.data_interdicao}
                    onChange={(e) => setFormData(prev => ({ ...prev, data_interdicao: e.target.value }))}
                    disabled={(!criandoNovo && !!autoInterdicao) || disabled}
                  />
                ) : (
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <p className="text-sm">
                      {autoInterdicao && autoInterdicao.data_interdicao
                        ? formatDateForDisplay(autoInterdicao.data_interdicao)
                        : "-"}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="prazo_regularizacao" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Prazo para Regularização
                </Label>
                {editando ? (
                  <Input
                    id="prazo_regularizacao"
                    type="date"
                    value={formData.prazo_regularizacao}
                    onChange={(e) => setFormData(prev => ({ ...prev, prazo_regularizacao: e.target.value }))}
                    disabled={disabled}
                  />
                ) : (
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <p className="text-sm">
                      {autoInterdicao && autoInterdicao.prazo_regularizacao
                        ? formatDateForDisplay(autoInterdicao.prazo_regularizacao)
                        : "Não definido"}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="escopo_interdicao">Escopo da Interdição/Embargo</Label>
              {editando ? (
                <div className="min-h-[100px] resize-y">
                  <TipTapEditor
                    value={formData.escopo_interdicao}
                    onChange={(val) => setFormData(prev => ({ ...prev, escopo_interdicao: val }))}
                    placeholder="Descreva o que está sendo interditado ou embargado (área, atividade, equipamento, etc.)..."
                  />
                </div>
              ) : (
                <div className="p-3 bg-gray-50 rounded-lg border min-h-[100px]">
                  {autoInterdicao?.escopo_interdicao ? (
                    <div
                      className="tiptap-content text-gray-700"
                      dangerouslySetInnerHTML={{ __html: autoInterdicao.escopo_interdicao }}
                    />
                  ) : (
                    <p className="text-sm text-gray-500">Não informado</p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="medidas_necessarias">Medidas Necessárias para Regularização</Label>
              {editando ? (
                <div className="min-h-[200px] resize-y">
                  <TipTapEditor
                    value={formData.medidas_necessarias}
                    onChange={(val) => setFormData(prev => ({ ...prev, medidas_necessarias: val }))}
                    placeholder="Descreva as medidas que precisam ser adotadas para liberar a interdição/embargo..."
                  />
                </div>
              ) : (
                <div className="p-3 bg-gray-50 rounded-lg border min-h-[120px]">
                  {autoInterdicao?.medidas_necessarias ? (
                    <div
                      className="tiptap-content text-gray-700"
                      dangerouslySetInnerHTML={{ __html: autoInterdicao.medidas_necessarias }}
                    />
                  ) : (
                    <p className="text-sm text-gray-500">Não informado</p>
                  )}
                </div>
              )}
            </div>

            {autoInterdicao && (
              <div className="space-y-2">
                <Label>Status da Interdição</Label>
                {editando ? (
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="corrigido"
                        className="h-4 w-4 accent-green-600"
                        checked={formData.corrigido === true}
                        onChange={() => setFormData(prev => ({ ...prev, corrigido: true }))}
                        disabled={disabled}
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
                        disabled={disabled}
                      />
                      <XCircle className="h-4 w-4 text-red-600" />
                      <span>Pendente</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="corrigido"
                        className="h-4 w-4 accent-gray-500"
                        checked={formData.corrigido === undefined}
                        onChange={() => setFormData(prev => ({ ...prev, corrigido: undefined }))}
                        disabled={disabled}
                      />
                      <span>Em Análise</span>
                    </label>
                  </div>
                ) : (
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <Badge variant="secondary" className={getStatusColor(autoInterdicao.corrigido)}>
                      {getStatusText(autoInterdicao.corrigido)}
                    </Badge>
                  </div>
                )}
              </div>
            )}

            {autoInterdicao && !editando && (
              <div className="border-t pt-4 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                  <div>
                    <span className="font-medium">Técnico responsável:</span>{" "}
                    {renderTecnicoNome(autoInterdicao.tecnico)}
                  </div>
                  <div>
                    <span className="font-medium">Criado em:</span>{" "}
                    {formatDateForDisplay(autoInterdicao.created_at)}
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