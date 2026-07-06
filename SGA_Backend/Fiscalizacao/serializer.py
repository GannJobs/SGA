from rest_framework import serializers
from .models import ContestacaoMulta, TermoApreensao, PagamentoMulta, Fiscalizacao, FiscalizacaoAnexo, TermoNotificacaoCampo, TermoAdvertenciaCampo, AutoInfracaoCampo, AutoInterdicaoEmbargo, Multa, ParecerJuridico, CadernoCampo
from Licenciamento.serializer import SolicitacaoSerializer
from Auxiliares.serializer import AnexoSerializer, CondicionanteSerializer

from Usuarios.models import Usuario, Contato, Endereco, Cidade, Estado
from Usuarios.serializer import EnderecoSerializer, UsuarioSerializer
from Entidade.models import EntidadeUsuario
from django.db import transaction

class EnderecoSimplificadoSerializer(serializers.ModelSerializer):
    cidade = serializers.StringRelatedField()
    estado = serializers.StringRelatedField()
    
    class Meta:
        model = Endereco
        fields = '__all__'

class FiscalizacaoSerializer(serializers.ModelSerializer):
    responsavel = UsuarioSerializer(read_only=True)
    fiscalizado = UsuarioSerializer(read_only=True)
    entidade = serializers.StringRelatedField()
    condicionante = CondicionanteSerializer()
    solicitacao = SolicitacaoSerializer()
    data_inicio = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    data_fim = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    endereco = EnderecoSimplificadoSerializer()

    class Meta:
        model = Fiscalizacao
        fields = '__all__'
    is_meu = serializers.IntegerField(read_only=True, default=0)


class FiscalizacaoSyncSerializer(serializers.ModelSerializer):
    responsavel = UsuarioSerializer(read_only=True)
    fiscalizado = UsuarioSerializer(read_only=True)
    entidade = serializers.StringRelatedField()
    condicionante = CondicionanteSerializer(read_only=True)
    solicitacao = SolicitacaoSerializer(read_only=True)
    data_inicio = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    data_fim = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'], allow_null=True)
    endereco = EnderecoSimplificadoSerializer(read_only=True)
    
    anexos = serializers.SerializerMethodField()
    cadernos_campo = serializers.SerializerMethodField()
    notificacoes = serializers.SerializerMethodField()
    advertencias = serializers.SerializerMethodField()
    auto_infracoes = serializers.SerializerMethodField()
    interdicoes = serializers.SerializerMethodField()
    apreensoes = serializers.SerializerMethodField()
    
    ultima_atualizacao = serializers.DateField(source='updated_at', format="%d/%m/%Y %H:%M:%S")
    
    class Meta:
        model = Fiscalizacao
        fields = '__all__'
        extra_fields = ['anexos', 'cadernos_campo', 'notificacoes', 'advertencias', 
                       'auto_infracoes', 'interdicoes', 'apreensoes', 'ultima_atualizacao']

    def get_anexos(self, obj):
        anexos = FiscalizacaoAnexo.objects.filter(fiscalizacao=obj)
        if anexos.exists():
            return FiscalizacaoAnexoSerializer(anexos, many=True).data
        return []

    def get_cadernos_campo(self, obj):
        cadernos = CadernoCampo.objects.filter(fiscalizacao=obj)
        if cadernos.exists():
            return CadernoCampoSerializer(cadernos, many=True).data
        return []

    def get_notificacoes(self, obj):
        notificacoes = TermoNotificacaoCampo.objects.filter(fiscalizacao=obj)
        if notificacoes.exists():
            return TermoNotificacaoCampoSerializer(notificacoes, many=True).data
        return []

    def get_advertencias(self, obj):
        advertencias = TermoAdvertenciaCampo.objects.filter(fiscalizacao=obj)
        if advertencias.exists():
            return TermoAdvertenciaCampoSerializer(advertencias, many=True).data
        return []

    def get_auto_infracoes(self, obj):
        auto_infracoes = AutoInfracaoCampo.objects.filter(fiscalizacao=obj)
        if auto_infracoes.exists():
            return AutoInfracaoCampoSerializer(auto_infracoes, many=True).data
        return []

    def get_interdicoes(self, obj):
        interdicoes = AutoInterdicaoEmbargo.objects.filter(fiscalizacao=obj)
        if interdicoes.exists():
            return AutoInterdicaoEmbargoSerializer(interdicoes, many=True).data
        return []

    def get_apreensoes(self, obj):
        apreensoes = TermoApreensao.objects.filter(fiscalizacao=obj)
        if apreensoes.exists():
            return TermoApreensaoSerializer(apreensoes, many=True).data
        return []

