from datetime import datetime, timedelta
from decimal import Decimal
from rest_framework import viewsets, status
from rest_framework.decorators import action
from django.db import transaction
from django.utils import timezone
from rest_framework.response import Response
from Entidade.models import EntidadeUsuario
from Usuarios.utils import UsuarioData, papel_efetivo
from Usuarios.serializer import EnderecoSerializer
from Usuarios.models import Usuario, Endereco, Contato, Cidade
from .models import (ContatoFiscalizacao, ContestacaoMulta, PagamentoMulta, TermoApreensao, Fiscalizacao, TermoNotificacaoCampo, TermoAdvertenciaCampo, AutoInfracaoCampo, AutoInterdicaoEmbargo, Multa,
    ParecerJuridico, CadernoCampo, FiscalizacaoAnexo)
from .serializer import (MultaSerializer, MultaCompletaSerializer, FiscalizacaoSerializer, FiscalizacaoSyncSerializer, TermoApreensaoSerializer, ParecerJuridicoSerializer, ContestacaoMultaSerializer, FiscalizacaoAvulsaSerializer,
     AutoInfracaoCampoSerializer, PagamentoMultaSerializer, TermoAdvertenciaCampoSerializer, TermoNotificacaoCampoSerializer, CadernoCampoSerializer, AutoInterdicaoEmbargoSerializer, FiscalizacaoAnexoSerializer)
from Solicitacao.models import ContatoSolicitacao
from Auxiliares.models import Anexo
from Auxiliares.utils import formatar_texto, notification, return_prazo
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework_simplejwt.authentication import JWTAuthentication
import json
from django.db.models import Case, When, Value, IntegerField, Q
from Auxiliares.views import _auth_headers, S3_BASE_URL, _upload_to_s3
import requests
from django.conf import settings
from django.utils.dateparse import parse_datetime, parse_date

class FiscalizacaoViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    authentication_classes = (JWTAuthentication,)
    queryset = Fiscalizacao.objects.all()
    serializer_class = FiscalizacaoSerializer

    @action(detail=True, methods=['get'])
    def detalhe_completo(self, request, pk=None):
        user = UsuarioData(request.user)

        try:
            fiscalizacao = Fiscalizacao.objects.select_related(
                'entidade', 'responsavel', 'fiscalizado', 'endereco',
                'condicionante', 'solicitacao'
            ).get(id=pk)
        except Fiscalizacao.DoesNotExist:
            return Response(
                {"Mensagem": "Fiscalização não encontrada."},
                status=status.HTTP_404_NOT_FOUND
            )

        if user['role'] == 2:
            tem_acesso = (
                fiscalizacao.entidade == user['entidade'] or
                ContatoFiscalizacao.objects.filter(
                    fiscalizacao=fiscalizacao, entidade=user['entidade']
                ).exists()
            )
            if not tem_acesso:
                return Response(
                    {"Mensagem": "Sem autorização!"},
                    status=status.HTTP_403_FORBIDDEN
                )
        else:
            if fiscalizacao.fiscalizado != user['usuario']:
                return Response(
                    {"Mensagem": "Sem autorização!"},
                    status=status.HTTP_403_FORBIDDEN
                )

        documentos      = FiscalizacaoAnexo.objects.filter(fiscalizacao=fiscalizacao).select_related('anexo')
        cadernos        = CadernoCampo.objects.filter(fiscalizacao=fiscalizacao).select_related('tecnico')
        notificacoes    = TermoNotificacaoCampo.objects.filter(fiscalizacao=fiscalizacao).select_related('tecnico')
        advertencias    = TermoAdvertenciaCampo.objects.filter(fiscalizacao=fiscalizacao).select_related('tecnico')
        auto_infracoes  = AutoInfracaoCampo.objects.filter(fiscalizacao=fiscalizacao).select_related('tecnico')
        interdicoes     = AutoInterdicaoEmbargo.objects.filter(fiscalizacao=fiscalizacao).select_related('tecnico')
        apreensoes      = TermoApreensao.objects.filter(fiscalizacao=fiscalizacao).select_related('tecnico')
        multas          = Multa.objects.filter(fiscalizacao=fiscalizacao).select_related('tecnico', 'auto_infracao', 'entidade')
        pareceres       = ParecerJuridico.objects.filter(fiscalizacao=fiscalizacao).select_related('anexo')

        multas_data = []
        for multa in multas:
            multa_serialized = MultaSerializer(multa).data
            pagamentos   = PagamentoMulta.objects.filter(multa=multa).select_related('boleto', 'nf')
            contestacoes = ContestacaoMulta.objects.filter(multa=multa).select_related(
                'documento_justificativa', 'documento_retorno'
            )
            multa_serialized['pagamentos']   = PagamentoMultaSerializer(pagamentos, many=True).data
            multa_serialized['contestacoes'] = ContestacaoMultaSerializer(contestacoes, many=True).data
            multas_data.append(multa_serialized)

        return Response(
            {
                "fiscalizacao":        FiscalizacaoSerializer(fiscalizacao).data,
                "documentos":          FiscalizacaoAnexoSerializer(documentos, many=True).data,
                "cadernos_campo":      CadernoCampoSerializer(cadernos, many=True).data,
                "notificacoes":        TermoNotificacaoCampoSerializer(notificacoes, many=True).data,
                "advertencias":        TermoAdvertenciaCampoSerializer(advertencias, many=True).data,
                "auto_infracoes":      AutoInfracaoCampoSerializer(auto_infracoes, many=True).data,
                "interdicoes_embargos": AutoInterdicaoEmbargoSerializer(interdicoes, many=True).data,
                "apreensoes":          TermoApreensaoSerializer(apreensoes, many=True).data,
                "multas":              multas_data,
                "pareceres_juridicos": ParecerJuridicoSerializer(pareceres, many=True).data,
            },
            status=status.HTTP_200_OK
        )

    def list(self, request):
        user = UsuarioData(request.user)

        if user['role'] == 2:
            ids_compartilhadas = ContatoFiscalizacao.objects.filter(
                entidade=user['entidade']
            ).values_list('fiscalizacao_id', flat=True)

            ids_entidade = set(
                Fiscalizacao.objects.filter(
                    Q(entidade=user['entidade']) | Q(id__in=ids_compartilhadas)
                ).values_list('id', flat=True)
            )

            ids_meus = set(
                Fiscalizacao.objects.filter(fiscalizado=user['usuario'])
                    .values_list('id', flat=True)
            )

            fiscalizacao = Fiscalizacao.objects.filter(
                Q(id__in=ids_entidade) | Q(id__in=ids_meus)
            ).annotate(
                is_meu=Case(
                    When(id__in=ids_meus, then=Value(1)),
                    default=Value(0),
                    output_field=IntegerField(),
                )
            ).order_by('-is_meu', '-id').distinct()
        else:
            fiscalizacao = Fiscalizacao.objects.filter(fiscalizado=user['usuario']).order_by('-id')

        serial = FiscalizacaoSerializer(fiscalizacao, many=True)
        return Response({"Fiscalizacoes": serial.data}, status=status.HTTP_200_OK)

    def retrieve(self, request, pk):
        user = UsuarioData(request.user)
        try:
            fiscalizacao = Fiscalizacao.objects.get(id=pk)
            docs = FiscalizacaoAnexo.objects.filter(fiscalizacao=fiscalizacao)
            serial_docs = FiscalizacaoAnexoSerializer(docs, many=True)
        except Fiscalizacao.DoesNotExist:
            return Response({"Mensagem": "Fiscalizacao não encontrada"}, status=status.HTTP_204_NO_CONTENT)

        if user['role'] == 2:
            tem_acesso = (
                fiscalizacao.entidade == user['entidade'] or
                ContatoFiscalizacao.objects.filter(
                    fiscalizacao=fiscalizacao, entidade=user['entidade']
                ).exists()
            )
            if not tem_acesso:
                return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
        else:
            if fiscalizacao.fiscalizado != user['usuario']:
                return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        papel = papel_efetivo(
            user,
            fiscalizacao.entidade
        )

        serial = FiscalizacaoSerializer(fiscalizacao)
        return Response({
            "Fiscalizacao": serial.data,
            "Documentos": serial_docs.data,
            "papel_no_processo": papel,
        }, status=status.HTTP_200_OK)
        
    @action(detail=True, methods=['post'])
    def encerrar(self, request, pk):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        try:
            fiscalizacao = Fiscalizacao.objects.get(id=pk)
        except Fiscalizacao.DoesNotExist:
            return Response({"Mensagem": "Fiscalização não encontrada."}, status=status.HTTP_204_NO_CONTENT)

        decisao = request.data.get('decisao')
        data_fim = datetime.now()

        if decisao:
            fiscalizacao.data_fim = data_fim
            fiscalizacao.status = 'Concluída'
            text = "A fiscalização " + str(fiscalizacao.id) + " foi finalizada com decisão: positiva, acesse o sistema para acessar as informações"
        else:
            fiscalizacao.data_fim = data_fim
            fiscalizacao.status = 'Cancelada'
            text = "A fiscalização " + str(fiscalizacao.id) + " foi finalizada com decisão: cancelada, acesse o sistema para acessar as informações"

        vinculos = ContatoSolicitacao.objects.filter(solicitacao=fiscalizacao.solicitacao, entidade=None)
        contatos = []
        for obj in vinculos:
            if obj.tipo != 3:
                contatos.append(obj.usuario)

        notification(contatos, fiscalizacao.entidade, text, 3)
        fiscalizacao.responsavel = user['usuario']
        fiscalizacao.save()

        return Response({"Mensagem": "Fiscalizaçao Encerrada"}, status=status.HTTP_200_OK)
           
    def create(self, request):
        user = UsuarioData(request.user)
        if user:
            try:
                requerente_data = Usuario.objects.get(
                    cpf=request.data.get('cpf')
                    ) or Usuario.objects.get(
                        cnpj=request.data.get('cnpj')
                        )
            except Usuario.DoesNotExist:
                contato = Contato.objects.create(
                    telefone=request.data.get('telefone'),
                    celular=request.data.get('celular')
                )
            
                endereco, NovoEndereco = Endereco.objects.get_or_create(
                    logradouro=request.data.get('Rlogradouro'),
                    numero=request.data.get('Rnumero'),
                    complemento=request.data.get('Rcomplemento'),
                    bairro=request.data.get('Rbairro'),
                    cep=request.data.get('Rcep'),
                    estado_str=request.data.get('Ruf'),
                    cidade_str=request.data.get('Rmunicipio')
                )

                anexo = request.FILES.get('comprovante')
                arquivo = None
                if anexo:
                    key_sistema = getattr(settings, 'ID_SYSTEM_S3_CLIENTS', '')
                    s3_resp = _upload_to_s3(anexo, key_sistema)
                    arquivo = Anexo.objects.create(
                        nome='Comprovante de Inscrição Estadual',
                        local_storage=s3_resp.get('storage_key'),
                        reference_id=s3_resp.get('id'),
                    )

                requerente_data = Usuario.objects.create(
                    interno=False,
                    cadastrado=False,
                    usuario_sistema=None,
                    contato=contato,
                    endereco=endereco if endereco else NovoEndereco,
                    cpf=request.data.get('cpf'),
                    cnpj=request.data.get('cnpj'),
                    nome_fantasia=request.data.get('nome_fantasia'),
                    tipo=request.data.get('Rtipo'),
                    comprovante_inscricao_estadual=arquivo
                )

            justificativa = request.data.get('justificativa')
            clean_justificativa = formatar_texto(justificativa)

            municipio_nome_req = request.data.get('municipio')
            cidade_req = Cidade.objects.get(nome=municipio_nome_req)
            
            endereco, NovoEndereco = Endereco.objects.get_or_create(
                logradouro=request.data.get('logradouro'),
                numero=request.data.get('numero'),
                complemento=request.data.get('complemento'),
                bairro=request.data.get('bairro'),
                cep=request.data.get('cep'),
                estado=cidade_req.estado,
                cidade=cidade_req
            )
            
            fiscalizacao = Fiscalizacao.objects.create(
                data_inicio=request.data.get('data_inicio'),
                entidade=user['entidade'],
                fiscalizado=requerente_data,
                endereco=endereco if endereco else NovoEndereco,
                responsavel=user['usuario'],
                coordenadas=request.data.get('coordenadas'),
                justificativa=clean_justificativa,
            )

            serial = FiscalizacaoSerializer(fiscalizacao)
            return Response({
                'Mensagem': 'Fiscalização criada com sucesso!', 
                'Fiscalizacao': serial.data}, 
                status.HTTP_201_CREATED
                )
        
    def partial_update(self, request, pk=None):
        user = UsuarioData(request.user)
        if not user:
            return Response({'Erro': 'Usuário não autenticado.'}, status.HTTP_401_UNAUTHORIZED)

        try:
            fiscalizacao = Fiscalizacao.objects.get(pk=pk)
        except Fiscalizacao.DoesNotExist:
            return Response({'Erro': 'Fiscalização não encontrada.'}, status.HTTP_404_NOT_FOUND)

        cpf  = request.data.get('cpf')
        cnpj = request.data.get('cnpj')

        if cpf or cnpj:
            try:
                if cpf:
                    requerente_data = Usuario.objects.get(cpf=cpf)
                else:
                    requerente_data = Usuario.objects.get(cnpj=cnpj)
            except Usuario.DoesNotExist:
                contato = Contato.objects.create(
                    telefone=request.data.get('telefone'),
                    celular=request.data.get('celular')
                )

                endereco_req, novo_end_req = Endereco.objects.get_or_create(
                    logradouro=request.data.get('Rlogradouro'),
                    numero=request.data.get('Rnumero'),
                    complemento=request.data.get('Rcomplemento'),
                    bairro=request.data.get('Rbairro'),
                    cep=request.data.get('Rcep'),
                    estado_str=fiscalizacao.entidade.endereco.estado_str,
                    cidade_str=fiscalizacao.entidade.endereco.cidade_str
                )

                anexo = request.FILES.get('comprovante')
                arquivo = None
                if anexo:
                    key_sistema = getattr(settings, 'ID_SYSTEM_S3_CLIENTS', '')
                    s3_resp = _upload_to_s3(anexo, key_sistema)
                    arquivo = Anexo.objects.create(
                        nome='Comprovante de Inscrição Estadual',
                        local_storage=s3_resp.get('storage_key'),
                        reference_id=s3_resp.get('id'),
                    )

                requerente_data = Usuario.objects.create(
                    interno=False,
                    cadastrado=False,
                    usuario_sistema=None,
                    contato=contato,
                    endereco=endereco_req if endereco_req else novo_end_req,
                    cpf=cpf,
                    cnpj=cnpj,
                    nome_fantasia=request.data.get('nome_fantasia'),
                    tipo=request.data.get('Rtipo'),
                    comprovante_inscricao_estadual=arquivo
                )

            fiscalizacao.fiscalizado = requerente_data
        else:
            fiscalizacao.fiscalizado = None

        endereco = Endereco.objects.filter(
            logradouro=request.data.get('logradouro'),
            numero=request.data.get('numero'),
            complemento=request.data.get('complemento'),
            bairro=request.data.get('bairro'),
            cep=request.data.get('cep'),
            estado_str=fiscalizacao.entidade.endereco.estado_str,
            cidade_str=fiscalizacao.entidade.endereco.cidade_str
        ).first()

        if endereco:
            fiscalizacao.endereco = endereco
        else:
            novo_endereco = Endereco.objects.create(
                logradouro=request.data.get('logradouro'),
                numero=request.data.get('numero'),
                complemento=request.data.get('complemento'),
                bairro=request.data.get('bairro'),
                cep=request.data.get('cep'),
                estado_str=fiscalizacao.entidade.endereco.estado_str,
                cidade_str=fiscalizacao.entidade.endereco.cidade_str
            )
            fiscalizacao.endereco = novo_endereco

        if 'coordenadas' in request.data:
            fiscalizacao.coordenadas = request.data.get('coordenadas')

        if 'justificativa' in request.data:
            fiscalizacao.justificativa = formatar_texto(request.data.get('justificativa'))

        fiscalizacao.save()

        serial = FiscalizacaoSerializer(fiscalizacao)
        return Response(
            {'Mensagem': 'Fiscalização atualizada com sucesso!', 'Fiscalizacao': serial.data},
            status.HTTP_200_OK
        )
    
    @action(detail=False, methods=['post'], permission_classes=[AllowAny])
    def avulsa(self, request):

        try:
            payload = request.data
            client_uuid = payload.get('client_uuid')
            justificativa = payload.get('justificativa')
            coordenadas = payload.get('coordenadas')

            if not client_uuid:
                return Response({"error": "client_uuid é obrigatório"}, status=status.HTTP_400_BAD_REQUEST)
            if not justificativa or not coordenadas:
                return Response({"error": "Justificativa e Coordenadas são obrigatórios"}, status=status.HTTP_400_BAD_REQUEST)

            with transaction.atomic():
                fiscalizacao = Fiscalizacao.objects.filter(client_uuid=client_uuid).first()
                is_update = fiscalizacao is not None

                responsavel = self._get_responsavel(request.user)
                fiscalizado = self._get_or_create_fiscalizado(payload, responsavel)

                entidade = EntidadeUsuario.objects.get(usuario=responsavel).entidade

                data_inicio_raw = payload.get('data_inicio')
                data_inicio = None
                if data_inicio_raw:
                    parsed = parse_datetime(str(data_inicio_raw)) or parse_date(str(data_inicio_raw))
                    data_inicio = parsed.date() if hasattr(parsed, 'date') else parsed

                fiscalizacao_data = {
                    'data_inicio': data_inicio,
                    'entidade': entidade,
                    'responsavel': responsavel,
                    'fiscalizado': fiscalizado,
                    'endereco': None,
                    'coordenadas': coordenadas,
                    'justificativa': formatar_texto(justificativa),
                    'status': payload.get('status', 'Em Andamento')
                }

                if is_update:
                    for key, value in fiscalizacao_data.items():
                        setattr(fiscalizacao, key, value)
                    fiscalizacao.save()
                else:
                    fiscalizacao_data['client_uuid'] = client_uuid
                    fiscalizacao = Fiscalizacao.objects.create(**fiscalizacao_data)

                serializer = FiscalizacaoSyncSerializer(fiscalizacao)
                return Response({
                    'sucesso': True,
                    'id_servidor': fiscalizacao.id,
                    'mensagem': 'Sincronizado com sucesso',
                    'dados': serializer.data
                }, status=status.HTTP_201_CREATED if not is_update else status.HTTP_200_OK)

        except Exception as e:
            import traceback
            traceback.print_exc()
            return Response({"sucesso": False, "error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    def _get_responsavel(self, user):
        try:
            return Usuario.objects.get(usuario_sistema=user)
        except Usuario.DoesNotExist:
            raise Exception("Usuário técnico não encontrado. Verifique se o login está vinculado a um Usuario.")

    def _get_or_create_fiscalizado(self, payload, responsavel):
        fisc_data = payload.get('fiscalizado', {}) or {}
        cpf = fisc_data.get('cpf') or None
        cnpj = fisc_data.get('cnpj') or None

        if not cpf and not cnpj:
            raise Exception("CPF ou CNPJ do fiscalizado é obrigatório.")

        if cpf:
            fiscalizado = Usuario.objects.filter(cpf=cpf).first()
        else:
            fiscalizado = Usuario.objects.filter(cnpj=cnpj).first()

        if fiscalizado:
            return fiscalizado

        cidade_str = ''
        estado_str = ''
        if responsavel and responsavel.endereco:
            cidade_str = responsavel.endereco.cidade_str or ''
            estado_str = responsavel.endereco.estado_str or ''

        endereco = Endereco.objects.create(
            logradouro='',
            bairro='',
            numero='S/N',
            cep='',
            complemento='',
            cidade_str=cidade_str,
            estado_str=estado_str,
        )

        contato = Contato.objects.create(telefone='', celular='')

        return Usuario.objects.create(
            interno=False,
            cadastrado=False,
            usuario_sistema=None,
            contato=contato,
            endereco=endereco,
            cpf=cpf,
            cnpj=cnpj,
            nome_fantasia=fisc_data.get('nome_fantasia', ''),
            tipo=1
        )
    
    def _processar_anexos(self, fiscalizacao, anexos_data):
        pass

    def _processar_cadernos_campo(self, fiscalizacao, cadernos_data):
        pass

    @action(detail=False, methods=['get', 'post'])
    def sincronizar(self, request):
        user = UsuarioData(request.user)

        if user['role'] == 2:
            ids_compartilhadas = ContatoFiscalizacao.objects.filter(
                entidade=user['entidade']
            ).values_list('fiscalizacao_id', flat=True)
            queryset = Fiscalizacao.objects.filter(
                Q(entidade=user['entidade']) | Q(id__in=ids_compartilhadas)
            ).distinct()
        else:
            queryset = Fiscalizacao.objects.filter(fiscalizado=user['usuario'])

        ultimo_sincronismo = request.GET.get('ultimo_sincronismo') or request.data.get('ultimo_sincronismo')
        if ultimo_sincronismo:
            try:
                data_sinc = datetime.fromisoformat(ultimo_sincronismo)
                queryset = queryset.filter(updated_at__gte=data_sinc)
            except (ValueError, TypeError):
                pass

        serializer = FiscalizacaoSyncSerializer(queryset, many=True)
        return Response({
            "resumo": {
                "total_fiscalizacoes": queryset.count(),
                "enviados_pelo_app": 0,
                "atualizados_no_servidor": 0,
                "ignorados_por_conflito": [],
                "erros": []
            },
            "dados_servidor": serializer.data,
            "timestamp_servidor": timezone.now().isoformat(),
            "ultimo_sincronismo_considerado": ultimo_sincronismo
        }, status=status.HTTP_200_OK)
    
    @action(detail=True, methods=['post'])
    def create_documentos_fiscalizacao(self, request, pk):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        try:
            fiscalizacao = Fiscalizacao.objects.get(id=pk)
        except Fiscalizacao.DoesNotExist:
            return Response({"Mensagem": "Fiscalização não encontrada."}, status=status.HTTP_204_NO_CONTENT)
    
        s3_resp = _upload_to_s3(request.FILES.get('arquivo'), fiscalizacao.entidade.client_id_s3)

        anexo = Anexo.objects.create(
            nome=request.data.get('nome'),
            local_storage=s3_resp.get('storage_key'),
            reference_id=s3_resp.get('id'),
        )

        documentos = FiscalizacaoAnexo.objects.create(
            fiscalizacao=fiscalizacao,
            item=anexo.nome,
            anexo=anexo
        )

        serial = FiscalizacaoAnexoSerializer(documentos)
        return Response({"Documento": serial.data}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'])
    def delete_documentos_fiscalizacao(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        try:
            id = int(request.data.get('id'))
            documentos = FiscalizacaoAnexo.objects.get(id=id)

            try:
                url = f'{S3_BASE_URL}/{documentos.anexo.reference_id}'
                requests.delete(url, headers=_auth_headers())
            except Exception as e:
                pass

            documentos.delete()
            return Response({"Mensagem": "Documento excluído com sucesso!"}, status=status.HTTP_200_OK)
        except FiscalizacaoAnexo.DoesNotExist:
            return Response({"Mensagem": "Documento não encontrado."}, status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['get'])
    def Pegarcaderno(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            try:
                fiscalizacao = Fiscalizacao.objects.get(id=pk)
            except Fiscalizacao.DoesNotExist:
                return Response({'Mensagem': 'Fiscalização não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
            caderno = CadernoCampo.objects.filter(fiscalizacao=fiscalizacao)
            serial = CadernoCampoSerializer(caderno, many=True)
            return Response({'Cadernos': serial.data}, status.HTTP_200_OK)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

    @action(detail=True, methods=['post'])
    def Criarcaderno(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            try:
                fiscalizacao = Fiscalizacao.objects.get(id=pk)
            except Fiscalizacao.DoesNotExist:
                return Response({'Mensagem': 'Fiscalização não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
            clean_anotacao = formatar_texto(request.data.get('anotacao'))
            caderno = CadernoCampo.objects.create(
                fiscalizacao=fiscalizacao,
                tecnico=user['usuario'],
                anotacao=clean_anotacao
            )
            serial = CadernoCampoSerializer(caderno)
            return Response({'Mensagem': 'Caderno de campo adicionado com sucesso!', 'Caderno': serial.data}, status.HTTP_201_CREATED)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
    @action(detail=False, methods=['put'])
    def Editarcaderno(self, request):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            try:
                caderno = CadernoCampo.objects.get(id=request.data.get('id_caderno'))
            except CadernoCampo.DoesNotExist:
                return Response({'Mensagem': 'Caderno não encontrado.'}, status=status.HTTP_204_NO_CONTENT)
            if caderno.tecnico != user['usuario']:
                return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
            if request.data.get('anotacao'):
                caderno.anotacao = formatar_texto(request.data.get('anotacao'))
            caderno.save()
            serial = CadernoCampoSerializer(caderno)
            return Response({'Mensagem': 'Caderno de campo atualizado com sucesso!', 'Caderno': serial.data}, status.HTTP_200_OK)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
    @action(detail=True, methods=['delete'])
    def Excluircaderno(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            try:
                caderno = CadernoCampo.objects.get(id=request.data.get('id_caderno'))
            except CadernoCampo.DoesNotExist:
                return Response({'Mensagem': 'Caderno não encontrado.'}, status=status.HTTP_204_NO_CONTENT)
            if caderno.tecnico != user['usuario']:
                return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
            caderno.delete()
            return Response({'Mensagem': 'Caderno de campo deletado com sucesso!'}, status.HTTP_200_OK)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

    @action(detail=True, methods=['get'])
    def buscar_endereco(self, request, pk=None):
        try:
            fiscalizacao = Fiscalizacao.objects.get(id=pk)
        except Fiscalizacao.DoesNotExist:
            return Response({'Mensagem': 'Fiscalização não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
        serial = EnderecoSerializer(fiscalizacao.endereco)
        return Response({'Mensagem': 'Endereco', 'data': serial.data}, status=status.HTTP_200_OK)

    @action(detail=True, methods=['get'])
    def PegartermoNotificacao(self, request, pk=None):
        try:
            fiscalizacao = Fiscalizacao.objects.get(id=pk)
            termo = TermoNotificacaoCampo.objects.filter(fiscalizacao=fiscalizacao)
            serial = TermoNotificacaoCampoSerializer(termo, many=True)
            return Response({'Termo de Notificação': serial.data}, status.HTTP_200_OK)
        except Fiscalizacao.DoesNotExist:
            return Response({'Mensagem': 'Fiscalização não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
        except TermoNotificacaoCampo.DoesNotExist:
            return Response({'Mensagem': 'Termo de Notificação não encontrado.'}, status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['post'])
    def CriartermoNotificacao(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            try:
                fiscalizacao = Fiscalizacao.objects.get(id=pk)
            except Fiscalizacao.DoesNotExist:
                return Response({'Mensagem': 'Fiscalização não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
            clean_descricao = formatar_texto(request.data.get('descricao_irregularidades'))
            clean_artigos = formatar_texto(request.data.get('artigos_infraccionados'))
            termo = TermoNotificacaoCampo.objects.create(
                fiscalizacao=fiscalizacao,
                tecnico=user['usuario'],
                data_emissao=request.data.get('data_emissao'),
                prazo_correcao=request.data.get('prazo_correcao'),
                descricao_irregularidades=clean_descricao,
                artigos_infraccionados=clean_artigos
            )

            vinculos = ContatoSolicitacao.objects.filter(solicitacao=fiscalizacao.solicitacao, entidade=None)
            contatos = []
            for obj in vinculos:
                if obj.tipo != 3:
                    contatos.append(obj.usuario)

            notification(contatos, fiscalizacao.entidade, "Foi criado um termo de notificação na fiscalização do seu empreendimento, acesso o sistema para mais informações", 3)

            serial = TermoNotificacaoCampoSerializer(termo)
            return Response({'Termo de Notificação': serial.data}, status.HTTP_200_OK)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
    @action(detail=False, methods=['put'])
    def EditartermoNotificacao(self, request):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            try:
                termo = TermoNotificacaoCampo.objects.get(id=request.data.get('id_termo'))
            except TermoNotificacaoCampo.DoesNotExist:
                return Response({'Mensagem': 'Termo de Notificação não encontrado.'}, status=status.HTTP_204_NO_CONTENT)
            termo.prazo_correcao = request.data.get('prazo_correcao') if request.data.get('prazo_correcao') else termo.prazo_correcao
            if request.data.get('descricao_irregularidades'):
                termo.descricao_irregularidades = formatar_texto(request.data.get('descricao_irregularidades'))
            if request.data.get('artigos_infraccionados'):
                termo.artigos_infraccionados = formatar_texto(request.data.get('artigos_infraccionados'))
            corrigido_raw  = request.data.get('corrigido')
            termo.corrigido = str(corrigido_raw).title() if corrigido_raw is not None else None
            termo.save()
            serial = TermoNotificacaoCampoSerializer(termo)
            return Response({'Mensagem': 'Termo de Notificação atualizado', 'Termo de Notificação': serial.data}, status.HTTP_200_OK)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

    @action(detail=True, methods=['get'])
    def PegartermoAdvertencia(self, request, pk=None):
        try:
            fiscalizacao = Fiscalizacao.objects.get(id=pk)
            termo = TermoAdvertenciaCampo.objects.filter(fiscalizacao=fiscalizacao)
            serial = TermoAdvertenciaCampoSerializer(termo, many=True)
            return Response({'Termo de Advertência': serial.data}, status.HTTP_200_OK)
        except Fiscalizacao.DoesNotExist:
            return Response({'Mensagem': 'Fiscalização não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
        except TermoAdvertenciaCampo.DoesNotExist:
            return Response({'Mensagem': 'Termo de Advertência não encontrado.'}, status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['post'])
    def CriartermoAdvertencia(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            try:
                fiscalizacao = Fiscalizacao.objects.get(id=pk)
            except Fiscalizacao.DoesNotExist:
                return Response({'Mensagem': 'Fiscalização não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
            clean_fund = formatar_texto(request.data.get('fundamentacao_legal'))
            termo = TermoAdvertenciaCampo.objects.create(
                fiscalizacao=fiscalizacao,
                tecnico=user['usuario'],
                prazo_correcao=request.data.get('prazo_correcao'),
                data_emissao=request.data.get('data_emissao'),
                fundamentacao_legal=clean_fund
            )

            vinculos = ContatoSolicitacao.objects.filter(solicitacao=fiscalizacao.solicitacao, entidade=None)
            contatos = []
            for obj in vinculos:
                if obj.tipo != 3:
                    contatos.append(obj.usuario)

            notification(contatos, fiscalizacao.entidade, "Foi criado um termo de advertência na fiscalização do seu empreendimento, acesso o sistema para mais informações", 3)

            serial = TermoAdvertenciaCampoSerializer(termo)
            return Response({'Termo de Advertência': serial.data}, status.HTTP_200_OK)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
    @action(detail=False, methods=['put'])
    def EditartermoAdvertencia(self, request):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            try:
                termo = TermoAdvertenciaCampo.objects.get(id=request.data.get('id_termo'))
            except TermoAdvertenciaCampo.DoesNotExist:
                return Response({'Mensagem': 'Termo de Advertência não encontrado.'}, status=status.HTTP_404_NOT_FOUND)

            if request.data.get('fundamentacao_legal'):
                termo.fundamentacao_legal = formatar_texto(request.data.get('fundamentacao_legal'))

            if request.data.get('prazo_correcao'):
                termo.prazo_correcao = request.data.get('prazo_correcao')

            if 'corrigido' in request.data:
                corrigido = request.data.get('corrigido')

                if isinstance(corrigido, bool):
                    termo.corrigido = corrigido
                elif corrigido is None:
                    termo.corrigido = None
                elif str(corrigido).lower() == 'true':
                    termo.corrigido = True
                elif str(corrigido).lower() == 'false':
                    termo.corrigido = False
                elif str(corrigido).lower() in ['null', 'none', '']:
                    termo.corrigido = None

            termo.save()

            serial = TermoAdvertenciaCampoSerializer(termo)

            return Response({'Mensagem': 'Termo de Advertência atualizado', 'Termo de Advertência': serial.data}, status=status.HTTP_200_OK)

        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

    @action(detail=True, methods=['get'])
    def PegarautoInfracao(self, request, pk=None):
        try:
            fiscalizacao = Fiscalizacao.objects.get(id=pk)
            infracao = AutoInfracaoCampo.objects.filter(fiscalizacao=fiscalizacao)
            serial = AutoInfracaoCampoSerializer(infracao, many=True)
            return Response({'Auto de Infração': serial.data}, status.HTTP_200_OK)
        except Fiscalizacao.DoesNotExist:
            return Response({'Mensagem': 'Fiscalização não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
        except AutoInfracaoCampo.DoesNotExist:
            return Response({'Mensagem': 'Auto de Infração não encontrado.'}, status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['post'])
    def CriarautoInfracao(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            try:
                fiscalizacao = Fiscalizacao.objects.get(id=pk)
            except Fiscalizacao.DoesNotExist:
                return Response({'Mensagem': 'Fiscalização não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
            if request.data.get('artigos_infraccionados'):
                clean_art = formatar_texto(request.data.get('artigos_infraccionados'))
            if request.data.get('descricao_fatos'):
                clean_fatos = formatar_texto(request.data.get('descricao_fatos'))
            infracao = AutoInfracaoCampo.objects.create(
                fiscalizacao=fiscalizacao,
                tecnico=user['usuario'],
                artigos_infraccionados=clean_art,
                data_lavratura=request.data.get('data_lavratura'),
                descricao_fatos=clean_fatos,
                valor_multa_base=Decimal(request.data.get('valor_multa_base')),
            )
            data_cobranca = infracao.created_at

            data_vencimento = datetime.now() + timedelta(days=45)

            Multa.objects.create(
                fiscalizacao=fiscalizacao,
                entidade=fiscalizacao.entidade,
                tecnico=user['usuario'],
                auto_infracao=infracao,
                data_cobranca=data_cobranca,
                data_vencimento=data_vencimento,
                valor=infracao.valor_multa_base,
                status='Pendente',
                fundamentacao_legal=clean_art
            )

            vinculos = ContatoSolicitacao.objects.filter(solicitacao=fiscalizacao.solicitacao, entidade=None)
            contatos = []
            for obj in vinculos:
                if obj.tipo != 3:
                    contatos.append(obj.usuario)

            notification(contatos, fiscalizacao.entidade, "Foi criado um auto de infração e multa mediante a fiscalização do seu empreendimento, acesso o sistema para mais informações", 3)

            return Response(status.HTTP_200_OK)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
    @action(detail=False, methods=['put'])
    def EditarautoInfracao(self, request):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            try:
                infracao = AutoInfracaoCampo.objects.get(id=request.data.get('id_infracao'))
            except AutoInfracaoCampo.DoesNotExist:
                return Response({'Mensagem': 'Auto de Infração não encontrado.'}, status=status.HTTP_204_NO_CONTENT)
            if request.data.get('artigos_infraccionados'):
                infracao.artigos_infraccionados = formatar_texto(request.data.get('artigos_infraccionados'))
            if request.data.get('descricao_fatos'):
                infracao.descricao_fatos = formatar_texto(request.data.get('descricao_fatos'))
            infracao.data_lavratura = request.data.get('data_lavratura') if request.data.get('data_lavratura') else infracao.data_lavratura
            infracao.valor_multa_base = Decimal(request.data.get('valor_multa_base')) if request.data.get('valor_multa_base') else infracao.valor_multa_base
            corrigido_raw  = request.data.get('corrigido')
            infracao.corrigido = str(corrigido_raw).title() if corrigido_raw is not None else None
            infracao.save()
            serial = AutoInfracaoCampoSerializer(infracao)
            return Response({'Mensagem': 'Auto de Infração atualizado', 'Auto de Infração': serial.data}, status.HTTP_200_OK)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
    @action(detail=True, methods=['get'])
    def PegarautoInterdicao(self, request, pk=None):
        try:
            fiscalizacao = Fiscalizacao.objects.get(id=pk)
            interdicao = AutoInterdicaoEmbargo.objects.filter(fiscalizacao=fiscalizacao)
            serial = AutoInterdicaoEmbargoSerializer(interdicao, many=True)
            return Response({'Auto de Interdição': serial.data}, status.HTTP_200_OK)
        except Fiscalizacao.DoesNotExist:
            return Response({'Mensagem': 'Fiscalização não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
        except AutoInterdicaoEmbargo.DoesNotExist:
            return Response({'Mensagem': 'Auto de Interdição não encontrado.'}, status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['post'])
    def CriarautoInterdicao(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            try:
                fiscalizacao = Fiscalizacao.objects.get(id=pk)
            except Fiscalizacao.DoesNotExist:
                return Response({'Mensagem': 'Fiscalização não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
            if request.data.get('escopo_interdicao'):
                clean_escopo = formatar_texto(request.data.get('escopo_interdicao'))
            if request.data.get('medidas_necessarias'):
                clean_medidas = formatar_texto(request.data.get('medidas_necessarias'))
            interdicao = AutoInterdicaoEmbargo.objects.create(
                fiscalizacao=fiscalizacao,
                tecnico=user['usuario'],
                data_interdicao=request.data.get('data_interdicao'),
                escopo_interdicao=clean_escopo,
                prazo_regularizacao=request.data.get('prazo_regularizacao'),
                medidas_necessarias=clean_medidas
            )

            vinculos = ContatoSolicitacao.objects.filter(solicitacao=fiscalizacao.solicitacao, entidade=None)
            contatos = []
            for obj in vinculos:
                if obj.tipo != 3:
                    contatos.append(obj.usuario)

            notification(contatos, fiscalizacao.entidade, "Foi criado um auto de interdição mediante a fiscalização do seu empreendimento, acesso o sistema para mais informações", 3)

            serial = AutoInterdicaoEmbargoSerializer(interdicao)
            return Response({'Auto de Interdição': serial.data}, status.HTTP_200_OK)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
    @action(detail=False, methods=['put'])
    def EditarautoInterdicao(self, request):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            try:
                interdicao = AutoInterdicaoEmbargo.objects.get(id=request.data.get('id_interdicao'))
            except AutoInterdicaoEmbargo.DoesNotExist:
                return Response({'Mensagem': 'Auto de Interdição não encontrado.'}, status=status.HTTP_204_NO_CONTENT)
            if request.data.get('escopo_interdicao'):
                interdicao.escopo_interdicao = formatar_texto(request.data.get('escopo_interdicao'))
            if request.data.get('medidas_necessarias'):
                interdicao.medidas_necessarias = formatar_texto(request.data.get('medidas_necessarias'))
            interdicao.data_interdicao = request.data.get('data_interdicao') if request.data.get('data_interdicao') else interdicao.data_interdicao
            interdicao.prazo_regularizacao = request.data.get('prazo_regularizacao') if request.data.get('prazo_regularizacao') else interdicao.prazo_regularizacao
            corrigido_raw  = request.data.get('corrigido')
            interdicao.corrigido = str(corrigido_raw).title() if corrigido_raw is not None else None
            interdicao.save()
            serial = AutoInterdicaoEmbargoSerializer(interdicao)
            return Response({'Mensagem': 'Auto de Interdição atualizado', 'Auto de Interdição': serial.data}, status.HTTP_200_OK)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
    @action(detail=True, methods=['get'])
    def PegartermoApreensao(self, request, pk=None):
        try:
            fiscalizacao = Fiscalizacao.objects.get(id=pk)
            apreensao = TermoApreensao.objects.filter(fiscalizacao=fiscalizacao)
            serial = TermoApreensaoSerializer(apreensao, many=True)
            return Response({'Termo de Apreensao': serial.data}, status.HTTP_200_OK)
        except Fiscalizacao.DoesNotExist:
            return Response({'Mensagem': 'Fiscalização não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
        except TermoApreensao.DoesNotExist:
            return Response({'Mensagem': 'Termo de Apreensão não encontrado.'}, status=status.HTTP_204_NO_CONTENT)
    
    @action(detail=True, methods=['post'])
    def CriartermoApreensao(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            try:
                fiscalizacao = Fiscalizacao.objects.get(id=pk)
            except Fiscalizacao.DoesNotExist:
                return Response({'Mensagem': 'Fiscalização não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
            clean_local = formatar_texto(request.data.get('local_guarda')) if request.data.get('local_guarda') else formatar_texto("Não informado")
            clean_dev = formatar_texto(request.data.get('condicoes_devolucao')) if request.data.get('condicoes_devolucao') else formatar_texto("Não informado")
            apreensao = TermoApreensao.objects.create(
                fiscalizacao=fiscalizacao,
                tecnico=user['usuario'],
                data_apreensao=request.data.get('data_apreensao'),
                itens_apreendidos=request.data.get('itens_apreendidos'),
                local_guarda=clean_local,
                condicoes_devolucao=clean_dev
            )

            vinculos = ContatoSolicitacao.objects.filter(solicitacao=fiscalizacao.solicitacao, entidade=None)
            contatos = []
            for obj in vinculos:
                if obj.tipo != 3:
                    contatos.append(obj.usuario)

            notification(contatos, fiscalizacao.entidade, "Foi cri  ado um termo de apreensão mediante a fiscalização do seu empreendimento, acesso o sistema para mais informações", 3)

            serial = TermoApreensaoSerializer(apreensao)
            return Response({'Mensagem': 'Termo de Apreensão criado com sucesso!', 'TermoApreensao': serial.data}, status.HTTP_201_CREATED)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

    @action(detail=False, methods=['put'])
    def EditartermoApreensao(self, request):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            try:
                apreensao = TermoApreensao.objects.get(id=request.data.get('id_apreensao'))
            except TermoApreensao.DoesNotExist:
                return Response({'Mensagem': 'Termo de Apreensão não encontrado.'}, status=status.HTTP_204_NO_CONTENT)
            if apreensao.tecnico != user['usuario']:
                return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
            apreensao.data_apreensao = request.data.get('data_apreensao', apreensao.data_apreensao)
            apreensao.itens_apreendidos = request.data.get('itens_apreendidos', apreensao.itens_apreendidos)
            apreensao.local_guarda = request.data.get('local_guarda', apreensao.local_guarda)
            apreensao.condicoes_devolucao = request.data.get('condicoes_devolucao', apreensao.condicoes_devolucao)
            apreensao.realizado = request.data.get('realizado', apreensao.realizado)
            apreensao.save()
            serial = TermoApreensaoSerializer(apreensao)
            return Response({'Mensagem': 'Termo de Apreensão atualizado com sucesso!', 'TermoApreensao': serial.data}, status.HTTP_200_OK)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)


class MultaModelViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    authentication_classes = (JWTAuthentication,)
    queryset = Multa.objects.all()
    serializer_class = MultaSerializer

    def list(self, request):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            multas = Multa.objects.filter(fiscalizacao__entidade=user['entidade'])
            serial = MultaCompletaSerializer(multas, many=True)
            return Response({"Multas": serial.data}, status=status.HTTP_200_OK)
        else:
            multas_fiscalizado = Multa.objects.filter(fiscalizacao__fiscalizado=user['usuario'])
            serial = MultaCompletaSerializer(multas_fiscalizado, many=True)
            return Response({"Multas": serial.data}, status=status.HTTP_200_OK)
        
    def retrieve(self, request, pk):
        user = UsuarioData(request.user)
        try:
            multa = Multa.objects.get(id=pk)
        except Multa.DoesNotExist:
            return Response({"Mensagem": "Multa não encontrada"}, status=status.HTTP_204_NO_CONTENT)

        fiscalizacao = multa.fiscalizacao
        tem_acesso = (
            (user['role'] == 2 and fiscalizacao.entidade == user['entidade']) or
            fiscalizacao.fiscalizado == user['usuario']
        )
        if not tem_acesso:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        papel = papel_efetivo(user, fiscalizacao.entidade)

        serial = MultaCompletaSerializer(multa)
        return Response({"Multa": serial.data, "papel_no_processo": papel}, status=status.HTTP_200_OK)
     
    @action(detail=True, methods=['get'])
    def PegarcontestarMulta(self, request, pk=None):
        try:
            multa = Multa.objects.get(id=pk)
        except Multa.DoesNotExist:
            return Response({'Mensagem': 'Multa não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
        contestacao = ContestacaoMulta.objects.filter(multa=multa)        
        serial = ContestacaoMultaSerializer(contestacao, many=True)
        return Response({'Mensagem': 'Contestacoes da multa', 'Contestacoes': serial.data}, status.HTTP_200_OK)

    @action(detail=True, methods=['get'])
    def euMulta(self, request, pk=None):
        user = UsuarioData(request.user)
        try:
            multa = Multa.objects.get(id=pk)
        except Multa.DoesNotExist:
            return Response({'Mensagem': 'Multa não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
        if multa.fiscalizacao.fiscalizado == user['usuario']:
            return Response({'flag': 1}, status.HTTP_200_OK) 
        else:
            return Response({'flag': 0}, status.HTTP_200_OK) 

    @action(detail=True, methods=['post'])
    def contestarMulta(self, request, pk=None):
        user = UsuarioData(request.user)
        try:
            multa = Multa.objects.get(id=pk)
        except Multa.DoesNotExist:
            return Response({'Mensagem': 'Multa não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
        

        arquivo = request.FILES.get('anexo', None)
        if arquivo is not None:
            s3_resp = _upload_to_s3(arquivo, multa.fiscalizacao.entidade.client_id_s3)
            anexo = Anexo.objects.create(
                nome='Anexo da contestação da multa',
                local_storage=s3_resp.get('storage_key'),
                reference_id=s3_resp.get('id'),
            )
        else:
            anexo = None

        contestacao = ContestacaoMulta.objects.create(
            fiscalizacao=multa.fiscalizacao,
            multa=multa,
            justificativa=request.data.get('justificativa'),
            documento_justificativa=anexo
        )
        multa.status = 'CONTESTADA'
        multa.save()

        vinculos = ContatoSolicitacao.objects.filter(solicitacao=multa.fiscalizacao.solicitacao, entidade=None)
        contatos = []
        for obj in vinculos:
            if obj.tipo == 3:
                contatos.append(obj.usuario)

        notification(contatos, multa.fiscalizacao.entidade, f"A multa {multa.id} foi contestada, acesso o sistema para mais informações", 2)

        serial = ContestacaoMultaSerializer(contestacao)
        return Response({'Mensagem': 'Multa contestada com sucesso!', 'Contestacao': serial.data}, status.HTTP_201_CREATED)
    
    @action(detail=False, methods=['post'])
    def decisaocontestacaoMulta(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        try:
            contestacao = ContestacaoMulta.objects.get(id=request.data.get('id_contestacao'))
        except ContestacaoMulta.DoesNotExist:
            return Response({'Mensagem': 'Contestação não encontrada.'}, status=status.HTTP_204_NO_CONTENT)

        multa = contestacao.multa
        
        if request.data.get('resposta') == 'true': 
            contestacao.resposta = bool(request.data.get('resposta'))
            contestacao.retorno = request.data.get('texto', '')
            arquivo = request.FILES.get('anexo', None)
            if arquivo is not None:
                s3_resp = _upload_to_s3(arquivo, multa.fiscalizacao.entidade.client_id_s3)
                anexo = Anexo.objects.create(
                    nome='Anexo do retorno da contestação da multa',
                    local_storage=s3_resp.get('storage_key'),
                    reference_id=s3_resp.get('id'),
                )
                contestacao.documento_retorno = anexo
            contestacao.status = 'APROVADA'
            multa.status = 'AGUARDANDO PAGAMENTO'

            vinculos = ContatoSolicitacao.objects.filter(solicitacao=multa.fiscalizacao.solicitacao, entidade=None)
            contatos = []
            for obj in vinculos:
                if obj.tipo != 3:
                    contatos.append(obj.usuario)
            notification(contatos, multa.fiscalizacao.entidade, f"A contestação da sua multa {multa.id} foi aprovada, acesse o sistema para mais informações", 3)

        elif request.data.get('resposta') == 'false':
            contestacao.resposta = bool(request.data.get('resposta'))
            contestacao.retorno = request.data.get('texto', '')
            arquivo = request.FILES.get('anexo', None)
            if arquivo is not None:
                s3_resp = _upload_to_s3(arquivo, multa.fiscalizacao.entidade.client_id_s3)
                anexo = Anexo.objects.create(
                    nome='Anexo do retorno da contestação da multa',
                    local_storage=s3_resp.get('storage_key'),
                    reference_id=s3_resp.get('id'),
                )
                contestacao.documento_retorno = anexo
            contestacao.status = 'REJEITADA'
            multa.status = 'PENDENTE'
            
            vinculos = ContatoSolicitacao.objects.filter(solicitacao=multa.fiscalizacao.solicitacao, entidade=None)
            contatos = []
            for obj in vinculos:
                if obj.tipo != 3:
                    contatos.append(obj.usuario)
            notification(contatos, multa.fiscalizacao.entidade, f"A contestação da sua multa {multa.id} foi rejeitada, acesse o sistema para mais informações", 3)

        contestacao.save()
        multa.save()
        
        serial = ContestacaoMultaSerializer(contestacao)
        return Response({'Mensagem': 'Contestacao editada com sucesso!', 'Contestacao': serial.data}, status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['post'])
    def criarparecerjuridico(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] == 2:
            try:
                multa = Multa.objects.get(id=pk)
            except Multa.DoesNotExist:
                return Response({'Mensagem': 'Multa não encontrada.'}, status=status.HTTP_204_NO_CONTENT)

            s3_resp = _upload_to_s3(request.FILES.get('anexo'), multa.fiscalizacao.entidade.client_id_s3)
            anexo = Anexo.objects.create(
                nome='Anexo do Parecer jurídico',
                local_storage=s3_resp.get('storage_key'),
                reference_id=s3_resp.get('id'),
            )

            parecer = ParecerJuridico.objects.create(
                fiscalizacao=multa.fiscalizacao,
                data_parecer=request.data.get('data_parecer'),
                advogado_responsavel=request.data.get('advogado_responsavel'),
                anexo=anexo
            )
            serial = ParecerJuridicoSerializer(parecer)

            vinculos = ContatoSolicitacao.objects.filter(solicitacao=multa.fiscalizacao.solicitacao, entidade=None)
            contatos = []
            for obj in vinculos:
                if obj.tipo != 3:
                    contatos.append(obj.usuario)
            notification(contatos, multa.fiscalizacao.entidade, f"Foi adicionado um parecer jurídico a sua multa {multa.id}, acesse o sistema para mais informações", 3)
            return Response({'Mensagem': 'Parecer jurídico criado com sucesso!', 'ParecerJuridico': serial.data}, status.HTTP_201_CREATED)
        return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
    
    @action(detail=True, methods=['get'])
    def pegarparecerjuridico(self, request, pk=None):
        try:
            multa = Multa.objects.get(id=pk)
            parecer = ParecerJuridico.objects.get(fiscalizacao=multa.fiscalizacao)
            serial = ParecerJuridicoSerializer(parecer)
            return Response({'Mensagem': 'Parecer jurídico encontrado!', 'ParecerJuridico': serial.data}, status.HTTP_200_OK)
        except Multa.DoesNotExist:
            return Response({'Mensagem': 'Multa não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
        except ParecerJuridico.DoesNotExist:
            return Response({'Mensagem': 'Parecer jurídico não encontrado.'}, status=status.HTTP_204_NO_CONTENT)
        
    @action(detail=True, methods=['post'])
    def finalizar_multa(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
        
        try:
            multa = Multa.objects.get(id=pk)
        except Multa.DoesNotExist:
            return Response({'Mensagem': 'Multa não encontrada.'}, status=status.HTTP_204_NO_CONTENT)
        
        decisao = request.data.get('decisao')
        if decisao == 'finalizada':
            multa.status = 'FINALIZADA'
            text = f'A multa do código {multa.id} foi finalizada com base na decisão administrativa, acesse o sistema para mais informações.'
        else:
            multa.status = 'CANCELADA'
            text = f'A multa do código {multa.id} foi cancelada com base na decisão administrativa, acesse o sistema para mais informações.'

        multa.save()
        notification([multa.fiscalizacao.fiscalizado], multa.fiscalizacao.entidade, text, 3)

        return Response({'Mensagem': 'Multa finalizada com sucesso!'}, status=status.HTTP_200_OK)
        
    @action(detail=False, methods=['post'])
    def registrar_pagamento(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
        
        id_multa = request.data.get('id')
        entidade = None

        try:
            multa = Multa.objects.get(id=id_multa)
            if not multa.entidade:
                entidade = multa.fiscalizacao.entidade
            else:
                entidade = multa.entidade
        except Multa.DoesNotExist:
            return Response({"Mensagem": "Multa não encontrada"}, status=status.HTTP_404_NOT_FOUND)
        
        valor = Decimal(request.data.get('valor'))
        boleto = request.FILES.get('boleto')

        s3_resp = _upload_to_s3(boleto, entidade.client_id_s3)
        anexo_boleto = Anexo.objects.create(
            nome="Boleto de Pagamento (DAM)",
            local_storage=s3_resp.get('storage_key'),
            reference_id=s3_resp.get('id'),
        )

        if not valor:
            valor = multa.valor

        PagamentoMulta.objects.create(
            multa=multa,
            valor=valor,
            boleto=anexo_boleto
        )

        notification(
            [multa.fiscalizacao.fiscalizado],
            multa.fiscalizacao.entidade,
            f'O boleto de pagamento da multa do código {multa.id} foi registrado, acesse o sistema para enviar a nota fiscal e dar continuidade ao processo.',
            3
        )

        return Response({"Mensagem": "Pagamento registrado com sucesso"}, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['get'])
    def buscar_pagamento(self, request):
        id_multa = request.query_params.get('id')

        try:
            multa = Multa.objects.get(id=id_multa)
        except Multa.DoesNotExist:
            return Response({"Mensagem": "Multa não encontrada"}, status=status.HTTP_404_NOT_FOUND)

        try:
            pagamento = PagamentoMulta.objects.get(multa=multa)
            serial = PagamentoMultaSerializer(pagamento)
            return Response({'Mensagem': 'Pagamento', 'data': serial.data}, status=status.HTTP_200_OK)
        except PagamentoMulta.DoesNotExist:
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
            pagamento = PagamentoMulta.objects.get(id=id_pagamento)
            if valor is not None:
                pagamento.valor = valor
            if boleto is not None:
                s3_resp = _upload_to_s3(boleto, pagamento.solicitacao.entidade.client_id_s3)

                anexo_boleto = Anexo.objects.create(
                    nome="Boleto de Pagamento (DAM)",
                    local_storage=s3_resp.get('storage_key'),
                    reference_id=s3_resp.get('id'),
                )
                if pagamento.boleto:
                    try:
                        url = f'{S3_BASE_URL}/{pagamento.boleto.reference_id}'
                        requests.delete(url, headers=_auth_headers())
                    except Exception as e:
                        pass

                    pagamento.boleto.delete()
                pagamento.boleto = anexo_boleto
            pagamento.save()

            notification(
                [pagamento.multa.fiscalizacao.fiscalizado],
                pagamento.solicitacao.entidade,
                f'O pagamento da Multa do código {pagamento.multa.id} foi atualizado com novos valores e/ou boletos, acesse o sistema para enviar a nota fiscal e dar continuidade ao processo.',
                3
            )

            return Response({"Mensagem": "Pagamento atualizado com sucesso"}, status=status.HTTP_200_OK)
        except PagamentoMulta.DoesNotExist:
            return Response({"Mensagem": "Pagamento não encontrado"}, status=status.HTTP_404_NOT_FOUND)
        
    @action(detail=False, methods=['post'])
    def realizar_pagamento(self, request):
        id_pagamento = request.data.get('id')
        user = UsuarioData(request.user)
        try:
            pagamento = PagamentoMulta.objects.get(id=id_pagamento)

            if user['usuario'] != pagamento.multa.fiscalizacao.fiscalizado:
                return Response({"Mensagem": "Sem autorização, somente o fiscalizado pode registrar o pagamento."}, status=status.HTTP_403_FORBIDDEN)
            
            nf = request.FILES.get('nf')

            entidade = None
            if not pagamento.multa.entidade:
                entidade = pagamento.multa.fiscalizacao.entidade
            else:
                entidade = pagamento.multa.entidade

            s3_resp = _upload_to_s3(nf, entidade.client_id_s3)

            anexo_nf = Anexo.objects.create(
                nome="Comprovante de Pagamento",
                local_storage=s3_resp.get('storage_key'),
                reference_id=s3_resp.get('id'),
            )

            pagamento.nf = anexo_nf
            pagamento.data_pagamento = datetime.now()
            pagamento.save()

            notification(
                [pagamento.multa.tecnico],
                entidade,
                f'O pagamento da multa do código {pagamento.multa.id} foi enviado, acesse o sistema para mais notificações.',
                2
            )

            return Response({"Mensagem": "Pagamento registrado com sucesso"}, status=status.HTTP_200_OK)
        except PagamentoMulta.DoesNotExist:
            return Response({"Mensagem": "Pagamento não encontrado"}, status=status.HTTP_404_NOT_FOUND)
        
    @action(detail=False, methods=['post'])
    def aprovar_pagamento(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
        
        id_pagamento = request.data.get('id')
        pago = request.data.get('pago')

        try:
            pagamento = PagamentoMulta.objects.get(id=id_pagamento)
        except PagamentoMulta.DoesNotExist:
            return Response({"Mensagem": "Pagamento não encontrado"}, status=status.HTTP_404_NOT_FOUND)
        
        entidade = None
        if not pagamento.multa.entidade:
            entidade = pagamento.multa.fiscalizacao.entidade
        else:
            entidade = pagamento.multa.entidade
        
        if pago == 'false':
            try:
                url = f'{S3_BASE_URL}/{pagamento.nf.reference_id}'
                requests.delete(url, headers=_auth_headers())
            except Exception as e:
                pass
            
            pagamento.nf.delete()
            pagamento.nf = None
            pagamento.data_pagamento = None
            pagamento.save()
            
            notification(
                [pagamento.multa.fiscalizacao.fiscalizado],
                entidade,
                f'O pagamento da multa do código {pagamento.multa.id} foi reprovado pelos técnicos e, está com pagamento pendente novamente.',
                2
            )

            return Response({"Mensagem": "Pagamento marcado como não realizado, NF removida"}, status=status.HTTP_200_OK)

        pagamento.pago = True
        pagamento.save()

        
        notification(
            [pagamento.multa.fiscalizacao.fiscalizado],
            entidade,
            f'O pagamento da multa do código {pagamento.multa.id} foi aprovado pelos técnicos.',
            2
        )

        return Response({"Mensagem": "Pagamento aprovado, solicitação em análise final"}, status=status.HTTP_200_OK)