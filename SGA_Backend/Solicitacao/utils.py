from .models import SolicitacaoRelacionamentos, Solicitacao, ContatoSolicitacao

TIPO_PROCESSO_MAP = {
    1: ('licenciamento', 'LicenciamentoAmbiental'),
}

def obter_processo_solicitacao(solicitacao):
    related_name, label = TIPO_PROCESSO_MAP.get(solicitacao.tipo, (None, None))
    if not related_name:
        return None

    manager = getattr(solicitacao, related_name, None)
    if manager is None:
        return None

    processo = manager.first()
    if not processo:
        return None

    return {
        'id_processo': processo.codigo_interno,
        'tipo_processo': solicitacao.tipo,
        'label': label,
        'status': processo.status,
    }

def obter_relacionamentos_processo(processo):
    solicitacao = processo.solicitacao

    relacionamento = {
        'solicitacao_antiga': None,
        'solicitacoes_novas': [],
        'pai': {
            'id_solicitacao': solicitacao.id,
            'tipo': solicitacao.tipo,
            'status': solicitacao.status,
        },
        'filho': None,
        'contexto': 'processo',
    }

    rel_como_nova = SolicitacaoRelacionamentos.objects.filter(nova=solicitacao).first()
    if rel_como_nova:
        antiga = rel_como_nova.antiga
        relacionamento['solicitacao_antiga'] = {
            'id_solicitacao': antiga.id,
            'tipo': antiga.tipo,
            'status': antiga.status,
            **(obter_processo_solicitacao(antiga) or {}),
        }

    rels_como_antiga = SolicitacaoRelacionamentos.objects.filter(antiga=solicitacao)
    for rel in rels_como_antiga:
        nova = rel.nova
        relacionamento['solicitacoes_novas'].append({
            'id_solicitacao': nova.id,
            'tipo': nova.tipo,
            'status': nova.status,
            **(obter_processo_solicitacao(nova) or {}),
        })

    return relacionamento

def obter_relacionamentos_solicitacao(solicitacao):
    relacionamento = {
        'solicitacao_antiga': None,
        'solicitacoes_novas': [],
        'pai': None,
        'filho': None,
        'contexto': 'solicitacao',
    }

    processo_atual = obter_processo_solicitacao(solicitacao)
    if processo_atual:
        relacionamento['filho'] = {
            'id_solicitacao': solicitacao.id,
            **processo_atual,
        }

    rel_como_nova = SolicitacaoRelacionamentos.objects.filter(nova=solicitacao).first()
    if rel_como_nova:
        antiga = rel_como_nova.antiga
        relacionamento['solicitacao_antiga'] = {
            'id_solicitacao': antiga.id,
            'tipo': antiga.tipo,
            'status': antiga.status,
            **(obter_processo_solicitacao(antiga) or {}),
        }

    rels_como_antiga = SolicitacaoRelacionamentos.objects.filter(antiga=solicitacao)
    for rel in rels_como_antiga:
        nova = rel.nova
        relacionamento['solicitacoes_novas'].append({
            'id_solicitacao': nova.id,
            'tipo': nova.tipo,
            'status': nova.status,
            **(obter_processo_solicitacao(nova) or {}),
        })

    return relacionamento

def escopo_listagem_tecnico(user_data, tipo_solicitacao=None):
    entidade = user_data['entidade']
    usuario = user_data['usuario']

    base_entidade = Solicitacao.objects.filter(entidade=entidade)

    if tipo_solicitacao is not None:
        base_entidade = base_entidade.filter(tipo=tipo_solicitacao)

    ids_entidade = set(base_entidade.values_list('id', flat=True))

    base_meus = Solicitacao.objects.filter(
        id__in=ContatoSolicitacao.objects
            .filter(usuario=usuario, tipo__in=[1, 2])
            .values_list('solicitacao_id', flat=True)
    )
    if tipo_solicitacao is not None:
        base_meus = base_meus.filter(tipo=tipo_solicitacao)

    ids_meus = set(base_meus.values_list('id', flat=True))

    return ids_entidade, ids_meus