"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Save, X, MapPin, Calendar, User, Building, FileText, Loader2, Download, Trash, Edit2, Search } from "lucide-react";
import { DadosFiscalizacaoService, IFiscalizacao } from "@/services/fiscalizacao/DadosFiscalizacaoService";
import { toast } from "react-toastify";
import { useLayout } from "@/componentes/ClientLayout";
import { Input } from "@/components/ui/input";
import TipTapEditor from "@/componentes/TipTapEditor";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/services/Api";
import { downloadArquivoFromBackend } from "@/utils/getImageFromS3";

interface DadosProps {
  fiscalizacaoId: string;
  disabled?: boolean;
}

const renderSafeText = (text: string | undefined | null, fallback: string = 'Não informado') => {
  return text || fallback;
};

const getEnderecoTexto = (valor: string | { nome: string } | null | undefined) => {
  if (!valor) return 'Não informado';
  if (typeof valor === 'string') return valor;
  return valor.nome || 'Não informado';
};

const formatCEP = (cep: string | undefined | null): string => {
  if (!cep) return 'Não informado';
  const cleanCep = cep.replace(/\D/g, '');
  if (cleanCep.length === 8) {
    return `${cleanCep.slice(0, 5)}-${cleanCep.slice(5)}`;
  }
  return cep;
};

const formatCoordenada = (value: number | undefined | null): string => {
  if (value === undefined || value === null) return 'Não informado';
  return value.toFixed(6);
};

interface FiscalizadoEditData {
  cpf?: string;
  cnpj?: string;
  nome_fantasia?: string;
  telefone?: string;
  celular?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cep?: string;
  tipo?: string;
}

