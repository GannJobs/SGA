import { api } from "@/services/Api";

export interface ParecerTecnicoData {
  tipoProcesso: 'LICENCIAMENTO';
  numeroParecer: string;
  processo: string;
  numeroProcesso: string;
  objetivo: string;
  requerente: {
    razaoSocial: string;
    documento: string;
    tipoDocumento: 'CPF' | 'CNPJ';
    representanteLegal: string;
  };
  empreendimento: {
    nome: string;
    endereco: string;
    coordenadas: string;
    profissionalResponsavel: string;
    profissao: string;
    registro: string;
  };
  atividade: {
    id?: string;
    divisao: string;
    grupo: string;
    codigo: string;
    descricao: string;
    classe?: string;
    nivel?: string;
  };
  porte: {
    tamanho: string;
    texto: string;
  };
  potencialPoluidor: string;
  fases: string[];
  fasesSelecionadas?: string[];
  vistoriaTecnica?: {
    data: string;
    profissionais: Array<{
      nome: string;
      profissao: string;
      cargo: string;
    }>;
    observacoes: string;
    contatoRelacionado: string;
  };
  documentacaoAnalisada: string[];
  parecerTecnico: {
    objetivo: string;
    caracterizacao: string;
    observacoes: string;
    impactosAmbientais?: string;
    parecerFinal: string;
  };
  condicionantes: Array<{
    descricao: string;
    prazo: string;
  }>;
  entidade: {
    nome: string;
    descricao?: string;
    secretariaNome: string;
    secretariaSigla: string;
    nome_secretario?: string;
    logo?: string;
    imagem?: string;
    assinaturaSecretario?: string;
  };
  assinaturas?: {
    tecnico?: string | null;
    secretario?: string | null;
  };
  coautores?: Array<{
    nome: string;
    assinatura?: string | null;
  }>;
  isAutorizacao?: boolean;
  isDispensa?: boolean;
  temVistoriaTecnica?: boolean;
}

class ParecerTecnicoService {
  async gerarParecerTecnico(parecerId: string): Promise<ParecerTecnicoData> {
    try {
      const response = await api.get(`/api/fluxo/pareceres/${parecerId}/`);
      const parecerData = response.data;

      return this.formatarDadosParecer(parecerData);
    } catch (error) {
      console.error('Erro ao buscar dados do parecer:', error);
      throw new Error('Erro ao gerar parecer técnico. Verifique se o parecer existe.');
    }
  }

