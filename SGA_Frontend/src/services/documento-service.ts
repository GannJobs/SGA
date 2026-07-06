import { api } from "@/services/Api";

export type MediaBackendValue =
  | string
  | {
      reference_id?: string;
      arquivo?: string;
      url?: string;
      path?: string;
      href?: string;
      nome?: string;
    }
  | null
  | undefined;

export interface DocumentoData {
  tipo: 'LICENÇA';
  numero: string;
  processo: string;
  parecerTecnico?: string;
  requerente: string;
  cpf?: string;
  cnpj?: string;
  cpfCnpj?: string;
  tipoLicenciamentoNome?: string;
  tipoCertidao?: string;
  tipoSupressao?: string;
  endereco: string;
  coordenadas?: string;
  categoriaAtividade?: string;
  atividadeLicenciada?: string;
  numero_ato?: string;
  areaTerreno?: string;
  apa?: boolean;
  validade?: string;
  condicionantes?: string[];
  legislacao?: string[];
  textoPadrao: string;
  textoFinal: string;
  dataDecisao: string;
  secretaria: {
    nome: string;
    sigla: string;
  };
  entidade: {
    nome: string;
    logo?: MediaBackendValue;
    imagem?: MediaBackendValue;
    descricao?: string;
  };
  secretario: {
    nome: string;
    cargo: string;
    matricula: string;
    assinatura?: MediaBackendValue;
  };
}

class DocumentoService {
  async gerarDocumento(id: string, tipo: string): Promise<DocumentoData> {
    try {
      const response = await api.get(`/api/fluxo/solicitacao/gerar_documento/?id=${id}&type=${tipo}`);

      return this.formatarDadosDocumento(response.data, tipo);
    } catch (error) {
      console.error('Erro ao buscar dados do documento:', error);
      throw new Error('Erro ao gerar documento. Verifique se a solicitação existe e está finalizada.');
    }
  }

  private formatarDadosDocumento(data: any, tipo: string): DocumentoData {
    const solicitacao = data.Solicitacao_data;

    if (!solicitacao || !solicitacao.id) {
      throw new Error('Dados da solicitação não encontrados');
    }

    const entidadeData = this.extrairDadosEntidade(data, tipo);
    const secretarioData = this.extrairDadosSecretario(data, tipo);
    const dataDecisao = this.extrairDataDecisao(data);
    const { cpf, cnpj, cpfCnpj } = this.extrairCpfCnpj(data, tipo);

    const baseData = {
      requerente: this.extrairRequerente(data, tipo),
      cpf,
      cnpj,
      cpfCnpj,
      endereco: this.formatarEndereco(solicitacao.endereco),
      coordenadas: this.formatarCoordenadas(solicitacao.coordenadas),
      dataDecisao: dataDecisao,
      numero_ato: this.extrairNumeroAto(data),

      apa: solicitacao.apa ?? undefined,
      secretaria: {
        nome: entidadeData.secretariaNome || 'Secretaria Municipal de Meio Ambiente',
        sigla: entidadeData.secretariaSigla || 'SEMMA'
      },
      entidade: {
        nome: entidadeData.nomeEntidade || 'Prefeitura Municipal',
        logo: entidadeData.logo,
        imagem: entidadeData.imagem,
        descricao: entidadeData.descricao
      },
      secretario: secretarioData
    };

    switch (tipo) {
      case '1': return this.formatarLicenciamento(data, baseData);
      default:
        throw new Error('Tipo de documento não suportado');
    }
  }

  private extrairDataDecisao(data: any): string {
    return data.Decisao_data.data_decisao;
  };

  private extrairDadosEntidade(data: any, tipo: string): {
    nomeEntidade: string;
    secretariaNome: string;
    secretariaSigla: string;
    logo?: MediaBackendValue;
    imagem?: MediaBackendValue;
    descricao?: string;
  } {
    const solicitacao = data.Solicitacao_data;
    if (!solicitacao?.entidade) {
      return {
        nomeEntidade: 'Prefeitura Municipal',
        secretariaNome: 'Secretaria Municipal de Meio Ambiente',
        secretariaSigla: 'SEMMA',
        logo: undefined,
        imagem: undefined,
        descricao: undefined
      };
    }

    const ent = solicitacao.entidade;
    return {
      nomeEntidade: ent.nome || 'Prefeitura Municipal',
      secretariaNome: ent.secretaria_nome || 'Secretaria Municipal de Meio Ambiente',
      secretariaSigla: ent.secreatria_sigla || 'SEMMA',
      logo: ent.logo,
      imagem: ent.imagem,
      descricao: ent.descricao
    };
  }

