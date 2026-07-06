from django.shortcuts import get_object_or_404
from rest_framework import viewsets, status
from rest_framework.decorators import APIView, action
from rest_framework.response import Response
from Entidade.models import EntidadeUsuario
from Modulos.utils import sincronizar_processo
from Solicitacao.utils import obter_processo_solicitacao
from Usuarios.utils import UsuarioData

from datetime import datetime
from Usuarios.models import Usuario
from django.utils import timezone
from .models import (
    Tipologia, Condicionante, GrupoCondicionante, Anexo, Checklist
)
from .serializer import (
    CondicionanteSerializer, ChecklistSerializer, TipologiaSerializer, TipologiaCondicionanteSerializer, GrupoCondicionanteSerializer
)
from Solicitacao.models import RelatorioCondicionante, CondicionanteProcesso, ContatoSolicitacao, Solicitacao, PagamentoTaxa, SolicitacaoEnquadramento, DilacaoRelatorioCondicionante
from Solicitacao.serializer import CondicionanteProcessoSerializer, RelatorioCondicionanteSerializer, SolicitacaoSerializer, DilacaoRelatorioCondicionanteSerializer
from Modulos.models import ParecerTecnico
from Modulos.serializer import ParecerTecnicoSerializer

from Licenciamento.models import LicenciamentoAmbiental
from Licenciamento.serializer import LicenciamentoAmbientalSerializer, LicenciamentoSyncSerializer

from Fiscalizacao.serializer import FiscalizacaoSerializer
from Fiscalizacao.models import ContatoFiscalizacao, Fiscalizacao

from Logs.models import Logs
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.authentication import JWTAuthentication
from Licenciamento.models import LicenciamentoAmbiental

from .utils import notification
from django.db.models import Prefetch
import unicodedata
from django.db.models import Q 
from django.db.models import Sum, Count, F
from Auxiliares.models import PaginacaoPersonalizada
from django.conf import settings
from django.http import StreamingHttpResponse
import requests
from email.message import Message
from urllib.parse import unquote

PROCESSO_MAP = {
    1: {
        'modelo': LicenciamentoAmbiental,
        'serializer': LicenciamentoSyncSerializer,
        'nome': "Licenciamento Ambiental",
        'filtro_solicitacao': 'solicitacao_id__in'
    },
}

def normalizar(txt):
    return ''.join(c for c in unicodedata.normalize('NFD', txt)
                  if unicodedata.category(c) != 'Mn').lower()

