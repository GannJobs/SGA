"use client";

import { memo, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EnderecoRequerenteFormulario } from "./EnderecoRequerenteFormulario";

interface ContatoForm {
  telefone: string;
  celular: string;
}

interface EnderecoForm {
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cep: string;
  cidade: string;
  municipio: string;
  uf: string;
}

export interface RequerentePF {
  nome_fantasia: string;
  cpf: string;
  data_nascimento: string;
  contato: ContatoForm;
  endereco: EnderecoForm;
}

const Formatadores = {
  cpf: (value: string) => value
    .replace(/\D/g, '')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})/, '$1-$2')
    .replace(/(-\d{2})\d+?$/, '$1'),

  telefone: (value: string) => value
    .replace(/\D/g, '')
    .replace(/(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{4})(\d)/, '$1-$2')
    .replace(/(-\d{4})\d+?$/, '$1'),

  celular: (value: string) => value
    .replace(/\D/g, '')
    .replace(/(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2')
    .replace(/(-\d{4})\d+?$/, '$1')
};

interface FormularioRequerentePFProps {
  requerentePF: RequerentePF;
  onRequerentePFChange: (field: string, value: any) => void;
}

export const FormularioRequerentePF = memo(({ requerentePF, onRequerentePFChange }: FormularioRequerentePFProps) => {
  const handleFieldChange = useCallback((field: string, value: string) => {
    onRequerentePFChange(field, value);
  }, [onRequerentePFChange]);

  const handleContatoChange = useCallback((field: string, value: string) => {
    onRequerentePFChange('contato', { ...requerentePF.contato, [field]: value });
  }, [onRequerentePFChange, requerentePF.contato]);

  const handleEnderecoChange = useCallback((field: string, value: string) => {

    onRequerentePFChange('endereco', (prevEndereco: any) => ({
      ...prevEndereco,
      [field]: value
    }));
  }, [onRequerentePFChange]);

  const isCampoValido = (valor: string) => {
    return valor && valor.trim() !== '';
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="nome_fantasia" className="flex items-center gap-1">
            Nome Completo *
            {!isCampoValido(requerentePF.nome_fantasia) && <span className="text-red-500">●</span>}
          </Label>
          <Input
            id="nome_fantasia"
            value={requerentePF.nome_fantasia}
            onChange={(e) => handleFieldChange('nome_fantasia', e.target.value)}
            placeholder="Nome Completo"
            className={!isCampoValido(requerentePF.nome_fantasia) ? 'border-red-300' : ''}
          />
        </div>
        <div>
          <Label htmlFor="cpf" className="flex items-center gap-1">
            CPF *
            {requerentePF.cpf.length !== 14 && <span className="text-red-500">●</span>}
          </Label>
          <Input
            id="cpf"
            value={requerentePF.cpf}
            onChange={(e) => handleFieldChange('cpf', Formatadores.cpf(e.target.value))}
            placeholder="000.000.000-00"
            maxLength={14}
            className={requerentePF.cpf.length !== 14 ? 'border-red-300' : ''}
          />
        </div>
        <div>
          <Label htmlFor="data_nascimento" className="flex items-center gap-1">
            Data de Nascimento *
            {!isCampoValido(requerentePF.data_nascimento) && <span className="text-red-500">●</span>}
          </Label>
          <Input
            id="data_nascimento"
            type="date"
            value={requerentePF.data_nascimento}
            onChange={(e) => handleFieldChange('data_nascimento', e.target.value)}
            className={!isCampoValido(requerentePF.data_nascimento) ? 'border-red-300' : ''}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="telefone" className="flex items-center gap-1">
            Telefone *
            {requerentePF.contato.telefone.length < 14 && <span className="text-red-500">●</span>}
          </Label>
          <Input
            id="telefone"
            value={requerentePF.contato.telefone}
            onChange={(e) => handleContatoChange('telefone', Formatadores.telefone(e.target.value))}
            placeholder="(00) 0000-0000"
            maxLength={15}
            className={requerentePF.contato.telefone.length < 14 ? 'border-red-300' : ''}
          />
        </div>
        <div>
          <Label htmlFor="celular" className="flex items-center gap-1">
            Celular *
            {requerentePF.contato.celular.length < 15 && <span className="text-red-500">●</span>}
          </Label>
          <Input
            id="celular"
            value={requerentePF.contato.celular}
            onChange={(e) => handleContatoChange('celular', Formatadores.celular(e.target.value))}
            placeholder="(00) 00000-0000"
            maxLength={16}
            className={requerentePF.contato.celular.length < 15 ? 'border-red-300' : ''}
          />
        </div>
      </div>

      <EnderecoRequerenteFormulario
        endereco={requerentePF.endereco}
        onEnderecoChange={handleEnderecoChange}
      />
    </div>
  );
});

FormularioRequerentePF.displayName = 'FormularioRequerentePF';

