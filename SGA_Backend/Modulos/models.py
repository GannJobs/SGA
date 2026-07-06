from django.db import models
from Entidade.models import Entidade
from Solicitacao.models import Solicitacao
from Auxiliares.models import Anexo, Checklist
from Usuarios.models import Usuario

class VistoriaTecnica(models.Model):
    tipo = models.IntegerField(choices=Solicitacao.choices)
    id_processo = models.IntegerField()
    autor = models.ForeignKey(Usuario, on_delete=models.SET_NULL, null=True)
    assinatura =  models.ForeignKey(Anexo, on_delete=models.SET_NULL, null=True, blank=True)
    checklist = models.ForeignKey(Checklist, on_delete=models.SET_NULL, null=True)
    checklist_preenchido = models.JSONField(null=True, blank=False)
    observacoes = models.TextField(null=True, blank=True)
    contato_relacionado = models.TextField(null=True, blank=True)
    data_vistoria = models.DateField(null=True, blank=True)

    def __str__(self):
        return f"Vistoria {self.id}"
    
class VistoriaAnexo(models.Model):
    vistoria = models.ForeignKey(VistoriaTecnica, on_delete=models.CASCADE)
    anexo = models.ForeignKey(Anexo, on_delete=models.CASCADE)

    def __str__(self):
        return f"Anexo {self.anexo.nome} para Vistoria {self.vistoria.id}"

class ParecerTecnico(models.Model):
    tipo = models.IntegerField(choices=Solicitacao.choices)
    id_processo = models.IntegerField()
    entidade = models.ForeignKey(Entidade, on_delete=models.CASCADE, null=True, blank=True)
    autor = models.ForeignKey(Usuario, on_delete=models.SET_NULL, null=True)
    assinatura = models.ForeignKey(Anexo, on_delete=models.SET_NULL, null=True, blank=True)
    fase_empreendimento = models.JSONField(default=list, blank=True)
    observacoes = models.TextField(null=True, blank=True)
    parecer_final = models.TextField(null=True, blank=True)
    data = models.DateField(auto_now=True)
    finalizado = models.BooleanField(default=False)

    def __str__(self):
        return f"Parecer {self.id}"
    
class ParecerCoautores(models.Model):
    parecer = models.ForeignKey(ParecerTecnico, on_delete=models.CASCADE)
    autor = models.ForeignKey(Usuario, on_delete=models.SET_NULL, null=True)

class ParecerAnexo(models.Model):
    parecer = models.ForeignKey(ParecerTecnico, on_delete=models.CASCADE)
    anexo = models.ForeignKey(Anexo, on_delete=models.CASCADE)

    def __str__(self):
        return f"Anexo {self.anexo.nome} para Parecer {self.parecer.id}"

class Decisao(models.Model):
    tipo = models.IntegerField(choices=Solicitacao.choices)
    id_processo = models.IntegerField()
    aprovado = models.BooleanField()
    data_decisao = models.DateField(auto_now=True)
    justificativa = models.TextField(null=True, blank=True)
    autor = models.ForeignKey(Usuario, on_delete=models.SET_NULL, null=True)