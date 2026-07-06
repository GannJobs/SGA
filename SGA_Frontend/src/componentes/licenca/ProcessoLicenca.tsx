"use client";

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from '@/components/ui/textarea';
import { Upload, Search } from "lucide-react";
import { format } from "date-fns";

const mockLicencaCompleto = {
  id: 'LIC-2025-09-14-001',
  etapa_processo: 'solicitacao',
  status: 'em_analise',
  empresa: 'Construtora Itabunense Ltda.',
  atividade_nome: 'Construção de Edifício Residencial Multifamiliar',
  tipologia_id: 'B1.1.1',
  descricao_detalhada: 'Projeto para construção de um complexo residencial com 3 torres de 8 andares no bairro Conceição.',
  documentos_enviados: [
    { nome: 'CNPJ da Empresa.pdf', enviado: true },
    { nome: 'Projeto Arquitetônico Completo.pdf', enviado: true },
    { nome: 'Memorial Descritivo.pdf', enviado: true },
    { nome: 'ART do Responsável Técnico.pdf', enviado: false },
  ],
  area_total: '10000',
  area_construida: '25000',
  vistoria_data: '',
  vistoria_autor: '',
  vistoria_observacoes: '',
  vistoria_anexos: [],
  parecer_observacoes: '',
  parecer_final: '',
  parecer_anexos: [],
  condicionantes_selecionadas: [],
  decisao_texto: '',
  decisao_encaminhamento_setor: '',
};

interface LicencaDocumento {
  nome: string;
  enviado: boolean;
}

interface Licenca {
  id: string;
  etapa_processo: string;
  status: string;
  empresa: string;
  atividade_nome: string;
  tipologia_id: string;
  descricao_detalhada: string;
  documentos_enviados: LicencaDocumento[];
  area_total: string;
  area_construida: string;
  vistoria_data: string;
  vistoria_autor: string;
  vistoria_observacoes: string;
  vistoria_anexos: string[];
  parecer_observacoes: string;
  parecer_final: string;
  parecer_anexos: string[];
  condicionantes_selecionadas: string[];
  decisao_texto: string;
  decisao_encaminhamento_setor: string;
}

type Condicionante = { id: string; tipologia_id: string; texto: string; categoria: string };
type EtapaProcesso = "solicitacao" | "vistoria" | "analise" | "condicionantes" | "decisao" | "finalizado";
type FileUploadField = 'vistoria_anexos' | 'parecer_anexos';

type ProcessoLicencaProps = {
  licenca: Licenca;
  onUpdate: (dadosAtualizados: Licenca) => void;
};

