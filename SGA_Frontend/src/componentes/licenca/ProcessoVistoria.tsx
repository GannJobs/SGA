import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, FileIcon, PlusCircle, Edit, Save, X, Upload, CheckCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { VistoriaService, IVistoria, ICreateVistoria, IChecklist, IChecklistItem, TipoProcessoVistoria } from '@/services/VistoriaService';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radiogroup';
import { Label } from '@/components/ui/label';
import { toast } from "react-toastify";
import { useLayout } from "@/componentes/ClientLayout";
import { downloadArquivoFromBackend } from '@/utils/getImageFromS3';

interface VistoriaProps {
  processoId: string;
  tipoProcesso?: 'licenciamento';
  readOnly?: boolean;
}

const TIPO_PROCESSO_MAP: Record<string, TipoProcessoVistoria> = {
  licenciamento: 1
};

const resolveTipoProcesso = (tipo: VistoriaProps['tipoProcesso']): TipoProcessoVistoria => {
  if (typeof tipo === 'number' && [1, 2, 3, 4, 5, 6, 7].includes(tipo)) {
    return tipo as TipoProcessoVistoria;
  }

  return TIPO_PROCESSO_MAP[tipo ?? 'licenciamento'] ?? 1;
};

const USUARIO_AUTENTICADO = {
  id: 1,
  nome: "Usuário Logado"
};

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

