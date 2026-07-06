"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Info, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";

export type ConfirmModalType = "confirm" | "warning" | "info" | "success" | "error";

export interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: () => void | Promise<void>;
  title?: string;
  message: string;
  type?: ConfirmModalType;
  confirmText?: string;
  cancelText?: string;
  showCancel?: boolean;
  isLoading?: boolean;
  variant?: "default" | "destructive";
  inputTextarea?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  inputTextareaValue?: string;
  inputTextareaActivate?: boolean;
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  type = "confirm",
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  showCancel = true,
  isLoading = false,
  variant = "default",
  inputTextarea,
  inputTextareaValue,
  inputTextareaActivate = false,
}: ConfirmModalProps) {
  const [textareaError, setTextareaError] = useState("");

  const handleConfirm = async () => {
    if (inputTextareaActivate && !inputTextareaValue?.trim()) {
      setTextareaError("A justificativa é obrigatória.");
      return;
    }

    setTextareaError("");
    if (onConfirm) {
      await onConfirm();
    }
    onClose();
  };

  const getTypeConfig = () => {
    switch (type) {
      case "warning":
        return {
          icon: AlertTriangle,
          iconColor: "text-yellow-600",
          iconBg: "bg-yellow-100",
          defaultTitle: "Atenção",
        };
      case "info":
        return {
          icon: Info,
          iconColor: "text-blue-600",
          iconBg: "bg-blue-100",
          defaultTitle: "Informação",
        };
      case "success":
        return {
          icon: CheckCircle,
          iconColor: "text-green-600",
          iconBg: "bg-green-100",
          defaultTitle: "Sucesso",
        };
      case "error":
        return {
          icon: XCircle,
          iconColor: "text-red-600",
          iconBg: "bg-red-100",
          defaultTitle: "Erro",
        };
      default:
        return {
          icon: AlertTriangle,
          iconColor: "text-blue-600",
          iconBg: "bg-blue-100",
          defaultTitle: "Confirmação",
        };
    }
  };

  const typeConfig = getTypeConfig();
  const Icon = typeConfig.icon;
  const displayTitle = title || typeConfig.defaultTitle;

  const isAlertOnly = (type === "info" || type === "success" || type === "error") && !onConfirm;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <div className="flex items-start gap-4">
            <div className={cn(
              "flex items-center justify-center rounded-full p-2",
              typeConfig.iconBg
            )}>
              <Icon className={cn("h-5 w-5", typeConfig.iconColor)} />
            </div>
            <div className="flex-1">
              <DialogTitle>{displayTitle}</DialogTitle>
              <DialogDescription className="mt-2 text-base text-gray-700">
                {message}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        {inputTextareaActivate && (
          <div className="mt-4">
            <Textarea
              placeholder="Digite a justificativa de indeferimento"
              value={inputTextareaValue ?? ""}
              onChange={(e) => {
                if (textareaError) {
                  setTextareaError("");
                }
                if (inputTextarea) {
                  inputTextarea(e);
                }
              }}
            />
            {textareaError && (
              <p className="text-red-500 text-sm mt-1">{textareaError}</p>
            )}
          </div>
        )}
        <DialogFooter className="gap-4">
          {showCancel && !isAlertOnly && (
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
            >
              {cancelText}
            </Button>
          )}
          {onConfirm && (
            <Button
              variant={variant === "destructive" ? "destructive" : "default"}
              onClick={handleConfirm}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Carregando...
                </>
              ) : (
                confirmText
              )}
            </Button>
          )}
          {isAlertOnly && (
            <Button
              variant="default"
              onClick={onClose}
            >
              OK
            </Button>
          )}
        </DialogFooter>

      </DialogContent>
    </Dialog>
  );
}
