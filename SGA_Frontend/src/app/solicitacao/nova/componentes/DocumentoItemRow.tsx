"use client";

import { memo, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Upload, HelpCircle } from "lucide-react";

interface DocumentoItemRowProps {
  documentoRequerido: {
    item: string;
    descricao?: string;
    Descricao?: string;
    obrigatorio?: boolean;
  };
  handleSelectFile: (file: File, item: string, descricao: string, obrigatorio: boolean) => void;
}

export const DocumentoItemRow = memo(({ documentoRequerido, handleSelectFile }: DocumentoItemRowProps) => {
  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      handleSelectFile(file, documentoRequerido.item, documentoRequerido.Descricao || documentoRequerido.descricao || '', documentoRequerido.obrigatorio || false);
    }
  }, [documentoRequerido, handleSelectFile]);

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 border-b last:border-b-0">
      <div className="mb-2 sm:mb-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm">{documentoRequerido.item}</span>
          {(documentoRequerido.descricao || documentoRequerido.Descricao) && (
            <Tooltip>
              <TooltipTrigger asChild>
                <HelpCircle className="h-4 w-4 text-gray-400 cursor-help hover:text-gray-600 shrink-0" />
              </TooltipTrigger>
              <TooltipContent className="max-w-xs bg-gray-900 text-white">
                <p className="text-sm">{documentoRequerido.descricao || documentoRequerido.Descricao}</p>
              </TooltipContent>
            </Tooltip>
          )}
          {documentoRequerido.obrigatorio && <span className="text-red-500 text-sm font-bold">*</span>}
          <Upload className="h-4 w-4 text-blue-500 shrink-0" />
        </div>
      </div>

      <div className="w-full sm:w-auto">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Input type="file" onChange={handleFileChange} className="text-xs h-9 w-70" />
          </div>
        </div>
      </div>
    </div>
  );
});

DocumentoItemRow.displayName = 'DocumentoItemRow';

