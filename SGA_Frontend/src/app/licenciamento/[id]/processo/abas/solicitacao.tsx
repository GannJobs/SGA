
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { LicenciamentoService, ILicenciamento, IAtividade } from "@/services/licenciamento/LicenciamentoService";
import EnderecoCard from "@/componentes/EnderecoCard";
import SolicitacoesAssociadas from "@/componentes/SolicitacoesAssociadas";
import { api } from "@/services/Api";
import { formatarData } from "@/utils/dateUtils";
import { Leaf } from "lucide-react";

const PORTE_TEXT: Record<string, string> = {
  "P": "Porte Pequeno",
  "M": "Porte Médio",
  "G": "Porte Grande",
};

const STATUS_COLORS: Record<string, string> = {
  "Em Análise": "bg-yellow-100 text-yellow-800 border-yellow-200",
  "protocolado": "bg-gray-100 text-gray-800 border-gray-200",
  "documentacao_pendente": "bg-orange-100 text-orange-800 border-orange-200",
  "aprovado": "bg-green-100 text-green-800 border-green-200",
  "negado": "bg-red-100 text-red-800 border-red-200",
  "vencido": "bg-red-100 text-red-800 border-red-200",
  "indeferido": "bg-red-100 text-red-800 border-red-200",
  "deferido": "bg-green-100 text-green-800 border-green-200",
};

const IMPACTO_COLORS: Record<string, string> = {
  "C1": "bg-green-100 text-green-800 border-green-200",
  "C2": "bg-green-200 text-green-900 border-green-300",
  "C3": "bg-yellow-200 text-yellow-900 border-yellow-300",
  "C4": "bg-yellow-100 text-yellow-800 border-yellow-200",
  "C5": "bg-orange-200 text-orange-900 border-orange-300",
  "C6": "bg-orange-300 text-orange-900 border-orange-400",
  "C7": "bg-red-100 text-red-800 border-red-200",
};

interface SolicitacaoProps {
  licencaId: string;
  status?: string;
}

