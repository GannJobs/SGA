from rest_framework.viewsets import ModelViewSet
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework import status
from rest_framework.decorators import action
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from rest_framework_simplejwt.tokens import RefreshToken

from Auxiliares.models import Anexo
from Auxiliares.views import _upload_to_s3, _auth_headers, S3_BASE_URL
from .models import Usuario, Estado, Cidade, Contato, Endereco
from Entidade.models import Entidade, EntidadeUsuario, Role
from Entidade.serializer import EntidadeSerializer, RoleSerializer
from .serializer import UsuarioSerializer, ContatoSerializer, EnderecoSerializer
from django.contrib.auth.hashers import make_password
import requests
from django.conf import settings

class AcessModelViewSet(ModelViewSet):
    queryset = Usuario.objects.all()
    serializer_class = UsuarioSerializer
    permission_classes = (IsAuthenticated,)
    authentication_classes = (JWTAuthentication,)

    @action(methods=["post"], detail=False, permission_classes=[AllowAny])
    def login(self, request):
        login_input = request.data.get("email")
        password = request.data.get("password")

        user_obj = None

        try:
             user_obj = User.objects.get(email=login_input)
        except User.DoesNotExist:
            user_obj = None
        
        user = None
        if user_obj:
            user = authenticate(username=user_obj.username, password=password)

        cep = None
        try:
            if user:
                 usuario_sga = Usuario.objects.get(usuario_sistema=user)
                 cep = usuario_sga.endereco.cep
        except:
             pass

        if user is not None:
            refresh = RefreshToken.for_user(user)
            role_name = 1
            try:
                role_name = EntidadeUsuario.objects.get(usuario__usuario_sistema=user).papel.id
            except:
                pass

            return Response({
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'cep': cep,
                'role': role_name
            }, status=status.HTTP_200_OK)
        
        return Response({"detail": "Credenciais inválidas."}, status=status.HTTP_401_UNAUTHORIZED)

    @action(methods=["post"], detail=False)
    def logout(self, request):
        refresh_token = request.data.get("refresh")

        if not refresh_token:
            return Response({"detail": "Refresh token é obrigatório."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response({"detail": "Logout realizado com sucesso."}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"detail": "Token inválido ou expirado."}, status=status.HTTP_400_BAD_REQUEST)

    @action(methods=["get"], detail=False)
    def cidades(self, request):
        estado = Estado.objects.all()
        cidades_estado = []
        for est in estado:
            cidades = Cidade.objects.filter(estado=est)
            cidades_estado.append({
                "estado": est.nome,
                "cidades": [{"id": cidade.id, "nome": cidade.nome} for cidade in cidades]
            })
        return Response(cidades_estado, status=status.HTTP_200_OK)
    
    @action(methods=["get"], detail=False)
    def me(self, request):
        usuario = Usuario.objects.get(usuario_sistema=request.user)
        serializer = UsuarioSerializer(usuario)
        try:
            entidade = EntidadeUsuario.objects.get(usuario=usuario).entidade
            role = EntidadeUsuario.objects.get(usuario=usuario).papel
            role_serializer = RoleSerializer(role)
            serializer_entidade = EntidadeSerializer(entidade)

            return Response({
                "usuario": serializer.data,
                "entidade": serializer_entidade.data,
                "role": role_serializer.data
            }, status=status.HTTP_200_OK)
        
        except EntidadeUsuario.DoesNotExist:
            pass

        return Response({
            "usuario": serializer.data,
            "entidade": None,
            "role": 1
        }, status=status.HTTP_200_OK)
    
    @action(methods=["get"], detail=False)
    def AllMe(self, request):
        usuario = Usuario.objects.get(usuario_sistema=request.user)
        serial_contato = ContatoSerializer(usuario.contato)
        serial_endereco = EnderecoSerializer(usuario.endereco)
        if usuario.interno:
            entidade = EntidadeUsuario.objects.get(usuario=usuario)
            role = EntidadeUsuario.objects.get(usuario=usuario)
            role_serializer = RoleSerializer(role)
            serializer_entidade = EntidadeSerializer(entidade)
            serializer = UsuarioSerializer(usuario)
            return Response({
                "usuario": serializer.data,
                "entidade": serializer_entidade.data,
                "role": role_serializer.data,
                "contato": serial_contato.data,
                "endereco": serial_endereco.data
            }, status=status.HTTP_200_OK)
        else:
            serializer = UsuarioSerializer(usuario)
            return Response({
                "usuario": serializer.data,
                "contato": serial_contato.data,
                "endereco": serial_endereco.data
            }, status=status.HTTP_200_OK)
        
    def partial_update(self, request, pk=None):
        try:
            usuario_para_atualizar = Usuario.objects.get(pk=pk)
        except Usuario.DoesNotExist:
            return Response(
                {"Mensagem": "Usuário não encontrado."},
                status=status.HTTP_404_NOT_FOUND
            )

        def _get_client_id():
            try:
                return EntidadeUsuario.objects.get(usuario=usuario_para_atualizar).entidade.client_id_s3
            except EntidadeUsuario.DoesNotExist:
                return getattr(settings, 'ID_SYSTEM_S3_CLIENTS', None)

        assinatura = request.FILES.get('assinatura')
        if assinatura:
            if not usuario_para_atualizar.interno:
                return Response(
                    {"Mensagem": "Usuários externos não podem enviar assinatura."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            client_id_s3 = _get_client_id()
            s3_resp = _upload_to_s3(assinatura, client_id_s3)

            anexo = Anexo.objects.create(
                nome="Assinatura do Técnico",
                local_storage=s3_resp.get('storage_key'),
                reference_id=s3_resp.get('id'),
            )
            if usuario_para_atualizar.assinatura:
                try:
                    url = f'{S3_BASE_URL}/{usuario_para_atualizar.assinatura.reference_id}'
                    requests.delete(url, headers=_auth_headers())
                except Exception:
                    pass
                usuario_para_atualizar.assinatura.delete()

            usuario_para_atualizar.assinatura = anexo
            usuario_para_atualizar.save()

        comprovante = request.FILES.get('comprovante_inscricao_estadual')
        if comprovante:
            if not usuario_para_atualizar.cnpj:
                return Response(
                    {"Mensagem": "Comprovante de inscrição estadual só pode ser enviado para usuários com CNPJ."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            client_id_s3 = _get_client_id()
            s3_resp = _upload_to_s3(comprovante, client_id_s3)

            novo_anexo = Anexo.objects.create(
                nome="Comprovante de Inscrição Estadual",
                local_storage=s3_resp.get('storage_key'),
                reference_id=s3_resp.get('id'),
            )

            if usuario_para_atualizar.comprovante_inscricao_estadual:
                try:
                    url = f'{S3_BASE_URL}/{usuario_para_atualizar.comprovante_inscricao_estadual.reference_id}'
                    requests.delete(url, headers=_auth_headers())
                except Exception:
                    pass
                usuario_para_atualizar.comprovante_inscricao_estadual.delete()

            usuario_para_atualizar.comprovante_inscricao_estadual = novo_anexo
            usuario_para_atualizar.save()

        if hasattr(request.data, 'dict'):
            data = request.data.dict()
        else:
            data = dict(request.data)

        novo_cpf  = data.get('cpf')
        novo_cnpj = data.get('cnpj')

        if novo_cnpj and usuario_para_atualizar.cpf:
            return Response(
                {"Mensagem": "Usuário cadastrado como Pessoa Física (CPF) não pode receber CNPJ."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if novo_cpf and usuario_para_atualizar.cnpj:
            return Response(
                {"Mensagem": "Usuário cadastrado como Pessoa Jurídica (CNPJ) não pode receber CPF."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if novo_cpf:
            conflito = Usuario.objects.filter(cpf=novo_cpf).exclude(pk=usuario_para_atualizar.pk).first()
            if conflito:
                return Response(
                    {"Mensagem": "Este CPF já está cadastrado para outro usuário."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        if novo_cnpj:
            conflito = Usuario.objects.filter(cnpj=novo_cnpj).exclude(pk=usuario_para_atualizar.pk).first()
            if conflito:
                return Response(
                    {"Mensagem": "Este CNPJ já está cadastrado para outro usuário."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        data.pop('assinatura', None)
        data.pop('comprovante_inscricao_estadual', None)

        campos_contato = ['telefone', 'celular']
        campos_contato_encontrados = [campo for campo in campos_contato if campo in data]
        if campos_contato_encontrados:
            if 'contato' not in data:
                data['contato'] = {}
            for campo in campos_contato_encontrados:
                data['contato'][campo] = data.pop(campo)

        campos_endereco = ['logradouro', 'bairro', 'numero', 'cep', 'complemento', 'cidade', 'estado']
        campos_endereco_encontrados = [campo for campo in campos_endereco if campo in data]
        if campos_endereco_encontrados:
            if 'endereco' not in data:
                data['endereco'] = {}
            for campo in campos_endereco_encontrados:
                data['endereco'][campo] = data.pop(campo)

        campos_usuario_sistema = ['first_name', 'last_name', 'email', 'username', 'password']
        campos_usuario_sistema_encontrados = [campo for campo in campos_usuario_sistema if campo in data]
        if campos_usuario_sistema_encontrados:
            if 'usuario_sistema' not in data:
                data['usuario_sistema'] = {}
            for campo in campos_usuario_sistema_encontrados:
                data['usuario_sistema'][campo] = data.pop(campo)


        serializer = UsuarioSerializer(
            usuario_para_atualizar,
            data=data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(methods=["get"], detail=False)     
    def valid_user(self, request):
        cpf = request.query_params.get('cpf')
        cnpj = request.query_params.get('cnpj')
        if cpf:
            if Usuario.objects.filter(cpf=cpf).exists():
                return Response({'exists': True}, status=status.HTTP_200_OK)
            else:
                return Response({'exists': False}, status=status.HTTP_200_OK)
        else:
            if Usuario.objects.filter(cnpj=cnpj).exists():
                return Response({'exists': True}, status=status.HTTP_200_OK)
            else:
                return Response({'exists': False}, status=status.HTTP_200_OK)
    
    @action(methods=["post"], detail=False, permission_classes=[AllowAny])     
    def cadastro_externo(self, request):
        first_name = request.data.get('name')
        email = request.data.get('email')
        password = make_password(request.data.get('password'))

        if User.objects.filter(email=email).exists():
            return Response({'Email já cadastrado'}, status=status.HTTP_409_CONFLICT)

        username = email
        try:
            user = User.objects.create(
                username=username,
                email=email,
                password=password,
                first_name=first_name
            )
            user.save()
        except Exception as e:
            return Response({'Erro ao criar usuário' + str(e)}, status=status.HTTP_400_BAD_REQUEST)

        telefone = request.data.get('phone')
        celular = request.data.get('phone')
        contato = Contato.objects.create(telefone=telefone, celular=celular)

        logradouro = request.data.get('street')
        bairro = request.data.get('neighborhood')
        numero = request.data.get('number')
        cep = request.data.get('zipCode')
        complemento = request.data.get('complement')
        cidade_str = request.data.get('city').title()
        estado_str = request.data.get('state').title()

        try:
            endereco = Endereco.objects.create(
                logradouro=logradouro,
                bairro=bairro,
                numero=numero,
                cep=cep,
                complemento=complemento,
                cidade_str=cidade_str,
                estado_str=estado_str
            )
        except Exception as e:
            user.delete()
            contato.delete()
            return Response({'Erro ao criar endereço'}, status=status.HTTP_400_BAD_REQUEST)

        user_type = request.data.get('userType')

        if user_type == 'fisica':
            try:
                cpf = request.data.get('cpf')
                if Usuario.objects.filter(cpf=cpf).exists():
                    user.delete()
                    contato.delete()
                    endereco.delete()
                    return Response({'CPF já cadastrado'}, status=status.HTTP_409_CONFLICT)
                
                data_nascimento = request.data.get('birthdate')
                usuario = Usuario.objects.create(
                    interno=False,
                    cadastrado=True,
                    usuario_sistema=user,
                    contato=contato,
                    endereco=endereco,
                    cpf=cpf,
                    data_nascimento=data_nascimento
                )
                usuario.save()
                return Response({'ok'}, status=status.HTTP_201_CREATED)
            except Exception as e:
                user.delete()
                contato.delete()
                endereco.delete()
                return Response({'Erro ao criar usuário CPF'}, status=status.HTTP_400_BAD_REQUEST)

        elif user_type == 'juridica':
            try:
                cnpj = request.data.get('cnpj')

                if Usuario.objects.filter(cnpj=cnpj).exists():
                    user.delete()
                    contato.delete()
                    endereco.delete()
                    return Response({'CNPJ já cadastrado'}, status=status.HTTP_409_CONFLICT)
                nome_fantasia = request.data.get('fantasyName')
                tipo_raw = request.data.get('tipo')
                tipo = None
                if isinstance(tipo_raw, str):
                    tipo_normalizado = tipo_raw.strip().lower()
                    if tipo_normalizado in ('1', 'matriz'):
                        tipo = 1
                    elif tipo_normalizado in ('2', 'filial'):
                        tipo = 2
                elif tipo_raw in (1, 2):
                    tipo = tipo_raw

                if tipo not in (1, 2):
                    user.delete()
                    contato.delete()
                    endereco.delete()
                    return Response({'Tipo da empresa inválido. Use 1 (Matriz) ou 2 (Filial).'}, status=status.HTTP_400_BAD_REQUEST)
                comprovante_inscricao_estadual = request.FILES.get('cnpjProof')
                arquivo = None
                if comprovante_inscricao_estadual:
                    key_sistema = getattr(settings, 'ID_SYSTEM_S3_CLIENTS', '')
                    s3_resp = _upload_to_s3(comprovante_inscricao_estadual, key_sistema)

                    arquivo = Anexo.objects.create(
                        nome='Comprovante de Inscrição Estadual',
                        reference_id=s3_resp.get('id'),
                        local_storage=s3_resp.get('storage_key'),
                    )

                usuario = Usuario.objects.create(
                    interno=False,
                    cadastrado=True,
                    usuario_sistema=user,
                    contato=contato,
                    endereco=endereco,
                    cnpj=cnpj,
                    nome_fantasia=nome_fantasia,
                    tipo=tipo,
                    comprovante_inscricao_estadual=arquivo
                )
                usuario.save()
                return Response({'ok'}, status=status.HTTP_201_CREATED)
            except Exception as e:
                user.delete()
                contato.delete()
                endereco.delete()
                return Response({'Erro ao criar usuário CNPJ'}, status=status.HTTP_400_BAD_REQUEST)

        return Response({'Tipo de usuário inválido'}, status=status.HTTP_400_BAD_REQUEST)
