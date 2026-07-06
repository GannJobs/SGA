import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useEffect, useState } from "react";
import { LicenciamentoService, ILicenciamento } from "@/services/licenciamento/LicenciamentoService";
import { Badge } from "@/components/ui/badge";
import { PORTE_TEXT } from "@/app/licenciamento/page";

interface SolicitacaoProps {
  licencaId: string;
}

export default function Solicitacao({ licencaId }: SolicitacaoProps) {
  const [licenca, setLicenca] = useState<ILicenciamento | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getStatusStyle = (status: string) => {
    const statusLower = status.toLowerCase();
    if (statusLower.includes('análise') || statusLower.includes('analise')) {
      return 'bg-yellow-100 text-yellow-800';
    } else if (statusLower.includes('deferido')) {
      return 'bg-green-100 text-green-800';
    } else if (statusLower.includes('indeferido')) {
      return 'bg-red-100 text-red-800';
    } else {
      return 'bg-gray-100 text-gray-800';
    }
  };

  const formatStatus = (status: string) => {
    return status.toUpperCase();
  };

  useEffect(() => {
    const fetchLicenca = async () => {
      try {
        setLoading(true);
        setError(null);
        const licenciamentoService = new LicenciamentoService();
        const data = await licenciamentoService.getLicenciamento(licencaId);

        if (data) {
          setLicenca(data);
        } else {
          setError("Não foi possível carregar os dados da licença.");
        }
      } catch (err) {
        setError("Erro ao carregar dados.");
      } finally {
        setLoading(false);
      }
    };

    if (licencaId) {
      fetchLicenca();
    }
  }, [licencaId]);

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="space-y-3">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !licenca) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-red-500">
            {error || "Não foi possível carregar os dados da licença."}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-bold">Resumo do Processo - #{licenca.codigo_interno}</CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        <div className="flex justify-between items-center pb-4 border-b">
          <span className="font-semibold text-gray-500 text-2xl">Status</span>
          <Badge className={`px-3 py-1 text-sm font-semibold ${getStatusStyle(licenca.status)}`}>
            {formatStatus(licenca.status)}
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-4">
          <div className="space-y-2">
            <div>
              <span className="font-medium text-gray-500 block">Potencial Poluidor</span>
              <span className="text-gray-800 font-semibold">{licenca.potencial_poluidor}/6</span>
            </div>
            <div>
              <span className="font-medium text-gray-500 block">Porte</span>
              <span className="text-gray-800">{PORTE_TEXT[licenca.porte] || licenca.porte}</span>
            </div>
            <div>
              <span className="font-medium text-gray-500 block">Área Total</span>
              <span className="text-gray-800">{licenca.area_total} m²</span>
            </div>
          </div>

          <div className="space-y-2">
            <div>
              <span className="font-medium text-gray-500 block">Prazo</span>
              <span className="text-gray-800">
                {new Date(licenca.data_prazo).toLocaleDateString('pt-BR')}
              </span>
            </div>
            <div>
              <span className="font-medium text-gray-500 block">Solicitado em</span>
              <span className="text-gray-800">
                {new Date(licenca.created_at).toLocaleDateString('pt-BR')}
              </span>
            </div>
            <div>
              <span className="font-medium text-gray-500 block">Área Construída</span>
              <span className="text-gray-800">{licenca.area_construida} m²</span>
            </div>
          </div>
        </div>

        <div>
          <span className="font-medium text-gray-500 block mb-1">Atividade</span>
          <p className="text-gray-800">{licenca.atividade}</p>
        </div>

        <div>
          <span className="font-medium text-gray-500 block mb-1">Descrição Detalhada</span>
          <p className="text-gray-800">{licenca.descricao_detalhada}</p>
        </div>
      </CardContent>
    </Card>
  );
}