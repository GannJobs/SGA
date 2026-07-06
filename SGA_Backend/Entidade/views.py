from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from decimal import Decimal
from Auxiliares.models import Anexo
from .models import Entidade, EntidadeUsuario, DocumentacaoEntidade
from .serializer import EntidadeSerializer, DocumentacaoEntidadeSerializer, EntidadeListSerializer, EntidadeSimpleListSerializer
from Solicitacao.models import ContatoSolicitacao, Solicitacao, PendenciasSolicitacao, CondicionanteProcesso, RelatorioCondicionante
from Solicitacao.serializer import SolicitacaoSimpleSerializer
from Licenciamento.models import LicenciamentoAmbiental
from Fiscalizacao.models import ContatoFiscalizacao, Fiscalizacao, TermoNotificacaoCampo, TermoAdvertenciaCampo, AutoInterdicaoEmbargo
from rest_framework_simplejwt.authentication import JWTAuthentication
from datetime import timedelta
from django.utils import timezone
from Usuarios.utils import UsuarioData
from Usuarios.models import Usuario
from collections import defaultdict
from django.db.models import Q, Exists, OuterRef
from django.db.models.functions import Coalesce
from Auxiliares.utils import notification
from Auxiliares.views import _upload_to_s3, upload_arquivo_s3, _auth_headers, S3_BASE_URL, _deletar_documento_s3
import requests
from django.http import HttpResponse

def _contatos_requerentes(entidade):
    ids = ContatoSolicitacao.objects.filter(
        solicitacao__entidade=entidade,
        entidade=None,
        tipo__in=[1, 2]
    ).values_list('usuario', flat=True).distinct()
    return list(Usuario.objects.filter(id__in=ids))

class EntidadeViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    authentication_classes = (JWTAuthentication,)
    queryset = Entidade.objects.all()
    serializer_class = EntidadeSerializer

    def list(self, request):
        entidades = Entidade.objects.filter()
        serializer = EntidadeListSerializer(entidades, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['get'])
    def listapp(self, request):
        entidades = Entidade.objects.filter()
        serializer = EntidadeSimpleListSerializer(entidades, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
    
    def retrieve(self, request, pk=None):
        user = UsuarioData(request.user)
        if user['role'] != 2 and str(user['entidade']) != str(pk):
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)
        
        try:
            entidade = Entidade.objects.get(id=pk)
        except Entidade.DoesNotExist:
            return Response({"Mensagem": "Entidade não encontrada."}, status=status.HTTP_404_NOT_FOUND)
        
        serializer = EntidadeSerializer(entidade)
        return Response(serializer.data, status=status.HTTP_200_OK)
    
    def partial_update(self, request, pk):
        user = UsuarioData(request.user)

        if user['role'] != 2 and str(user['entidade'].id) != str(pk):
            return Response({"Mensagem": "Sem autorização!"}, status=status.HTTP_403_FORBIDDEN)

        try:
            entidade_para_editar = Entidade.objects.get(id=pk)
        except Entidade.DoesNotExist:
            return Response({"Mensagem": "Entidade não encontrada."}, status=status.HTTP_404_NOT_FOUND)

        assinatura_secretario = request.FILES.get('assinatura_secretario')
        logo = request.FILES.get('logo')
        imagem = request.FILES.get('imagem')

        if assinatura_secretario:
            s3_resp = _upload_to_s3(assinatura_secretario, entidade_para_editar.client_id_s3)
            arquivo = Anexo.objects.create(
                nome='Assinatura do Secretário',
                reference_id=s3_resp.get('id'),
                local_storage=s3_resp.get('storage_key'),
            )
            if entidade_para_editar.assinatura_secretario:
                try:
                    url = f'{S3_BASE_URL}/{entidade_para_editar.assinatura_secretario.assinatura.reference_id}'
                    requests.delete(url, headers=_auth_headers())
                except Exception as e:
                    pass
                entidade_para_editar.assinatura_secretario.delete()
            entidade_para_editar.assinatura_secretario = arquivo

        if logo:
            s3_resp = _upload_to_s3(logo, entidade_para_editar.client_id_s3)
            arquivo = Anexo.objects.create(
                nome='Logo da Entidade',
                reference_id=s3_resp.get('id'),
                local_storage=s3_resp.get('storage_key'),
            )
            if entidade_para_editar.logo:
                try:
                    url = f'{S3_BASE_URL}/{entidade_para_editar.logo.assinatura.reference_id}'
                    requests.delete(url, headers=_auth_headers())
                except Exception as e:
                    pass
                entidade_para_editar.logo.delete()
            entidade_para_editar.logo = arquivo

        if imagem:
            s3_resp = _upload_to_s3(imagem, entidade_para_editar.client_id_s3)
            arquivo = Anexo.objects.create(
                nome='Imagem da Entidade',
                reference_id=s3_resp.get('id'),
                local_storage=s3_resp.get('storage_key'),
            )
            if entidade_para_editar.imagem:
                try:
                    url = f'{S3_BASE_URL}/{entidade_para_editar.assinatura_secretario.assinatura.reference_id}'
                    requests.delete(url, headers=_auth_headers())
                except Exception as e:
                    pass
                entidade_para_editar.imagem.delete()
            entidade_para_editar.imagem = arquivo

        entidade_para_editar.save()

        if hasattr(request.data, 'dict'):
            data = request.data.dict()
        else:
            data = dict(request.data)

        data.pop('assinatura_secretario', None)
        data.pop('logo', None)
        data.pop('imagem', None)

        serializer = EntidadeSerializer(entidade_para_editar, data=data, partial=True)

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['get'])
    def estadosCidades(self, request):
        from Usuarios.models import Estado, Cidade
        from Usuarios.serializer import EstadoSerializer, CidadeSerializer

        entidades = Entidade.objects.filter()
        ids_cidades = entidades.values_list('endereco__cidade', flat=True).distinct()

        estados = Estado.objects.filter(cidade__id__in=ids_cidades).distinct()
        cidades = Cidade.objects.select_related('estado').filter(id__in=ids_cidades)

        cidades_por_estado = {}
        for cidade in cidades:
            cidades_por_estado.setdefault(cidade.estado_id, []).append(cidade)

        dados = []
        for estado in estados:
            estados_serializer = EstadoSerializer(estado)
            cidades_estado = cidades_por_estado.get(estado.id, [])
            cidades_serializer = CidadeSerializer(cidades_estado, many=True)
            dados.append({
                'estado': estados_serializer.data,
                'cidades': cidades_serializer.data
            })

        return Response({'estados': dados}, status=status.HTTP_200_OK)
        
    @action(detail=True, methods=['get'])
    def processos(self, request, pk=None):
        entidade = Entidade.objects.get(id=pk)

        taxas = entidade.taxas or []
        prazos = entidade.prazos or []

        TIPOS_PROCESSO = [
            {"id": 1, "nome": "Licenciamento Ambiental - Licença Prévia (LP)", "prazo_id": 2, "tipoL": 1, "tipo": 1},
            {"id": 2, "nome": "Licenciamento Ambiental - Licença de Instalação (LI)", "prazo_id": 3, "tipoL": 2, "tipo": 1},
            {"id": 3, "nome": "Licenciamento Ambiental - Licença de Operação (LO)", "prazo_id": 4, "tipoL": 3, "tipo": 1},
            {"id": 4, "nome": "Licenciamento Ambiental - Licença Simplificada (LS)", "prazo_id": 5, "tipoL": 4, "tipo": 1},
            {"id": 5, "nome": "Licenciamento Ambiental - Licença de Operação Corretiva (LOC)", "prazo_id": 6, "tipoL": 5, "tipo": 1},
            {"id": 6, "nome": "Licenciamento Ambiental - Licença Ambiental de Recuperação (LAR)", "prazo_id": 7, "tipoL": 6, "tipo": 1},
            {"id": 7, "nome": "Licenciamento Ambiental - Licença de Instalação e Operação (LIO)", "prazo_id": 8, "tipoL": 7, "tipo": 1},
            {"id": 8, "nome": "Licenciamento Ambiental - Licença Ambiental Unificada (LAU)", "prazo_id": 9, "tipoL": 8, "tipo": 1},
        ]

        prazos_by_id = {p.get("id"): p for p in prazos}
        taxas_by_tipo_tipoL = {}
        for t in taxas:
            tipo = t.get("tipo")
            tipoL = t.get("tipoL")
            key = (tipo, tipoL)
            if key not in taxas_by_tipo_tipoL:
                taxas_by_tipo_tipoL[key] = []
            taxas_by_tipo_tipoL[key].append(t)

        def tem_prazo_ativo(proc):
            if "tipoL" in proc:
                prazo = next(
                    (p for p in prazos if p.get("tipoL") == proc["tipoL"]),
                    None
                )
            else:
                nome_alvo = proc["nome"].split(" - ")[0]
                prazo = next(
                    (p for p in prazos if p.get("nome") == nome_alvo),
                    None
                )
            if not prazo:
                return False
            return prazo.get("prazo", 0) != 0

        def tem_taxa_ativa(proc):
            if "tipoL" in proc:
                taxas_proc = taxas_by_tipo_tipoL.get((proc["tipo"], proc["tipoL"]), [])
            else:
                taxas_proc = taxas_by_tipo_tipoL.get((proc["tipo"], None), [])
            return any(t.get("valor", 0) != 0 for t in taxas_proc)

        processos_ativos = []
        for proc in TIPOS_PROCESSO:
            prazo_ok = tem_prazo_ativo(proc)
            taxa_ok = tem_taxa_ativa(proc)
            active = prazo_ok or taxa_ok
            processos_ativos.append({
                "id": proc["id"],
                "nome": proc["nome"],
                "active": active,
            })

        taxas_ativas = [t for t in taxas if t.get("valor", 0) != 0]
        prazos_ativos = [p for p in prazos if p.get("prazo", 0) != 0]

        return Response({
            "processos_ativos": processos_ativos,
            "taxas": taxas_ativas,
            "prazos": prazos_ativos,
        })