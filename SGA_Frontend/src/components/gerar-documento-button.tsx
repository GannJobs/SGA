"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FileText, Download, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

interface GerarDocumentoButtonProps {
  solicitacaoId: number;
  tipoProcesso: number;
  disabled?: boolean;
  variant?: "default" | "outline" | "secondary" | "ghost" | "destructive" | "link";
  size?: "default" | "sm" | "lg" | "icon";
}

export default function GerarDocumentoButton({
  solicitacaoId,
  tipoProcesso,
  disabled = false,
  variant = "default",
  size = "default",
}: GerarDocumentoButtonProps) {
  const [open, setOpen] = useState(false);
  const [tipoSelecionado, setTipoSelecionado] = useState<string>(tipoProcesso.toString());
  const [gerando, setGerando] = useState(false);

  const handleGerarDocumento = async () => {
    if (!solicitacaoId || !tipoSelecionado) return;

    setGerando(true);
    try {

      const url = `/gerar-documento?id=${solicitacaoId}&type=${tipoSelecionado}`;
      window.open(url, '_blank');
      setOpen(false);
    } catch (error) {
      console.error('Erro ao gerar documento:', error);
    } finally {
      setGerando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant={variant}
          size={size}
          disabled={disabled || !solicitacaoId}
          className="flex items-center gap-2"
        >
          <FileText className="h-4 w-4" />
          Gerar Documento
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Gerar Documento</DialogTitle>
        </DialogHeader>

        <div className="flex text-justify mb-5 mt-5 ml-3 mr-3">
          <p>Você será redirecionado(a) para outra página, confirme abaixo se gostaria realmente de gerar o documento.</p>
        </div>

        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={gerando}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleGerarDocumento}
            disabled={!tipoSelecionado || gerando}
            className="flex items-center gap-2"
          >
            {gerando ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Gerando...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Gerar Documento
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}