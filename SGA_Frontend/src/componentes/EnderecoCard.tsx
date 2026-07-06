"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, Navigation, FileText } from "lucide-react";
import { formatarData } from "@/utils/dateUtils";
import { composeAnexoLabel, downloadArquivoFromBackend } from "@/utils/getImageFromS3";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

interface EnderecoCardProps {
  endereco: any | null;
  loadingEndereco: boolean;
  solicitacao?: any;
  mapeamento?: any;
}

export default function EnderecoCard({
  endereco,
  loadingEndereco,
  solicitacao,
  mapeamento
}: EnderecoCardProps) {
  const handleDownloadArquivo = async (anexo: unknown, nomeArquivo: string) => {
    const ok = await downloadArquivoFromBackend(anexo, nomeArquivo, API_BASE);
    if (!ok) {
      window.alert("Não foi possível baixar o arquivo.");
    }
  };

  const getNomeCidade = (cidade: any): string => {
    if (!cidade) return "Não informado";
    return typeof cidade === "string" ? cidade : cidade.nome ?? String(cidade);
  };

  const getNomeEstado = (estado: any): string => {
    if (!estado) return "Não informado";
    return typeof estado === "string" ? estado : estado.nome ?? String(estado);
  };

  const formatarEnderecoCompleto = (endereco: any | null): string => {
    if (!endereco) return "Endereço não informado";

    const partes = [
      `${endereco.logradouro}, ${endereco.numero}`,
      endereco.complemento,
      endereco.bairro,
      `${getNomeCidade(endereco.cidade)} - ${getNomeEstado(endereco.estado)}`,
      endereco.cep
    ].filter(Boolean);

    return partes.join(', ');
  };

  const abrirNoGoogleMaps = () => {
    if (!endereco) return;

    const enderecoFormatado = encodeURIComponent(formatarEnderecoCompleto(endereco));
    window.open(`https://www.google.com/maps/search/?api=1&query=${enderecoFormatado}`, '_blank');
  };

  return (
    <Card className="overflow-hidden shadow-md hover:shadow-lg transition-shadow duration-300">
      <CardHeader className="bg-gradient-to-r  border-b border-blue-200">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 text-white rounded-full shadow-sm">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <CardTitle className="text-lg font-semibold text-gray-900">
              Endereço do Empreendimento
            </CardTitle>
            <CardDescription className="text-sm text-gray-600">
              Localização do projeto relacionado à solicitação
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        {loadingEndereco ? (
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        ) : endereco ? (
          <div className="space-y-6">
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <label className="text-sm font-medium text-gray-500">Endereço Completo</label>
              <p className="mt-1 text-gray-900 font-medium">
                {formatarEnderecoCompleto(endereco)}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3 bg-white rounded-lg border border-gray-100 shadow-sm">
                <label className="text-sm font-medium text-gray-500">Logradouro</label>
                <p className="mt-1 text-gray-900">
                  {endereco.logradouro} {endereco.numero}
                </p>
              </div>

              {endereco.complemento && (
                <div className="p-3 bg-white rounded-lg border border-gray-100 shadow-sm">
                  <label className="text-sm font-medium text-gray-500">Complemento</label>
                  <p className="mt-1 text-gray-900">{endereco.complemento}</p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3 bg-white rounded-lg border border-gray-100 shadow-sm">
                <label className="text-sm font-medium text-gray-500">Bairro</label>
                <p className="mt-1 text-gray-900">{endereco.bairro}</p>
              </div>

              <div className="p-3 bg-white rounded-lg border border-gray-100 shadow-sm">
                <label className="text-sm font-medium text-gray-500">Cidade</label>
                <p className="mt-1 text-gray-900">{getNomeCidade(endereco.cidade)}</p>
              </div>

              <div className="p-3 bg-white rounded-lg border border-gray-100 shadow-sm">
                <label className="text-sm font-medium text-gray-500">Estado</label>
                <p className="mt-1 text-gray-900">{getNomeEstado(endereco.estado)}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3 bg-white rounded-lg border border-gray-100 shadow-sm">
                <label className="text-sm font-medium text-gray-500">CEP</label>
                <p className="mt-1 text-gray-900">{endereco.cep}</p>
              </div>

              <div className="p-3 bg-white rounded-lg border border-gray-100 shadow-sm">
                <label className="text-sm font-medium text-gray-500">Latitude</label>
                <p className="mt-1 text-gray-900">{solicitacao?.coordenadas?.latitude}</p>
              </div>

              <div className="p-3 bg-white rounded-lg border border-gray-100 shadow-sm">
                <label className="text-sm font-medium text-gray-500">Longitude</label>
                <p className="mt-1 text-gray-900">{solicitacao?.coordenadas?.longitude}</p>
              </div>
            </div>

            <div className="p-3 bg-white rounded-lg border border-gray-100 shadow-sm">
              <label className="text-sm font-medium text-gray-500">Arquivos do Mapeamento</label>

              {!mapeamento || mapeamento.length === 0 ? (
                <p className="mt-2 text-sm text-gray-500">Nenhum arquivo anexado.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {mapeamento.map((file: any, index: number) => {
                    const anexo = file?.anexo || {};
                    const name = composeAnexoLabel(anexo, `Arquivo ${index + 1}`);
                    const size = anexo.tamanho ? `${(anexo.tamanho / 1024).toFixed(2)} KB` : null;
                    const modified = anexo.updated_at
                      ? formatarData(anexo.updated_at)
                      : null;

                    return (
                      <li
                        key={anexo.id ?? index}
                        className="flex items-center justify-between gap-3 p-3 bg-gray-50 rounded-md border border-gray-100 hover:shadow-sm transition"
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 mt-0.5 text-blue-600">
                            <FileText className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => void handleDownloadArquivo(anexo, name)}
                              className="text-sm font-medium text-blue-600 hover:underline block truncate text-left"
                              title={name}
                            >
                              {name}
                            </button>
                            <div className="text-xs text-gray-500 mt-0.5 flex flex-wrap gap-2">
                              {size && <span>{size}</span>}
                              {modified && <span>• {modified}</span>}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleDownloadArquivo(anexo, name)}
                            className="text-sm px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition"
                          >
                            Baixar
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="pt-5 border-t border-gray-200 flex justify-end">
              <button
                onClick={abrirNoGoogleMaps}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg shadow-md hover:bg-blue-700 hover:shadow-lg transition-all text-sm font-medium"
              >
                <Navigation className="h-4 w-4" />
                Abrir no Google Maps
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <div className="p-4 inline-flex bg-gray-100 rounded-full mb-4">
              <MapPin className="h-8 w-8 text-gray-400" />
            </div>
            <p className="font-medium text-gray-700">Endereço não informado</p>
            <p className="text-sm mt-1 text-gray-500">
              Nenhum endereço cadastrado para esta solicitação
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

