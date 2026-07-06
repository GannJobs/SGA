import { DadosFiscalizacaoService } from "./DadosFiscalizacaoService";
import { AutoInfracaoService } from "./AutoInfracaoService";
import { AutoInterdicaoService } from "./AutoInterdicaoService";
import { TermoNotificacaoService } from "./TermoNotificacaoService";
import { TermoAdvertenciaService } from "./TermoAdvertenciaService";
import { TermoApreensaoService, IItemApreendido } from "./TermoApreensaoService";
import { api } from "../Api";
import { AuthService } from "../AuthService";
import { EntidadeService } from "../EntidadeService";

export type TipoDocumentoFiscalizacao =
  | "fiscalizacao"
  | "auto-infracao"
  | "auto-interdicao"
  | "termo-notificacao"
  | "termo-advertencia"
  | "termo-apreensao";

export interface DocumentoCampo {
  label: string;
  value: string;
  destaque?: boolean;
  compacto?: boolean;
  fullWidth?: boolean;
}

export interface DocumentoItem {
  item: string;
  quantidade: number;
  descricao?: string;
}

export interface DocumentoSecao {
  titulo: string;
  html?: string;
  lista?: string[];
  itens?: DocumentoItem[];
}

export interface DocumentoFiscalizacaoExportData {
  tipo: TipoDocumentoFiscalizacao;
  titulo: string;
  subtitulo?: string;
  numero?: string;
  dataGeracao: string;
  entidade: string;
  entidadeImagem?: any;
  entidadeLogo?: any;
  campos: DocumentoCampo[];
  secoes: DocumentoSecao[];
  avisoLegal?: string;
  assinaturas: {
    nome?: string;
    cargo: string;
    documento?: string;
    declaracao?: string;
    assinatura?: any;
  }[];
}

const currentYear = () => new Date().getFullYear();

const formatDate = (value?: string | null): string => {
  if (!value) return "Não informado";
  const raw = String(value).split("T")[0].trim();
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    const [, year, month, day] = iso;
    return `${day}/${month}/${year}`;
  }
  return raw;
};

const getTecnicoNome = (tecnico: any): string => {
  if (!tecnico) return "Não informado";
  if (typeof tecnico === "string") return tecnico;
  return tecnico.nome || tecnico.usuario_sistema?.first_name || "Não informado";
};

const getFiscalizadoNome = (fiscalizado: any): string => {
  if (!fiscalizado) return "Não informado";
  return fiscalizado.usuario_sistema?.first_name || fiscalizado.nome_fantasia || fiscalizado.nome || "Não informado";
};

const getEnderecoFiscalizacao = (endereco: any): string => {
  if (!endereco) return "Não informado";
  const partes = [endereco.logradouro, endereco.numero, endereco.bairro, endereco.cidade, endereco.estado]
    .filter(Boolean)
    .map(String);
  return partes.length > 0 ? partes.join(", ") : "Não informado";
};

const getCoordenadasTexto = (coordenadas: any): string => {
  if (!coordenadas) return "Não informado";
  const lat = coordenadas.latitude ?? coordenadas.lat;
  const lng = coordenadas.longitude ?? coordenadas.lng;
  return (lat !== undefined && lng !== undefined) ? `${lat}, ${lng}` : "Não informado";
};

export class DocumentoFiscalizacaoService {
  private readonly fiscalizacaoService = new DadosFiscalizacaoService();
  private readonly autoInfracaoService = new AutoInfracaoService();
  private readonly autoInterdicaoService = new AutoInterdicaoService();
  private readonly termoNotificacaoService = new TermoNotificacaoService();
  private readonly termoAdvertenciaService = new TermoAdvertenciaService();
  private readonly termoApreensaoService = new TermoApreensaoService();
  private readonly authService = new AuthService();

  private async getContextoEntidade(): Promise<{ nome?: string; logo?: any; imagem?: any; assinaturaTecnico?: any }> {
    try {
      const me = await this.authService.getMe();
      const entidadeId = me?.entidade_id ?? me?.entidadeId ?? me?.entidade?.id;

      let entidade: any = null;
      if (entidadeId) {
        try {
          entidade = await EntidadeService.getEntidade(Number(entidadeId));
        } catch (error) {
          console.warn("Erro ao buscar entidade do usuário logado", error);
        }
      }

      return {
        nome: entidade?.nome,
        logo: entidade?.logo,
        imagem: entidade?.imagem,
        assinaturaTecnico: me?.usuario?.assinatura || me?.usuario?.usuario_sistema?.assinatura || me?.assinatura,
      };
    } catch (error) {
      console.warn("Erro ao buscar contexto da entidade para documento de fiscalização", error);
      return {};
    }
  }