class FiscalizacaoAnexoSerializer(serializers.ModelSerializer):
    anexo = AnexoSerializer(read_only=True)
    class Meta:
        model = FiscalizacaoAnexo
        fields = "__all__"

class CadernoCampoSerializer(serializers.ModelSerializer):
    tecnico = serializers.StringRelatedField()
    created_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    updated_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = CadernoCampo
        fields = '__all__'

class TermoApreensaoSerializer(serializers.ModelSerializer):
    tecnico = serializers.StringRelatedField()
    data_apreensao = serializers.DateTimeField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    created_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    updated_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = TermoApreensao
        fields = '__all__'

class TermoNotificacaoCampoSerializer(serializers.ModelSerializer):
    tecnico = serializers.StringRelatedField()
    data_emissao = serializers.DateTimeField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    created_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    updated_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    prazo_correcao = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = TermoNotificacaoCampo
        fields = '__all__'

class TermoAdvertenciaCampoSerializer(serializers.ModelSerializer):
    tecnico = serializers.StringRelatedField()
    data_emissao = serializers.DateTimeField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    created_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    updated_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    prazo_correcao = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = TermoAdvertenciaCampo
        fields = '__all__'

class AutoInfracaoCampoSerializer(serializers.ModelSerializer):
    tecnico = serializers.StringRelatedField()
    data_lavratura = serializers.DateTimeField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    created_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    updated_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = AutoInfracaoCampo
        fields = '__all__'

class AutoInterdicaoEmbargoSerializer(serializers.ModelSerializer):
    tecnico = serializers.StringRelatedField()
    data_interdicao = serializers.DateTimeField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    prazo_regularizacao = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    created_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    updated_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = AutoInterdicaoEmbargo
        fields = '__all__'

class MultaSerializer(serializers.ModelSerializer):
    tecnico = serializers.StringRelatedField()
    data_cobranca = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    data_vencimento = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    created_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    updated_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = Multa
        fields = '__all__'

class PagamentoMultaSerializer(serializers.ModelSerializer):
    boleto = AnexoSerializer(read_only=True)
    nf = AnexoSerializer(read_only=True)
    data_pagamento = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = PagamentoMulta
        fields = "__all__"

class MultaCompletaSerializer(serializers.ModelSerializer):
    tecnico = serializers.StringRelatedField()
    fiscalizacao = FiscalizacaoSerializer()
    auto_infracao = AutoInfracaoCampoSerializer()
    data_cobranca = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    data_vencimento = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    created_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    updated_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = Multa
        fields = '__all__'

class ContestacaoMultaSerializer(serializers.ModelSerializer):
    documento_justificativa = AnexoSerializer()
    documento_retorno = AnexoSerializer()
    data_contestacao = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    created_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    updated_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = ContestacaoMulta
        fields = '__all__'

class ParecerJuridicoSerializer(serializers.ModelSerializer):
    anexo = AnexoSerializer()
    created_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    updated_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    data_parecer = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = ParecerJuridico
        fields = '__all__'

