"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, FileIcon, PlusCircle, Edit, Save, X, Upload, MapPin, SaveIcon } from 'lucide-react';
import { useState, useEffect } from "react";
import { ParecerService, IParecerResponse, ICreateParecer, IEnquadramento } from "@/services/ParecerService";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "react-toastify";
import { api } from "@/services/Api";
import dynamic from 'next/dynamic';

const NEXT_PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL || "";

const MapComponent = dynamic(() => import('@/componentes/licenca/MapComponent'), {
  ssr: false,
  loading: () => (
    <div className="h-64 bg-gray-100 rounded-lg flex items-center justify-center">
      <div className="text-center">
        <MapPin className="h-8 w-8 text-gray-400 mx-auto mb-2" />
        <p className="text-gray-500">Carregando mapa...</p>
      </div>
    </div>
  )
});

interface ParecerProps {
  licencaId: string;
}

const USUARIO_AUTENTICADO = {
  id: 1,
  nome: "Usuário Logado"
};

const dicionarioPorte = {
  "Pequeno": "P",
  "Médio": "M",
  "Grande": "G"
};

export default function Parecer({ licencaId }: ParecerProps) {
  const [parecerData, setParecerData] = useState<IParecerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [formData, setFormData] = useState<Partial<ICreateParecer>>({
    observacoes: '',
    parecer_final: '',
    data: new Date().toISOString().split('T')[0],
    taxa_ocupacao: '',
    enquadramento: {
      porte: '',
      atividade_id: 0,
      area_ampliada: '',
      area_total: '',
      area_construida: '',
      area_sistema_tratamento: '',
      numero_lotes: 0,
      coordenadas: { latitude: 0, longitude: 0 },
      descricao_detalhada: ''
    }
  });
  const [novosAnexos, setNovosAnexos] = useState<File[]>([]);
  const [submitError, setSubmitError] = useState("");
  const parecerService = new ParecerService();

  const [enquadramentoData, setEnquadramentoData] = useState<any[]>([]);
  const [divisao, setDivisao] = useState('');
  const [grupo, setGrupo] = useState('');
  const [subgrupo, setSubgrupo] = useState('');
  const [quantidade, setQuantidade] = useState('');

  const [gruposFiltrados, setGruposFiltrados] = useState<any[]>([]);
  const [subgruposFiltrados, setSubgruposFiltrados] = useState<any[]>([]);
  const [atividadesFiltradas, setAtividadesFiltradas] = useState<any[]>([]);
  const [atividadeSelecionada, setAtividadeSelecionada] = useState('');
  const [unidadeMedida, setUnidadeMedida] = useState('');
  const [unidadesMedidaDisponiveis, setUnidadesMedidaDisponiveis] = useState<{ id: string, nome: string }[]>([]);
  const [porte, setPorte] = useState("");
  const [potencialPoluidor, setPotencialPoluidor] = useState("");
  const [classe, setClasse] = useState("");
  const [erro, setErro] = useState("");

  const [coordenadas, setCoordenadas] = useState<{ lat: number; lng: number }>({
    lat: -23.5505,
    lng: -46.6333
  });

  useEffect(() => {
    carregarParecer();
    carregarEnderecoRequerente();
  }, [licencaId]);

  const carregarEnderecoRequerente = async () => {
    try {

      const cepRequerente = localStorage.getItem('requerente_cep') || '01001000';

      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&postalcode=${cepRequerente}&country=Brazil&limit=1`);
      const data = await response.json();

      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        setCoordenadas({
          lat: parseFloat(lat),
          lng: parseFloat(lon)
        });

        if (formData.enquadramento?.coordenadas.latitude === 0) {
          handleCoordenadaChange('latitude', parseFloat(lat));
          handleCoordenadaChange('longitude', parseFloat(lon));
        }
      }
    } catch (error) {
      console.error('Erro ao carregar endereço:', error);
    }
  };

  const handleMapClick = (lat: number, lng: number) => {
    setCoordenadas({ lat, lng });
    handleCoordenadaChange('latitude', lat);
    handleCoordenadaChange('longitude', lng);
  };

  const handleCoordenadaInputChange = (field: 'latitude' | 'longitude', value: string) => {
    const numValue = parseFloat(value) || 0;
    handleCoordenadaChange(field, numValue);

    setCoordenadas(prev => ({
      ...prev,
      [field === 'latitude' ? 'lat' : 'lng']: numValue
    }));
  };

  useEffect(() => {
    const carregarEnquadramentoOptions = async () => {
      try {
        const response = await api.get('/api/fluxo/licenciamentos/enquadramentos');
        setEnquadramentoData(response.data as any[]);
      } catch (error) {
        console.error('Erro ao carregar dados de enquadramento:', error);
        toast.error("Falha ao carregar opções de enquadramento.");
      }
    };
    carregarEnquadramentoOptions();
  }, []);

  const carregarParecer = async () => {
    setLoading(true);
    try {
      const data = await parecerService.getParecerByLicenciamento(licencaId);
      setParecerData(data);
      if (data?.parecer && data?.enquadramento) {
        const { parecer, enquadramento } = data;
        setFormData({
          observacoes: parecer.observacoes ?? '',
          parecer_final: parecer.parecer_final ?? '',
          data: parecer.data ?? new Date().toISOString().split('T')[0],
          taxa_ocupacao: parecer.taxa_ocupacao ?? '',
          enquadramento: {
            porte: enquadramento.porte ?? '',
            atividade_id: Number(enquadramento.atividade_id) || 0,
            area_ampliada: enquadramento.area_ampliada ?? '',
            area_total: enquadramento.area_total ?? '',
            area_construida: enquadramento.area_construida ?? '',
            area_sistema_tratamento: enquadramento.area_sistema_tratamento ?? '',
            numero_lotes: enquadramento.numero_lotes ?? 0,
            coordenadas: enquadramento.coordenadas ?? { latitude: 0, longitude: 0 },
            descricao_detalhada: enquadramento.descricao_detalhada ?? ''
          }
        });

        if (enquadramento.coordenadas?.latitude != null) {
          setCoordenadas({
            lat: enquadramento.coordenadas.latitude,
            lng: enquadramento.coordenadas.longitude
          });
        }
      }
    } catch (error) {
      console.error('Erro ao carregar parecer:', error);
    } finally {
      setLoading(false);
    }
  };

  const iniciarEdicao = () => {
    setEditando(true);
  };

  const cancelarEdicao = () => {
    setEditando(false);
    setNovosAnexos([]);
    setSubmitError('');
    if (parecerData) {
      carregarParecer();
    }
  };

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleEnquadramentoChange = (field: keyof IEnquadramento, value: string | number | any) => {
    setFormData(prev => ({
      ...prev,
      enquadramento: {
        ...prev.enquadramento!,
        [field]: value
      }
    }));
  };

  const handleCoordenadaChange = (field: 'latitude' | 'longitude', value: number) => {
    setFormData(prev => ({
      ...prev,
      enquadramento: {
        ...prev.enquadramento!,
        coordenadas: {
          ...prev.enquadramento!.coordenadas,
          [field]: value
        }
      }
    }));
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      const newFiles = Array.from(files);

      for (const file of newFiles) {

        const allowedTypes = [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'image/jpeg',
          'image/jpg',
          'image/png'
        ];

        if (!allowedTypes.includes(file.type)) {
          setSubmitError(`Tipo de arquivo não permitido: ${file.name}. Use PDF, DOC, DOCX, JPG ou PNG.`);
          return;
        }

        const maxSize = 5 * 1024 * 1024;
        if (file.size > maxSize) {
          setSubmitError(`Arquivo muito grande: ${file.name}. Tamanho máximo permitido: 5MB.`);
          return;
        }
      }

      setNovosAnexos(prev => [...prev, ...newFiles]);
      setSubmitError('');
    }
  };

  const removerAnexo = (index: number) => {
    setNovosAnexos(prev => prev.filter((_, i) => i !== index));
  };

  const handleDownload = (arquivoUrl: string, nomeArquivo: string) => {
    const link = document.createElement('a');
    link.href = arquivoUrl;
    link.download = nomeArquivo;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSubmit = async () => {
    setEnviando(true);
    setSubmitError('');
    try {
      const dadosCompletos: ICreateParecer = {
        id_licenciamento: licencaId,
        id_autor: USUARIO_AUTENTICADO.id,
        taxa_ocupacao: formData.taxa_ocupacao || '',
        observacoes: formData.observacoes || '',
        parecer_final: formData.parecer_final || '',
        data: formData.data || new Date().toISOString().split('T')[0],
        anexos: novosAnexos.length > 0 ? novosAnexos : undefined,
        enquadramento: formData.enquadramento!
      };

      let resultado;
      if (parecerData?.parecer?.id) {
        resultado = await parecerService.updateParecer(parecerData.parecer.id, dadosCompletos);
        toast.success("Parecer atualizado com sucesso!");
      } else {
        resultado = await parecerService.createParecer(dadosCompletos);
        toast.success("Parecer criado com sucesso!");
      }

      if (resultado) {
        setEditando(false);
        setNovosAnexos([]);
        carregarParecer();
      }
    } catch (error) {
      console.error('Erro ao salvar parecer:', error);
      toast.error("Erro ao salvar o parecer.");
    } finally {
      setEnviando(false);
    }
  };

  const inputStyle = "w-full rounded border-gray-300 bg-white py-2 pl-3 pr-10 text-gray-900 shadow-sm transition duration-150 ease-in-out hover:border-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50";

  useEffect(() => {
    const carregarEnquadramento = async () => {
      try {
        const response = await api.get('/api/fluxo/licenciamentos/enquadramentos');
        setEnquadramentoData(response.data as any[]);
      } catch (error) {
        console.error('Erro ao carregar dados de enquadramento:', error);
      }
    };
    carregarEnquadramento();
  }, []);

  const handleDivisaoChange = (divisaoId: string) => {
    setDivisao(divisaoId);
    const divisaoSelecionada = enquadramentoData.find(d => d.id === divisaoId);
    setGruposFiltrados(divisaoSelecionada?.grupos || []);
    setGrupo('');
    setSubgrupo('');
    setAtividadesFiltradas([]);
    setUnidadeMedida('');
    setPorte('');
    setPotencialPoluidor('');
    setClasse('');
  };

  const handleGrupoChange = (grupoId: string) => {
    setGrupo(grupoId);
    const grupoSelecionado = gruposFiltrados.find(g => g.id === grupoId);
    const subgrupos = grupoSelecionado?.classes.flatMap((c: any) => {

      if (c.subclasse) {
        return [{ id: c.subclasse.id, nome: c.subclasse.nome, classe: c }];
      }

      return [{ id: c.id, nome: c.nome, classe: c }];
    }) || [];
    setSubgruposFiltrados(subgrupos);
    setSubgrupo('');
    setAtividadesFiltradas([]);
    setUnidadeMedida('');
    setPorte('');
    setPotencialPoluidor('');
    setClasse('');
  };

  const handleSubgrupoChange = (subgrupoId: string) => {
    setSubgrupo(subgrupoId);
    const subgrupoSelecionado = subgruposFiltrados.find(s => s.id === subgrupoId);
    if (subgrupoSelecionado?.classe) {
      setAtividadesFiltradas(subgrupoSelecionado.classe.atividades || []);
      setClasse(subgrupoSelecionado.classe.nome);

      const atividades = subgrupoSelecionado.classe.atividades || [];
      const unidadesMap = new Map<string, string>();

      atividades.forEach((atividade: any) => {
        const unidadeObj = atividade.unidade_medida;
        if (unidadeObj) {
          if (unidadeObj.unidade) {
            unidadesMap.set(unidadeObj.unidade, unidadeObj.unidade);
          } else if (unidadeObj.categorias && unidadeObj.categorias.length > 0) {
            const unidade = unidadeObj.categorias[0].unidade || 'unidades';
            unidadesMap.set(unidade, unidade);
          }
        }
      });

      const unidadesArray = Array.from(unidadesMap.entries()).map(([id, nome]) => ({ id, nome }));
      setUnidadesMedidaDisponiveis(unidadesArray);
    } else {
      setAtividadesFiltradas([]);
      setClasse('');
      setUnidadesMedidaDisponiveis([]);
    }
    setUnidadeMedida('');
    setPorte('');
    setPotencialPoluidor('');
    setAtividadeSelecionada('');
  };

  const handleAtividadeChange = (atividadeId: string) => {
    setAtividadeSelecionada(atividadeId);
    setUnidadeMedida('');
    setPorte('');
    setPotencialPoluidor('');
  };

  const handleQuantidadeChange = async (valor: string) => {
    setQuantidade(valor);

    if (atividadesFiltradas.length > 0 && valor && atividadeSelecionada) {

      const atividade = atividadesFiltradas.find(a => a.id === atividadeSelecionada);

      if (!atividade) {
        console.error('Atividade não encontrada:', atividadeSelecionada);
        setErro('Por favor, selecione uma atividade válida');
        return;
      }

      const atividadeId = atividade.id;
      const valorNumerico = parseFloat(valor.replace(',', '.'));

      if (isNaN(valorNumerico)) {
        console.error('Valor inválido:', valor);
        setErro('Por favor, digite um valor numérico válido');
        return;
      }

      if (valorNumerico <= 0) {
        console.error('Valor não positivo:', valorNumerico);
        setErro('O valor deve ser maior que zero');
        return;
      }

      if (!atividadeId) {
        console.error('ID da atividade não encontrado');
        setErro('Por favor, selecione uma atividade');
        return;
      }

      setErro('');

      try {
        const response = await api.post('/api/fluxo/licenciamentos/enquadramento_licenca/', {
          atividade_id: atividadeId,
          valor: valorNumerico
        });

        const data = response.data as any;

        const unidadeMedidaObj = data.unidade_medida;
        let unidadeMedidaText = 'unidades';
        if (unidadeMedidaObj && unidadeMedidaObj.unidade) {
          unidadeMedidaText = unidadeMedidaObj.unidade;
        } else if (unidadeMedidaObj && unidadeMedidaObj.categorias && unidadeMedidaObj.categorias.length > 0) {
          unidadeMedidaText = unidadeMedidaObj.categorias[0].unidade || 'unidades';
        }
        setUnidadeMedida(unidadeMedidaText);
        setPorte(data.porte === 'P' ? 'Pequeno' : data.porte === 'M' ? 'Médio' : 'Grande');
        setPotencialPoluidor(data.potencial_poluidor?.toString() || '');
      } catch (error) {
        console.error('Erro ao calcular enquadramento:', error);
        console.error('Detalhes do erro:', {
          atividadeId,
          valor: valor.replace(',', '.'),
          errorResponse: (error as any).response,
          errorMessage: (error as any).message,
          errorConfig: (error as any).config
        });

        const errorResponse = (error as any).response;
        let errorMessage = 'Erro ao calcular enquadramento';

        if (errorResponse?.data) {
          const errorData = errorResponse.data;
          if (errorData.error) {
            errorMessage = errorData.error;
            if (errorData.details) {
              errorMessage += ': ' + errorData.details;
            }
            if (errorData.minimum_value !== undefined) {
              errorMessage += `\nValor mínimo permitido: ${errorData.minimum_value}`;
            }
            if (errorData.suggestion) {
              errorMessage += '\nSugestão: ' + errorData.suggestion;
            }
            if (errorData.available_categories) {
              errorMessage += '\n\nCategorias disponíveis:';
              errorData.available_categories.forEach((cat: string) => {
                errorMessage += '\n• ' + cat;
              });
            }
          }
        } else if ((error as any).message) {
          errorMessage = (error as any).message;
        }

        setErro(errorMessage);

        setUnidadeMedida('');
        setPorte('');
        setPotencialPoluidor('');
      }
    }
  };

  const handleSubmitParecer = async () => {
    setEnviando(true);
    setSubmitError('');
    try {

      const enquadramentoAtualizado: any = {
        ...formData.enquadramento!,
        atividade_id: atividadeSelecionada,
        porte: dicionarioPorte[porte as keyof typeof dicionarioPorte] || '',
        potencial_poluidor: potencialPoluidor,

      };

      const dadosCompletos: ICreateParecer = {
        id_licenciamento: licencaId,
        id_autor: USUARIO_AUTENTICADO.id,
        taxa_ocupacao: formData.taxa_ocupacao || '',
        observacoes: formData.observacoes || '',
        parecer_final: formData.parecer_final || '',
        data: formData.data || new Date().toISOString().split('T')[0],
        anexos: novosAnexos.length > 0 ? novosAnexos : undefined,
        enquadramento: enquadramentoAtualizado
      };

      let resultado;
      if (parecerData?.parecer?.id) {

        resultado = await parecerService.updateParecer(parecerData.parecer.id, dadosCompletos);
        toast.success("Parecer atualizado com sucesso!");
      } else {

        resultado = await parecerService.createParecer(dadosCompletos);
        toast.success("Parecer criado com sucesso!");
      }

      if (resultado) {
        setEditando(false);
        setNovosAnexos([]);
        carregarParecer();
      }
    } catch (error) {
      console.error('Erro ao salvar parecer:', error);
      toast.error("Erro ao salvar o parecer. Verifique os dados e tente novamente.");
    } finally {
      setEnviando(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="space-y-3">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gray-50">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Parecer Técnico</CardTitle>
          <CardDescription>
            {parecerData?.parecer ? `Parecer emitido em ${new Date(parecerData.parecer.data).toLocaleDateString('pt-BR')}` : 'Emissão de parecer técnico'}
          </CardDescription>
        </div>

        {!editando ? (
          parecerData ? (
            <Button onClick={iniciarEdicao} variant="outline" size="sm">
              <Edit className="h-4 w-4 mr-2" />
              Editar Parecer
            </Button>
          ) : (
            <Button onClick={iniciarEdicao} size="sm">
              <PlusCircle className="h-4 w-4 mr-2" />
              Criar Parecer
            </Button>
          )
        ) : (
          <div className="flex gap-2">
            <Button onClick={cancelarEdicao} variant="outline" size="sm" disabled={enviando}>
              <X className="h-4 w-4 mr-2" />
              Cancelar
            </Button>
            <Button onClick={handleSubmit} size="sm" disabled={enviando}>
              <Save className="h-4 w-4 mr-2" />
              {enviando ? 'Salvando...' : 'Salvar Parecer'}
            </Button>
          </div>
        )}
      </CardHeader>

      <CardContent>
        {editando ? (

          <div className="space-y-6">
            {submitError && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-md">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-semibold text-red-800">Erro de validação</h3>
                    <div className="mt-2 text-sm text-red-700">
                      <p>{submitError}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col space-y-2">
                <label className="text-sm font-medium">Data do Parecer</label>
                <Input
                  type="date"
                  value={formData.data}
                  onChange={(e) => handleInputChange('data', e.target.value)}
                />
              </div>

              <div className="flex flex-col space-y-2">
                <label className="text-sm font-medium">Taxa de Ocupação (%)</label>
                <Input
                  type="number"
                  value={formData.taxa_ocupacao}
                  onChange={(e) => handleInputChange('taxa_ocupacao', e.target.value)}
                  placeholder="0.00"
                  step="0.01"
                />
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="text-lg font-medium mb-4">Dados de Enquadramento</h3>
              {erro && (
                <div className="mt-4 rounded-md bg-red-50 p-4 border border-red-300">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-semibold text-red-800">Erro no cálculo</h3>
                      <div className="mt-2 text-sm text-red-700 whitespace-pre-line">
                        <p>{erro}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-1.5">
                    Divisão <span className="text-red-500">*</span>
                  </label>
                  <select value={divisao} onChange={(e) => handleDivisaoChange(e.target.value)} className={inputStyle}>
                    <option value="">Selecione a divisão</option>
                    {enquadramentoData.map((div) => (
                      <option key={div.id} value={div.id}>
                        {div.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-1.5">
                    Grupo <span className="text-red-500">*</span>
                  </label>
                  <select value={grupo} onChange={(e) => handleGrupoChange(e.target.value)} className={inputStyle}>
                    <option value="">Selecione o grupo</option>
                    {gruposFiltrados.map((grupo) => (
                      <option key={grupo.id} value={grupo.id}>
                        {grupo.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-1.5">
                    Subgrupo <span className="text-red-500">*</span>
                  </label>
                  <select value={subgrupo} onChange={(e) => handleSubgrupoChange(e.target.value)} className={inputStyle}>
                    <option value="">Selecione o subgrupo</option>
                    {subgruposFiltrados.map((subgrupo) => (
                      <option key={subgrupo.id} value={subgrupo.id}>
                        {subgrupo.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-1.5">
                    Atividade <span className="text-red-500">*</span>
                  </label>
                  <select value={atividadeSelecionada} onChange={(e) => handleAtividadeChange(e.target.value)} className={inputStyle}>
                    <option value="">{atividadesFiltradas.length === 0 ? "Selecione um subgrupo" : "Selecione a atividade"}</option>
                    {atividadesFiltradas.map((atividade) => (
                      <option key={atividade.id} value={atividade.id}>
                        {atividade.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-1.5">
                    Unidade de Medida <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={unidadeMedida}
                    onChange={(e) => setUnidadeMedida(e.target.value)}
                    className={inputStyle}
                    disabled={unidadesMedidaDisponiveis.length === 0}
                  >
                    <option value="">{unidadesMedidaDisponiveis.length === 0 ? "Selecione um subgrupo" : "Selecione a unidade de medida"}</option>
                    {unidadesMedidaDisponiveis.map((unidade) => (
                      <option key={unidade.id} value={unidade.id}>
                        {unidade.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-1.5">
                    Quantidade <span className="text-red-500">*</span>
                  </label>
                  <input type="text" value={quantidade} onChange={(e) => handleQuantidadeChange(e.target.value)} className={`${inputStyle} text-right`} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-1.5">
                    Porte
                  </label>
                  <input type="text" readOnly value={porte || ""} className={`${inputStyle} bg-gray-50 text-gray-500 cursor-not-allowed`} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-1.5">
                    Potencial Poluidor
                  </label>
                  <input type="text" readOnly value={potencialPoluidor || ""} className={`${inputStyle} bg-gray-50 text-gray-500 cursor-not-allowed`} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-1.5">
                    Classe
                  </label>
                  <input type="text" readOnly value={classe || ""} className={`${inputStyle} bg-gray-50 text-gray-500 cursor-not-allowed`} />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4 border-t pt-4">
                <div className="flex flex-col space-y-2">
                  <label className="text-sm font-medium">Área Total (m²)</label>
                  <Input className="bg-white" type="number" value={formData.enquadramento?.area_total || ''} onChange={(e) => handleEnquadramentoChange('area_total', e.target.value)} />
                </div>
                <div className="flex flex-col space-y-2">
                  <label className="text-sm font-medium">Área Construída (m²)</label>
                  <Input className="bg-white" type="number" value={formData.enquadramento?.area_construida || ''} onChange={(e) => handleEnquadramentoChange('area_construida', e.target.value)} />
                </div>
                <div className="flex flex-col space-y-2">
                  <label className="text-sm font-medium">Número de Lotes</label>
                  <Input className="bg-white" type="number" value={formData.enquadramento?.numero_lotes || 0} onChange={(e) => handleEnquadramentoChange('numero_lotes', parseInt(e.target.value))} />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4 border-t pt-4">
                <div className="flex flex-col space-y-2">
                  <label className="text-sm font-medium">Área Ampliada (m²)</label>
                  <Input className="bg-white" type="number" value={formData.enquadramento?.area_ampliada || ''} onChange={(e) => handleEnquadramentoChange('area_ampliada', e.target.value)} />
                </div>
                <div className="flex flex-col space-y-2">
                  <label className="text-sm font-medium">Área Sistema de Tratamento (m²)</label>
                  <Input className="bg-white" type="number" value={formData.enquadramento?.area_sistema_tratamento || ''} onChange={(e) => handleEnquadramentoChange('area_sistema_tratamento', e.target.value)} />
                </div>

              </div>

              <div className="border-t pt-4 mt-4">
                <h4 className="text-md font-medium mb-4">Localização - Coordenadas Geográficas (SIRGAS 2000)</h4>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Selecionar no Mapa</label>
                    <div className="border rounded-lg overflow-hidden">
                      <MapComponent
                        coordenadas={coordenadas}
                        onMapClick={handleMapClick}
                      />
                    </div>
                    <p className="text-xs text-gray-500">
                      Clique no mapa para definir as coordenadas
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                      <div className="flex flex-col space-y-2">
                        <label className="text-sm font-medium">Latitude</label>
                        <Input
                          type="number"
                          step="any"
                          value={formData.enquadramento?.coordenadas.latitude || ''}
                          onChange={(e) => handleCoordenadaInputChange('latitude', e.target.value)}
                          placeholder="Ex: -23.5505"
                        />
                      </div>
                      <div className="flex flex-col space-y-2">
                        <label className="text-sm font-medium">Longitude</label>
                        <Input
                          type="number"
                          step="any"
                          value={formData.enquadramento?.coordenadas.longitude || ''}
                          onChange={(e) => handleCoordenadaInputChange('longitude', e.target.value)}
                          placeholder="Ex: -46.6333"
                        />
                      </div>
                    </div>

                    <div className="bg-blue-50 p-3 rounded-lg">
                      <p className="text-sm text-blue-800">
                        <strong>Dica:</strong> Você pode clicar no mapa para definir as coordenadas
                        ou digitar manualmente nos campos acima. As alterações são sincronizadas automaticamente.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col space-y-2 mt-4">
                <label className="text-sm font-medium">Descrição Detalhada</label>
                <Textarea value={formData.enquadramento?.descricao_detalhada || ''} onChange={(e) => handleEnquadramentoChange('descricao_detalhada', e.target.value)} placeholder="Digite a descrição detalhada" />
              </div>

            </div>

            <div className="flex flex-col space-y-2">
              <label className="text-sm font-medium">Observações</label>
              <Textarea value={formData.observacoes} onChange={(e) => handleInputChange('observacoes', e.target.value)} placeholder="Digite suas observações" />
            </div>

            <div className="flex flex-col space-y-2">
              <label className="text-sm font-medium">Parecer Final</label>
              <Textarea value={formData.parecer_final} onChange={(e) => handleInputChange('parecer_final', e.target.value)} placeholder="Digite o parecer final" />
            </div>

            <div className="flex flex-col space-y-2">
              <label className="text-sm font-medium">Anexos</label>
              <div className="border rounded-lg p-4">
                <div className="flex items-center gap-2 mb-4">
                  <Input
                    type="file"
                    multiple
                    onChange={handleFileChange}
                    className="flex-1"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  />
                  <Upload className="h-4 w-4 text-gray-500" />
                </div>

                {submitError && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                    <p className="text-sm text-red-600">{submitError}</p>
                  </div>
                )}

                {novosAnexos.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Novos arquivos:</p>
                    {novosAnexos.map((file, index) => (
                      <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg border">
                        <div className="flex items-center gap-3 flex-1">
                          <FileIcon className="h-5 w-5 text-gray-500" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                            <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => removerAnexo(index)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 text-xs text-gray-500">
                  <p>Tipos permitidos: PDF, DOC, DOCX, JPG, PNG</p>
                  <p>Tamanho máximo: 5MB por arquivo</p>
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <Button onClick={handleSubmitParecer} className="w-40">Salvar <SaveIcon className="h-4 w-4 ml-2" /></Button>

            </div>

          </div>
        ) : parecerData?.parecer ? (

          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Data do Parecer</label>
                <p className="text-sm text-gray-900">{new Date(parecerData.parecer.data).toLocaleDateString('pt-BR')}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Taxa de Ocupação</label>
                <p className="text-sm text-gray-900">{parseFloat(parecerData.enquadramento.taxa_ocupacao).toLocaleString('pt-BR', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })}%</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Potencial Poluidor</label>
                <p className="text-sm text-gray-900">{parecerData.enquadramento.potencial_poluidor}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Porte</label>
                <p className="text-sm text-gray-900">{parecerData.enquadramento.porte === 'P' ? 'Pequeno' : parecerData.enquadramento.porte === 'M' ? 'Médio' : 'Grande'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Latitude</label>
                <p className="text-sm text-gray-900">{parecerData.enquadramento.coordenadas.latitude}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Longitude</label>
                <p className="text-sm text-gray-900">{parecerData.enquadramento.coordenadas.longitude}</p>
              </div>
            </div>

            {parecerData.enquadramento.coordenadas.latitude !== 0 && (
              <div className="border-t pt-4">
                <h4 className="text-md font-medium mb-4">Localização no Mapa</h4>
                <div className="border rounded-lg overflow-hidden h-64">
                  <MapComponent
                    coordenadas={{
                      lat: parecerData.enquadramento.coordenadas.latitude,
                      lng: parecerData.enquadramento.coordenadas.longitude
                    }}
                    onMapClick={() => { }}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-sm font-medium text-gray-500">Observações</label>
              <p className="text-sm text-gray-900 mt-1 whitespace-pre-wrap">{parecerData.parecer.observacoes}</p>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Parecer Final</label>
              <p className="text-sm text-gray-900 mt-1 whitespace-pre-wrap">{parecerData.parecer.parecer_final}</p>
            </div>

            {Array.isArray(parecerData.anexos) && parecerData.anexos.length > 0 && (
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700">Anexos</label>
                <div className="mt-3 space-y-2">
                  {parecerData.anexos.map((anexo, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-3 shadow-sm transition hover:border-indigo-400 hover:bg-indigo-50 hover:shadow-md"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <FileIcon className="h-5 w-5 text-indigo-600" />
                        <span className="text-sm font-medium text-gray-700">
                          {anexo.anexo_detail.nome}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDownload(NEXT_PUBLIC_API_URL + anexo.anexo_detail.arquivo, anexo.anexo_detail.nome)}
                        className="text-indigo-600 hover:text-indigo-700"
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        ) : (

          <div className="text-center py-12">
            <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <FileIcon className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum parecer registrado</h3>
            <p className="text-gray-500 mb-6">Esta licença ainda não possui um parecer técnico registrado.</p>
            <Button onClick={iniciarEdicao}>
              <PlusCircle className="h-4 w-4 mr-2" />
              Emitir Parecer Técnico
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}