  private formatarDadosParecer(parecerData: any): ParecerTecnicoData {
    const parecer = parecerData.Parecer;
    const processoInfo = this.extrairProcessoInfo(parecer);
    const atividadeInfo = this.extrairAtividadeInfo(parecer);
    const enderecoFormatado = this.formatarEndereco(processoInfo.solicitacao.endereco);
    const coordenadasFormatadas = this.formatarCoordenadas(processoInfo.solicitacao.coordenadas);
    const documentacaoAnalisada = this.formatarDocumentacaoAnalisada(parecerData);
    const condicionantes = this.formatarCondicionantes(parecerData.Condicionantes);

    const tipoProcesso = 'LICENCIAMENTO';
    const temVistoriaTecnica = processoInfo.tipo === 'licenciamento' && parecerData.Vistoria_Tecnica;

    const entidadeData = this.extrairDadosEntidade(parecer);

    const coautores =
      (parecer?.coautores || []).map((c: any) => {
        const nome =
          c?.autor?.nome_fantasia ||
          (c?.autor?.usuario_sistema?.first_name || c?.autor?.usuario_sistema?.last_name
            ? `${c?.autor?.usuario_sistema?.first_name ?? ''} ${c?.autor?.usuario_sistema?.last_name ?? ''}`.trim()
            : '') ||
          c?.autor?.cpf ||
          'Coautor';

        return {
          nome,
          assinatura: c?.assinatura ?? null,
        };
      });

    const requerenteData = this.extrairDadosRequerente(processoInfo);

    const vistoriaData = temVistoriaTecnica ? this.extrairDadosVistoria(parecerData.Vistoria_Tecnica) : undefined;

    const fasesApi: string[] = Array.isArray(parecer.fase_empreendimento)
      ? parecer.fase_empreendimento.filter((f: any) => typeof f === 'string' && f.trim() !== '')
      : [];

    let fasesSelecionadas = fasesApi.map((f) => f.toLowerCase());

    if (fasesSelecionadas.length === 0) {
      fasesSelecionadas = ['localizacao', 'implantacao', 'operacao'];
    }

    const fases = fasesApi.length > 0 ? fasesApi : ['localizacao', 'implantacao', 'operacao'];

    const numeroProcesso =
      processoInfo?.codigo ??
      processoInfo?.codigo_interno ??
      processoInfo?.id ??
      'Não informado';

    return {
      tipoProcesso: tipoProcesso,
      numeroParecer: `${parecer.id.toString().padStart(3, '0')}-${new Date().getFullYear()}`,
      processo: `${'LIC-'}${processoInfo.codigo_interno ?? processoInfo.codigo ?? processoInfo.id ?? 'Não informado'}/${new Date().getFullYear()}`,
      numeroProcesso: String(numeroProcesso),
      objetivo: this.gerarObjetivo(parecer, processoInfo, atividadeInfo),

      requerente: requerenteData,

      empreendimento: {
        nome: atividadeInfo.nome,
        endereco: enderecoFormatado,
        coordenadas: coordenadasFormatadas,
        profissionalResponsavel: `${parecer.autor.usuario_sistema.first_name} ${parecer.autor.usuario_sistema.last_name}`.trim(),
        profissao: 'Técnico Ambiental',
        registro: parecer.autor.cpf || 'Registro não informado'
      },

      atividade: {
        id: atividadeInfo.id,
        divisao: atividadeInfo.divisao,
        grupo: atividadeInfo.grupo,
        codigo: atividadeInfo.codigo,
        descricao: atividadeInfo.descricao,
        classe: atividadeInfo.classe,
        nivel: atividadeInfo.nivel
      },

      porte: {
        tamanho: this.determinarPorte(processoInfo),
        texto: this.getPorteTexto(processoInfo)
      },

      potencialPoluidor: this.determinarPotencialPoluidor(processoInfo),

      fases,
      fasesSelecionadas,

      vistoriaTecnica: vistoriaData,

      documentacaoAnalisada: documentacaoAnalisada,

      parecerTecnico: {
        objetivo: this.gerarObjetivoParecer(parecer, processoInfo, atividadeInfo),
        caracterizacao: this.gerarCaracterizacao(parecer, processoInfo, atividadeInfo),
        observacoes: parecer.observacoes || 'Nenhuma observação registrada.',
        parecerFinal: parecer.parecer_final || this.gerarParecerFinalPadrao(parecer, processoInfo)
      },

      condicionantes: condicionantes,

      entidade: {
        nome: parecer.entidade?.nome,
        descricao: parecer.entidade?.descricao,
        secretariaNome: entidadeData.secretariaNome,
        secretariaSigla: entidadeData.secretariaSigla,
        nome_secretario: entidadeData.nome_secretario,
        logo: entidadeData.logo,
        imagem: entidadeData.imagem,
        assinaturaSecretario: entidadeData.assinaturaSecretario
      },

      assinaturas: {
        tecnico: parecer.autor?.assinatura || null,
        secretario: parecer.entidade?.assinatura_secretario || null
      },

      coautores,
      temVistoriaTecnica: temVistoriaTecnica
    };
  }

  private extrairDadosEntidade(parecer: any) {
    if (parecer.entidade && typeof parecer.entidade === 'object') {
      const ent = parecer.entidade;
      return {
        nome: ent.nome || 'Município',
        descricao: ent.descricao || '',
        secretariaNome: ent.secretaria_nome || 'Secretaria Municipal de Meio Ambiente',
        secretariaSigla: ent.secreatria_sigla || 'SEMAT',
        nome_secretario: ent.nome_secretario || '',
        logo: ent.logo || '',
        imagem: ent.imagem || '',
        assinaturaSecretario: ent.assinatura_secretario || ''
      };
    }

    return {
      nome: 'Município',
      descricao: '',
      secretariaNome: 'Secretaria Municipal de Meio Ambiente',
      secretariaSigla: 'SEMAT',
      nome_secretario: '',
      logo: '',
      imagem: '',
      assinaturaSecretario: ''
    };
  }