  private async getDetalheCompleto(fiscalizacaoId: string): Promise<any> {
    try {
      const response = await api.get(`/api/fluxo/fiscalizacoes/${fiscalizacaoId}/detalhe_completo/`);
      return response.data || {};
    } catch (error) {
      console.error(`Erro ao buscar detalhe_completo da fiscalização ${fiscalizacaoId}:`, error);
      return {};
    }
  }

  private extrairParticipantes(detalhe: any): string {
    const responsavel = detalhe.fiscalizacao?.responsavel;
    if (responsavel?.usuario_sistema) {
      return `${responsavel.usuario_sistema.first_name || ''} ${responsavel.usuario_sistema.last_name || ''}`.trim();
    }
    return "____________________________________________";
  }

  private extrairCaracterizacaoInfracao(detalhe: any): string {
    const autoInfracao = detalhe.auto_infracoes?.[0];
    if (autoInfracao?.descricao_fatos) {
      return autoInfracao.descricao_fatos;
    }
    return "";
  }

  private extrairDispositivoNormativo(detalhe: any): string {
    const notificacao = detalhe.notificacoes?.[0];
    if (notificacao?.artigos_infraccionados) {
      return notificacao.artigos_infraccionados;
    }
    const autoInfracao = detalhe.auto_infracoes?.[0];
    if (autoInfracao?.artigos_infraccionados) {
      return autoInfracao.artigos_infraccionados;
    }
    return "";
  }

  private extrairPrazoCorrecao(detalhe: any): string {
    const notificacao = detalhe.notificacoes?.[0];
    if (notificacao?.prazo_correcao) {
      return notificacao.prazo_correcao;
    }
    const advertencia = detalhe.advertencias?.[0];
    if (advertencia?.prazo_correcao) {
      return advertencia.prazo_correcao;
    }
    return "";
  }

  private extrairNumeroAuto(detalhe: any): string {
    const autoInfracao = detalhe.auto_infracoes?.[0];
    if (autoInfracao?.id) {
      const currentYear = new Date().getFullYear();
      return `AI-${autoInfracao.id}/${currentYear}`;
    }
    return "";
  }

  private extrairDescricaoAnexos(detalhe: any): string {
    const documentos = detalhe.documentos || [];
    if (documentos.length > 0) {
      return documentos
        .map((doc: any, index: number) => `${index + 1}. ${doc.nome || doc.descricao || 'Anexo'}`)
        .join("<br/>");
    }
    return "";
  }

  private extrairDesdobramentos(detalhe: any): string {
    const desdobramentos: string[] = [];

    if (detalhe.auto_infracoes?.length > 0) {
      desdobramentos.push(`<strong>Autos de Infração:</strong> ${detalhe.auto_infracoes.length} gerado(s)`);
    }

    if (detalhe.notificacoes?.length > 0) {
      desdobramentos.push(`<strong>Notificações:</strong> ${detalhe.notificacoes.length} emitida(s)`);
    }

    if (detalhe.advertencias?.length > 0) {
      desdobramentos.push(`<strong>Advertências:</strong> ${detalhe.advertencias.length} emitida(s)`);
    }

    if (detalhe.interdicoes_embargos?.length > 0) {
      desdobramentos.push(`<strong>Interdicções/Embargos:</strong> ${detalhe.interdicoes_embargos.length} aplicado(s)`);
    }

    if (detalhe.apreensoes?.length > 0) {
      desdobramentos.push(`<strong>Apreensões:</strong> ${detalhe.apreensoes.length} realizada(s)`);
    }

    if (detalhe.multas?.length > 0) {
      const valorTotal = detalhe.multas
        .reduce((sum: number, multa: any) => sum + parseFloat(multa.valor || 0), 0)
        .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
      desdobramentos.push(`<strong>Multas:</strong> ${detalhe.multas.length} no valor total de ${valorTotal}`);
    }

    return desdobramentos.join("<br/>");
  }

