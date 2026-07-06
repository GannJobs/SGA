from rest_framework import serializers
from Usuarios.serializer import UsuarioSerializer, EnderecoSerializer
from .models import (
    Solicitacao, AnexosSolicitacao, PagamentoTaxa, CompensacaoAmbiental,
    ContatoSolicitacao, PendenciasSolicitacao, SolicitacaoEnquadramento, DilacaoRelatorioCondicionante,
    SolicitacaoMapeamento, CondicionanteProcesso, RelatorioCondicionante, SolicitacaoRelacionamentos
)
from Entidade.serializer import EntidadeDocSerializer, EntidadeSimpleListSerializer
from Auxiliares.serializer import  AnexoSerializer, CondicionanteSerializer, AtividadeSerializer

class CompensacaoAmbientalSeriailizer(serializers.ModelSerializer):
    class Meta:
        model = CompensacaoAmbiental
        fields = "__all__"

class SolicitacaoExtraSimples(serializers.ModelSerializer):
    class Meta:
        model = Solicitacao
        fields = ['id', 'tipo', 'status', 'created_at']

class SolicitacaoRelacionamentosSerializer(serializers.ModelSerializer):
    nova = SolicitacaoExtraSimples()
    antiga = SolicitacaoExtraSimples()

    class Meta:
        model = SolicitacaoRelacionamentos
        fields = "__all__"

class SolicitacaoSerializer(serializers.ModelSerializer):
    avaliador = serializers.SerializerMethodField()
    requerente = serializers.SerializerMethodField()
    entidade = serializers.SerializerMethodField()
    endereco = EnderecoSerializer(read_only=True)
    SolicitacoesAssociadas = serializers.SerializerMethodField()
    created_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    updated_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = Solicitacao
        fields = "__all__"

    def get_avaliador(self, obj):
        if obj.avaliador:
            return obj.avaliador.usuario_sistema.get_full_name()
        return "Não definido"

    def get_requerente(self, obj):
        if obj.requerente:
            if obj.requerente.usuario_sistema:
                return obj.requerente.usuario_sistema.get_full_name() or obj.requerente.usuario_sistema.username
            elif obj.requerente.nome_fantasia:
                return obj.requerente.nome_fantasia
            elif obj.requerente.cpf:
                return obj.requerente.cpf
            elif obj.requerente.cnpj:
                return obj.requerente.cnpj
        return "Não definido"

    def get_entidade(self, obj):
        if obj.entidade:
            return obj.entidade.nome
        return "Não definido"
    
    def get_SolicitacoesAssociadas(self, obj):
        from .utils import obter_relacionamentos_solicitacao
        return obter_relacionamentos_solicitacao(obj)
    
    is_meu = serializers.IntegerField(read_only=True, default=0)

    
class SolicitacaoDocSerializer(serializers.ModelSerializer):
    avaliador = serializers.SerializerMethodField()
    requerente = serializers.SerializerMethodField()
    entidade = EntidadeDocSerializer(read_only=True)
    endereco = EnderecoSerializer(read_only=True)
    created_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    updated_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = Solicitacao
        fields = "__all__"

    def get_avaliador(self, obj):
        if obj.avaliador:
            return obj.avaliador.usuario_sistema.get_full_name()
        return "Não definido"

    def get_requerente(self, obj):
        if obj.requerente:
            if obj.requerente.usuario_sistema:
                return obj.requerente.usuario_sistema.get_full_name() or obj.requerente.usuario_sistema.username
            elif obj.requerente.nome_fantasia:
                return obj.requerente.nome_fantasia
            elif obj.requerente.cpf:
                return obj.requerente.cpf
            elif obj.requerente.cnpj:
                return obj.requerente.cnpj
        return "Não definido"

    def get_entidade(self, obj):
        if obj.entidade:
            return obj.entidade.nome
        return "Não definido"

class SolicitacaoSimpleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Solicitacao
        fields = ['id', 'tipo', 'status', 'created_at', 'coordenadas']

class SolicitacaoMapeamentoSerializer(serializers.ModelSerializer):
    entidade = serializers.StringRelatedField()
    anexo = AnexoSerializer(read_only=True)
    class Meta:
        model = SolicitacaoMapeamento
        fields = "__all__"

class SolicitacaoEnquadramentoSerializer(serializers.ModelSerializer):
    atividade = AtividadeSerializer(read_only=True)
    tipo_nome = serializers.CharField(source='get_tipo_nome', read_only=True)

    class Meta:
        model = SolicitacaoEnquadramento
        fields = "__all__"

class AnexosSolicitacaoSerializer(serializers.ModelSerializer):
    anexo = AnexoSerializer(read_only=True)
    
    class Meta:
        model = AnexosSolicitacao
        fields = "__all__"

class ContatoSolicitacaoSerializer(serializers.ModelSerializer):
    usuario = UsuarioSerializer(read_only=True)
    entidade = EntidadeSimpleListSerializer(read_only=True)

    class Meta:
        model = ContatoSolicitacao
        fields = "__all__"

class PendenciaSolicitacaoSerializer(serializers.ModelSerializer):
    anexo = AnexoSerializer(read_only=True)
    data_limite = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    data_criacao = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    data_entrega = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = PendenciasSolicitacao
        fields = "__all__"

class CondicionanteProcessoSerializer(serializers.ModelSerializer):
    condicionante =  CondicionanteSerializer(read_only=True)
    prazo_limite = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    
    class Meta:
        model = CondicionanteProcesso
        fields = "__all__"

class RelatorioCondicionanteSerializer(serializers.ModelSerializer):
    anexo = AnexoSerializer(read_only=True)
    vencimento = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    created_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    updated_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = RelatorioCondicionante
        fields = "__all__"

class PagamentoTaxaSerializer(serializers.ModelSerializer):
    boleto = AnexoSerializer(read_only=True)
    nf = AnexoSerializer(read_only=True)
    data_pagamento = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = PagamentoTaxa
        fields = "__all__"

class DilacaoRelatorioCondicionanteSerializer(serializers.ModelSerializer):
    relatorio_id = serializers.IntegerField(source='relatorio.id', read_only=True)
    vencimento_atual = serializers.DateField(
        source='relatorio.vencimento',
        format="%d/%m/%Y",
        read_only=True
    )
    
    class Meta:
        model = DilacaoRelatorioCondicionante
        fields = "__all__"