export default function Dados({ fiscalizacaoId, disabled = false }: DadosProps) {
  const { userRole } = useLayout();
  const isUsuarioExterno = userRole === "1";
  const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

  const [fiscalizacao, setFiscalizacao] = useState<IFiscalizacao | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [deletandoId, setDeletandoId] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editData, setEditData] = useState<any | null>(null);
  const [fiscalizadoEdit, setFiscalizadoEdit] = useState<FiscalizadoEditData>({});
  const [showFiscalizadoModal, setShowFiscalizadoModal] = useState(false);
  const [isVerificandoDoc, setIsVerificandoDoc] = useState(false);

  const validarCPF = (cpf: string) => {
    cpf = cpf.replace(/[^\d]+/g, '');
    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
    let soma = 0, resto;
    for (let i = 1; i <= 9; i++) soma += parseInt(cpf.substring(i - 1, i)) * (11 - i);
    resto = (soma * 10) % 11;
    if (resto === 10 || resto === 11) resto = 0;
    if (resto !== parseInt(cpf.substring(9, 10))) return false;
    soma = 0;
    for (let i = 1; i <= 10; i++) soma += parseInt(cpf.substring(i - 1, i)) * (12 - i);
    resto = (soma * 10) % 11;
    if (resto === 10 || resto === 11) resto = 0;
    if (resto !== parseInt(cpf.substring(10, 11))) return false;
    return true;
  };

  const validarCNPJ = (cnpj: string) => {
    cnpj = cnpj.replace(/[^\d]+/g, '');
    if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;
    let tamanho = cnpj.length - 2;
    let numeros = cnpj.substring(0, tamanho);
    let digitos = cnpj.substring(tamanho);
    let soma = 0, pos = tamanho - 7;
    for (let i = tamanho; i >= 1; i--) {
      soma += parseInt(numeros.charAt(tamanho - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    let resultado = soma % 11 < 2 ? 0 : 11 - soma % 11;
    if (resultado !== parseInt(digitos.charAt(0))) return false;
    tamanho = tamanho + 1;
    numeros = cnpj.substring(0, tamanho);
    soma = 0; pos = tamanho - 7;
    for (let i = tamanho; i >= 1; i--) {
      soma += parseInt(numeros.charAt(tamanho - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    resultado = soma % 11 < 2 ? 0 : 11 - soma % 11;
    if (resultado !== parseInt(digitos.charAt(1))) return false;
    return true;
  };

  const handleVerificarDocumento = async () => {
    const doc = (editData?.cpf || editData?.cnpj || '').replace(/\D/g, '');

    if (!doc) {
      toast.warning("Digite um CPF ou CNPJ para verificar.");
      return;
    }

    const isCpf = doc.length === 11;
    const isCnpj = doc.length === 14;

    if (!isCpf && !isCnpj) {
      toast.error("Formato inválido. O documento deve ter 11 (CPF) ou 14 (CNPJ) dígitos.");
      return;
    }

    if (isCpf && !validarCPF(doc)) {
      toast.error("CPF inválido.");
      return;
    }

    if (isCnpj && !validarCNPJ(doc)) {
      toast.error("CNPJ inválido.");
      return;
    }

    setIsVerificandoDoc(true);
    try {
      const params = isCpf ? { cpf: doc } : { cnpj: doc };
      const response = await api.get<any>("/api/access/usuarios/valid_user/", { params });

      if (response.data.exists) {
        setEditData((prev: any) => ({
          ...prev,
          cpf: isCpf ? doc : '',
          cnpj: isCnpj ? doc : '',
        }));
        toast.success("Fiscalizado já possui cadastro!");
      } else {
        abrirModalPreCadastro(doc, isCpf);
      }
    } catch (error) {
      console.error(error);
      toast.error("Erro ao verificar o documento no sistema.");
    } finally {
      setIsVerificandoDoc(false);
    }
  };

  const abrirModalPreCadastro = (doc: string, isCpf: boolean) => {
    setFiscalizadoEdit({
      cpf: isCpf ? doc : '',
      cnpj: !isCpf ? doc : '',
      tipo: isCpf ? 'PF' : 'PJ'
    });
    setShowFiscalizadoModal(true);
    toast.info("Fiscalizado não encontrado. Por favor, realize o pré-cadastro.");
  };
  const dadosService = new DadosFiscalizacaoService();

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await dadosService.getFiscalizacaoById(fiscalizacaoId);
        setFiscalizacao(data);
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
        toast.error("Erro ao carregar dados da fiscalização");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [fiscalizacaoId]);

  const handleEditClick = () => {
    if (fiscalizacao) {
      setEditData({
        id: fiscalizacao.id,
        justificativa: fiscalizacao.justificativa,
        coordenadas: fiscalizacao.coordenadas,

        cpf: fiscalizacao.fiscalizado?.cpf || '',
        cnpj: fiscalizacao.fiscalizado?.cnpj || '',
        nome_fantasia: fiscalizacao.fiscalizado?.nome_fantasia || '',

        logradouro: fiscalizacao.endereco?.logradouro || '',
        numero: fiscalizacao.endereco?.numero || '',
        complemento: fiscalizacao.endereco?.complemento || '',
        bairro: fiscalizacao.endereco?.bairro || '',
        cep: fiscalizacao.endereco?.cep || '',
        municipio: fiscalizacao.endereco?.cidade_str || fiscalizacao.endereco?.cidade || '',
      });
      setIsEditing(true);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditData(null);
    setShowFiscalizadoModal(false);
  };

  const handleSaveEdit = async () => {
    if (!editData || !fiscalizacao) return;

    setIsSaving(true);
    try {

      const patchData: any = {};

      if (editData.justificativa !== fiscalizacao.justificativa) {
        patchData.justificativa = editData.justificativa;
      }

      if (editData.coordenadas && JSON.stringify(editData.coordenadas) !== JSON.stringify(fiscalizacao.coordenadas)) {
        patchData.coordenadas = editData.coordenadas;
      }

      if (editData.cpf || editData.cnpj) {
        patchData.cpf = editData.cpf;
        patchData.cnpj = editData.cnpj;
        if (editData.nome_fantasia) patchData.nome_fantasia = editData.nome_fantasia;
        if (editData.telefone) patchData.telefone = editData.telefone;
        if (editData.celular) patchData.celular = editData.celular;
        if (editData.logradouro_fiscalizado) patchData.Rlogradouro = editData.logradouro_fiscalizado;
        if (editData.numero_fiscalizado) patchData.Rnumero = editData.numero_fiscalizado;
        if (editData.complemento_fiscalizado) patchData.Rcomplemento = editData.complemento_fiscalizado;
        if (editData.bairro_fiscalizado) patchData.Rbairro = editData.bairro_fiscalizado;
        if (editData.cep_fiscalizado) patchData.Rcep = editData.cep_fiscalizado;
        if (editData.tipo_fiscalizado) patchData.Rtipo = editData.tipo_fiscalizado;
      }

      if (editData.municipio || editData.logradouro) {
        if (editData.municipio) patchData.municipio = editData.municipio;
        if (editData.logradouro) patchData.logradouro = editData.logradouro;
        if (editData.numero) patchData.numero = editData.numero;
        if (editData.complemento) patchData.complemento = editData.complemento;
        if (editData.bairro) patchData.bairro = editData.bairro;
        if (editData.cep) patchData.cep = editData.cep;
      }

      const updatedFiscalizacao = await dadosService.patchFiscalizacao(
        String(fiscalizacao.id),
        patchData
      );

      setFiscalizacao(updatedFiscalizacao);
      setIsEditing(false);
      setEditData(null);
      toast.success("Dados atualizados com sucesso!");
    } catch (error) {
      console.error("Erro ao atualizar dados:", error);
      toast.error("Erro ao atualizar dados da fiscalização");
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditFieldChange = (field: string, value: any) => {
    setEditData((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleCoordenadasChange = (lat: string, lng: string) => {
    setEditData((prev: any) => ({
      ...prev,
      coordenadas: {
        latitude: parseFloat(lat) || 0,
        longitude: parseFloat(lng) || 0
      }
    }));
  };

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setSelectedFiles((prev) => [...prev, ...files]);
    e.target.value = "";
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUploadDocumentos = async () => {
    if (!fiscalizacao || selectedFiles.length === 0 || disabled) return;

    setUploading(true);
    try {
      const uploadPromises = selectedFiles.map(file =>
        dadosService.uploadDocumentoFiscalizacao(String(fiscalizacao.id), file.name, file)
      );

      await Promise.all(uploadPromises);

      const refrescado = await dadosService.getFiscalizacaoById(fiscalizacaoId);
      setFiscalizacao(refrescado);
      setSelectedFiles([]);
      toast.success("Todos os documentos foram enviados!");
    } catch (error) {
      console.error("Erro ao enviar documentos:", error);
      toast.error("Erro ao enviar um ou mais documentos");
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadDocumento = async (anexo: unknown, nomeArquivo: string) => {
    const ok = await downloadArquivoFromBackend(anexo, nomeArquivo || "documento", API_BASE);
    if (!ok) {
      toast.error("Não foi possível baixar o arquivo.");
    }
  };

  const handleDeletarDocumento = async (documentoId: number) => {
    if (!confirm("Tem certeza que deseja excluir este documento?")) return;

    setDeletandoId(documentoId);
    try {
      const sucesso = await dadosService.deleteDocumentoFiscalizacao(documentoId);
      if (sucesso) {
        setFiscalizacao(prev => {
          if (!prev) return null;
          return {
            ...prev,
            documentos: prev.documentos?.filter(d => d.id !== documentoId)
          };
        });
        toast.success("Documento excluído com sucesso!");
      }
    } finally {
      setDeletandoId(null);
    }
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

  if (!fiscalizacao) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-gray-500">Dados não encontrados</p>
        </CardContent>
      </Card>
    );
  }

  const getFiscalizadoNome = () => {
    if (fiscalizacao.fiscalizado?.usuario_sistema?.first_name) {
      return fiscalizacao.fiscalizado.usuario_sistema.first_name;
    }
    if (fiscalizacao.fiscalizado?.nome_fantasia) {
      return fiscalizacao.fiscalizado.nome_fantasia;
    }
    if (fiscalizacao.fiscalizado?.usuario_sistema?.username) {
      return fiscalizacao.fiscalizado.usuario_sistema.username;
    }
    return 'Não informado';
  };

  const getFiscalizadoDocumento = () => {
    if (fiscalizacao.fiscalizado?.cpf) {
      return `CPF: ${fiscalizacao.fiscalizado.cpf}`;
    }
    if (fiscalizacao.fiscalizado?.cnpj) {
      return `CNPJ: ${fiscalizacao.fiscalizado.cnpj}`;
    }
    return null;
  };

  const cidadeTexto = getEnderecoTexto(fiscalizacao.endereco?.cidade ?? fiscalizacao.endereco?.cidade_str);
  const estadoTexto = getEnderecoTexto(fiscalizacao.endereco?.estado ?? fiscalizacao.endereco?.estado_str);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Informações da Fiscalização
              </CardTitle>
              <CardDescription>
                Dados básicos do processo de fiscalização
              </CardDescription>
            </div>
            {!isUsuarioExterno && !disabled && (
              <div className="flex gap-2">
                {!isEditing ? (
                  <Button
                    onClick={handleEditClick}
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    <Edit2 className="h-4 w-4" />
                    Editar
                  </Button>
                ) : (
                  <>
                    <Button
                      onClick={handleSaveEdit}
                      disabled={isSaving}
                      size="sm"
                      className="flex items-center gap-2 bg-black"
                    >
                      {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4" />}
                      Salvar
                    </Button>
                    <Button
                      onClick={handleCancelEdit}
                      disabled={isSaving}
                      variant="outline"
                      size="sm"
                      className="flex items-center gap-2"
                    >
                      <X className="h-4 w-4" />
                      Cancelar
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Building className="h-4 w-4" />
                Entidade
              </Label>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-sm font-medium">{renderSafeText(fiscalizacao.entidade)}</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <User className="h-4 w-4" />
                Responsável
              </Label>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-sm font-medium">
                  {renderSafeText(fiscalizacao.responsavel?.usuario_sistema?.first_name || fiscalizacao.responsavel?.nome)}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <User className="h-4 w-4" />
                Fiscalizado
              </Label>
              {isEditing ? (
                <div className="space-y-3">
                  <Label className="text-xs text-gray-500">Digite o CPF ou CNPJ e clique na lupa para validar</Label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="CPF ou CNPJ (apenas números)"
                      value={editData?.cpf || editData?.cnpj || ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        if (val.length <= 11) {
                          handleEditFieldChange('cpf', val);
                          handleEditFieldChange('cnpj', '');
                        } else {
                          handleEditFieldChange('cnpj', val);
                          handleEditFieldChange('cpf', '');
                        }
                      }}
                      className="flex-1"
                      maxLength={14}
                    />
                    <Button
                      type="button"
                      onClick={handleVerificarDocumento}
                      disabled={isVerificandoDoc || (!editData?.cpf && !editData?.cnpj)}
                    >
                      {isVerificandoDoc ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                    </Button>
                  </div>
                  <Input
                    placeholder="Nome / Razão Social"
                    value={editData?.nome_fantasia || ''}
                    onChange={(e) => handleEditFieldChange('nome_fantasia', e.target.value)}
                    disabled
                  />
                </div>
              ) : (
                <div className="p-3 bg-gray-50 rounded-lg border">
                  <p className="text-sm font-medium">{getFiscalizadoNome()}</p>
                  {getFiscalizadoDocumento() && (
                    <p className="text-xs text-gray-500">{getFiscalizadoDocumento()}</p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Data de Início
              </Label>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-sm font-medium">{fiscalizacao.data_inicio || 'Não informado'}</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Data de Fim
              </Label>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-sm font-medium">
                  {fiscalizacao.data_fim || 'Em andamento'}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Local da Fiscalização
          </CardTitle>
          <CardDescription>
            Endereço onde a fiscalização foi realizada
          </CardDescription>
        </CardHeader>

        <CardContent>
          {isEditing ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Logradouro</Label>
                <Input
                  placeholder="Logradouro"
                  value={editData?.logradouro || ''}
                  onChange={(e) => handleEditFieldChange('logradouro', e.target.value)}
                />
              </div>
              <div>
                <Label>Número</Label>
                <Input
                  placeholder="Número"
                  value={editData?.numero || ''}
                  onChange={(e) => handleEditFieldChange('numero', e.target.value)}
                />
              </div>
              <div>
                <Label>Complemento</Label>
                <Input
                  placeholder="Complemento"
                  value={editData?.complemento || ''}
                  onChange={(e) => handleEditFieldChange('complemento', e.target.value)}
                />
              </div>
              <div>
                <Label>Bairro</Label>
                <Input
                  placeholder="Bairro"
                  value={editData?.bairro || ''}
                  onChange={(e) => handleEditFieldChange('bairro', e.target.value)}
                />
              </div>
              <div>
                <Label>CEP</Label>
                <Input
                  placeholder="CEP"
                  value={editData?.cep || ''}
                  onChange={(e) => handleEditFieldChange('cep', e.target.value)}
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Logradouro</Label>
                <div className="p-3 bg-gray-50 rounded-lg border mt-1">
                  <p className="text-sm">
                    {renderSafeText(fiscalizacao.endereco?.logradouro)}, {renderSafeText(fiscalizacao.endereco?.numero)}
                  </p>
                  {fiscalizacao.endereco?.complemento && (
                    <p className="text-sm text-gray-500">{fiscalizacao.endereco.complemento}</p>
                  )}
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium">Bairro</Label>
                <div className="p-3 bg-gray-50 rounded-lg border mt-1">
                  <p className="text-sm">{renderSafeText(fiscalizacao.endereco?.bairro)}</p>
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium">Cidade/UF</Label>
                <div className="p-3 bg-gray-50 rounded-lg border mt-1">
                  <p className="text-sm">
                    {cidadeTexto} - {estadoTexto}
                  </p>
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium">CEP</Label>
                <div className="p-3 bg-gray-50 rounded-lg border mt-1">
                  <p className="text-sm">{formatCEP(fiscalizacao.endereco?.cep)}</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Justificativa da Fiscalização</CardTitle>
          <CardDescription>
            Fundamentação para a realização da fiscalização
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <TipTapEditor
              value={editData?.justificativa || ''}
              onChange={(value) => handleEditFieldChange('justificativa', value)}
              placeholder="Digite a justificativa da fiscalização..."
            />
          ) : (
            <div className="p-4 bg-gray-50 rounded-lg border min-h-[100px]">
              {fiscalizacao.justificativa ? (
                <div
                  className="tiptap-content text-gray-700"
                  dangerouslySetInnerHTML={{ __html: fiscalizacao.justificativa }}
                />
              ) : (
                <div className="text-center text-gray-500 py-4">
                  <FileText className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">Nenhuma justificativa informada</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Documentos da Fiscalização
          </CardTitle>
          <CardDescription>
            Anexe arquivos importantes para a fiscalização, como documentos, imagens ou fotos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {!isUsuarioExterno && (
              <div className="space-y-3">
                <Label className="text-sm font-medium">Anexar novos arquivos</Label>
                <div className="flex flex-col gap-4">
                  <input
                    type="file"
                    multiple
                    onChange={handleFilesChange}
                    className="hidden"
                    id="file-upload"
                    disabled={disabled || uploading}
                  />
                  <div className="flex items-center gap-4">
                    <Button asChild variant="outline" disabled={disabled || uploading}>
                      <label htmlFor="file-upload" className="cursor-pointer">
                        Escolher arquivos
                      </label>
                    </Button>
                    <span className="text-sm text-gray-500">
                      {selectedFiles.length > 0
                        ? `${selectedFiles.length} arquivo(s) selecionado(s)`
                        : "Nenhum arquivo selecionado"}
                    </span>
                  </div>

                  {selectedFiles.length > 0 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-2">
                      <p className="text-xs font-bold text-amber-700 uppercase">Aguardando Envio:</p>
                      {selectedFiles.map((file, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-white p-2 rounded border border-amber-100">
                          <span className="text-sm truncate max-w-[250px]">{file.name}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeSelectedFile(idx)}
                            className="h-7 w-7 p-0 text-red-500"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                      <Button
                        className="w-full mt-2 bg-amber-600 hover:bg-amber-700"
                        onClick={handleUploadDocumentos}
                        disabled={uploading}
                      >
                        {uploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                        Fazer Upload de {selectedFiles.length} arquivo(s)
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <Label className="text-sm font-medium text-gray-500">Documentos anexados no processo</Label>
              {fiscalizacao.documentos && fiscalizacao.documentos.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {fiscalizacao.documentos.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg bg-white shadow-sm hover:border-blue-200 transition-colors">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <FileText className="h-5 w-5 text-blue-600 shrink-0" />
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium truncate">{doc.anexo?.nome || doc.item}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleDownloadDocumento(doc.anexo, doc.anexo?.nome || doc.item || 'documento')}
                        >
                          <Download className="h-4 w-4 text-blue-600" />
                        </Button>
                        {!isUsuarioExterno && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                            onClick={() => handleDeletarDocumento(doc.id)}
                            disabled={deletandoId === doc.id || disabled}
                          >
                            {deletandoId === doc.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 border-2 border-dashed rounded-lg text-gray-400 text-sm">
                  Nenhum documento anexado até o momento.
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showFiscalizadoModal} onOpenChange={setShowFiscalizadoModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Pré-cadastro de Fiscalizado</DialogTitle>
            <DialogDescription>
              Preencha os dados para cadastrar um novo fiscalizado.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
            <div>
              <Label>CPF</Label>
              <Input
                placeholder="Digite o CPF"
                value={fiscalizadoEdit.cpf || ''}
                onChange={(e) => setFiscalizadoEdit({ ...fiscalizadoEdit, cpf: e.target.value })}
              />
            </div>
            <div>
              <Label>CNPJ</Label>
              <Input
                placeholder="Digite o CNPJ"
                value={fiscalizadoEdit.cnpj || ''}
                onChange={(e) => setFiscalizadoEdit({ ...fiscalizadoEdit, cnpj: e.target.value })}
              />
            </div>
            <div>
              <Label>Nome / Razão Social</Label>
              <Input
                placeholder="Nome ou razão social"
                value={fiscalizadoEdit.nome_fantasia || ''}
                onChange={(e) => setFiscalizadoEdit({ ...fiscalizadoEdit, nome_fantasia: e.target.value })}
              />
            </div>
            <div>
              <Label>Tipo</Label>
              <Select
                value={fiscalizadoEdit.tipo || ''}
                onValueChange={(value) => setFiscalizadoEdit({ ...fiscalizadoEdit, tipo: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PF">Pessoa Física</SelectItem>
                  <SelectItem value="PJ">Pessoa Jurídica</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Telefone</Label>
              <Input
                placeholder="Telefone"
                value={fiscalizadoEdit.telefone || ''}
                onChange={(e) => setFiscalizadoEdit({ ...fiscalizadoEdit, telefone: e.target.value })}
              />
            </div>
            <div>
              <Label>Celular</Label>
              <Input
                placeholder="Celular"
                value={fiscalizadoEdit.celular || ''}
                onChange={(e) => setFiscalizadoEdit({ ...fiscalizadoEdit, celular: e.target.value })}
              />
            </div>
            <div className="col-span-2">
              <Label className="text-sm font-medium">Endereço do Fiscalizado</Label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <Input
                  placeholder="Logradouro"
                  value={fiscalizadoEdit.logradouro || ''}
                  onChange={(e) => setFiscalizadoEdit({ ...fiscalizadoEdit, logradouro: e.target.value })}
                />
                <Input
                  placeholder="Número"
                  value={fiscalizadoEdit.numero || ''}
                  onChange={(e) => setFiscalizadoEdit({ ...fiscalizadoEdit, numero: e.target.value })}
                />
                <Input
                  placeholder="Complemento"
                  value={fiscalizadoEdit.complemento || ''}
                  onChange={(e) => setFiscalizadoEdit({ ...fiscalizadoEdit, complemento: e.target.value })}
                />
                <Input
                  placeholder="Bairro"
                  value={fiscalizadoEdit.bairro || ''}
                  onChange={(e) => setFiscalizadoEdit({ ...fiscalizadoEdit, bairro: e.target.value })}
                />
                <Input
                  placeholder="CEP"
                  value={fiscalizadoEdit.cep || ''}
                  onChange={(e) => setFiscalizadoEdit({ ...fiscalizadoEdit, cep: e.target.value })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowFiscalizadoModal(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                setEditData((prev: any) => ({
                  ...prev,
                  cpf: fiscalizadoEdit.cpf,
                  cnpj: fiscalizadoEdit.cnpj,
                  nome_fantasia: fiscalizadoEdit.nome_fantasia,
                  telefone: fiscalizadoEdit.telefone,
                  celular: fiscalizadoEdit.celular,
                  logradouro_fiscalizado: fiscalizadoEdit.logradouro,
                  numero_fiscalizado: fiscalizadoEdit.numero,
                  complemento_fiscalizado: fiscalizadoEdit.complemento,
                  bairro_fiscalizado: fiscalizadoEdit.bairro,
                  cep_fiscalizado: fiscalizadoEdit.cep,
                  tipo_fiscalizado: fiscalizadoEdit.tipo,
                }));
                setShowFiscalizadoModal(false);
                setFiscalizadoEdit({});
                toast.info("Dados do fiscalizado adicionados. Salve a fiscalização para concluir o cadastro.");
              }}
              className="bg-black"
            >
              Adicionar ao Formulário
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}