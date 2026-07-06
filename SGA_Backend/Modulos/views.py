from rest_framework import viewsets, status
from rest_framework.decorators import action
import json
from django.db import transaction
from datetime import date, timedelta
from django.utils import timezone
from django.utils import dateparse
from rest_framework.response import Response
from Solicitacao.models import CondicionanteProcesso, PendenciasSolicitacao
from Solicitacao.serializer import AnexosSolicitacaoSerializer
from Usuarios.models import Usuario, Contato, Endereco
from Entidade.models import EntidadeUsuario
from .models import VistoriaTecnica, ParecerTecnico, ParecerCoautores, Decisao, VistoriaAnexo
from .serializer import VistoriaTecnicaSerializer, ParecerTecnicoSerializer, DecisaoSerializer
from Solicitacao.models import ContatoSolicitacao, AnexosSolicitacao, CondicionanteProcesso
from Solicitacao.serializer import CondicionanteProcessoSerializer
from Logs.models import Logs
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.authentication import JWTAuthentication
from Auxiliares.utils import formatar_texto, notification, return_prazo
from .utils import atualizar_decisao, criar_decisao, buscar_decisao
from Auxiliares.models import Anexo, Checklist
from Usuarios.utils import UsuarioData
from django.db.models import Q
from Auxiliares.models import PaginacaoPersonalizada
from Solicitacao.views import _verificar_acesso_processo
from Auxiliares.views import _upload_to_s3, S3_BASE_URL, _auth_headers
import requests
from django.conf import settings
import logging
from django.db import transaction
from .utils import get_processo, get_label_processo, PROCESSO_MAP

def _get_solicitacao_e_tipo_do_parecer(parecer):
    processo = get_processo(parecer.tipo, parecer.id_processo)
    if not processo:
        return None, None, None

    solicitacao = getattr(processo, 'solicitacao', None)

    tipos_com_condicionante = {1, 3, 4}
    tipo_condicionante = parecer.tipo if parecer.tipo in tipos_com_condicionante else None

    return solicitacao, tipo_condicionante, parecer.id_processo

logger = logging.getLogger(__name__)

