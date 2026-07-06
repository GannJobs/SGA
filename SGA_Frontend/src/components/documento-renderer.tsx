"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Building, User } from "lucide-react";
import { DocumentoData } from "@/services/documento-service";
import { previewUrlFromAnexo } from "@/utils/getImageFromS3";
import { useEffect, useState } from "react";

interface DocumentoRendererProps {
  data: DocumentoData;
}

const ImagemComFallback = ({
  src,
  alt,
  className,
  fallback = null,
  onLoad,
  onError
}: {
  src?: string;
  alt: string;
  className: string;
  fallback?: React.ReactNode;
  onLoad?: () => void;
  onError?: () => void;
}) => {
  const [error, setError] = useState(false);

  if (!src || error) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => {
        setError(true);
        onError?.();
      }}
      onLoad={onLoad}
      loading="lazy"
    />
  );
};

export default function DocumentoRenderer({ data }: DocumentoRendererProps) {
  const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
  const getTipoColor = (tipo: string) => {
    switch (tipo) {
      case 'LICENÇA': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getTipoLabel = (tipo: string, tipoLicenciamentoNome?: string) => {
    return `LICENÇA AMBIENTAL - ${tipoLicenciamentoNome}`;
  };

  const [marcaDaguaCarregada, setMarcaDaguaCarregada] = useState(false);
  const [marcaDaguaUrl, setMarcaDaguaUrl] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [assinaturaUrl, setAssinaturaUrl] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    const blobsCriados: string[] = [];

    const resolveMedia = async (value: unknown): Promise<string | null> => {
      const url = await previewUrlFromAnexo(value, API_BASE);
      if (url?.startsWith("blob:")) blobsCriados.push(url);
      return url;
    };

    (async () => {
      const [marca, logo, assinatura] = await Promise.all([
        resolveMedia(data.entidade.imagem),
        resolveMedia(data.entidade.logo),
        resolveMedia(data.secretario.assinatura),
      ]);

      if (!ativo) {
        blobsCriados.forEach((u) => URL.revokeObjectURL(u));
        return;
      }

      setMarcaDaguaUrl(marca);
      setLogoUrl(logo);
      setAssinaturaUrl(assinatura);
    })();

    return () => {
      ativo = false;
      blobsCriados.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [data.entidade.imagem, data.entidade.logo, data.secretario.assinatura, API_BASE]);

  const anoProcesso = data.processo?.split('/')?.pop();

  const identificacaoLabel = data.cpf ? 'CPF' : data.cnpj ? 'CNPJ' : 'CPF/CNPJ';
  const identificacaoValor = data.cpf || data.cnpj || data.cpfCnpj || '';

  const formatTexto = (texto: string) => {
    if (!texto) return "";
    return texto.replace(/\*\*(.+?)\*\*/g, '<strong>$1<\/strong>');
  };

  return (
    <div className="relative min-h-auto bg-white px-6 py-6 print:p-0 box-border overflow-hidden">
      <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-[-1] print:absolute print:z-0">
        <ImagemComFallback
          src={marcaDaguaUrl || undefined}
          alt="Marca d'água"
          className={`
            max-w-[75%] max-h-[75%] object-contain
            transition-opacity duration-300
            ${marcaDaguaCarregada ? 'opacity-[0.03]' : 'opacity-0'}
            print:opacity-[0.03]
            print:max-w-[70%] print:max-h-[70%]
          `}
          onLoad={() => setMarcaDaguaCarregada(true)}
          onError={() => setMarcaDaguaCarregada(false)}
          fallback={
            <div className="text-gray-200 text-6xl font-bold opacity-10 select-none">
              {data.entidade.nome.split(' ')[0]}
            </div>
          }
        />
      </div>

      <div className="relative z-10">
        <div className="border-b-2 border-gray-900 pb-4 mb-6 print:border-b print:pb-2 print:mb-4 bg-transparent">
          <div className="flex items-center gap-4">
            <ImagemComFallback
              src={logoUrl || undefined}
              alt={`Logo ${data.entidade.nome}`}
              className="w-20 h-20 object-contain print:w-24 print:h-24 bg-white p-1 rounded-lg border border-gray-300"
              fallback={
                <div className="w-20 h-20 bg-gray-100 border border-gray-300 rounded-lg flex items-center justify-center print:w-24 print:h-24">
                  <Building className="h-10 w-10 text-gray-600" />
                </div>
              }
            />

            <div className="flex-1 bg-transparent">
              <h1 className="text-2xl font-bold text-gray-900 uppercase print:text-3xl bg-transparent">
                {data.entidade.nome}
              </h1>
              <p className="text-lg font-semibold text-gray-700 print:text-xl bg-transparent">
                {data.secretaria.nome} - {data.secretaria.sigla}
              </p>
              {data.entidade.descricao && (
                <p className="text-sm text-gray-600 italic mt-1 print:text-xs bg-transparent">
                  {data.entidade.descricao}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mb-6 print:mb-4 bg-transparent p-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-4">
            <div className={`text-lg px-4 py-2 border-2 rounded-md font-bold ${getTipoColor(data.tipo)} print:text-base print:px-3 print:py-1 bg-opacity-90`}>
              {getTipoLabel(data.tipo, data.tipoLicenciamentoNome)}
            </div>
            <div className="text-right bg-transparent">
              <p className="text-2xl font-bold text-gray-900 print:text-3xl">Nº {data.numero}</p>
            </div>
          </div>
        </div>

        <Card className="mb-6 print:mb-4 print:shadow-none print:border border-gray-900 bg-white bg-opacity-95">
          <CardContent>
            <div className="space-y-3">
              <p><strong>Número do Processo Interno:</strong> {data.secretaria.sigla} - {'LIC'} {data.processo}</p>
              {data.numero_ato && (
                <p><strong>Ato do Decreto:</strong> {data.numero_ato}{anoProcesso ? `/${anoProcesso}` : ''}</p>
              )}
              {data.parecerTecnico && (
                <p><strong>Nº Parecer Técnico:</strong> {data.parecerTecnico}</p>
              )}
              <p><strong>Razão Social / Nome:</strong> {data.requerente}</p>
              <p><strong>{identificacaoLabel}:</strong> {identificacaoValor}</p>
              <p><strong>Endereço:</strong> {data.endereco}</p>
              {data.coordenadas && (
                <p><strong>Coordenadas Geográficas (SIRGAS 2000):</strong> {data.coordenadas}</p>
              )}
              {data.categoriaAtividade && (
                <p><strong>Categoria da Atividade - CEPRAM:</strong> {data.categoriaAtividade}</p>
              )}
              {data.atividadeLicenciada && (
                <p><strong>Atividade Licenciada:</strong> {data.atividadeLicenciada}</p>
              )}
              {data.areaTerreno && (
                <p><strong>Área Total do Terreno:</strong> {data.areaTerreno}</p>
              )}
              {data.validade && (
                <p><strong>Validade:</strong> {data.validade}</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="mb-2 print:mb-1 print:shadow-none print:border border-gray-900 bg-white bg-opacity-95">
          <CardContent>
            <div className="prose max-w-none">
              <p
                className="text-justify leading-relaxed mb-1 print:mb-1"
                dangerouslySetInnerHTML={{ __html: formatTexto(data.textoPadrao) }}
              />
            </div>
          </CardContent>
        </Card>

        {(data.condicionantes && data.condicionantes.length > 0) && (
          <Card className="mb-6 print:mb-3 print:shadow-none print:border border-gray-900 bg-white bg-opacity-95">
            <CardContent className="pt-2 pb-3 print:pt-2 print:pb-3">
              <h3 className="text-lg font-bold mb-1 border-b border-gray-300 pb-1">Artigo 01 - Condicionantes:</h3>
              <ol className="list-decimal list-inside space-y-2">
                {data.condicionantes.map((condicionante, index) => (
                  <li key={index} className="text-justify">
                    {condicionante}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        )}

        <Card className="mb-6 print:mb-4 print:shadow-none print:border border-gray-900 bg-white bg-opacity-95">
          <CardContent>
            <div className="prose max-w-none">
              <p
                className="text-justify leading-relaxed"
                dangerouslySetInnerHTML={{ __html: formatTexto(data.textoFinal).replace(/\n/g, '<br \/>') }}
              />
            </div>
          </CardContent>
        </Card>

        <div className="border-t-2 border-gray-900 pt-6 mt-8 print:border-t print:pt-4 print:mt-6 bg-transparent">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
            <div>
              <p className="text-sm text-gray-600 bg-gray-50 px-3 py-1 rounded inline-block print:bg-transparent">
                <strong>Documento gerado em:</strong> {data.dataDecisao}
              </p>
            </div>

            <div className="text-center w-full md:w-auto">
              <div className="flex flex-col items-center justify-center min-h-[120px] w-64 mx-auto">
                {assinaturaUrl ? (
                  <div className="mb-3 flex justify-center">
                    <ImagemComFallback
                      src={assinaturaUrl}
                      alt={`Assinatura ${data.secretario.nome}`}
                      className="max-h-[60px] object-contain"
                      fallback={
                        <div className="h-[60px] flex items-center justify-center text-gray-400">
                          <User className="h-8 w-8" />
                          <span className="ml-2">Assinatura</span>
                        </div>
                      }
                    />
                  </div>
                ) : (
                  <div className="border-b border-gray-900 w-48 mb-4"></div>
                )}

                <div className="text-center">
                  <p className="font-semibold text-sm">{data.secretario.nome}</p>
                  <p className="text-xs text-gray-600">{data.secretario.cargo}</p>
                  {data.numero_ato && (
                    <p className="text-sm text-gray-700">
                      Ato do Decreto: {data.numero_ato}{anoProcesso ? `/${anoProcesso}` : ''}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}