from django.db import models
from django.utils.html import mark_safe
from Usuarios.models import Usuario, Endereco
from Entidade.models import Entidade
from Auxiliares.models import Anexo, Atividade, Condicionante

class Solicitacao(models.Model):
    choices = [
        (0, "Soliticação"),
        (1, "Licenciamento Ambiental"),
    ]

    requerente = models.ForeignKey(Usuario, on_delete=models.CASCADE)
    entidade = models.ForeignKey(Entidade, on_delete=models.CASCADE)
    tipo = models.IntegerField(choices=choices, default=0)
    renovacao = models.BooleanField(default=False)
    descricao = models.TextField()
    avaliador = models.ForeignKey(Usuario, on_delete=models.SET_NULL, null=True, blank=True, related_name="avaliador")
    coordenadas = models.JSONField()
    endereco = models.ForeignKey(Endereco, on_delete=models.CASCADE)
    apa = models.BooleanField(default=False)
    
    status = models.CharField(max_length=50, default="Em Análise")

    taxa_ocupacao = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    area_ampliada = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    area_total = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    area_construida = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    area_sistema_tratamento = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    numero_lotes = models.IntegerField(null=True, blank=True)

    created_at = models.DateField(auto_now_add=True)
    updated_at = models.DateField(auto_now=True)

    def descricao_html(self):
        if self.descricao:
            return mark_safe(self.descricao)
        return ""
    
    def get_nome_tipo(self):
        return self.get_tipo_display()
    
class PagamentoTaxa(models.Model):
    solicitacao = models.ForeignKey(Solicitacao, on_delete=models.CASCADE)
    valor = models.DecimalField(max_digits=10, decimal_places=2)
    boleto = models.ForeignKey(Anexo, on_delete=models.CASCADE, related_name="boleto_pagamento", null=True, blank=True)
    nf = models.ForeignKey(Anexo, on_delete=models.CASCADE, related_name="nf_pagamento", null=True, blank=True)
    pago = models.BooleanField(default=False)
    data_pagamento = models.DateField(null=True, blank=True)

class CompensacaoAmbiental(models.Model):
    pagamento = models.ForeignKey(PagamentoTaxa, on_delete=models.CASCADE)
    valor = models.DecimalField(max_digits=10, decimal_places=2)
    descritivo = models.TextField()
    aprovado = models.BooleanField(null=True, blank=True)
    justificativa = models.TextField(null=True, blank=True)

class SolicitacaoRelacionamentos(models.Model):
    nova = models.ForeignKey(Solicitacao, on_delete=models.CASCADE, related_name="solicitacao_nova")
    antiga = models.ForeignKey(Solicitacao, on_delete=models.CASCADE, related_name="solicitacao_antiga")

class SolicitacaoMapeamento(models.Model):
    solicitacao = models.ForeignKey(Solicitacao, on_delete=models.CASCADE)
    anexo = models.ForeignKey(Anexo, on_delete=models.CASCADE)

class SolicitacaoEnquadramento(models.Model):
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
    solicitacao = models.ForeignKey(Solicitacao, on_delete=models.CASCADE)
    atividade = models.ForeignKey(Atividade, on_delete=models.CASCADE)
    classe = models.CharField(max_length=2)
    porte = models.TextField()
    quantidade = models.FloatField()

    def get_tipo_nome(self):
        return self.get_tipo_display()

class AnexosSolicitacao(models.Model):
    solicitacao = models.ForeignKey(Solicitacao, on_delete=models.CASCADE)
    anexo = models.ForeignKey(Anexo, on_delete=models.CASCADE)
    item = models.TextField()
    apensado = models.BooleanField(default=False)

    def __str__(self):
        return f"Anexo {self.anexo.nome}"

class ContatoSolicitacao(models.Model):
    choices = [
        (0, "Entidade"),
        (1, "Requerente"),
        (2, "Procurador"),
        (3, "Responsável Técnico"),
        (4, "Técnico do Consórcio"),
    ]

    solicitacao = models.ForeignKey(Solicitacao, on_delete=models.CASCADE, related_name="contatos")
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE, null=True, blank=True)
    entidade = models.ForeignKey(Entidade, on_delete=models.SET_NULL, null=True, blank=True)
    tipo = models.IntegerField(choices=choices, default=0)

class PendenciasSolicitacao(models.Model):
    choices = [
        (1, "Pendente"),
        (2, "Aguardando análise"),
        (3, "Finalizado"),
        (4, "Indeferiu o processo")
    ]

    solicitacao = models.ForeignKey(Solicitacao, on_delete=models.CASCADE)
    item = models.TextField()
    anexo = models.ForeignKey(Anexo, on_delete=models.CASCADE, null=True, blank=True)
    justificativa = models.TextField(null=True, blank=True)
    data_limite = models.DateField(null=True, blank=True)
    data_criacao = models.DateField(auto_now=True)
    data_entrega = models.DateField(null=True, blank=True)
    autor = models.ForeignKey(Usuario, on_delete=models.SET_NULL, null=True, blank=True)
    avaliador = models.ForeignKey(
        Usuario, 
        on_delete=models.SET_NULL, 
        null=True, blank=True, 
        related_name="avaliador_pendencia")
    retorno = models.TextField(null=True, blank=True)
    status = models.IntegerField(choices=choices, default=1)
    tipo = models.IntegerField(choices=Solicitacao.choices, default=0)

    def __str__(self):
        return f"Pendência {self.id} para {self.solicitacao.id}"
    
    def get_nome_tipo(self):
        return self.get_tipo_display()

    def get_nome_status(self):
        return self.get_status_display()
    
class CondicionanteProcesso(models.Model):
    choices = [
        (1, "Licenciamento Ambiental")
    ]

    tipo = models.IntegerField(choices=choices)
    codigo = models.IntegerField()
    condicionante = models.ForeignKey(Condicionante, on_delete=models.CASCADE)
    prazo = models.IntegerField(null=True, blank=True)
    prazo_limite = models.DateField(null=True, blank=True)
    vigente = models.BooleanField(default=False)

    def __str__(self):
        return f"Condicionante {self.condicionante.id} para {self.codigo} do tipo {self.tipo}"
    
class RelatorioCondicionante(models.Model):
    opcoes = [
        (1, "Aguardando Avaliação"),
        (2, "Relatório Aprovado"),
        (3, "Relatório Reprovado")
    ]

    created_at = models.DateField(auto_now_add=True)
    updated_at = models.DateField(auto_now=True)

    codigo = models.ForeignKey(CondicionanteProcesso, on_delete=models.CASCADE)
    titulo = models.CharField(max_length=200)
    descricao = models.TextField()
    anexo = models.ForeignKey(Anexo, on_delete=models.CASCADE, null=True, blank=True)
    status = models.IntegerField(choices=opcoes, default=1)
    justificativa = models.TextField(null=True, blank=True)
    avaliador = models.ForeignKey(Usuario, on_delete=models.SET_NULL, null=True, blank=True)
    vencimento = models.DateField(null=True, blank=True)

class DilacaoRelatorioCondicionante(models.Model):
    dias = models.IntegerField()
    relatorio = models.OneToOneField(CondicionanteProcesso, on_delete=models.CASCADE)
    aprovado = models.BooleanField(null=True, blank=True)
    retorno_tecnico = models.TextField(null=True, blank=True)
    justificativa = models.TextField()