  async carregarDocumento(
    fiscalizacaoId: string,
    tipo: TipoDocumentoFiscalizacao,
    itemId?: string | null
  ): Promise<DocumentoFiscalizacaoExportData> {
    const fiscalizacao = await this.fiscalizacaoService.getFiscalizacaoById(fiscalizacaoId);

    switch (tipo) {
      case "auto-infracao": return this.montarAutoInfracao(fiscalizacao, fiscalizacaoId, itemId);
      case "auto-interdicao": return this.montarAutoInterdicao(fiscalizacao, fiscalizacaoId, itemId);
      case "termo-notificacao": return this.montarTermoNotificacao(fiscalizacao, fiscalizacaoId, itemId);
      case "termo-advertencia": return this.montarTermoAdvertencia(fiscalizacao, fiscalizacaoId, itemId);
      case "termo-apreensao": return this.montarTermoApreensao(fiscalizacao, fiscalizacaoId, itemId);
      default: return this.montarFiscalizacao(fiscalizacao);
    }
  }

  private getCamposPadrao(fiscalizacao: any): DocumentoCampo[] {
    return [
      { label: "Data da inspeção", value: formatDate(fiscalizacao.data_inicio), destaque: true },
      { label: "Razão Social/Pessoa Física", value: getFiscalizadoNome(fiscalizacao.fiscalizado), destaque: true },
      { label: "RG / CPF / CNPJ", value: fiscalizacao.fiscalizado?.cpf || fiscalizacao.fiscalizado?.cnpj || "_________________________", destaque: true },
      { label: "Endereço para correspondência", value: getEnderecoFiscalizacao(fiscalizacao.endereco), destaque: true },
      { label: "Local da inspeção", value: getEnderecoFiscalizacao(fiscalizacao.endereco), destaque: true },
      { label: "Município / CEP", value: `${fiscalizacao.endereco?.cidade || '_____________'} / ${fiscalizacao.endereco?.cep || '_________'}` },
      { label: "Coordenadas Geográficas (SIRGAS 2000)", value: getCoordenadasTexto(fiscalizacao.coordenadas) },
      { label: "Telefone", value: `${fiscalizacao.fiscalizado?.contato?.celular || '___________'}` },
      { label: "E-mail", value: `${fiscalizacao.fiscalizado?.usuario_sistema?.email || '___________'}` },
    ];
  }