class VistoriaTecnicaViewSet(viewsets.ModelViewSet):
    queryset = VistoriaTecnica.objects.all()
    serializer_class = VistoriaTecnicaSerializer
    permission_classes = (IsAuthenticated,)
    authentication_classes = (JWTAuthentication,)

    def list(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        id   = int(request.GET.get('id'))
        tipo = int(request.GET.get('tipo'))

        try:
            vistorias = VistoriaTecnica.objects.filter(
                tipo=tipo, id_processo=id
            ).order_by('-id')

            if vistorias.exists():
                processo = get_processo(tipo, id)
                if not processo:
                    return Response({"Mensagem": "Processo não encontrado!"}, status=status.HTTP_404_NOT_FOUND)
                solicitacao = getattr(processo, 'solicitacao', None)
                if solicitacao and not _verificar_acesso_processo(user, solicitacao):
                    return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

            return Response(VistoriaTecnicaSerializer(vistorias, many=True).data)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


    def create(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        data = request.data

        def desempacotar(valor):
            return valor[0] if isinstance(valor, list) and valor else valor

        try:
            tipo = int(desempacotar(data.get('tipo')))
            id_processo = int(desempacotar(data.get('id')))
            id_checklist = int(desempacotar(data.get('id_checklist')))
        except (TypeError, ValueError) as e:
            return Response({"error": f"Parâmetros tipo/id/id_checklist inválidos: {e}"}, status=400)
        
        processo = get_processo(tipo, id_processo)
        if not processo:
            return Response(
                {"error": f"Processo do tipo {tipo} com id {id_processo} não encontrado."},
                status=status.HTTP_404_NOT_FOUND
            )

        solicitacao_vinculada = getattr(processo, 'solicitacao', None)
        if not solicitacao_vinculada:
            return Response({"error": "O processo não possui uma Solicitação associada."}, status=400)

        checklist = desempacotar(data.get('checklist'))
        if isinstance(checklist, str):
            try:
                json.loads(checklist)
            except ValueError:
                return Response({"error": "Formato de checklist inválido"}, status=400)
        elif isinstance(checklist, (list, dict)):
            checklist = json.dumps(checklist)

        obs = desempacotar(data.get('observacoes'))
        clean_obs = formatar_texto(obs) if obs else None
        contato = desempacotar(data.get('contato_relacionado'))
        data_vistoria = desempacotar(data.get('data_vistoria'))

        try:
            autor = Usuario.objects.get(usuario_sistema=request.user)
        except Usuario.DoesNotExist:
            return Response({"error": "Usuário não encontrado"}, status=404)

        if not user['usuario'].assinatura:
            return Response(
                {"Mensagem": "O técnico deve ter sua assinatura registrada para registrar uma vistoria técnica!"},
                status=status.HTTP_400_BAD_REQUEST
            )
        try:
            checklist_obj = Checklist.objects.get(id=id_checklist)
        except Checklist.DoesNotExist:
            return Response({"error": "Checklist não encontrado"}, status=404)


        try:
            with transaction.atomic():
                vistoria = VistoriaTecnica.objects.create(
                    tipo=tipo,
                    id_processo=id_processo,
                    autor=autor,
                    checklist=checklist_obj,
                    checklist_preenchido=checklist,
                    observacoes=clean_obs,
                    contato_relacionado=contato,
                    data_vistoria=data_vistoria,
                    assinatura=user['usuario'].assinatura,
                )
                Logs.objects.create(
                    solicitacao=solicitacao_vinculada,
                    tecnico=autor,
                    estagio=2,
                    acao=1,
                    descricao='Vistoria realizada pelo técnico.',
                )
        except Exception as e:
            logger.exception(f'[VistoriaTecnica.create] Falha ao criar vistoria: {e}')
            return Response({'error': f'Erro ao criar vistoria: {e}'}, status=500)


        response_data = {
            **VistoriaTecnicaSerializer(vistoria).data,
        }

        return Response(response_data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, pk=None):
        try:
            vistoria = self.get_object()
            autor = Usuario.objects.get(usuario_sistema=request.user)
            if vistoria.autor != autor:
                return Response(
                    {'error': 'Você não tem permissão para atualizar esta vistoria.'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            user = UsuarioData(request.user)

            if 'observacoes' in request.data:
                vistoria.observacoes = request.data.get('observacoes')

            if 'contato_relacionado' in request.data:
                contato_relacionado = request.data.get('contato_relacionado')
                if contato_relacionado:
                    vistoria.contato_relacionado = contato_relacionado

            if 'data_vistoria' in request.data:
                data_vistoria = request.data.get('data_vistoria')
                if data_vistoria:
                    vistoria.data_vistoria = data_vistoria

            if 'checklist' in request.data:
                checklist_data = request.data.get('checklist')
                id_checklist   = request.data.get('id_checklist')
                vistoria.checklist = Checklist.objects.get(id=id_checklist)
                if isinstance(checklist_data, str):
                    try:
                        vistoria.checklist_preenchido = json.loads(checklist_data)
                    except json.JSONDecodeError as e:
                        return Response(
                            {'error': f'Invalid JSON format for checklist: {str(e)}'},
                            status=status.HTTP_400_BAD_REQUEST
                        )
                else:
                    vistoria.checklist_preenchido = checklist_data

            vistoria.save()

            arquivos = request.FILES.getlist('anexos')
            if arquivos:
                for file in arquivos:
                    s3_resp = _upload_to_s3(file, user['entidade'].client_id_s3)
                    anexo = Anexo.objects.create(
                        nome=file.name,
                        reference_id=s3_resp.get('id'),
                        local_storage=s3_resp.get('storage_key'),
                    )
                    VistoriaAnexo.objects.create(vistoria=vistoria, anexo=anexo)

            return Response(VistoriaTecnicaSerializer(vistoria).data, status=status.HTTP_200_OK)

        except Usuario.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)
        except VistoriaTecnica.DoesNotExist:
            return Response({'error': 'Vistoria not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import traceback; traceback.print_exc()
            return Response({'error': f'Error updating vistoria: {str(e)}'}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['delete'])
    def delete_anexo(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
        try:
            vistoria_anexo = request.data.get('vistoria_anexo')
            anexo = VistoriaAnexo.objects.get(id=vistoria_anexo)

            try:
                url = f'{S3_BASE_URL}/{anexo.anexo.reference_id}'
                requests.delete(url, headers=_auth_headers())
            except Exception as e:
                pass

            anexo.anexo.delete()
            anexo.delete()
            return Response({"Mensagem": "Anexo deletado com sucesso!"}, status=status.HTTP_200_OK)
        except Anexo.DoesNotExist:
            return Response({"Mensagem": "Anexo não encontrado!"}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class ParecerTecnicoViewSet(viewsets.ModelViewSet):
    queryset = ParecerTecnico.objects.all()
    serializer_class = ParecerTecnicoSerializer
    permission_classes = (IsAuthenticated,)
    authentication_classes = (JWTAuthentication,)

    def list(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        id   = int(request.GET.get('id'))
        tipo = int(request.GET.get('tipo'))

        pareceres = ParecerTecnico.objects.filter(
            tipo=tipo, id_processo=id
        ).order_by('-data')

        serial = ParecerTecnicoSerializer(pareceres, many=True)
        return Response(serial.data)
    
    @action(detail=False, methods=['get'])
    def pareceres(self, request):
        user = UsuarioData(request.user)
        
        if user['role'] == 2:
            queryset = ParecerTecnico.objects.filter(
                entidade=user['entidade'], finalizado=True
            ).order_by('data')
        
        paginator = PaginacaoPersonalizada()
        result_page = paginator.paginate_queryset(queryset, request)
        serial = ParecerTecnicoSerializer(result_page, many=True)
        return paginator.get_paginated_response(serial.data)

    def retrieve(self, request, pk):
        user = UsuarioData(request.user)
        try:
            parecer = ParecerTecnico.objects.get(id=pk)
        except ParecerTecnico.DoesNotExist:
            return Response({"Mensagem": "Parecer não encontrado"}, status=status.HTTP_204_NO_CONTENT)

        solicitacao, tipo_condicionante, codigo_processo = _get_solicitacao_e_tipo_do_parecer(parecer)

        if not solicitacao:
            return Response({"Mensagem": "Parecer sem processo vinculado"}, status=status.HTTP_400_BAD_REQUEST)

        if not _verificar_acesso_processo(user, solicitacao):
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        serial    = ParecerTecnicoSerializer(parecer)
        anexo     = AnexosSolicitacao.objects.filter(solicitacao=solicitacao, apensado=False)
        apensado  = AnexosSolicitacao.objects.filter(solicitacao=solicitacao, apensado=True)

        response_data = {
            "Parecer": serial.data,
            "Documentacao analisada": AnexosSolicitacaoSerializer(anexo, many=True).data,
            "Documentacao Apensada":  AnexosSolicitacaoSerializer(apensado, many=True).data,
        }

        if tipo_condicionante:
            condicionante = CondicionanteProcesso.objects.filter(
                tipo=tipo_condicionante, codigo=codigo_processo
            )
            response_data["Condicionantes"] = CondicionanteProcessoSerializer(condicionante, many=True).data

        return Response(response_data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'])
    def componente_parecer(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        tipo        = request.query_params.get('tipo')
        id_processo = request.query_params.get('id_processo')

        if not tipo or not id_processo:
            return Response({"Mensagem": "Informe tipo e id_processo."}, status=status.HTTP_400_BAD_REQUEST)

        parecer = ParecerTecnico.objects.filter(tipo=int(tipo), id_processo=int(id_processo))
        serial  = ParecerTecnicoSerializer(parecer, many=True)
        return Response({"Parecer": serial.data}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'])
    def verificar_coautores(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        cpfs = request.data.get('cpfs', [])
        if not cpfs:
            return Response({"Mensagem": "Informe ao menos um CPF."}, status=status.HTTP_400_BAD_REQUEST)
        if not isinstance(cpfs, list):
            return Response({"Mensagem": "O campo 'cpfs' deve ser uma lista."}, status=status.HTTP_400_BAD_REQUEST)

        resultado = []
        tem_erro  = False

        for cpf in cpfs:
            try:
                coautor = Usuario.objects.get(cpf=cpf)
            except Usuario.DoesNotExist:
                resultado.append({"cpf": cpf, "valido": False, "motivo": "Técnico não encontrado no sistema."})
                tem_erro = True
                continue

            if not coautor.assinatura:
                resultado.append({"cpf": cpf, "valido": False, "motivo": "Técnico não possui assinatura registrada."})
                tem_erro = True
                continue

            if coautor == user['usuario']:
                resultado.append({"cpf": cpf, "valido": False, "motivo": "O autor principal não pode ser adicionado como coautor."})
                tem_erro = True
                continue

            resultado.append({"cpf": cpf, "valido": True, "motivo": None, "nome": str(coautor)})

        return Response({"resultado": resultado, "todos_validos": not tem_erro}, status=status.HTTP_200_OK)

    def create(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        try:
            with transaction.atomic():
                entidade = user['entidade']

                tipo        = request.data.get('tipo')
                id_processo = request.data.get('id')

                if not tipo or not id_processo:
                    return Response({"Mensagem": "Informe tipo e id_processo."}, status=status.HTTP_400_BAD_REQUEST)

                tipo        = int(tipo)
                id_processo = int(id_processo)

                processo = get_processo(tipo, id_processo)
                if not processo:
                    return Response(
                        {"Mensagem": f"Processo do tipo {tipo} com id {id_processo} não encontrado."},
                        status=status.HTTP_404_NOT_FOUND
                    )

                solicitacao = getattr(processo, 'solicitacao', None)
                if not solicitacao:
                    return Response({"Mensagem": "Processo sem solicitação associada."}, status=400)

                observacoes = request.data.get('observacoes')
                parecer_txt = request.data.get('parecer_final')
                clean_parecer    = formatar_texto(parecer_txt)
                clean_observacoes = formatar_texto(observacoes)

                if not user['usuario'].assinatura:
                    return Response(
                        {"Mensagem": "O técnico deve ter sua assinatura registrada para criar um parecer técnico!"},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                fase_empreendimento = request.data.get('fase_empreendimento', [])
                opcoes_validas      = {"localizacao", "implantacao", "operacao"}
                fase_empreendimento = [f for f in fase_empreendimento if f in opcoes_validas]

                finalizado = request.data.get('finalizado')
                if finalizado == 'true':
                    finalizado = True
                else:
                    finalizado = False

                parecer = ParecerTecnico.objects.create(
                    tipo=tipo,
                    id_processo=id_processo,
                    entidade=entidade,
                    fase_empreendimento=fase_empreendimento,
                    observacoes=clean_observacoes,
                    parecer_final=clean_parecer,
                    autor=user['usuario'],
                    assinatura=user['usuario'].assinatura,
                    finalizado=finalizado
                )

                if request.data.get('coautoria') == 'true':
                    autores_cpf = request.data.get('autores', [])

                    if not autores_cpf:
                        parecer.delete()
                        return Response(
                            {"Mensagem": "Informe ao menos um coautor quando coautoria estiver ativa."},
                            status=status.HTTP_400_BAD_REQUEST
                        )

                    coautores_para_criar = []
                    for cpf in autores_cpf:
                        try:
                            coautor = Usuario.objects.get(cpf=cpf)
                        except Usuario.DoesNotExist:
                            parecer.delete()
                            return Response(
                                {"Mensagem": f"Técnico com CPF {cpf} não encontrado no sistema."},
                                status=status.HTTP_400_BAD_REQUEST
                            )
                        if not coautor.assinatura:
                            parecer.delete()
                            return Response(
                                {"Mensagem": f"O técnico com CPF {cpf} não possui assinatura registrada."},
                                status=status.HTTP_400_BAD_REQUEST
                            )
                        if coautor == user['usuario']:
                            parecer.delete()
                            return Response(
                                {"Mensagem": "O autor principal não pode ser adicionado como coautor."},
                                status=status.HTTP_400_BAD_REQUEST
                            )
                        coautores_para_criar.append(coautor)

                    for coautor in coautores_para_criar:
                        ParecerCoautores.objects.create(autor=coautor, parecer=parecer)
                
                if finalizado:
                    Logs.objects.create(
                        solicitacao=solicitacao,
                        tecnico=user['usuario'],
                        requerente=None,
                        procurador=None,
                        estagio=2,
                        acao=1,
                        descricao='Parecer técnico criado.'
                    )

                serial = ParecerTecnicoSerializer(parecer)
                return Response({"Parecer": serial.data}, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response({"Mensagem": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        
    def partial_update(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        try:
            with transaction.atomic():
                try:
                    parecer = ParecerTecnico.objects.get(pk=pk, entidade=user['entidade'])
                except ParecerTecnico.DoesNotExist:
                    return Response(
                        {"Mensagem": "Parecer técnico não encontrado."},
                        status=status.HTTP_404_NOT_FOUND
                    )

                if parecer.finalizado:
                    return Response(
                        {"Mensagem": "Não é possível editar um parecer já finalizado."},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                eh_autor   = parecer.autor_id == user['usuario'].id
                eh_coautor = ParecerCoautores.objects.filter(
                    parecer=parecer, autor=user['usuario']
                ).exists()

                if not (eh_autor or eh_coautor):
                    return Response(
                        {"Mensagem": "Apenas o autor ou coautores podem editar este parecer."},
                        status=status.HTTP_403_FORBIDDEN
                    )

                if 'fase_empreendimento' in request.data:
                    fases = request.data.get('fase_empreendimento', [])
                    opcoes_validas = {"localizacao", "implantacao", "operacao"}
                    parecer.fase_empreendimento = [f for f in fases if f in opcoes_validas]

                if 'observacoes' in request.data:
                    parecer.observacoes = formatar_texto(request.data.get('observacoes'))

                if 'parecer_final' in request.data:
                    parecer.parecer_final = formatar_texto(request.data.get('parecer_final'))

                finalizar = request.data.get('finalizado')
                finalizando_agora = finalizar == 'true' or finalizar is True
                if finalizando_agora:
                    if not user['usuario'].assinatura:
                        return Response(
                            {"Mensagem": "O técnico deve ter sua assinatura registrada para finalizar um parecer técnico!"},
                            status=status.HTTP_400_BAD_REQUEST
                        )
                    parecer.finalizado = True

                parecer.save()

                if finalizando_agora:
                    processo    = get_processo(parecer.tipo, parecer.id_processo)
                    solicitacao = getattr(processo, 'solicitacao', None) if processo else None
                    if solicitacao:
                        Logs.objects.create(
                            solicitacao=solicitacao,
                            tecnico=user['usuario'],
                            requerente=None,
                            procurador=None,
                            estagio=2,
                            acao=1,
                            descricao='Parecer técnico finalizado.'
                        )

                serial = ParecerTecnicoSerializer(parecer)
                return Response({"Parecer": serial.data}, status=status.HTTP_200_OK)

        except Exception as e:
            return Response({"Mensagem": str(e)}, status=status.HTTP_400_BAD_REQUEST)


class DecisaoViewSet(viewsets.ModelViewSet):
    queryset = Decisao.objects.all()
    serializer_class = DecisaoSerializer
    permission_classes = (IsAuthenticated,)
    authentication_classes = (JWTAuthentication,)

    def create(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        tipo = int(request.data.get('tipo'))
        id   = int(request.data.get('id'))

        processo = get_processo(tipo, id)
        if not processo:
            return Response({"Mensagem": "Processo não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        text_processo  = get_label_processo(tipo)

        data_calculada = None
        data_envio = request.data.get('data_vencimento')

        if data_envio:
            if isinstance(data_envio, str):
                data_calculada = dateparse.parse_date(data_envio)
            elif isinstance(data_envio, date):
                data_calculada = data_envio
            
            if not data_calculada:
                return Response(
                    {"Mensagem": "Data de vencimento inválida. Use o formato YYYY-MM-DD."},
                    status=status.HTTP_400_BAD_REQUEST
                )
        else:
            if tipo != 2 and hasattr(processo, 'vencimento'):
                kwargs = {}
                if tipo == 1 and hasattr(processo, 'tipo'):
                    kwargs['tipoL'] = processo.tipo
                
                prazos_lista = processo.entidade.prazos
                dias = return_prazo(prazos_lista, tipo, **kwargs)
                
                if dias > 0:
                    data_calculada = timezone.localdate() + timedelta(days=dias)

        processo.vencimento = data_calculada
        processo.avaliador = user['usuario']

        if not user['entidade'].assinatura_secretario:
            return Response(
                {"Mensagem": "A entidade deve ter a assinatura do secretário registrada para o deferimento!"},
                status=status.HTTP_400_BAD_REQUEST
            )

        processo.assinatura_entidade = user['entidade'].assinatura_secretario

        pendencias = PendenciasSolicitacao.objects.filter(
            tipo=processo.solicitacao.tipo,
            solicitacao=processo.solicitacao,
            status__in=[1, 2]
        )
        for obj in pendencias:
            obj.status = 3
            obj.save()

        if request.data.get('decisao') == True:
            processo.status = 'Deferido'

            if data_calculada:
                try:
                    processo.vencimento = data_calculada
                    condicionantes = CondicionanteProcesso.objects.filter(
                        codigo=processo.codigo_interno, tipo=processo.solicitacao.tipo
                    )
                    for obj in condicionantes:
                        obj.prazo_limite = (
                            timezone.localdate() + timedelta(days=obj.prazo) if obj.prazo else data_calculada
                        )
                        obj.vigente = True
                        obj.save()
                except (AttributeError, CondicionanteProcesso.DoesNotExist):
                    pass

            if tipo == 5:
                try:
                    ParecerTecnico.objects.filter(tipo=5, id_processo=processo.codigo_interno).first()
                except ParecerTecnico.DoesNotExist:
                    return Response(
                        {"Mensagem": "A manifestação prévia não pode ser deferida sem um parecer técnico vinculado!"},
                        status=status.HTTP_400_BAD_REQUEST
                    )

            criar_decisao(tipo=tipo, id_processo=processo.codigo_interno, aprovado=True, autor=user['usuario'])

            tipos_com_numero_ato = [1, 3, 4, 6]
            
            if tipo in tipos_com_numero_ato and hasattr(processo, 'numero_ato'):
                model, _, _ = PROCESSO_MAP.get(tipo)
                
                ultimo = model.objects.filter(
                    entidade=processo.entidade,
                    numero_ato__isnull=False,
                    created_at__year=timezone.localdate().year
                ).order_by('-numero_ato').first()
                
                processo.numero_ato = (ultimo.numero_ato + 1) if ultimo else 1
                processo.save()

            Logs.objects.create(
                solicitacao=processo.solicitacao,
                tecnico=user['usuario'],
                requerente=None,
                procurador=None,
                estagio=2,
                acao=7,
                descricao=text_processo + ' deferida pelo técnico.'
            )
        else:
            processo.status = 'Indeferido'
            criar_decisao(
                tipo=tipo,
                id_processo=processo.codigo_interno,
                aprovado=False,
                justificativa=request.data.get('justificativa'),
                autor=user['usuario']
            )
            Logs.objects.create(
                solicitacao=processo.solicitacao,
                tecnico=user['usuario'],
                requerente=None,
                procurador=None,
                estagio=2,
                acao=7,
                descricao=text_processo + ' indeferida pelo técnico.'
            )

        processo.save()
        return Response({'status': 'success', 'message': 'Processo finalizado com sucesso'}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'])
    def get_decisao(self, request):
        id   = int(request.query_params.get('id'))
        tipo = int(request.query_params.get('tipo'))
        decisao = buscar_decisao(codigo=id, tipo=tipo)
        if decisao:
            return Response({'Decisao': DecisaoSerializer(decisao).data}, status=status.HTTP_200_OK)
        return Response({"Mensagem": "Decisão não encontrada"}, status=status.HTTP_204_NO_CONTENT)

    def partial_update(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        tipo = request.query_params.get('tipo')
        id   = buscar_decisao(codigo=request.query_params.get('id'), tipo=tipo)
        decisao = atualizar_decisao(
            decisao_id=id.id,
            aprovado=request.data.get('aprovado'),
            justificativa=request.data.get('justificativa')
        )

        processo = get_processo(int(tipo), id.id_processo)
        if not processo:
            return Response({"Mensagem": "Processo não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        Logs.objects.create(
            solicitacao=processo.solicitacao,
            tecnico=user['usuario'],
            requerente=None,
            procurador=None,
            estagio=2,
            acao=2,
            descricao='Processo deferido pelo técnico.' if request.data.get('aprovado') == 'Deferido'
                       else 'Processo indeferido pelo técnico.'
        )

        return Response(
            {'Mensagem': 'Decisão atualizada com sucesso', 'Decisao': DecisaoSerializer(decisao).data},
            status=status.HTTP_200_OK
        )

    @action(detail=False, methods=['POST'])
    def reabrir(self, request):
        user = UsuarioData(request.user)
        if user['role'] != 2:
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        pk   = request.data.get('id')
        acao = int(request.data.get('decisao'))
        decisao = Decisao.objects.get(id=pk)

        processo = get_processo(decisao.tipo, decisao.id_processo)
        if not processo:
            return Response({"Mensagem": "Processo não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        if acao == 1:
            processo.status = 'Em Análise'
            processo.save()
            decisao.delete()
            text = (
                f'Seu processo de {processo.solicitacao.get_nome_tipo()} '
                f'do código interno: {processo.codigo_interno} foi reaberto e não é mais válido, '
                f'será gerado um novo documento, acesse o sistema para mais informações!'
            )
        elif acao == 2:
            processo.status = 'Em Análise'
            processo.save()
            decisao.delete()
            text = (
                f'Seu processo de {processo.solicitacao.get_nome_tipo()} '
                f'do código interno: {processo.codigo_interno} outrora indeferido foi reaberto, '
                f'acesse o sistema para mais informações!'
            )
        elif acao == 3:
            decisao.aprovado   = False
            processo.status    = 'Indeferido'
            decisao.justificativa = request.data.get('justificativa')
            processo.save()
            decisao.save()
            text = (
                f'Seu processo de {processo.solicitacao.get_nome_tipo()} '
                f'do código interno: {processo.codigo_interno} foi revogado, '
                f'acesse o sistema para mais informações!'
            )

        vinculos = ContatoSolicitacao.objects.filter(solicitacao=processo.solicitacao, entidade=None)
        contatos = [obj.usuario for obj in vinculos if obj.tipo < 3]
        notification(contatos, processo.entidade, text, 3)

        return Response({'msg': 'Decisão alterada'}, status=status.HTTP_200_OK)