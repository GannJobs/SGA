"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Save, Image as ImageIcon, FileImage, User, Building2, Calendar, DollarSign, MapPin, Phone, Mail, FileSignature, Sparkles, Edit, Lock, CreditCard, Leaf, ArrowLeftRight, FileCheck, Info } from "lucide-react";
import { EntidadeService, Entidade } from "@/services/EntidadeService";
import { AuthService } from "@/services/AuthService";
import { api } from "@/services/Api";
import { toast } from "react-toastify";
import { previewUrlFromAnexo } from "@/utils/getImageFromS3";

interface Prazo {
  id: number;
  nome: string;
  prazo: number;
  tipoL?: number;
}

interface Taxa {
  id: number;
  nome: string;
  tipo: number;
  valor: number;
  tipoL?: number;
}

interface MeResponse {
  usuario: {
    id: number;
    usuario_sistema: {
      id: number;
      username: string;
      first_name: string;
      last_name: string;
      email: string;
    };
    contato: {
      id: number;
      telefone: string;
      celular: string;
    };
    endereco: {
      id: number;
      estado: {
        id: number;
        nome: string;
      } | null;
      cidade: {
        id: number;
        estado: {
          id: number;
          nome: string;
        };
        nome: string;
      } | null;
      estado_str?: string | null;
      cidade_str?: string | null;
      logradouro: string;
      bairro: string;
      numero: string;
      cep: string;
      complemento: string | null;
    };
    cpf: string | null;
    data_nascimento: string | null;
    cnpj: string | null;
    nome_fantasia: string | null;
    tipo: number | null;
    interno: boolean;
    assinatura: any;
    comprovante_inscricao_estadual: { id: number; nome: string; reference_id: string } | null;
    entidade: any;
  };
  entidade: {
    id: number;
    nome: string;
    descricao: string;
    secretaria_nome: string;
    secreatria_sigla: string;
    nome_secretario: string;
    assinatura_secretario: any;
    logo: any;
    imagem: any;
    prazos: Prazo[];
    taxas: Taxa[];
    pagamento_automatico: boolean;
    compensacao_ambiental: boolean;
    endereco: number;
  } | null;
  role: {
    id: number;
    nome: string;
    descricao: string;
    tipoL?: number;
  } | number;
}

const DictTipos = {
  1: "Licença Prévia (LP)",
  2: "Licença de Instalação (LI)",
  3: "Licença de Operação (LO)",
  4: "Licença Simplificada (LS)",
  5: "Licença de Operação Corretiva (LOC)",
  6: "Licença Ambiental de Recuperação (LAR)",
  7: "Licença de Instalação e Operação (LIO)",
  8: "Licença Ambiental Unificada (LAU)",
  9: "Licença de Regularização (LR)",
  10: "Licença de Alteração (LA)",
}

const formatarNomeTaxa = (taxa: Taxa, prazos: Prazo[]): string => {
  const prazo = prazos.find(p => p.id === taxa.tipo);
  const nomePrazo = prazo?.nome || '';
  let nomeCompleto = nomePrazo;
  if (taxa.tipoL && DictTipos[taxa.tipoL as keyof typeof DictTipos]) {
    nomeCompleto += ` - ${DictTipos[taxa.tipoL as keyof typeof DictTipos]}`;
  }
  nomeCompleto += ` - ${taxa.nome}`;
  return nomeCompleto;
}

const formatarCpfCnpj = (valor?: string | null): string => {
  if (!valor) return "Não informado";
  const somenteDigitos = valor.replace(/\D/g, "");
  if (somenteDigitos.length === 11) {
    return somenteDigitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  }
  if (somenteDigitos.length === 14) {
    return somenteDigitos.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  }
  return valor;
}

