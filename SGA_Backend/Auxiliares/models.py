from django.db import models
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response

class PaginacaoPersonalizada(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'quantidade_por_pagina'
    max_page_size = 100

    def get_paginated_response(self, data):
        return Response({
            'pagina': self.page.number,
            'total_pagina': self.page.paginator.num_pages,
            'quantidade_por_pagina': self.page.paginator.per_page,
            'total_objetos': self.page.paginator.count,
            'objetos': data
        })

class Anexo(models.Model):
    id = models.AutoField(primary_key=True)
    nome = models.TextField()
    local_storage = models.TextField(null=True, blank=True)
    reference_id = models.TextField(null=True, blank=True)

    def __str__(self):
        return self.nome
    
class Checklist(models.Model):
    id = models.AutoField(primary_key=True)
    checklist = models.JSONField()
    descricao = models.TextField()
    nome = models.TextField()
    entidade = models.ForeignKey('Entidade.Entidade', on_delete=models.CASCADE)

    def __str__(self):
        return self.descricao

class Divisao(models.Model):
    codigo = models.CharField(max_length=5)
    nome = models.TextField()

    def __str__(self):
        return f"{self.id} - {self.nome}"
    
class Grupo(models.Model):
    codigo = models.CharField(max_length=5)
    nome = models.TextField()
    Divisao = models.ForeignKey(Divisao, on_delete=models.CASCADE)

    def __str__(self):
        return f"{self.id} - {self.nome}"
    
class SubclasseEmpreendimento(models.Model):
    codigo = models.CharField(max_length=15)
    nome = models.TextField()

    def __str__(self):
        return f"{self.id} - {self.nome}"

class Tipologia(models.Model):
    id = models.AutoField(primary_key=True)
    nome = models.TextField()
    
    def __str__(self):
        return self.nome
    
class GrupoCondicionante(models.Model):
    id = models.AutoField(primary_key=True)
    nome = models.TextField()
    entidade = models.ForeignKey('Entidade.Entidade', on_delete=models.CASCADE, null=True, blank=True)
    
    def __str__(self):
        return self.nome
    
class Condicionante(models.Model):
    tipologia = models.ForeignKey(Tipologia, on_delete=models.SET_NULL, null=True, blank=True)
    grupo = models.ForeignKey(GrupoCondicionante, on_delete=models.SET_NULL, null=True, blank=True)
    titulo = models.CharField(max_length=200)
    descricao = models.TextField()
    entidade = models.ForeignKey('Entidade.Entidade', on_delete=models.CASCADE, null=True, blank=True)

    def __str__(self):
        return f"Condicionante {self.id}"

class Atividade(models.Model):
    codigo = models.CharField(max_length=20)
    classe = models.ForeignKey(SubclasseEmpreendimento, on_delete=models.CASCADE, related_name="atividades", null=True, blank=True)
    grupo = models.ForeignKey(Grupo, on_delete=models.CASCADE, related_name="atividades", null=True, blank=True)
    unidade = models.CharField(max_length=200)
    porte = models.JSONField()
    ppg = models.CharField(max_length=1)
    nivel = models.TextField()
    entidade = models.ForeignKey('Entidade.Entidade', on_delete=models.CASCADE, null=True, blank=True)

    def __str__(self):
        return f"{self.id}"
    
class TipologiaAtividade(models.Model):
    tipologia = models.ForeignKey(Tipologia, on_delete=models.CASCADE, related_name="atividades_tipologia")
    atividade = models.ForeignKey(Atividade, on_delete=models.CASCADE, related_name="tipologias_atividade")

    def __str__(self):
        return f"Tipologia {self.tipologia.nome} - Atividade {self.atividade.id}"