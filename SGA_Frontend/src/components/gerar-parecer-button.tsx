"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FileText, Download, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { parecerTecnicoService, ParecerTecnicoData } from "@/services/parecer-tecnico-service";
import { previewUrlFromAnexo } from "@/utils/getImageFromS3";

interface GerarParecerButtonProps {
  parecerId: string;
  disabled?: boolean;
  variant?: "default" | "outline" | "secondary" | "ghost" | "destructive" | "link";
  size?: "default" | "sm" | "lg" | "icon";
}

export default function GerarParecerButton({
  parecerId,
  disabled = false,
  variant = "default",
  size = "default",
}: GerarParecerButtonProps) {
  const [open, setOpen] = useState(false);
  const [gerando, setGerando] = useState(false);

  const handleGerarParecer = async () => {
    if (!parecerId) return;

    setGerando(true);
    try {
      const parecerData = await parecerTecnicoService.gerarParecerTecnico(parecerId);
      await abrirParecerPDF(parecerData);
      setOpen(false);
    } catch (error) {
      console.error('Erro ao gerar parecer:', error);
    } finally {
      setGerando(false);
    }
  };

  const abrirParecerPDF = async (parecerData: ParecerTecnicoData) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Permita pop-ups para gerar o parecer técnico');
      return;
    }

    const apiBase = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
    const blobUrls: string[] = [];
    const resolverUrl = async (value: unknown) => {
      const url = await previewUrlFromAnexo(value, apiBase);
      if (url?.startsWith("blob:")) blobUrls.push(url);
      return url || "";
    };

    const [logoUrl, imagemFundoUrl, assinaturaTecnicoUrl, assinaturasCoautores] = await Promise.all([
      resolverUrl(parecerData.entidade.logo),
      resolverUrl(parecerData.entidade.imagem),
      resolverUrl(parecerData.assinaturas?.tecnico),
      Promise.all((parecerData.coautores || []).map((coautor) => resolverUrl(coautor.assinatura ?? undefined))),
    ]);

    const parecerHTML = gerarHTMLParecer(parecerData, {
      logoUrl,
      imagemFundoUrl,
      assinaturaTecnicoUrl,
      assinaturasCoautores,
    });

    printWindow.document.write(parecerHTML);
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

    printWindow.focus();
  };

  const gerarHTMLParecer = (
    parecer: ParecerTecnicoData,
    media: {
      logoUrl: string;
      imagemFundoUrl: string;
      assinaturaTecnicoUrl: string;
      assinaturasCoautores: string[];
    }
  ) => {
    const temVistoriaTecnica = parecer.temVistoriaTecnica;

    const fasesSelecionadas = (parecer.fasesSelecionadas || []).filter(fase => fase !== 'verificacao');

    const numeroParecerFormatado = (parecer.numeroParecer || '').replace('-', '/');

    const { logoUrl, imagemFundoUrl, assinaturaTecnicoUrl, assinaturasCoautores } = media;
    const watermarkUrl = logoUrl || imagemFundoUrl;

    const coautoresAssinaturasHtml = (parecer.coautores || []).map((coautor, index) => {
      const assinaturaCoautorUrl = assinaturasCoautores[index] || "";
      const nomeCoautor = coautor.nome || 'Coautor';

      return `
        <div class="assinatura-item">
          <div class="assinatura-imagem-container">
            ${assinaturaCoautorUrl ? `
              <img src="${assinaturaCoautorUrl}"
                alt="Assinatura de ${nomeCoautor}"
                class="assinatura-imagem"
                onerror="this.style.display='none';" />
            ` : `
              <div class="linha-assinatura"></div>
            `}
          </div>
          <div class="assinatura-texto">
            <div class="assinatura-nome">${nomeCoautor}</div>
            <div class="assinatura-cargo">Coautor Técnico</div>
          </div>
        </div>
      `;
    }).join('');

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Parecer Técnico - ${numeroParecerFormatado}</title>
          <meta charset="UTF-8">
          <style>
            @page {
              margin: 1.5cm 1.5cm;
              size: A4;
            }

            body {
              font-family: 'Times New Roman', Times, serif;
              line-height: 1.4;
              color: #000;
              margin: 0;
              padding: 0;
              background: transparent;
              font-size: 11pt;
              position: relative;
              min-height: 100vh;
            }

            .watermark {
              position: fixed;
              top: 50%;
              left: 50%;
              transform: translate(-50%, -50%);
              opacity: 0.18;
              z-index: 0;
              width: 80%;
              text-align: center;
              pointer-events: none;
            }

            .watermark img {
              max-width: 100%;
              height: auto;
            }

            .conteudo {
              position: relative;
              z-index: 1;
            }

            .cabecalho {
              border-bottom: 2px solid #000;
              padding-bottom: 0.3rem;
              margin-bottom: 0.8rem;
            }

            .cabecalho-superior {
              display: flex;
              align-items: center;
              justify-content: center;
              margin-bottom: 0.5rem;
              gap: 1rem;
            }

            .logo-container {
              text-align: center;
              flex-shrink: 0;
            }

            .logo-entidade {
              max-width: 80px;
              max-height: 80px;
              display: block;
              object-fit: contain;
            }

            .entidade-info {
              text-align: center;
              flex-grow: 1;
            }

            .entidade-info h1 {
              font-size: 18pt;
              font-weight: bold;
              margin: 0 0 0.25rem 0;
              color: #333;
              text-transform: uppercase;
            }

            .entidade-info h2 {
              font-size: 14pt;
              font-weight: bold;
              margin: 0 0 0.25rem 0;
              color: #000;
            }

            .entidade-info p {
              font-size: 11pt;
              text-align: center;
              margin: 0;
              color: #555;
            }

            .numero-parecer {
              text-align: center;
              margin: 1.5rem 0;
              padding: 0.5rem;
              border: 1px solid #000;
              background: #f8f9fa;
              font-weight: bold;
            }

            .numero-parecer h1 {
              font-size: 14pt;
              font-weight: bold;
              margin: 0;
            }

            .secao {
              margin-bottom: 1.5rem;
              page-break-inside: avoid;
            }

            .secao-titulo {
              font-size: 13pt;
              font-weight: bold;
              margin-bottom: 0.75rem;
              padding-bottom: 0.25rem;
              border-bottom: 1px solid #666;
              text-transform: uppercase;
            }

            .subsecao {
              margin-bottom: 1rem;
              page-break-inside: avoid;
            }

            .subsecao-titulo {
              font-size: 12pt;
              font-weight: bold;
              margin-bottom: 0.5rem;
              color: #444;
            }

            .tabela-dados {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 1rem;
              font-size: 11pt;
            }

            .tabela-dados td {
              padding: 0.5rem;
              border: 1px solid #000;
              vertical-align: top;
            }

            .tabela-dados .label {
              font-weight: bold;
              width: 35%;
              background: #f5f5f5;
            }

            .checkbox-group {
              margin: 0.5rem 0;
              padding: 0.5rem;
            }

            .checkbox-item {
              display: inline-block;
              margin-right: 1.5rem;
              font-size: 11pt;
            }

            .condicionantes {
              margin: 1rem 0;
            }

            .condicionante-item {
              margin-bottom: 0.75rem;
              text-align: justify;
              font-size: 11pt;
              padding-left: 1.5rem;
              text-indent: -1.5rem;
            }

            .condicionante-prazo {
              font-weight: bold;
              margin-left: 0.5rem;
              color: #0066cc;
            }

            .quebrapagina {
              page-break-before: always;
            }

            .vistoria-observacoes {
              background: #f8f9fa;
              padding: 1rem;
              border-radius: 4px;
              border: 1px solid #dee2e6;
              margin-top: 0.5rem;
              font-size: 11pt;
            }

            .documentacao-lista {
              padding-left: 1.5rem;
              margin: 0.5rem 0;
            }

            .documentacao-lista li {
              margin-bottom: 0.5rem;
              font-size: 11pt;
            }

            .assinaturas {
              margin-top: 4rem;
              padding-top: 1.5rem;
              border-top: 2px solid #000;
              page-break-inside: avoid;
            }

            .assinatura-linha {
              display: flex;
              justify-content: space-around;
              margin-top: 2rem;
              align-items: flex-end;
              flex-wrap: wrap;
            }

            .assinatura-item {
              text-align: center;
              width: 45%;
              min-height: 120px;
              display: flex;
              flex-direction: column;
              align-items: center;
            }

            .assinatura-imagem-container {
              height: 80px;
              width: 250px;
              display: flex;
              align-items: center;
              justify-content: center;
              margin-bottom: 0.5rem;
              overflow: hidden;
            }

            .assinatura-imagem {
              max-height: 80px;
              max-width: 250px;
              height: auto;
              object-fit: contain;
              display: block;
            }

            .assinatura-texto {
              margin-top: 0.5rem;
              width: 100%;
            }

            .assinatura-nome {
              font-weight: bold;
              margin-bottom: 0.25rem;
              font-size: 12pt;
            }

            .assinatura-cargo {
              font-size: 11pt;
              color: #666;
              margin-bottom: 0.5rem;
            }

            .linha-assinatura {
              width: 100%;
              height: 1px;
              background: #000;
              margin: 0.5rem 0;
            }

            .assinatura-placeholder {
              color: #999;
              font-size: 11pt;
              font-style: italic;
            }

            @media print {
              body {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }

              .no-print {
                display: none !important;
              }

              .quebrapagina {
                page-break-before: always !important;
              }

              .secao {
                page-break-inside: avoid !important;
              }

              .assinaturas {
                page-break-inside: avoid !important;
              }

              .assinatura-imagem {
                max-height: 70px !important;
                max-width: 200px !important;
              }

              .logo-entidade {
                max-width: 80px !important;
                max-height: 80px !important;
              }
            }

            p {
              margin: 0.5rem 0;
              text-align: justify;
            }

            ul, ol {
              margin: 0.5rem 0;
              padding-left: 1.5rem;
            }

            strong {
              font-weight: bold;
            }

            em {
              font-style: italic;
            }

            .prose {
              max-width: none;
            }

            .prose p {
              margin-bottom: 0.75rem;
            }

            .prose ul, .prose ol {
              margin-bottom: 0.75rem;
            }

            .secao + .secao {
              margin-top: 1rem;
            }
          </style>
        </head>
        <body>
          ${watermarkUrl ? `
            <div class="watermark">
              <img src="${watermarkUrl}" alt="Marca d'água ${parecer.entidade.nome}" />
            </div>
          ` : ''}

          <div class="conteudo">
          <!-- Logo acima do título -->
          ${logoUrl ? `
            <div class="logo-container">
              <img src="${logoUrl}" alt="Logo ${parecer.entidade.nome}" class="logo-entidade"
                   onerror="this.style.display='none';" />
            </div>
          ` : ''}

          <div class="cabecalho">
            <div class="entidade-info">
              <h1>${parecer.entidade.secretariaNome}</h1>
              <h2>${parecer.entidade.nome}</h2>
              ${parecer.entidade.descricao ? `<p style="font-size: 10pt; margin-top: 0.25rem;">${parecer.entidade.descricao}</p>` : ''}
            </div>
          </div>

          <!-- Seção 1: OBJETIVO -->
          <div class="secao">
            <div class="numero-parecer">
              <h1>PARECER TÉCNICO Nº ${numeroParecerFormatado}</h1>
            </div>

            <div class="secao-titulo">1. OBJETIVO</div>
            <p>Emissão de um Parecer Técnico para o processo de ${parecer.objetivo}.</p>

            <!-- Seção 2: IDENTIFICAÇÃO -->
            <div class="secao-titulo">2. IDENTIFICAÇÃO</div>
              <table class="tabela-dados">
                <tr>
                  <td class="label">Requerente:</td>
                  <td>${parecer.requerente.razaoSocial}</td>
                </tr>
                <tr>
                  <td class="label">${parecer.requerente.tipoDocumento}:</td>
                  <td>${parecer.requerente.documento}</td>
                </tr>
                <tr>
                  <td class="label">Empreendimento:</td>
                  <td>${parecer.empreendimento.nome}</td>
                </tr>
                <tr>
                  <td class="label">Número do Processo:</td>
                  <td>${parecer.numeroProcesso || 'Não informado'}</td>
                </tr>
                <tr>
                  <td class="label">Endereço:</td>
                  <td>${parecer.empreendimento.endereco}</td>
                </tr>
                <tr>
                  <td class="label">Coordenadas Geográficas (SIRGAS 2000):</td>
                  <td>${parecer.empreendimento.coordenadas}</td>
                </tr>
                <tr>
                  <td class="label">Profissional(is) Responsável(is):</td>
                  <td>
                    ${[parecer.empreendimento.profissionalResponsavel]
        .concat((parecer.coautores || []).map(c => c.nome).filter(Boolean))
        .filter(Boolean)
        .join(' / ')}
                  </td>
                </tr>
              </table>

            <div class="subsecao">
              <div class="subsecao-titulo">Descrição/Divisão da Atividade:</div>
              <p><strong>${parecer.atividade.codigo}</strong> - ${parecer.atividade.descricao}</p>
            </div>
            <div class="subsecao">
              <div class="subsecao-titulo">Fase do Empreendimento:</div>
              <div class="checkbox-group">
                <span class="checkbox-item">( ${fasesSelecionadas.includes('localizacao') ? 'X' : ' '} ) Localização</span>
                <span class="checkbox-item">( ${fasesSelecionadas.includes('implantacao') ? 'X' : ' '} ) Implantação</span>
                <span class="checkbox-item">( ${fasesSelecionadas.includes('operacao') ? 'X' : ' '} ) Operação</span>
              </div>
            </div>
          </div>

          ${temVistoriaTecnica && parecer.vistoriaTecnica ? `
            <div class="secao">
              <div class="secao-titulo">3. VISTORIA TÉCNICA</div>
              <table class="tabela-dados">
                <tr>
                  <td class="label">Data da Vistoria:</td>
                  <td>${parecer.vistoriaTecnica.data}</td>
                </tr>
                <tr>
                  <td class="label">Contato Relacionado:</td>
                  <td>${parecer.vistoriaTecnica.contatoRelacionado}</td>
                </tr>
                ${parecer.vistoriaTecnica.profissionais.map(prof => `
                  <tr>
                    <td class="label">Profissional(is) Responsável(is):</td>
                    <td>${prof.nome}</td>
                  </tr>
                  <tr>
                    <td class="label">Profissão / Cargo:</td>
                    <td>${prof.profissao} - ${prof.cargo}</td>
                  </tr>
                `).join('')}
              </table>

              ${parecer.vistoriaTecnica.observacoes && parecer.vistoriaTecnica.observacoes !== 'Nenhuma observação registrada na vistoria.' ? `
                <div class="subsecao">
                  <div class="subsecao-titulo">Observações da Vistoria:</div>
                  <div class="vistoria-observacoes">
                    ${parecer.vistoriaTecnica.observacoes}
                  </div>
                </div>
              ` : ''}
            </div>
          ` : ''}

          <!-- Seções restantes -->
          ${temVistoriaTecnica ? '<div class="quebrapagina"></div>' : ''}

          <div class="secao">
            <div class="secao-titulo">${temVistoriaTecnica ? '4' : '3'}. ANÁLISE TÉCNICA</div>

            <div class="subsecao">
              <div class="subsecao-titulo">Documentação Analisada:</div>
              <ul class="documentacao-lista">
                ${parecer.documentacaoAnalisada.map(doc => `<li>${doc}</li>`).join('')}
              </ul>
            </div>

            <div class="subsecao">
              <div class="subsecao">
                <div class="subsecao-titulo">Objetivo do Parecer</div>
                <p>${parecer.parecerTecnico.objetivo}</p>
              </div>

              <div class="subsecao">
                <div class="subsecao-titulo">Caracterização do Empreendimento</div>
                <p>${parecer.parecerTecnico.caracterizacao}</p>
              </div>
            </div>
          </div>

          <div class="secao">
            <div class="secao-titulo">${temVistoriaTecnica ? '5' : '4'}. CONSIDERAÇÕES TÉCNICAS</div>

            <div class="subsecao">
              <div class="subsecao-titulo">Observações Técnicas</div>
                ${parecer.parecerTecnico.observacoes}
              </div>
            </div>

            ${parecer.condicionantes && parecer.condicionantes.length > 0 ? `
              <div class="subsecao">
                <div class="subsecao-titulo">Condicionantes Técnicas Aplicadas:</div>
                <div class="condicionantes">
                  ${parecer.condicionantes.map((cond, index) => `
                    <div class="condicionante-item">
                      <strong>${index + 1}.</strong> ${cond.descricao}
                      <span class="condicionante-prazo">(Prazo: ${cond.prazo})</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>

          <div class="secao">
            <div class="secao-titulo">${temVistoriaTecnica ? '6' : '5'}. PARECER FINAL</div>
            <div class="observacoes-content">
              ${parecer.parecerTecnico.parecerFinal}
            </div>
          </div>

          <!-- Área de assinaturas -->
          <div class="assinaturas">
            <div class="assinatura-linha">
              <!-- Assinatura do Técnico -->
              <div class="assinatura-item">
                <div class="assinatura-imagem-container">
                  ${assinaturaTecnicoUrl ? `
                    <img src="${assinaturaTecnicoUrl}"
                        alt="Assinatura do Técnico"
                        class="assinatura-imagem"
                        onerror="this.style.display='none';" />
                  ` : `
                    <div class="linha-assinatura"></div>
                  `}
                </div>
                <div class="assinatura-texto">
                  <div class="assinatura-nome">${parecer.empreendimento.profissionalResponsavel}</div>
                  <div class="assinatura-cargo">Técnico Responsável</div>
                </div>
              </div>
              ${coautoresAssinaturasHtml}
            </div>

            <div style="text-align: center; margin-top: 2rem; font-size: 10pt; color: #666;">
              <p style="text-align: center; margin: 0;">Documento emitido eletronicamente em: ${new Date().toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })}</p>
            </div>
          </div>
        </div>

          <script>
            window.onload = function() {
              const afterPrint = function() {
                try {
                  const opener = window.opener;
                  if (opener && typeof opener.postMessage === "function") {
                    opener.postMessage({ type: "SGA_REVOKE_BLOBS" }, "*");
                  }
                } catch (_) {}
                setTimeout(function() {
                  window.close();
                }, 1000);
              };

              if (window.matchMedia) {
                const mediaQueryList = window.matchMedia('print');
                mediaQueryList.addListener(function(mql) {
                  if (!mql.matches) {
                    afterPrint();
                  }
                });
              }

              window.onafterprint = afterPrint;
              window.onbeforeunload = function() {
                try {
                  const opener = window.opener;
                  if (opener && typeof opener.postMessage === "function") {
                    opener.postMessage({ type: "SGA_REVOKE_BLOBS" }, "*");
                  }
                } catch (_) {}
              };

              setTimeout(function() {
                window.print();
              }, 1000);
            };

            window.addEventListener('error', function(e) {
              setTimeout(function() {
                window.print();
              }, 2000);
            }, true);
          </script>
        </body>
      </html>
    `;
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant={variant}
          size={size}
          disabled={disabled || !parecerId}
          className="flex items-center gap-2"
        >
          <FileText className="h-4 w-4" />
          Exportar Parecer
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Exportar Parecer Técnico</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="bg-blue-50 p-3 rounded-md">
            <p className="text-md text-blue-800 mt-1">
              O documento do parecer será gerado no formato oficial com todos os dados técnicos.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={gerando}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleGerarParecer}
            disabled={gerando}
            className="flex items-center gap-2"
          >
            {gerando ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Baixando...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Baixar Parecer
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}