"use client";

import { memo } from "react";
import { Label } from "@/components/ui/label";
import { UserIcon, Building2 } from "lucide-react";
import { toast } from "react-toastify";

interface SelecaoTipoRequerenteProps {
  tipoRequerente: 'pf' | 'pj';
  setTipoRequerente: (tipo: 'pf' | 'pj') => void;
}

export const SelecaoTipoRequerente = memo(({ tipoRequerente, setTipoRequerente }: SelecaoTipoRequerenteProps) => {
  const handleTipoChange = (tipo: 'pf' | 'pj', label: string) => {
    setTipoRequerente(tipo);
    toast.info(`Tipo alterado para ${label}. Dados do ${tipo === 'pf' ? 'PJ' : 'PF'} serão limpos.`);
  };

  return (
    <div>
      <Label className="text-sm font-medium text-gray-700 mb-3 block">
        Tipo de Requerente *
      </Label>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { tipo: 'pf' as const, icon: UserIcon, label: 'Pessoa Física', desc: 'Representando uma pessoa física' },
          { tipo: 'pj' as const, icon: Building2, label: 'Pessoa Jurídica', desc: 'Representando uma empresa' }
        ].map(({ tipo, icon: Icon, label, desc }) => (
          <div
            key={tipo}
            className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${tipoRequerente === tipo
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-200 hover:border-gray-300'
              }`}
            onClick={() => handleTipoChange(tipo, label)}
          >
            <div className="flex items-center gap-3">
              <div className={`w-4 h-4 rounded-full border-2 ${tipoRequerente === tipo ? 'border-blue-500 bg-blue-500' : 'border-gray-300'
                }`} />
              <div className="flex items-center gap-2">
                <Icon className="h-5 w-5 text-gray-600" />
                <div>
                  <h3 className="font-semibold text-gray-900">{label}</h3>
                  <p className="text-sm text-gray-600">{desc}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <p className="text-sm text-gray-500 mt-2">
        Ao alterar o tipo, os dados do tipo anterior serão automaticamente limpos.
      </p>
    </div>
  );
});

SelecaoTipoRequerente.displayName = 'SelecaoTipoRequerente';

