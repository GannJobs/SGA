from django.db import models
from django.contrib.auth.models import User
import re
from Auxiliares.models import Anexo
    
class Contato(models.Model):
    id = models.AutoField(primary_key=True)
    telefone = models.CharField(max_length=18, null=True, blank=True)
    celular = models.CharField(max_length=18, null=True, blank=True)

    def save(self, *args, **kwargs):
        if self.telefone:
            self.telefone = re.sub(r'\D', '', self.telefone)
        if self.celular:
            self.celular = re.sub(r'\D', '', self.celular)
        super().save(*args, **kwargs)

class Estado(models.Model):
    id = models.AutoField(primary_key=True)
    nome = models.CharField(max_length=20)

    def __str__(self):
        return f"{self.nome}"

class Cidade(models.Model):
    id = models.AutoField(primary_key=True)
    nome = models.CharField(max_length=200)
    estado = models.ForeignKey(Estado, on_delete=models.CASCADE)
    
    def __str__(self):
        return f"{self.nome}"

class Endereco(models.Model):
    is_deleted = models.BooleanField(default=False)
    
    id = models.AutoField(primary_key=True)
    logradouro = models.CharField(max_length=100, null=True, blank=True)
    bairro = models.CharField(max_length=100, null=True, blank=True)
    numero = models.CharField(max_length=10, null=True, blank=True)
    cep = models.CharField(max_length=9, null=True, blank=True)
    complemento = models.CharField(max_length=100, null=True, blank=True)
    estado_str = models.CharField(max_length=100, null=True, blank=True)
    cidade_str = models.CharField(max_length=100, null=True, blank=True)
    estado = models.ForeignKey(Estado, on_delete=models.CASCADE, null=True, blank=True)
    cidade = models.ForeignKey(Cidade, on_delete=models.CASCADE, null=True, blank=True)

    def __str__(self):
        return f"{self.logradouro}, {self.numero}, {self.bairro}, {self.cidade}, {self.estado}"

class Usuario(models.Model):
    is_deleted = models.BooleanField(default=False)
    interno = models.BooleanField(default=False)
    assinatura = models.ForeignKey(Anexo, on_delete=models.SET_NULL, null=True, blank=True, related_name="assinatura_usuario")
    
    cadastrado = models.BooleanField(default=False)
    usuario_sistema = models.OneToOneField(User, on_delete=models.CASCADE, null=True, blank=True)
    contato = models.OneToOneField(Contato, on_delete=models.CASCADE, null=True, blank=True)
    endereco = models.ForeignKey(Endereco, on_delete=models.CASCADE, null=True, blank=True)
    cpf = models.CharField(max_length=11, null=True, blank=True)
    data_nascimento = models.DateField(null=True, blank=True)

    cnpj = models.CharField(max_length=14, null=True, blank=True)
    nome_fantasia = models.CharField(max_length=100, null=True, blank=True)
    tipo = models.IntegerField(choices=[(1, 'Matriz'), (2, 'Filial')], null=True, blank=True)
    comprovante_inscricao_estadual = models.ForeignKey(Anexo, on_delete=models.SET_NULL, null=True, blank=True, related_name="comprovante_inscricao_estadual_usuario")

    def __str__(self):
        if self.usuario_sistema and self.usuario_sistema.first_name:
            return self.usuario_sistema.first_name
        elif self.nome_fantasia:
            return self.nome_fantasia
        elif self.cpf:
            return self.cpf
        elif self.cnpj:
            return self.cnpj
        else:
            return f"Usuário {self.id}"