  private extrairDadosRequerente(processoInfo: any) {
    const requerente = processoInfo.requerente;
    const solicitacao = processoInfo.solicitacao;

    let documento = 'Não informado';
    let tipoDocumento: 'CPF' | 'CNPJ' = 'CPF';
    let representanteLegal = 'Não informado';
    let razaoSocial = solicitacao.requerente;

    if (requerente) {

      if (requerente.cnpj) {
        documento = requerente.cnpj;
        tipoDocumento = 'CNPJ';
        representanteLegal = `${requerente.usuario_sistema.first_name} ${requerente.usuario_sistema.last_name}`.trim();
      } else if (requerente.cpf) {
        documento = requerente.cpf;
        tipoDocumento = 'CPF';
        representanteLegal = `${requerente.usuario_sistema.first_name} ${requerente.usuario_sistema.last_name}`.trim();
      }
    } else {

      const docMatch = solicitacao.requerente.match(/(\d{11}|\d{14})/);
      if (docMatch) {
        documento = docMatch[0];
        tipoDocumento = documento.length === 11 ? 'CPF' : 'CNPJ';
      }
    }

    return {
      razaoSocial,
      documento,
      tipoDocumento,
      representanteLegal
    };
  }

  private extrairDadosVistoria(vistoriaData: any) {
    if (!vistoriaData) return undefined;

    const profissionais = [{
      nome: vistoriaData.autor_nome || 'Não informado',
      profissao: 'Técnico de Vistoria',
      cargo: 'Técnico SGA'
    }];

    if (vistoriaData.checklist_preenchido) {
      try {
        const checklist = JSON.parse(vistoriaData.checklist_preenchido);

      } catch (error) {
        console.error('Erro ao parsear checklist da vistoria:', error);
      }
    }

    return {
      data: vistoriaData.data_vistoria ? new Date(vistoriaData.data_vistoria).toLocaleDateString('pt-BR') : 'Data não informada',
      profissionais,
      observacoes: vistoriaData.observacoes || 'Nenhuma observação registrada na vistoria.',
      contatoRelacionado: vistoriaData.contato_relacionado || 'Não informado'
    };
  }

  private extrairProcessoInfo(parecer: any) {
    if (parecer?.processo) {
      const processo = parecer.processo;
      const tipo = Number(parecer.tipo);

      return 'licenciamento';
    }

    if (parecer.licenciamento) {
      return {
        ...parecer.licenciamento,
        tipo: 'licenciamento'
      };
    }
    throw new Error('Tipo de processo não identificado');
  }

  private extrairAtividadeInfo(parecer: any) {
    if (parecer.licenciamento?.atividade) {
      const atividade = parecer.licenciamento.atividade;
      const grupo = typeof atividade.grupo === 'object' ? atividade.grupo?.nome : atividade.grupo;

      return {
        nome: `${atividade.classe?.nome || 'Atividade'}`,
        divisao: atividade.classe?.nome || 'Não informado',
        grupo: grupo || 'Não informado',
        codigo: atividade.codigo || 'Não informado',
        id: atividade.id,
        descricao: `${grupo || 'Atividade'} - (Resolução CEPRAM nº 4.579/2018)`,
        classe: parecer.licenciamento.classe,
        nivel: atividade.nivel
      };
    }

    return {
      nome: 'Atividade não especificada',
      divisao: 'Não informado',
      grupo: 'Não informado',
      codigo: 'Não informado',
      descricao: 'Descrição não disponível'
    };
  }

