from rest_framework import serializers
from Entidade.serializer import EntidadeSerializer
from Usuarios.serializer import UsuarioSerializer
from .models import (
    VistoriaTecnica, ParecerTecnico, Decisao, VistoriaAnexo, ParecerAnexo, ParecerCoautores
)
from Auxiliares.serializer import AnexoSerializer, ChecklistSerializer
from .utils import get_processo_serializado


class ProcessoField(serializers.Field):
    def to_representation(self, obj):
        _, data = get_processo_serializado(obj.tipo, obj.id_processo)
        return data

    def get_attribute(self, instance):
        return instance


class VistoriaAnexoSerializer(serializers.ModelSerializer):
    anexo_detail = AnexoSerializer(source='anexo', read_only=True)

    class Meta:
        model = VistoriaAnexo
        fields = "__all__"


class VistoriaTecnicaSerializer(serializers.ModelSerializer):
    autor_nome = serializers.SerializerMethodField()
    anexos     = serializers.SerializerMethodField()
    checklist  = ChecklistSerializer()
    processo   = ProcessoField(read_only=True)
    data_vistoria = serializers.DateField(
        format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601']
    )

    class Meta:
        model = VistoriaTecnica
        fields = [
            'id',
            'tipo',
            'id_processo',
            'processo',
            'autor',
            'autor_nome',
            'checklist',
            'checklist_preenchido',
            'observacoes',
            'contato_relacionado',
            'data_vistoria',
            'anexos',
        ]

    def get_autor_nome(self, obj):
        if obj.autor:
            return (
                f"{obj.autor.usuario_sistema.first_name} "
                f"{obj.autor.usuario_sistema.last_name}"
            )
        return "Autor não informado"

    def get_anexos(self, obj):
        anexos = VistoriaAnexo.objects.filter(vistoria=obj)
        return VistoriaAnexoSerializer(anexos, many=True).data


class ParecerCoautoresSerializer(serializers.ModelSerializer):
    autor      = UsuarioSerializer(read_only=True)
    assinatura = serializers.SerializerMethodField()

    class Meta:
        model = ParecerCoautores
        fields = ['id', 'autor', 'assinatura']

    def get_assinatura(self, obj):
        if obj.autor and obj.autor.assinatura:
            return AnexoSerializer(obj.autor.assinatura).data
        return None
    
class ParecerTecnicoSerializer(serializers.ModelSerializer):
    processo   = ProcessoField(read_only=True)
    autor      = UsuarioSerializer(read_only=True)
    entidade   = EntidadeSerializer(read_only=True)
    data       = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    assinatura = AnexoSerializer()
    coautores  = serializers.SerializerMethodField()

    def get_coautores(self, obj):
        coautores = ParecerCoautores.objects.filter(parecer=obj)
        return ParecerCoautoresSerializer(coautores, many=True).data

    class Meta:
        model = ParecerTecnico
        fields = [
            'id',
            'tipo',
            'id_processo',
            'processo',
            'entidade',
            'autor',
            'assinatura',
            'fase_empreendimento',
            'observacoes',
            'parecer_final',
            'data',
            'coautores',
            'finalizado'
        ]


class ParecerAnexoSerializer(serializers.ModelSerializer):
    class Meta:
        model = ParecerAnexo
        fields = "__all__"


class DecisaoSerializer(serializers.ModelSerializer):
    data_decisao = serializers.DateField(
        format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601']
    )

    class Meta:
        model = Decisao
        fields = "__all__"