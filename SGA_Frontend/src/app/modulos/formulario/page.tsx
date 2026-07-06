"use client";

import { useState, useEffect } from 'react';
import { PlusCircle, Edit, Trash2, Search, Plus, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChecklistService, IChecklist, IChecklistItem, ICreateChecklist } from '@/services/ChecklistService';
import { toast } from 'react-toastify';
import { ConfirmModal } from '@/componentes/ConfirmModal';

interface ChecklistModalProps {
  isOpen: boolean;
  onClose: () => void;
  checklist?: IChecklist;
  onSave: (data: ICreateChecklist) => Promise<void>;
}

function ChecklistModal({ isOpen, onClose, checklist, onSave }: ChecklistModalProps) {
  const [formData, setFormData] = useState<ICreateChecklist>({
    nome: '',
    descricao: '',
    checklist: []
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (checklist) {
      setFormData({
        nome: checklist.nome,
        descricao: checklist.descricao,
        checklist: checklist.checklist
      });
    } else {
      setFormData({
        nome: '',
        descricao: '',
        checklist: []
      });
    }
  }, [checklist]);

  const adicionarPergunta = () => {
    setFormData(prev => ({
      ...prev,
      checklist: [
        ...prev.checklist,
        {
          id: prev.checklist.length + 1,
          pergunta: '',
          opcoes: ['Sim', 'Não', 'Não se aplica']
        }
      ]
    }));
  };

  const removerPergunta = (index: number) => {
    setFormData(prev => ({
      ...prev,
      checklist: prev.checklist.filter((_, i) => i !== index)
    }));
  };

  const atualizarPergunta = (index: number, campo: keyof IChecklistItem, valor: string | string[]) => {
    setFormData(prev => ({
      ...prev,
      checklist: prev.checklist.map((item, i) =>
        i === index ? { ...item, [campo]: valor } : item
      )
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.nome.trim()) {
      toast.error('O nome do formulário é obrigatório');
      return;
    }

    if (!formData.descricao.trim()) {
      toast.error('A descrição do formulário é obrigatória');
      return;
    }

    if (formData.checklist.length === 0) {
      toast.error('Adicione pelo menos uma pergunta ao formulário');
      return;
    }

    for (const pergunta of formData.checklist) {
      if (!pergunta.pergunta.trim()) {
        toast.error('Todas as perguntas devem ter um texto');
        return;
      }
    }

    setLoading(true);
    try {
      await onSave(formData);
      onClose();
    } catch (error) {
      console.error('Erro ao salvar formulário:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-semibold mb-4">
          {checklist ? 'Editar Formulário' : 'Novo Formulário'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nome do Formulário *</label>
              <Input
                type="text"
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                placeholder="Ex: Vistoria Técnica"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Descrição *</label>
              <Input
                type="text"
                value={formData.descricao}
                onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                placeholder="Ex: Checklist para vistoria técnica"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-4">
              <label className="block text-sm font-medium">Perguntas do Formulário</label>
              <Button type="button" onClick={adicionarPergunta} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Pergunta
              </Button>
            </div>

            <div className="space-y-4">
              {formData.checklist.map((pergunta, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <h4 className="font-medium">Pergunta {index + 1}</h4>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removerPergunta(index)}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium mb-1">Pergunta *</label>
                      <Input
                        type="text"
                        value={pergunta.pergunta}
                        onChange={(e) => atualizarPergunta(index, 'pergunta', e.target.value)}
                        placeholder="Digite a pergunta..."
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Opções de Resposta</label>
                      <div className="space-y-2">
                        {pergunta.opcoes.map((opcao, opcaoIndex) => (
                          <div key={opcaoIndex} className="flex items-center gap-2">
                            <Input
                              type="text"
                              value={opcao}
                              onChange={(e) => {
                                const novasOpcoes = [...pergunta.opcoes];
                                novasOpcoes[opcaoIndex] = e.target.value;
                                atualizarPergunta(index, 'opcoes', novasOpcoes);
                              }}
                              className="flex-1"
                            />
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Opções padrão: Sim, Não, Não se aplica
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {formData.checklist.length === 0 && (
              <div className="text-center py-8 text-gray-500 border-2 border-dashed rounded-lg">
                <p>Nenhuma pergunta adicionada</p>
                <p className="text-sm">Clique em "Adicionar Pergunta" para começar</p>
              </div>
            )}
          </div>

          <div className="flex gap-2 justify-end pt-4 border-t">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Salvando...' : 'Salvar Formulário'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function FormulariosPage() {
  const [checklists, setChecklists] = useState<IChecklist[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingChecklist, setEditingChecklist] = useState<IChecklist | undefined>();
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [modalConfirmOpen, setModalConfirmOpen] = useState(false);
  const [checklistParaDeletar, setChecklistParaDeletar] = useState<number | null>(null);

  const checklistService = new ChecklistService();

  useEffect(() => {
    carregarChecklists();
  }, []);

  const carregarChecklists = async () => {
    setLoading(true);
    try {
      const data = await checklistService.getChecklists();
      setChecklists(data);
    } catch (error) {
      console.error('Erro ao carregar formulários:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateChecklist = async (data: ICreateChecklist) => {
    const resultado = await checklistService.createChecklist(data);
    if (resultado) {
      await carregarChecklists();
    }
  };

  const handleUpdateChecklist = async (data: ICreateChecklist) => {
    if (editingChecklist) {
      const sucesso = await checklistService.updateChecklist(editingChecklist.id, data);
      if (sucesso) {
        await carregarChecklists();
      }
    }
  };

  const handleDeleteChecklist = async (id: number) => {
    setDeletingId(id);
    try {
      const sucesso = await checklistService.deleteChecklist(id);
      if (sucesso) {
        await carregarChecklists();
      }
    } catch (error) {
      console.error('Erro ao deletar formulário:', error);
    } finally {
      setDeletingId(null);
    }
  };

  const openModal = (checklist?: IChecklist) => {
    setEditingChecklist(checklist);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingChecklist(undefined);
  };

  const checklistsFiltrados = checklists.filter(checklist =>
    checklist.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    checklist.descricao.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
          <h1 className="text-2xl font-bold">Formulários (Checklists)</h1>
          <p className="text-gray-600">Gerencie os formulários do sistema</p>
        </div>
        <Button onClick={() => openModal()}>
          <PlusCircle className="h-4 w-4 mr-2" />
          Novo Formulário
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <Search className="h-4 w-4" />
              Buscar Formulários
            </label>
            <Input
              placeholder="Buscar por nome ou descrição..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Formulários Cadastrados</CardTitle>
          <CardDescription>
            {checklistsFiltrados.length} formulário(s) encontrado(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {checklistsFiltrados.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <p className="font-medium">Nenhum formulário encontrado.</p>
              <p className="text-sm">
                {checklists.length === 0
                  ? 'Comece criando o primeiro formulário.'
                  : 'Tente ajustar o termo de busca.'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {checklistsFiltrados.map(checklist => (
                <div key={checklist.id} className="border rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">{checklist.nome}</h3>
                      <p className="text-gray-600 text-sm mt-1">{checklist.descricao}</p>

                      <div className="mt-3">
                        <h4 className="font-medium text-sm mb-2">Perguntas ({checklist.checklist.length}):</h4>
                        <ul className="text-sm text-gray-600 space-y-1">
                          {checklist.checklist.slice(0, 3).map((pergunta, index) => (
                            <li key={index}>• {pergunta.pergunta}</li>
                          ))}
                          {checklist.checklist.length > 3 && (
                            <li className="text-blue-600">+ {checklist.checklist.length - 3} mais...</li>
                          )}
                        </ul>
                      </div>
                    </div>

                    <div className="flex gap-2 ml-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openModal(checklist)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setChecklistParaDeletar(checklist.id);
                          setModalConfirmOpen(true);
                        }}
                        disabled={deletingId === checklist.id}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ChecklistModal
        isOpen={modalOpen}
        onClose={closeModal}
        checklist={editingChecklist}
        onSave={editingChecklist ? handleUpdateChecklist : handleCreateChecklist}
      />

      <ConfirmModal
        isOpen={modalConfirmOpen}
        onClose={() => {
          setModalConfirmOpen(false);
          setChecklistParaDeletar(null);
        }}
        onConfirm={async () => {
          if (checklistParaDeletar !== null) {
            await handleDeleteChecklist(checklistParaDeletar);
            setChecklistParaDeletar(null);
          }
        }}
        title="Confirmar Exclusão"
        message="Tem certeza que deseja deletar este formulário?"
        type="warning"
        confirmText="Deletar"
        cancelText="Cancelar"
        variant="destructive"
        isLoading={deletingId !== null}
      />
    </div>
  );
}