  private async montarFiscalizacao(fiscalizacao: any): Promise<DocumentoFiscalizacaoExportData> {

    const detalheResponse = await this.getDetalheCompleto(String(fiscalizacao.id));
    const contextoEntidade = await this.getContextoEntidade();

    const resolveMedia = (...candidatos: any[]) => {
      for (const candidato of candidatos) {
        if (candidato) return candidato;
      }
      return undefined;
    };

    return {
      tipo: "fiscalizacao",
      titulo: "Relatório de Fiscalização Ambiental - RFA",
      subtitulo: "",
      entidade: contextoEntidade.nome || (typeof fiscalizacao.entidade === "string" ? fiscalizacao.entidade : fiscalizacao.entidade?.nome) || "Prefeitura Municipal",
      entidadeImagem: resolveMedia(contextoEntidade.imagem, contextoEntidade.logo),
      entidadeLogo: resolveMedia(contextoEntidade.logo, contextoEntidade.imagem),
      dataGeracao: formatDate(fiscalizacao.updated_at),
      numero: `RFA Nº ${fiscalizacao.id}/${currentYear()}`,
      campos: [
        { label: "PERÍODO (INÍCIO / TÉRMINO)", value: `${formatDate(fiscalizacao.data_inicio)} a ${fiscalizacao.data_fim ? formatDate(fiscalizacao.data_fim) : "___/___/____"}`, destaque: true },
        { label: "2. IDENTIFICAÇÃO - Razão Social/Pessoa Física", value: getFiscalizadoNome(fiscalizacao.fiscalizado), destaque: true },
        { label: "Endereço para correspondência", value: getEnderecoFiscalizacao(fiscalizacao.endereco), destaque: true },
        { label: "Participantes da Inspeção", value: this.extrairParticipantes(detalheResponse), destaque: true },
        { label: "E-mail", value: fiscalizacao.fiscalizado?.usuario_sistema?.email || "__________________________________________________", destaque: true },
        { label: "3. LOCAL DA INSPEÇÃO (Rua, nº, bairro, localidade)", value: getEnderecoFiscalizacao(fiscalizacao.endereco), destaque: true },
        { label: "Município / UF", value: `${fiscalizacao.endereco?.cidade || '__________________'} / ${fiscalizacao.endereco?.estado || '___'}` },
        { label: "Coordenadas Geográficas (SIRGAS 2000)", value: getCoordenadasTexto(fiscalizacao.coordenadas) },
      ],
      secoes: [
        { titulo: "4. DESCRITIVO DA INSPEÇÃO", html: fiscalizacao.justificativa || "<br/><br/><br/>" },
        {
          titulo: "6. CONCLUSÃO E DESDOBRAMENTOS",
          html: this.extrairDesdobramentos(detalheResponse) || "<p><em>(Fazer uma síntese do item anterior e informar os desdobramentos, se houver)</em></p><br/><br/>"
        },
        {
          titulo: "7. CARACTERIZAÇÃO DA INFRAÇÃO",
          html: this.extrairCaracterizacaoInfracao(detalheResponse) || "<p><em>(Descrever a infração constatada, incluindo local, data e hora da constatação. Informar o enquadramento, a classificação e os critérios para gradação e aplicação da penalidade, conforme os artigos 257, 258, 249, 250 e 251, do Regulamento da Lei Estadual 10.431 de 20/12/2006, aprovado pelo Decreto Estadual 14.024 de 06/06/2012)</em></p><br/><br/>"
        },
        {
          titulo: "7.1 DISPOSITIVO NORMATIVO INFRINGIDO",
          html: this.extrairDispositivoNormativo(detalheResponse) ? `<p>${this.extrairDispositivoNormativo(detalheResponse)}</p>` : "<br/><br/>"
        },
        {
          titulo: "7.2 PRAZO PARA CORREÇÃO DA IRREGULARIDADE (Quando for o caso)",
          html: this.extrairPrazoCorrecao(detalheResponse) ? `<p>${this.extrairPrazoCorrecao(detalheResponse)}</p>` : "<br/><br/>"
        },
        {
          titulo: "8. Nº DO AUTO DE INFRAÇÃO/NOTIFICAÇÃO",
          html: this.extrairNumeroAuto(detalheResponse) ? `<p>${this.extrairNumeroAuto(detalheResponse)}</p>` : "<br/><br/>"
        },
        {
          titulo: "9. ANEXOS (Descrição dos anexos)",
          html: this.extrairDescricaoAnexos(detalheResponse) ? `<p>${this.extrairDescricaoAnexos(detalheResponse)}</p>` : "<br/><br/>"
        }
      ],
      assinaturas: [
        { nome: getTecnicoNome(fiscalizacao.responsavel), cargo: "Técnico(s) / Assinatura(s) / Carimbo(s)", declaracao: `DATA: ${formatDate(fiscalizacao.updated_at)}`, assinatura: contextoEntidade.assinaturaTecnico },
        { nome: "_________________________________", cargo: "Coordenador(a) / Diretor(a) / Assinatura(s) / Carimbo(s)" }
      ]
    };
  }

