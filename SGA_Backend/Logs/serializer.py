from rest_framework import serializers
from .models import (
    NotificacoesLogs, Logs
)
from Usuarios.serializer import UsuarioSimpleSerializer

class NotificacoesLogsSerializer(serializers.ModelSerializer):
    created_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])

    class Meta:
        model = NotificacoesLogs
        fields = "__all__"

class LogsSerializer(serializers.ModelSerializer):
    created_at = serializers.DateField(format="%d/%m/%Y", input_formats=['%d/%m/%Y', 'iso-8601'])
    requerente = UsuarioSimpleSerializer()
    procurador = UsuarioSimpleSerializer()
    tecnico = UsuarioSimpleSerializer()
    
    class Meta:
        model = Logs
        fields = "__all__"