export default function Solicitacao({ licencaId, status }: SolicitacaoProps) {
  const [licenca, setLicenca] = useState<ILicenciamento | null>(null);
  const [endereco, setEndereco] = useState<any | null>(null);
  const [mapeamento, setMapeamento] = useState<any>(null);
  const [dadosCompletos, setDadosCompletos] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadingEndereco, setLoadingEndereco] = useState(true);

  useEffect(() => {
    const fetchLicenca = async () => {
      try {
        setLoading(true);
        const service = new LicenciamentoService();

        const response = await api.get<any>(`api/fluxo/licenciamentos/${licencaId}/`);
        const data = response.data.Licenciamento || response.data;
        setLicenca(data);
        setDadosCompletos(response.data);

        if (data) {

          const solicitacao = typeof data.solicitacao === 'object' ? data.solicitacao : null;
          setEndereco(solicitacao?.endereco);
          setMapeamento(response.data.mapeamento);
        }
      } catch (error) {
        console.error("Erro ao carregar licenciamento:", error);
      } finally {
        setLoading(false);
        setLoadingEndereco(false);
      }
    };

    if (licencaId) {
      fetchLicenca();
    }
  }, [licencaId]);

  const getAtividadeNome = () => {
    const atividade = licenca?.atividade?.codigo ?? 'Não informado';
    return atividade || "Atividade sem ID";
  };

  const getAtividadeDetalhes = () => {
    if (!licenca || !licenca.atividade) return null;

    const atividade = licenca.atividade as IAtividade;
    return {
      id: atividade.codigo,
      classe: atividade.classe?.nome || 'Não informado',
      tipologias: atividade.tipologias?.map(t => t.nome).join(', ') || 'Não informado',
      unidade: atividade.unidade || 'Não informado',
      ppg: atividade.ppg || 'Não informado',
      nivel: atividade.nivel || 'Não informado',
      grupo: atividade.grupo?.nome || 'Não informado'
    };
  };

  const atividadeDetalhes = getAtividadeDetalhes();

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

  if (!licenca) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-gray-500">Dados não encontrados</p>
        </CardContent>
      </Card>
    );
  }

  const getRequerenteInfo = () => {
    if (licenca?.requerente?.cnpj) {
      return { tipo: "CNPJ", valor: licenca?.requerente?.cnpj };
    }
    if (licenca?.requerente?.cpf) {
      return { tipo: "CPF", valor: licenca?.requerente?.cpf };
    }
    return { tipo: "Não informado", valor: "Não informado" };
  };

  const requerenteInfo = getRequerenteInfo();

  return (
    <div className="space-y-6">
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">
            #{licenca.codigo_interno}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div className="flex justify-between items-center pb-4 border-b">
            <span className="font-semibold text-gray-500 text-2xl">Status</span>
            <Badge className={`px-3 py-2 text-base font-semibold ${STATUS_COLORS[status ?? licenca.status] || STATUS_COLORS.protocolado}`}>
              {status ?? licenca.status}
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div>
                <span className="font-medium text-gray-500 block">Requerente</span>
                <span className="text-gray-800 font-semibold">
                  {licenca?.requerente?.usuario_sistema?.first_name} {licenca?.requerente?.usuario_sistema?.last_name}
                </span>
              </div>

              <div>
                <span className="font-medium text-gray-500 block">{requerenteInfo.tipo}</span>
                <span className="text-gray-800">{requerenteInfo.valor}</span>
              </div>

              <div>
                <span className="font-medium text-gray-500 block">Contato</span>
                <span className="text-gray-800">
                  {licenca?.requerente?.contato?.telefone} / {licenca?.requerente?.contato?.celular}
                </span>
              </div>

              <div>
                <span className="font-medium text-gray-500 block">Impacto Ambiental</span>
                <Badge className={IMPACTO_COLORS[licenca?.classe] || IMPACTO_COLORS["C1"]}>
                  Classe {licenca.classe}
                </Badge>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <span className="font-medium text-gray-500 block">Porte</span>
                <span className="text-gray-800">{PORTE_TEXT[licenca?.porte] || licenca?.porte}</span>
              </div>

              <div>
                <span className="font-medium text-gray-500 block">Prazo</span>
                <span className="text-gray-800">
                  {formatarData(licenca?.data_prazo)}
                </span>
              </div>

              <div>
                <span className="font-medium text-gray-500 block">Solicitado em</span>
                <span className="text-gray-800">
                  {formatarData(licenca?.created_at)}
                </span>
              </div>

              <div>
                <span className="font-medium text-gray-500 block">Áreas</span>
                <div className="text-gray-800 space-y-1">
                  <div>Total: {licenca?.area_total} m²</div>
                  <div>Construída: {licenca?.area_construida} m²</div>
                  <div>Ampliada: {licenca?.area_ampliada} m²</div>
                  {licenca?.numero_lotes > 0 && <div>Lotes: {licenca?.numero_lotes}</div>}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <span className="font-medium text-gray-500 block mb-2">Atividade</span>
              <p className="text-gray-800 text-lg font-semibold">{getAtividadeNome()}</p>
            </div>

            {atividadeDetalhes && (
              <div className="bg-gray-50 p-4 rounded-lg border">
                <h4 className="font-medium text-gray-700 mb-3">Detalhes da Atividade</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gray-500">Classe:</span>
                    <p className="text-gray-800">{atividadeDetalhes.classe}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-500">Tipologias:</span>
                    <p className="text-gray-800">{atividadeDetalhes.tipologias}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-500">Unidade:</span>
                    <p className="text-gray-800">{atividadeDetalhes.unidade}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-500">PPG:</span>
                    <p className="text-gray-800">{atividadeDetalhes.ppg}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-500">Nível:</span>
                    <p className="text-gray-800">{atividadeDetalhes.nivel}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-500">Grupo:</span>
                    <p className="text-gray-800">{atividadeDetalhes.grupo}</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-500">Tipo de Licenciamento</span>
                    <p className="text-gray-800">{licenca?.tipo_nome || 'Não informado'}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div>
            <span className="font-medium text-gray-500 block mb-2">Descrição Detalhada</span>
            <div className="text-gray-800 bg-gray-50 p-4 rounded-lg border">
              <div
                className="tiptap-content"
                dangerouslySetInnerHTML={{ __html: licenca?.descricao_detalhada || "Nenhuma descrição informada." }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {dadosCompletos?.relacionamento && (
        <SolicitacoesAssociadas relacionamento={dadosCompletos.relacionamento} />
      )}

      {(() => {
        const apa = licenca?.solicitacao?.apa;
        if (apa === undefined || apa === null) return null;
        return (
          <div className={`flex items-start gap-3 rounded-lg border p-3 ${apa ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50'}`}>
            <Leaf className={`h-4 w-4 mt-0.5 shrink-0 ${apa ? 'text-green-700' : 'text-gray-400'}`} />
            <div>
              <p className="text-sm font-medium text-gray-700">APA — Área de Proteção Ambiental</p>
              <p className={`text-sm mt-0.5 font-semibold ${apa ? 'text-green-700' : 'text-gray-500'}`}>
                {apa ? 'Sim — O empreendimento está inserido em APA' : 'Não — O empreendimento não está em APA'}
              </p>
            </div>
          </div>
        );
      })()}

      <EnderecoCard
        endereco={endereco}
        loadingEndereco={loadingEndereco}
        solicitacao={typeof licenca?.solicitacao === 'object' ? licenca.solicitacao : null}
        mapeamento={mapeamento}
      />
    </div>
  );
}