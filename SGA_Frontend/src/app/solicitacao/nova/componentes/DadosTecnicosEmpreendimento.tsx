"use client";

import { useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Building, ShieldAlert } from "lucide-react";

export interface DadosTecnicosForm {
  taxa_ocupacao: string;
  area_ampliada: string;
  area_total: string;
  area_construida: string;
  area_sistema_tratamento: string;
  numero_lotes: string;
  apa: boolean;
}

interface DadosTecnicosEmpreendimentoProps {
  dadosTecnicos: DadosTecnicosForm;
  onDadosTecnicosChange: (field: string, value: string | boolean) => void;
}

export function DadosTecnicosEmpreendimento({
  dadosTecnicos,
  onDadosTecnicosChange
}: DadosTecnicosEmpreendimentoProps) {
  const validarTaxaOcupacao = useCallback((value: string) => {
    if (!value) return true;
    const numero = parseFloat(value);
    return numero >= 0 && numero <= 100;
  }, []);

  const handleTaxaOcupacaoChange = useCallback((value: string) => {

    const cleanedValue = value.replace(/[^\d.]/g, '');

    const parts = cleanedValue.split('.');
    if (parts.length > 2) return;

    if (parts[1] && parts[1].length > 2) return;

    onDadosTecnicosChange('taxa_ocupacao', cleanedValue);
  }, [onDadosTecnicosChange]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building className="h-5 w-5" />
          Dados Técnicos do Empreendimento
        </CardTitle>
        <CardDescription>
          Informe os dados técnicos do empreendimento (opcionais)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="taxa_ocupacao" className="flex items-center gap-1">
              Taxa de Ocupação (%)
              <span className="text-xs text-gray-500">(0-100%)</span>
            </Label>
            <Input
              id="taxa_ocupacao"
              type="text"
              value={dadosTecnicos.taxa_ocupacao}
              onChange={(e) => handleTaxaOcupacaoChange(e.target.value)}
              placeholder="Ex: 75.50"
              className={
                dadosTecnicos.taxa_ocupacao && !validarTaxaOcupacao(dadosTecnicos.taxa_ocupacao)
                  ? 'border-red-500 focus:border-red-500'
                  : ''
              }
            />
            {dadosTecnicos.taxa_ocupacao && !validarTaxaOcupacao(dadosTecnicos.taxa_ocupacao) && (
              <p className="text-red-500 text-xs mt-1">
                A taxa de ocupação deve estar entre 0% e 100%
              </p>
            )}
            {dadosTecnicos.taxa_ocupacao && validarTaxaOcupacao(dadosTecnicos.taxa_ocupacao) && (
              <p className="text-green-500 text-xs mt-1">
                ✓ Valor válido
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="area_ampliada">Área Ampliada (m²)</Label>
            <Input
              id="area_ampliada"
              type="number"
              step="0.01"
              min="0"
              value={dadosTecnicos.area_ampliada}
              onChange={(e) => onDadosTecnicosChange('area_ampliada', e.target.value)}
              placeholder="Ex: 1500.00"
            />
          </div>

          <div>
            <Label htmlFor="area_total">Área Total (m²)</Label>
            <Input
              id="area_total"
              type="number"
              step="0.01"
              min="0"
              value={dadosTecnicos.area_total}
              onChange={(e) => onDadosTecnicosChange('area_total', e.target.value)}
              placeholder="Ex: 2000.00"
            />
          </div>

          <div>
            <Label htmlFor="area_construida">Área Construída (m²)</Label>
            <Input
              id="area_construida"
              type="number"
              step="0.01"
              min="0"
              value={dadosTecnicos.area_construida}
              onChange={(e) => onDadosTecnicosChange('area_construida', e.target.value)}
              placeholder="Ex: 1200.00"
            />
          </div>

          <div>
            <Label htmlFor="area_sistema_tratamento">Área Sistema Tratamento (m²)</Label>
            <Input
              id="area_sistema_tratamento"
              type="number"
              step="0.01"
              min="0"
              value={dadosTecnicos.area_sistema_tratamento}
              onChange={(e) => onDadosTecnicosChange('area_sistema_tratamento', e.target.value)}
              placeholder="Ex: 50.00"
            />
          </div>

          <div>
            <Label htmlFor="numero_lotes">Número de Lotes</Label>
            <Input
              id="numero_lotes"
              type="number"
              min="0"
              value={dadosTecnicos.numero_lotes}
              onChange={(e) => onDadosTecnicosChange('numero_lotes', e.target.value)}
              placeholder="Ex: 10"
            />
          </div>

          <div className="col-span-1 md:col-span-2 lg:col-span-3">
            <div className="flex items-start gap-4 rounded-lg border border-green-200 bg-green-50 p-4">
              <ShieldAlert className="h-5 w-5 text-green-700 mt-0.5 shrink-0" />
              <div className="flex-1">
                <Label htmlFor="apa" className="text-sm font-semibold text-green-900 cursor-pointer">
                  APA — Área de Proteção Ambiental
                </Label>
                <p className="text-xs text-green-700 mt-0.5">
                  O empreendimento está localizado ou possui área inserida em Área de Proteção Ambiental (APA)?
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs text-gray-500">{dadosTecnicos.apa ? 'Sim' : 'Não'}</span>
                <Switch
                  id="apa"
                  checked={dadosTecnicos.apa}
                  onCheckedChange={(checked) => onDadosTecnicosChange('apa', checked)}
                />
              </div>
            </div>
            </div>
        </div>
      </CardContent>
    </Card>
  );
}