  private async montarAutoInfracao(fiscalizacao: any, id: string, itemId?: string | null): Promise<DocumentoFiscalizacaoExportData> {
    const lista = await this.autoInfracaoService.getAutosInfracao(id);
    const item = this.escolherItem(lista, itemId);
    if (!item) throw new Error("Auto não encontrado");

    const contextoEntidade = await this.getContextoEntidade();

    return {
      tipo: "auto-infracao",
      titulo: "Auto de Infração em Campo - AIC",
      subtitulo: "Fundamentação Legal: Art. 180, da Lei nº 10.431, de 20/12/2006, c/c do art. 248, do Regulamento Estadual nº 14.024/2012.",
      entidade: contextoEntidade.nome || fiscalizacao.entidade || "Prefeitura Municipal",
      entidadeImagem: contextoEntidade.imagem || contextoEntidade.logo,
      entidadeLogo: contextoEntidade.logo || contextoEntidade.imagem,
      dataGeracao: formatDate(item.data_lavratura),
      numero: `AI-${item.id}/${currentYear()}`,
      campos: this.getCamposPadrao(fiscalizacao),
      secoes: [
        {
          titulo: "Penalidade Aplicada e Infrações Constatadas",
          html: `
            <div style="display:flex; flex-wrap:wrap; gap: 20px; font-weight: bold; margin-bottom: 15px;">
              <div>[ X ] MULTA / ADVERTÊNCIA</div>
              <div>[ &nbsp; ] INTERDIÇÃO TEMPORÁRIA</div>
              <div>[ &nbsp; ] EMBARGO TEMPORÁRIO</div>
              <div>[ &nbsp; ] APREENSÃO</div>
            </div>
            <p><strong>Pelo que se segue (Infrações constatadas / material, equipamento, produto e/ou subproduto apreendidos):</strong></p>
            <p>${item.descricao_fatos || "<br/><br/><br/>"}</p>
          `
        },
        {
          titulo: "DISPOSIÇÃO NORMATIVA INFRINGIDA",
          html: `<p>${item.artigos_infraccionados || "<br/><br/>"}</p>`
        }
      ],
      avisoLegal: "Prazo para defesa junto ao órgão: 20 dias da ciência do Auto, de acordo com o Art. 192, I, da Lei nº 10.431 de 20/12/2006. Prazo para recurso: 20 dias da decisão de acordo com o Artigo 192, II, da mesma lei.",
      assinaturas: [
        { nome: getFiscalizadoNome(fiscalizacao.fiscalizado), cargo: "Representante da Empresa / Autuado", declaracao: "DECLARO QUE RECEBI A 1ª VIA DESTE AUTO." },
        { nome: getTecnicoNome(item.tecnico), cargo: "Autoridade Fiscalizadora", declaracao: "DECLARO QUE LAVREI ESTE AUTO EM DUAS VIAS DE IGUAL TEOR.", documento: "Matrícula: ____________", assinatura: contextoEntidade.assinaturaTecnico },
        { cargo: "Testemunha 1", documento: "CPF/RG: ___________________" },
        { cargo: "Testemunha 2", documento: "CPF/RG: ___________________" }
      ]
    };
  }

  private async montarAutoInterdicao(fiscalizacao: any, id: string, itemId?: string | null): Promise<DocumentoFiscalizacaoExportData> {
    const lista = await this.autoInterdicaoService.getAutosInterdicao(id);
    const item = this.escolherItem(lista, itemId);
    if (!item) throw new Error("Auto de interdição não encontrado");

    const contextoEntidade = await this.getContextoEntidade();

    return {
      tipo: "auto-interdicao",
      titulo: "Auto de Interdição / Embargo em Campo",
      subtitulo: "Lavratura de medida cautelar ambiental por descumprimento normativo ou risco de dano grave.",
      entidade: contextoEntidade.nome || fiscalizacao.entidade || "Prefeitura Municipal",
      entidadeImagem: contextoEntidade.imagem || contextoEntidade.logo,
      entidadeLogo: contextoEntidade.logo || contextoEntidade.imagem,
      dataGeracao: formatDate(item.data_interdicao),
      numero: `AE-${item.id}/${currentYear()}`,
      campos: this.getCamposPadrao(fiscalizacao),
      secoes: [
        {
          titulo: "Penalidade Aplicada e Escopo da Interdição / Embargo",
          html: `
            <div style="display:flex; flex-wrap:wrap; gap: 20px; font-weight: bold; margin-bottom: 15px;">
              <div>[ &nbsp; ] MULTA / ADVERTÊNCIA</div>
              <div>[ X ] INTERDIÇÃO TEMPORÁRIA</div>
              <div>[ X ] EMBARGO TEMPORÁRIO</div>
              <div>[ &nbsp; ] APREENSÃO</div>
            </div>
            <p><strong>Pelo que se segue (Escopo da interdição/embargo das atividades ou áreas):</strong></p>
            <p>${item.escopo_interdicao || "<br/><br/><br/>"}</p>
          `
        },
        {
          titulo: "MEDIDAS NECESSÁRIAS PARA REGULARIZAÇÃO",
          html: `<p>${item.medidas_necessarias || "<br/><br/>"}</p>
                 <br/><p><strong>Prazo estabelecido para regularização:</strong> ${formatDate(item.prazo_regularizacao)}</p>`
        }
      ],
      avisoLegal: "O descumprimento do presente Auto constitui crime ambiental, sujeitando o infrator às penalidades previstas na legislação vigente, incluindo multas diárias e responsabilização penal.",
      assinaturas: [
        { nome: getFiscalizadoNome(fiscalizacao.fiscalizado), cargo: "Representante da Empresa / Autuado", declaracao: "DECLARO QUE RECEBI A 1ª VIA DESTE AUTO." },
        { nome: getTecnicoNome(item.tecnico), cargo: "Autoridade Fiscalizadora", declaracao: "DECLARO QUE LAVREI ESTE AUTO EM DUAS VIAS DE IGUAL TEOR.", documento: "Matrícula: ____________", assinatura: contextoEntidade.assinaturaTecnico },
        { cargo: "Testemunha 1", documento: "CPF/RG: ___________________" },
        { cargo: "Testemunha 2", documento: "CPF/RG: ___________________" }
      ]
    };
  }