  private determinarPorte(processoInfo: any): string {
    if (processoInfo.tipo === 'licenciamento') {
      switch (processoInfo.porte) {
        case 'P': return 'Pequeno';
        case 'M': return 'Médio';
        case 'G': return 'Grande';
        default: return 'Pequeno';
      }
    }
    return 'Pequeno';
  }

  private getPorteTexto(processoInfo: any): string {
    const porte = this.determinarPorte(processoInfo);
    return `( ) Micro ( ${porte === 'Pequeno' ? 'X' : ' '} ) Pequeno ( ${porte === 'Médio' ? 'X' : ' '} ) Médio ( ${porte === 'Grande' ? 'X' : ' '} ) Grande ( ) Excepcional`;
  }

  private determinarPotencialPoluidor(processoInfo: any): string {
    if (processoInfo.tipo === 'licenciamento') {
      const classe = processoInfo.classe;
      if (['C1', 'C2', 'C3'].includes(classe)) return 'Pequeno';
      if (['C4', 'C5'].includes(classe)) return 'Médio';
      if (['C6', 'C7'].includes(classe)) return 'Alto';
    }
    return 'Médio';
  }

  private formatarEndereco(endereco: any): string {
    if (!endereco) return 'Endereço não informado';

    return `${endereco.logradouro}, ${endereco.numero}, ${endereco.bairro}, ${endereco.cidade?.nome || ''} - ${endereco.estado?.nome || ''}, CEP: ${endereco.cep}`;
  }

  private formatarCoordenadas(coordenadas: any): string {
    if (!coordenadas) return 'Não Consta Coordenadas nos Documentos apresentados';

    if (coordenadas.latitude && coordenadas.longitude) {
      return `Lat: ${coordenadas.latitude}, Long: ${coordenadas.longitude}`;
    }

    if (coordenadas.lat && coordenadas.long) {
      return `Lat: ${coordenadas.lat}, Long: ${coordenadas.long}`;
    }

    return 'Coordenadas não formatadas';
  }

  private formatarDocumentacaoAnalisada(parecerData: any): string[] {
    const documentacao = [];

    if (parecerData['Documentacao analisada'] && Array.isArray(parecerData['Documentacao analisada'])) {
      parecerData['Documentacao analisada'].forEach((doc: any) => {
        documentacao.push(doc.item);
      });
    }

    if (parecerData['Documentacao Apensada'] && Array.isArray(parecerData['Documentacao Apensada'])) {
      parecerData['Documentacao Apensada'].forEach((doc: any) => {
        documentacao.push(`${doc.item} (Apensado)`);
      });
    }

    if (documentacao.length === 0) {
      documentacao.push(
        'Requerimento',
        'Cadastro Nacional de Pessoa Jurídica',
        'Documentos do empreendedor/representante legal',
        'Roteiro de Caracterização do Empreendimento (RCE)',
        'Anotação de Responsabilidade Técnica (ART)'
      );
    }

    return documentacao;
  }

  private formatarCondicionantes(condicionantesData: any[]): Array<{ descricao: string, prazo: string }> {
    if (!condicionantesData || !Array.isArray(condicionantesData)) {
      return this.gerarCondicionantesPadrao();
    }

    return condicionantesData.map(cond => ({
      descricao: cond.condicionante.descricao || cond.condicionante.titulo,
      prazo: cond.prazo ? `${cond.prazo} dias` : 'Imediato'
    }));
  }

  private gerarProfissionaisAnalise(parecer: any, vistoria: any) {
    const profissionais = [{
      nome: `${parecer.autor.usuario_sistema.first_name} ${parecer.autor.usuario_sistema.last_name}`.trim(),
      profissao: 'Engenheiro Ambiental',
      cargo: 'Técnico SGA'
    }];

    if (vistoria && vistoria.autor_nome) {
      profissionais.push({
        nome: vistoria.autor_nome,
        profissao: 'Técnico de Vistoria',
        cargo: 'Técnico SGA'
      });
    } else {

      profissionais.push({
        nome: 'Aliton Trindade Bahia Neto',
        profissao: 'Biólogo',
        cargo: 'Técnico SGA'
      });
    }

    return profissionais;
  }

