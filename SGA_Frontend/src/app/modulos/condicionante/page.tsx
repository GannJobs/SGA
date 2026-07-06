"use client";

import { useState, useEffect } from 'react';
import { PlusCircle, Edit, Trash2, Search, Filter, Tag, Folder, Link2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CondicionanteService, ICondicionante, ITipologia, ICreateCondicionante, ICreateTipologia, IGrupoCondicionante, ICreateGrupo } from '@/services/CondicionanteService';
import { toast } from 'react-toastify';
import { ConfirmModal } from '@/componentes/ConfirmModal';

interface CondicionanteModalProps {
  isOpen: boolean;
  onClose: () => void;
  condicionante?: ICondicionante;
  tipologias: ITipologia[];
  grupos: IGrupoCondicionante[];
  onSave: (data: ICreateCondicionante) => Promise<void>;
}

function CondicionanteModal({ isOpen, onClose, condicionante, tipologias, grupos, onSave }: CondicionanteModalProps) {
  const [formData, setFormData] = useState<ICreateCondicionante>({
    titulo: '',
    descricao: '',
    tipologia: null,
    grupo: null
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (condicionante) {
      setFormData({
        titulo: condicionante.titulo,
        descricao: condicionante.descricao,
        tipologia: condicionante.tipologia,
        grupo: condicionante.grupo || null
      });
    } else {
      setFormData({
        titulo: '',
        descricao: '',
        tipologia: null,
        grupo: null
      });
    }
  }, [condicionante, tipologias]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSave(formData);
      onClose();
    } catch (error) {
      console.error('Erro ao salvar condicionante:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 className="text-lg font-semibold mb-4">
          {condicionante ? 'Editar Condicionante' : 'Nova Condicionante'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Título *</label>
            <Input
              type="text"
              value={formData.titulo}
              onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Descrição *</label>
            <textarea
              value={formData.descricao}
              onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
              className="w-full border rounded-md p-2 text-sm min-h-[100px]"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Tipologia</label>
            <select
              value={formData.tipologia ?? ''}
              onChange={(e) => {
                const value = e.target.value;
                setFormData({
                  ...formData,
                  tipologia: value ? parseInt(value) : null
                });
              }}
              className="w-full border rounded-md p-2 text-sm"
            >
              <option value="">Sem tipologia</option>
              {tipologias.map(tipologia => (
                <option key={tipologia.id} value={tipologia.id}>
                  {tipologia.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Grupo</label>
            <select
              value={formData.grupo || ''}
              onChange={(e) => setFormData({ ...formData, grupo: e.target.value ? parseInt(e.target.value) : null })}
              className="w-full border rounded-md p-2 text-sm"
            >
              <option value="">Sem grupo</option>
              {grupos.map(grupo => (
                <option key={grupo.id} value={grupo.id}>
                  {grupo.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 justify-end pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface TipologiaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (nome: string) => Promise<void>;
}

function TipologiaModal({ isOpen, onClose, onSave }: TipologiaModalProps) {
  const [nome, setNome] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      toast.error('Por favor, informe o nome da tipologia');
      return;
    }

    setLoading(true);
    try {
      await onSave(nome.trim());
      setNome('');
      onClose();
    } catch (error) {
      console.error('Erro ao salvar tipologia:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 className="text-lg font-semibold mb-4">Nova Tipologia</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nome da Tipologia *</label>
            <Input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Digite o nome da tipologia"
              required
            />
          </div>

          <div className="flex gap-2 justify-end pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface VincularGrupoModalProps {
  isOpen: boolean;
  onClose: () => void;
  grupos: IGrupoCondicionante[];
  condicionantesSelecionadas: number[];
  onVincular: (grupoId: number, condicionanteIds: number[]) => Promise<void>;
}

function VincularGrupoModal({ isOpen, onClose, grupos, condicionantesSelecionadas, onVincular }: VincularGrupoModalProps) {
  const [selectedGrupo, setSelectedGrupo] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGrupo) {
      toast.error('Por favor, selecione um grupo');
      return;
    }

    setLoading(true);
    try {
      await onVincular(selectedGrupo, condicionantesSelecionadas);
      setSelectedGrupo(null);
      onClose();
    } catch (error) {
      console.error('Erro ao vincular condicionantes ao grupo:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      setSelectedGrupo(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl">
        <h2 className="text-lg font-semibold mb-4">Vincular Condicionantes ao Grupo</h2>
        <p className="text-sm text-gray-600 mb-4">
          {condicionantesSelecionadas.length} condicionante(s) selecionada(s)
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Selecione o Grupo *</label>
            <select
              value={selectedGrupo || ''}
              onChange={(e) => setSelectedGrupo(e.target.value ? parseInt(e.target.value) : null)}
              className="w-full border rounded-md p-2 text-sm"
              required
            >
              <option value="">Selecione um grupo</option>
              {grupos.map(grupo => (
                <option key={grupo.id} value={grupo.id}>
                  {grupo.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 justify-end pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading || !selectedGrupo}>
              {loading ? 'Vinculando...' : 'Vincular'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface GrupoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (nome: string) => Promise<void>;
}

function GrupoModal({ isOpen, onClose, onSave }: GrupoModalProps) {
  const [nome, setNome] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      toast.error('Por favor, informe o nome do grupo');
      return;
    }

    setLoading(true);
    try {
      await onSave(nome.trim());
      setNome('');
      onClose();
    } catch (error) {
      console.error('Erro ao salvar grupo:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 className="text-lg font-semibold mb-4">Novo Grupo de Condicionantes</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nome do Grupo *</label>
            <Input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Monitoramento Ambiental, Medidas Mitigadoras..."
              required
            />
          </div>

          <div className="flex gap-2 justify-end pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CondicionantesPage() {
  const [condicionantes, setCondicionantes] = useState<ICondicionante[]>([]);
  const [tipologias, setTipologias] = useState<ITipologia[]>([]);
  const [grupos, setGrupos] = useState<IGrupoCondicionante[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTipologia, setSelectedTipologia] = useState<number | null>(null);
  const [selectedGrupo, setSelectedGrupo] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [tipologiaModalOpen, setTipologiaModalOpen] = useState(false);
  const [grupoModalOpen, setGrupoModalOpen] = useState(false);
  const [editingCondicionante, setEditingCondicionante] = useState<ICondicionante | undefined>();
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [modalConfirmOpen, setModalConfirmOpen] = useState(false);
  const [condicionanteParaDeletar, setCondicionanteParaDeletar] = useState<number | null>(null);
  const [condicionantesSelecionadas, setCondicionantesSelecionadas] = useState<number[]>([]);
  const [vincularGrupoModalOpen, setVincularGrupoModalOpen] = useState(false);

  const condicionanteService = new CondicionanteService();

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    setLoading(true);
    try {
      const [tipologiasData, gruposData, condicionantesData] = await Promise.all([
        condicionanteService.getCondicionantesETipologias(),
        condicionanteService.getGrupos(),
        condicionanteService.getCondicionantes(),
      ]);

      setTipologias(tipologiasData?.tipologias || []);
      setCondicionantes(condicionantesData || []);
      setGrupos(gruposData);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCondicionante = async (data: ICreateCondicionante) => {
    const resultado = await condicionanteService.createCondicionante(data);
    if (resultado) {
      await carregarDados();
    }
  };

  const handleUpdateCondicionante = async (data: ICreateCondicionante) => {
    if (editingCondicionante) {
      const sucesso = await condicionanteService.updateCondicionante(editingCondicionante.id, data);
      if (sucesso) {
        await carregarDados();
      }
    }
  };

  const handleDeleteCondicionante = async (id: number) => {
    setDeletingId(id);
    try {
      const sucesso = await condicionanteService.deleteCondicionante(id);
      if (sucesso) {
        await carregarDados();
      }
    } catch (error) {
      console.error('Erro ao deletar condicionante:', error);
    } finally {
      setDeletingId(null);
    }
  };

  const handleCreateTipologia = async (nome: string) => {
    const resultado = await condicionanteService.createTipologia({ nome });
    if (resultado) {
      await carregarDados();
    }
  };

  const handleCreateGrupo = async (nome: string) => {
    const resultado = await condicionanteService.createGrupo({ nome });
    if (resultado) {
      await carregarDados();
    }
  };

  const handleVincularAoGrupo = async (grupoId: number, condicionanteIds: number[]) => {
    const resultado = await condicionanteService.vincularCondicionantesAoGrupo(grupoId, condicionanteIds);
    if (resultado) {
      setCondicionantesSelecionadas([]);
      await carregarDados();
    }
  };

  const handleToggleCondicionante = (id: number) => {
    setCondicionantesSelecionadas(prev =>
      prev.includes(id)
        ? prev.filter(cId => cId !== id)
        : [...prev, id]
    );
  };

  const handleSelecionarTodasSemGrupo = () => {
    const condicionantesSemGrupo = condicionantes.filter(c => !c.grupo).map(c => c.id);
    setCondicionantesSelecionadas(condicionantesSemGrupo);
  };

  const condicionantesSemGrupo = condicionantes.filter(c => !c.grupo);

  const openModal = (condicionante?: ICondicionante) => {
    setEditingCondicionante(condicionante);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingCondicionante(undefined);
  };

  const openTipologiaModal = () => {
    setTipologiaModalOpen(true);
  };

  const closeTipologiaModal = () => {
    setTipologiaModalOpen(false);
  };

  const openGrupoModal = () => {
    setGrupoModalOpen(true);
  };

  const closeGrupoModal = () => {
    setGrupoModalOpen(false);
  };

  const condicionantesFiltradas = condicionantes.filter(condicionante => {
    const matchesSearch = condicionante.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      condicionante.descricao.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTipologia = selectedTipologia ? condicionante.tipologia === selectedTipologia : true;
    const matchesGrupo = selectedGrupo ? condicionante.grupo === selectedGrupo : true;

    return matchesSearch && matchesTipologia && matchesGrupo;
  });

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Condicionantes</h1>
          <p className="text-gray-600">Gerencie as condicionantes do sistema</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={openTipologiaModal}>
            <Tag className="h-4 w-4 mr-2" />
            Nova Tipologia
          </Button>
          <Button variant="outline" onClick={openGrupoModal}>
            <Folder className="h-4 w-4 mr-2" />
            Novo Grupo
          </Button>
          {condicionantesSemGrupo.length > 0 && (
            <Button
              variant="outline"
              onClick={() => setVincularGrupoModalOpen(true)}
              disabled={condicionantesSelecionadas.length === 0}
            >
              <Link2 className="h-4 w-4 mr-2" />
              Vincular a Grupo ({condicionantesSelecionadas.length})
            </Button>
          )}
          <Button onClick={() => openModal()}>
            <PlusCircle className="h-4 w-4 mr-2" />
            Nova Condicionante
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="flex flex-col space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Search className="h-4 w-4" />
                Buscar
              </label>
              <Input
                placeholder="Buscar por título ou descrição..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="flex flex-col space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Filter className="h-4 w-4" />
                Tipologia
              </label>
              <select
                value={selectedTipologia || ''}
                onChange={(e) => setSelectedTipologia(e.target.value ? parseInt(e.target.value) : null)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Todas as tipologias</option>
                {tipologias.map(tipologia => (
                  <option key={tipologia.id} value={tipologia.id}>
                    {tipologia.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Folder className="h-4 w-4" />
                Grupo
              </label>
              <select
                value={selectedGrupo || ''}
                onChange={(e) => setSelectedGrupo(e.target.value ? parseInt(e.target.value) : null)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Todos os grupos</option>
                {grupos.map(grupo => (
                  <option key={grupo.id} value={grupo.id}>
                    {grupo.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col space-y-2 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedTipologia(null);
                  setSelectedGrupo(null);
                }}
              >
                Limpar Filtros
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Lista de Condicionantes</CardTitle>
              <CardDescription>
                {condicionantesFiltradas.length} condicionante(s) encontrada(s)
                {condicionantesSemGrupo.length > 0 && (
                  <span className="ml-2 text-blue-600">
                    • {condicionantesSemGrupo.length} sem grupo
                  </span>
                )}
              </CardDescription>
            </div>
            {condicionantesSemGrupo.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleSelecionarTodasSemGrupo}
              >
                Selecionar todas sem grupo
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {condicionantesFiltradas.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <p className="font-medium">Nenhuma condicionante encontrada.</p>
              <p className="text-sm">
                {condicionantes.length === 0
                  ? 'Comece criando a primeira condicionante.'
                  : 'Tente ajustar os filtros de busca.'
                }
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-4 py-3.5 text-left text-sm font-semibold text-gray-700 w-12">
                      {condicionantesSemGrupo.length > 0 && (
                        <input
                          type="checkbox"
                          checked={condicionantesSemGrupo.every(c => condicionantesSelecionadas.includes(c.id)) && condicionantesSemGrupo.length > 0}
                          onChange={(e) => {
                            if (e.target.checked) {
                              handleSelecionarTodasSemGrupo();
                            } else {
                              setCondicionantesSelecionadas([]);
                            }
                          }}
                          className="rounded border-gray-300"
                        />
                      )}
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-left text-sm font-semibold text-gray-700">
                      Título
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-left text-sm font-semibold text-gray-700">
                      Descrição
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-left text-sm font-semibold text-gray-700">
                      Tipologia
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-left text-sm font-semibold text-gray-700">
                      Grupo
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-left text-sm font-semibold text-gray-700">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {condicionantesFiltradas.map(condicionante => {
                    const tipologia = tipologias.find(t => t.id === condicionante.tipologia);
                    const grupo = grupos.find(g => g.id === condicionante.grupo);

                    const semGrupo = !condicionante.grupo;
                    const isSelected = condicionantesSelecionadas.includes(condicionante.id);

                    return (
                      <tr
                        key={condicionante.id}
                        className={`hover:bg-gray-50 ${isSelected ? 'bg-blue-50' : ''}`}
                      >
                        <td className="whitespace-nowrap px-4 py-4">
                          {semGrupo && (
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleCondicionante(condicionante.id)}
                              className="rounded border-gray-300"
                            />
                          )}
                        </td>
                        <td className="px-4 py-4 text-sm font-medium text-gray-900">
                          {condicionante.titulo}
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-600 max-w-md">
                          <div className="line-clamp-2">
                            {condicionante.descricao}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4">
                          {tipologia ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              {tipologia.nome}
                            </span>
                          ) : (
                            <span className="text-gray-400 text-sm">-</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4">
                          {grupo ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              <Folder className="h-3 w-3" />
                              {grupo.nome}
                            </span>
                          ) : (
                            <span className="text-gray-400 text-sm">-</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4">
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openModal(condicionante)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setCondicionanteParaDeletar(condicionante.id);
                                setModalConfirmOpen(true);
                              }}
                              disabled={deletingId === condicionante.id}
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <CondicionanteModal
        isOpen={modalOpen}
        onClose={closeModal}
        condicionante={editingCondicionante}
        tipologias={tipologias}
        grupos={grupos}
        onSave={editingCondicionante ? handleUpdateCondicionante : handleCreateCondicionante}
      />

      <TipologiaModal
        isOpen={tipologiaModalOpen}
        onClose={closeTipologiaModal}
        onSave={handleCreateTipologia}
      />

      <GrupoModal
        isOpen={grupoModalOpen}
        onClose={closeGrupoModal}
        onSave={handleCreateGrupo}
      />

      <VincularGrupoModal
        isOpen={vincularGrupoModalOpen}
        onClose={() => {
          setVincularGrupoModalOpen(false);
          setCondicionantesSelecionadas([]);
        }}
        grupos={grupos}
        condicionantesSelecionadas={condicionantesSelecionadas}
        onVincular={handleVincularAoGrupo}
      />

      <ConfirmModal
        isOpen={modalConfirmOpen}
        onClose={() => {
          setModalConfirmOpen(false);
          setCondicionanteParaDeletar(null);
        }}
        onConfirm={async () => {
          if (condicionanteParaDeletar !== null) {
            await handleDeleteCondicionante(condicionanteParaDeletar);
            setCondicionanteParaDeletar(null);
          }
        }}
        title="Confirmar Exclusão"
        message="Tem certeza que deseja deletar esta condicionante?"
        type="warning"
        confirmText="Deletar"
        cancelText="Cancelar"
        variant="destructive"
        isLoading={deletingId !== null}
      />
    </div>
  );
}