const mascararCpfCnpj = (valor: string): string => {
  const d = valor.replace(/\D/g, "").slice(0, 14);
  if (d.length <= 11) {

    return d
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }

  return d
    .replace(/(\d{2})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
};

const mascararTelefone = (valor: string): string => {
  const d = valor.replace(/\D/g, "").slice(0, 13);

  if (d.length === 0) return "";

  if (d.length > 10) {
    const ddi = d.slice(0, 2);
    const ddd = d.slice(2, 4);
    const num = d.slice(4);
    if (num.length <= 8) {

      const p1 = num.slice(0, 4);
      const p2 = num.slice(4);
      return `${ddi} (${ddd}) ${p1}${p2 ? "-" + p2 : ""}`;
    }

    const p1 = num.slice(0, 5);
    const p2 = num.slice(5);
    return `${ddi} (${ddd}) ${p1}${p2 ? "-" + p2 : ""}`;
  }

  if (d.length <= 2) return d;
  const ddd = d.slice(0, 2);
  const num = d.slice(2);
  if (num.length === 0) return `(${ddd}) `;
  if (num.length <= 4) return `(${ddd}) ${num}`;
  if (num.length <= 8) {

    return `(${ddd}) ${num.slice(0, 4)}-${num.slice(4)}`;
  }

  return `(${ddd}) ${num.slice(0, 5)}-${num.slice(5)}`;
};

const exibirTelefone = (valor?: string | null): string => {
  if (!valor) return "Não informado";
  return mascararTelefone(valor);
};

export default function EditarEntidadePage() {
  const router = useRouter();
  const authService = new AuthService();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [meData, setMeData] = useState<MeResponse | null>(null);
  const [formData, setFormData] = useState<Partial<Entidade>>({
    nome: "",
    descricao: "",
    secretaria_nome: "",
    secreatria_sigla: "",
    endereco: undefined,
  });
  const [nomeSecretario, setNomeSecretario] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [imagemFile, setImagemFile] = useState<File | null>(null);
  const [assinaturaSecretarioFile, setAssinaturaSecretarioFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [imagemPreview, setImagemPreview] = useState<string | null>(null);
  const [assinaturaSecretarioPreview, setAssinaturaSecretarioPreview] = useState<string | null>(null);
  const [editandoPrazos, setEditandoPrazos] = useState(false);
  const [editandoTaxas, setEditandoTaxas] = useState(false);
  const [prazosEditados, setPrazosEditados] = useState<Prazo[]>([]);
  const [taxasEditadas, setTaxasEditadas] = useState<Taxa[]>([]);
  const [salvandoPrazos, setSalvandoPrazos] = useState(false);
  const [salvandoTaxas, setSalvandoTaxas] = useState(false);
  const [editandoUsuario, setEditandoUsuario] = useState(false);
  const [salvandoUsuario, setSalvandoUsuario] = useState(false);
  const [contatoEditado, setContatoEditado] = useState({ telefone: "", celular: "" });
  const [enderecoEditado, setEnderecoEditado] = useState({
    logradouro: "",
    bairro: "",
    numero: "",
    cep: "",
    complemento: "",
    cidade: { id: 0, nome: "" },
    estado: { id: 0, nome: "" }
  });

  const [dadosPessoaisEditados, setDadosPessoaisEditados] = useState({
    first_name: "",
    last_name: "",
    email: "",
    cpf: "",
    cnpj: "",
    nome_fantasia: "",
    data_nascimento: "",
  });

  const [assinaturaFile, setAssinaturaFile] = useState<File | null>(null);
  const [assinaturaPreview, setAssinaturaPreview] = useState<string | null>(null);
  const [comprovanteFile, setComprovanteFile] = useState<File | null>(null);
  const [comprovantePreview, setComprovantePreview] = useState<string | null>(null);
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [salvandoSenha, setSalvandoSenha] = useState(false);

  const [pagamentoAutomatico, setPagamentoAutomatico] = useState(false);
  const [compensacaoAmbiental, setCompensacaoAmbiental] = useState(false);
  const [salvandoConfiguracoes, setSalvandoConfiguracoes] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const userData = await authService.getMe();
        if (!userData) {
          toast.error("Erro ao carregar dados do usuário");
          router.push("/");
          return;
        }

        const roleId = typeof userData.role === 'number' ? userData.role : userData.role.id;
        if (roleId === 1 && !userData.entidade) {
          setMeData(userData);
          const baseUrlExterno = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
          setAssinaturaPreview(
            await previewUrlFromAnexo(userData.usuario?.assinatura, baseUrlExterno)
          );

          inicializarDadosPessoais(userData.usuario);
          setLoading(false);
          return;
        }

        if (roleId === 2 && !userData.entidade) {
          toast.error("Usuário não possui entidade associada");
          router.push("/");
          return;
        }

        setMeData(userData);
        const entidade = userData.entidade;

        if (!entidade) {
          setLoading(false);
          return;
        }

        setFormData({
          nome: entidade.nome || "",
          descricao: entidade.descricao || "",
          secretaria_nome: entidade.secretaria_nome || "",
          secreatria_sigla: entidade.secreatria_sigla || "",
          endereco: entidade.endereco,
        });

        setNomeSecretario(entidade.nome_secretario || "");

        if (entidade.prazos) setPrazosEditados([...entidade.prazos]);
        if (entidade.taxas) setTaxasEditadas([...entidade.taxas]);

        setPagamentoAutomatico(!!entidade.pagamento_automatico);
        setCompensacaoAmbiental(!!entidade.compensacao_ambiental);

        if (userData.usuario.contato) {
          setContatoEditado({
            telefone: userData.usuario.contato.telefone || "",
            celular: userData.usuario.contato.celular || ""
          });
        }
        if (userData.usuario.endereco) {
          const endereco = userData.usuario.endereco;
          setEnderecoEditado({
            logradouro: endereco.logradouro || "",
            bairro: endereco.bairro || "",
            numero: endereco.numero || "",
            cep: endereco.cep || "",
            complemento: endereco.complemento || "",
            cidade: endereco.cidade || { id: 0, nome: endereco.cidade_str || "" },
            estado: endereco.estado || { id: 0, nome: endereco.estado_str || "" }
          });
        }

        inicializarDadosPessoais(userData.usuario);

        const baseUrl = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
        const [assinaturaUrl, logoUrl, imagemUrl, secretarioUrl, comprovanteUrl] = await Promise.all([
          previewUrlFromAnexo(userData.usuario.assinatura, baseUrl),
          previewUrlFromAnexo(entidade.logo, baseUrl),
          previewUrlFromAnexo(entidade.imagem, baseUrl),
          previewUrlFromAnexo(entidade.assinatura_secretario, baseUrl),
          previewUrlFromAnexo(userData.usuario.comprovante_inscricao_estadual, baseUrl),
        ]);
        setAssinaturaPreview(assinaturaUrl);
        setLogoPreview(logoUrl);
        setImagemPreview(imagemUrl);
        setAssinaturaSecretarioPreview(secretarioUrl);
        setComprovantePreview(comprovanteUrl);
      } catch (error: any) {
        console.error("Erro ao carregar dados:", error);
        toast.error(error.response?.data?.message || "Erro ao carregar dados");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const inicializarDadosPessoais = (usuario: MeResponse["usuario"]) => {
    const isPJ = !!usuario.cnpj;
    setDadosPessoaisEditados({
      first_name: isPJ ? "" : (usuario.usuario_sistema?.first_name || ""),
      last_name:  isPJ ? "" : (usuario.usuario_sistema?.last_name || ""),
      email: usuario.usuario_sistema?.email || "",
      cpf: isPJ ? "" : mascararCpfCnpj(usuario.cpf || ""),
      cnpj: isPJ ? mascararCpfCnpj(usuario.cnpj || "") : "",
      nome_fantasia: isPJ ? (usuario.nome_fantasia || "") : "",
      data_nascimento: isPJ ? "" : (usuario.data_nascimento || ""),
    });
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "logo" | "imagem" | "assinatura_secretario"
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      if (type === "logo") {
        setLogoFile(file);
        const reader = new FileReader();
        reader.onloadend = () => setLogoPreview(reader.result as string);
        reader.readAsDataURL(file);
      } else if (type === "imagem") {
        setImagemFile(file);
        const reader = new FileReader();
        reader.onloadend = () => setImagemPreview(reader.result as string);
        reader.readAsDataURL(file);
      } else {
        setAssinaturaSecretarioFile(file);
        const reader = new FileReader();
        reader.onloadend = () => setAssinaturaSecretarioPreview(reader.result as string);
        reader.readAsDataURL(file);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!meData?.entidade?.id) {
      toast.error("ID da entidade não encontrado");
      return;
    }

    setSaving(true);
    try {
      const dataToUpdate: any = { ...formData, nome_secretario: nomeSecretario };
      if (logoFile) dataToUpdate.logo = logoFile;
      if (imagemFile) dataToUpdate.imagem = imagemFile;
      if (assinaturaSecretarioFile) dataToUpdate.assinatura_secretario = assinaturaSecretarioFile;

      await EntidadeService.atualizarEntidade(meData.entidade!.id, dataToUpdate);

      const userData = await authService.getMe();
      setMeData(userData);
      const entidade = userData.entidade;

      if (entidade) {
        setFormData({
          nome: entidade.nome || "",
          descricao: entidade.descricao || "",
          secretaria_nome: entidade.secretaria_nome || "",
          secreatria_sigla: entidade.secreatria_sigla || "",
          endereco: entidade.endereco,
        });
        setNomeSecretario(entidade.nome_secretario || "");
      }
      setLogoFile(null);
      setImagemFile(null);
      setAssinaturaSecretarioFile(null);
    } catch (error: any) {
      console.error("Erro ao atualizar entidade:", error);
      toast.error(error.response?.data?.message || "Erro ao atualizar entidade ❌");
    } finally {
      setSaving(false);
    }
  };

  const formatarData = (data: string) => {
    if (!data) return "Não informado";
    try {
      return new Date(data).toLocaleDateString('pt-BR');
    } catch {
      return data;
    }
  };

  const formatarEndereco = (endereco: any) => {
    if (!endereco) return "Não informado";
    const cidadeNome = endereco.cidade?.nome || endereco.cidade_str || "";
    const estadoNome = endereco.estado?.nome || endereco.estado_str || "";
    const partes = [
      `${endereco.logradouro}, ${endereco.numero}`,
      endereco.complemento,
      endereco.bairro,
      cidadeNome && estadoNome ? `${cidadeNome} - ${estadoNome}` : cidadeNome || estadoNome,
      endereco.cep
    ].filter(Boolean);
    return partes.join(", ");
  };

  const handleIniciarEdicaoPrazos = () => {
    if (meData?.entidade?.prazos) {
      setPrazosEditados([...meData.entidade.prazos]);
      setEditandoPrazos(true);
    }
  };

  const handleCancelarEdicaoPrazos = () => {
    if (meData?.entidade?.prazos) setPrazosEditados([...meData.entidade.prazos]);
    setEditandoPrazos(false);
  };

  const handleSalvarPrazos = async () => {
    if (!meData?.entidade?.id) { toast.error("ID da entidade não encontrado"); return; }
    setSalvandoPrazos(true);
    try {
      await api.patch(`/api/entidades/${meData.entidade.id}/`, { prazos: prazosEditados });
      toast.success("Prazos atualizados com sucesso!");
      const userData = await authService.getMe();
      setMeData(userData);
      if (userData.entidade?.prazos) setPrazosEditados([...userData.entidade.prazos]);
      setEditandoPrazos(false);
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || error.response?.data?.message || "Erro ao atualizar prazos ❌");
    } finally {
      setSalvandoPrazos(false);
    }
  };

  const handleAtualizarPrazo = (index: number, campo: 'nome' | 'prazo', valor: string | number) => {
    const novosPrazos = [...prazosEditados];
    novosPrazos[index] = { ...novosPrazos[index], [campo]: valor };
    setPrazosEditados(novosPrazos);
  };

  const handleSalvarConfiguracoes = async () => {
    if (!meData?.entidade?.id) { toast.error("ID da entidade não encontrado"); return; }
    setSalvandoConfiguracoes(true);
    try {
      const payload: Record<string, any> = {
        pagamento_automatico: pagamentoAutomatico,
        compensacao_ambiental: compensacaoAmbiental
      };
      await api.patch(`/api/entidades/${meData.entidade.id}/`, payload);
      toast.success("Configurações atualizadas com sucesso!");
      const userData = await authService.getMe();
      setMeData(userData);
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || error.response?.data?.message || "Erro ao atualizar configurações ❌");
    } finally {
      setSalvandoConfiguracoes(false);
    }
  };

  const handleIniciarEdicaoTaxas = () => {
    if (meData?.entidade?.taxas) {
      setTaxasEditadas([...meData.entidade.taxas]);
      setEditandoTaxas(true);
    }
  };

  const handleCancelarEdicaoTaxas = () => {
    if (meData?.entidade?.taxas) setTaxasEditadas([...meData.entidade.taxas]);
    setEditandoTaxas(false);
  };

  const handleSalvarTaxas = async () => {
    if (!meData?.entidade?.id) { toast.error("ID da entidade não encontrado"); return; }
    setSalvandoTaxas(true);
    try {
      await api.patch(`/api/entidades/${meData.entidade.id}/`, { taxas: taxasEditadas });
      toast.success("Taxas atualizadas com sucesso!");
      const userData = await authService.getMe();
      setMeData(userData);
      if (userData.entidade?.taxas) setTaxasEditadas([...userData.entidade.taxas]);
      setEditandoTaxas(false);
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || error.response?.data?.message || "Erro ao atualizar taxas ❌");
    } finally {
      setSalvandoTaxas(false);
    }
  };

  const handleAtualizarTaxa = (index: number, campo: 'nome' | 'valor' | 'tipo', valor: string | number) => {
    const novasTaxas = [...taxasEditadas];
    novasTaxas[index] = {
      ...novasTaxas[index],
      [campo]: campo === 'valor' ? parseFloat(String(valor)) || 0 : valor
    };
    setTaxasEditadas(novasTaxas);
  };

  const handleIniciarEdicaoUsuario = async () => {
    if (meData?.usuario) {
      setContatoEditado({
        telefone: mascararTelefone(meData.usuario.contato?.telefone || ""),
        celular: mascararTelefone(meData.usuario.contato?.celular || ""),
      });
      if (meData.usuario.endereco) {
        const endereco = meData.usuario.endereco;
        setEnderecoEditado({
          logradouro: endereco.logradouro || "",
          bairro: endereco.bairro || "",
          numero: endereco.numero || "",
          cep: endereco.cep || "",
          complemento: endereco.complemento || "",
          cidade: endereco.cidade || { id: 0, nome: endereco.cidade_str || "" },
          estado: endereco.estado || { id: 0, nome: endereco.estado_str || "" }
        });
      }
      inicializarDadosPessoais(meData.usuario);
      const baseUrl = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
      const [assinaturaUrl, comprovanteUrl] = await Promise.all([
        previewUrlFromAnexo(meData.usuario.assinatura, baseUrl),
        previewUrlFromAnexo(meData.usuario.comprovante_inscricao_estadual, baseUrl),
      ]);
      setAssinaturaPreview(assinaturaUrl);
      setComprovantePreview(comprovanteUrl);
      setEditandoUsuario(true);
    }
  };

  const handleCancelarEdicaoUsuario = () => {
    if (meData?.usuario) {
      setContatoEditado({
        telefone: mascararTelefone(meData.usuario.contato?.telefone || ""),
        celular: mascararTelefone(meData.usuario.contato?.celular || ""),
      });
      if (meData.usuario.endereco) {
        const endereco = meData.usuario.endereco;
        setEnderecoEditado({
          logradouro: endereco.logradouro || "",
          bairro: endereco.bairro || "",
          numero: endereco.numero || "",
          cep: endereco.cep || "",
          complemento: endereco.complemento || "",
          cidade: endereco.cidade || { id: 0, nome: endereco.cidade_str || "" },
          estado: endereco.estado || { id: 0, nome: endereco.estado_str || "" }
        });
      }
      inicializarDadosPessoais(meData.usuario);
      setAssinaturaFile(null);
      setComprovanteFile(null);
      setEditandoUsuario(false);
    }
  };

  const handleFileChangeAssinatura = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAssinaturaFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setAssinaturaPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleFileChangeComprovante = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setComprovanteFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setComprovantePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleAlterarSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaSenha || !confirmarSenha) { toast.error("Informe a nova senha e a confirmação"); return; }
    if (novaSenha !== confirmarSenha) { toast.error("A nova senha e a confirmação não coincidem"); return; }
    setSalvandoSenha(true);
    try {
      if (!meData?.usuario?.id) { toast.error("ID do usuário não encontrado"); setSalvandoSenha(false); return; }
      await api.patch(`/api/access/usuarios/${meData.usuario.id}/`, {
        password: novaSenha,
      });
      toast.success("Senha alterada com sucesso! Você precisará fazer login novamente.");
      setNovaSenha("");
      setConfirmarSenha("");
      authService.logout();
      router.push("/login");
    } catch (error: any) {
      toast.error(error.response?.data?.Mensagem || error.response?.data?.message || "Erro ao alterar senha ❌");
    } finally {
      setSalvandoSenha(false);
    }
  };

  const handleSalvarUsuario = async () => {
    if (!meData?.usuario?.id) { toast.error("ID do usuário não encontrado"); return; }

    setSalvandoUsuario(true);
    try {
      const formDataObj = new FormData();

      const isPJ = !!meData.usuario.cnpj;
      if (isPJ) {

        if (dadosPessoaisEditados.nome_fantasia) formDataObj.append('nome_fantasia', dadosPessoaisEditados.nome_fantasia);
        if (dadosPessoaisEditados.cnpj) formDataObj.append('cnpj', dadosPessoaisEditados.cnpj.replace(/\D/g, ""));
      } else {

        if (dadosPessoaisEditados.first_name) formDataObj.append('first_name', dadosPessoaisEditados.first_name);
        if (dadosPessoaisEditados.last_name) formDataObj.append('last_name', dadosPessoaisEditados.last_name);
        if (dadosPessoaisEditados.cpf) formDataObj.append('cpf', dadosPessoaisEditados.cpf.replace(/\D/g, ""));
        if (dadosPessoaisEditados.data_nascimento) formDataObj.append('data_nascimento', dadosPessoaisEditados.data_nascimento);
      }

      if (dadosPessoaisEditados.email) formDataObj.append('email', dadosPessoaisEditados.email);

      if (contatoEditado.telefone) formDataObj.append('telefone', contatoEditado.telefone.replace(/\D/g, ""));
      if (contatoEditado.celular) formDataObj.append('celular', contatoEditado.celular.replace(/\D/g, ""));

      if (enderecoEditado.logradouro) formDataObj.append('logradouro', enderecoEditado.logradouro);
      if (enderecoEditado.bairro) formDataObj.append('bairro', enderecoEditado.bairro);
      if (enderecoEditado.numero) formDataObj.append('numero', enderecoEditado.numero);
      if (enderecoEditado.cep) formDataObj.append('cep', enderecoEditado.cep);
      if (enderecoEditado.complemento) formDataObj.append('complemento', enderecoEditado.complemento);
      if (enderecoEditado.cidade.id) formDataObj.append('cidade', String(enderecoEditado.cidade.id));
      if (enderecoEditado.estado.id) formDataObj.append('estado', String(enderecoEditado.estado.id));

      if (assinaturaFile) formDataObj.append('assinatura', assinaturaFile);

      if (comprovanteFile && isPJ) formDataObj.append('comprovante_inscricao_estadual', comprovanteFile);

      await api.patch(`/api/access/usuarios/${meData.usuario.id}/`, formDataObj, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success("Dados do usuário atualizados com sucesso!");

      const userData = await authService.getMe();
      setMeData(userData);
      inicializarDadosPessoais(userData.usuario);

      if (userData.usuario.contato) {
        setContatoEditado({
          telefone: mascararTelefone(userData.usuario.contato.telefone || ""),
          celular: mascararTelefone(userData.usuario.contato.celular || ""),
        });
      }
      if (userData.usuario.endereco) {
        const endereco = userData.usuario.endereco;
        setEnderecoEditado({
          logradouro: endereco.logradouro || "",
          bairro: endereco.bairro || "",
          numero: endereco.numero || "",
          cep: endereco.cep || "",
          complemento: endereco.complemento || "",
          cidade: endereco.cidade || { id: 0, nome: endereco.cidade_str || "" },
          estado: endereco.estado || { id: 0, nome: endereco.estado_str || "" }
        });
      }
      const baseUrlPosSave = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
      const [assinaturaUrlPos, comprovanteUrlPos] = await Promise.all([
        previewUrlFromAnexo(userData.usuario.assinatura, baseUrlPosSave),
        previewUrlFromAnexo(userData.usuario.comprovante_inscricao_estadual, baseUrlPosSave),
      ]);
      setAssinaturaPreview(assinaturaUrlPos);
      setComprovantePreview(comprovanteUrlPos);
      setAssinaturaFile(null);
      setComprovanteFile(null);
      setEditandoUsuario(false);
    } catch (error: any) {
      console.error("Erro ao atualizar usuário:", error);
      toast.error(error.response?.data?.Mensagem || error.response?.data?.message || "Erro ao atualizar dados do usuário ❌");
    } finally {
      setSalvandoUsuario(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-emerald-50 via-white to-green-50">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-emerald-200 border-t-emerald-600 mx-auto"></div>
            <Sparkles className="h-6 w-6 text-emerald-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-pulse" />
          </div>
          <p className="mt-6 text-gray-600 font-medium">Carregando dados...</p>
        </div>
      </div>
    );
  }

  if (!meData) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-emerald-50 via-white to-green-50">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <p className="text-red-600 font-medium">Erro ao carregar dados</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { usuario, entidade, role: roleData } = meData;
  const role = typeof roleData === 'number'
    ? { id: roleData, nome: "Perfil de Acesso", descricao: "" }
    : roleData;
  const roleId = typeof roleData === 'number' ? roleData : roleData.id;
  const temEntidade = entidade !== null;
  const isExterno = !usuario.interno;
  const isPJ = !!usuario.cnpj;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-green-50">
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-green-600 bg-clip-text text-transparent">
                Dados do Usuário
              </h1>
              <p className="text-gray-500 mt-1">Gerencie as informações da sua entidade</p>
            </div>
          </div>
          {logoPreview && temEntidade && (
            <div className="hidden md:block">
              <div className="w-20 h-20 rounded-xl border-2 border-emerald-200 shadow-lg overflow-hidden bg-white p-2">
                <img src={logoPreview} alt="Logo" className="w-full h-full object-contain" />
              </div>
            </div>
          )}
        </div>

        <Tabs defaultValue={roleId === 2 && temEntidade ? "entidade" : "usuario"} className="space-y-6">
          <TabsList className={`grid w-full ${roleId === 2 && temEntidade ? 'grid-cols-5' : 'grid-cols-1'} bg-white/80 backdrop-blur-sm border-gray-200 shadow-sm rounded-xl p-1`}>
            {roleId === 2 && temEntidade && (
              <>
                <TabsTrigger value="entidade" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-emerald-500 data-[state=active]:to-green-500 data-[state=active]:text-white rounded-lg transition-all">
                  <Building2 className="h-4 w-4 mr-2" />Entidade
                </TabsTrigger>
                <TabsTrigger value="secretario" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-emerald-500 data-[state=active]:to-green-500 data-[state=active]:text-white rounded-lg transition-all">
                  <FileSignature className="h-4 w-4 mr-2" />Secretário
                </TabsTrigger>
              </>
            )}
            <TabsTrigger value="usuario" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-emerald-500 data-[state=active]:to-green-500 data-[state=active]:text-white rounded-lg transition-all">
              <User className="h-4 w-4 mr-2" />Usuário
            </TabsTrigger>
            {roleId === 2 && temEntidade && (
              <>
                <TabsTrigger value="prazos" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-emerald-500 data-[state=active]:to-green-500 data-[state=active]:text-white rounded-lg transition-all">
                  <Calendar className="h-4 w-4 mr-2" />Prazos
                </TabsTrigger>
                <TabsTrigger value="taxas" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-emerald-500 data-[state=active]:to-green-500 data-[state=active]:text-white rounded-lg transition-all">
                  <DollarSign className="h-4 w-4 mr-2" />Taxas
                </TabsTrigger>
              </>
            )}
          </TabsList>

          {roleId === 2 && temEntidade && (
            <TabsContent value="entidade" className="space-y-6">
              <form onSubmit={handleSubmit}>
                <Card className="border-0 shadow-xl bg-white/90 backdrop-blur-sm">
                  <CardHeader className="bg-gradient-to-r from-emerald-500 to-green-500 text-white rounded-t-lg pt-3 pb-3">
                    <CardTitle className="text-2xl flex items-center gap-2"><Building2 className="h-6 w-6" />Informações da Entidade</CardTitle>
                    <CardDescription className="text-emerald-50">Configure os dados básicos da sua entidade</CardDescription>
                  </CardHeader>
                  <CardContent className="p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="nome" className="text-base font-semibold">Nome *</Label>
                        <Input id="nome" value={formData.nome || ""} onChange={(e) => setFormData({ ...formData, nome: e.target.value })} placeholder="Digite o nome da entidade" required className="h-11 border-gray-300 focus:border-emerald-500 focus:ring-emerald-500" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="secreatria_sigla" className="text-base font-semibold">Sigla da Secretaria</Label>
                        <Input id="secreatria_sigla" value={formData.secreatria_sigla || ""} onChange={(e) => setFormData({ ...formData, secreatria_sigla: e.target.value })} placeholder="Ex: SEMMA" maxLength={20} className="h-11 border-gray-300 focus:border-emerald-500 focus:ring-emerald-500" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="descricao" className="text-base font-semibold">Descrição</Label>
                      <Textarea id="descricao" value={formData.descricao || ""} onChange={(e) => setFormData({ ...formData, descricao: e.target.value })} placeholder="Descreva a entidade..." rows={4} className="border-gray-300 focus:border-emerald-500 focus:ring-emerald-500" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="secretaria_nome" className="text-base font-semibold">Nome da Secretaria</Label>
                      <Input id="secretaria_nome" value={formData.secretaria_nome || ""} onChange={(e) => setFormData({ ...formData, secretaria_nome: e.target.value })} placeholder="Digite o nome da secretaria" className="h-11 border-gray-300 focus:border-emerald-500 focus:ring-emerald-500" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <Label htmlFor="logo" className="text-base font-semibold flex items-center gap-2"><FileImage className="h-5 w-5 text-emerald-600" />Logo</Label>
                        {logoPreview && (
                          <div className="relative w-full h-40 border-2 border-dashed border-emerald-300 rounded-xl overflow-hidden bg-gradient-to-br from-emerald-50 to-green-50">
                            <img src={logoPreview} alt="Logo preview" className="w-full h-full object-contain p-4" />
                          </div>
                        )}
                        <Input id="logo" type="file" accept="image/*" onChange={(e) => handleFileChange(e, "logo")} className="flex-1 border-gray-300" />
                        <p className="text-xs text-gray-500">Selecione uma imagem para o logo da entidade</p>
                      </div>
                      <div className="space-y-3">
                        <Label htmlFor="imagem" className="text-base font-semibold flex items-center gap-2"><ImageIcon className="h-5 w-5 text-emerald-600" />Imagem</Label>
                        {imagemPreview && (
                          <div className="relative w-full h-40 border-2 border-dashed border-emerald-300 rounded-xl overflow-hidden bg-gradient-to-br from-emerald-50 to-green-50">
                            <img src={imagemPreview} alt="Imagem preview" className="w-full h-full object-cover" />
                          </div>
                        )}
                        <Input id="imagem" type="file" accept="image/*" onChange={(e) => handleFileChange(e, "imagem")} className="flex-1 border-gray-300" />
                        <p className="text-xs text-gray-500">Selecione uma imagem para a entidade</p>
                      </div>
                    </div>
                    <div className="flex justify-end gap-4 pt-6 border-t border-gray-200">
                      <Button type="button" variant="outline" onClick={() => router.back()} disabled={saving} className="px-6">Cancelar</Button>
                      <Button type="submit" disabled={saving} className="px-6 bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white shadow-lg">
                        {saving ? <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>Salvando...</> : <><Save className="h-4 w-4 mr-2" />Salvar Alterações</>}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </form>

              <Card className="border-0 shadow-xl bg-white/90 backdrop-blur-sm">
                <CardHeader className="bg-gradient-to-r from-emerald-500 to-green-500 text-white rounded-t-lg pt-3 pb-3">
                  <CardTitle className="text-2xl flex items-center gap-2"><Sparkles className="h-6 w-6" />Configurações Operacionais</CardTitle>
                  <CardDescription className="text-emerald-50">Defina as regras de negócio aplicadas às solicitações desta entidade</CardDescription>
                </CardHeader>
                <CardContent className="p-6 space-y-5">
                  {[
                    { label: "Pagamento automático", desc: "Ao iniciar uma solicitação, o boleto é gerado automaticamente e fica pendente de upload pelo técnico. Se desativado, o técnico emite o boleto quando preferir.", icon: CreditCard, color: "emerald", state: pagamentoAutomatico, setState: setPagamentoAutomatico }
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border border-gray-200 p-4 hover:border-emerald-300 transition-colors">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 flex-1">
                          <div className={`mt-0.5 p-2 rounded-lg bg-${item.color}-50 shrink-0`}>
                            <item.icon className={`h-5 w-5 text-${item.color}-600`} />
                          </div>
                          <div>
                            <p className="font-semibold text-gray-800">{item.label}</p>
                            <p className="text-sm text-gray-500 mt-0.5 leading-relaxed">{item.desc}</p>
                          </div>
                        </div>
                        <button type="button" onClick={() => item.setState((v: boolean) => !v)} className="shrink-0 mt-1">
                          <div className="flex items-center gap-1.5">
                            <span className={`text-xs font-medium ${item.state ? 'text-emerald-600' : 'text-gray-400'}`}>{item.state ? 'Ativo' : 'Inativo'}</span>
                            <div className={`w-11 h-6 rounded-full flex items-center px-0.5 transition-colors ${item.state ? 'bg-emerald-500' : 'bg-gray-200'}`}>
                              <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${item.state ? 'translate-x-5' : 'translate-x-0'}`} />
                            </div>
                          </div>
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="flex justify-end pt-2">
                    <Button type="button" onClick={handleSalvarConfiguracoes} disabled={salvandoConfiguracoes} className="px-6 bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white shadow-lg">
                      {salvandoConfiguracoes ? <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>Salvando...</> : <><Save className="h-4 w-4 mr-2" />Salvar Configurações</>}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {roleId === 2 && temEntidade && (
            <TabsContent value="secretario" className="space-y-6">
              <form onSubmit={handleSubmit}>
                <Card className="border-0 shadow-xl bg-white/90 backdrop-blur-sm">
                  <CardHeader className="bg-gradient-to-r from-emerald-500 to-green-500 text-white rounded-t-lg pt-3 pb-3">
                    <CardTitle className="text-2xl flex items-center gap-2"><FileSignature className="h-6 w-6" />Informações do Secretário</CardTitle>
                    <CardDescription className="text-emerald-50">Configure os dados do secretário responsável</CardDescription>
                  </CardHeader>
                  <CardContent className="p-6 space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="nome_secretario" className="text-base font-semibold">Nome do Secretário *</Label>
                      <Input id="nome_secretario" value={nomeSecretario} onChange={(e) => setNomeSecretario(e.target.value)} placeholder="Digite o nome do secretário" required className="h-11 border-gray-300" />
                    </div>
                    <div className="space-y-3">
                      <Label htmlFor="assinatura_secretario" className="text-base font-semibold flex items-center gap-2"><FileSignature className="h-5 w-5 text-emerald-600" />Assinatura do Secretário</Label>
                      {assinaturaSecretarioPreview && (
                        <div className="relative w-full max-w-md h-40 border-2 border-dashed border-emerald-300 rounded-xl overflow-hidden bg-gradient-to-br from-gray-50 to-emerald-50">
                          <img src={assinaturaSecretarioPreview} alt="Assinatura preview" className="w-full h-full object-contain p-4" />
                        </div>
                      )}
                      <Input id="assinatura_secretario" type="file" accept="image/*" onChange={(e) => handleFileChange(e, "assinatura_secretario")} className="flex-1 border-gray-300" />
                      <p className="text-xs text-gray-500">Selecione uma imagem da assinatura do secretário</p>
                    </div>
                    <div className="flex justify-end gap-4 pt-6 border-t border-gray-200">
                      <Button type="button" variant="outline" onClick={() => router.back()} disabled={saving} className="px-6">Cancelar</Button>
                      <Button type="submit" disabled={saving} className="px-6 bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white shadow-lg">
                        {saving ? <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>Salvando...</> : <><Save className="h-4 w-4 mr-2" />Salvar Alterações</>}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </form>
            </TabsContent>
          )}

          <TabsContent value="usuario" className="space-y-6">
            <Card className="border-0 shadow-xl bg-white/90 backdrop-blur-sm">
              <CardHeader className="bg-gradient-to-r from-emerald-500 to-green-500 text-white rounded-t-lg pt-3 pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl flex items-center gap-2"><User className="h-6 w-6" />Informações do Usuário</CardTitle>
                    <CardDescription className="text-emerald-50">Dados pessoais e de acesso do usuário logado</CardDescription>
                  </div>
                  {!editandoUsuario && (
                    <Button onClick={handleIniciarEdicaoUsuario} variant="outline" className="bg-white/20 hover:bg-white/30 border-white/30 text-white">
                      <Edit className="h-4 w-4 mr-2" />Editar
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-6">

                <div className="space-y-4">
                  <h3 className="font-semibold text-lg text-gray-800 flex items-center gap-2">
                    <User className="h-5 w-5 text-emerald-600" />Dados de Acesso
                  </h3>
                  {editandoUsuario ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="email" className="text-sm font-medium text-gray-700">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          value={dadosPessoaisEditados.email}
                          onChange={(e) => setDadosPessoaisEditados({ ...dadosPessoaisEditados, email: e.target.value })}
                          placeholder="email@exemplo.com"
                          className="h-10 border-gray-300"
                        />
                      </div>

                      {usuario.cnpj ? (

                        <>
                          <div className="space-y-2">
                            <Label htmlFor="nome_fantasia" className="text-sm font-medium text-gray-700">Nome Fantasia</Label>
                            <Input
                              id="nome_fantasia"
                              value={dadosPessoaisEditados.nome_fantasia}
                              onChange={(e) => setDadosPessoaisEditados({ ...dadosPessoaisEditados, nome_fantasia: e.target.value })}
                              placeholder="Nome Fantasia"
                              className="h-10 border-gray-300"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="cnpj" className="text-sm font-medium text-gray-700">CNPJ</Label>
                            <Input
                              id="cnpj"
                              value={dadosPessoaisEditados.cnpj}
                              onChange={(e) => setDadosPessoaisEditados({
                                ...dadosPessoaisEditados,
                                cnpj: mascararCpfCnpj(e.target.value),
                              })}
                              placeholder="00.000.000/0000-00"
                              className="h-10 border-gray-300"
                              maxLength={18}
                            />
                          </div>
                        </>
                      ) : (

                        <>
                          <div className="space-y-2">
                            <Label htmlFor="first_name" className="text-sm font-medium text-gray-700">Nome</Label>
                            <Input
                              id="first_name"
                              value={dadosPessoaisEditados.first_name}
                              onChange={(e) => setDadosPessoaisEditados({ ...dadosPessoaisEditados, first_name: e.target.value })}
                              placeholder="Nome"
                              className="h-10 border-gray-300"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="last_name" className="text-sm font-medium text-gray-700">Sobrenome</Label>
                            <Input
                              id="last_name"
                              value={dadosPessoaisEditados.last_name}
                              onChange={(e) => setDadosPessoaisEditados({ ...dadosPessoaisEditados, last_name: e.target.value })}
                              placeholder="Sobrenome"
                              className="h-10 border-gray-300"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="cpf" className="text-sm font-medium text-gray-700">CPF</Label>
                            <Input
                              id="cpf"
                              value={dadosPessoaisEditados.cpf}
                              onChange={(e) => setDadosPessoaisEditados({
                                ...dadosPessoaisEditados,
                                cpf: mascararCpfCnpj(e.target.value),
                              })}
                              placeholder="000.000.000-00"
                              className="h-10 border-gray-300"
                              maxLength={14}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="data_nascimento" className="text-sm font-medium text-gray-700">Data de Nascimento</Label>
                            <Input
                              id="data_nascimento"
                              type="date"
                              value={dadosPessoaisEditados.data_nascimento}
                              onChange={(e) => setDadosPessoaisEditados({ ...dadosPessoaisEditados, data_nascimento: e.target.value })}
                              className="h-10 border-gray-300"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {usuario.cnpj ? (

                        <>
                          {[
                            { icon: Building2, label: "Razão Social / Nome Fantasia", value: usuario.nome_fantasia || usuario.usuario_sistema.first_name || "Não informado" },
                            { icon: Mail,      label: "Email",  value: usuario.usuario_sistema.email || "Não informado" },
                            { icon: Building2, label: "CNPJ",   value: formatarCpfCnpj(usuario.cnpj) },
                            { icon: Building2, label: "Tipo",   value: usuario.tipo === 1 ? "Matriz" : usuario.tipo === 2 ? "Filial" : "Não informado" },
                          ].map((item, index) => (
                            <div key={index} className="flex items-start gap-3 p-4 rounded-lg bg-gray-50 hover:bg-emerald-50 transition-colors border border-gray-200">
                              <div className="p-2 rounded-lg bg-emerald-100">
                                <item.icon className="h-5 w-5 text-emerald-600" />
                              </div>
                              <div className="flex-1">
                                <p className="text-sm text-gray-500 font-medium">{item.label}</p>
                                <p className="font-semibold text-gray-800 mt-1">{item.value}</p>
                              </div>
                            </div>
                          ))}
                        </>
                      ) : (

                        <>
                          {[
                            { icon: User,     label: "Nome Completo",     value: `${usuario.usuario_sistema.first_name} ${usuario.usuario_sistema.last_name}`.trim() || "Não informado" },
                            { icon: Mail,     label: "Email",             value: usuario.usuario_sistema.email || "Não informado" },
                            { icon: User,     label: "CPF",               value: formatarCpfCnpj(usuario.cpf) },
                            { icon: Calendar, label: "Data de Nascimento",value: formatarData(usuario.data_nascimento ?? "") },
                          ].map((item, index) => (
                            <div key={index} className="flex items-start gap-3 p-4 rounded-lg bg-gray-50 hover:bg-emerald-50 transition-colors border border-gray-200">
                              <div className="p-2 rounded-lg bg-emerald-100">
                                <item.icon className="h-5 w-5 text-emerald-600" />
                              </div>
                              <div className="flex-1">
                                <p className="text-sm text-gray-500 font-medium">{item.label}</p>
                                <p className="font-semibold text-gray-800 mt-1">{item.value}</p>
                              </div>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold text-lg text-gray-800 flex items-center gap-2">
                    <Phone className="h-5 w-5 text-emerald-600" />Contato
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(["telefone", "celular"] as const).map((campo) => (
                      <div key={campo} className="space-y-2">
                        <Label htmlFor={campo} className="text-sm font-medium text-gray-700 capitalize">{campo}</Label>
                        {editandoUsuario ? (
                          <div className="space-y-1">
                            <Input
                              id={campo}
                              value={contatoEditado[campo]}
                              onChange={(e) => setContatoEditado({
                                ...contatoEditado,
                                [campo]: mascararTelefone(e.target.value),
                              })}
                              placeholder="55 (73) 99999-9999"
                              className="h-10 border-gray-300"
                              maxLength={19}
                            />
                            <p className="text-xs text-gray-400">Com DDI: 55 (73) 9999-9999 · Sem DDI: (73) 99999-9999</p>
                          </div>
                        ) : (
                          <div className="flex items-start gap-3 p-4 rounded-lg bg-gray-50 hover:bg-emerald-50 transition-colors border border-gray-200">
                            <div className="p-2 rounded-lg bg-emerald-100"><Phone className="h-5 w-5 text-emerald-600" /></div>
                            <div className="flex-1">
                              <p className="text-sm text-gray-500 font-medium capitalize">{campo}</p>
                              <p className="font-semibold text-gray-800 mt-1">{exibirTelefone(usuario.contato?.[campo])}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold text-lg text-gray-800 flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-emerald-600" />Endereço
                  </h3>
                  {editandoUsuario ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { id: "logradouro", label: "Logradouro *", placeholder: "Rua, Avenida, etc." },
                        { id: "numero", label: "Número *", placeholder: "Número" },
                        { id: "bairro", label: "Bairro *", placeholder: "Bairro" },
                        { id: "cep", label: "CEP *", placeholder: "00000-000" },
                      ].map((f) => (
                        <div key={f.id} className="space-y-2">
                          <Label htmlFor={f.id} className="text-sm font-medium">{f.label}</Label>
                          <Input id={f.id} value={(enderecoEditado as any)[f.id]} onChange={(e) => setEnderecoEditado({ ...enderecoEditado, [f.id]: e.target.value })} placeholder={f.placeholder} className="h-10 border-gray-300" />
                        </div>
                      ))}
                      <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="complemento" className="text-sm font-medium">Complemento</Label>
                        <Input id="complemento" value={enderecoEditado.complemento || ""} onChange={(e) => setEnderecoEditado({ ...enderecoEditado, complemento: e.target.value })} placeholder="Apto, Bloco, etc." className="h-10 border-gray-300" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Cidade</Label>
                        <Input value={enderecoEditado.cidade.nome || ""} disabled className="h-10 border-gray-300 bg-gray-100" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Estado</Label>
                        <Input value={enderecoEditado.estado.nome || ""} disabled className="h-10 border-gray-300 bg-gray-100" />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3 p-4 rounded-lg bg-gray-50 hover:bg-emerald-50 transition-colors border border-gray-200">
                      <div className="p-2 rounded-lg bg-emerald-100"><MapPin className="h-5 w-5 text-emerald-600" /></div>
                      <div className="flex-1">
                        <p className="text-sm text-gray-500 font-medium">Endereço Completo</p>
                        <p className="font-semibold text-gray-800 mt-1">{formatarEndereco(usuario.endereco)}</p>
                      </div>
                    </div>
                  )}
                </div>

                {!isExterno && (
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg text-gray-800 flex items-center gap-2">
                    <FileSignature className="h-5 w-5 text-emerald-600" />Assinatura
                  </h3>
                  {assinaturaPreview && (
                    <div className="relative w-full max-w-md h-40 border-2 border-emerald-200 rounded-xl overflow-hidden bg-gradient-to-br from-gray-50 to-emerald-50 shadow-md">
                      <img src={assinaturaPreview} alt="Assinatura do usuário" className="w-full h-full object-contain p-4" />
                    </div>
                  )}
                  {editandoUsuario && (
                    <div className="space-y-2">
                      <Input type="file" accept="image/*" onChange={handleFileChangeAssinatura} className="border-gray-300" />
                      <p className="text-xs text-gray-500">Selecione uma imagem da sua assinatura</p>
                    </div>
                  )}
                </div>
                )}

                {usuario.cnpj && (
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg text-gray-800 flex items-center gap-2">
                      <FileCheck className="h-5 w-5 text-emerald-600" />Comprovante de Inscrição Estadual
                    </h3>
                    {comprovantePreview ? (
                      <div className="relative w-full max-w-md h-48 border-2 border-emerald-200 rounded-xl overflow-hidden bg-gradient-to-br from-gray-50 to-emerald-50 shadow-md">
                        <img
                          src={comprovantePreview}
                          alt="Comprovante de inscrição estadual"
                          className="w-full h-full object-contain p-4"
                        />
                      </div>
                    ) : (
                      !editandoUsuario && (
                        <div className="flex items-center gap-3 p-4 rounded-lg bg-gray-50 border border-dashed border-gray-300 text-gray-400 text-sm">
                          <FileCheck className="h-5 w-5 shrink-0" />
                          Nenhum comprovante enviado
                        </div>
                      )
                    )}
                    {editandoUsuario && (
                      <div className="space-y-2">
                        <Input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={handleFileChangeComprovante}
                          className="border-gray-300"
                        />
                        <p className="text-xs text-gray-500">
                          Aceita imagem ou PDF. O arquivo atual será substituído ao salvar.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-4">
                  <h3 className="font-semibold text-lg text-gray-800 flex items-center gap-2">
                    <Lock className="h-5 w-5 text-emerald-600" />Alterar Senha
                  </h3>
                  <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-800">
                    Ao alterar a senha, você será desconectado e precisará fazer login novamente.
                  </div>
                  <form onSubmit={handleAlterarSenha} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="nova_senha" className="text-sm font-medium text-gray-700">Nova senha</Label>
                      <Input id="nova_senha" type="password" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} className="h-10 border-gray-300" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="confirmar_senha" className="text-sm font-medium text-gray-700">Confirmar nova senha</Label>
                      <Input id="confirmar_senha" type="password" value={confirmarSenha} onChange={(e) => setConfirmarSenha(e.target.value)} className="h-10 border-gray-300" />
                    </div>
                    <div className="md:col-span-2 flex justify-end">
                      <Button type="submit" disabled={salvandoSenha} className="mt-2 bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white">
                        {salvandoSenha ? <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>Salvando...</> : <><Save className="h-4 w-4 mr-2" />Alterar Senha</>}
                      </Button>
                    </div>
                  </form>
                </div>

                {editandoUsuario && (
                  <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                    <Button onClick={handleCancelarEdicaoUsuario} variant="outline" disabled={salvandoUsuario}>Cancelar</Button>
                    <Button onClick={handleSalvarUsuario} disabled={salvandoUsuario} className="bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white">
                      {salvandoUsuario ? <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>Salvando...</> : <><Save className="h-4 w-4 mr-2" />Salvar Alterações</>}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {roleId === 2 && temEntidade && (
            <TabsContent value="prazos" className="space-y-6">
              <Card className="border-0 shadow-xl bg-white/90 backdrop-blur-sm">
                <CardHeader className="bg-gradient-to-r from-emerald-500 to-green-500 text-white rounded-t-lg pt-3 pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-2xl flex items-center gap-2"><Calendar className="h-6 w-6" />Prazos das Atividades</CardTitle>
                      <CardDescription className="text-emerald-50">Prazos estabelecidos para cada tipo de atividade</CardDescription>
                    </div>
                    {!editandoPrazos && (
                      <Button onClick={handleIniciarEdicaoPrazos} variant="outline" className="bg-white/20 hover:bg-white/30 border-white/30 text-white">
                        <Edit className="h-4 w-4 mr-2" />Editar
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  {entidade?.prazos && entidade.prazos.length > 0 ? (
                    <div className="space-y-4">
                      <div className="rounded-lg border border-gray-200 overflow-hidden">
                        <Table>
                          <TableHeader className="bg-gradient-to-r from-emerald-50 to-green-50">
                            <TableRow>
                              <TableHead className="font-semibold text-gray-700">Atividade</TableHead>
                              <TableHead className="text-right font-semibold text-gray-700">Prazo (dias)</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {(editandoPrazos ? prazosEditados : entidade?.prazos || []).map((prazo, index) => (
                              <TableRow key={prazo.id} className={index % 2 === 0 ? "bg-white" : "bg-gray-50/50 hover:bg-emerald-50 transition-colors"}>
                                <TableCell className="font-medium text-gray-800">
                                  {prazo.tipoL ? `${prazo.nome} - ${DictTipos[prazo.tipoL as keyof typeof DictTipos]}` : prazo.nome}
                                </TableCell>
                                <TableCell className="text-right">
                                  {editandoPrazos ? (
                                    <Input type="number" value={prazo.prazo} onChange={(e) => handleAtualizarPrazo(index, 'prazo', parseInt(e.target.value) || 0)} className="h-9 border-gray-300 w-24 ml-auto" min="0" />
                                  ) : prazo.prazo === 0 ? (
                                    <Badge variant="secondary" className="bg-gray-100 text-gray-600">Sem prazo</Badge>
                                  ) : (
                                    <Badge className="bg-gradient-to-r from-emerald-500 to-green-500 text-white">{prazo.prazo} dias</Badge>
                                  )}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                      {editandoPrazos && (
                        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                          <Button onClick={handleCancelarEdicaoPrazos} variant="outline" disabled={salvandoPrazos}>Cancelar</Button>
                          <Button onClick={handleSalvarPrazos} disabled={salvandoPrazos} className="bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white">
                            {salvandoPrazos ? <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>Salvando...</> : <><Save className="h-4 w-4 mr-2" />Salvar Alterações</>}
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500 font-medium">Nenhum prazo cadastrado</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {roleId === 2 && temEntidade && (
            <TabsContent value="taxas" className="space-y-6">
              <Card className="border-0 shadow-xl bg-white/90 backdrop-blur-sm">
                <CardHeader className="bg-gradient-to-r from-emerald-500 to-green-500 text-white rounded-t-lg pt-3 pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-2xl flex items-center gap-2"><DollarSign className="h-6 w-6" />Taxas das Atividades</CardTitle>
                      <CardDescription className="text-emerald-50">Valores estabelecidos para cada tipo de atividade</CardDescription>
                    </div>
                    {!editandoTaxas && (
                      <Button onClick={handleIniciarEdicaoTaxas} variant="outline" className="bg-white/20 hover:bg-white/30 border-white/30 text-white">
                        <Edit className="h-4 w-4 mr-2" />Editar
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  {entidade?.taxas && entidade.taxas.length > 0 ? (
                    <div className="space-y-4">
                      <div className="rounded-lg border border-gray-200 overflow-hidden">
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader className="bg-gradient-to-r from-emerald-50 to-green-50">
                              <TableRow>
                                <TableHead className="font-semibold text-gray-700">Atividade</TableHead>
                                <TableHead className="font-semibold text-gray-700">Tipo</TableHead>
                                <TableHead className="text-right font-semibold text-gray-700">Valor (R$)</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {(editandoTaxas ? taxasEditadas : entidade?.taxas || []).map((taxa, index) => (
                                <TableRow key={`${taxa.id}-${index}`} className={index % 2 === 0 ? "bg-white" : "bg-gray-50/50 hover:bg-emerald-50 transition-colors"}>
                                  <TableCell className="font-medium text-gray-800">
                                    {editandoTaxas ? (
                                      <Input value={taxa.nome} onChange={(e) => handleAtualizarTaxa(index, 'nome', e.target.value)} className="h-9 border-gray-300" />
                                    ) : formatarNomeTaxa(taxa, entidade?.prazos || [])}
                                  </TableCell>
                                  <TableCell>
                                    {editandoTaxas ? (
                                      <Input type="number" value={taxa.tipo} onChange={(e) => handleAtualizarTaxa(index, 'tipo', parseInt(e.target.value) || 1)} className="h-9 border-gray-300 w-20" min="1" />
                                    ) : (
                                      <Badge variant="outline" className="border-emerald-200 text-emerald-700 bg-emerald-50">Tipo {taxa.tipo}</Badge>
                                    )}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {editandoTaxas ? (
                                      <div className="flex items-center justify-end gap-2">
                                        <span className="text-gray-500">R$</span>
                                        <Input type="number" step="0.01" value={taxa.valor} onChange={(e) => handleAtualizarTaxa(index, 'valor', parseFloat(e.target.value) || 0)} className="h-9 border-gray-300 w-32" min="0" />
                                      </div>
                                    ) : (
                                      <span className="font-bold text-emerald-600">R$ {taxa.valor.toFixed(2).replace('.', ',')}</span>
                                    )}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                      {editandoTaxas && (
                        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                          <Button onClick={handleCancelarEdicaoTaxas} variant="outline" disabled={salvandoTaxas}>Cancelar</Button>
                          <Button onClick={handleSalvarTaxas} disabled={salvandoTaxas} className="bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white">
                            {salvandoTaxas ? <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>Salvando...</> : <><Save className="h-4 w-4 mr-2" />Salvar Alterações</>}
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <DollarSign className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500 font-medium">Nenhuma taxa cadastrada</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}