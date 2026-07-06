'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Save, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/services/Api";

interface Documento {
  id: number;
  item: string;
  Descricao: string;
  obrigatorio: boolean;
}

interface Entidade {
  id: number;
  nome: string;
  descricao?: string;
}

interface Documentacao {
  id?: number;
  entidade: number;
  documentos: Documento[];
}

interface EntidadeComDocumentacao {
  entidade: Entidade;
  documentacao: Documentacao;
}

export default function EntidadesPage() {
  const [entidades, setEntidades] = useState<EntidadeComDocumentacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [editandoEntidade, setEditandoEntidade] = useState<number | null>(null);
  const [novoDocumento, setNovoDocumento] = useState<Partial<Documento>>({
    item: '',
    Descricao: '',
    obrigatorio: true
  });

  useEffect(() => {
    carregarEntidades();
  }, []);

  const carregarEntidades = async () => {
    try {
      const response = await api.get('/entidades/documentacoes/por_entidade/');
      setEntidades(response.data as EntidadeComDocumentacao[]);
    } catch (error) {
      console.error('Erro ao carregar entidades:', error);
      toast.error('Erro ao carregar entidades');
    } finally {
      setLoading(false);
    }
  };

  const adicionarDocumento = async (entidadeId: number) => {
    if (!novoDocumento.item || !novoDocumento.Descricao) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    try {
      const response = await api.post(`/entidades/entidades/${entidadeId}/adicionar_documento/`, novoDocumento);

      setEntidades(prev => prev.map(ent => {
        if (ent.entidade.id === entidadeId) {
          return {
            ...ent,
            documentacao: response.data as Documentacao
          };
        }
        return ent;
      }));

      setNovoDocumento({
        item: '',
        Descricao: '',
        obrigatorio: true
      });

      toast.success('Documento adicionado com sucesso!');
    } catch (error) {
      console.error('Erro ao adicionar documento:', error);
      toast.error('Erro ao adicionar documento');
    }
  };

  const removerDocumento = async (entidadeId: number, documentoId: number) => {
    try {
      const response = await api.delete(`/entidades/entidades/${entidadeId}/remover_documento/`, {
        data: { documento_id: documentoId }
      });

      setEntidades(prev => prev.map(ent => {
        if (ent.entidade.id === entidadeId) {
          return {
            ...ent,
            documentacao: response.data as Documentacao
          };
        }
        return ent;
      }));

      toast.success('Documento removido com sucesso!');
    } catch (error) {
      console.error('Erro ao remover documento:', error);
      toast.error('Erro ao remover documento');
    }
  };

  const atualizarDocumentacao = async (entidadeId: number, documentos: Documento[]) => {
    try {
      const response = await api.put(`/entidades/entidades/${entidadeId}/documentacao/`, {
        documentos
      });

      setEntidades(prev => prev.map(ent => {
        if (ent.entidade.id === entidadeId) {
          return {
            ...ent,
            documentacao: response.data as Documentacao
          };
        }
        return ent;
      }));

      setEditandoEntidade(null);
      toast.success('Documentação atualizada com sucesso!');
    } catch (error) {
      console.error('Erro ao atualizar documentação:', error);
      toast.error('Erro ao atualizar documentação');
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Carregando entidades...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Gestão de Entidades</h1>
        <p className="text-gray-600">
          Configure os documentos obrigatórios para cada entidade
          </p>
        </div>

      <div className="grid gap-6">
        {entidades.map((entidadeComDoc) => (
          <Card key={entidadeComDoc.entidade.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>{entidadeComDoc.entidade.nome}</CardTitle>
                  <CardDescription>
                    {entidadeComDoc.entidade.descricao || 'Sem descrição'}
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Badge variant="secondary">
                    {entidadeComDoc.documentacao.documentos.length} documentos
                  </Badge>
                  <Badge variant="outline">
                    {entidadeComDoc.documentacao.documentos.filter(d => d.obrigatorio).length} obrigatórios
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditandoEntidade(
                      editandoEntidade === entidadeComDoc.entidade.id ? null : entidadeComDoc.entidade.id
                    )}
                  >
                    <Edit className="w-4 h-4" />
        </Button>
      </div>
              </div>
          </CardHeader>
            <CardContent>
              <div className="space-y-3 mb-6">
                {entidadeComDoc.documentacao.documentos.map((documento) => (
                  <div
                    key={documento.id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <Badge variant={documento.obrigatorio ? "destructive" : "secondary"}>
                        {documento.obrigatorio ? "Obrigatório" : "Opcional"}
                      </Badge>
            <div>
                        <div className="font-medium">{documento.item}</div>
                        <div className="text-sm text-gray-600">{documento.Descricao}</div>
                      </div>
                    </div>
                    {editandoEntidade === entidadeComDoc.entidade.id && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removerDocumento(entidadeComDoc.entidade.id, documento.id)}
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    )}
                  </div>
                ))}
            </div>

              {editandoEntidade === entidadeComDoc.entidade.id && (
                <div className="border-t pt-4">
                  <h4 className="font-medium mb-3">Adicionar Novo Documento</h4>
                  <div className="grid gap-4">
            <div>
                      <Label htmlFor={`item-${entidadeComDoc.entidade.id}`}>Nome do Documento</Label>
              <Input
                        id={`item-${entidadeComDoc.entidade.id}`}
                        value={novoDocumento.item || ''}
                        onChange={(e) => setNovoDocumento(prev => ({ ...prev, item: e.target.value }))}
                        placeholder="Ex: RG e CPF do Responsável"
              />
            </div>
                    <div>
                      <Label htmlFor={`desc-${entidadeComDoc.entidade.id}`}>Descrição</Label>
                      <Textarea
                        id={`desc-${entidadeComDoc.entidade.id}`}
                        value={novoDocumento.Descricao || ''}
                        onChange={(e) => setNovoDocumento(prev => ({ ...prev, Descricao: e.target.value }))}
                        placeholder="Descrição detalhada do documento"
                      />
            </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id={`obrigatorio-${entidadeComDoc.entidade.id}`}
                        checked={novoDocumento.obrigatorio}
                        onChange={(e) => setNovoDocumento(prev => ({ ...prev, obrigatorio: e.target.checked }))}
                        className="rounded border-gray-300"
                      />
                      <Label htmlFor={`obrigatorio-${entidadeComDoc.entidade.id}`}>
                        Documento obrigatório
                      </Label>
                    </div>
                      <Button
                      onClick={() => adicionarDocumento(entidadeComDoc.entidade.id)}
                      className="w-fit"
                      >
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Documento
                      </Button>
                    </div>
                  </div>
              )}
                </CardContent>
              </Card>
        ))}
      </div>
    </div>
  );
}