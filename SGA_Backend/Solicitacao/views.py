from asyncio.log import logger
from decimal import Decimal
import logging
import re
import ast
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from Auxiliares.views import _upload_to_s3, S3_BASE_URL, _auth_headers
from Entidade.models import DocumentacaoEntidade,  Entidade, EntidadeUsuario
from Entidade.serializer import DocumentacaoEntidadeSerializer
from Usuarios.utils import UsuarioData, papel_efetivo
from Usuarios.serializer import EnderecoSerializer
from rest_framework.parsers import JSONParser, MultiPartParser, FormParser
from Usuarios.models import Usuario, Endereco, Contato, Estado, Cidade
from .models import (
    Atividade, Anexo, Solicitacao, AnexosSolicitacao, Solicitacao, CondicionanteProcesso, RelatorioCondicionante,
    ContatoSolicitacao, PendenciasSolicitacao, SolicitacaoEnquadramento, SolicitacaoMapeamento, SolicitacaoRelacionamentos,
    PagamentoTaxa, CompensacaoAmbiental
)
from Licenciamento.models import LicenciamentoAmbiental
from Licenciamento.serializer import LicenciamentoAmbientalSerializer
from Modulos.models import (
    ParecerTecnico, Decisao, VistoriaTecnica
)
from Modulos.serializer import (
    ParecerTecnicoSerializer, DecisaoSerializer, VistoriaTecnicaSerializer
)
from .serializer import (
    SolicitacaoSerializer, AnexosSolicitacaoSerializer, CondicionanteProcessoSerializer, CompensacaoAmbientalSeriailizer,
    ContatoSolicitacaoSerializer, PendenciaSolicitacaoSerializer, SolicitacaoDocSerializer,
    SolicitacaoEnquadramentoSerializer, SolicitacaoMapeamentoSerializer, PagamentoTaxaSerializer
)
from Logs.models import Logs
from datetime import datetime
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.authentication import JWTAuthentication
import json
from Auxiliares.utils import formatar_texto, notification, return_prazo
from Auxiliares.models import PaginacaoPersonalizada
from django.db.models import Case, When, Value, IntegerField, Q
from django.conf import settings
from django.utils.dateparse import parse_date
import requests
from .utils import escopo_listagem_tecnico
from django.db import transaction

def buscar_valor_taxa(entidade, tipo, tipoL=None, porte=None):
    taxas = entidade.taxas
    
    if not taxas or not isinstance(taxas, list):
        return Decimal('0.00')
    
    if tipo == 1 and tipoL and porte:
        for item in taxas:
            if (item.get('tipo') == tipo and 
                item.get('tipoL') == tipoL and 
                item.get('porte') == porte):
                return Decimal(str(item.get('valor', 0)))
    
    for item in taxas:
        if item.get('tipo') == tipo and 'tipoL' not in item:
            return Decimal(str(item.get('valor', 0)))
    
    return Decimal('0.00')

def converter_para_data(data_str):
    if not data_str:
        return None
    
    data_parseada = parse_date(data_str)
    if data_parseada:
        return data_parseada
        
    try:
        return datetime.strptime(data_str, '%d/%m/%Y').date()
    except (ValueError, TypeError):
        return None
    
def _verificar_acesso_processo(user, solicitacao):
    if ContatoSolicitacao.objects.filter(
        usuario=user['usuario'], solicitacao=solicitacao
    ).exists():
        return True

    if user['role'] == 2 and user['entidade'] is not None:
        return solicitacao.entidade == user['entidade']

    return False

def _serializar_processos(queryset):
    return [
        {
            'codigo_interno': obj.codigo_interno,
            'tipo': obj.tipo,
            'coordenadas': obj.solicitacao.coordenadas,
            'id_solicitacao': obj.solicitacao.id,
        }
        for obj in queryset.select_related('solicitacao')
    ]

logger = logging.getLogger(__name__)
    
class SolicitacaoViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    authentication_classes = (JWTAuthentication,)
    queryset = Solicitacao.objects.all()
    serializer_class = SolicitacaoSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    @action(detail=False, methods=['get'])
    def gerar_documento(self, request):
        solicitacao_id = request.query_params.get('id')
        tipo_documento = int(request.query_params.get('type'))

        try:
            solicitacao = Solicitacao.objects.get(id=solicitacao_id)
            serial_solicitacao = SolicitacaoDocSerializer(solicitacao)
        except Solicitacao.DoesNotExist:
            return Response({'error': 'Solicitação não encontrada'}, status=status.HTTP_404_NOT_FOUND)

        DOCUMENTOS_CONFIG = {
            1: {
                'model': LicenciamentoAmbiental,
                'serializer': LicenciamentoAmbientalSerializer,
                'chave': 'Licenciamento_data',
                'tipo_valor': 1,
                'incluir_vistorias': True,
                'incluir_condicionantes': True,
            },
        }

        if tipo_documento not in DOCUMENTOS_CONFIG:
            return Response({'error': 'Tipo de documento inválido'}, status=status.HTTP_400_BAD_REQUEST)

        config = DOCUMENTOS_CONFIG[tipo_documento]

        try:
            processo = config['model'].objects.get(solicitacao=solicitacao)
            serial_processo = config['serializer'](processo)
            
            codigo_interno = processo.codigo_interno
            tipo_valor = config['tipo_valor']

            pareceres = ParecerTecnico.objects.filter(
                tipo=tipo_valor,
                id_processo=codigo_interno
            )
            serial_pareceres = ParecerTecnicoSerializer(pareceres, many=True) if pareceres.exists() else None

            decisao = Decisao.objects.filter(
                tipo=tipo_valor,
                id_processo=codigo_interno
            ).first()
            serial_decisao = DecisaoSerializer(decisao) if decisao else None

            serial_vistorias = None
            if config.get('incluir_vistorias'):
                vistorias = VistoriaTecnica.objects.filter(
                    tipo=tipo_valor,
                    id_processo=codigo_interno
                )
                serial_vistorias = VistoriaTecnicaSerializer(vistorias, many=True) if vistorias.exists() else None

            serial_condicionantes = None
            if config.get('incluir_condicionantes'):
                condicionantes = CondicionanteProcesso.objects.filter(
                    tipo=tipo_valor,
                    codigo=codigo_interno
                )
                serial_condicionantes = CondicionanteProcessoSerializer(condicionantes, many=True) if condicionantes.exists() else None

            response_data = {
                "Solicitacao_data": serial_solicitacao.data,
                config['chave']: serial_processo.data,
                "Pareceres_data": serial_pareceres.data if serial_pareceres else None,
                "Decisao_data": serial_decisao.data if serial_decisao else None,
            }

            if serial_vistorias is not None:
                response_data["Vistorias_data"] = serial_vistorias.data if serial_vistorias else None
            
            if serial_condicionantes is not None:
                response_data["Condicionantes_data"] = serial_condicionantes.data if serial_condicionantes else None

            return Response(response_data)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
    def list(self, request):
        user = UsuarioData(request.user)

        if user['role'] == 2:
            ids_entidade, ids_meus = escopo_listagem_tecnico(user)

            solicitacoes = Solicitacao.objects.filter(
                Q(id__in=ids_entidade) | Q(id__in=ids_meus)
            ).annotate(
                is_meu=Case(
                    When(id__in=ids_meus, then=Value(1)),
                    default=Value(0),
                    output_field=IntegerField(),
                )
            ).order_by('-is_meu', '-id').distinct()

            base_contagens = Solicitacao.objects.filter(id__in=ids_entidade)
        else:
            ids_solicitacao = ContatoSolicitacao.objects.filter(
                usuario=user['usuario'], tipo__in=[1, 2]
            ).values_list('solicitacao_id', flat=True)
            solicitacoes = Solicitacao.objects.filter(id__in=ids_solicitacao).order_by('-id').distinct()
            base_contagens = solicitacoes

        contagens = {
            'total': base_contagens.count(),
            'aprovadas': base_contagens.filter(status='Deferido').count(),
            'analise': base_contagens.filter(status='Em Análise').count(),
            'rejeitadas': base_contagens.filter(status='Indeferido').count(),
            'total_licenciamento': base_contagens.filter(tipo=1).count(),
            'total_inexigibilidade': base_contagens.filter(tipo=2).count(),
            'total_autorizacao': base_contagens.filter(tipo=3).count(),
            'total_dispensa': base_contagens.filter(tipo=4).count(),
            'total_manifestacao': base_contagens.filter(tipo=5).count(),
            'total_certidao': base_contagens.filter(tipo=6).count(),
        }

        paginator = PaginacaoPersonalizada()
        result_page = paginator.paginate_queryset(solicitacoes, request)
        serial = SolicitacaoSerializer(result_page, many=True)
        response = paginator.get_paginated_response(serial.data)
        response.data.update(contagens)
        return response

    def retrieve(self, request, pk):
        user = UsuarioData(request.user)
        try:
            solicitacao = Solicitacao.objects.get(id=pk)
            serial_mapeamento = SolicitacaoMapeamentoSerializer(
                SolicitacaoMapeamento.objects.filter(solicitacao=solicitacao), many=True
            )
        except Solicitacao.DoesNotExist:
            return Response({"Mensagem": "Solicitacao não encontrada"}, status=status.HTTP_204_NO_CONTENT)

        if user['role'] == 2:
            tem_acesso = solicitacao.entidade == user['entidade']
        else:
            tem_acesso = ContatoSolicitacao.objects.filter(
                usuario=user['usuario'], solicitacao=solicitacao
            ).exists()

        if not tem_acesso:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
        
        papel = papel_efetivo(
            user,
            solicitacao.entidade
        )

        serial = SolicitacaoSerializer(solicitacao)
        payload = {
            "Solicitacao": serial.data,
            "mapeamento": serial_mapeamento.data,
            "papel_no_processo": papel,
        }
        
        if solicitacao.tipo == 1:
            enquadramento = SolicitacaoEnquadramento.objects.get(solicitacao=solicitacao)
            payload["enquadramento"] = SolicitacaoEnquadramentoSerializer(enquadramento).data
        
        return Response(payload, status=status.HTTP_200_OK)

    @transaction.atomic
    def create(self, request):
        procurador = 0
        requerente_data = None

        if request.data.get('categoria') == '2':
            try:
                procurador = Usuario.objects.get(usuario_sistema=request.user)
            except Usuario.DoesNotExist:
                return Response(
                    {'Mensagem': 'Procurador não encontrado'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            cpf = request.data.get('cpf')
            cnpj = request.data.get('cnpj')

            if isinstance(cpf, str):
                cpf = cpf.strip()
                if cpf.lower() in ['none', 'null', '']:
                    cpf = None

            if isinstance(cnpj, str):
                cnpj = cnpj.strip()
                if cnpj.lower() in ['none', 'null', '']:
                    cnpj = None

            if not cpf and not cnpj:
                return Response(
                    {'Mensagem': 'CPF ou CNPJ é obrigatório para cadastrar o requerente'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            requerente_data = None
            
            if cpf:
                requerente_data = Usuario.objects.filter(cpf=cpf).first()
            elif cnpj:
                requerente_data = Usuario.objects.filter(cnpj=cnpj).first()

            if not requerente_data:
                contato = Contato.objects.create(
                    telefone=request.data.get('telefone'),
                    celular=request.data.get('celular'),
                )

                endereco, _ = Endereco.objects.get_or_create(
                    logradouro=request.data.get('Rlogradouro') or '',
                    numero=request.data.get('Rnumero') or '',
                    complemento=request.data.get('Rcomplemento') or '',
                    bairro=request.data.get('Rbairro') or '',
                    cep=request.data.get('Rcep') or '',
                    estado_str=request.data.get('Ruf') or '',       
                    cidade_str=request.data.get('Rmunicipio') or '', 
                )

                arquivo = None
                anexo = request.FILES.get('comprovante')
                if anexo:
                    key_sistema = getattr(settings, 'ID_SYSTEM_S3_CLIENTS', '')
                    s3_resp = _upload_to_s3(anexo, key_sistema)

                    with transaction.atomic():
                        arquivo = Anexo.objects.create(
                            nome='Comprovante de Inscrição Estadual',
                            reference_id=s3_resp.get('id'),
                            local_storage=s3_resp.get('storage_key'),
                        )

                rtipo_raw = request.data.get('Rtipo')
                rtipo = int(rtipo_raw) if rtipo_raw and str(rtipo_raw).isdigit() else None

                requerente_data = Usuario.objects.create(
                    interno=False,
                    cadastrado=False,
                    usuario_sistema=None,
                    contato=contato,
                    endereco=endereco,
                    cpf=cpf,
                    cnpj=cnpj,
                    nome_fantasia=request.data.get('requerente'),
                    tipo=rtipo,
                    comprovante_inscricao_estadual=arquivo,
                )
        else:
            try:
                requerente_data = Usuario.objects.get(usuario_sistema=request.user)
            except Usuario.DoesNotExist:
                return Response(
                    {'Mensagem': 'Erro ao se adicionar como requerente'},
                    status=status.HTTP_400_BAD_REQUEST
                )


        tipo = int(request.data.get('tipo'))
        descricao = request.data.get('descricao')
        clean_descricao = formatar_texto(descricao)

        municipio_nome_req = request.data.get('municipio')
            
        cidade_req= Cidade.objects.get(nome=municipio_nome_req)
        
        endereco, NovoEndereco = Endereco.objects.get_or_create(
            logradouro=request.data.get('logradouro'),
            numero=request.data.get('numero'),
            complemento=request.data.get('complemento'),
            bairro=request.data.get('bairro'),
            cep=request.data.get('cep'),
            estado=cidade_req.estado,
            cidade=cidade_req
        )

        entidade=Entidade.objects.get(endereco__cidade=cidade_req)

        coordenadas_str = request.data.get('coordenadas')
        if coordenadas_str:
            try:
                item_limpo = re.sub(r'(\w+)\s*:', r'"\1":', coordenadas_str)
                
                coordenadas = json.loads(item_limpo)
            except Exception as e:
                pass

        taxa_ocupacao = request.data.get('taxa_ocupacao', None)
        area_ampliada = request.data.get('area_ampliada', None)
        area_total = request.data.get('area_total', None)
        area_construida = request.data.get('area_construida', None)
        area_sistema_tratamento = request.data.get('area_sistema_tratamento', None)
        numero_lotes = request.data.get('numero_lotes', None)

        renovacao = request.data.get('renovar').title()

        apa = request.data.get('apa').title()

        solicitacao = Solicitacao.objects.create(
            requerente=requerente_data,
            entidade=entidade,
            tipo=tipo,
            descricao=clean_descricao,
            endereco=endereco if endereco else NovoEndereco,
            coordenadas=coordenadas,
            taxa_ocupacao = taxa_ocupacao,
            area_ampliada = area_ampliada,
            area_total = area_total,
            area_construida = area_construida,
            area_sistema_tratamento = area_sistema_tratamento,
            numero_lotes = numero_lotes,
            renovacao=renovacao,
            apa=apa
        )

        if renovacao:
            solicitacao_anterior_id = request.data.get('solicitacao_anterior')
            if solicitacao_anterior_id:
                try:
                    solicitacao_antiga = Solicitacao.objects.get(id=solicitacao_anterior_id)
                    SolicitacaoRelacionamentos.objects.create(
                        nova=solicitacao,
                        antiga=solicitacao_antiga
                    )
                except Solicitacao.DoesNotExist:
                    pass

        if tipo == 1:
            try:
                SolicitacaoEnquadramento.objects.create(
                    solicitacao=solicitacao,
                    atividade=Atividade.objects.get(id=request.data.get('atividade_id')),
                    classe=request.data.get('classe'),
                    porte=request.data.get('porte'),
                    quantidade=float(request.data.get('quantidade')),
                    tipo=request.data.get('tipoL')
                )
            except Exception as e:
                solicitacao.delete()
                return Response({'Mensagem': 'Enquadramento inválido para o processo!'}, status.HTTP_400_BAD_REQUEST)

        ContatoSolicitacao.objects.create(
            tipo = 1,
            solicitacao=solicitacao,
            usuario=requerente_data
        )

        lista_usuarios = []
        lista_usuarios.append(requerente_data)

        if procurador != 0:
            ContatoSolicitacao.objects.create(
                tipo = 2,
                solicitacao=solicitacao,
                usuario=procurador
            )
            lista_usuarios.append(procurador)

        Logs.objects.create(
            solicitacao=solicitacao,
            tecnico=None,
            requerente=requerente_data,
            procurador=procurador if procurador != 0 else None,
            estagio=1,
            acao=1,
            descricao='Iniciada a solicitação pelo requerente.' if procurador == 0 else 'Iniciada a solicitação pelo procurador.'
        )

        notification(lista_usuarios, entidade,f"A sua soliciitação de {solicitacao.get_nome_tipo()} foi criada no sistema e está em análise.", 2)

        if entidade.pagamento_automatico:
            valor_automático = Decimal('0.00')
            solicitacao.status = 'Aguardando Pagamento'
            solicitacao.save()
            
            if tipo == 1:
                tipoL = request.data.get('tipoL')
                porte = request.data.get('porte')
                
                if tipoL and porte:
                    valor_automático = buscar_valor_taxa(entidade, tipo, int(tipoL), porte)
                else:
                    valor_automático = buscar_valor_taxa(entidade, tipo)
            
            if valor_automático > 0:
                PagamentoTaxa.objects.create(
                    solicitacao=solicitacao,
                    valor=valor_automático
                )
                
                tecnicos = EntidadeUsuario.objects.filter(entidade=solicitacao.entidade)
                contatos = [obj.usuario for obj in tecnicos]
                
                notification(
                    contatos,
                    solicitacao.entidade,
                    f'Foi feita uma nova solicitação de: {solicitacao.get_nome_tipo()} com valor de R$ {valor_automático}, acesse o sistema para atualizar o valor se necessário e inserir o boleto do pagamento.',
                    3
                )
            
        serial = SolicitacaoSerializer(solicitacao)
        return Response({'Mensagem': 'Solicitacao criada com sucesso!', 'Solicitacao': serial.data}, status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'])
    def processo(self, request, pk=None):
        try:
            solicitacao = Solicitacao.objects.get(id=pk)
            if solicitacao.status != 'Deferido':
                return Response({'error': 'Solicitação não deferida'}, status=status.HTTP_400_BAD_REQUEST)
            
            if solicitacao.tipo == 1:
                processo = LicenciamentoAmbiental.objects.get(solicitacao=solicitacao)
            return Response({solicitacao.tipo: processo.codigo_interno}, status=status.HTTP_200_OK)
        except Solicitacao.DoesNotExist:
            return Response({'error': 'Solicitação não encontrada'}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=True, methods=['get'])
    def pode_renovar(self, request, pk=None):
        try:
            solicitacao = Solicitacao.objects.get(id=pk)
            if solicitacao.tipo == 1:
                processo = LicenciamentoAmbiental.objects.get(solicitacao=solicitacao)
                codigo_processo = processo.codigo_interno
            else:
                return Response({"pode_renovar": True}, status=status.HTTP_200_OK)

            condicionantes = CondicionanteProcesso.objects.filter(tipo=solicitacao.tipo, codigo=codigo_processo)
            for obj in condicionantes:
                relatorios_aprovados = RelatorioCondicionante.objects.filter(codigo=obj, status=2)
                if not relatorios_aprovados.exists():
                    return Response({"pode_renovar": False}, status=status.HTTP_200_OK)

            return Response({"pode_renovar": True}, status=status.HTTP_200_OK)

        except Solicitacao.DoesNotExist:
            return Response({'error': 'Solicitação não encontrada'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_404_NOT_FOUND)
        
    @action(detail=False, methods=['get'])
    def documentos_entidade(self, request):
        id_entidade = request.query_params.get('id_entidade')
        
        if not id_entidade:
            return Response(
                {"erro": "O parâmetro 'id_entidade' é obrigatório."}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        docs = DocumentacaoEntidade.objects.filter(entidade=id_entidade)
        serial = DocumentacaoEntidadeSerializer(docs, many=True)
        return Response({"Lista Documentos": serial.data}, status=status.HTTP_200_OK)
    
    @action(detail=True, methods=['post'])
    def enviar_mapeamento(self, request, pk=None):
        try:
            solicitacao = Solicitacao.objects.get(id=pk)
        except Solicitacao.DoesNotExist:
            return Response({'error': 'Solicitação não encontrada'},
                            status=status.HTTP_404_NOT_FOUND)

        client_id_s3 = solicitacao.entidade.client_id_s3
        if not client_id_s3:
            return Response({'error': 'Entidade não possui client_id do S3 configurado.'},
                            status=status.HTTP_400_BAD_REQUEST)

        try:
            payload = json.loads(request.data.get('payload', '{}'))
            documentos = payload.get('documentos', [])
        except json.JSONDecodeError as e:
            return Response({'error': f'Payload inválido: {e}'},
                            status=status.HTTP_400_BAD_REQUEST)

        total = len(documentos)
        processados = []
        falhados = []
        pulados = []

        for index, _doc in enumerate(documentos):
            anexo_file = request.FILES.get(f'anexo_{index}')

            if not anexo_file:
                logger.warning(f'[enviar_mapeamento] anexo_{index} ausente — pulado')
                pulados.append({'index': index})
                continue

            nome_arquivo = anexo_file.name

            try:
                s3_resp = _upload_to_s3(anexo_file, client_id_s3)

                with transaction.atomic():
                    anexo = Anexo.objects.create(
                        nome=nome_arquivo,
                        local_storage=s3_resp.get('storage_key'),
                        reference_id=s3_resp.get('id'),
                    )
                    SolicitacaoMapeamento.objects.create(
                        solicitacao=solicitacao,
                        anexo=anexo,
                    )

                processados.append({'index': index, 'nome': nome_arquivo, 'anexo_id': anexo.id})

            except Exception as e:
                falhados.append({'index': index, 'nome': nome_arquivo, 'erro': str(e)})

        http_status = (
            status.HTTP_201_CREATED if not falhados and not pulados
            else status.HTTP_207_MULTI_STATUS
        )

        return Response({
            'status': 'completed',
            'total': total,
            'processados': len(processados),
            'falhados': len(falhados),
            'pulados': len(pulados),
            'detalhes': {
                'processados': processados,
                'falhados': falhados,
                'pulados': pulados,
            }
        }, status=http_status)

    @action(detail=True, methods=['post'])
    def enviar_documentos(self, request, pk=None):
        try:
            solicitacao = Solicitacao.objects.get(id=pk)
        except Solicitacao.DoesNotExist:
            return Response({'error': 'Solicitação não encontrada'},
                            status=status.HTTP_404_NOT_FOUND)

        client_id_s3 = solicitacao.entidade.client_id_s3
        if not client_id_s3:
            return Response({'error': 'Entidade não possui client_id do S3 configurado.'},
                            status=status.HTTP_400_BAD_REQUEST)

        try:
            payload = json.loads(request.data.get('payload', '{}'))
            documentos = payload.get('documentos', [])
        except json.JSONDecodeError as e:
            return Response({'error': f'Payload inválido: {e}'},
                            status=status.HTTP_400_BAD_REQUEST)

        total = len(documentos)
        processados = []
        falhados = []
        pulados = []

        for index, doc in enumerate(documentos):
            item_nome = doc.get('item', f'item_{index}')
            anexo_file = request.FILES.get(f'anexo_{index}')

            if not anexo_file:
                pulados.append({'index': index, 'item': item_nome})
                continue

            try:
                s3_resp = _upload_to_s3(anexo_file, client_id_s3)

                with transaction.atomic():
                    anexo = Anexo.objects.create(
                        nome=item_nome,
                        local_storage=s3_resp.get('storage_key'),
                        reference_id=s3_resp.get('id'),
                    )
                    AnexosSolicitacao.objects.create(
                        solicitacao=solicitacao,
                        anexo=anexo,
                        item=item_nome,
                    )

                processados.append({'index': index, 'item': item_nome, 'anexo_id': anexo.id})

            except Exception as e:
                falhados.append({'index': index, 'item': item_nome, 'erro': str(e)})

        http_status = (
            status.HTTP_201_CREATED if not falhados and not pulados
            else status.HTTP_207_MULTI_STATUS
        )

        return Response({
            'status': 'completed',
            'total': total,
            'processados': len(processados),
            'falhados': len(falhados),
            'pulados': len(pulados),
            'detalhes': {
                'processados': processados,
                'falhados': falhados,
                'pulados': pulados,
            }
        }, status=http_status)
    
    @action(detail=False, methods=['get'])
    def documentos(self, request):
        pk = request.query_params.get('id_solicitacao')

        solicitacao = Solicitacao.objects.get(id=pk)
        
        lista_documentos = DocumentacaoEntidade.objects.get(tipo=solicitacao.tipo, entidade=solicitacao.entidade)
        serial2 = DocumentacaoEntidadeSerializer(lista_documentos)

        documentos = AnexosSolicitacao.objects.filter(solicitacao=solicitacao, apensado=False)
        serial = AnexosSolicitacaoSerializer(documentos, many=True)
        return Response({"Lista Documentos": serial2.data, "Documentos":serial.data}, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['get'])
    def documentos_apensados(self, request):
        pk = request.query_params.get('id_solicitacao')
        solicitacao = Solicitacao.objects.get(id=pk)
        documentos = AnexosSolicitacao.objects.filter(solicitacao=solicitacao, apensado=True)
        serial = AnexosSolicitacaoSerializer(documentos, many=True)
        return Response({"Documentos":serial.data}, status=status.HTTP_200_OK)
    
    @action(detail=True, methods=['post'])
    def documento_apensados_create(self, request, pk):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
        if not pk:
            pk = request.query_params.get('id_solicitacao')

        solicitacao = Solicitacao.objects.get(id=pk)

        client_id_s3 = solicitacao.entidade.client_id_s3
        if not client_id_s3:
            return Response({'error': 'Entidade não possui client_id do S3 configurado.'},
                            status=status.HTTP_400_BAD_REQUEST)
    
            
        s3_resp = _upload_to_s3(request.FILES.get('arquivo'), client_id_s3)

        anexo = Anexo.objects.create(
            nome=request.data.get('nome'),
            local_storage=s3_resp.get('storage_key'),
            reference_id=s3_resp.get('id'),
        )

        SolicitacaoMapeamento.objects.create(
            solicitacao=solicitacao,
            anexo=anexo
        )

        documentos = AnexosSolicitacao.objects.create(
            solicitacao=solicitacao,
            item=request.data.get('nome'),
            anexo=anexo,
            apensado=True
        )
        
        Logs.objects.create(
            solicitacao=solicitacao,
            tecnico=user['usuario'],
            requerente=None,
            procurador=None,
            estagio=1 if solicitacao.tipo == 1 else 2,
            acao=1,
            descricao='Documento apensado pelo técnico.'
        )

        serial = AnexosSolicitacaoSerializer(documentos)
        return Response({"Documento":serial.data}, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['delete'])
    def documento_apensados_delete(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
        id_anexo = request.data.get('id_anexo')
        anexos_solicitacao = AnexosSolicitacao.objects.get(id=id_anexo)

        try:
            url = f'{S3_BASE_URL}/{anexos_solicitacao.reference_id}'
            requests.delete(url, headers=_auth_headers())
        except Exception as e:
            pass

        Logs.objects.create(
            solicitacao=anexos_solicitacao.solicitacao,
            tecnico=user['usuario'],
            requerente=None,
            procurador=None,
            estagio=1 if anexos_solicitacao.solicitacao.tipo == 1 else 2,
            acao=3,
            descricao='Documento apensado deletado pelo técnico.'
        )

        anexos_solicitacao.delete()
        return Response({"Deletar Apensado": "Sucesso"}, status=status.HTTP_200_OK)
    
    def update(self, request, pk):
        user = UsuarioData(request.user)        
        solicitacao = Solicitacao.objects.get(id=pk)
        
        tipo = request.data.get('tipo')
        if tipo:
            solicitacao.tipo = tipo
        descricao = request.data.get('descricao')
        if descricao:
            solicitacao.descricao = descricao

        if request.data.get('endereco'):
            estado_nome_req = request.data.get('uf', '')
            municipio_nome_req = request.data.get('municipio', '')
            
            if not municipio_nome_req:
                municipio_nome_req = 'Não informado'
            if not estado_nome_req:
                estado_nome_req = 'Bahia'
                
            estado_req, _ = Estado.objects.get_or_create(nome=estado_nome_req)
            cidade_req, _ = Cidade.objects.get_or_create(nome=municipio_nome_req, estado=estado_req)
            
            endereco, NovoEndereco = Endereco.objects.get_or_create(
                logradouro=request.data.get('logradouro'),
                numero=request.data.get('numero'),
                complemento=request.data.get('complemento'),
                bairro=request.data.get('bairro'),
                cep=request.data.get('cep'),
                estado=estado_req,
                cidade=cidade_req
            )

            solicitacao.endereco = endereco if endereco else NovoEndereco
        
        serial = SolicitacaoSerializer(solicitacao)
        solicitacao.save()

        if user['role'] == 2:
            Logs.objects.create(
                solicitacao=solicitacao,
                tecnico=user['usuario'],
                requerente=None,
                procurador=None,
                estagio=1,
                acao=2,
                descricao='O técnico editou a solicitação.'
            )
        else:
            if solicitacao.requerente == user['usuario']:
                Logs.objects.create(
                    solicitacao=solicitacao,
                    tecnico=None,
                    requerente=user['usuario'],
                    procurador=None,
                    estagio=1,
                    acao=2,
                    descricao='O requerente editou a solicitação.'
                )
            else:
                Logs.objects.create(
                    solicitacao=solicitacao,
                    tecnico=None,
                    requerente=user['usuario'],
                    procurador=None,
                    estagio=1,
                    acao=2,
                    descricao='O Procurador editou a solicitação.'
                )
        return Response({'Mensagem': 'Solicitacao atualizada com sucesso!', 'Solicitacao': serial.data}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'])
    def deferimento(self, request):
        user = UsuarioData(request.user)
        role = user.get('role')
        is_tecnico = role == 2 or str(role) == '2'

        if is_tecnico:
            solicitacao = Solicitacao.objects.get(id=request.data.get('id'))
            pago = PagamentoTaxa.objects.filter(solicitacao=solicitacao, pago=True).exists()

            if pago:
                solicitacao.status = 'Deferido'
                solicitacao.save()
                if solicitacao.tipo == 1:
                    preenquadramento = SolicitacaoEnquadramento.objects.get(solicitacao=solicitacao)
                    licenciamento = LicenciamentoAmbiental.objects.create(
                        solicitacao=solicitacao,
                        requerente=solicitacao.requerente,
                        entidade=solicitacao.entidade,
                        atividade=preenquadramento.atividade,
                        classe=preenquadramento.classe,
                        porte=preenquadramento.porte,
                        quantidade=preenquadramento.quantidade,
                        tipo=preenquadramento.tipo,
                        descricao_detalhada=solicitacao.descricao
                    )
                    serial = LicenciamentoAmbientalSerializer(licenciamento)

                Logs.objects.create(
                    solicitacao=solicitacao,
                    tecnico=user['usuario'],
                    requerente=None,
                    procurador=None,
                    estagio=1,
                    acao=7,
                    descricao='Solicitação deferida mediante pagamento realizado, iniciando processo.'
                )

                vinculos = ContatoSolicitacao.objects.filter(solicitacao=solicitacao, entidade=None)
                contatos = []

                for obj in vinculos:
                    if obj.tipo < 3:
                        contatos.append(obj.usuario)

                pendencias = PendenciasSolicitacao.objects.filter(tipo=0, solicitacao=solicitacao, status__in=[1, 2])
                for obj in pendencias:
                    obj.status = 3
                    obj.save()

                notification(contatos, solicitacao.entidade, f'O pagamento da solicitação do código {solicitacao.id} foi confirmado, o processo de {solicitacao.get_nome_tipo()} está em análise, fique atento para novas notificações do andamento.', 3)

                return Response({"Mensagem": "Solicitação Deferida", "Item": serial.data}, status=status.HTTP_200_OK)
            elif pago == False:
                return Response({"Mensagem": "Solicitação não deferida para pagamento"}, status=status.HTTP_400_BAD_REQUEST)
            else:
                return Response({
                    "Mensagem": f"Solicitação já está com status '{solicitacao.status}'. Nenhuma ação necessária."
                }, status=status.HTTP_200_OK)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
    
    @action(detail=True, methods=['post'])
    def criar_pendencia(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        try:
            solicitacao = Solicitacao.objects.get(id=pk)
        except Solicitacao.DoesNotExist:
            return Response({"Mensagem": "Solicitação não encontrada"}, status=status.HTTP_404_NOT_FOUND)

        item = request.data.get('item')
        if PendenciasSolicitacao.objects.filter(solicitacao=solicitacao, item=item).exists():
            return Response({'status': 'Pendência já cadastrada!'}, status=status.HTTP_409_CONFLICT)
        
        justificativa = request.data.get('justificativa')
        data_limite = converter_para_data(request.data.get('data_limite'))

        autor = user['usuario']

        if solicitacao.status == 'Deferido':
            pendencia = PendenciasSolicitacao.objects.create(
                solicitacao=solicitacao,
                item=item,
                justificativa=justificativa,
                data_limite=data_limite,
                autor=autor,
                tipo=solicitacao.tipo
            )

            Logs.objects.create(
                solicitacao=solicitacao,
                tecnico=user['usuario'],
                requerente=None,
                procurador=None,
                estagio=2,
                acao=1,
                descricao='Adicionada nova pendência ao processo.'
            )
        else:
            pendencia = PendenciasSolicitacao.objects.create(
                solicitacao=solicitacao,
                item=item,
                justificativa=justificativa,
                data_limite=data_limite,
                autor=autor
            )

            Logs.objects.create(
                solicitacao=solicitacao,
                tecnico=user['usuario'],
                requerente=None,
                procurador=None,
                estagio=1,
                acao=1,
                descricao='Adicionada nova pendência a solicitação.'
            )

        vinculos = ContatoSolicitacao.objects.filter(solicitacao=solicitacao, entidade=None)
        contatos = []

        for obj in vinculos:
            if obj.tipo < 3:
                contatos.append(obj.usuario)

        notification(contatos, solicitacao.entidade,f'Foi gerada uma nova pendência na solicitação do código: {solicitacao.id}, acesse o sistema para mais informações.', 3)
        
        serializer = PendenciaSolicitacaoSerializer(pendencia)
        return Response({'Mensagem': 'Pendência Criada', 'data': serializer.data}, status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['get'])
    def buscar_pendencias_solicitacao(self, request, pk=None):
        try:
            solicitacao = Solicitacao.objects.get(id=pk)
        except Solicitacao.DoesNotExist:
            return Response({"Mensagem": "Solicitação não encontrada"}, status=status.HTTP_404_NOT_FOUND)
        
        pendencias = PendenciasSolicitacao.objects.filter(solicitacao=solicitacao, tipo=0)

        serializer = PendenciaSolicitacaoSerializer(pendencias, many=True)
        return Response({'Mensagem': 'Pendencias', 'data': serializer.data}, status=status.HTTP_200_OK)

    @action(detail=True, methods=['get'])
    def buscar_pendencias(self, request, pk=None):
        try:
            solicitacao = Solicitacao.objects.get(id=pk)
        except Solicitacao.DoesNotExist:
            return Response({"Mensagem": "Solicitação não encontrada"}, status=status.HTTP_404_NOT_FOUND)
        if solicitacao.status != 'Deferido':
            pendencias = PendenciasSolicitacao.objects.filter(solicitacao=solicitacao, tipo=0)
        else:
            pendencias = PendenciasSolicitacao.objects.filter(solicitacao=solicitacao, tipo=solicitacao.tipo)
        serializer = PendenciaSolicitacaoSerializer(pendencias, many=True)
        return Response({'Mensagem': 'Pendencias', 'data': serializer.data}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['put'])
    def atualizar_pendencia(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        try:
            pendencia = PendenciasSolicitacao.objects.get(id=request.data.get('id'))
        except PendenciasSolicitacao.DoesNotExist:
            return Response({"Mensagem": "Pendência não encontrada"}, status=status.HTTP_404_NOT_FOUND)

        item = request.data.get('item')
        justificativa = request.data.get('justificativa')
        data_limite = request.data.get('data_limite')

        pendencia.item = item
        pendencia.justificativa = justificativa
        pendencia.data_limite = data_limite
        pendencia.autor = user['usuario']
        pendencia.save()

        Logs.objects.create(
            solicitacao=pendencia.solicitacao,
            tecnico=user['usuario'],
            requerente=None,
            procurador=None,
            estagio=1 if pendencia.solicitacao.tipo == 1 else 2,
            acao=2,
            descricao='Pendência atualizada pelo técnico.'
        )

        serial = PendenciaSolicitacaoSerializer(pendencia)
        return Response({'Mensagem': 'Pendência atualizada', 'data': serial.data}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'])
    def resolver_pendencia(self, request): 
        user = UsuarioData(request.user)

        try:
            pendencia = PendenciasSolicitacao.objects.get(id=request.data.get('id'))
        except PendenciasSolicitacao.DoesNotExist:
            return Response({'error': 'Pendência não encontrada'}, status=status.HTTP_204_NO_CONTENT)

        arquivo = request.FILES.get('arquivo')
    
        if pendencia.data_limite:
            data_limite = datetime.strptime(str(pendencia.data_limite), '%Y-%m-%d').date()
            hoje = datetime.now().date()
            if hoje > data_limite:
                return Response({'status': 'limite_expirado', 'message': 'Data limite expirada, não é possível enviar arquivos'}, status=status.HTTP_400_BAD_REQUEST)
        
        if arquivo:
            client_id_s3 = pendencia.solicitacao.entidade.client_id_s3
            if not client_id_s3:
                return Response({'error': 'Entidade não possui client_id do S3 configurado.'},
                                status=status.HTTP_400_BAD_REQUEST)

                
            s3_resp = _upload_to_s3(arquivo, client_id_s3)

            anexo = Anexo.objects.create(
                nome='Resolução da Pendência',
                local_storage=s3_resp.get('storage_key'),
                reference_id=s3_resp.get('id'),
            )

            pendencia.anexo = anexo
            pendencia.data_entrega = datetime.now().date()
            pendencia.status = 2        
            pendencia.save()

        serializer = PendenciaSolicitacaoSerializer(pendencia)

        if user['role'] == 2:
            Logs.objects.create(
                solicitacao=pendencia.solicitacao,
                tecnico=user['usuario'],
                requerente=None,
                procurador=None,
                estagio= 1 if pendencia.solicitacao.tipo == 1 else 2,
                acao=5,
                descricao='Resolução da Pendência enviada pelo técnico.'
            )
        else:
            if pendencia.solicitacao.requerente == user['usuario']:
                Logs.objects.create(
                    solicitacao=pendencia.solicitacao,
                    tecnico=None,
                    requerente=user['usuario'],
                    procurador=None,
                    estagio= 1 if pendencia.solicitacao.tipo == 1 else 2,
                    acao=5,
                    descricao='Resolução da Pendência enviada pelo requerente.'
                )
            else:
                Logs.objects.create(
                    solicitacao=pendencia.solicitacao,
                    tecnico=None,
                    requerente=None,
                    procurador=user['usuario'],
                    estagio= 1 if pendencia.solicitacao.tipo == 1 else 2,
                    acao=5,
                    descricao='Resolução da Pendência enviada pelo procurador.'
                )

        vinculos = ContatoSolicitacao.objects.filter(solicitacao=pendencia.solicitacao, entidade=None)
        contatos = []

        for obj in vinculos:
            if obj.tipo >=3:
                contatos.append(obj.usuario)

        notification(contatos, pendencia.solicitacao.entidade,'Uma resolução de pendência foi enviada, acesse o sistema para mais informações.', 2)
        
        return Response({
            'status': 'success', 
            'data': serializer.data,
            'message': 'Resolução da Pendência enviada com sucesso'
        }, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'])
    def finalizar_pendencia(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        try:
            pendencia = PendenciasSolicitacao.objects.get(id=request.data.get('id'))
        except PendenciasSolicitacao.DoesNotExist:
            return Response({'error': 'Pendência não encontrada'}, status=status.HTTP_404_NOT_FOUND)
        
        data = request.data
        resolvido = True if data.get('resolvido') == 'true' else False
        
        if pendencia.data_limite:
            data_limite = datetime.strptime(str(pendencia.data_limite), '%Y-%m-%d').date()
            hoje = datetime.now().date()
            if hoje > data_limite:
                return Response({'status': 'limite_expirado', 'message': 'Data limite expirada, não é possível enviar arquivos'}, status=status.HTTP_400_BAD_REQUEST)
        
        if resolvido == True:
            pendencia.data_entrega = datetime.now().date()
            pendencia.status = 3
            pendencia.retorno = None

            Logs.objects.create(
                solicitacao=pendencia.solicitacao,
                tecnico=user['usuario'],
                requerente=None,
                procurador=None,
                estagio= 1 if pendencia.solicitacao.tipo == 1 else 2,
                acao=6,
                descricao='Pendência marcada como finalizada pelo técnico.'
            )
        else:
            pendencia.data_entrega = None
            pendencia.retorno = request.data.get('retorno')
            if pendencia.anexo:
                try:
                    if pendencia.anexo:
                        url = f'{S3_BASE_URL}/{pendencia.anexo.reference_id}'
                        requests.delete(url, headers=_auth_headers())
                except Exception as e:
                    pass

                pendencia.anexo.delete()
                pendencia.anexo = None
                pendencia.status = 1

                Logs.objects.create(
                    solicitacao=pendencia.solicitacao,
                    tecnico=user['usuario'],
                    requerente=None,
                    procurador=None,
                    estagio= 1 if pendencia.solicitacao.tipo == 1 else 2,
                    acao=6,
                    descricao='Pendência resolvida incorretamente, devolvida pelo técnico.'
                )

        pendencia.resolvido = resolvido
        pendencia.avaliador = user['usuario']

        vinculos = ContatoSolicitacao.objects.filter(solicitacao=pendencia.solicitacao, entidade=None)
        contatos = []

        for obj in vinculos:
            if obj.tipo < 3:
                contatos.append(obj.usuario)

        notification(contatos, pendencia.solicitacao.entidade,f'O status da pendência da solicitação do código {pendencia.solicitacao.id} foi alterado, acesse o sistema para mais informações.', 2)
                
        pendencia.save()
        serializer = PendenciaSolicitacaoSerializer(pendencia)
        
        return Response({
            'status': 'success', 
            'data': serializer.data,
            'message': 'Pendência finalizada com sucesso' if resolvido else 'Pendência mantida como pendente'
        }, status=status.HTTP_200_OK)

    @action(detail=False, methods=['delete'])
    def excluir_pendencia(self, request):
        user = UsuarioData(request.user)
        try:
            pendencia = PendenciasSolicitacao.objects.get(id=request.data.get('id'))
            if user['role'] == 2:
                try:
                    if pendencia.anexo:
                        url = f'{S3_BASE_URL}/{pendencia.anexo.reference_id}'
                        requests.delete(url, headers=_auth_headers())
                        pendencia.anexo.delete()
                except Exception as e:
                    pass

                Logs.objects.create(
                    solicitacao=pendencia.solicitacao,
                    tecnico=user['usuario'],
                    requerente=None,
                    procurador=None,
                    estagio= 1 if pendencia.solicitacao.tipo == 1 else 2,
                    acao=3,
                    descricao='Pendência excluída pelo técnico.'
                )
            
                pendencia.delete()

                return Response({'status': 'deleted'}, status=status.HTTP_204_NO_CONTENT)
            else:
                return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
        except PendenciasSolicitacao.DoesNotExist:
            return Response({'error': 'Pendência não encontrada'}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=False, methods=['post'])
    def indeferir_via_pendencia(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
        
        try:
            pendencia = PendenciasSolicitacao.objects.get(id=request.data.get('id'))
        except PendenciasSolicitacao.DoesNotExist:
            return Response({'error': 'Pendência não encontrada'}, status=status.HTTP_404_NOT_FOUND)
        
        pendencia.status = 4
        if pendencia.solicitacao.status == 'Deferido':
            if pendencia.solicitacao.tipo == 1:
                obj = LicenciamentoAmbiental.objects.get(solicitacao=pendencia.solicitacao)
                obj.status = 'Indeferido'
                obj.save()
        else:
            pendencia.solicitacao.status = 'Indeferido'
        pendencia.solicitacao.save()

        Decisao.objects.create(
            tipo=pendencia.solicitacao.tipo,
            id_processo=obj.codigo_interno,
            aprovado=False,
            justificativa='Indeferido mediante a não resolução da pendência',
            autor=user['usuario']
        )

        Logs.objects.create(
            solicitacao=pendencia.solicitacao,
            tecnico=user['usuario'],
            requerente=None,
            procurador=None,
            estagio= 1 if pendencia.solicitacao.tipo == 1 else 2,
            acao=7,
            descricao='Solicitação indeferida mediante a não resolução da pendência pelo requerente.' if pendencia.solicitacao.tipo == 1 else 'Processo indeferido mediante a não resolução da pendência pelo requerente.'
        )

        vinculos = ContatoSolicitacao.objects.filter(solicitacao=pendencia.solicitacao, entidade=None)
        contatos = []

        for obj in vinculos:
            if obj.tipo < 3:
                contatos.append(obj.usuario)

        notification(contatos, pendencia.solicitacao.entidade,f'A solicitação do código {pendencia.solicitacao.id} foi indeferida mediante o descumprimento das pendências dentro dos prazos estipulados, acesse o sistema para mais informações.', 3)

        return Response({
            'status': 'success', 
            'message': 'Solicitacao indeferido com sucesso'
        }, status=status.HTTP_200_OK)
    
    
    @action(detail=True, methods=['get'])
    def buscar_contatos(self, request, pk=None):
        solicitacao = Solicitacao.objects.get(id=pk)
        contatos = ContatoSolicitacao.objects.filter(solicitacao=solicitacao)
        serial = ContatoSolicitacaoSerializer(contatos, many=True)
        return Response({'Mensagem': 'Contatos', 'data': serial.data}, status=status.HTTP_200_OK)
    
    @action(detail=True, methods=['get'])
    def buscar_endereco(self, request, pk=None):
        solicitacao = Solicitacao.objects.get(id=pk)
        serial = EnderecoSerializer(solicitacao.endereco)
        return Response({'Mensagem': 'Endereco', 'data': serial.data}, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['post'])
    def registrar_pagamento(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
        
        id_solicitacao = request.data.get('id')
        valor = Decimal(request.data.get('valor'))
        boleto = request.FILES.get('boleto')

        try:
            solicitacao = Solicitacao.objects.get(id=id_solicitacao)
        except Solicitacao.DoesNotExist:
            return Response({"Mensagem": "Solicitação não encontrada"}, status=status.HTTP_404_NOT_FOUND)
        
        if solicitacao.status == 'Deferido' or solicitacao.status == 'Indeferido':
            return Response({"Mensagem": f"Não é possível registrar pagamento para uma solicitação com status '{solicitacao.status}'"}, status=status.HTTP_400_BAD_REQUEST)
        

        solicitacao.status = 'Aguardando Pagamento'
        solicitacao.save()

        if not valor:
            if solicitacao.tipo == 1:
                sol = SolicitacaoEnquadramento.objects.filter(solicitacao=solicitacao)
                valor = buscar_valor_taxa(solicitacao.entidade, solicitacao.tipo, sol.tipo, sol.porte)
            else:
                valor = buscar_valor_taxa(solicitacao.entidade, solicitacao.tipo)
            
        PagamentoTaxa.objects.create(
            solicitacao=solicitacao,
            valor=valor,
        )

        Logs.objects.create(
            solicitacao=solicitacao,
            tecnico=user['usuario'],
            requerente=None,
            procurador=None,
            estagio=1,
            acao=4,
            descricao='Pagamento registrado, aguardando envio da NF.'
        )

        contatos_req = ContatoSolicitacao.objects.filter(solicitacao=solicitacao, entidade=None, tipo__in=[1, 2])

        obj_cont = []
        for obj in contatos_req:
            obj_cont.append(obj.usuario)

        notification(
            obj_cont,
            solicitacao.entidade,
            f'O pagamento da solicitação do código {solicitacao.id} foi registrado, acesse o sistema para enviar a nota fiscal e dar continuidade ao processo.',
            3
        )

        return Response({"Mensagem": "Pagamento registrado com sucesso"}, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['get'])
    def buscar_pagamento(self, request):
        id_solicitacao = request.query_params.get('id')

        try:
            solicitacao = Solicitacao.objects.get(id=id_solicitacao)
        except Solicitacao.DoesNotExist:
            return Response({"Mensagem": "Solicitação não encontrada"}, status=status.HTTP_404_NOT_FOUND)

        try:
            pagamento = PagamentoTaxa.objects.get(solicitacao=solicitacao)
            serial = PagamentoTaxaSerializer(pagamento)
            return Response({'Mensagem': 'Pagamento', 'data': serial.data}, status=status.HTTP_200_OK)
        except PagamentoTaxa.DoesNotExist:
            return Response({"Mensagem": "Pagamento não encontrado"}, status=status.HTTP_404_NOT_FOUND)
        
    @action(detail=False, methods=['patch'])
    def atualizar_pagamento(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
        
        id_pagamento = request.data.get('id')
        valor = Decimal(request.data.get('valor')) if request.data.get('valor') else None
        boleto = request.FILES.get('boleto')

        try:
            pagamento = PagamentoTaxa.objects.get(id=id_pagamento)
            if valor is not None:
                pagamento.valor = valor


            pagamento.save()

            Logs.objects.create(
                solicitacao=pagamento.solicitacao,
                tecnico=user['usuario'],
                requerente=None,
                procurador=None,
                estagio=1,
                acao=2,
                descricao='Pagamento atualizado pelo técnico.'
            )

            contatos_req = ContatoSolicitacao.objects.filter(solicitacao=pagamento.solicitacao, entidade=None, tipo__in=[1, 2])

            obj_cont = []
            for obj in contatos_req:
                obj_cont.append(obj.usuario)

            notification(
                obj_cont,
                pagamento.solicitacao.entidade,
                f'O pagamento da solicitação do código {pagamento.solicitacao.id} foi atualizado com novos valores e/ou boletos, acesse o sistema para enviar a nota fiscal e dar continuidade ao processo.',
                3
            )

            return Response({"Mensagem": "Pagamento atualizado com sucesso"}, status=status.HTTP_200_OK)
        except PagamentoTaxa.DoesNotExist:
            return Response({"Mensagem": "Pagamento não encontrado"}, status=status.HTTP_404_NOT_FOUND)
        
    @action(detail=False, methods=['post'])
    def realizar_pagamento(self, request):
        id_pagamento = request.data.get('id')
        user = UsuarioData(request.user)
        try:
            pagamento = PagamentoTaxa.objects.get(id=id_pagamento)

            if user['usuario'] != pagamento.solicitacao.requerente:
                if not ContatoSolicitacao.objects.filter(solicitacao=pagamento.solicitacao, usuario=user['usuario'], tipo=2):
                    return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
            

            pagamento.data_pagamento = datetime.now()
            pagamento.save()

            Logs.objects.create(
                solicitacao=pagamento.solicitacao,
                tecnico=user['usuario'],
                requerente=None,
                procurador=None,
                estagio=1,
                acao=5,
                descricao='Pagamento marcado como realizado pelo técnico.'
            )

            contatos_req = ContatoSolicitacao.objects.filter(solicitacao=pagamento.solicitacao, entidade=None, tipo__in=[1, 2])

            obj_cont = []
            for obj in contatos_req:
                obj_cont.append(obj.usuario)

            notification(
                obj_cont,
                pagamento.solicitacao.entidade,
                f'O pagamento da solicitação do código {pagamento.solicitacao.id} foi enviado, o processo de {pagamento.solicitacao.get_nome_tipo()} está em análise pelos técnicos, fique atento para novas notificações do andamento.',
                2
            )

            tecnicos = EntidadeUsuario.objects.filter(entidade=pagamento.solicitacao.entidade)
            contatos = []

            for obj in tecnicos:
                contatos.append(obj.usuario)

            notification(
                contatos,
                pagamento.solicitacao.entidade,
                'Foi feito o pagamento do boleto para a solicitação do código interno: ' + str(pagamento.solicitacao.id) + ' do tipo ' + pagamento.solicitacao.get_nome_tipo() + ', acesse o sistema para mais informações',
                2
            )

            return Response({"Mensagem": "Pagamento registrado com sucesso"}, status=status.HTTP_200_OK)
        except PagamentoTaxa.DoesNotExist:
            return Response({"Mensagem": "Pagamento não encontrado"}, status=status.HTTP_404_NOT_FOUND)
        
    @action(detail=False, methods=['post'])
    def aprovar_pagamento(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
        
        id_pagamento = request.data.get('id')
        pago = request.data.get('pago')

        try:
            pagamento = PagamentoTaxa.objects.get(id=id_pagamento)
        except PagamentoTaxa.DoesNotExist:
            return Response({"Mensagem": "Pagamento não encontrado"}, status=status.HTTP_404_NOT_FOUND)
        
        if pago == 'false':
            
            pagamento.data_pagamento = None
            pagamento.save()

            contatos = ContatoSolicitacao.objects.filter(solicitacao=pagamento.solicitacao, entidade=None, tipo__in=[1, 2])

            obj_cont = []
            for obj in contatos:
                obj_cont.append(obj.usuario)
            
            notification(
                obj_cont,
                pagamento.solicitacao.entidade,
                f'O pagamento da solicitação do código {pagamento.solicitacao.id} foi reprovado pelos técnicos, o processo de {pagamento.solicitacao.get_nome_tipo()} está com pagamento pendente novamente.',
                2
            )

            return Response({"Mensagem": "Pagamento marcado como não realizado, NF removida"}, status=status.HTTP_200_OK)

        pagamento.solicitacao.status = 'Em Análise'
        pagamento.solicitacao.save()
        pagamento.pago = True
        pagamento.save()

        Logs.objects.create(
            solicitacao=pagamento.solicitacao,
            tecnico=user['usuario'],
            requerente=None,
            procurador=None,
            estagio=1,
            acao=6,
            descricao='Pagamento aprovado pelos técnicos, solicitação em análise final.'
        )

        contatos = ContatoSolicitacao.objects.filter(solicitacao=pagamento.solicitacao, entidade=None, tipo__in=[1, 2])

        obj_cont = []
        for obj in contatos:
            obj_cont.append(obj.usuario)
        
        notification(
            obj_cont,
            pagamento.solicitacao.entidade,
            f'O pagamento da solicitação do código {pagamento.solicitacao.id} foi aprovado pelos técnicos, o processo de {pagamento.solicitacao.get_nome_tipo()} está em análise final, fique atento para novas notificações do andamento.',
            2
        )

        return Response({"Mensagem": "Pagamento aprovado, solicitação em análise final"}, status=status.HTTP_200_OK)