  private extrairDadosSecretario(data: any, tipo: string): {
    nome: string;
    cargo: string;
    matricula: string;
    assinatura?: MediaBackendValue;
  } {
    const solicitacao = data.Solicitacao_data;
    const secretarioInfo = {
      nome: 'Secretário Municipal',
      cargo: 'Secretário',
      matricula: '9447189',
      assinatura: undefined as string | undefined
    };

    if (solicitacao?.entidade) {
      const ent = solicitacao.entidade;
      secretarioInfo.nome = ent.nome_secretario || 'Secretário Municipal';
      secretarioInfo.cargo = `Secretário de ${ent.secretaria_nome || 'Meio Ambiente'}`;
      secretarioInfo.assinatura = ent.assinatura_secretario;
    }

    return secretarioInfo;
  }

  private extrairRequerente(data: any, tipo: string): string {
    const solicitacao = data.Solicitacao_data;

    if (solicitacao?.requerente) {
      return solicitacao.requerente;
    }

    if (data.Licenciamento_data?.requerente?.usuario_sistema) {
      const usuario = data.Licenciamento_data.requerente.usuario_sistema;
      return `${usuario.first_name} ${usuario.last_name}`.trim();
    }

    return 'Não informado';
  }

  private extrairCpfCnpj(data: any, tipo: string): { cpf?: string; cnpj?: string; cpfCnpj?: string } {
    if (data.Licenciamento_data?.requerente) {
      const contrib = data.Licenciamento_data.requerente;
      const cpf = contrib.cpf || undefined;
      const cnpj = contrib.cnpj || undefined;
      const combinado = cpf || cnpj || 'Não informado';
      return { cpf, cnpj, cpfCnpj: combinado };
    }
    return { cpf: undefined, cnpj: undefined, cpfCnpj: 'Não informado' };
  }

  private extrairNumeroAto(data: any): string | undefined {
    const candidatos = [
      data.Licenciamento_data?.numero_ato,
      data.Solicitacao_data?.numero_ato
    ];

    for (const valor of candidatos) {
      if (valor) return String(valor);
    }

    return undefined;
  }

  private formatarLicenciamento(data: any, baseData: any): DocumentoData {
    const licenciamento = data.Licenciamento_data;
    const parecer = data.Parecer_data;
    const condicionantes = data.Condicionantes_data || [];
    const solicitacao = data.Solicitacao_data;

    const validade = licenciamento?.vencimento || this.calcularValidade(solicitacao.created_at);
    const condicionantesFormatadas = this.formatarCondicionantes(condicionantes);
    const possuiCondicionantes = condicionantesFormatadas.length > 0;

    const textoBase = `O(A) Secretário(a) ${baseData.secretaria.nome}, no exercício de suas funções que lhe foi outorgada pela Lei Municipal nº 0619/2005, Lei Complementar nº 140/2011, Resolução CONAMA nº 237/97, Resolução CEPRAM nº 4579/2018, <strong>RESOLVE CONCEDER LICENÇA AMBIENTAL</strong>, mediante o cumprimento da legislação vigente`;
    const textoPadrao = possuiCondicionantes
      ? `${textoBase} e das seguintes condicionantes:`
      : `${textoBase}.`;

    const textoFinalBase = `Manter esta Licença, bem como cópias dos documentos relativos ao cumprimento das condicionantes acima citados, esteja disponível à fiscalização desta Secretaria e aos demais órgãos competentes.\n\nEsta Licença refere-se à análise ambiental, de competência dessa Secretaria, cabendo ao interessado obter Anuência e/ou Autorização das outras instâncias no Âmbito Federal ou Estadual quando couber, para que a mesma alcance seus efeitos legais.\n\nEsta Licença tem vigência a partir da data de sua emissão.`;
    const textoFinal = possuiCondicionantes
      ? `O descumprimento das condicionantes acima estabelecidas sujeitará ao infrator as penalidades previstas na Legislação Ambiental.\n\n${textoFinalBase}`
      : textoFinalBase;

    return {
      ...baseData,
      tipo: 'LICENÇA',
      tipoLicenciamentoNome: licenciamento?.tipo_nome,
      numero: `${licenciamento?.codigo_interno || solicitacao.id}/${new Date().getFullYear()}`,
      processo: `${licenciamento?.codigo_interno || solicitacao.id}/${new Date().getFullYear()}`,
      parecerTecnico: parecer && parecer.length > 0 ? `${parecer[0].id}/${new Date().getFullYear()}` : undefined,
      categoriaAtividade: licenciamento?.classe || 'Não informado',
      atividadeLicenciada: licenciamento?.atividade?.classe?.nome || licenciamento?.atividade?.codigo || 'Não informado',
      areaTerreno: solicitacao?.area_total ? `${solicitacao.area_total} m²` : undefined,
      validade,
      condicionantes: condicionantesFormatadas,
      legislacao: [
        'Lei Municipal nº 0619/2005',
        'Lei Complementar nº 140/2011',
        'Resolução CONAMA nº 237/97',
        'Resolução CEPRAM nº 4579/2018'
      ],
      textoPadrao,
      textoFinal
    };
  }

