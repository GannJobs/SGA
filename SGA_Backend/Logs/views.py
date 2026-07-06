from rest_framework import viewsets, status
from rest_framework.decorators import action
from django.db.models import Prefetch
from rest_framework.response import Response
from Entidade.models import EntidadeUsuario, Entidade
from Usuarios.utils import UsuarioData
from Solicitacao.models import Solicitacao
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.authentication import JWTAuthentication
from .models import NotificacoesLogs, Logs
from .serializer import NotificacoesLogsSerializer, LogsSerializer


class NotificacoesViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAuthenticated,)
    authentication_classes = (JWTAuthentication,)
    queryset = NotificacoesLogs.objects.all()
    serializer_class = NotificacoesLogsSerializer

    def list(self, request):
        usuario = UsuarioData(request.user)
        if usuario['role'] == 2:
            notificacoes = self.get_queryset().filter(entidade=usuario['entidade']).order_by('-created_at')
            nao_lidas = notificacoes.filter(visto=False).count()
        else:
            notificacoes = self.get_queryset().filter(usuario=usuario['usuario']).order_by('-created_at')
            nao_lidas = notificacoes.filter(visto_usuario=False).count()
        serial = self.get_serializer(notificacoes, many=True)
        return Response({'notificacoes': serial.data, 'nao_lidas': nao_lidas}, status=status.HTTP_200_OK)
    
    def retrieve(self, request, pk=None):
        usuario = UsuarioData(request.user)
        notificacao = self.get_object()
        
        if usuario['role'] == 2:
            if notificacao.entidade != usuario['entidade']:
                return Response({'msg': 'Notificação não encontrada'}, status=status.HTTP_404_NOT_FOUND)
            notificacao.visto = True
        else:
            if notificacao.usuario != usuario['usuario']:
                return Response({'msg': 'Notificação não encontrada'}, status=status.HTTP_404_NOT_FOUND)
            notificacao.visto_usuario = True
        
        notificacao.save()
        serial = self.get_serializer(notificacao)
        return Response(serial.data, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['get'])
    def vizualizar_notificacoes(self, request):
        usuario = UsuarioData(request.user)
        if usuario['role'] == 2:
            notificacoes = self.get_queryset().filter(entidade=usuario['entidade'])
            notificacoes.update(visto=True)
        else:
            notificacoes = self.get_queryset().filter(usuario=usuario['usuario'])
            notificacoes.update(visto_usuario=True)
        return Response({'msg': 'Notificações visualizadas com sucesso'}, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['get'])
    def vizualizar_logs(self, request):
        id = request.query_params.get('id')
        soliciacao = Solicitacao.objects.get(id=id)
        logs = Logs.objects.filter(solicitacao=soliciacao).order_by('-id')
        serial = LogsSerializer(logs, many=True)
        return Response({'logs': serial.data}, status=status.HTTP_200_OK)
    
    