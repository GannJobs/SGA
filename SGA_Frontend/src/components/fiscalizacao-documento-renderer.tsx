"use client";

import { Building2, User } from "lucide-react";
import { DocumentoFiscalizacaoExportData } from "@/services/fiscalizacao/documentoFiscalizacaoService";
import { previewUrlFromAnexo } from "@/utils/getImageFromS3";
import { useEffect, useState } from "react";

interface DocumentoFiscalizacaoRendererProps {
  data: DocumentoFiscalizacaoExportData;
}

const ImagemComFallback = ({
  src,
  alt,
  className,
  fallback,
  onLoad,
  onError,
}: {
  src?: string | null;
  alt: string;
  className?: string;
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
      onLoad={onLoad}
      onError={() => {
        setError(true);
        onError?.();
      }}
      loading="lazy"
    />
  );
};

export default function DocumentoFiscalizacaoRenderer({ data }: DocumentoFiscalizacaoRendererProps) {
  const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [marcaDaguaUrl, setMarcaDaguaUrl] = useState<string | null>(null);
  const [marcaDaguaCarregada, setMarcaDaguaCarregada] = useState(false);
  const [assinaturaUrls, setAssinaturaUrls] = useState<(string | null)[]>([]);

  useEffect(() => {
    let ativo = true;
    const blobsCriados: string[] = [];

    const resolverMedia = async (value: unknown): Promise<string | null> => {
      const url = await previewUrlFromAnexo(value, API_BASE);
      if (url?.startsWith("blob:")) blobsCriados.push(url);
      return url;
    };

    (async () => {
      const [marca, logo, assinaturas] = await Promise.all([
        resolverMedia((data as any).entidadeImagem),
        resolverMedia((data as any).entidadeLogo || (data as any).entidadeImagem),
        Promise.all((data.assinaturas || []).map((ass) => resolverMedia((ass as any).assinatura))),
      ]);

      if (!ativo) {
        blobsCriados.forEach((url) => URL.revokeObjectURL(url));
        return;
      }

      setMarcaDaguaUrl(marca);
      setMarcaDaguaCarregada(!!marca);
      setLogoUrl(logo);
      setAssinaturaUrls(assinaturas);
    })();

    return () => {
      ativo = false;
      blobsCriados.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [API_BASE, data.assinaturas, (data as any).entidadeImagem, (data as any).entidadeLogo]);

  return (
    <div className="bg-white text-black font-sans mx-auto max-w-[21cm] p-8 shadow-xl print:shadow-none print:max-w-none print:w-[210mm] print:px-[2.5cm] print:m-0 box-border relative">
      <style jsx global>{`
        @page {
          margin-top: 1.8cm;
          margin-bottom: 1.8cm;
        }
      `}</style>

      <div className="fixed inset-0 pointer-events-none flex items-center justify-center z-10 print:fixed print:inset-0 print:z-10">
        {marcaDaguaUrl ? (
          <div
            aria-hidden
            style={{
              backgroundImage: `url(${marcaDaguaUrl})`,
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
              backgroundSize: "contain",
              opacity: marcaDaguaCarregada ? 0.2 : 0,
              mixBlendMode: "multiply",
            }}
            className="w-[42%] h-[42%] transition-opacity duration-300 print:w-[45%] print:h-[45%]"
          />
        ) : (
          <div className="text-gray-400 text-6xl font-bold opacity-15 select-none transform -rotate-12">
            {String(data.entidade || "").split(" ")[0]}
          </div>
        )}
      </div>

      <div className="border-b-2 border-black pb-4 mb-6 flex items-center justify-between gap-4 w-full relative z-20">
        <div className="w-24 h-24 border-2 border-black rounded flex items-center justify-center bg-gray-50 shrink-0">
          <ImagemComFallback
            src={logoUrl || undefined}
            alt={`Logo ${data.entidade}`}
            className="max-w-full max-h-full object-contain"
            fallback={<Building2 className="h-10 w-10 text-gray-700" />}
          />
        </div>

        <div className="flex-1 min-w-0 text-center flex flex-col justify-center">
          <h1 className="text-xl font-bold uppercase tracking-wide break-words">{data.entidade}</h1>
          <p className="text-sm font-semibold mt-1 break-words">Sistema de Gestão Ambiental</p>
          <p className="text-xs mt-1 break-words">Documento gerado para fiscalização ambiental</p>
        </div>

        {data.numero ? (
          <div className="w-28 shrink-0 text-right flex flex-col justify-center">
            <span className="text-[10px] font-bold block uppercase text-gray-600">Nº Doc / Ano</span>
            <span className="text-xl font-bold break-words leading-tight mt-1">{data.numero}</span>
          </div>
        ) : (
          <div className="w-28 shrink-0"></div>
        )}
      </div>

      <div className="mb-4 w-full relative z-20">
        <h2 className="text-2xl font-bold uppercase underline underline-offset-4 break-words">{data.titulo}</h2>
        {data.subtitulo && <p className="text-sm font-bold mt-2 break-words">{data.subtitulo}</p>}
      </div>

      <div className="mb-6 w-full bg-white/85 border-2 border-black flex flex-col gap-0 relative z-20 overflow-hidden print:bg-white/85 print:gap-0">
        <div className="bg-gray-200/85 px-2 py-1 w-full border-b border-black relative z-20">
          <span className="text-xs font-bold uppercase tracking-wider">DADOS PRINCIPAIS</span>
        </div>
        <div className="grid grid-cols-2 gap-0 bg-white/85 w-full relative z-20 print:bg-white/85 print:gap-0">
          {data.campos.map((campo, idx) => (
            <div
              key={`${campo.label}-${idx}`}
              className={`bg-white/85 p-2 flex flex-col justify-center border border-black ${campo.fullWidth ? "col-span-2" : campo.compacto ? "col-span-1" : campo.destaque ? "col-span-2" : "col-span-1"} ${campo.destaque ? "bg-gray-50/85" : ""}`}
            >
              <span className="text-[10px] font-bold uppercase text-gray-700">{campo.label}</span>
              <span className="text-sm font-semibold break-words whitespace-normal">{campo.value}</span>
            </div>
          ))}
        </div>
      </div>

      {data.secoes.map((secao, idx) => (
        <div key={idx} className="mb-6 w-full bg-white/85 border-2 border-black flex flex-col gap-0 relative z-20 overflow-hidden print:bg-white/85 print:gap-0">
          <div className="bg-gray-200/85 px-2 py-1 w-full border-b border-black relative z-20">
            <span className="text-xs font-bold uppercase tracking-wider">{secao.titulo}</span>
          </div>
          <div className="bg-white/85 p-3 w-full relative z-20">
            {secao.html && (
              <div
                className="prose max-w-none text-justify text-sm leading-snug break-words [&_*]:max-w-full [&_*]:break-words"
                dangerouslySetInnerHTML={{ __html: secao.html }}
              />
            )}

            {secao.itens && secao.itens.length > 0 && (
              <table className="fiscalizacao-table w-full text-sm border-collapse border border-black mt-2 table-fixed">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-black p-1 text-left w-[20%]">Item</th>
                    <th className="border border-black p-1 text-center w-[15%]">Qtd.</th>
                    <th className="border border-black p-1 text-left w-[65%]">Descrição</th>
                  </tr>
                </thead>
                <tbody>
                  {secao.itens.map((item, index) => (
                    <tr key={index}>
                      <td className="border border-black p-1 break-words">{item.item}</td>
                      <td className="border border-black p-1 text-center">{item.quantidade}</td>
                      <td className="border border-black p-1 break-words">{item.descricao || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ))}

      {data.avisoLegal && (
        <div className="mb-8 border-2 border-black p-3 bg-gray-50 w-full overflow-hidden relative z-20">
          <p className="text-xs font-bold text-justify uppercase break-words">{data.avisoLegal}</p>
        </div>
      )}

      {data.assinaturas && data.assinaturas.length > 0 && (
        <div className="mt-8 w-full relative z-20">
          <h3 className="text-xs font-bold uppercase mb-12 text-center">Assinaturas e Declarações</h3>
          <div className={`grid gap-x-8 gap-y-12 ${data.assinaturas.length > 1 ? 'grid-cols-2' : 'grid-cols-1 max-w-md mx-auto'} w-full`}>
            {data.assinaturas.map((ass, idx) => (
              <div key={idx} className="text-center flex flex-col justify-end w-full">
                {ass.declaracao && (
                  <p className="text-[10px] font-bold uppercase mb-8 break-words leading-tight px-4">{ass.declaracao}</p>
                )}

                {assinaturaUrls[idx] ? (
                  <div className="mb-3 flex justify-center">
                    <img src={assinaturaUrls[idx] || undefined} alt={`Assinatura ${ass.nome || idx}`} className="max-h-[60px] object-contain" />
                  </div>
                ) : (
                  <div className="w-[85%] mx-auto border-b border-black mb-1 h-2"></div>
                )}

                <p className="font-bold text-sm uppercase break-words">{ass.nome}</p>
                <p className="text-xs break-words">{ass.cargo}</p>
                {ass.documento && <p className="text-[10px] break-words">Doc: {ass.documento}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}