class GeralViewSet(viewsets.ModelViewSet):
    serializer_class = ChecklistSerializer
    permission_classes = (IsAuthenticated,)
    authentication_classes = (JWTAuthentication,)

    @action(detail=False, methods=['post'], url_path='sincronizar-tudo')
    def sincronizar_tudo(self, request):
        resultados = {}
        resumo_consolidado = {
            "total_por_tipo": {},
            "total_geral_enviados_pelo_app": 0,
            "total_geral_atualizados_no_servidor": 0,
            "erros_por_tipo": {},
            "timestamp_servidor": datetime.now().isoformat()
        }
        
        ultimo_sincronismo = request.data.get('ultimo_sincronismo')
        
        for tipo, config in PROCESSO_MAP.items():
            try:
                response = sincronizar_processo(
                    request,
                    modelo=config['modelo'],
                    serializer_class=config['serializer'],
                    tipo_solicitacao=tipo,
                    filtro_solicitacao=config.get('filtro_solicitacao', 'solicitacao_id__in'),
                    filtros_extras=config.get('filtros_extras', None)
                )
                
                resultados[config['nome']] = {
                    "status": "sucesso",
                    "dados_servidor": response.data.get('dados_servidor', []),
                    "quantidade": len(response.data.get('dados_servidor', []))
                }
                
                resumo_consolidado["total_por_tipo"][config['nome']] = {
                    "enviados_pelo_app": response.data.get('resumo', {}).get('enviados_pelo_app', 0),
                    "atualizados_no_servidor": response.data.get('resumo', {}).get('atualizados_no_servidor', 0),
                    "total_no_servidor": len(response.data.get('dados_servidor', []))
                }
                
                resumo_consolidado["total_geral_enviados_pelo_app"] += response.data.get('resumo', {}).get('enviados_pelo_app', 0)
                resumo_consolidado["total_geral_atualizados_no_servidor"] += response.data.get('resumo', {}).get('atualizados_no_servidor', 0)
                
            except Exception as e:
                resultados[config['nome']] = {
                    "status": "erro",
                    "erro": str(e)
                }
                resumo_consolidado["erros_por_tipo"][config['nome']] = str(e)
        
        return Response({
            "resumo_consolidado": resumo_consolidado,
            "detalhes_por_tipo": resultados,
            "timestamp_servidor": datetime.now().isoformat(),
            "ultimo_sincronismo_considerado": ultimo_sincronismo
        }, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'])
    def pesquisa(self, request):
        tipo = request.query_params.get('tipo')
        tipoS = request.query_params.get('tipoS')
        parametro = request.query_params.get('parametro', '').strip()
        status_filtro = request.query_params.get('status', '').strip()
        user = UsuarioData(request.user)
        
        if tipo is None:
            return Response({"error": "O parâmetro 'tipo' é obrigatório."}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            tipo = int(tipo)
        except ValueError:
            return Response({"error": "Tipo deve ser um número."}, status=status.HTTP_400_BAD_REQUEST)

        tipos_solicitacao = []
        if tipo == 0 and tipoS:
            try:
                tipos_solicitacao = [int(t.strip()) for t in tipoS.split(',') if t.strip().isdigit()]
                tipos_validos = [0, 1, 2, 3, 4, 5, 6]
                tipos_solicitacao = [t for t in tipos_solicitacao if t in tipos_validos]
                
                if not tipos_solicitacao:
                    return Response({
                        "error": "Nenhum tipo de solicitação válido fornecido. Use valores entre 0 e 6 separados por vírgula."
                    }, status=status.HTTP_400_BAD_REQUEST)
            except ValueError:
                return Response({
                    "error": "Formato inválido para tipoS. Use números separados por vírgula (ex: tipoS=1,2,3)"
                }, status=status.HTTP_400_BAD_REQUEST)

        filtro_combinado = Q()

        if parametro:
            def limpar_documento(doc):
                if doc:
                    return doc.replace('.', '').replace('-', '').replace('/', '')
                return doc
            
            parametro_limpo = limpar_documento(parametro)
            
            if tipo == 0:
                filtro_combinado = (
                    Q(id__icontains=parametro) |
                    Q(requerente__usuario_sistema__first_name__icontains=parametro) |
                    Q(requerente__usuario_sistema__last_name__icontains=parametro) |
                    Q(requerente__nome_fantasia__icontains=parametro) |
                    Q(requerente__cpf__icontains=parametro_limpo) |
                    Q(requerente__cnpj__icontains=parametro_limpo)
                )
                
                if parametro.isdigit():
                    filtro_combinado |= Q(id=parametro)
                    
            elif tipo == 1:
                filtro_combinado = (
                    Q(codigo_interno__icontains=parametro) |
                    Q(requerente__cpf__icontains=parametro_limpo) |
                    Q(requerente__cnpj__icontains=parametro_limpo) |
                    Q(requerente__usuario_sistema__first_name__icontains=parametro) |
                    Q(requerente__usuario_sistema__last_name__icontains=parametro) |
                    Q(requerente__nome_fantasia__icontains=parametro) |
                    Q(entidade__nome__icontains=parametro)
                )
                
            elif tipo == -1:
                filtro_combinado = (
                    Q(id__icontains=parametro) |
                    Q(numero_parecer__icontains=parametro) |
                    Q(autor__usuario_sistema__first_name__icontains=parametro) |
                    Q(autor__usuario_sistema__last_name__icontains=parametro) |
                    Q(entidade__nome__icontains=parametro)
                )
                
            elif tipo == -2:
                filtro_combinado = (
                    Q(id__icontains=parametro) |
                    Q(fiscalizado__usuario_sistema__first_name__icontains=parametro) |
                    Q(fiscalizado__usuario_sistema__last_name__icontains=parametro) |
                    Q(responsavel__usuario_sistema__first_name__icontains=parametro) |
                    Q(responsavel__usuario_sistema__last_name__icontains=parametro) |
                    Q(entidade__nome__icontains=parametro)
                )
                
            else:
                filtro_combinado = (
                    Q(codigo_interno__icontains=parametro) |
                    Q(requerente__usuario_sistema__first_name__icontains=parametro) |
                    Q(requerente__usuario_sistema__last_name__icontains=parametro) |
                    Q(requerente__nome_fantasia__icontains=parametro) |
                    Q(requerente__cpf__icontains=parametro_limpo) |
                    Q(requerente__cnpj__icontains=parametro_limpo) |
                    Q(entidade__nome__icontains=parametro)
                )

        match tipo:
            case 0:
                if parametro:
                    queryset = Solicitacao.objects.filter(filtro_combinado)
                else:
                    queryset = Solicitacao.objects.all()
                
                if tipos_solicitacao:
                    queryset = queryset.filter(tipo__in=tipos_solicitacao)
                
                serializer_class = SolicitacaoSerializer
                
            case 1:
                if parametro:
                    queryset = LicenciamentoAmbiental.objects.filter(filtro_combinado)
                else:
                    queryset = LicenciamentoAmbiental.objects.all()
                serializer_class = LicenciamentoAmbientalSerializer
                
            case -1:
                if parametro:
                    queryset = ParecerTecnico.objects.filter(filtro_combinado)
                else:
                    queryset = ParecerTecnico.objects.all()
                serializer_class = ParecerTecnicoSerializer
                
            case -2:
                if parametro:
                    queryset = Fiscalizacao.objects.filter(filtro_combinado)
                else:
                    queryset = Fiscalizacao.objects.all()
                serializer_class = FiscalizacaoSerializer
                
            case _:
                return Response({"error": "Tipo não suportado"}, status=status.HTTP_404_NOT_FOUND)

        mapa_status = {
            'deferida': 'Deferido',
            'deferido': 'Deferido',
            'Deferida': 'Deferido',
            'Deferido': 'Deferido',
            'indeferida': 'Indeferido',
            'indeferido': 'Indeferido',
            'Indeferida': 'Indeferido',
            'Indeferido': 'Indeferido',
            'em análise': 'Em Análise',
            'em analise': 'Em Análise',
            'Em análise': 'Em Análise',
            'Em Analise': 'Em Análise',
            'Em Análise': 'Em Análise',
            'Em Análise': 'Em Análise',
            'vencida': 'Vencida',
            'vencido': 'Vencida',
            'expirada': 'Expirada',
            'expirado': 'Expirada',
            'em renovação': 'Em Renovação',
            'em renovacao': 'Em Renovação',
            'cancelada': 'Cancelado',
            'cancelado': 'Cancelado',
            'todos os status': None
        }

        if status_filtro and status_filtro.lower() != "todos os status":
            status_base = mapa_status.get(status_filtro.lower())
            if status_base and hasattr(queryset.model, 'status'):
                queryset = queryset.filter(status__icontains=status_base)

        if user['role'] == 2:
            if tipo == 0:
                queryset = queryset.filter(entidade=user['entidade'])
            elif tipo == -1:
                queryset = queryset.filter(entidade=user['entidade'])
            elif tipo == -2:
                ids_compartilhadas = ContatoFiscalizacao.objects.filter(
                    entidade=user['entidade']
                ).values_list('fiscalizacao_id', flat=True)
                queryset = queryset.filter(
                    Q(entidade=user['entidade']) | Q(id__in=ids_compartilhadas)
                )
            elif hasattr(queryset.model, 'solicitacao'):
                ids_solicitacao = Solicitacao.objects.filter(
                    entidade=user['entidade']
                ).values_list('id', flat=True)
                queryset = queryset.filter(solicitacao_id__in=ids_solicitacao)
            elif hasattr(queryset.model, 'entidade'):
                queryset = queryset.filter(entidade=user['entidade'])
        else:
            ids_solicitacao = ContatoSolicitacao.objects.filter(
                usuario=user['usuario']
            ).values_list('solicitacao_id', flat=True)

            if tipo == 0:
                queryset = queryset.filter(id__in=ids_solicitacao)
            elif tipo == -1:
                queryset = queryset.filter(
                    Q(licenciamento__solicitacao_id__in=ids_solicitacao)
                )
            elif tipo == -2:
                queryset = queryset.filter(fiscalizado=user['usuario'])
            elif hasattr(queryset.model, 'solicitacao'):
                queryset = queryset.filter(solicitacao_id__in=ids_solicitacao)
            else:
                queryset = queryset.none()

        paginator = PaginacaoPersonalizada()
        
        try:
            page_size = request.query_params.get('quantidade_por_pagina', 10)
            page_size = int(page_size)
            if page_size > 0:
                paginator.page_size = min(page_size, paginator.max_page_size)
        except (ValueError, TypeError):
            pass
        
        if hasattr(queryset.model, 'created_at'):
            queryset = queryset.distinct().order_by('-created_at')
        elif hasattr(queryset.model, 'id'):
            queryset = queryset.distinct().order_by('-id')
        elif hasattr(queryset.model, 'codigo_interno'):
            queryset = queryset.distinct().order_by('-codigo_interno')
        
        try:
            result_page = paginator.paginate_queryset(queryset, request)
            
            if result_page is not None:
                serial = serializer_class(result_page, many=True, context={'request': request})
                
                response_data = {
                    'pagina': paginator.page.number,
                    'total_pagina': paginator.page.paginator.num_pages,
                    'quantidade_por_pagina': paginator.page.paginator.per_page,
                    'total_objetos': paginator.page.paginator.count,
                    'tipos_filtrados': tipos_solicitacao if tipos_solicitacao else "todos",
                    'objetos': serial.data
                }
                
                return Response(response_data)
            else:
                serial = serializer_class(queryset[:100], many=True, context={'request': request})
                return Response({
                    'pagina': 1,
                    'total_pagina': 1,
                    'quantidade_por_pagina': len(serial.data),
                    'total_objetos': queryset.count(),
                    'tipos_filtrados': tipos_solicitacao if tipos_solicitacao else "todos",
                    'objetos': serial.data,
                    'aviso': 'Paginação não aplicada - limite de 100 resultados'
                })
                
        except Exception as e:
            import traceback
            traceback.print_exc()
            
            serial = serializer_class(queryset[:50], many=True, context={'request': request})
            return Response({
                'pagina': 1,
                'total_pagina': 1,
                'quantidade_por_pagina': len(serial.data),
                'total_objetos': queryset.count(),
                'tipos_filtrados': tipos_solicitacao if tipos_solicitacao else "todos",
                'objetos': serial.data,
                'erro_paginacao': str(e)
            })

class ChecklistViewSet(viewsets.ModelViewSet):
    queryset = Checklist.objects.all()
    serializer_class = ChecklistSerializer
    permission_classes = (IsAuthenticated,)
    authentication_classes = (JWTAuthentication,)

    def list(self, request):
        usuario = Usuario.objects.get(usuario_sistema=request.user)
        entidade = EntidadeUsuario.objects.get(usuario=usuario).entidade
        checklists = Checklist.objects.filter(entidade=entidade)
        return Response(ChecklistSerializer(checklists, many=True).data)
    
    def create(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
        usuario = Usuario.objects.get(usuario_sistema=request.user)
        entidade = EntidadeUsuario.objects.get(usuario=usuario).entidade
        data = request.data
        Checklist.objects.create(
            entidade=entidade,
            nome=data.get('nome'),
            descricao=data.get('descricao'),
            checklist=data.get('checklist')
        )
        return Response({'status': 'success'}, status=status.HTTP_201_CREATED)
    
    def update(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
        checklist = get_object_or_404(Checklist, pk=pk)
        data = request.data
        checklist.nome = data.get('nome', checklist.nome)
        checklist.descricao = data.get('descricao', checklist.descricao)
        checklist.checklist = data.get('checklist', checklist.checklist)
        checklist.save()

        return Response({'status': 'updated'}, status=status.HTTP_200_OK)
    
    def delete(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
        
        checklist = get_object_or_404(Checklist, pk=pk)
        nome = checklist.nome
        checklist.delete()

        return Response({'status': 'deleted'}, status=status.HTTP_200_OK)
    
class CondicionanteViewSet(viewsets.ModelViewSet):
    queryset = Condicionante.objects.all()
    serializer_class = CondicionanteSerializer
    permission_classes = (IsAuthenticated,)
    authentication_classes = (JWTAuthentication,)
    
    def list(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
        
        condicionantes = Condicionante.objects.filter(entidade=user['entidade'])
        return Response(CondicionanteSerializer(condicionantes, many=True).data)

    def partial_update(self, request, pk=None):
        condicionante = Condicionante.objects.get(id=pk)
        CondicionanteSerializer(condicionante, data=request.data, partial=True).is_valid(raise_exception=True)
        return Response({'status': 'updated'}, status=status.HTTP_200_OK)
    
    def create(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
        grupo_id = request.data.get('grupo')
        grupo = None
        if grupo_id:
            grupo = GrupoCondicionante.objects.get(id=grupo_id)

        tipologia_id = request.data.get('tipologia')
        tipologia = None
        if tipologia_id:
            tipologia = Tipologia.objects.get(id=tipologia_id)
    
        Condicionante.objects.create(
            tipologia=tipologia,
            grupo=grupo,
            titulo=request.data.get('titulo'),
            descricao=request.data.get('descricao'),
            entidade=user['entidade']
        )
        return Response({'status': 'created'}, status=status.HTTP_201_CREATED)
    
    def delete(self, request, pk=None):
        condicionante = Condicionante.objects.get(id=pk)
        condicionante.delete()
        return Response({'status': 'deleted'}, status=status.HTTP_204_NO_CONTENT)
    
    @action(detail=False, methods=['post'])
    def tipologia(self, request):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            Tipologia.objects.create(
                nome=request.data.get('nome')
            )
            return Response({'status': 'created'}, status=status.HTTP_201_CREATED)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
    @action(detail=False, methods=['get'])
    def tipologias(self, request):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            tipol = Tipologia.objects.all()
            serial = TipologiaSerializer(tipol, many=True)
            return Response({'tipologias': serial.data}, status=status.HTTP_201_CREATED)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
    @action(detail=False, methods=['get'])
    def tipologias_condicionantes(self, request):
        user_data = UsuarioData(request.user)
        if user_data['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
        
        condicionantes_queriset = Condicionante.objects.all()
        condicionantes_queriset = condicionantes_queriset.filter(entidade=user_data['entidade'])

        queryset = Tipologia.objects.prefetch_related(
            Prefetch('condicionante_set', queryset=condicionantes_queriset, to_attr='condicionantes_filtradas')
        ).all()

        lista_ordenada = sorted(queryset, key=lambda x: normalizar(x.nome))
        serializer = TipologiaCondicionanteSerializer(lista_ordenada, many=True)
        return Response({'tipologias': serializer.data}, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['post'])
    def adicionar_condicionante(self, request, pk=None):
        tipo = request.data.get('tipo')
        id = request.data.get('id')
        user = UsuarioData(request.user)
        
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        condicionantes_data = request.data.get('condicionante_id', [])
        
        if not isinstance(condicionantes_data, list):
            return Response(
                {"Mensagem": "condicionantes deve ser uma lista de objetos com id e prazo"}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if not condicionantes_data:
            return Response(
                {"Mensagem": "A lista de condicionantes não pode estar vazia"}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        if tipo == 1:
            processo = LicenciamentoAmbiental.objects.get(codigo_interno=id)
        else:
            return Response(
                {"Mensagem": "Tipo de processo inválido"}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        for item in condicionantes_data:
            if not isinstance(item, dict) or 'id' not in item or 'prazo' not in item:
                return Response(
                    {"Mensagem": "Cada item deve ser um objeto com id e prazo"}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            condicionante_id = item['id']
            prazo = item['prazo']
            
            try:
                condicionante = Condicionante.objects.get(id=condicionante_id)
                
                CondicionanteProcesso.objects.create(
                    codigo=id,
                    tipo=tipo,
                    condicionante=condicionante,
                    prazo=prazo
                )
            except Condicionante.DoesNotExist:
                return Response(
                    {"Mensagem": f"Condicionante com id {condicionante_id} não encontrada"}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

        Logs.objects.create(
            solicitacao=processo.solicitacao,
            tecnico=user['usuario'],
            requerente=None,
            procurador=None,
            estagio=2,
            acao=1,
            descricao='Condicionante(s) adicionada(s) pelo técnico.'
        )

        vinculos = ContatoSolicitacao.objects.filter(solicitacao=processo.solicitacao, entidade=None)
        contatos = []

        for obj in vinculos:
            if obj.tipo < 3:
                contatos.append(obj.usuario)

        notification(
            contatos, 
            processo.solicitacao.entidade, 
            'Foi adicionada uma nova condicionante na sua autorização ambiental, acesse o sistema para mais informações.', 
            2
        )
        
        return Response(
            {'Mensagem': f'{len(condicionantes_data)} condicionante(s) adicionada(s) com sucesso'}, 
            status=status.HTTP_201_CREATED
        )

    @action(detail=False, methods=['get'])
    def grupos(self, request):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            grupos = GrupoCondicionante.objects.filter(entidade=user['entidade'])
            serial = GrupoCondicionanteSerializer(grupos, many=True)
            return Response({'grupos': serial.data}, status=status.HTTP_201_CREATED)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
    @action(detail=False, methods=['post'])
    def criar_grupo(self, request):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            GrupoCondicionante.objects.create(
                nome=request.data.get('nome'),
                entidade=user['entidade']
            )
            return Response({'status': 'created'}, status=status.HTTP_201_CREATED)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

    @action(detail=False, methods=['post'])
    def vincular_grupo(self, request):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            grupo = GrupoCondicionante.objects.get(id=request.data.get('grupo_id'))
            condicionante = Condicionante.objects.get(id=request.data.get('condicionante_id'))
            condicionante.grupo = grupo
            condicionante.save()
            return Response({'status': 'Accepted'}, status=status.HTTP_201_CREATED)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

    @action(detail=False, methods=['post'])
    def vincular_X_grupo(self, request):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            grupo = GrupoCondicionante.objects.get(id=request.data.get('grupo_id'))

            list_condicionantes = request.data.get('condicionante_id')
            if isinstance(list_condicionantes, int):
                list_condicionantes = [list_condicionantes]
            for cond_id in list_condicionantes:
                condicionante = Condicionante.objects.get(id=cond_id)
                if condicionante.grupo and condicionante.grupo != grupo:
                    return Response({"Mensagem": f"Condicionante {cond_id} já pertence a outro grupo"}, status=status.HTTP_400_BAD_REQUEST)
                condicionante.grupo = grupo
                condicionante.save()

            return Response({'status': 'Accepted'}, status=status.HTTP_201_CREATED)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
    @action(detail=False, methods=['get'])
    def listar_condicionantes(self, request, pk=None):
        tipo = request.query_params.get('tipo')
        id = request.query_params.get('id')

        condicionantes = CondicionanteProcesso.objects.filter(codigo=id, tipo=tipo)
        serializer = CondicionanteProcessoSerializer(condicionantes, many=True)
        return Response({'Mensagem': 'Condicionantes', 'data': serializer.data}, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['delete'])
    def remover_condicionante(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        condicionantes = CondicionanteProcesso.objects.get(id=request.data.get('id'))
        if condicionantes.tipo == 1:
            processo = LicenciamentoAmbiental.objects.get(codigo_interno=condicionantes.codigo)

        Logs.objects.create(
            solicitacao=processo.solicitacao,
            tecnico=user['usuario'],
            requerente=None,
            procurador=None,
            estagio=2,
            acao=3,
            descricao='Condicionante removida pelo técnico.'
        )

        condicionantes.delete()
        return Response({'Mensagem': 'Condicionante removida'}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'])
    def carregar_relatorios(self, request):
        condicionantes = CondicionanteProcesso.objects.get(id=request.query_params.get('condicionante_id'))
        relatorios = RelatorioCondicionante.objects.filter(codigo=condicionantes)
        serializer = RelatorioCondicionanteSerializer(relatorios, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['post'])
    def enviar_relatorio(self, request):
        id = request.data.get('condicionante_processo_id')
        tipo = request.data.get('tipo')
        processo = CondicionanteProcesso.objects.get(id=id, tipo=tipo)

        if processo.prazo_limite and timezone.localdate() > processo.prazo_limite:
            return Response({'error': 'Prazo para envio do relatório expirado.'}, status=status.HTTP_400_BAD_REQUEST)
        
        titulo = request.data.get('titulo')
        descricao = request.data.get('descricao')

        RelatorioCondicionante.objects.create(
            codigo=processo,
            titulo=titulo,
            descricao=descricao,
        )
        return Response({'status': 'relatorio created'}, status=status.HTTP_201_CREATED)
    
    @action(detail=False, methods=['post'])
    def editar_relatorio(self, request):
        id = request.data.get('relatorio_id')
        relatorio = RelatorioCondicionante.objects.get(id=id)
        relatorio.titulo = request.data.get('titulo', relatorio.titulo)
        relatorio.descricao = request.data.get('descricao', relatorio.descricao)
        if request.FILES.get('arquivo'):
            relatorio.anexo.delete()
            anexo = Anexo.objects.create(
                nome=request.data.get('nome_arquivo'),
                arquivo=request.FILES.get('arquivo')
            )
            relatorio.anexo = anexo
        relatorio.save()
        return Response({'status': 'relatorio updated'}, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['delete'])
    def remover_relatorio(self, request):
        id = request.data.get('relatorio_id')
        relatorio = RelatorioCondicionante.objects.get(id=id)
        if relatorio.status != 1:
            return Response({'status': 'relatorio avaliado nao pode ser excluido'}, status=status.HTTP_200_OK)
        relatorio.anexo.delete()
        relatorio.delete()
        return Response({'status': 'relatorio deleted'}, status=status.HTTP_204_NO_CONTENT)
    
    @action(detail=False, methods=['post'])
    def avaliar_relatorio(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
        id = int(request.data.get('relatorio_id'))
        relatorio = RelatorioCondicionante.objects.get(id=id)
        aprovado = request.data.get('aprovado')
        justificativa = request.data.get('justificativa', '')

        if aprovado == True:
            relatorio.status = 2
        else:
            relatorio.status = 3
            relatorio.justificativa = justificativa
            
            if relatorio.anexo:
                anexo_para_deletar = relatorio.anexo
                relatorio.anexo = None 
                anexo_para_deletar.delete()
        
        relatorio.avaliador = user['usuario']
        relatorio.save()
        return Response({'status': 'relatorio avaliado'}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'])
    def solicitar_dilacao(self, request):
        user = UsuarioData(request.user)

        condicionante_processo_id = request.data.get('condicionante_processo')
        dias = request.data.get('dias')
        justificativa = request.data.get('justificativa', '')

        if not condicionante_processo_id:
            return Response({'Mensagem': 'condicionante_processo é obrigatório'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            dias = int(dias)
        except (TypeError, ValueError):
            return Response({'Mensagem': 'O campo "dias" deve ser um número inteiro'}, status=status.HTTP_400_BAD_REQUEST)

        if dias <= 0:
            return Response({'Mensagem': 'O prazo solicitado deve ser maior que zero'}, status=status.HTTP_400_BAD_REQUEST)

        if not justificativa.strip():
            return Response({'Mensagem': 'A justificativa é obrigatória'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            condicionante_processo = CondicionanteProcesso.objects.get(id=condicionante_processo_id)
        except CondicionanteProcesso.DoesNotExist:
            return Response({'Mensagem': 'Condicionante do processo não encontrada'}, status=status.HTTP_404_NOT_FOUND)

        if DilacaoRelatorioCondicionante.objects.filter(relatorio=condicionante_processo).exists():
            return Response(
                {'Mensagem': 'Já existe um pedido de dilação para esta condicionante. Só é permitido um pedido.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        processo_solicitacao = None
        try:
            if condicionante_processo.tipo == 1:
                processo_solicitacao = LicenciamentoAmbiental.objects.get(codigo_interno=condicionante_processo.codigo).solicitacao
        except Exception:
            processo_solicitacao = None

        if processo_solicitacao:
            eh_contato = ContatoSolicitacao.objects.filter(
                usuario=user['usuario'],
                solicitacao=processo_solicitacao,
                tipo__in=[1, 2]
            ).exists()
            if not eh_contato:
                return Response(
                    {'Mensagem': 'Sem autorização para solicitar dilação neste processo.'},
                    status=status.HTTP_403_FORBIDDEN
                )

        dilacao = DilacaoRelatorioCondicionante.objects.create(
            relatorio=condicionante_processo,
            dias=dias,
            justificativa=justificativa,
            aprovado=None
        )

        if processo_solicitacao:
            Logs.objects.create(
                solicitacao=processo_solicitacao,
                tecnico=user['usuario'] if user['role'] == 2 else None,
                requerente=user['usuario'] if user['role'] == 1 else None,
                procurador=None,
                estagio=2,
                acao=1,
                descricao=f'Pedido de dilação de {dias} dia(s) solicitado para a condicionante {condicionante_processo.id}.'
            )
            try:
                tecnicos = EntidadeUsuario.objects.filter(entidade=processo_solicitacao.entidade)
                contatos = [t.usuario for t in tecnicos]
                if contatos:
                    notification(
                        contatos,
                        processo_solicitacao.entidade,
                        'Um novo pedido de dilação de prazo foi solicitado em uma condicionante.',
                        2
                    )
            except Exception:
                pass

        serializer = DilacaoRelatorioCondicionanteSerializer(dilacao)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'])
    def listar_dilacao(self, request):
        condicionante_processo_id = request.query_params.get('relatorio')
        if not condicionante_processo_id:
            return Response({'Mensagem': 'relatorio é obrigatório'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            dilacao = DilacaoRelatorioCondicionante.objects.get(relatorio=condicionante_processo_id)
        except DilacaoRelatorioCondicionante.DoesNotExist:
            return Response(None, status=status.HTTP_200_OK)

        serializer = DilacaoRelatorioCondicionanteSerializer(dilacao)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'])
    def avaliar_dilacao(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        dilacao_id = request.data.get('dilacao_id')
        aprovado = request.data.get('aprovado')
        retorno_tecnico = request.data.get('retorno_tecnico', '')
        dias_ajustados = request.data.get('dias')

        if dilacao_id is None or aprovado is None:
            return Response(
                {'Mensagem': 'dilacao_id e aprovado são obrigatórios'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            dilacao = DilacaoRelatorioCondicionante.objects.get(id=dilacao_id)
        except DilacaoRelatorioCondicionante.DoesNotExist:
            return Response({'Mensagem': 'Dilação não encontrada'}, status=status.HTTP_404_NOT_FOUND)

        if dilacao.aprovado is not None:
            return Response(
                {'Mensagem': 'Esta dilação já foi avaliada e não pode ser avaliada novamente'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if isinstance(aprovado, str):
            aprovado_bool = aprovado.lower() in ('true', '1', 'sim', 'aprovado')
        else:
            aprovado_bool = bool(aprovado)

        condicionante_processo = dilacao.relatorio

        if aprovado_bool:
            if dias_ajustados is not None:
                try:
                    dias_ajustados = int(dias_ajustados)
                except (TypeError, ValueError):
                    return Response(
                        {'Mensagem': 'O campo "dias" deve ser um número inteiro'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                if dias_ajustados <= 0:
                    return Response(
                        {'Mensagem': 'A quantidade de dias deve ser maior que zero'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                dilacao.dias = dias_ajustados

            dilacao.aprovado = True
            dilacao.retorno_tecnico = retorno_tecnico or None

            condicionante_processo.prazo_limite = timezone.localdate() + timezone.timedelta(days=dilacao.dias)
            condicionante_processo.save()
        else:
            if not retorno_tecnico.strip():
                return Response(
                    {'Mensagem': 'O retorno técnico é obrigatório para reprovar a dilação'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            dilacao.aprovado = False
            dilacao.retorno_tecnico = retorno_tecnico

        dilacao.save()

        try:
            processo_solicitacao = None
            if condicionante_processo.tipo == 1:
                processo_solicitacao = LicenciamentoAmbiental.objects.get(codigo_interno=condicionante_processo.codigo).solicitacao

            if processo_solicitacao:
                Logs.objects.create(
                    solicitacao=processo_solicitacao,
                    tecnico=user['usuario'],
                    requerente=None,
                    procurador=None,
                    estagio=2,
                    acao=2,
                    descricao=(
                        f'Pedido de dilação {dilacao.id} '
                        f'{"aprovado" if aprovado_bool else "reprovado"} pelo técnico.'
                    )
                )
                vinculos = ContatoSolicitacao.objects.filter(
                    solicitacao=processo_solicitacao, entidade=None
                )
                contatos = [v.usuario for v in vinculos if v.tipo < 3 and v.usuario]
                if contatos:
                    msg = (
                        'Seu pedido de dilação de prazo foi aprovado.'
                        if aprovado_bool else
                        'Seu pedido de dilação de prazo foi reprovado.'
                    )
                    notification(contatos, processo_solicitacao.entidade, msg, 2)
        except Exception:
            pass

        serializer = DilacaoRelatorioCondicionanteSerializer(dilacao)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['delete'])
    def cancelar_dilacao(self, request):
        user = UsuarioData(request.user)
        if user['role'] not in (1, 2):
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        dilacao_id = request.data.get('dilacao_id')
        if not dilacao_id:
            return Response({'Mensagem': 'dilacao_id é obrigatório'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            dilacao = DilacaoRelatorioCondicionante.objects.get(id=dilacao_id)
        except DilacaoRelatorioCondicionante.DoesNotExist:
            return Response({'Mensagem': 'Dilação não encontrada'}, status=status.HTTP_404_NOT_FOUND)

        if dilacao.aprovado is not None:
            return Response(
                {'Mensagem': 'Não é possível cancelar uma dilação que já foi avaliada'},
                status=status.HTTP_400_BAD_REQUEST
            )

        dilacao.delete()
        return Response({'Mensagem': 'Dilação cancelada com sucesso'}, status=status.HTTP_200_OK)


S3_BASE_URL = 'https://s3/files'

def _auth_headers():
    key_sistema = getattr(settings, 'ID_SYSTEM_S3', '')
    return {'Authorization': f'Bearer {key_sistema}'}


def _upload_to_s3(file_obj, client_id_s3):
    url = f'{S3_BASE_URL}/upload'
    files = {'file': (file_obj.name, file_obj, getattr(file_obj, 'content_type', None))}
    data = {'client_id': client_id_s3, 'size': file_obj.size}
    r = requests.post(url, headers=_auth_headers(), files=files, data=data) 
    r.raise_for_status()
    return r.json()

def upload_arquivo_s3(entidade, arquivo):
    client_id_s3 = entidade.client_id_s3
    if not client_id_s3:
        raise ValueError('Entidade não possui client_id do configurado.')

    return _upload_to_s3(arquivo, client_id_s3)


def _deletar_documento_s3(anexo):
    if not anexo:
        return
    try:
        url = f'{S3_BASE_URL}/{anexo.reference_id}'
        requests.delete(url, headers=_auth_headers())
    except Exception:
        pass
    anexo.delete()
    
class ArquivoView(APIView):
    permission_classes = (IsAuthenticated,)
    authentication_classes = (JWTAuthentication,)

    def get(self, request):
        reference_id = request.query_params.get('reference_id')
        if not reference_id:
            return Response({'error': 'reference_id é obrigatório'},
                            status=status.HTTP_400_BAD_REQUEST)

        url = f'{S3_BASE_URL}/{reference_id}'
        r = requests.get(url, headers=_auth_headers(), stream=True)
        r.raise_for_status()

        def file_iterator():
            for chunk in r.iter_content(chunk_size=8192):
                if chunk:
                    yield chunk

        content_type = r.headers.get('Content-Type', 'application/octet-stream')
        content_disposition = r.headers.get('Content-Disposition', '')

        response = StreamingHttpResponse(file_iterator(), content_type=content_type)
        response['Content-Disposition'] = content_disposition
        response['Access-Control-Expose-Headers'] = 'Content-Disposition'
        return response

    def delete(self, request):
        reference_id = request.query_params.get('reference_id')
        if not reference_id:
            return Response({'error': 'reference_id é obrigatório'},
                            status=status.HTTP_400_BAD_REQUEST)

        url = f'{S3_BASE_URL}/{reference_id}'
        r = requests.delete(url, headers=_auth_headers())

        if r.status_code in (200, 204):
            Anexo.objects.filter(reference_id=reference_id).delete()
            return Response({'mensagem': 'Arquivo deletado com sucesso'},
                            status=status.HTTP_200_OK)
        if r.status_code == 401:
            return Response({'error': 'Token não autorizado'},
                            status=status.HTTP_401_UNAUTHORIZED)
        if r.status_code == 404:
            return Response({'error': 'Arquivo não encontrado'},
                            status=status.HTTP_404_NOT_FOUND)
        return Response({'error': 'Falha ao deletar arquivo'}, status=r.status_code)