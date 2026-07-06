"use client";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Printer, ChevronDown, FileText, PackageSearch, Bell, Hammer, Megaphone } from "lucide-react";
import { TipoDocumentoFiscalizacao } from "@/services/fiscalizacao/documentoFiscalizacaoService";

interface ExportarDocumentosFiscalizacaoProps {
  fiscalizacaoId: string;
}

const opcoes: Array<{
  tipo: TipoDocumentoFiscalizacao;
  label: string;
  icon: React.ReactNode;
}> = [
  {
    tipo: "fiscalizacao",
    label: "Relatório de Fiscalização",
    icon: <FileText className="h-4 w-4" />
  },
  {
    tipo: "auto-infracao",
    label: "Auto de Infração",
    icon: <Hammer className="h-4 w-4" />
  },
  {
    tipo: "auto-interdicao",
    label: "Auto de Interdição / Embargo",
    icon: <PackageSearch className="h-4 w-4" />
  },
  {
    tipo: "termo-notificacao",
    label: "Termo de Notificação",
    icon: <Bell className="h-4 w-4" />
  },
  {
    tipo: "termo-advertencia",
    label: "Termo de Advertência",
    icon: <Megaphone className="h-4 w-4" />
  },
  {
    tipo: "termo-apreensao",
    label: "Termo de Apreensão",
    icon: <FileText className="h-4 w-4" />
  }
];

export default function ExportarDocumentosFiscalizacao({ fiscalizacaoId }: ExportarDocumentosFiscalizacaoProps) {
  const abrirDocumento = (tipo: TipoDocumentoFiscalizacao) => {
    const url = `/fiscalizacao/documento?id=${fiscalizacaoId}&type=${tipo}`;
    window.open(url, "_blank");
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="flex items-center gap-2">
          <Printer className="h-4 w-4" />
          Exportar documentos
          <ChevronDown className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent side="bottom" align="end" className="w-65 p-3">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-gray-900">Escolha o documento que deseja exportar</p>
          <p className="text-xs text-gray-500">A exportação abre uma nova aba e gera a versão para impressão/PDF.</p>
          <div className="space-y-2 pt-2">
            {opcoes.map((opcao) => (
              <Button
                key={opcao.tipo}
                variant="ghost"
                className="w-full justify-start h-auto p-3 text-left"
                onClick={() => abrirDocumento(opcao.tipo)}
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-gray-600">{opcao.icon}</span>
                  <div>
                    <p className="font-medium text-gray-900">{opcao.label}</p>
                  </div>
                </div>
              </Button>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}