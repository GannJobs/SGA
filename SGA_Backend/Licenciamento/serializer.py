from rest_framework import serializers
from Usuarios.serializer import UsuarioSerializer
from .models import (
    LicenciamentoAmbiental
)
from Auxiliares.serializer import AtividadeSerializer, AnexoSerializer
from Solicitacao.serializer import SolicitacaoSerializer

class LicenciamentoAmbientalSerializer(serializers.ModelSerializer):
    potencial_poluidor = serializers.IntegerField(read_only=True)
    status = serializers.CharField(read_only=True)
    requerente = UsuarioSerializer(read_only=True)
    atividade = AtividadeSerializer(read_only=True)
    entidade = serializers.StringRelatedField()
    solicitacao = SolicitacaoSerializer()
    vencimento = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    created_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    updated_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    tipo_nome = serializers.CharField(source='get_nome_tipo', read_only=True)
    assinatura = AnexoSerializer()
    assinatura_entidade = AnexoSerializer()
    
    class Meta:
        model = LicenciamentoAmbiental
        fields = [
            'codigo_interno', 'tipo', 'tipo_nome', 'status', 'classe', 'quantidade',
            'descricao_detalhada', 'created_at', 'updated_at', 'vencimento',
            'entidade', 'requerente', 'atividade', 'solicitacao',
            'assinatura', 'assinatura_entidade', 'numero_ato', 'porte',
            'avaliador', 'data_prazo', 'potencial_poluidor', 'is_meu'
        ]
    is_meu = serializers.IntegerField(read_only=True, default=0)

class LicenciamentoSyncSerializer(serializers.ModelSerializer):
    requerente = serializers.StringRelatedField()
    entidade = serializers.StringRelatedField()
    atividade = AtividadeSerializer(read_only=True)
    vencimento = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    solicitacao = SolicitacaoSerializer()

    class Meta:
        model = LicenciamentoAmbiental
        fields = [
            'codigo_interno', 'solicitacao', 'status', 'classe', 'quantidade', 
            'descricao_detalhada', 'updated_at', 'vencimento', 
            'entidade', 'requerente', 'atividade'
        ]