"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import TipTapEditor from "@/componentes/TipTapEditor";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Save, X, Calendar, CheckCircle, XCircle, Loader2, Scale } from "lucide-react";
import { TermoAdvertenciaService, ITermoAdvertencia } from "@/services/fiscalizacao/TermoAdvertenciaService";
 import { toast } from "react-toastify";
 import { useLayout } from "@/componentes/ClientLayout";

interface TermoAdvertenciaCampoProps {
  fiscalizacaoId: string;
  disabled?: boolean;
}

export default function TermoAdvertenciaCampo({ fiscalizacaoId, disabled = false }: TermoAdvertenciaCampoProps) {
     const { userRole } = useLayout();
     const isUsuarioExterno = userRole === "1";

  const [termo, setTermo] = useState<ITermoAdvertencia | null>(null);
  const [termos, setTermos] = useState<ITermoAdvertencia[]>([]);
  const [termoSelecionadoId, setTermoSelecionadoId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState(false);
  const [criandoNovo, setCriandoNovo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [formData, setFormData] = useState({
    data_emissao: '',
    fundamentacao_legal: '',
    prazo_correcao: '',
    corrigido: undefined as boolean | undefined
  });

  const termoAdvertenciaService = new TermoAdvertenciaService();

  useEffect(() => {
    const loadTermo = async () => {
      setLoading(true);
      try {
        const lista = await termoAdvertenciaService.getTermosAdvertencia(fiscalizacaoId);

        setTermos(lista);

        const ultimo = lista.length > 0 ? lista[lista.length - 1] : null;
        setTermo(ultimo);
        setTermoSelecionadoId(ultimo ? ultimo.id : null);

        if (ultimo) {
          setFormData({
            data_emissao: normalizeDateForInput(ultimo.data_emissao),
            fundamentacao_legal: ultimo.fundamentacao_legal,
            prazo_correcao: normalizeDateForInput(ultimo.prazo_correcao),
            corrigido: ultimo.corrigido ?? undefined
          });
        } else {
          setFormData({
            data_emissao: '',
            fundamentacao_legal: '',
            prazo_correcao: '',
            corrigido: undefined
          });
        }
      } catch (error) {
        console.error('Erro ao carregar termo de advertência:', error);
      } finally {
        setLoading(false);
      }
    };

    loadTermo();
  }, [fiscalizacaoId]);

  const handleCriarOuEditar = async () => {
    if (disabled) return;

    if (!formData.data_emissao || !formData.fundamentacao_legal || !formData.prazo_correcao) {
      toast.warning("Preencha todos os campos obrigatórios");
      return;
    }

    if (formData.prazo_correcao < formData.data_emissao) {
      toast.warning("O prazo para correção deve ser igual ou posterior à data de emissão");
      return;
    }

    setSalvando(true);
    try {
      if (termo && !criandoNovo) {

        const dadosAtualizacao = {
          fundamentacao_legal: formData.fundamentacao_legal,
          prazo_correcao: formData.prazo_correcao,
          corrigido: formData.corrigido
        };

        const termoAtualizado = await termoAdvertenciaService.updateTermoAdvertencia(
          termo.id,
          dadosAtualizacao
        );
        setTermo(termoAtualizado);
        setTermos(prev => prev.map(t => t.id === termoAtualizado.id ? termoAtualizado : t));
      } else {

        const dadosCriacao = {
          data_emissao: formData.data_emissao,
          fundamentacao_legal: formData.fundamentacao_legal,
          prazo_correcao: formData.prazo_correcao
        };

        const novoTermo = await termoAdvertenciaService.createTermoAdvertencia(
          fiscalizacaoId,
          dadosCriacao
        );
        setTermo(novoTermo);
        setTermos(prev => [...prev, novoTermo]);
        setTermoSelecionadoId(novoTermo.id);
      }
      setEditando(false);
      setCriandoNovo(false);
    } catch (error) {
      console.error('Erro ao salvar termo de advertência:', error);
      toast.error("Erro ao salvar termo de advertência");
    } finally {
      setSalvando(false);
    }
  };

  const handleIniciarEdicao = (novo: boolean = !termo) => {
    if (disabled) return;

    if (novo) {
      setFormData({
        data_emissao: '',
        fundamentacao_legal: '',
        prazo_correcao: '',
        corrigido: undefined
      });
      setCriandoNovo(true);
    } else if (termo) {
      setFormData({
        data_emissao: normalizeDateForInput(termo.data_emissao),
        fundamentacao_legal: termo.fundamentacao_legal,
        prazo_correcao: normalizeDateForInput(termo.prazo_correcao),
        corrigido: termo.corrigido ?? undefined
      });
      setCriandoNovo(false);
    }

    setEditando(true);
  };

  const handleCancelarEdicao = () => {
    if (termo && !criandoNovo) {
      setFormData({
        data_emissao: normalizeDateForInput(termo.data_emissao),
        fundamentacao_legal: termo.fundamentacao_legal,
        prazo_correcao: normalizeDateForInput(termo.prazo_correcao),
        corrigido: termo.corrigido ?? undefined
      });
    } else {
      setFormData({
        data_emissao: '',
        fundamentacao_legal: '',
        prazo_correcao: '',
        corrigido: undefined
      });
    }
    setCriandoNovo(false);
    setEditando(false);
  };

  const handleSelecionarTermo = (id: number) => {
    const selecionado = termos.find(t => t.id === id) || null;
    setTermo(selecionado);
    setTermoSelecionadoId(selecionado ? selecionado.id : null);

    if (selecionado) {
      setFormData({
        data_emissao: normalizeDateForInput(selecionado.data_emissao),
        prazo_correcao: normalizeDateForInput(selecionado.prazo_correcao),
        fundamentacao_legal: selecionado.fundamentacao_legal,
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
    return 'bg-yellow-100 text-yellow-800';
  };

  const getStatusText = (corrigido?: boolean | null) => {
    if (corrigido === true) return 'Corrigido';
    if (corrigido === false) return 'Não Corrigido';
    return 'Pendente de Correção';
  };

  const renderTecnicoNome = (tecnico: any) => {
    if (typeof tecnico === 'string') return tecnico;
    return tecnico?.nome || 'Não informado';
  };

  const isPrazoExpirado = (prazoCorrecao: string) => {
    return new Date(prazoCorrecao) < new Date();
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
              Termo de Advertência
            </CardTitle>
            <CardDescription>
              Advertência formal sobre irregularidades identificadas
              {disabled && " (Somente leitura)"}
            </CardDescription>
          </div>
          <div className="flex items-center gap-3">
            {termo && (
              <Badge variant="secondary" className={getStatusColor(termo.corrigido)}>
                {termo.corrigido === true ? (
                  <CheckCircle className="h-3 w-3 mr-1" />
                ) : termo.corrigido === false ? (
                  <XCircle className="h-3 w-3 mr-1" />
                ) : null}
                {getStatusText(termo.corrigido)}
              </Badge>
            )}{termos.length > 1 && !editando && (
              <div className="flex flex-col mr-3 text-xs text-gray-600">
                <select
                  className="border rounded px-2 py-1 text-xs bg-white"
                  value={termoSelecionadoId ?? ''}
                  onChange={(e) => handleSelecionarTermo(Number(e.target.value))}
                  disabled={disabled}
                >
                  {termos.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.created_at} - {getStatusText(t.corrigido)}
                    </option>
                  ))}
                </select>
              </div>
            )}
             {!editando && !disabled && !isUsuarioExterno ? (
              termo ? (
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => handleIniciarEdicao(false)}>
                    <Edit className="h-4 w-4 mr-2" />
                    Editar termo atual
                  </Button>
                  <Button onClick={() => handleIniciarEdicao(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Novo termo
                  </Button>
                </div>
              ) : (
                <Button variant="outline" onClick={() => handleIniciarEdicao(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Criar Termo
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
                  {salvando ? "Salvando..." : "Salvar"}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {!termo && !editando ? (
          <div className="text-center py-12 text-gray-500 border-2 border-dashed rounded-lg">
            <Scale className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="font-medium text-lg mb-2">Nenhum termo de advertência criado</p>
            <p className="text-sm mb-4">
              {disabled
                ? "Não há termo de advertência registrado para esta fiscalização"
                : "Clique em 'Criar Termo' para adicionar um termo de advertência"
              }
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="data_emissao" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Data de Emissão *
                </Label>
                {editando ? (
                  <Input
                    id="data_emissao"
                    type="date"
                    value={formData.data_emissao}
                    onChange={(e) => setFormData(prev => ({ ...prev, data_emissao: e.target.value }))}
                    disabled={(!criandoNovo && !!termo) || disabled}
                  />
                ) : (
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <p className="text-sm">
                      {termo ? formatDateForDisplay(termo.data_emissao) : '-'}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="prazo_correcao" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Prazo para Correção *
                </Label>
                {editando ? (
                  <Input
                    id="prazo_correcao"
                    type="date"
                    value={formData.prazo_correcao}
                    onChange={(e) => setFormData(prev => ({ ...prev, prazo_correcao: e.target.value }))}
                    disabled={disabled}
                  />
                ) : (
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <p className="text-sm">
                      {termo ? formatDateForDisplay(termo.prazo_correcao) : '-'}
                    </p>
                    {termo && isPrazoExpirado(termo.prazo_correcao) && (
                      <p className="text-xs text-red-600 mt-1 font-medium">
                        ⚠️ Prazo expirado
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="fundamentacao_legal">Fundamentação Legal</Label>
              {editando ? (
                <div className="min-h-[100px] resize-y overflow-auto">
                  <TipTapEditor
                    value={formData.fundamentacao_legal}
                    onChange={(val) => setFormData(prev => ({ ...prev, fundamentacao_legal: val }))}
                    placeholder="Descreva a fundamentação legal para a advertência, citando leis, artigos e dispositivos aplicáveis..."
                  />
                </div>
              ) : (
                <div className="p-3 bg-gray-50 rounded-lg border min-h-[100px]">
                  {termo?.fundamentacao_legal ? (
                    <div
                      className="tiptap-content text-gray-700"
                      dangerouslySetInnerHTML={{ __html: termo.fundamentacao_legal }}
                    />
                  ) : (
                    <p className="text-sm text-gray-500">Não informado</p>
                  )}
                </div>
              )}
            </div>

            {termo && (
              <div className="space-y-2">
                <Label>Status da Correção</Label>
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
                      <span>Corrigido</span>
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
                      <span>Não Corrigido</span>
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
                      <span>Pendente</span>
                    </label>
                  </div>
                ) : (
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <Badge variant="secondary" className={getStatusColor(termo.corrigido)}>
                      {getStatusText(termo.corrigido)}
                    </Badge>
                    {termo.corrigido === false && isPrazoExpirado(termo.prazo_correcao) && (
                      <p className="text-xs text-red-600 mt-1 font-medium">
                        ⚠️ Prazo de correção expirado em {new Date(termo.prazo_correcao).toLocaleDateString('pt-BR')}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {termo && !editando && (
              <div className="border-t pt-4 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm text-gray-600">
                  <div>
                    <span className="font-medium">Técnico responsável:</span>{' '}
                    {renderTecnicoNome(termo.tecnico)}
                  </div>
                  <div>
                    <span className="font-medium">Criado em:</span>{' '}
                    {formatDateForDisplay(termo.created_at)}
                  </div>
                  <div>
                    <span className="font-medium">Última atualização:</span>{' '}
                    {formatDateForDisplay(termo.updated_at)}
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