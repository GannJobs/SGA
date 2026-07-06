from django.db import models
from Usuarios.models import Usuario
from Entidade.models import Entidade
from Solicitacao.models import Solicitacao
from Auxiliares.models import Anexo, Atividade

class LicenciamentoAmbiental(models.Model):
    numero_ato = models.IntegerField(null=True, blank=True)
    
    tipos = [
        (1, "Licença Prévia (LP)"),
        (2, "Licença de Instalação (LI)"),
        (3, "Licença de Operação (LO)"),
        (4, "Licença Simplificada (LS)"),
        (5, "Licença de Operação Corretiva (LOC)"),
        (6, "Licença Ambiental de Recuperação (LAR)"),
        (7, "Licença de Instalação e Operação (LIO)"),
        (8, "Licença Ambiental Unificada (LAU)"),
        (9, "Licença Ambiental de Regularização (LR)"),
        (10, "Licença Ambiental de Alteração (LAA)"),
    ]

    tipo = models.IntegerField(choices=tipos)
    codigo_interno = models.AutoField(primary_key=True)
    solicitacao = models.ForeignKey(Solicitacao, on_delete=models.CASCADE, related_name="licenciamento")
    requerente = models.ForeignKey(Usuario, on_delete=models.CASCADE, related_name="requerente_licenciamento")
    entidade = models.ForeignKey(Entidade, on_delete=models.CASCADE)
    atividade = models.ForeignKey(Atividade, on_delete=models.CASCADE, null=True, blank=True)
    descricao_detalhada = models.TextField(null=True, blank=True)
    vencimento = models.DateField(null=True, blank=True)
    data_prazo = models.DateField(null=True, blank=True)
    avaliador = models.ForeignKey(Usuario, on_delete=models.SET_NULL, null=True, blank=True, related_name="avaliador_licenciamento")
    assinatura = models.ForeignKey(Anexo, on_delete=models.SET_NULL, null=True, blank=True, related_name="assinatura_licenciamento")
    assinatura_entidade = models.ForeignKey(Anexo, on_delete=models.SET_NULL, null=True, blank=True, related_name="assinatura_entidade_licenciamento")
    created_at = models.DateField(auto_now_add=True)
    updated_at = models.DateField(auto_now=True)
    porte = models.TextField()
    quantidade = models.IntegerField()
    classe = models.CharField(max_length=2, null=True, blank=True)
    status = models.CharField(max_length=50, default="Em Análise")

    def __str__(self):
        return f"Licenciamento {self.codigo_interno} - Classe: {self.classe}"
    
    def get_nome_tipo(self):
        return self.get_tipo_display()