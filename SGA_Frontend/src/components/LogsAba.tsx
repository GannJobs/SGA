
"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  History,
  AlertCircle,
  Clock,
  FileText,
  Edit,
  Trash2,
  Plus,
  ArrowLeft,
  MessageSquare,
  CheckCircle,
  Info,
  Settings,
  Shield,
  Package,
  User
} from "lucide-react";
import { LogsService, ILog, IUsuarioLog } from "@/services/logs/LogsService";

interface LogsAbaProps {
  id: string | number;
  titulo?: string;
  descricao?: string;
}

const getEstagioColor = (estagio: number): string => {
  const colors = {
    1: "bg-blue-50/50",
    2: "bg-green-50/50",
    3: "bg-red-50/50",
    4: "bg-purple-50/50",
  };
  return colors[estagio as keyof typeof colors] || "bg-gray-50/50";
};

const getEstagioBorderColor = (estagio: number): string => {
  const colors = {
    1: "border-blue-500 text-blue-500",
    2: "border-green-500 text-green-500",
    3: "border-gray-900 text-gray-900",
    4: "border-orange-500 text-orange-500",
  };
  return colors[estagio as keyof typeof colors] || "border-gray-500 text-gray-500";
};

const getAcaoIcon = (acao: number) => {
  const icons = {
    1: <FileText className="h-5 w-5 text-blue-600" />,
    2: <Edit className="h-5 w-5 text-yellow-600" />,
    3: <Trash2 className="h-5 w-5 text-red-600" />,
    4: <Plus className="h-5 w-5 text-green-600" />,
    5: <ArrowLeft className="h-5 w-5 text-orange-600" />,
    6: <MessageSquare className="h-5 w-5 text-teal-600" />,
    7: <CheckCircle className="h-5 w-5 text-emerald-600" />,
    8: <Info className="h-5 w-5 text-gray-600" />,
  };
  return icons[acao as keyof typeof icons] || icons[8];
};

const getEstagioIcon = (estagio: number) => {
  const borderColor = getEstagioBorderColor(estagio);
  const icons = {
    1: <FileText className={`h-6 w-6 ${borderColor}`} />,
    2: <Settings className={`h-6 w-6 ${borderColor}`} />,
    3: <Shield className={`h-6 w-6 ${borderColor}`} />,
    4: <Package className={`h-6 w-6 ${borderColor}`} />,
  };
  return icons[estagio as keyof typeof icons] || <FileText className={`h-6 w-6 ${borderColor}`} />;
};

const UserAvatar = ({ usuario }: { usuario: IUsuarioLog }) => {
  const getNomeCompleto = () => {
    const { first_name, last_name } = usuario.usuario_sistema;
    return `${first_name} ${last_name}`.trim();
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-gray-700 font-medium">{getNomeCompleto()}</span>
    </div>
  );
};

const LogItem = ({ log }: { log: ILog }) => {
  const usuario = log.tecnico || log.procurador || log.requerente;

  return (
    <div className={`relative pl-20 pr-6 py-5 ${getEstagioColor(log.estagio)} hover:bg-opacity-80 transition-all`}>
      <div className="absolute left-[38px] top-0 bottom-0 w-0.5 bg-gray-300"></div>

      <div className="absolute left-[31px] top-1/2 transform -translate-y-1/2 z-10">
        <div className="h-4 w-4 rounded-full bg-green-500 border-2 border-white shadow-md relative">
          <div className="absolute inset-1 rounded-full bg-white"></div>
        </div>
      </div>

      <div className="flex items-center gap-4 min-h-[40px]">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-full border-2 bg-white ${getEstagioBorderColor(log.estagio)}`}>
            {getEstagioIcon(log.estagio)}
          </div>

          <div className="p-2 rounded-full bg-gray-50 border border-gray-200">
            {getAcaoIcon(log.acao)}
          </div>
        </div>

        <div className="flex-1 flex items-center justify-between gap-6 ml-2">
          <div className="flex-1 min-w-0">
            <p className="text-gray-800 text-sm leading-relaxed">
              {log.descricao}
            </p>
          </div>

          <div className="flex items-center gap-6">
            {usuario && <UserAvatar usuario={usuario} />}

            <div className="flex items-center gap-2 text-xs text-gray-500 whitespace-nowrap">
              <Clock className="h-3.5 w-3.5" />
              <span className="font-medium">{log.created_at}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const LoadingSkeleton = () => (
  <div className="space-y-1">
    {[...Array(4)].map((_, i) => (
      <div key={i} className="animate-pulse pl-20 pr-6 py-5">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-gray-200 rounded-full"></div>
            <div className="h-8 w-8 bg-gray-200 rounded-full"></div>
          </div>
          <div className="flex-1 flex items-center justify-between gap-6 ml-2">
            <div className="flex-1">
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            </div>
            <div className="flex items-center gap-6">
              <div className="h-7 w-24 bg-gray-200 rounded-full"></div>
              <div className="h-4 w-20 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    ))}
  </div>
);

export default function LogsAba({
  id,
  titulo = "Linha do Tempo",
  descricao = "Histórico completo de todas as atividades realizadas"
}: LogsAbaProps) {
  const [logs, setLogs] = useState<ILog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const logsService = new LogsService();

  const carregarLogs = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const logsData = await logsService.getLogsBySolicitacaoId(id);

      const logsOrdenados = [...logsData].sort((a, b) => {
        const dateA = parseDate(a.created_at);
        const dateB = parseDate(b.created_at);
        return dateB.getTime() - dateA.getTime();
      });
      setLogs(logsOrdenados);
    } catch (err) {
      console.error("Erro ao carregar logs:", err);
      setError("Não foi possível carregar o histórico de atividades.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  const parseDate = (dateStr: string): Date => {
    const [day, month, year] = dateStr.split('/').map(Number);
    return new Date(year, month - 1, day);
  };

  useEffect(() => {
    carregarLogs();
  }, [carregarLogs]);

  return (
    <Card className="border-gray-200 shadow-sm overflow-hidden">
      <CardHeader className="border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white py-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center">
                <History className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold text-gray-900">
                  {titulo}
                </CardTitle>
                <CardDescription className="text-gray-600 text-sm mt-1">
                  {descricao}
                </CardDescription>
              </div>
            </div>
            {!loading && !error && logs.length > 0 && (
              <div className="text-sm text-gray-500 font-medium">
                {logs.length} {logs.length === 1 ? 'registro' : 'registros'}
              </div>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {loading ? (
          <div className="p-6">
            <LoadingSkeleton />
          </div>
        ) : error ? (
          <div className="p-10 text-center">
            <AlertCircle className="h-14 w-14 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600 text-lg mb-6">{error}</p>
            <button
              onClick={carregarLogs}
              className="px-5 py-2.5 text-sm font-medium text-white bg-gray-800 rounded-lg hover:bg-gray-900 transition-colors shadow-sm"
            >
              Tentar novamente
            </button>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-10 text-center">
            <div className="h-16 w-16 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center mx-auto mb-4">
              <History className="h-7 w-7 text-gray-400" />
            </div>
            <p className="text-gray-600 text-lg">Nenhum registro de atividade</p>
            <p className="text-gray-400 text-sm mt-2">
              As atividades aparecerão aqui conforme forem realizadas
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {logs.map((log) => (
              <LogItem key={log.id} log={log} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}