"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import TipTapEditor from "@/componentes/TipTapEditor";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Save, X, Calendar, CheckCircle, XCircle, Loader2, Package, MapPin, Trash2 } from "lucide-react";
import { TermoApreensaoService, ITermoApreensao, IItemApreendido } from "@/services/fiscalizacao/TermoApreensaoService";
import { toast } from "react-toastify";
import { useLayout } from "@/componentes/ClientLayout";

interface TermoApreensaoProps {
  fiscalizacaoId: string;
  disabled?: boolean;
}

export default function TermoApreensao({ fiscalizacaoId, disabled = false }: TermoApreensaoProps) {
  const { userRole } = useLayout();
  const isUsuarioExterno = userRole === "1";

  const [termoApreensao, setTermoApreensao] = useState<ITermoApreensao | null>(null);
  const [termos, setTermos] = useState<ITermoApreensao[]>([]);
  const [termoSelecionadoId, setTermoSelecionadoId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState(false);
  const [criandoNovo, setCriandoNovo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [formData, setFormData] = useState({
    data_apreensao: '',
    local_guarda: '',
    condicoes_devolucao: '',
    realizado: false
  });
  const [itensApreendidos, setItensApreendidos] = useState<IItemApreendido[]>([]);
  const [novoItem, setNovoItem] = useState<IItemApreendido>({
    item: '',
    quantidade: 1,
    descricao: ''
  });

  const termoApreensaoService = new TermoApreensaoService();

  useEffect(() => {
    const loadTermoApreensao = async () => {
      setLoading(true);
      try {
        const lista = await termoApreensaoService.getTermosApreensao(fiscalizacaoId);

        setTermos(lista);

        const ultimo = lista.length > 0 ? lista[lista.length - 1] : null;
        setTermoApreensao(ultimo);
        setTermoSelecionadoId(ultimo ? ultimo.id : null);

        if (ultimo) {
          setFormData({
            data_apreensao: normalizeDateForInput(ultimo.data_apreensao),
            local_guarda: ultimo.local_guarda,
            condicoes_devolucao: ultimo.condicoes_devolucao || '',
            realizado: ultimo.realizado
          });
          setItensApreendidos(ultimo.itens_apreendidos || []);
        } else {
          setFormData({
            data_apreensao: '',
            local_guarda: '',
            condicoes_devolucao: '',
            realizado: false
          });
          setItensApreendidos([]);
        }
      } catch (error) {
        console.error('Erro ao carregar termo de apreensão:', error);
      } finally {
        setLoading(false);
      }
    };

    loadTermoApreensao();
  }, [fiscalizacaoId]);

  const handleCriarOuEditar = async () => {
    if (disabled) return;

    if (!formData.data_apreensao || !formData.local_guarda || itensApreendidos.length === 0) {
      toast.warning("Preencha todos os campos obrigatórios e adicione pelo menos um item apreendido");
      return;
    }

    setSalvando(true);
    try {
      const dadosCompletos = {
        ...formData,
        itens_apreendidos: itensApreendidos
      };

      if (termoApreensao && !criandoNovo) {

        const termoAtualizado = await termoApreensaoService.updateTermoApreensao(
          termoApreensao.id,
          dadosCompletos
        );
        setTermoApreensao(termoAtualizado);
        setTermos(prev => prev.map(t => t.id === termoAtualizado.id ? termoAtualizado : t));
      } else {

        const novoTermo = await termoApreensaoService.createTermoApreensao(
          fiscalizacaoId,
          dadosCompletos
        );
        setTermoApreensao(novoTermo);
        setTermos(prev => [...prev, novoTermo]);
        setTermoSelecionadoId(novoTermo.id);
      }
      setEditando(false);
      setCriandoNovo(false);
    } catch (error) {
      console.error('Erro ao salvar termo de apreensão:', error);
      toast.error("Erro ao salvar termo de apreensão");
    } finally {
      setSalvando(false);
    }
  };

  const handleCancelarEdicao = () => {
    if (termoApreensao && !criandoNovo) {
      setFormData({
        data_apreensao: normalizeDateForInput(termoApreensao.data_apreensao),
        local_guarda: termoApreensao.local_guarda,
        condicoes_devolucao: termoApreensao.condicoes_devolucao || '',
        realizado: termoApreensao.realizado
      });
      setItensApreendidos(termoApreensao.itens_apreendidos || []);
    } else {
      setFormData({
        data_apreensao: '',
        local_guarda: '',
        condicoes_devolucao: '',
        realizado: false
      });
      setItensApreendidos([]);
    }
    setNovoItem({ item: '', quantidade: 1, descricao: '' });
    setCriandoNovo(false);
    setEditando(false);
  };

  const handleIniciarEdicao = (novo: boolean = !termoApreensao) => {
    if (disabled) return;

    if (novo) {
      setFormData({
        data_apreensao: '',
        local_guarda: '',
        condicoes_devolucao: '',
        realizado: false
      });
      setItensApreendidos([]);
      setCriandoNovo(true);
    } else if (termoApreensao) {
      setFormData({
        data_apreensao: normalizeDateForInput(termoApreensao.data_apreensao),
        local_guarda: termoApreensao.local_guarda,
        condicoes_devolucao: termoApreensao.condicoes_devolucao || '',
        realizado: termoApreensao.realizado
      });
      setItensApreendidos(termoApreensao.itens_apreendidos || []);
      setCriandoNovo(false);
    }

    setEditando(true);
  };

  const handleAdicionarItem = () => {
    if (disabled) return;

    if (!novoItem.item.trim()) {
      toast.warning("Informe o nome do item");
      return;
    }

    setItensApreendidos(prev => [...prev, { ...novoItem }]);
    setNovoItem({ item: '', quantidade: 1, descricao: '' });
  };

  const handleRemoverItem = (index: number) => {
    if (disabled) return;
    setItensApreendidos(prev => prev.filter((_, i) => i !== index));
  };

  const getStatusColor = (realizado: boolean) => {
    return realizado ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800';
  };

  const getStatusText = (realizado: boolean) => {
    return realizado ? 'Apreensão Realizada' : 'Apreensão Pendente';
  };

  const getTotalItens = () => {
    return itensApreendidos.reduce((total, item) => total + (item.quantidade || 1), 0);
  };

  const handleSelecionarTermo = (id: number) => {
    const selecionado = termos.find(t => t.id === id) || null;
    setTermoApreensao(selecionado);
    setTermoSelecionadoId(selecionado ? selecionado.id : null);

    if (selecionado) {
      setFormData({
        data_apreensao: normalizeDateForInput(selecionado.data_apreensao),
        local_guarda: selecionado.local_guarda,
        condicoes_devolucao: selecionado.condicoes_devolucao || '',
        realizado: selecionado.realizado
      });
      setItensApreendidos(selecionado.itens_apreendidos || []);
      setCriandoNovo(false);
      setEditando(false);
    }
  };

  const renderTecnicoNome = (tecnico: any) => {
    if (typeof tecnico === 'string') return tecnico;
    return tecnico?.nome || 'Não informado';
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
              <Package className="h-5 w-5" />
              Termo de Apreensão
            </CardTitle>
            <CardDescription>
              Registro de itens apreendidos durante a fiscalização
              {disabled && " (Somente leitura)"}
            </CardDescription>
          </div>
          <div className="flex items-center gap-3">
            {termoApreensao && (
              <Badge variant="secondary" className={getStatusColor(termoApreensao.realizado)}>
                {termoApreensao.realizado ? (
                  <CheckCircle className="h-3 w-3 mr-1" />
                ) : (
                  <XCircle className="h-3 w-3 mr-1" />
                )}
                {getStatusText(termoApreensao.realizado)}
              </Badge>
            )}
            {termos.length > 1 && !editando && (
              <div className="flex flex-col mr-3 text-xs text-gray-600">
                <select
                  className="border rounded px-2 py-1 text-xs bg-white"
                  value={termoSelecionadoId ?? ''}
                  onChange={(e) => handleSelecionarTermo(Number(e.target.value))}
                  disabled={disabled}
                >
                  {termos.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.created_at} - {getStatusText(t.realizado)}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {!editando && !disabled && !isUsuarioExterno ? (
              termoApreensao ? (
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
                  {salvando ? "Salvando..." : "Salvar Termo"}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {!termoApreensao && !editando ? (
          <div className="text-center py-12 text-gray-500 border-2 border-dashed rounded-lg">
            <Package className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="font-medium text-lg mb-2">Nenhum termo de apreensão criado</p>
            <p className="text-sm mb-4">
              {disabled
                ? "Não há termo de apreensão registrado para esta fiscalização"
                : "Clique em 'Criar Termo' para registrar um termo de apreensão"
              }
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {termoApreensao && !editando && (
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="p-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-2xl font-bold text-blue-700">{itensApreendidos.length}</p>
                      <p className="text-sm text-blue-600">Tipos de Itens</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-blue-700">{getTotalItens()}</p>
                      <p className="text-sm text-blue-600">Total de Itens</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-blue-700">
                        {termoApreensao.realizado ? 'Sim' : 'Não'}
                      </p>
                      <p className="text-sm text-blue-600">Apreensão Realizada</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              <div className="space-y-2">
                <Label htmlFor="data_apreensao" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Data da Apreensão *
                </Label>
                {editando ? (
                  <Input
                    id="data_apreensao"
                    type="date"
                    value={formData.data_apreensao}
                    onChange={(e) => setFormData(prev => ({ ...prev, data_apreensao: e.target.value }))}
                    disabled={disabled}
                  />
                ) : (
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <p className="text-sm">
                      {termoApreensao ? formatDateForDisplay(termoApreensao.data_apreensao) : '--'}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label>Apreensão Realizada</Label>
                {editando ? (
                  <div className="flex gap-4 mt-2">
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="realizado"
                        checked={formData.realizado === true}
                        onChange={() => setFormData(prev => ({ ...prev, realizado: true }))}
                        disabled={disabled}
                      />
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>Sim</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="realizado"
                        checked={formData.realizado === false}
                        onChange={() => setFormData(prev => ({ ...prev, realizado: false }))}
                        disabled={disabled}
                      />
                      <XCircle className="h-4 w-4 text-red-600" />
                      <span>Não</span>
                    </label>
                  </div>
                ) : (
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <Badge variant="secondary" className={getStatusColor(termoApreensao?.realizado || false)}>
                      {getStatusText(termoApreensao?.realizado || false)}
                    </Badge>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="local_guarda" className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Local de Guarda
              </Label>
              {editando ? (
                <Input
                  id="local_guarda"
                  value={formData.local_guarda}
                  onChange={(e) => setFormData(prev => ({ ...prev, local_guarda: e.target.value }))}
                  placeholder="Informe o local onde os itens estão sendo guardados..."
                  disabled={disabled}
                />
              ) : (
                <div className="p-3 bg-gray-50 rounded-lg border">
                  <p className="text-sm">
                    {termoApreensao?.local_guarda || 'Não informado'}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <Label className="flex items-center gap-2">
                <Package className="h-4 w-4" />
                Itens Apreendidos
              </Label>

              {editando ? (
                <div className="space-y-4">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Adicionar Item</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                        <div className="md:col-span-5">
                          <Label htmlFor="item">Item</Label>
                          <Input
                            id="item"
                            value={novoItem.item}
                            onChange={(e) => setNovoItem(prev => ({ ...prev, item: e.target.value }))}
                            placeholder="Nome do item apreendido"
                            disabled={disabled}
                          />
                        </div>
                        <div className="md:col-span-2">
                          <Label htmlFor="quantidade">Quantidade</Label>
                          <Input
                            id="quantidade"
                            type="number"
                            min="1"
                            value={novoItem.quantidade}
                            onChange={(e) => setNovoItem(prev => ({ ...prev, quantidade: parseInt(e.target.value) || 1 }))}
                            disabled={disabled}
                          />
                        </div>
                        <div className="md:col-span-4">
                          <Label htmlFor="descricao">Descrição</Label>
                          <Input
                            id="descricao"
                            value={novoItem.descricao}
                            onChange={(e) => setNovoItem(prev => ({ ...prev, descricao: e.target.value }))}
                            placeholder="Descrição detalhada"
                            disabled={disabled}
                          />
                        </div>
                        <div className="md:col-span-1 flex items-end">
                          <Button
                            onClick={handleAdicionarItem}
                            disabled={!novoItem.item.trim() || disabled}
                            className="w-full"
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {itensApreendidos.length > 0 ? (
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm">
                          Itens Apreendidos ({itensApreendidos.length})
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          {itensApreendidos.map((item, index) => (
                            <div key={index} className="flex items-center justify-between p-3 border rounded-lg bg-white">
                              <div className="flex-1">
                                <div className="flex items-center gap-3">
                                  <span className="font-medium">{item.item}</span>
                                  <Badge variant="outline">Qtd: {item.quantidade || 1}</Badge>
                                </div>
                                {item.descricao && (
                                  <p className="text-sm text-gray-600 mt-1">{item.descricao}</p>
                                )}
                              </div>
                              {!disabled && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleRemoverItem(index)}
                                  className="ml-2"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="text-center py-8 text-gray-500 border-2 border-dashed rounded-lg">
                      <Package className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                      <p className="text-sm">Nenhum item adicionado</p>
                    </div>
                  )}
                </div>
              ) : (

                <div className="border rounded-lg">
                  {itensApreendidos.length > 0 ? (
                    <div className="divide-y">
                      {itensApreendidos.map((item, index) => (
                        <div key={index} className="p-4 hover:bg-gray-50 transition-colors">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                <Package className="h-4 w-4 text-blue-600" />
                              </div>
                              <div>
                                <h4 className="font-medium text-gray-900">{item.item}</h4>
                                {item.descricao && (
                                  <p className="text-sm text-gray-600 mt-1">{item.descricao}</p>
                                )}
                              </div>
                            </div>
                            <Badge variant="secondary">
                              {item.quantidade || 1} un.
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <Package className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                      <p className="text-sm">Nenhum item apreendido registrado</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="condicoes_devolucao">Condições para Devolução</Label>
              {editando ? (
                <div className="min-h-[100px] resize-y">
                  <TipTapEditor
                    value={formData.condicoes_devolucao}
                    onChange={(val) => setFormData(prev => ({ ...prev, condicoes_devolucao: val }))}
                    placeholder="Descreva as condições necessárias para a devolução dos itens apreendidos..."
                  />
                </div>
              ) : (
                <div className="p-3 bg-gray-50 rounded-lg border min-h-[80px]">
                  {termoApreensao?.condicoes_devolucao ? (
                    <div
                      className="tiptap-content text-gray-700"
                      dangerouslySetInnerHTML={{ __html: termoApreensao.condicoes_devolucao }}
                    />
                  ) : (
                    <p className="text-sm text-gray-500">Não informado</p>
                  )}
                </div>
              )}
            </div>

            {termoApreensao && !editando && (
              <div className="border-t pt-4 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                  <div>
                    <span className="font-medium">Técnico responsável:</span>{' '}
                    {renderTecnicoNome(termoApreensao.tecnico)}
                  </div>
                  <div>
                    <span className="font-medium">Criado em:</span>{' '}
                    {termoApreensao.created_at}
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