"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Upload, File } from "lucide-react";
import { relatorioCondicionanteService, IRelatorioCondicionante } from "./services/RelatorioCondicionanteService";

interface RelatorioFormProps {
  condicionanteId: number;
  tipo: number;
  relatorio?: IRelatorioCondicionante | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function RelatorioForm({
  condicionanteId,
  tipo,
  relatorio,
  onClose,
  onSuccess
}: RelatorioFormProps) {
  const [titulo, setTitulo] = useState(relatorio?.titulo || "");
  const [descricao, setDescricao] = useState(relatorio?.descricao || "");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [nomeArquivo, setNomeArquivo] = useState(relatorio?.anexo?.nome || "");
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setArquivo(file);
      if (!nomeArquivo) {
        setNomeArquivo(file.name);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!titulo.trim()) {
      alert("Título é obrigatório");
      return;
    }

    if (!descricao.trim()) {
      alert("Descrição é obrigatória");
      return;
    }

    if (relatorio && !arquivo) {

      const sucesso = await relatorioCondicionanteService.editarRelatorio({
        relatorio_id: relatorio.id,
        titulo,
        descricao,
        nome_arquivo: nomeArquivo || relatorio.anexo?.nome
      });

      if (sucesso) {
        onSuccess();
      }
      return;
    }

    if (!arquivo) {
      alert("Arquivo é obrigatório");
      return;
    }

    if (!nomeArquivo.trim()) {
      alert("Nome do arquivo é obrigatório");
      return;
    }

    setLoading(true);
    try {
      if (relatorio) {

        const sucesso = await relatorioCondicionanteService.editarRelatorio({
          relatorio_id: relatorio.id,
          titulo,
          descricao,
          nome_arquivo: nomeArquivo,
          arquivo
        });

        if (sucesso) {
          onSuccess();
        }
      } else {

        const sucesso = await relatorioCondicionanteService.enviarRelatorio({
          condicionante_processo_id: condicionanteId,
          tipo,
          titulo,
          descricao,
          nome_arquivo: nomeArquivo,
          arquivo
        });

        if (sucesso) {
          onSuccess();
        }
      }
    } catch (error) {
      console.error("Erro ao salvar relatório:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="titulo">Título *</Label>
        <Input
          id="titulo"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          placeholder="Digite o título do relatório"
          required
        />
      </div>

      <div>
        <Label htmlFor="descricao">Descrição *</Label>
        <Textarea
          id="descricao"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Descreva o relatório de cumprimento da condicionante..."
          rows={6}
          required
        />
      </div>

      <div>
        <Label htmlFor="arquivo">
          {relatorio ? "Novo Arquivo (opcional)" : "Arquivo *"}
        </Label>
        <div className="mt-1 flex items-center gap-2">
          <Input
            id="arquivo"
            type="file"
            onChange={handleFileChange}
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            className="flex-1"
            required={!relatorio}
          />
          {arquivo && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <File className="h-4 w-4" />
              <span>{arquivo.name}</span>
            </div>
          )}
          {relatorio?.anexo && !arquivo && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <File className="h-4 w-4" />
              <span>{relatorio.anexo.nome}</span>
            </div>
          )}
        </div>
        {relatorio && (
          <p className="text-xs text-gray-500 mt-1">
            Deixe em branco para manter o arquivo atual
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="nomeArquivo">Nome do Arquivo *</Label>
        <Input
          id="nomeArquivo"
          value={nomeArquivo}
          onChange={(e) => setNomeArquivo(e.target.value)}
          placeholder="Digite o nome do arquivo"
          required
        />
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Cancelar
        </Button>
        <Button type="submit" disabled={loading}>
          <Upload className="h-4 w-4 mr-2" />
          {loading ? "Salvando..." : relatorio ? "Atualizar" : "Enviar"}
        </Button>
      </div>
    </form>
  );
}
