"use client";

import { memo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileText, Loader2, Info } from "lucide-react";
import { IDivisao, IAtividade } from "@/services/licenciamento/EnquadramentoService";
import { ResultadoEnquadramento } from "./ResultadoEnquadramento";

interface EnquadramentoState {
  divisao: string;
  grupo: string;
  atividade: string;
  valor: string;
  tipologiasSelecionadas: number[];
  resultado: any | null;
  carregando: boolean;
}

interface EnquadramentoLicenciamentoProps {
  enquadramento: EnquadramentoState;
  divisoes: IDivisao[];
  carregandoEnquadramentos: boolean;
  handleEnquadramentoChange: (field: string, value: any) => void;
  getGrupos: () => any[];
  getAtividades: () => IAtividade[];
  getAtividadeSelecionada: () => IAtividade | undefined;
  getMedidas: () => any[];
}

export const EnquadramentoLicenciamento = memo(({
  enquadramento,
  divisoes,
  carregandoEnquadramentos,
  handleEnquadramentoChange,
  getGrupos,
  getAtividades,
  getAtividadeSelecionada,
  getMedidas
}: EnquadramentoLicenciamentoProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Enquadramento para Licenciamento Ambiental
        </CardTitle>
        <CardDescription>
          Selecione a atividade e informe os dados para verificar o enquadramento
        </CardDescription>
        <a
          href="https://itabuna.ba.gov.br/wp-content/uploads/2023/01/Resolucao-Alteracao-CEPRAM-4.579-2018.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-500 underline text-sm"
        >
          (Resolução CEPRAM Nº 4.579)
        </a>
      </CardHeader>
      <CardContent className="space-y-6">
        {carregandoEnquadramentos ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500 mr-2" />
            <span>Carregando enquadramentos...</span>
          </div>
        ) : (
          <>
            <div>
              <Label htmlFor="divisao">Divisão *</Label>
              <select
                id="divisao"
                value={enquadramento.divisao}
                onChange={(e) => {
                  handleEnquadramentoChange('divisao', e.target.value);
                  handleEnquadramentoChange('grupo', "");
                  handleEnquadramentoChange('atividade', "");
                  handleEnquadramentoChange('valor', "");
                  handleEnquadramentoChange('tipologiasSelecionadas', []);
                  handleEnquadramentoChange('resultado', null);
                }}
                className="w-full border rounded-md p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Selecione uma divisão</option>
                {divisoes.map(divisao => (
                  <option key={divisao.id} value={divisao.id}>
                    {divisao.nome}
                  </option>
                ))}
              </select>
            </div>

            {enquadramento.divisao && (
              <div>
                <Label htmlFor="grupo">Grupo *</Label>
                <select
                  id="grupo"
                  value={enquadramento.grupo}
                  onChange={(e) => {
                    handleEnquadramentoChange('grupo', e.target.value);
                    handleEnquadramentoChange('atividade', "");
                    handleEnquadramentoChange('valor', "");
                    handleEnquadramentoChange('tipologiasSelecionadas', []);
                    handleEnquadramentoChange('resultado', null);
                  }}
                  className="w-full border rounded-md p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selecione um grupo</option>
                  {getGrupos().map(grupo => (
                    <option key={grupo.id} value={grupo.id}>
                      {grupo.nome}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {enquadramento.grupo && (
              <div>
                <Label htmlFor="atividade">Atividade *</Label>
                <select
                  id="atividade"
                  value={enquadramento.atividade}
                  onChange={(e) => {
                    handleEnquadramentoChange('atividade', e.target.value);
                    handleEnquadramentoChange('valor', "");
                    handleEnquadramentoChange('tipologiasSelecionadas', []);
                    handleEnquadramentoChange('resultado', null);
                  }}
                  className="w-full border rounded-md p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selecione uma atividade</option>
                  {getAtividades().map(atividade => (
                    <option key={atividade.id} value={atividade.id}>
                      {atividade.codigo} - {atividade.subclasse?.nome || atividade.nome || 'Atividade'}
                      {atividade.tipologias && atividade.tipologias.length > 0 &&
                        ` — Tipologias: ${atividade.tipologias.map(t => t.nome).join(', ')}`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {enquadramento.atividade && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="valor">
                    Valor ({getAtividadeSelecionada()?.unidade_medida}) *
                  </Label>
                  <Input
                    id="valor"
                    type="number"
                    value={enquadramento.valor}
                    onChange={(e) => {
                      handleEnquadramentoChange('valor', e.target.value);
                      handleEnquadramentoChange('resultado', null);
                    }}
                    placeholder="Digite o valor"
                  />
                </div>

                {getMedidas().length > 0 && (
                  <div className="bg-gray-50 border rounded-lg p-4">
                    <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                      <Info className="h-4 w-4" />
                      Medidas de Referência
                    </h4>
                    <div className="space-y-2 text-sm">
                      {getMedidas().map((medida, index) => (
                        <div key={index} className="flex justify-between">
                          <span className="font-medium">{medida.tamanho}:</span>
                          <span>
                            {medida.min !== undefined ? medida.min : '0'} {medida.max !== undefined ? `a ${medida.max}` : '+'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {enquadramento.carregando && (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-6 w-6 animate-spin text-blue-500 mr-2" />
                <span>Verificando enquadramento...</span>
              </div>
            )}

            {enquadramento.resultado && !enquadramento.carregando && (
              <ResultadoEnquadramento resultado={enquadramento.resultado} />
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
});

EnquadramentoLicenciamento.displayName = 'EnquadramentoLicenciamento';

