from django.db import models
from Usuarios.models import Endereco, Usuario
from Auxiliares.models import Anexo
class Entidade(models.Model):
    id = models.AutoField(primary_key=True)
    nome = models.CharField(max_length=100)
    descricao = models.TextField(null=True, blank=True)
    cnpj = models.CharField(max_length=14, null=True, blank=True)
    endereco = models.ForeignKey(Endereco, on_delete=models.CASCADE)
    legislacao = models.TextField(null=True, blank=True)
    secretaria_nome = models.CharField(max_length=100, null=True, blank=True)
    secreatria_sigla = models.CharField(max_length=20, null=True, blank=True)
    nome_secretario = models.CharField(max_length=100, null=True, blank=True)
    assinatura_secretario = models.ForeignKey(Anexo, on_delete=models.SET_NULL, null=True, blank=True, related_name="assinatura_secretario")
    logo = models.ForeignKey(Anexo, on_delete=models.SET_NULL, null=True, blank=True, related_name="logo_entidade")
    imagem = models.ForeignKey(Anexo, on_delete=models.SET_NULL, null=True, blank=True, related_name="imagem_entidade")
    prazos = models.JSONField(null=True, blank=True)
    taxas = models.JSONField(null=True, blank=True)
    nivel = models.CharField(max_length=20, default='C5')
    pagamento_automatico = models.BooleanField(default=False)
    compensacao_ambiental = models.BooleanField(default=False)

    client_id_s3 = models.CharField(max_length=100, null=True, blank=True)

    def __str__(self):
        return self.nome
    
class DocumentacaoEntidade(models.Model):
    choices = [
        (1, "Licenciamento Ambiental"),
    ]
        
    id = models.AutoField(primary_key=True)
    tipo = models.IntegerField(choices=choices)
    entidade = models.ForeignKey(Entidade, on_delete=models.CASCADE)
    documentos = models.JSONField()

    def __str__(self):
        return f"Documento {self.id} da Entidade {self.entidade.nome}"
    
class Role(models.Model):
    id = models.AutoField(primary_key=True)
    nome = models.CharField(max_length=50)
    descricao = models.TextField(null=True, blank=True)

    def __str__(self):
        return self.nome
    
class EntidadeUsuario(models.Model):
    id = models.AutoField(primary_key=True)
    entidade = models.ForeignKey(Entidade, on_delete=models.CASCADE)
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE)
    papel = models.ForeignKey(Role, on_delete=models.CASCADE)

    def __str__(self):
        return f"{self.usuario} - {self.entidade} ({self.papel})"