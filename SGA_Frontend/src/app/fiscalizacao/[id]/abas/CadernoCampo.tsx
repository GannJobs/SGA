"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import TipTapEditor from "@/componentes/TipTapEditor";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Save, X, FileText, User, Calendar, Loader2 } from "lucide-react";
import { CadernoCampoService, ICadernoCampo } from "@/services/fiscalizacao/CadernoCampoService";
 import { toast } from "react-toastify";
 import { useLayout } from "@/componentes/ClientLayout";
import { ConfirmModal } from "@/componentes/ConfirmModal";

interface CadernoCampoProps {
  fiscalizacaoId: string;
  disabled?: boolean;
}

export default function CadernoCampo({ fiscalizacaoId, disabled = false }: CadernoCampoProps) {
     const { userRole } = useLayout();
     const isUsuarioExterno = userRole === "1";

  const [cadernos, setCadernos] = useState<ICadernoCampo[]>([]);
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState<number | null>(null);
  const [novoCaderno, setNovoCaderno] = useState("");
  const [anotacaoEditada, setAnotacaoEditada] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [modalConfirmOpen, setModalConfirmOpen] = useState(false);
  const [cadernoParaDeletar, setCadernoParaDeletar] = useState<number | null>(null);

  const cadernoCampoService = new CadernoCampoService();

  const loadCadernos = useCallback(async () => {
    setLoading(true);
    try {
      const data = await cadernoCampoService.getCadernosCampo(fiscalizacaoId);
      setCadernos(data);
    } catch (error) {
      console.error("Erro ao carregar cadernos:", error);
      toast.error("Erro ao carregar cadernos de campo");
    } finally {
      setLoading(false);
    }
  }, [fiscalizacaoId]);

  useEffect(() => {
    loadCadernos();
  }, [loadCadernos]);

  const handleCriarCaderno = async () => {
    if (!novoCaderno.trim() || disabled) {
      toast.warning("Digite uma anotação para o caderno");
      return;
    }

    setSalvando(true);
    try {
      await cadernoCampoService.createCadernoCampo(fiscalizacaoId, {
        anotacao: novoCaderno.trim(),
      });

      setNovoCaderno("");
      await loadCadernos();
      toast.success("Caderno de campo criado com sucesso!");
    } catch (error) {
      console.error("Erro ao criar caderno:", error);
      toast.error("Erro ao criar caderno de campo");
    } finally {
      setSalvando(false);
    }
  };

  const handleIniciarEdicao = (caderno: ICadernoCampo) => {
    if (disabled) return;
    setEditando(caderno.id);
    setAnotacaoEditada(caderno.anotacao);
  };

  const handleCancelarEdicao = () => {
    setEditando(null);
    setAnotacaoEditada("");
  };

  const handleSalvarEdicao = async (cadernoId: number) => {
    if (!anotacaoEditada.trim() || disabled) {
      toast.warning("A anotação não pode estar vazia");
      return;
    }

    setSalvando(true);
    try {
      await cadernoCampoService.updateCadernoCampo(cadernoId, {
        anotacao: anotacaoEditada,
      });

      await loadCadernos();
      setEditando(null);
      setAnotacaoEditada("");
      toast.success("Caderno atualizado com sucesso!");
    } catch (error) {
      console.error("Erro ao atualizar caderno:", error);
      toast.error("Erro ao atualizar caderno");
    } finally {
      setSalvando(false);
    }
  };

  const handleDeletarCaderno = (cadernoId: number) => {
    if (disabled) return;
    setCadernoParaDeletar(cadernoId);
    setModalConfirmOpen(true);
  };

  const handleConfirmarDeletar = async () => {
    if (!cadernoParaDeletar) return;

    try {
      await cadernoCampoService.deleteCadernoCampo(fiscalizacaoId, cadernoParaDeletar);
      setCadernos((prev) => prev.filter((cad) => cad.id !== cadernoParaDeletar));
      toast.success("Caderno excluído com sucesso!");
      setCadernoParaDeletar(null);
    } catch (error) {
      console.error("Erro ao excluir caderno:", error);
      toast.error("Erro ao excluir caderno");
    }
  };

  const renderTecnicoNome = (tecnico: any) => {
    if (typeof tecnico === "string") return tecnico;
    return tecnico?.nome || "Não informado";
  };

  const cadernosOrdenados = [...cadernos].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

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
    <div className="space-y-6">
      {!isUsuarioExterno && (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Nova Anotação no Caderno de Campo
          </CardTitle>
          <CardDescription>
            Adicione observações e anotações sobre a fiscalização em andamento
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Label htmlFor="anotacao">Anotação</Label>
            <div className="min-h-[120px] resize-y mt-1 overflow-auto">
              <TipTapEditor
                value={novoCaderno}
                onChange={setNovoCaderno}
                placeholder="Descreva as observações, constatações e informações relevantes da fiscalização..."
              />
            </div>
            <div className="flex justify-end">
              <Button
                onClick={handleCriarCaderno}
                 disabled={salvando || !novoCaderno.trim() || disabled || isUsuarioExterno}
              >
                {salvando ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                {salvando ? "Salvando..." : "Adicionar Anotação"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Anotações do Caderno de Campo
          </CardTitle>
          <CardDescription>
            {cadernos.length} anotações registradas nesta fiscalização
            {disabled && " (Somente leitura)"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {cadernos.length === 0 ? (
            <div className="text-center py-12 text-gray-500 border-2 border-dashed rounded-lg">
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="font-medium text-lg mb-2">Nenhuma anotação encontrada</p>
              <p className="text-sm">
                {disabled
                  ? "Não há anotações registradas para esta fiscalização"
                  : "Comece adicionando a primeira anotação do caderno de campo"}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {cadernosOrdenados.map((caderno) => (
                <div
                  key={caderno.id}
                  className="border rounded-lg p-4 hover:shadow-md transition-shadow bg-white"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {renderTecnicoNome(caderno.tecnico)}
                      </Badge>
                      <Badge variant="secondary" className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {caderno.created_at}
                      </Badge>
                    </div>
                     {!disabled && !isUsuarioExterno && (
                      <div className="flex gap-2">
                        {editando === caderno.id ? (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleCancelarEdicao}
                              disabled={salvando}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleSalvarEdicao(caderno.id)}
                              disabled={salvando}
                            >
                              {salvando ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Save className="h-4 w-4" />
                              )}
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleIniciarEdicao(caderno)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDeletarCaderno(caderno.id)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  {editando === caderno.id ? (
                    <TipTapEditor
                      value={anotacaoEditada}
                      onChange={setAnotacaoEditada}
                      placeholder="Digite a anotação..."
                    />
                  ) : (
                    <div
                      className="tiptap-content text-gray-700"
                      dangerouslySetInnerHTML={{ __html: caderno.anotacao }}
                    />
                  )}
                  {caderno.updated_at !== caderno.created_at && (
                    <div className="mt-2 pt-2 border-t border-gray-100">
                      <p className="text-xs text-gray-500">
                        Atualizado em:{" "}
                        {caderno.updated_at} às{" "}
                        {caderno.updated_at}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmModal
        isOpen={modalConfirmOpen}
        onClose={() => {
          setModalConfirmOpen(false);
          setCadernoParaDeletar(null);
        }}
        onConfirm={handleConfirmarDeletar}
        title="Confirmar Exclusão"
        message="Tem certeza que deseja excluir este caderno de campo?"
        type="warning"
        confirmText="Excluir"
        cancelText="Cancelar"
        variant="destructive"
      />
    </div>
  );
}