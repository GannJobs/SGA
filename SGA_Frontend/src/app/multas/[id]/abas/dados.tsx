"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { FileText, Calendar, User, Building, DollarSign, Scale, Eye, Download, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { MultaService, IMulta } from "@/services/multa/MultaService";
import { toast } from "react-toastify";
import { useLayout } from "@/componentes/ClientLayout";

interface DadosProps {
  multaId: string;
}

export default function Dados({ multaId }: DadosProps) {
  const { userRole } = useLayout();
  const [multa, setMulta] = useState<IMulta | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const multaService = new MultaService();

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await multaService.getMultaById(multaId);
        setMulta(data);
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
        toast.error("Erro ao carregar dados da multa");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [multaId]);

  const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'paga':
        return 'bg-green-100 text-green-800';
      case 'pendente':
        return 'bg-yellow-100 text-yellow-800';
      case 'contestada':
        return 'bg-blue-100 text-blue-800';
      case 'cancelada':
        return 'bg-red-100 text-red-800';
      case 'aguardando pagamento':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };


  const handleVerFiscalizacao = () => {
    if (multa?.fiscalizacao?.id) {
      router.push(`/fiscalizacao/${multa.fiscalizacao.id}`);
    } else {
      toast.error("ID da fiscalização não disponível");
    }
  };


  const handleVerAutoInfracao = () => {
    if (multa?.fiscalizacao?.id) {
      router.push(`/fiscalizacao/${multa.fiscalizacao.id}?aba=auto-infracao`);
    } else {
      toast.error("ID da fiscalização não disponível");
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-200 rounded w-1/4"></div>
            <div className="space-y-2">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            </div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!multa) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-gray-500">Dados não encontrados</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Informações da Multa
          </CardTitle>
          <CardDescription>
            Dados básicos e valores da multa aplicada
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Valor da Multa
              </Label>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-xl font-bold text-gray-900">
                  {formatCurrency(multa.valor)}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Status</Label>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <Badge variant="secondary" className={getStatusColor(multa.status)}>
                  {multa.status}
                </Badge>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <User className="h-4 w-4" />
                Técnico Responsável
              </Label>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-sm font-medium">{multa.tecnico.nome}</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Data de Cobrança
              </Label>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-sm font-medium">
                  {multa.data_cobranca
                    ? multa.data_cobranca
                    : 'Não definida'
                  }
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Data de Vencimento
              </Label>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-sm font-medium">
                  {multa.data_vencimento
                    ? multa.data_vencimento
                    : 'Não definida'
                  }
                </p>
                {multa.data_vencimento && new Date(multa.data_vencimento) < new Date() && multa.status === 'PENDENTE' && (
                  <p className="text-xs text-red-600 font-medium mt-1">⚠️ Multa vencida</p>
                )}
              </div>
            </div>

            {multa.data_vencimento && new Date(multa.data_vencimento) < new Date() && multa.status === 'PENDENTE' && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">Dias em Atraso</Label>
                <div className="p-3 bg-red-50 rounded-lg border border-red-200">
                  <p className="text-sm font-bold text-red-700">
                    {Math.floor((new Date().getTime() - new Date(multa.data_vencimento).getTime()) / (1000 * 60 * 60 * 24))} dias
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building className="h-5 w-5" />
            Informações da Fiscalização
          </CardTitle>
          <CardDescription>
            Dados da fiscalização que originou esta multa
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Entidade</Label>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-sm font-medium">{multa.fiscalizacao.entidade.nome}</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Fiscalizado</Label>
              <div className="p-3 bg-gray-50 rounded-lg border">
                <p className="text-sm font-medium">{multa.fiscalizacao.fiscalizado.nome}</p>
                {multa.fiscalizacao.fiscalizado.cpf && (
                  <p className="text-xs text-gray-500 mt-1">CPF: {multa.fiscalizacao.fiscalizado.cpf}</p>
                )}
                {multa.fiscalizacao.fiscalizado.cnpj && (
                  <p className="text-xs text-gray-500 mt-1">CNPJ: {multa.fiscalizacao.fiscalizado.cnpj}</p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 flex gap-3">
            <Button variant="outline" size="sm" onClick={handleVerFiscalizacao}>
              <Eye className="h-4 w-4 mr-2" />
              Ver Fiscalização
            </Button>

          </div>
        </CardContent>
      </Card>

      {multa.auto_infracao && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Scale className="h-5 w-5" />
              Auto de Infração Relacionado
            </CardTitle>
            <CardDescription>
              Detalhes do auto de infração que originou esta multa
            </CardDescription>
          </CardHeader>

          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Data de Lavratura</Label>
                  <div className="p-2 bg-gray-50 rounded border">
                    <p className="text-sm">
                      {multa.auto_infracao.data_lavratura
                        ? multa.auto_infracao.data_lavratura
                        : 'Não informada'
                      }
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-medium">Valor Base</Label>
                  <div className="p-2 bg-gray-50 rounded border">
                    <p className="text-sm font-medium">
                      {formatCurrency(multa.auto_infracao.valor_multa_base)}
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-medium">Status</Label>
                  <div className="p-2 bg-gray-50 rounded border">
                    <Badge
                      variant="secondary"
                      className={multa.auto_infracao.corrigido
                        ? "bg-green-100 text-green-800"
                        : "bg-yellow-100 text-yellow-800"
                      }
                    >
                      {multa.auto_infracao.corrigido ? 'Corrigido' : 'Pendente'}
                    </Badge>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-medium">Técnico</Label>
                  <div className="p-2 bg-gray-50 rounded border">
                    <p className="text-sm">{multa.auto_infracao.tecnico}</p>
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">Artigos Infraccionados</Label>
                <div className="p-3 bg-gray-50 rounded-lg border mt-1">
                  <div className="text-sm text-gray-700 whitespace-pre-wrap prose prose-sm max-w-none">
                    {multa.auto_infracao.artigos_infraccionados ? (
                      <div dangerouslySetInnerHTML={{ __html: multa.auto_infracao.artigos_infraccionados }} />
                    ) : (
                      <p>Não especificado</p>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">Descrição dos Fatos</Label>
                <div className="p-3 bg-gray-50 rounded-lg border mt-1 min-h-[100px]">
                  <div className="text-sm text-gray-700 whitespace-pre-wrap prose prose-sm max-w-none">
                    {multa.auto_infracao.descricao_fatos ? (
                      <div dangerouslySetInnerHTML={{ __html: multa.auto_infracao.descricao_fatos }} />
                    ) : (
                      <p>Descrição não disponível</p>
                    )}
                  </div>
                </div>
              </div>

              {multa.auto_infracao.valor_multa_base !== multa.valor && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-blue-800">
                    <Scale className="h-4 w-4" />
                    <span className="font-medium">Ajuste de Valor</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 mt-2 text-sm">
                    <div>
                      <span className="text-gray-600">Valor Base:</span>
                      <p className="font-medium">{formatCurrency(multa.auto_infracao.valor_multa_base)}</p>
                    </div>
                    <div>
                      <span className="text-gray-600">Valor Aplicado:</span>
                      <p className="font-medium text-green-600">{formatCurrency(multa.valor)}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <Button variant="outline" size="sm" onClick={handleVerAutoInfracao}>
                  <Eye className="h-4 w-4 mr-2" />
                  Ver Auto Completo
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Scale className="h-5 w-5" />
            Fundamentação Legal
          </CardTitle>
          <CardDescription>
            Base legal para aplicação da multa
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="p-3 bg-gray-50 rounded-lg border min-h-[100px]">
            {multa.fundamentacao_legal ? (
              <div className="text-sm text-gray-700 whitespace-pre-wrap prose prose-sm max-w-none">
                <div dangerouslySetInnerHTML={{ __html: multa.fundamentacao_legal }} />
              </div>
            ) : (
              <div className="text-center text-gray-500 py-4">
                <Scale className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm">Nenhuma fundamentação legal informada</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}