  private async montarTermoNotificacao(fiscalizacao: any, id: string, itemId?: string | null): Promise<DocumentoFiscalizacaoExportData> {
    const lista = await this.termoNotificacaoService.getTermosNotificacao(id);
    const item = this.escolherItem(lista, itemId);
    if (!item) throw new Error("Termo não encontrado");
    const textoNotificacao = [item.artigos_infraccionados, item.descricao_irregularidades]
      .filter(Boolean)
      .join("<br/><br/>");

    const contextoEntidade = await this.getContextoEntidade();

    return {
      tipo: "termo-notificacao",
      titulo: "Notificação em Campo - NC",
      subtitulo: "Notificação formal de exigências e adequações ambientais",
      entidade: contextoEntidade.nome || fiscalizacao.entidade || "Prefeitura Municipal",
      entidadeImagem: contextoEntidade.imagem || contextoEntidade.logo,
      entidadeLogo: contextoEntidade.logo || contextoEntidade.imagem,
      dataGeracao: formatDate(item.data_emissao),
      numero: `NC-${item.id}/${currentYear()}`,
      campos: this.getCamposPadrao(fiscalizacao),
      secoes: [{
        titulo: "Pela presente, fica notificado que o(a) supracitado(a) deverá:",
        html: `<p>${textoNotificacao || "<br/><br/><br/><br/>"}</p>`
      }],
      avisoLegal: `O não atendimento a esta notificação implicará na adoção das medidas legais cabíveis, conforme Art. 239, § 1º, do Regulamento da Lei 10.431 de 20/12/2006, aprovado pelo Decreto Estadual nº 14.024/2012.\n\nPRAZO PARA ATENDIMENTO: ${item.prazo_correcao ? formatDate(item.prazo_correcao) : '______ dias'}.`,
      assinaturas: [
        { nome: getFiscalizadoNome(fiscalizacao.fiscalizado), cargo: "Representante da Empresa / Notificado", declaracao: "DECLARO QUE RECEBI A 1ª VIA DESTA NOTIFICAÇÃO." },
        { nome: getTecnicoNome(item.tecnico), cargo: "Autoridade Fiscalizadora", declaracao: "DECLARO QUE EMITI ESTA NOTIFICAÇÃO EM DUAS VIAS DE IGUAL TEOR.", documento: "Matrícula: ____________", assinatura: contextoEntidade.assinaturaTecnico }
      ]
    };
  }