class FiscalizacaoAvulsaSerializer(serializers.ModelSerializer):
    fiscalizado = serializers.JSONField()
    endereco = serializers.JSONField(required=False, allow_null=True)
    client_uuid = serializers.UUIDField(required=False, allow_null=True)
    data_inicio = serializers.DateTimeField(required=False, allow_null=True)

    class Meta:
        model = Fiscalizacao
        fields = ['id', 'data_inicio', 'justificativa', 'coordenadas', 'endereco', 'fiscalizado', 'client_uuid']

    def _criar_endereco_fiscalizacao(self, responsavel, endereco_data_input):
        cidade_str = ''
        estado_str = ''

        if responsavel.endereco:
            cidade_str = responsavel.endereco.cidade_str or (
                str(responsavel.endereco.cidade) if responsavel.endereco.cidade else ''
            )
            estado_str = responsavel.endereco.estado_str or (
                str(responsavel.endereco.estado) if responsavel.endereco.estado else ''
            )

        return Endereco.objects.create(
            logradouro=endereco_data_input.get('logradouro', ''),
            bairro=endereco_data_input.get('bairro', ''),
            numero=endereco_data_input.get('numero', 'S/N'),
            cep=endereco_data_input.get('cep', ''),
            complemento=endereco_data_input.get('complemento', ''),
            cidade_str=cidade_str,
            estado_str=estado_str,
            cidade=None,
            estado=None,
        )

    def _criar_endereco_padrao_usuario(self, responsavel):
        cidade_str = ''
        estado_str = ''
        if responsavel.endereco:
            cidade_str = responsavel.endereco.cidade_str or (
                str(responsavel.endereco.cidade) if responsavel.endereco.cidade else ''
            )
            estado_str = responsavel.endereco.estado_str or (
                str(responsavel.endereco.estado) if responsavel.endereco.estado else ''
            )
        return Endereco.objects.create(
            logradouro='', bairro='', numero='S/N', cep='', complemento='',
            cidade_str=cidade_str,
            estado_str=estado_str,
            cidade=None,
            estado=None,
        )

    def create(self, validated_data):
        if validated_data.get('data_inicio'):
            val = validated_data['data_inicio']
            if hasattr(val, 'date'):
                validated_data['data_inicio'] = val.date()

        client_uuid = validated_data.get('client_uuid')
        if client_uuid:
            existing = Fiscalizacao.objects.filter(client_uuid=client_uuid).first()
            if existing:
                return existing

        request = self.context.get('request')
        user = request.user

        try:
            responsavel = Usuario.objects.get(usuario_sistema=user)
        except Usuario.DoesNotExist:
            raise serializers.ValidationError("Usuário técnico não encontrado.")

        entidade_usuario = EntidadeUsuario.objects.filter(usuario=responsavel).first()
        if not entidade_usuario:
            raise serializers.ValidationError("Usuário não vinculado a nenhuma entidade.")
        entidade = entidade_usuario.entidade

        fiscalizado_data = validated_data.pop('fiscalizado')
        endereco_data_input = validated_data.pop('endereco', None) or {}

        with transaction.atomic():
            cpf = fiscalizado_data.get('cpf')
            cnpj = fiscalizado_data.get('cnpj')
            nome_fantasia = fiscalizado_data.get('nome_fantasia')
            contato_info = fiscalizado_data.get('contato', {}) or {}

            if not cpf and not cnpj:
                raise serializers.ValidationError("CPF ou CNPJ do fiscalizado é obrigatório.")

            fiscalizado = None
            if cpf:
                fiscalizado = Usuario.objects.filter(cpf=cpf).first()
            elif cnpj:
                fiscalizado = Usuario.objects.filter(cnpj=cnpj).first()

            if not fiscalizado:
                user_contato = Contato.objects.create(
                    telefone=contato_info.get('telefone', ''),
                    celular=contato_info.get('celular', '')
                )
                user_endereco = self._criar_endereco_padrao_usuario(responsavel)
                fiscalizado = Usuario.objects.create(
                    cpf=cpf,
                    cnpj=cnpj,
                    nome_fantasia=nome_fantasia,
                    contato=user_contato,
                    endereco=user_endereco,
                    interno=False,
                    cadastrado=False,
                    usuario_sistema=None
                )

            fiscalizacao_endereco = self._criar_endereco_fiscalizacao(responsavel, endereco_data_input)

            fiscalizacao = Fiscalizacao.objects.create(
                fiscalizado=fiscalizado,
                responsavel=responsavel,
                entidade=entidade,
                endereco=fiscalizacao_endereco,
                **validated_data
            )

        return fiscalizacao