function ProcessoLicenca({ licenca, onUpdate }: ProcessoLicencaProps) {
  const [etapa, setEtapa] = useState<EtapaProcesso>(licenca.etapa_processo as EtapaProcesso || 'solicitacao');
  const [dadosProcesso, setDadosProcesso] = useState<Licenca>(licenca);
  const [loading, setLoading] = useState(false);
  const [condicionantesDisponiveis, setCondicionantesDisponiveis] = useState<Condicionante[]>([]);
  const [buscaCondicionante, setBuscaCondicionante] = useState("");

  useEffect(() => {
    const mockCondicionantes: Condicionante[] = [
        { id: 'c1', tipologia_id: 'B1.1.1', texto: 'Apresentar plano de gerenciamento de resíduos sólidos da construção civil (PGRCC).', categoria: 'Resíduos' },
        { id: 'c2', tipologia_id: 'B1.1.1', texto: 'Instalar sistema de tratamento de efluentes sanitários com eficiência mínima de 80% na remoção de DBO.', categoria: 'Água' },
        { id: 'c3', tipologia_id: 'B1.1.1', texto: 'Realizar monitoramento semestral da qualidade da água do corpo receptor, caso haja lançamento.', categoria: 'Monitoramento' },
        { id: 'c4', tipologia_id: 'B1.1.1', texto: 'Apresentar plano de recuperação de áreas degradadas (PRAD) para a área do canteiro de obras.', categoria: 'Vegetação' },
        { id: 'c5', tipologia_id: 'B1.1.1', texto: 'Implementar medidas de controle de ruído durante a fase de construção, em conformidade com a NBR 10.151.', categoria: 'Ruído' },
    ];
    setCondicionantesDisponiveis(mockCondicionantes.filter(c => c.tipologia_id === licenca.tipologia_id));
    setDadosProcesso(licenca);
    setEtapa(licenca.etapa_processo as EtapaProcesso || 'solicitacao');
  }, [licenca]);

  const handleUpdate = <K extends keyof Licenca>(field: K, value: Licenca[K]) => {
    setDadosProcesso((prev) => ({ ...prev, [field]: value }));
  };

  const avancarEtapa = async (proximaEtapa: EtapaProcesso, dadosAdicionais: Partial<Licenca> = {}): Promise<void> => {
    setLoading(true);
    const dadosAtualizados: Licenca = { ...dadosProcesso, ...dadosAdicionais, etapa_processo: proximaEtapa };
    await new Promise<void>(resolve => setTimeout(resolve, 500));
    try {
      setEtapa(proximaEtapa);
      onUpdate(dadosAtualizados);
    } catch (error) {
      console.error("Simulação de erro ao avançar etapa:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (field: FileUploadField, file: File | null): void => {
    if (!file) return;
    setLoading(true);
    setTimeout(() => {
      const currentFiles: string[] = dadosProcesso[field] || [];
      const newFileUrl = `/uploads/mock/${Date.now()}_${file.name}`;
      const newFiles = [...currentFiles, newFileUrl];
      handleUpdate(field, newFiles);
      setLoading(false);
    }, 1000);
  };

  const toggleCondicionante = (texto: string): void => {
    const selecionadas = dadosProcesso.condicionantes_selecionadas || [];
    if (selecionadas.includes(texto)) {
      handleUpdate('condicionantes_selecionadas', selecionadas.filter(c => c !== texto));
    } else {
      handleUpdate('condicionantes_selecionadas', [...selecionadas, texto]);
    }
  };

  return (
    <div className="p-1">
      <Tabs value={etapa} onValueChange={(value) => setEtapa(value as EtapaProcesso)} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="solicitacao">Solicitação</TabsTrigger>
          <TabsTrigger value="vistoria">Vistoria</TabsTrigger>
          <TabsTrigger value="analise">Análise/Parecer</TabsTrigger>
          <TabsTrigger value="condicionantes">Condicionantes</TabsTrigger>
          <TabsTrigger value="decisao">Decisão</TabsTrigger>
        </TabsList>

        <TabsContent value="solicitacao" className="mt-4">
          <Card>
            <CardHeader><CardTitle>Detalhes da Solicitação</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <p><strong>Empresa:</strong> {licenca.empresa}</p>
              <p><strong>Atividade:</strong> {licenca.atividade_nome || 'Não informado'}</p>
              <p><strong>Descrição:</strong> {licenca.descricao_detalhada || 'Não informado'}</p>
              <div>
                <h4 className="font-semibold">Documentos Enviados</h4>
                <ul className="list-disc pl-5">
                  {licenca.documentos_enviados?.map(d =>
                    <li key={d.nome} className={d.enviado ? 'text-green-600' : 'text-red-600'}>
                      {d.nome} ({d.enviado ? 'Enviado' : 'Pendente'})
                    </li>
                  )}
                </ul>
              </div>
              <Button className="mt-4" onClick={() => avancarEtapa('vistoria')} disabled={loading}>
                {loading ? "Aguarde..." : "Analisar Documentação e Iniciar Vistoria"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="vistoria" className="mt-4">
            <Card>
              <CardHeader><CardTitle>Vistoria Técnica</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <Input type="date" value={dadosProcesso.vistoria_data || ''} onChange={e => handleUpdate('vistoria_data', e.target.value)} />
                    <Input placeholder="Autor da Vistoria" value={dadosProcesso.vistoria_autor || ''} onChange={e => handleUpdate('vistoria_autor', e.target.value)}/>
                </div>
                <div>
                    <h4 className="font-semibold mb-2">Observações da Vistoria</h4>
                    <Textarea
                      placeholder="Digite as observações da vistoria..."
                      value={dadosProcesso.vistoria_observacoes || ''}
                      onChange={e => handleUpdate('vistoria_observacoes', e.target.value)}
                      rows={6}
                    />
                </div>
                <div>
                    <h4 className="font-semibold mb-2">Anexos da Vistoria</h4>
                    <Button asChild variant="outline">
                      <label htmlFor="vistoria-anexos" className="cursor-pointer">
                        <Upload className="w-4 h-4 mr-2" /> Anexar Arquivo
                        <input id="vistoria-anexos" type="file" className="hidden" onChange={e => handleFileUpload('vistoria_anexos', e.target.files ? e.target.files[0] : null)} />
                      </label>
                    </Button>
                    <ul className="mt-2 text-sm">{dadosProcesso.vistoria_anexos?.map(f => <li key={f}>{f.split('/').pop()}</li>)}</ul>
                </div>
                <Button className="mt-4" onClick={() => avancarEtapa('analise')} disabled={loading}>
                    {loading ? "Salvando..." : "Concluir Vistoria e Enviar para Análise"}
                </Button>
              </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="analise" className="mt-4">
           <Card>
             <CardHeader><CardTitle>Análise / Parecer Técnico</CardTitle></CardHeader>
             <CardContent className="space-y-4">
               <div>
                   <h4 className="font-semibold mb-2">Dados da Solicitação</h4>
                   <p className="text-sm">Área Total: {licenca.area_total} m² | Área Construída: {licenca.area_construida} m²</p>
               </div>
               <div>
                   <h4 className="font-semibold mb-2">Parecer Final</h4>
                   <Textarea
                      placeholder="Elabore o parecer técnico final..."
                      value={dadosProcesso.parecer_final || ''}
                      onChange={e => handleUpdate('parecer_final', e.target.value)}
                      rows={8}
                    />
               </div>
               <div>
                   <h4 className="font-semibold mb-2">Anexos do Parecer</h4>
                   <Button asChild variant="outline">
                     <label htmlFor="parecer-anexos" className="cursor-pointer">
                       <Upload className="w-4 h-4 mr-2" /> Anexar Arquivo
                       <input id="parecer-anexos" type="file" className="hidden" onChange={e => handleFileUpload('parecer_anexos', e.target.files ? e.target.files[0] : null)} />
                     </label>
                   </Button>
                   <ul className="mt-2 text-sm">{dadosProcesso.parecer_anexos?.map(f => <li key={f}>{f.split('/').pop()}</li>)}</ul>
               </div>
               <Button className="mt-4" onClick={() => avancarEtapa('condicionantes')} disabled={loading}>
                    {loading ? "Salvando..." : "Finalizar Parecer"}
               </Button>
             </CardContent>
           </Card>
        </TabsContent>

        <TabsContent value="condicionantes" className="mt-4">
           <Card>
             <CardHeader><CardTitle>Aplicação de Condicionantes</CardTitle><CardDescription>Selecione as condicionantes aplicáveis para esta licença.</CardDescription></CardHeader>
             <CardContent>
                <div className="relative mb-4">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input placeholder="Buscar condicionante por categoria ou texto..." value={buscaCondicionante} onChange={e => setBuscaCondicionante(e.target.value)} className="pl-10"/>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                    {condicionantesDisponiveis.filter(c => c.texto.toLowerCase().includes(buscaCondicionante.toLowerCase())).map(c => (
                        <div key={c.id} className="flex items-center gap-3 p-2 rounded-md hover:bg-gray-50 cursor-pointer" onClick={() => toggleCondicionante(c.texto)}>
                            <input type="checkbox" readOnly checked={dadosProcesso.condicionantes_selecionadas?.includes(c.texto)} className="form-checkbox h-4 w-4 text-blue-600 focus:ring-blue-500"/>
                            <label className="text-sm flex-1 cursor-pointer">{c.texto}</label>
                        </div>
                    ))}
                </div>
                <Button className="mt-4" onClick={() => avancarEtapa('decisao')} disabled={loading}>
                    {loading ? "Salvando..." : "Salvar Condicionantes e Ir para Decisão"}
                </Button>
             </CardContent>
           </Card>
        </TabsContent>

        <TabsContent value="decisao" className="mt-4">
           <Card>
             <CardHeader><CardTitle>Decisão Final</CardTitle></CardHeader>
             <CardContent className="space-y-4">
                <div>
                    <h4 className="font-semibold mb-2">Justificativa da Decisão</h4>
                    <Textarea
                      placeholder="Justificativa da decisão final (deferimento ou indeferimento)..."
                      value={dadosProcesso.decisao_texto || ''}
                      onChange={e => handleUpdate('decisao_texto', e.target.value)}
                      rows={6}
                    />
                </div>
                <div>
                    <label className="font-semibold mb-2 block">Encaminhar para Setor (Opcional)</label>
                     <select className="w-full p-2 border rounded-md" value={dadosProcesso.decisao_encaminhamento_setor || ''} onChange={e => handleUpdate('decisao_encaminhamento_setor', e.target.value)}>
                         <option value="">Não encaminhar</option>
                         <option value="juridico">Setor Jurídico</option>
                         <option value="conselho">Conselho Municipal (CONDESC)</option>
                         <option value="gabinete">Gabinete do Secretário</option>
                     </select>
                </div>
                <div className="flex flex-wrap gap-4 pt-4">
                    <Button variant="destructive" onClick={() => avancarEtapa('finalizado', { status: 'indeferido' })} disabled={loading}>Indeferir (Negar) Licença</Button>
                    <Button className="bg-green-600 hover:bg-green-700" onClick={() => avancarEtapa('finalizado', { status: 'deferido' })} disabled={loading}>Deferir (Aprovar) e Gerar Licença</Button>
                </div>
             </CardContent>
           </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function ProcessoLicencaMockWrapper() {
  const [licencaData, setLicencaData] = useState<Licenca>(mockLicencaCompleto);

  const handleUpdateLicenca = (dadosAtualizados: Licenca) => {
    setLicencaData(dadosAtualizados);
  };

  return (
    <div className="container mx-auto p-4 bg-gray-100 rounded-lg">
        <h1 className="text-2xl font-bold mb-4">Gerenciamento de Processo de Licença (Mock)</h1>
        <ProcessoLicenca licenca={licencaData} onUpdate={handleUpdateLicenca} />
    </div>
  );
}