export default function Vistoria({ processoId, tipoProcesso = 'licenciamento', readOnly = false }: VistoriaProps) {
  const { userRole } = useLayout();
  const isTecnico = userRole === "2";
  const idProcesso = String(processoId ?? '').trim();
  const idProcessoValido = idProcesso !== '' && idProcesso !== 'undefined' && idProcesso !== 'null';
  const tipoProcessoQuery = resolveTipoProcesso(tipoProcesso);

  if (!isTecnico) {
    return null;
  }

  const [vistoria, setVistoria] = useState<IVistoria | null>(null);
  const [vistoriasLista, setVistoriasLista] = useState<IVistoria[]>([]);
  const [vistoriaSelecionadaIndex, setVistoriaSelecionadaIndex] = useState<number>(0);
  const [checklists, setChecklists] = useState<IChecklist[]>([]);
  const [checklistSelecionado, setChecklistSelecionado] = useState<IChecklistItem[]>([]);
  const [checklistAtual, setChecklistAtual] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [novosAnexos, setNovosAnexos] = useState<File[]>([]);
  const vistoriaService = new VistoriaService();

  const [formData, setFormData] = useState<Partial<ICreateVistoria>>({
    observacoes: '',
    contato_relacionado: '',
    data_vistoria: new Date().toISOString().split('T')[0],
  });

  const toISO = (str: string): string => {
    if (!str) return '';
    if (str.includes('/')) {
      const [dia, mes, ano] = str.split('/');
      const iso = `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
      return iso;
    }

    return str.includes('T') ? str.split('T')[0] : str;
  };

  const toBR = (str: string): string => {
    if (!str) return '';
    if (str.includes('/')) return str;
    const d = new Date(str);
    return isNaN(d.getTime()) ? str : d.toLocaleDateString('pt-BR');
  };

  const normalizeDateForApi = (str: string | undefined): string => {
    if (!str) return new Date().toISOString().split('T')[0];
    return toISO(str);
  };

  const getChecklistIdFromVistoria = (vistoria: IVistoria): number => {
    if (typeof vistoria.checklist === 'object' && vistoria.checklist !== null) {

      return vistoria.checklist.id;
    } else {

      return Number(vistoria.checklist);
    }
  };

  useEffect(() => {
    if (!idProcessoValido) {
      setVistoria(null);
      setVistoriasLista([]);
      setLoading(false);
      return;
    }

    const carregarDados = async () => {
      setLoading(true);
      try {

        const [vistorias, checklistsDisponiveis] = await Promise.all([
          vistoriaService.getVistoriasByProcesso(idProcesso, tipoProcessoQuery),
          vistoriaService.getChecklists()
        ]);

        setChecklists(checklistsDisponiveis);

        if (vistorias && vistorias.length > 0) {

          setVistoriasLista(vistorias);
          setVistoriaSelecionadaIndex(0);
          const selecionada = vistorias[0];
          setVistoria(selecionada);
          setFormData({
            observacoes: selecionada.observacoes,
            contato_relacionado: selecionada.contato_relacionado,
            data_vistoria: toISO(selecionada.data_vistoria),
          });

          const checklistId = getChecklistIdFromVistoria(selecionada);
          const checklistUsadoIndex = checklistsDisponiveis.findIndex(c => c.id === checklistId);
          const indiceFinal = checklistUsadoIndex >= 0 ? checklistUsadoIndex : 0;
          setChecklistAtual(indiceFinal);

          const checklistTemplate = checklistsDisponiveis[indiceFinal]?.checklist || [];

          let respostasSalvas: IChecklistItem[] = [];
          if (typeof selecionada.checklist_preenchido === 'string') {
            try {
              respostasSalvas = JSON.parse(selecionada.checklist_preenchido);
            } catch {  }
          } else if (Array.isArray(selecionada.checklist_preenchido)) {
            respostasSalvas = selecionada.checklist_preenchido;
          }

          const checklistFinal = checklistTemplate.map(itemTemplate => {
            const respostaEncontrada = respostasSalvas.find(r => r.id === itemTemplate.id);
            return {
              ...itemTemplate,
              resposta: respostaEncontrada?.resposta || undefined
            };
          });
          setChecklistSelecionado(checklistFinal);

        } else {
          setVistoria(null);
          setVistoriasLista([]);
          if (checklistsDisponiveis.length > 0) {
            setChecklistAtual(0);
            const primeiroChecklist = checklistsDisponiveis[0].checklist.map(item => ({ ...item, resposta: undefined }));
            setChecklistSelecionado(primeiroChecklist);
          }
        }
      } catch (error) {
        console.error("Erro ao carregar dados da vistoria:", error);
        toast.error("Não foi possível carregar os dados da vistoria.");
      } finally {
        setLoading(false);
      }
    };

    carregarDados();
  }, [idProcesso, idProcessoValido, tipoProcessoQuery]);

  const handleSelecionarChecklist = (checklistIndex: number) => {
    setChecklistAtual(checklistIndex);
    setChecklistSelecionado(
      checklists[checklistIndex].checklist.map(item => ({
        ...item,
        resposta: checklistSelecionado.find(p => p.id === item.id)?.resposta || undefined
      }))
    );
  };

  const carregarVistoria = async () => {
    if (!idProcessoValido) {
      return;
    }

    setLoading(true);
    try {
      const lista = await vistoriaService.getVistoriasByProcesso(idProcesso, tipoProcessoQuery);
      setVistoriasLista(lista);
      const data = lista[0] || null;
      setVistoria(data);
      setVistoriaSelecionadaIndex(0);

      if (data) {
        setFormData({
          observacoes: data.observacoes,
          contato_relacionado: data.contato_relacionado,
          data_vistoria: toISO(data.data_vistoria),
        });

        let checklistNormalizado: IChecklistItem[] = [];
        if (data && typeof data.checklist_preenchido === 'string') {
          try {
            checklistNormalizado = JSON.parse(data.checklist_preenchido);
          } catch {
            checklistNormalizado = [];
          }
        } else if (data && Array.isArray(data.checklist_preenchido)) {
          checklistNormalizado = data.checklist_preenchido;
        }

        setChecklistSelecionado(checklistNormalizado);
      }
    } catch (error) {
      console.error("Erro ao carregar vistoria:", error);
    } finally {
      setLoading(false);
    }
  };

  const selecionarVistoria = (index: number) => {
    if (index < 0 || index >= vistoriasLista.length) return;

    setVistoriaSelecionadaIndex(index);
    const selecionada = vistoriasLista[index];
    setVistoria(selecionada);

    setFormData({
      observacoes: selecionada.observacoes,
      contato_relacionado: selecionada.contato_relacionado,
      data_vistoria: toISO(selecionada.data_vistoria),
    });

    let checklistId: number;
    if (typeof selecionada.checklist === 'object' && selecionada.checklist !== null) {

      checklistId = selecionada.checklist.id;
    } else {

      checklistId = Number(selecionada.checklist);
    }

    const checklistIndex = checklists.findIndex(c => c.id === checklistId);
    const indiceFinal = checklistIndex >= 0 ? checklistIndex : 0;
    setChecklistAtual(indiceFinal);

    let respostasSalvas: IChecklistItem[] = [];
    if (typeof selecionada.checklist_preenchido === 'string') {
      try {
        respostasSalvas = JSON.parse(selecionada.checklist_preenchido);
      } catch {
        respostasSalvas = [];
      }
    } else if (Array.isArray(selecionada.checklist_preenchido)) {
      respostasSalvas = selecionada.checklist_preenchido;
    }

    if (indiceFinal >= 0 && checklists[indiceFinal]) {
      const checklistTemplate = checklists[indiceFinal].checklist;
      const checklistFinal = checklistTemplate.map(itemTemplate => {
        const respostaEncontrada = respostasSalvas.find(r => r.id === itemTemplate.id);
        return {
          ...itemTemplate,
          resposta: respostaEncontrada?.resposta || undefined
        };
      });
      setChecklistSelecionado(checklistFinal);
    } else {

      setChecklistSelecionado(respostasSalvas);
    }
  };

  const iniciarEdicao = () => setEditando(true);

  const iniciarNovaVistoria = () => {
    setEditando(true);
    setVistoria(null);
    setNovosAnexos([]);
    setFormData({
      observacoes: '',
      contato_relacionado: '',
      data_vistoria: new Date().toISOString().split('T')[0],
    });
    if (checklists && checklists.length > 0) {
      const idx = (checklistAtual >= 0 && checklistAtual < checklists.length) ? checklistAtual : 0;
      setChecklistAtual(idx);
      const novoChecklist = checklists[idx].checklist.map(item => ({ ...item, resposta: undefined }));
      setChecklistSelecionado(novoChecklist);
    } else {
      setChecklistSelecionado([]);
    }
  };

  const cancelarEdicao = () => {
    setEditando(false);
    setNovosAnexos([]);

    if (vistoria) {
      setFormData({
        observacoes: vistoria.observacoes,
        contato_relacionado: vistoria.contato_relacionado,
        data_vistoria: toISO(vistoria.data_vistoria),
      });

      let checklistNormalizado: IChecklistItem[] = [];
      if (typeof vistoria.checklist_preenchido === 'string') {
        try {
          checklistNormalizado = JSON.parse(vistoria.checklist_preenchido);
        } catch { }
      } else if (Array.isArray(vistoria.checklist_preenchido)) {
        checklistNormalizado = vistoria.checklist_preenchido;
      }

      setChecklistSelecionado(checklistNormalizado);
    }
  };

  const handleInputChange = (field: keyof ICreateVistoria, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleChecklistChange = (perguntaId: number, resposta: string) => {
    setChecklistSelecionado(prev =>
      prev.map(item => item.id === perguntaId ? { ...item, resposta } : item)
    );
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) setNovosAnexos(prev => [...prev, ...Array.from(files)]);
  };

  const removerAnexo = (index: number) => setNovosAnexos(prev => prev.filter((_, i) => i !== index));

  const handleSubmit = async () => {
    if (!idProcessoValido) {
      toast.error('Processo inválido para criar vistoria');
      return;
    }

    setEnviando(true);
    try {
      const perguntasNaoRespondidas = checklistSelecionado.filter(
        item => !item.resposta && !item.opcoes.includes("Não se aplica")
      );

      if (perguntasNaoRespondidas.length > 0) {
        toast.error("Responda todas as perguntas obrigatórias do checklist");
        setEnviando(false);
        return;
      }

      const dadosCompletos: ICreateVistoria = {
        id_processo: idProcesso,
        tipo: tipoProcessoQuery,
        id_autor: USUARIO_AUTENTICADO.id,
        id_checklist: checklists[checklistAtual]?.id || 1,
        checklist: checklistSelecionado,
        observacoes: formData.observacoes || '',
        contato_relacionado: formData.contato_relacionado || '',
        data_vistoria: normalizeDateForApi(formData.data_vistoria),
        anexos: novosAnexos.length > 0 ? novosAnexos : undefined,
      };

      let resultado;
      if (vistoria) resultado = await vistoriaService.updateVistoria(vistoria.id.toString(), dadosCompletos);
      else resultado = await vistoriaService.createVistoria(dadosCompletos);

      if (resultado) {
        setEditando(false);
        setNovosAnexos([]);
        carregarVistoria();
      }
    } catch (error) {
      console.error('Erro ao salvar vistoria:', error);
    } finally {
      setEnviando(false);
    }
  };

  const handleDownload = async (anexoValue: unknown, nomeArquivo: string) => {
    const ok = await downloadArquivoFromBackend(anexoValue, nomeArquivo || 'anexo-vistoria', API_BASE);
    if (!ok) toast.error('Erro ao baixar arquivo.');
  };

  if (loading) return (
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

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Vistoria Técnica</CardTitle>
          <CardDescription>
            {vistoria ? `Vistoria realizada em ${toBR(vistoria.data_vistoria)}` : 'Registro de vistoria técnica'}
          </CardDescription>
        </div>

        {!readOnly && (!editando ? (
          <div className="flex gap-2">
            {vistoria && (
              <Button onClick={iniciarEdicao} variant="outline" size="sm">
                <Edit className="h-4 w-4 mr-2" />
                Editar Vistoria
              </Button>
            )}
            <Button onClick={iniciarNovaVistoria} size="sm">
              <PlusCircle className="h-4 w-4 mr-2" />
              Nova Vistoria
            </Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button onClick={cancelarEdicao} variant="outline" size="sm" disabled={enviando}>
              <X className="h-4 w-4 mr-2" />
              Cancelar
            </Button>
            <Button onClick={handleSubmit} size="sm" disabled={enviando}>
              <Save className="h-4 w-4 mr-2" />
              {enviando ? 'Salvando...' : 'Salvar Vistoria'}
            </Button>
          </div>
        ))}
      </CardHeader>

      {vistoriasLista.length > 1 && !editando && (
        <div className="px-6 pb-4 border-b">
          <label className="text-sm font-medium text-gray-700 mb-2 block">
            Selecione a Vistoria ({vistoriasLista.length} vistoria(s) encontrada(s))
          </label>
          <select
            value={vistoriaSelecionadaIndex}
            onChange={(e) => selecionarVistoria(Number(e.target.value))}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            {[...vistoriasLista]
              .map((v, index) => (
                <option key={v.id} value={index}>
                  Vistoria - {toBR(v.data_vistoria)} {v.autor_nome ? ` - ${v.autor_nome}` : ''}
                </option>
              ))}
          </select>
        </div>
      )}
      <CardContent>

        {editando ? (
          <div className="space-y-6">

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col space-y-2">
                <label className="text-sm font-medium">Data da Vistoria</label>
                <Input type="date" value={formData.data_vistoria} onChange={e => handleInputChange('data_vistoria', e.target.value)} />
              </div>
              <div className="flex flex-col space-y-2">
                <label className="text-sm font-medium">Contato Relacionado</label>
                <Input value={formData.contato_relacionado} onChange={e => handleInputChange('contato_relacionado', e.target.value)} placeholder="Nome do contato no local" />
              </div>
            </div>

            {checklists.length > 1 && (
              <div className="flex flex-col space-y-2">
                <label className="text-sm font-medium">Selecionar Checklist</label>
                <select
                  value={checklistAtual}
                  onChange={(e) => handleSelecionarChecklist(Number(e.target.value))}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {checklists.map((checklist, index) => (
                    <option key={checklist.id} value={index}>
                      {checklist.nome} - {checklist.descricao}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-4">
              <label className="text-sm font-medium">Checklist de Vistoria</label>
              <div className="border rounded-lg p-4 space-y-4">
                {checklistSelecionado.map(pergunta => (
                  <div key={pergunta.id} className="space-y-3">
                    <label className="text-sm font-medium">
                      {pergunta.pergunta}
                      {!pergunta.opcoes.includes("Não se aplica") && <span className="text-red-500 ml-1">*</span>}
                    </label>
                    <RadioGroup value={pergunta.resposta || ''} onValueChange={value => handleChecklistChange(pergunta.id, value)} className="flex flex-wrap gap-4">
                      {pergunta.opcoes.map(opcao => (
                        <div key={opcao} className="flex items-center space-x-2">
                          <RadioGroupItem value={opcao} id={`${pergunta.id}-${opcao}`} />
                          <Label htmlFor={`${pergunta.id}-${opcao}`} className="text-sm">{opcao}</Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col space-y-2">
              <label className="text-sm font-medium">Observações</label>
              <Textarea value={formData.observacoes} onChange={e => handleInputChange('observacoes', e.target.value)} placeholder="Descreva as observações da vistoria..." rows={4} />
            </div>

            <div className="flex flex-col space-y-2">
              <label className="text-sm font-medium">Anexos</label>
              <div className="border rounded-lg p-4">
                <div className="flex items-center gap-2 mb-4">
                  <Input type="file" multiple onChange={handleFileChange} className="flex-1" />
                </div>
                {novosAnexos.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Novos arquivos:</p>
                    {novosAnexos.map((file, index) => (
                      <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                        <span className="text-sm">{file.name}</span>
                        <Button variant="ghost" size="sm" onClick={() => removerAnexo(index)}><X className="h-4 w-4" /></Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : vistoria ? (

          <div className="space-y-6">

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Data da Vistoria</label>
                <p className="text-sm text-gray-900">{toBR(vistoria.data_vistoria)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Contato Relacionado</label>
                <p className="text-sm text-gray-900">{vistoria.contato_relacionado}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Autor</label>
                <p className="text-sm text-gray-900">{vistoria.autor_nome}</p>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Checklist Preenchido</label>
              <div className="border rounded-lg p-4 space-y-4 mt-2">
                {checklistSelecionado && checklistSelecionado.length > 0 ? (
                  checklistSelecionado.map(pergunta => (
                    <div key={pergunta.id} className="space-y-2">
                      <p className="text-sm font-medium">{pergunta.pergunta}</p>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-sm text-gray-700">{pergunta.resposta || '-'}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">Nenhum checklist preenchido</p>
                )}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Observações</label>
              <div
                className="tiptap-content text-gray-700"
                dangerouslySetInnerHTML={{ __html: vistoria.observacoes || "Nenhuma observação registrada." }}
              />
            </div>

            {vistoria.anexos && vistoria.anexos.length > 0 && (
              <div>
                <label className="text-sm font-medium text-gray-500">Anexos</label>
                <div className="space-y-2 mt-2">
                  {vistoria.anexos.map(anexo => (
                    <div key={anexo.id} className="flex items-center justify-between bg-gray-50 p-3 rounded-md">
                      <div className="flex items-center gap-2">
                        <FileIcon className="h-4 w-4 text-gray-400" />
                        <span className="text-sm">{anexo.anexo_detail.nome}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDownload(anexo.anexo_detail, anexo.anexo_detail.nome)}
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
              <PlusCircle className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhuma vistoria registrada</h3>
            <p className="text-gray-500 mb-6">Esta licença ainda não possui uma vistoria técnica registrada.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}