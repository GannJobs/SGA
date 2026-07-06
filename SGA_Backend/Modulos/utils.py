from Usuarios.utils import UsuarioData
from Solicitacao.models import ContatoSolicitacao, Solicitacao
from datetime import datetime
from rest_framework.response import Response
from rest_framework import status

from .models import Decisao

def criar_decisao(tipo=None, id_processo=None, aprovado=None, justificativa=None, autor=None):
    decisao = Decisao.objects.create(
        tipo=tipo,
        id_processo=id_processo,
        aprovado=aprovado,
        justificativa=justificativa,
        autor=autor
    )
    return decisao

def atualizar_decisao(decisao_id, aprovado, justificativa):
    try:
        decisao = Decisao.objects.get(id=decisao_id)
        decisao.aprovado = aprovado
        decisao.justificativa = justificativa
        decisao.save()
        return decisao
    except Decisao.DoesNotExist:
        return None
    
def buscar_decisao(codigo, tipo):
    try:
        decisao = Decisao.objects.get(id_processo=codigo, tipo=tipo)
        return decisao
    except Decisao.DoesNotExist:
        return None
    
def sincronizar_processo(
    request,
    *,
    modelo,
    serializer_class,
    tipo_solicitacao: int,
    filtro_solicitacao: str = "solicitacao_id__in",
    filtros_extras: dict = None
):

    user = UsuarioData(request.user)
    filtros_extras = filtros_extras or {}

    if user['role'] == 2:
        solicitacoes = Solicitacao.objects.filter(
            entidade=user['entidade'], tipo=tipo_solicitacao
        ).values_list('id', flat=True)
    else:
        contato = ContatoSolicitacao.objects.filter(
            usuario=user['usuario']
        ).values_list('solicitacao_id', flat=True)
        solicitacoes = Solicitacao.objects.filter(
            id__in=contato, tipo=tipo_solicitacao
        ).values_list('id', flat=True)

    queryset = modelo.objects.filter(
        **{filtro_solicitacao: solicitacoes},
        **filtros_extras
    ).distinct()

    serializer = serializer_class(queryset, many=True)

    return Response({
        "resumo": {
            "enviados_pelo_app": 0,
            "atualizados_no_servidor": 0,
            "ignorados_por_conflito": [],
            "erros": []
        },
        "dados_servidor": serializer.data,
        "timestamp_servidor": datetime.now().isoformat(),
        "ultimo_sincronismo_considerado": request.data.get('ultimo_sincronismo')
    }, status=status.HTTP_200_OK)

from Licenciamento.models import LicenciamentoAmbiental

from Licenciamento.serializer import LicenciamentoAmbientalSerializer

PROCESSO_MAP = {
    1: (LicenciamentoAmbiental,   LicenciamentoAmbientalSerializer,    "Licenciamento Ambiental")
}
 
 
def get_processo(tipo: int, id_processo: int):
    entry = PROCESSO_MAP.get(tipo)
    if not entry:
        return None
    model, _, _ = entry
    return model.objects.filter(codigo_interno=id_processo).first()
 
 
def get_processo_serializado(tipo: int, id_processo: int, context=None):
    entry = PROCESSO_MAP.get(tipo)
    if not entry:
        return None, None
    model, serializer_class, _ = entry
    instance = model.objects.filter(codigo_interno=id_processo).first()
    if not instance:
        return None, None
    data = serializer_class(instance, context=context or {}).data
    return instance, data
 
 
def get_label_processo(tipo: int) -> str:
    entry = PROCESSO_MAP.get(tipo)
    return entry[2] if entry else "Processo"