  private formatarCondicionantes(condicionantesData: any[]): string[] {
    if (!condicionantesData || condicionantesData.length === 0) {
      return [];
    }

    return condicionantesData.map(cond => {
      const condicionante = cond.condicionante;
      const prazo = cond.prazo;
      let texto = condicionante.descricao || condicionante.titulo || 'Condicionante não especificada';
      if (prazo) texto += ` (Prazo: ${prazo} dias)`;
      return texto;
    });
  }

  private formatarEndereco(endereco: any): string {
    if (!endereco) return 'Endereço não informado';
    if (typeof endereco === 'string') return endereco;

    const partes = [
      endereco.logradouro,
      endereco.numero,
      endereco.complemento,
      endereco.bairro,
      endereco.cidade?.nome,
      endereco.estado?.nome,
      endereco.cep ? `CEP: ${endereco.cep}` : null
    ].filter(Boolean);

    return partes.join(', ');
  }

  private formatarCoordenadas(coordenadas: any): string | undefined {
    if (!coordenadas) return undefined;
    if (typeof coordenadas === 'string') return coordenadas;

    if (coordenadas.latitude && coordenadas.longitude) {
      return `Lat: ${coordenadas.latitude}, Long: ${coordenadas.longitude}`;
    }

    if (coordenadas.lat && coordenadas.long) {
      return `Lat: ${coordenadas.lat}, Long: ${coordenadas.long}`;
    }

    return undefined;
  }

  private calcularValidade(dataCriacao: string, meses: number = 12): string {
    try {
      const partes = dataCriacao.split('/');
      if (partes.length === 3) {
        const data = new Date(parseInt(partes[2]), parseInt(partes[1]) - 1, parseInt(partes[0]));
        data.setMonth(data.getMonth() + meses);
        return data.toLocaleDateString('pt-BR');
      }

      const data = new Date(dataCriacao);
      if (!isNaN(data.getTime())) {
        data.setMonth(data.getMonth() + meses);
        return data.toLocaleDateString('pt-BR');
      }

      const hoje = new Date();
      hoje.setMonth(hoje.getMonth() + meses);
      return hoje.toLocaleDateString('pt-BR');
    } catch {
      const hoje = new Date();
      hoje.setMonth(hoje.getMonth() + meses);
      return hoje.toLocaleDateString('pt-BR');
    }
  }

  private getCondicionantesDispensa(): string[] {
    return [
      "Manter atualizado o registro das quantidades produzidas diariamente e mensalmente.",
      "Em caso de aumento da produção, protocolar pedido de modificação de processo.",
      "Manter sistema de umidificação das áreas de manuseio e transporte de agregados.",
      "Comprovar regularização junto ao Corpo de Bombeiros Militar da Bahia.",
      "Cumprir integralmente o estabelecido pelo INEMA quanto à outorga de uso de recursos hídricos.",
      "Realizar destinação final dos resíduos comuns por meio da coleta municipal regular."
    ];
  }

  private formatarTipoCertidao(tipo?: number | string): string {
    if (!tipo) return 'Não informado';
    const tipoNum = typeof tipo === 'string' ? parseInt(tipo, 10) : tipo;
    switch (tipoNum) {
      case 1:
        return 'Urbano';
      case 2:
        return 'Rural';
      default:
        return 'Não informado';
    }
  }

  private formatarTipoSupressao(tipo?: number | string): string {
    if (!tipo) return 'Não informado';
    const tipoNum = typeof tipo === 'string' ? parseInt(tipo, 10) : tipo;
    switch (tipoNum) {
      case 1:
        return 'Limpeza de Pastos';
      case 2:
        return 'Supressão de Árvore';
      case 3:
        return 'Queima Controlada';
      default:
        return 'Não informado';
    }
  }
}

export const documentoService = new DocumentoService();