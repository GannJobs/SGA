
"use client";

import {
  Plus,
  Edit,
  Trash2,
  Reply,
  MessageSquare,
  CheckCircle,
  AlertCircle,
  FileText,
  Settings,
  ArrowLeftRight,
  Shield,
  Clock,
  DollarSign
} from "lucide-react";

interface LogIconProps {
  acao: number;
  estagio: number;
  size?: number;
  className?: string;
}

export const LogIcon = ({ acao, estagio, size = 18, className = "" }: LogIconProps) => {

  const acaoIcons = {
    1: <Plus size={size} />,
    2: <Edit size={size} />,
    3: <Trash2 size={size} />,
    4: <Plus size={size} />,
    5: <Reply size={size} />,
    6: <MessageSquare size={size} />,
    7: <CheckCircle size={size} />,
    8: <AlertCircle size={size} />,
  };

  const estagioColors = {
    1: "text-blue-600 bg-blue-100",
    2: "text-green-600 bg-green-100",
    3: "text-red-600 bg-red-100",
    4: "text-purple-600 bg-purple-100",
  };

  const estagioBadges = {
    1: <FileText size={size * 0.7} />,
    2: <Settings size={size * 0.7} />,
    3: <Shield size={size * 0.7} />,
    4: <ArrowLeftRight size={size * 0.7} />,
  };

  return (
    <div className={`relative ${className}`}>
      <div className={`p-2 rounded-lg ${estagioColors[estagio as keyof typeof estagioColors]}`}>
        {acaoIcons[acao as keyof typeof acaoIcons]}
      </div>

      <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 border border-gray-200">
        <div className={`p-1 rounded-full ${estagioColors[estagio as keyof typeof estagioColors]}`}>
          {estagioBadges[estagio as keyof typeof estagioBadges]}
        </div>
      </div>
    </div>
  );
};

export const getAcaoTexto = (acao: number): string => {
  const textos = {
    1: "Criação",
    2: "Edição",
    3: "Deleção",
    4: "Adição",
    5: "Retorno",
    6: "Resposta",
    7: "Finalização",
    8: "Outro",
  };
  return textos[acao as keyof typeof textos] || "Desconhecido";
};

export const getEstagioTexto = (estagio: number): string => {
  const textos = {
    1: "Solicitação",
    2: "Processo",
    3: "Fiscalização",
    4: "Módulo",
  };
  return textos[estagio as keyof typeof textos] || "Desconhecido";
};

export const getEstagioColor = (estagio: number): string => {
  const colors = {
    1: "border-l-blue-500 bg-blue-50",
    2: "border-l-green-500 bg-green-50",
    3: "border-l-red-500 bg-red-50",
    4: "border-l-purple-500 bg-purple-50",
  };
  return colors[estagio as keyof typeof colors] || "border-l-gray-500 bg-gray-50";
};

export const getAcaoColor = (acao: number): string => {
  const colors = {
    1: "border-blue-200",
    2: "border-yellow-200",
    3: "border-red-200",
    4: "border-green-200",
    5: "border-orange-200",
    6: "border-teal-200",
    7: "border-emerald-200",
    8: "border-gray-200",
  };
  return colors[acao as keyof typeof colors] || "border-gray-200";
};