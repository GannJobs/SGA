from rest_framework import serializers
from .models import (
    Divisao, SubclasseEmpreendimento, Tipologia,
    Atividade, GrupoCondicionante,
    Condicionante, TipologiaAtividade,
    Anexo, Checklist, Grupo,
)


class TipologiaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tipologia
        fields = "__all__"

class AnexoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Anexo
        fields = ['id', 'nome', 'reference_id']

class ChecklistSerializer(serializers.ModelSerializer):
    class Meta:
        model = Checklist
        fields = "__all__"


class DivisaoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Divisao
        fields = "__all__"


class GrupoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Grupo
        fields = "__all__"


class SubclasseEmpreendimentoSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubclasseEmpreendimento
        fields = "__all__"

class TipologiaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tipologia
        fields = "__all__"


class AtividadeSerializer(serializers.ModelSerializer):
    classe = SubclasseEmpreendimentoSerializer(read_only=True)
    tipologias = serializers.SerializerMethodField()
    grupo = GrupoSerializer(read_only=True)

    class Meta:
        model = Atividade
        fields = "__all__"

    def get_tipologias(self, obj):
        tipologias = Tipologia.objects.filter(atividades_tipologia__atividade=obj)
        return TipologiaSerializer(tipologias, many=True).data


class TipologiaAtividadeSerializer(serializers.ModelSerializer):
    tipologia = TipologiaSerializer(read_only=True)
    atividade = AtividadeSerializer(read_only=True)

    class Meta:
        model = TipologiaAtividade
        fields = "__all__"


class SubclasseEmpreendimentoSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubclasseEmpreendimento
        fields = ['id', 'nome']

class SimpleTipologiaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tipologia
        fields = ['id', 'nome']

class SimpleAtividadeSerializer(serializers.ModelSerializer):
    classe = SubclasseEmpreendimentoSerializer(read_only=True)
    
    class Meta:
        model = Atividade
        fields = ['id', 'nivel', 'unidade', 'ppg', 'porte', 'classe']

class CondicionanteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Condicionante
        fields = "__all__"

class TipologiaCondicionanteSerializer(serializers.ModelSerializer):
    condicionantes = CondicionanteSerializer(many=True, read_only=True, source='condicionantes_filtradas')

    class Meta:
        model = Tipologia
        fields = ['id', 'nome', 'condicionantes']

class GrupoCondicionanteSerializer(serializers.ModelSerializer):
    class Meta:
        model = GrupoCondicionante
        fields = "__all__"