  private async montarTermoAdvertencia(fiscalizacao: any, id: string, itemId?: string | null): Promise<DocumentoFiscalizacaoExportData> {
    const lista = await this.termoAdvertenciaService.getTermosAdvertencia(id);
    const item = this.escolherItem(lista, itemId);
    if (!item) throw new Error("Termo não encontrado");

    const contextoEntidade = await this.getContextoEntidade();

    return {
      tipo: "termo-advertencia",
      titulo: "Termo de Advertência em Campo - TA",
      subtitulo: "Advertência formal por irregularidades identificadas na inspeção ambiental.",
      entidade: contextoEntidade.nome || fiscalizacao.entidade || "Prefeitura Municipal",
      entidadeImagem: contextoEntidade.imagem || contextoEntidade.logo,
      entidadeLogo: contextoEntidade.logo || contextoEntidade.imagem,
      dataGeracao: formatDate(item.data_emissao),
      numero: `TA-${item.id}/${currentYear()}`,
      campos: this.getCamposPadrao(fiscalizacao),
      secoes: [{
        titulo: "MOTIVO DA ADVERTÊNCIA / FUNDAMENTAÇÃO LEGAL",
        html: `<p>${item.fundamentacao_legal || "<br/><br/><br/><br/>"}</p>`
      }],
      avisoLegal: "Fica o infrator advertido de que a reincidência ou o descumprimento contínuo das normas ambientais vigentes o sujeitará às penalidades mais graves previstas na legislação ambiental, incluindo multas e embargos.",
      assinaturas: [
        { nome: getFiscalizadoNome(fiscalizacao.fiscalizado), cargo: "Representante da Empresa / Advertido", declaracao: "DECLARO QUE RECEBI A 1ª VIA DESTE TERMO DE ADVERTÊNCIA." },
        { nome: getTecnicoNome(item.tecnico), cargo: "Autoridade Fiscalizadora", declaracao: "DECLARO QUE LAVREI ESTE TERMO EM DUAS VIAS DE IGUAL TEOR.", documento: "Matrícula: ____________", assinatura: contextoEntidade.assinaturaTecnico }
      ]
    };
  }

  private async montarTermoApreensao(fiscalizacao: any, id: string, itemId?: string | null): Promise<DocumentoFiscalizacaoExportData> {
    const lista = await this.termoApreensaoService.getTermosApreensao(id);
    const item = this.escolherItem(lista, itemId);
    if (!item) throw new Error("Termo não encontrado");

    const contextoEntidade = await this.getContextoEntidade();
    const camposApreensao = this.getCamposPadrao(fiscalizacao);
    camposApreensao.push({
      label: "Local de Guarda dos Bens Apreendidos",
      value: item.local_guarda || "__________________________________________________",
      destaque: true
    });

    return {
      tipo: "termo-apreensao",
      titulo: "Termo de Apreensão e Depósito - TAD",
      subtitulo: "Apreensão cautelar de bens, equipamentos ou produtos provenientes de infração ambiental.",
      entidade: contextoEntidade.nome || fiscalizacao.entidade || "Prefeitura Municipal",
      entidadeImagem: contextoEntidade.imagem || contextoEntidade.logo,
      entidadeLogo: contextoEntidade.logo || contextoEntidade.imagem,
      dataGeracao: formatDate(item.data_apreensao),
      numero: `TAD-${item.id}/${currentYear()}`,
      campos: camposApreensao,
      secoes: [{
        titulo: "RELAÇÃO DE BENS APREENDIDOS",
        itens: (item.itens_apreendidos || []).map((i: IItemApreendido) => ({
          item: i.item,
          quantidade: i.quantidade || 1,
          descricao: i.descricao
        }))
      }],
      avisoLegal: "O presente termo é documento legal para o transporte dos bens apreendidos. Fica o depositário advertido que não poderá vender, emprestar ou usar os mencionados bens, zelando pelo seu bom estado de conservação. Art. 652 do Código Civil de 2002.",
      assinaturas: [
        { nome: "_________________________________", cargo: "Fiel Depositário", declaracao: "ASSUMO O ENCARGO DE FIEL DEPOSITÁRIO DOS BENS ACIMA LISTADOS.", documento: "CPF/RG: _______________" },
        { nome: getTecnicoNome(item.tecnico), cargo: "Autoridade Fiscalizadora", declaracao: "DECLARO QUE LAVREI ESTE TERMO EM DUAS VIAS DE IGUAL TEOR.", documento: "Matrícula: ____________", assinatura: contextoEntidade.assinaturaTecnico },
        { cargo: "Testemunha 1", documento: "CPF/RG: ___________________" },
        { cargo: "Testemunha 2", documento: "CPF/RG: ___________________" }
      ]
    };
  }

  private escolherItem<T extends { id: number }>(lista: T[], itemId?: string | null): T | null {
    if (!lista || lista.length === 0) return null;
    if (itemId) {
      const encontrado = lista.find(item => String(item.id) === String(itemId));
      if (encontrado) return encontrado;
    }
    return lista[lista.length - 1] || null;
  }
}

export const documentoFiscalizacaoService = new DocumentoFiscalizacaoService();