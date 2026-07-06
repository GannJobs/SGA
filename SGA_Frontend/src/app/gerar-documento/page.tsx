"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import DocumentoRenderer from "@/components/documento-renderer";
import { documentoService, DocumentoData } from "@/services/documento-service";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Download, FileText, AlertCircle, ArrowLeft, Printer } from "lucide-react";
import { useRouter } from "next/navigation";
import { previewUrlFromAnexo } from "@/utils/getImageFromS3";

function GerarDocumentoContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [documento, setDocumento] = useState<DocumentoData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = searchParams.get('id');
  const tipo = searchParams.get('type');

  const gerarDocumento = async () => {
    if (!id || !tipo) {
      setError('ID e tipo são obrigatórios');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await documentoService.gerarDocumento(id, tipo);
      setDocumento(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar documento');
    } finally {
      setLoading(false);
    }
  };

  const imprimirDocumento = async () => {
    if (!documento) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Permita pop-ups para imprimir o documento');
      return;
    }

    const apiBase = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
    const blobUrls: string[] = [];
    const resolverUrl = async (value: unknown) => {
      const url = await previewUrlFromAnexo(value, apiBase);
      if (url?.startsWith("blob:")) blobUrls.push(url);
      return url || "";
    };

    const [logoUrl, imagemUrl, assinaturaUrl] = await Promise.all([
      resolverUrl(documento.entidade.logo),
      resolverUrl(documento.entidade.imagem),
      resolverUrl(documento.secretario.assinatura),
    ]);

    const documentoHTML = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Documento Ambiental</title>
          <meta charset="UTF-8">
          <style>
            @page {
              margin: 2cm;
              size: A4;
            }

            body {
              font-family: 'Times New Roman', Times, serif;
              line-height: 1.4;
              color: #000;
              margin: 0;
              padding: 0;
              background: white;
            }

            .documento-container {
              max-width: 21cm;
              margin: 0 auto;
              padding: 0;
            }

            .cabecalho {
              border-bottom: 3px solid #000;
              padding-bottom: 1rem;
              margin-bottom: 2rem;
              display: flex;
              align-items: center;
              gap: 1rem;
            }

            .logo {
              width: 80px;
              height: 80px;
              object-fit: contain;
            }

            .logo-placeholder {
              width: 80px;
              height: 80px;
              border: 2px solid #666;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 12px;
              color: #666;
            }

            .entidade-info h1 {
              font-size: 18pt;
              font-weight: bold;
              margin: 0 0 0.25rem 0;
            }

            .entidade-info p {
              font-size: 12pt;
              margin: 0;
              color: #333;
            }

            .titulo-documento {
              margin-bottom: 1.5rem;
            }

            .numero-documento {
              font-size: 16pt;
              font-weight: bold;
              text-align: right;
            }

            .tipo-documento {
              font-size: 14pt;
              font-weight: bold;
              padding: 0.5rem 1rem;
              border: 2px solid #000;
              border-radius: 4px;
              display: inline-block;
              margin-bottom: 1rem;
            }

            .informacoes-processo {
              margin-bottom: 1.5rem;
              padding: 1rem;
              border: 1px solid #000;
            }

            .informacoes-processo p {
              margin: 0.5rem 0;
              font-size: 11pt;
            }

            .texto-documento {
              margin-bottom: 1.5rem;
              text-align: justify;
              font-size: 11pt;
            }

            .condicionantes {
              margin-bottom: 1.5rem;
            }

            .condicionantes h3 {
              font-size: 12pt;
              font-weight: bold;
              margin-bottom: 1rem;
            }

            .condicionantes ol {
              margin: 0;
              padding-left: 1.5rem;
            }

            .condicionantes li {
              margin-bottom: 0.75rem;
              text-align: justify;
              font-size: 11pt;
            }

            .legislacao {
              margin-bottom: 1.5rem;
            }

            .legislacao h3 {
              font-size: 12pt;
              font-weight: bold;
              margin-bottom: 1rem;
            }

            .legislacao ul {
              margin: 0;
              padding-left: 1.5rem;
            }

            .legislacao li {
              margin-bottom: 0.25rem;
              font-size: 11pt;
            }

            .texto-final {
              margin-bottom: 2rem;
              text-align: justify;
              font-size: 11pt;
              white-space: pre-line;
            }

            .rodape {
              border-top: 2px solid #000;
              padding-top: 1rem;
              margin-top: 2rem;
              display: flex;
              justify-content: space-between;
              align-items: flex-end;
            }

            .data-geracao {
              font-size: 10pt;
              color: #666;
            }

            .assinatura {
              text-align: right;
            }

            .assinatura p {
              margin: 0.25rem 0;
              font-size: 11pt;
            }

            .assinatura .nome {
              font-weight: bold;
            }

            .assinatura .cargo {
              font-style: italic;
            }

            @media print {
              body {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }

              .no-print {
                display: none !important;
              }

              .documento-container {
                box-shadow: none;
              }
            }
          </style>
        </head>
        <body>
          <div class="documento-container">
            ${gerarHTMLDocumento(documento, { logoUrl, imagemUrl, assinaturaUrl })}
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(() => {
                window.close();
              }, 1000);
            };
            window.onafterprint = function() {
              try {
                const opener = window.opener;
                if (opener && typeof opener.postMessage === "function") {
                  opener.postMessage({ type: "SGA_REVOKE_BLOBS" }, "*");
                }
              } catch (_) {}
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(documentoHTML);
    printWindow.document.close();
    const limparBlobs = () => {
      blobUrls.forEach((u) => URL.revokeObjectURL(u));
      window.removeEventListener("message", onMessage);
    };
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "SGA_REVOKE_BLOBS") limparBlobs();
    };
    window.addEventListener("message", onMessage);
    setTimeout(limparBlobs, 120000);
  };

  const gerarHTMLDocumento = (
    doc: DocumentoData,
    media: { logoUrl: string; imagemUrl: string; assinaturaUrl: string }
  ) => {
    const { logoUrl, imagemUrl, assinaturaUrl } = media;

    const getTipoColor = (tipo: string) => {
      switch (tipo) {
        case 'LICENÇA': return 'background: #d1fae5; color: #065f46;';
        default: return 'background: #f3f4f6; color: #374151;';
      }
    };

    const getTipoLabel = (tipo: string, tipoLicenciamentoNome?: string) => {
      return `LICENÇA AMBIENTAL - ${tipoLicenciamentoNome}`;
    };

    const anoProcesso = doc.processo?.split('/')?.pop();
    const possuiCondicionantes = Array.isArray(doc.condicionantes) && doc.condicionantes.length > 0;

    const identificacaoLabel = doc.cpf ? 'CPF' : doc.cnpj ? 'CNPJ' : 'CPF/CNPJ';
    const identificacaoValor = doc.cpf || doc.cnpj || doc.cpfCnpj || '';

    const formatTexto = (texto: string) => {
      if (!texto) return "";
      return texto.replace(/\*\*(.+?)\*\*/g, '<strong>$1<\/strong>');
    };

    const textoPadraoHtml = formatTexto(doc.textoPadrao).replace(/\n/g, '<br \/>');
    const textoFinalHtml = formatTexto(doc.textoFinal).replace(/\n/g, '<br \/>');

    return `
    <!DOCTYPE html>
    <html>
      <head>
        <title>${doc.tipo} Ambiental - ${doc.numero}</title>
        <meta charset="UTF-8">
        <style>
          @page {
            margin: 2cm;
            size: A4;
          }

          body {
            font-family: 'Times New Roman', Times, serif;
            line-height: 1.4;
            color: #000;
            margin: 0;
            padding: 0;
            background: white;
            position: relative;
            min-height: 29.7cm;
          }

          .watermark {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            opacity: 0.4;
            z-index: 0;
            max-width: 80%;
            max-height: 80%;
            pointer-events: none;
          }

          @media print {
            .watermark {
              opacity: 0.08;
            }
          }

          .documento-container {
            max-width: 21cm;
            margin: 0 auto;
            padding: 0;
            position: relative;
            z-index: 1;
            background: transparent;
          }

          .cabecalho {
            border-bottom: 3px solid #000;
            padding-bottom: 1.5rem;
            margin-bottom: 2rem;
            display: flex;
            align-items: center;
            gap: 2rem;
            position: relative;
            z-index: 2;
            background: transparent;
          }

          .logo-container {
            display: flex;
            align-items: center;
            gap: 1.5rem;
            flex-wrap: nowrap;
          }

          .logo {
            width: 100px;
            height: 100px;
            object-fit: contain;
            flex-shrink: 0;
          }

          .logo-placeholder {
            width: 100px;
            height: 100px;
            border: 2px solid #666;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
            color: #666;
            flex-shrink: 0;
            background: #f8f9fa;
            border-radius: 8px;
          }

          .entidade-info {
            flex-grow: 1;
          }

          .entidade-info h1 {
            font-size: 18pt;
            font-weight: bold;
            margin: 0 0 0.5rem 0;
            text-transform: uppercase;
            color: #1a365d;
          }

          .entidade-info .secretaria {
            font-size: 14pt;
            font-weight: bold;
            margin: 0 0 0.25rem 0;
            color: #2d3748;
          }

          .entidade-info .descricao {
            font-size: 10pt;
            margin: 0.5rem 0 0 0;
            color: #666;
            font-style: italic;
            max-width: 80%;
          }

          .titulo-documento {
            margin-bottom: 1.5rem;
            position: relative;
            z-index: 2;
            background: transparent;
            padding: 0.5rem;
          }

          .numero-documento {
            font-size: 16pt;
            font-weight: bold;
            text-align: right;
            color: #1a365d;
          }

          .tipo-documento {
            font-size: 14pt;
            font-weight: bold;
            padding: 0.5rem 1.5rem;
            border: 2px solid #000;
            border-radius: 6px;
            display: inline-block;
            margin-bottom: 1rem;
            text-transform: uppercase;
          }

          .informacoes-processo {
            margin-bottom: 1.5rem;
            padding: 1.5rem;
            border: 1px solid #2d3748;
            background: transparent;
            border-radius: 4px;
            position: relative;
            z-index: 2;
          }

          .informacoes-processo p {
            margin: 0.5rem 0;
            font-size: 11pt;
            line-height: 1.6;
          }

          .texto-documento {
            margin-bottom: 1.5rem;
            text-align: justify;
            font-size: 11pt;
            line-height: 1.6;
            position: relative;
            z-index: 2;
            background: transparent;
            padding: 1rem;
          }

          .condicionantes {
            margin-bottom: 1.5rem;
            position: relative;
            z-index: 2;
            background: transparent;
            padding: 1rem;
          }

          .condicionantes h3 {
            font-size: 12pt;
            font-weight: bold;
            margin-bottom: 1rem;
            color: #2d3748;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 0.5rem;
          }

          .condicionantes ol {
            margin: 0;
            padding-left: 1.5rem;
          }

          .condicionantes li {
            margin-bottom: 0.75rem;
            text-align: justify;
            font-size: 11pt;
            line-height: 1.5;
          }

          .legislacao {
            margin-bottom: 1.5rem;
            position: relative;
            z-index: 2;
            background: transparent;
            padding: 1rem;
          }

          .legislacao h3 {
            font-size: 12pt;
            font-weight: bold;
            margin-bottom: 1rem;
            color: #2d3748;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 0.5rem;
          }

          .legislacao ul {
            margin: 0;
            padding-left: 1.5rem;
          }

          .legislacao li {
            margin-bottom: 0.25rem;
            font-size: 11pt;
            line-height: 1.5;
          }

          .texto-final {
            margin-bottom: 2rem;
            text-align: justify;
            font-size: 11pt;
            white-space: pre-line;
            line-height: 1.6;
            position: relative;
            z-index: 2;
            background: transparent;
            padding: 1rem;
          }

          .rodape {
            border-top: 2px solid #000;
            padding-top: 1rem;
            margin-top: 2rem;
            position: relative;
            z-index: 2;
            background: transparent;
          }

          .data-geracao {
            font-size: 10pt;
            color: #666;
            text-align: center;
            padding: 0.5rem;
            background: #f8f9fa;
            border-radius: 4px;
            margin-bottom: 1rem;
          }

          .assinatura-area {
            margin-top: 3rem;
            padding-top: 2rem;
            text-align: center;
            position: relative;
            z-index: 2;
            background: transparent;
          }

          .assinatura-container {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 120px;
            width: 300px;
            margin: 0 auto;
          }

          .assinatura-imagem {
            max-height: 60px;
            object-fit: contain;
            margin-bottom: 1rem;
          }

          .linha-assinatura {
            border-bottom: 1px solid #000;
            width: 200px;
            margin: 0 auto 1rem auto;
            padding-bottom: 0.5rem;
          }

          .assinatura-texto {
            text-align: center;
          }

          .assinatura-texto .nome {
            font-size: 12pt;
            font-weight: bold;
            margin: 0.5rem 0;
            color: #2d3748;
          }

          .assinatura-texto .cargo {
            font-size: 11pt;
            margin: 0.25rem 0;
            font-style: italic;
            color: #4a5568;
          }

          .assinatura-texto .matricula {
            font-size: 10pt;
            margin: 0.25rem 0;
            color: #718096;
          }

          .conteudo-transparente {
            background: transparent;
          }

          .conteudo-opaco {
            background: rgba(255, 255, 255, 0.95);
          }

          @media print {
            body {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }

            .no-print {
              display: none !important;
            }

            .conteudo-opaco {
              background: white;
            }

            .watermark {
              opacity: 0.3;
            }
          }
        </style>
      </head>
      <body>
        ${logoUrl || imagemUrl ? `
        <img
          src="${imagemUrl || logoUrl}"
          alt="Marca d'água ${doc.entidade.nome}"
          class="watermark"
        />` : ''}
        <div class="documento-container">
          <!-- CABEÇALHO COM LOGO -->
          <div class="cabecalho">
            <div class="logo-container">
              ${logoUrl ?
        `<img src="${logoUrl}" alt="Logo ${doc.entidade.nome}" class="logo" />` :
        `<div class="logo-placeholder">
                  <span>LOGO<br/>${doc.entidade.nome.split(' ')[0]}</span>
                </div>`
      }
              <div class="entidade-info">
                <h1>${doc.entidade.nome}</h1>
                <p class="secretaria">${doc.secretaria.nome} - ${doc.secretaria.sigla}</p>
                ${doc.entidade.descricao ?
        `<p class="descricao">${doc.entidade.descricao}</p>` :
        ''
      }
              </div>
            </div>
          </div>

          <!-- TIPO E NÚMERO DO DOCUMENTO -->
          <div class="titulo-documento">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
              <div class="tipo-documento" style="${getTipoColor(doc.tipo)}">
                ${getTipoLabel(doc.tipo, doc.tipoLicenciamentoNome)}
              </div>
              <div class="numero-documento">
                Nº ${doc.numero}
              </div>
            </div>
          </div>

          <!-- INFORMAÇÕES DO PROCESSO -->
          <div class="informacoes-processo">
            <p><strong>Número do Processo Interno:</strong> ${doc.secretaria.sigla} - ${'LIC'} ${doc.processo}</p>
            ${doc.numero_ato ? `<p><strong>Ato do Decreto:</strong> ${doc.numero_ato}${anoProcesso ? `/${anoProcesso}` : ''}</p>` : ''}
            ${doc.parecerTecnico ? `<p><strong>Nº Parecer Técnico:</strong> ${doc.parecerTecnico}</p>` : ''}
            <p><strong>Razão Social / Nome:</strong> ${doc.requerente}</p>
            <p><strong>${identificacaoLabel}:</strong> ${identificacaoValor}</p>
            <p><strong>Endereço:</strong> ${doc.endereco}</p>
            ${doc.coordenadas ? `<p><strong>Coordenadas Geográficas (SIRGAS 2000):</strong> ${doc.coordenadas}</p>` : ''}
            ${doc.categoriaAtividade ? `<p><strong>Categoria da Atividade - CEPRAM:</strong> ${doc.categoriaAtividade}</p>` : ''}
            ${doc.atividadeLicenciada ? `<p><strong>Atividade Licenciada:</strong> ${doc.atividadeLicenciada}</p>` : ''}
            ${doc.areaTerreno ? `<p><strong>Área Total do Terreno:</strong> ${doc.areaTerreno}</p>` : ''}
            ${doc.apa === true
        ? `<p style="margin:6px 0;padding:6px 10px;background:#dcfce7;border-left:4px solid #16a34a;border-radius:4px;font-size:0.92em;">
                   <strong style="color:#15803d;">&#9679; Área de Proteção Ambiental (APA):</strong>
                   <span style="color:#166534;"> Sim — O empreendimento está inserido em APA</span>
                 </p>`
        : doc.apa === false
          ? `<p><strong>Área de Proteção Ambiental (APA):</strong> Não</p>`
          : ''
      }
            ${doc.validade ? `<p><strong>Validade:</strong> ${doc.validade}</p>` : ''}
          </div>

          ${possuiCondicionantes ? `
          <!-- TEXTO DO DOCUMENTO -->
          <div class="texto-documento">
            ${textoPadraoHtml}
          </div>

          <!-- CONDICIONANTES -->
          <div class="condicionantes">
            <h3>Artigo 01 - Condicionantes:</h3>
            <ol>
              ${doc.condicionantes!.map(cond => `<li>${cond}</li>`).join('')}
            </ol>
          </div>

          <!-- TEXTO FINAL -->
          <div class="texto-final">
            ${textoFinalHtml}
          </div>
          ` : `
          <!-- TEXTO DO DOCUMENTO + TEXTO FINAL (sem condicionantes) -->
          <div class="texto-documento">
            ${textoPadraoHtml}<br/><br/>${textoFinalHtml}
          </div>
          `}

          <!-- RODAPÉ COM DATA -->
          <div class="rodape">
            <div class="data-geracao">
              <strong>Documento gerado em:</strong> ${doc.dataDecisao}
            </div>
          </div>

          <!-- ÁREA DE ASSINATURA -->
          <div class="assinatura-area">
            <div class="assinatura-container">
              ${assinaturaUrl ?
        `<img src="${assinaturaUrl}" alt="Assinatura ${doc.secretario.nome}" class="assinatura-imagem" />` :
        '<div class="linha-assinatura"></div>'
      }
              <div class="assinatura-texto">
                <p class="nome">${doc.secretario.nome}</p>
                <p class="cargo">${doc.secretario.cargo}</p>
                ${doc.numero_ato ? `<p>Ato do Decreto: ${doc.numero_ato}${anoProcesso ? `/${anoProcesso}` : ''}</p>` : ''}
              </div>
            </div>
          </div>
        </div>

        <script>
          window.onload = function() {
            window.print();
            setTimeout(() => {
              window.close();
            }, 1000);
          };
        </script>
      </body>
    </html>
  `;
  };

  useEffect(() => {
    if (id && tipo) {
      gerarDocumento();
    }
  }, [id, tipo]);

  if (!id || !tipo) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <AlertCircle className="h-12 w-12 mx-auto text-red-500 mb-4" />
            <CardTitle className="text-center">Parâmetros inválidos</CardTitle>
            <CardDescription className="text-center">
              ID e tipo são obrigatórios para gerar o documento.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.back()} className="w-full">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b print:hidden">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Gerar Documento</h1>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={() => router.back()}
                variant="outline"
                className="flex items-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </Button>

              {documento && (
                <>
                  <Button
                    onClick={imprimirDocumento}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
                  >
                    <Printer className="h-4 w-4" />
                    Imprimir/PDF
                  </Button>

                  <Button
                    onClick={() => window.print()}
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Visualizar Impressão
                  </Button>
                </>
              )}

              {!loading && !documento && (
                <Button
                  onClick={gerarDocumento}
                  className="flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  Gerar Novamente
                </Button>
              )}
            </div>
          </div>

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
              <div className="flex items-center gap-2 text-red-800">
                <AlertCircle className="h-4 w-4" />
                <span>{error}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-4 print:p-0 print:max-w-none">
        {loading && (
          <Card className="text-center py-12">
            <CardContent>
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
              <p className="text-gray-600">Gerando documento...</p>
            </CardContent>
          </Card>
        )}

        {documento && (
          <div className="print:hidden">
            <DocumentoRenderer data={documento} />
          </div>
        )}

        {documento && (
          <div className="hidden print:block">
            <div className="bg-white p-8">
              <DocumentoRenderer data={documento} />
            </div>
          </div>
        )}

        {!documento && !loading && error && (
          <Card className="text-center py-12">
            <CardHeader>
              <AlertCircle className="h-12 w-12 mx-auto text-red-500 mb-4" />
              <CardTitle>Erro ao gerar documento</CardTitle>
              <CardDescription>
                {error}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={gerarDocumento}>
                Tentar Novamente
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export default function GerarDocumentoPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Carregando...</p>
        </div>
      </div>
    }>
      <GerarDocumentoContent />
    </Suspense>
  );
}