  private gerarObjetivo(parecer: any, processoInfo: any, atividadeInfo: any): string {
    if (parecer.licenciamento) {
      return 'Licença Ambiental';
    } else {
      return 'Processo Ambiental';
    }
  }

  private gerarObjetivoParecer(parecer: any, processoInfo: any, atividadeInfo: any): string {
    const endereco = this.formatarEndereco(processoInfo.solicitacao.endereco);
    const tipoProcesso = 'Licença Simplificada - LS';

    return `Este parecer visa subsidiar o julgamento do pedido de ${tipoProcesso} para a atividade de ${atividadeInfo.nome} da ${processoInfo.solicitacao.requerente} localizada na ${endereco}.`;
  }

  private gerarCaracterizacao(parecer: any, processoInfo: any, atividadeInfo: any): string {
    let caracterizacao = '';

    if (processoInfo.tipo === 'licenciamento') {
      const area = processoInfo.area_total ? `${parseFloat(processoInfo.area_total).toLocaleString('pt-BR')} m²` : 'Área não especificada';
      caracterizacao = `A presente atividade de ${atividadeInfo.nome.toLowerCase()} tem uma área de ${area}. `;
    }

    if (processoInfo.tipo === 'licenciamento') {
      caracterizacao += `A atividade proposta foi enquadrada de acordo com informações apresentadas pelo empreendedor e conforme disposto na Resolução CEPRAM Nº 4.579/2018 como ${atividadeInfo.divisao} - ${atividadeInfo.grupo}, sendo a atividade de ${this.determinarPorte(processoInfo).toLowerCase()} porte com ${this.determinarPotencialPoluidor(processoInfo).toLowerCase()} potencial poluidor.`;
    }

    return caracterizacao;
  }

  private gerarImpactosAmbientais(parecer: any, processoInfo: any): string {
    if (!parecer.licenciamento) return '';

    const classe = processoInfo.classe;
    const nivel = parecer.licenciamento.atividade?.nivel || 'Não informado';

    return `A atividade em questão consiste em ${this.determinarPorte(processoInfo).toLowerCase()} porte, classificada na Classe ${classe} (${nivel}), caracterizando-se como uma atividade de ${this.determinarPotencialPoluidor(processoInfo).toLowerCase()} impacto potencial conforme Resolução CEPRAM nº 4.579/2018. Os impactos ambientais potenciais relacionados são passíveis de controle mediante a adoção de medidas preventivas e mitigadoras adequadas.`;
  }

  private gerarParecerFinalPadrao(parecer: any, processoInfo: any): string {
    const tipo = 'Licenciamento Simplificado';

    const verbo = 'implantação';

    return `Trata-se de análise técnica referente ao processo de requisição de ${tipo}, visando à ${verbo} das atividades pelo empreendimento, conforme as informações e documentos constantes nos autos do processo.

  Após a devida instrução processual, constatou-se que a atividade em questão mantém características compatíveis com a legislação ambiental vigente. A área de intervenção encontra-se devidamente regularizada, não havendo registro de passivos ambientais relevantes nem de inconformidades com a legislação ambiental.

  Considerando que o empreendimento não apresenta conflitos socioambientais significativos e a área avaliada apresenta características adequadas, a equipe técnica é favorável ao deferimento com a aplicação das condicionantes estabelecidas.`;
  }

  private gerarCondicionantesPadrao() {
    return [
      { descricao: "Apresentar à SEMAT as devidas correções do RCE, com numeração das páginas, coordenadas da área e polígono conforme sugerido", prazo: "Imediato" },
      { descricao: "Especificar no PRAD um cronograma de execução contendo as devidas etapas do processo/método adotado", prazo: "45 dias" },
      { descricao: "Assinar junto à SEMAT o Termo de Responsabilidade Ambiental – TRA", prazo: "Imediato" },
      { descricao: "Estabelecer faixa mínima de proteção entre a borda das florestas adjacente e o limite da área de intervenção", prazo: "Imediato" }
    ];
  }
}

export const parecerTecnicoService = new ParecerTecnicoService();