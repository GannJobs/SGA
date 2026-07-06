from django.db import models
from Usuarios.models import Usuario
from Licenciamento.models import Solicitacao
from Entidade.models import Entidade

class Logs(models.Model):
    estagios = [
        (1, "Solicitacao"),
        (2, "Processo"),
        (3, "Fiscalizacao"),
        (4, "Modulo")
    ]

    acoes = [
        (1, "Criação"),
        (2, "Edição"),
        (3, "Deleção"),
        (4, "Adição"),
        (5, "Retorno"),
        (6, "Resposta"),
        (7, "Finalização"),
        (8, "Outro"),
    ]

    id = models.AutoField(primary_key=True)
    created_at = models.DateField(auto_now_add=True)

    solicitacao = models.ForeignKey(Solicitacao, on_delete=models.CASCADE)
    tecnico = models.ForeignKey(Usuario, on_delete=models.CASCADE, related_name='tecnico', null=True, blank=True)
    requerente = models.ForeignKey(Usuario, on_delete=models.CASCADE, related_name='requerente', null=True, blank=True)
    procurador = models.ForeignKey(Usuario, on_delete=models.CASCADE, related_name='procurador', null=True, blank=True)

    estagio = models.IntegerField(choices=estagios)
    descricao = models.TextField()
    acao = models.IntegerField(choices=estagios)

    def __str__(self):
        return f"{self.estagio} - {self.acao} :{self.descricao}"
    
class NotificacoesLogs(models.Model):
    id = models.AutoField(primary_key=True)
    created_at = models.DateField(auto_now_add=True)

    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE, null=True, blank=True)
    entidade = models.ForeignKey(Entidade, on_delete=models.CASCADE, null=True, blank=True)
    visto = models.BooleanField(default=False)
    visto_usuario = models.BooleanField(default=False)
    descricao = models.TextField()

    def __str__(self):
        return f"Notificação :{self.descricao}"