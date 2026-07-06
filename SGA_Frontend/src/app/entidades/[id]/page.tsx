"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { EntidadeService, Entidade } from "@/services/EntidadeService";
import { AuthService } from "@/services/AuthService";
import { toast } from "react-toastify";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { PrazosEditor, PrazoItem } from "@/components/PrazosEditor";

export default function EditarEntidadePage() {
  const params = useParams();
  const router = useRouter();
  const entidadeId = Number(params?.id);

  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [entidade, setEntidade] = useState<Entidade | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authorized, setAuthorized] = useState<boolean>(false);

  const [nome, setNome] = useState<string>("");
  const [descricao, setDescricao] = useState<string>("");
  const [secretariaNome, setSecretariaNome] = useState<string>("");
  const [secreatriaSigla, setSecreatriaSigla] = useState<string>("");
  const [enderecoId, setEnderecoId] = useState<number | undefined>(undefined);
  const [taxasText, setTaxasText] = useState<string>("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [imagemFile, setImagemFile] = useState<File | null>(null);

  const [prazosItems, setPrazosItems] = useState<PrazoItem[]>([]);

  useEffect(() => {
    if (!entidadeId || Number.isNaN(entidadeId)) return;
    setLoading(true);

    const verifyAuth = async () => {
      setAuthLoading(true);
      try {
        const auth = new AuthService();
        const me = await auth.getMe();
        if (!me) { setAuthorized(false); return; }
        const userEntidadeId = me?.entidade_id ?? me?.entidadeId ?? me?.entidade?.id;
        const role = me?.role ?? me?.papel ?? me?.perfil;
        const isAdmin = me?.is_admin === true || role === "admin" || role === "ADMIN";
        setAuthorized(isAdmin || userEntidadeId === entidadeId);
      } catch (err) {
        console.error("Falha ao verificar permissões", err);
        setAuthorized(false);
      } finally {
        setAuthLoading(false);
      }
    };

    verifyAuth();

    EntidadeService.getEntidade(entidadeId)
      .then((data) => {
        setEntidade(data);
        setNome(data.nome ?? "");
        setDescricao(data.descricao ?? "");
        setSecretariaNome(data.secretaria_nome ?? "");
        setSecreatriaSigla(data.secreatria_sigla ?? "");
        setEnderecoId(data.endereco);

        try {
          const parsed =
            typeof data.prazos === "string"
              ? JSON.parse(data.prazos)
              : data.prazos;
          setPrazosItems(Array.isArray(parsed) ? parsed : []);
        } catch {
          setPrazosItems([]);
        }

        try {
          setTaxasText(
            typeof data.taxas === "string"
              ? data.taxas
              : JSON.stringify(data.taxas ?? {}, null, 2)
          );
        } catch {
          setTaxasText("{}");
        }
      })
      .catch((err) => {
        console.error(err);
        toast.error("Falha ao carregar entidade");
      })
      .finally(() => setLoading(false));
  }, [entidadeId]);

  const handleSavePrazos = async (prazos: PrazoItem[]) => {
    if (!authorized) {
      toast.error("Você não tem permissão para editar esta entidade.");
      return;
    }
    setPrazosItems(prazos);
    await EntidadeService.atualizarEntidade(entidadeId, {
      prazos: JSON.stringify(prazos),
    });

  };

  const handleSalvar = async () => {
    if (!entidadeId) return;
    if (!authorized) {
      toast.error("Você não tem permissão para editar esta entidade.");
      return;
    }
    setSaving(true);

    let taxasValue: string | Record<string, any> = taxasText;
    try {
      taxasValue = JSON.parse(taxasText);
    } catch {

    }

    try {
      const updated = await EntidadeService.atualizarEntidade(entidadeId, {
        nome,
        descricao,
        secretaria_nome: secretariaNome,
        secreatria_sigla: secreatriaSigla,
        endereco: typeof enderecoId !== "undefined" ? enderecoId : undefined,
        prazos: JSON.stringify(prazosItems),
        taxas: taxasValue,
        logo: logoFile,
        imagem: imagemFile,
      });
      setEntidade(updated);
      router.refresh();
    } catch (error: any) {
      console.error(error);
      toast.error("Erro ao salvar alterações");
    } finally {
      setSaving(false);
    }
  };

  if (!entidadeId || Number.isNaN(entidadeId)) {
    return <div>Parâmetro de entidade inválido.</div>;
  }

  return (
    <div className="p-4 max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-semibold">Editar Entidade</h1>

      {loading || authLoading ? (
        <Card className="p-4">
          <div>Carregando dados...</div>
        </Card>
      ) : (
        <>
          <Card className="p-4">
            <h2 className="text-base font-medium mb-4">Dados gerais</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSalvar();
              }}
              className="space-y-4"
            >
              {!authorized && (
                <div className="text-sm text-red-600">
                  Você não tem permissão para editar esta entidade.
                </div>
              )}

              <div>
                <Label htmlFor="nome">Nome</Label>
                <Input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} disabled={!authorized} />
              </div>

              <div>
                <Label htmlFor="descricao">Descrição</Label>
                <Textarea
                  id="descricao"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  rows={4}
                  disabled={!authorized}
                />
              </div>

              <div>
                <Label htmlFor="secretaria_nome">Nome da Secretaria</Label>
                <Input
                  id="secretaria_nome"
                  value={secretariaNome}
                  onChange={(e) => setSecretariaNome(e.target.value)}
                  disabled={!authorized}
                />
              </div>

              <div>
                <Label htmlFor="secreatria_sigla">Sigla da Secretaria</Label>
                <Input
                  id="secreatria_sigla"
                  value={secreatriaSigla}
                  onChange={(e) => setSecreatriaSigla(e.target.value)}
                  disabled={!authorized}
                />
              </div>

              <div>
                <Label htmlFor="endereco">Endereço (Código)</Label>
                <Input
                  id="endereco"
                  type="number"
                  value={typeof enderecoId === "number" ? enderecoId : 0}
                  onChange={(e) => setEnderecoId(Number(e.target.value) || undefined)}
                  disabled={!authorized}
                />
              </div>

              <div>
                <Label htmlFor="taxas">Taxas (em JSON)</Label>
                <Textarea
                  id="taxas"
                  value={taxasText}
                  onChange={(e) => setTaxasText(e.target.value)}
                  rows={6}
                  disabled={!authorized}
                />
              </div>

              <div>
                <Label htmlFor="logo">Logo</Label>
                <Input
                  id="logo"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)}
                  disabled={!authorized}
                />
              </div>

              <div>
                <Label htmlFor="imagem">Imagem</Label>
                <Input
                  id="imagem"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImagemFile(e.target.files?.[0] ?? null)}
                  disabled={!authorized}
                />
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={saving || !authorized}>
                  {saving ? "Salvando..." : "Salvar alterações"}
                </Button>
                <Button type="button" variant="secondary" onClick={() => router.back()}>
                  Cancelar
                </Button>
              </div>
            </form>
          </Card>

          <Card className="p-4">
            <h2 className="text-base font-medium mb-1">Prazos internos por processo</h2>
            <PrazosEditor
              prazos={prazosItems}
              onSave={handleSavePrazos}
              readOnly={!authorized}
            />
          </Card>
        </>
      )}
    </div>
  );
}