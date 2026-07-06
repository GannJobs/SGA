"use client";

import { memo, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface EnderecoForm {
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cep: string;
  cidade: string;
  uf: string;
  municipio: string;
}

export interface RequerentePJ {
  cnpj: string;
  nome_fantasia: string;
  tipo_estabelecimento: number;
  comprovante_inscricao_estadual: File | null;
  endereco: EnderecoForm;

}

const Formatadores = {
  cnpj: (value: string) => value
    .replace(/\D/g, '')
    .replace(/(\d{2})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2')
    .replace(/(-\d{2})\d+?$/, '$1')
};

interface FormularioRequerentePJProps {
  requerentePJ: RequerentePJ;
  onRequerentePJChange: (field: string, value: any) => void;
  estadosCidades?: any;
}

export const FormularioRequerentePJ = memo(({ requerentePJ, onRequerentePJChange }: FormularioRequerentePJProps) => {
  const handleFieldChange = useCallback((field: string, value: any) => {
    onRequerentePJChange(field, value);
  }, [onRequerentePJChange]);

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      handleFieldChange('comprovante_inscricao_estadual', file);
    }
  }, [handleFieldChange]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="cnpj">CNPJ *</Label>
          <Input
            id="cnpj"
            value={requerentePJ.cnpj}
            onChange={(e) => handleFieldChange('cnpj', Formatadores.cnpj(e.target.value))}
            placeholder="00.000.000/0000-00"
            maxLength={18}
          />
        </div>
        <div>
          <Label htmlFor="nome_fantasia">Nome Fantasia *</Label>
          <Input
            id="nome_fantasia"
            value={requerentePJ.nome_fantasia}
            onChange={(e) => handleFieldChange('nome_fantasia', e.target.value)}
            placeholder="Nome da empresa"
          />
        </div>
      </div>

      <div>
        <Label className="text-sm font-medium text-gray-700 mb-3 block">
          Tipo de Estabelecimento *
        </Label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { value: 1, label: "Matriz", desc: "Estabelecimento principal da empresa" },
            { value: 2, label: "Filial", desc: "Unidade secundária da empresa" }
          ].map(({ value, label, desc }) => (
            <div
              key={value}
              className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${requerentePJ.tipo_estabelecimento === value
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
                }`}
              onClick={() => handleFieldChange('tipo_estabelecimento', value)}
            >
              <div className="flex items-center gap-3">
                <div className={`w-4 h-4 rounded-full border-2 ${requerentePJ.tipo_estabelecimento === value ? 'border-blue-500 bg-blue-500' : 'border-gray-300'
                  }`} />
                <div>
                  <h3 className="font-semibold text-gray-900">{label}</h3>
                  <p className="text-sm text-gray-600">{desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="text-sm text-gray-500 mt-2">
          * Este campo será enviado como <code>Rtipo</code> para o backend
        </p>
      </div>

      <div>
        <Label htmlFor="comprovante_inscricao_estadual">
          Comprovante de Inscrição Estadual *
        </Label>
        <Input
          id="comprovante_inscricao_estadual"
          type="file"
          onChange={handleFileChange}
          accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
          className="mt-1"
        />
        <p className="text-sm text-gray-500 mt-1">
          Formatos aceitos: PDF, JPG, PNG, DOC (máx. 10MB)
        </p>
        {requerentePJ.comprovante_inscricao_estadual && (
          <p className="text-green-600 text-sm mt-1">
            ✓ Arquivo selecionado: {requerentePJ.comprovante_inscricao_estadual.name}
          </p>
        )}
      </div>
    </div>
  );
});

FormularioRequerentePJ.displayName = 'FormularioRequerentePJ';

