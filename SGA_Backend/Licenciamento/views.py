from rest_framework import viewsets, status
from rest_framework.decorators import action
from django.db.models import Prefetch
from rest_framework.response import Response
from Entidade.models import EntidadeUsuario, Entidade
from Solicitacao.views import _verificar_acesso_processo
from Usuarios.utils import UsuarioData, papel_efetivo
from Usuarios.models import Usuario
from .models import (
    LicenciamentoAmbiental
)
from .serializer import (
    LicenciamentoAmbientalSerializer, LicenciamentoSyncSerializer
)
from Auxiliares.models import Atividade, Divisao, Grupo, Condicionante
from Solicitacao.models import ContatoSolicitacao
from Logs.models import Logs
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.authentication import JWTAuthentication
from Auxiliares.utils import formatar_texto, notification, return_prazo
from Fiscalizacao.models import Fiscalizacao
from datetime import timezone, timedelta, datetime
from Modulos.utils import criar_decisao, atualizar_decisao, buscar_decisao, sincronizar_processo
from Modulos.serializer import DecisaoSerializer
from Solicitacao.models import ContatoSolicitacao, CondicionanteProcesso, SolicitacaoMapeamento, Solicitacao
from Solicitacao.serializer import CondicionanteProcessoSerializer, SolicitacaoMapeamentoSerializer
from Solicitacao.utils import obter_relacionamentos_processo
from Auxiliares.models import PaginacaoPersonalizada

from django.db.models import Case, When, Value, IntegerField, Q
from Solicitacao.utils import escopo_listagem_tecnico

class LicenciamentoAmbientalViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    authentication_classes = (JWTAuthentication,)
    queryset = LicenciamentoAmbiental.objects.all()
    serializer_class = LicenciamentoAmbientalSerializer

    @action(detail=False, methods=['get'])
    def enquadramentos(self, request):
        import re as _re

        entidade_id_raw = (
            request.query_params.get("entidade_id")
            or request.query_params.get("id")
        )

        entidade = None
        if entidade_id_raw not in (None, "", "null"):
            try:
                entidade = Entidade.objects.get(id=int(entidade_id_raw))
            except (Entidade.DoesNotExist, ValueError, TypeError):
                entidade = None

        def _norm_codigo(c):
            if c is None:
                return ""
            return _re.sub(r"\s+", "", str(c)).upper()

        if entidade:
            atividades_entidade = list(Atividade.objects.filter(entidade=entidade))
        else:
            atividades_entidade = []

        codigos_customizados_norm = {
            _norm_codigo(a.codigo) for a in atividades_entidade if a.codigo
        }

        todas_padrao = Atividade.objects.filter(entidade__isnull=True)
        atividades_padrao = [
            a for a in todas_padrao
            if _norm_codigo(a.codigo) not in codigos_customizados_norm
        ]

        ids_finais = (
            [a.id for a in atividades_padrao]
            + [a.id for a in atividades_entidade]
        )

        atividades_base = (
            Atividade.objects
            .filter(id__in=ids_finais)
            .select_related('classe', 'grupo', 'grupo__Divisao', 'entidade')
            .prefetch_related('tipologias_atividade__tipologia')
            .order_by('grupo__Divisao_id', 'grupo_id', 'codigo')
        )

        if atividades_entidade:
            for a in atividades_entidade[:10]:
                pass
            if len(atividades_entidade) > 10:
                pass
        for a in todas_padrao:
            if _norm_codigo(a.codigo) == "A2.2.1":
                ja_excluido = _norm_codigo(a.codigo) in codigos_customizados_norm
        for a in atividades_entidade:
            if _norm_codigo(a.codigo) == "A2.2.1":
                pass

        resultado = []
        divisoes_ids = atividades_base.values_list(
            'grupo__Divisao_id', flat=True
        ).distinct()
        divisoes = Divisao.objects.filter(id__in=divisoes_ids).order_by('codigo')

        for div in divisoes:
            div_data = {"id": div.id, "nome": div.nome, "grupos": []}

            grupos_ids = atividades_base.filter(
                grupo__Divisao=div
            ).values_list('grupo_id', flat=True).distinct()
            grupos = Grupo.objects.filter(id__in=grupos_ids).order_by('codigo')

            for grupo in grupos:
                grupo_data = {"id": grupo.id, "nome": grupo.nome, "atividades": []}

                for atv in atividades_base.filter(grupo=grupo):
                    atividade_data = {
                        "id":                  atv.id,
                        "codigo":              atv.codigo,
                        "classes_licenciadas": atv.nivel,
                        "subclasse":           None,
                        "unidade_medida":      atv.unidade,
                        "medidas":             atv.porte,
                        "ppg":                 atv.ppg,
                        "entidade_id":         atv.entidade.id if atv.entidade else None,
                        "entidade_nome":       atv.entidade.nome if atv.entidade else None,
                        "tipologias":          [],
                    }

                    if atv.classe:
                        atividade_data["subclasse"] = {
                            "id": atv.classe.id,
                            "nome": atv.classe.nome,
                        }

                    for ta in atv.tipologias_atividade.all():
                        if ta.tipologia:
                            atividade_data["tipologias"].append({
                                "id": ta.tipologia.id,
                                "nome": ta.tipologia.nome,
                            })

                    grupo_data["atividades"].append(atividade_data)

                if grupo_data["atividades"]:
                    div_data["grupos"].append(grupo_data)

            if div_data["grupos"]:
                resultado.append(div_data)

        return Response(resultado)
    
    @action(detail=False, methods=['post'])
    def enquadramento_licenca(self, request):
        atividade_id = request.data.get("atividade_id")
        valor        = request.data.get("valor")
        entidade_id  = request.data.get("entidade_id")

        if atividade_id is None or valor is None:
            return Response({"error": "atividade_id e valor são obrigatórios"}, status=400)

        try:
            atividade = Atividade.objects.get(id=atividade_id)
        except Atividade.DoesNotExist:
            return Response({"error": "Atividade não encontrada"}, status=404)

        try:
            valor = float(request.data.get("valor"))
        except (TypeError, ValueError):
            return Response({"error": "valor deve ser numérico"}, status=400)

        categorias = atividade.porte

        PORTE_MATRIZ = {
            "Micro":    "P",
            "Pequeno":  "P",
            "Médio":    "M",
            "Grande":   "G",
            "Macro":    "G",
        }

        porte_tamanho = None
        menor_minimo  = None

        for cat in categorias:
            minimo  = float(cat["min"]) if cat.get("min") is not None else None
            maximo  = float(cat["max"]) if cat.get("max") is not None else None
            tamanho = cat.get("tamanho", "").strip().title()

            limite_inferior = minimo if minimo is not None else 0.0
            if menor_minimo is None or limite_inferior < menor_minimo:
                menor_minimo = limite_inferior

            if minimo is not None and maximo is not None:
                if minimo <= valor <= maximo:
                    porte_tamanho = tamanho
                    break
            elif minimo is None and maximo is not None:
                if valor <= maximo:
                    porte_tamanho = tamanho
                    break
            elif minimo is not None and maximo is None:
                if valor >= minimo:
                    porte_tamanho = tamanho
                    break

        if porte_tamanho is None:
            if menor_minimo is not None and valor < menor_minimo:
                return Response({
                    "classe":  None,
                    "porte":   None,
                    "obs": "Deve ser feito um pedido de dispensa pois a quantidade não se adequa ao mínimo do CEPRAM."
                })
            return Response({"error": "Não foi possível determinar o porte para o valor informado."}, status=400)

        chave_porte = PORTE_MATRIZ.get(porte_tamanho)
        if not chave_porte:
            return Response({"error": f"Porte '{porte_tamanho}' não reconhecido."}, status=400)

        matriz = {
            "P": {"P": 1, "M": 2, "A": 4},
            "M": {"P": 2, "M": 3, "A": 5},
            "G": {"P": 4, "M": 5, "A": 6},
        }

        ppg = atividade.ppg.strip().upper()
        potencial = matriz.get(chave_porte, {}).get(ppg)

        if potencial is None:
            return Response({"error": f"PPG '{ppg}' inválido para o porte '{porte_tamanho}'."}, status=400)

        if potencial == 6:
            return Response({
                "classe": None,
                "porte":  porte_tamanho,
                "obs": "Deve ser feito o pedido junto ao estado pelo INEMA."
            })

        classe_resultante = f"C{potencial}"

        niveis_atividade = [n.strip() for n in atividade.nivel.split(",")] if atividade.nivel else []

        if classe_resultante not in niveis_atividade:
            numeros = []
            for n in niveis_atividade:
                try:
                    numeros.append(int(n.replace("C", "").strip()))
                except ValueError:
                    pass
            
            classe_max_atividade = f"C{max(numeros)}" if numeros else "desconhecida"

            return Response({
                "classe": None,
                "porte":  porte_tamanho,
                "obs": (
                    f"Esta atividade não pode ser licenciada na classe {classe_resultante}. "
                    f"Para o porte '{porte_tamanho}' com PPG '{ppg}', o enquadramento resultaria em {classe_resultante}, "
                    f"mas esta atividade só é licenciável até {classe_max_atividade}. "
                    f"Deve ser feito o pedido junto ao estado pelo INEMA."
                )
            })

        if entidade_id:
            try:
                from Entidade.models import Entidade
                entidade = Entidade.objects.get(id=entidade_id)
                classe_maxima_raw = getattr(entidade, 'nivel', 5)
                if isinstance(classe_maxima_raw, str):
                    classe_maxima = int(classe_maxima_raw.replace("C", "").strip())
                else:
                    classe_maxima = int(classe_maxima_raw)
                numero_classe = int(classe_resultante[1])
                if numero_classe > classe_maxima:
                    return Response({
                        "classe": None,
                        "porte":  porte_tamanho,
                        "obs": f"Esta classe ({classe_resultante}) não pode ser licenciada pelo município "
                            f"(classe máxima: C{classe_maxima}). Deve ser feito o pedido junto ao estado pelo INEMA."
                    })
            except Entidade.DoesNotExist:
                return Response({"error": "Entidade não encontrada para o ID fornecido."}, status=404)

        return Response({
            "classe":             classe_resultante,
            "porte":              porte_tamanho,
            "potencial_poluidor": ppg,
            "unidade_medida":     atividade.unidade,
            "obs": "A classe no qual seu empreendimento se enquadra pode ser Licenciada!"
        })

    def list(self, request):
        user = UsuarioData(request.user)
        queryset_base = LicenciamentoAmbiental.objects.select_related(
            'solicitacao', 'requerente', 'entidade'
        )

        if user['role'] == 2:
            ids_entidade, ids_meus = escopo_listagem_tecnico(user, tipo_solicitacao=1)

            query_set = queryset_base.filter(
                Q(solicitacao_id__in=ids_entidade) | Q(solicitacao_id__in=ids_meus)
            ).annotate(
                is_meu=Case(
                    When(solicitacao_id__in=ids_meus, then=Value(1)),
                    default=Value(0),
                    output_field=IntegerField(),
                )
            ).order_by('-is_meu', '-codigo_interno').distinct()

            base_contagens = queryset_base.filter(solicitacao_id__in=ids_entidade)
        else:
            contato = ContatoSolicitacao.objects.filter(
                usuario=user['usuario']
            ).values_list('solicitacao_id', flat=True)
            solicitacoes = Solicitacao.objects.filter(id__in=contato, tipo=1).values_list('id', flat=True)
            query_set = queryset_base.filter(solicitacao_id__in=solicitacoes).order_by('-codigo_interno').distinct()
            base_contagens = query_set

        contagens = {
            'total': base_contagens.count(),
            'aprovadas': base_contagens.filter(status='Deferido').count(),
            'analise': base_contagens.filter(status='Em Análise').count(),
            'rejeitadas': base_contagens.filter(status='Indeferido').count(),
        }

        paginator = PaginacaoPersonalizada()
        result_page = paginator.paginate_queryset(query_set, request)
        serial = LicenciamentoAmbientalSerializer(result_page, many=True)
        response = paginator.get_paginated_response(serial.data)
        response.data.update(contagens)
        return response
        
    def retrieve(self, request, pk):
        user = UsuarioData(request.user)
        try:
            licenciamento = LicenciamentoAmbiental.objects.get(codigo_interno=pk)
            serial_mapeamento = SolicitacaoMapeamentoSerializer(SolicitacaoMapeamento.objects.filter(solicitacao=licenciamento.solicitacao), many=True)
            relacionamento = obter_relacionamentos_processo(licenciamento)
        except LicenciamentoAmbiental.DoesNotExist:
            return Response({"Mensagem": "Licenciamento não encontrado"}, status=status.HTTP_204_NO_CONTENT)

        if not _verificar_acesso_processo(user, licenciamento.solicitacao):
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        papel = papel_efetivo(
            user,
            licenciamento.solicitacao.entidade
        )

        serial = LicenciamentoAmbientalSerializer(licenciamento)
        return Response({
            "Licenciamento": serial.data,
            "relacionamento": relacionamento,
            "mapeamento": serial_mapeamento.data,
            "papel_no_processo": papel,
        }, status=status.HTTP_200_OK)

        
    @action(detail=False, methods=['post'])
    def sincronizar(self, request):
        return sincronizar_processo(
            request,
            modelo=LicenciamentoAmbiental,
            serializer_class=LicenciamentoSyncSerializer,
            tipo_solicitacao=1,
        )