
"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

interface ModalPendenciaProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (justificativa: string, dataLimite: Date) => Promise<void>;
  item: string;
  isLoading?: boolean;
}

export function ModalPendencia({
  isOpen,
  onClose,
  onConfirm,
  item,
  isLoading = false
}: ModalPendenciaProps) {
  const [justificativa, setJustificativa] = useState("");
  const [dataLimite, setDataLimite] = useState<Date | undefined>(undefined);
  const [errors, setErrors] = useState<{ justificativa?: string; dataLimite?: string }>({});

  const validateForm = () => {
    const newErrors: { justificativa?: string; dataLimite?: string } = {};

    if (!justificativa.trim()) {
      newErrors.justificativa = "Justificativa é obrigatória";
    } else if (justificativa.trim().length < 10) {
      newErrors.justificativa = "Justificativa deve ter pelo menos 10 caracteres";
    }

    if (!dataLimite) {
      newErrors.dataLimite = "Data limite é obrigatória";
    } else if (dataLimite < new Date()) {
      newErrors.dataLimite = "Data limite não pode ser no passado";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleConfirm = async () => {
    if (!validateForm() || !dataLimite) return;

    try {
      await onConfirm(justificativa, dataLimite);
      handleClose();
    } catch (error) {

    }
  };

  const handleClose = () => {
    setJustificativa("");
    setDataLimite(undefined);
    setErrors({});
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Gerar Pendência</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div>
            <Label htmlFor="item">Documento</Label>
            <Input
              id="item"
              value={item}
              disabled
              className="mt-1 bg-gray-50"
            />
            <p className="text-sm text-gray-500 mt-1">
              Documento selecionado para geração de pendência
            </p>
          </div>

          <div>
            <Label htmlFor="justificativa">Justificativa *</Label>
            <Textarea
              id="justificativa"
              value={justificativa}
              onChange={(e) => setJustificativa(e.target.value)}
              placeholder="Descreva a justificativa para esta pendência..."
              className={cn("mt-1 min-h-[100px]", errors.justificativa && "border-red-500")}
            />
            {errors.justificativa && (
              <p className="text-red-500 text-sm mt-1">{errors.justificativa}</p>
            )}
          </div>

          <div>
            <Label>Data Limite para Entrega *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal mt-1",
                    !dataLimite && "text-muted-foreground",
                    errors.dataLimite && "border-red-500"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dataLimite ? (
                    format(dataLimite, "PPP", { locale: ptBR })
                  ) : (
                    <span>Selecione uma data</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={dataLimite}
                  onSelect={setDataLimite}
                  initialFocus
                  disabled={(date: Date) => date < new Date()}
                />
              </PopoverContent>
            </Popover>
            {errors.dataLimite && (
              <p className="text-red-500 text-sm mt-1">{errors.dataLimite}</p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Gerando...
              </>
            ) : (
              "Gerar Pendência"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}