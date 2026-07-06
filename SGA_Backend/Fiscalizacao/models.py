from django.db import models
from Usuarios.models import Usuario, Endereco
from Entidade.models import Entidade
from Licenciamento.models import Solicitacao
from Auxiliares.models import Anexo, Condicionante
from Solicitacao.models import Solicitacao

class Fiscalizacao(models.Model):
    data_inicio = models.DateField()
    data_fim = models.DateField(null=True, blank=True)
    entidade = models.ForeignKey(Entidade, on_delete=models.CASCADE)
    responsavel = models.ForeignKey(Usuario, on_delete=models.CASCADE, related_name="fiscalizador", null=True, blank=True)
    fiscalizado = models.ForeignKey(Usuario, on_delete=models.CASCADE, related_name="fiscalizado", null=True, blank=True)
    endereco = models.ForeignKey(Endereco, on_delete=models.CASCADE, null=True, blank=True)
    coordenadas = models.JSONField()
    justificativa = models.TextField()
    status = models.CharField(max_length=20, default='Em Andamento')
    condicionante = models.ForeignKey(Condicionante, on_delete=models.CASCADE, blank=True, null=True)
    solicitacao = models.ForeignKey(Solicitacao, on_delete=models.CASCADE, blank=True, null=True)
    created_at = models.DateField(auto_now_add=True)
    updated_at = models.DateField(auto_now=True)

    client_uuid = models.UUIDField(null=True, blank=True, unique=True, db_index=True)

    def __str__(self):
        return f"Fiscalização {self.id} - {self.entidade.nome}"
    
class ContatoFiscalizacao(models.Model):
    fiscalizacao = models.ForeignKey(Fiscalizacao, on_delete=models.CASCADE)
    entidade = models.ForeignKey(Entidade, on_delete=models.CASCADE)
    created_at = models.DateField(auto_now_add=True)
    updated_at = models.DateField(auto_now=True)
    
class FiscalizacaoAnexo(models.Model):
    fiscalizacao = models.ForeignKey(Fiscalizacao, on_delete=models.CASCADE)
    anexo = models.ForeignKey(Anexo, on_delete=models.CASCADE)
    item = models.CharField(max_length=100)
    
class CadernoCampo(models.Model):
    fiscalizacao = models.ForeignKey(Fiscalizacao, on_delete=models.CASCADE)
    tecnico = models.ForeignKey(Usuario, on_delete=models.CASCADE)
    anotacao = models.TextField()
    created_at = models.DateField(auto_now_add=True)
    updated_at = models.DateField(auto_now=True)

class TermoNotificacaoCampo(models.Model):
    fiscalizacao = models.ForeignKey(Fiscalizacao, on_delete=models.CASCADE)
    tecnico = models.ForeignKey(Usuario, on_delete=models.CASCADE)
    data_emissao = models.DateTimeField()
    prazo_correcao = models.DateField()
    descricao_irregularidades = models.TextField()
    artigos_infraccionados = models.TextField(blank=True, null=True)
    corrigido = models.BooleanField(null=True, blank=True)
    created_at = models.DateField(auto_now_add=True)
    updated_at = models.DateField(auto_now=True)
    
    def __str__(self):
        return f"Notificação - Fiscalização {self.fiscalizacao.id}"

class TermoAdvertenciaCampo(models.Model):
    fiscalizacao = models.ForeignKey(Fiscalizacao, on_delete=models.CASCADE)
    tecnico = models.ForeignKey(Usuario, on_delete=models.CASCADE)
    data_emissao = models.DateTimeField()
    fundamentacao_legal = models.TextField()
    prazo_correcao = models.DateField()
    corrigido = models.BooleanField(null=True, blank=True)
    created_at = models.DateField(auto_now_add=True)
    updated_at = models.DateField(auto_now=True)
    
    def __str__(self):
        return f"Advertência - Fiscalização {self.fiscalizacao.id}"

class AutoInfracaoCampo(models.Model):
    fiscalizacao = models.ForeignKey(Fiscalizacao, on_delete=models.CASCADE)
    tecnico = models.ForeignKey(Usuario, on_delete=models.CASCADE)
    data_lavratura = models.DateTimeField()
    artigos_infraccionados = models.TextField()
    descricao_fatos = models.TextField()
    valor_multa_base = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    corrigido = models.BooleanField(null=True, blank=True)
    created_at = models.DateField(auto_now_add=True)
    updated_at = models.DateField(auto_now=True)
    
    def __str__(self):
        return f"Auto Infração {self.id} - R$ {self.valor_multa_base}"

class AutoInterdicaoEmbargo(models.Model):
    fiscalizacao = models.ForeignKey(Fiscalizacao, on_delete=models.CASCADE)
    tecnico = models.ForeignKey(Usuario, on_delete=models.CASCADE)
    data_interdicao = models.DateTimeField()
    escopo_interdicao = models.TextField()
    prazo_regularizacao = models.DateField()
    medidas_necessarias = models.TextField()
    corrigido = models.BooleanField(null=True, blank=True)
    created_at = models.DateField(auto_now_add=True)
    updated_at = models.DateField(auto_now=True)
    
    def __str__(self):
        return f"Interdição - Fiscalização {self.fiscalizacao.id}"

class TermoApreensao(models.Model):
    fiscalizacao = models.ForeignKey(Fiscalizacao, on_delete=models.CASCADE)
    tecnico = models.ForeignKey(Usuario, on_delete=models.CASCADE)
    data_apreensao = models.DateTimeField()
    itens_apreendidos = models.JSONField()
    local_guarda = models.TextField()
    condicoes_devolucao = models.TextField(blank=True, null=True)
    realizado = models.BooleanField(default=False)
    created_at = models.DateField(auto_now_add=True)
    updated_at = models.DateField(auto_now=True)
    
    def __str__(self):
        return f"Apreensão - Fiscalização {self.fiscalizacao.id}"

class Multa(models.Model):
    STATUS_CHOICES = [
        ('PENDENTE', 'Pendente'),
        ('CONTESTADA', 'Contestada'),
        ('CANCELADA', 'Cancelada'),
        ('FINALIZADA', 'Finalizada'),
        ('VENCIDA', 'Vencida')
    ]

    entidade = models.ForeignKey(Entidade, on_delete=models.CASCADE, null=True, blank=True)
    fiscalizacao = models.ForeignKey(Fiscalizacao, on_delete=models.CASCADE)
    tecnico = models.ForeignKey(Usuario, on_delete=models.CASCADE)
    auto_infracao = models.ForeignKey(AutoInfracaoCampo, on_delete=models.CASCADE, null=True, blank=True)
    valor = models.DecimalField(max_digits=20, decimal_places=2)
    data_cobranca = models.DateField(blank=True, null=True)
    data_vencimento = models.DateField(blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Pendente')
    fundamentacao_legal = models.TextField()
    created_at = models.DateField(auto_now_add=True)
    updated_at = models.DateField(auto_now=True)
    
    def __str__(self):
        return f"Multa R$ {self.valor} - {self.fiscalizacao}"
    
class PagamentoMulta(models.Model):
    multa = models.ForeignKey(Multa, on_delete=models.CASCADE)
    valor = models.DecimalField(max_digits=10, decimal_places=2)
    boleto = models.ForeignKey(Anexo, on_delete=models.CASCADE, related_name="boleto_pagamento_multa", null=True, blank=True)
    nf = models.ForeignKey(Anexo, on_delete=models.CASCADE, related_name="nf_pagamento_multa", null=True, blank=True)
    pago = models.BooleanField(default=False)
    data_pagamento = models.DateField(null=True, blank=True)
    
class ContestacaoMulta(models.Model):
    fiscalizacao = models.ForeignKey(Fiscalizacao, on_delete=models.CASCADE)
    multa = models.ForeignKey(Multa, on_delete=models.CASCADE)
    data_contestacao = models.DateField(auto_now_add=True)
    justificativa = models.TextField()
    documento_justificativa = models.ForeignKey(Anexo, on_delete=models.CASCADE, related_name='documento_justificativa', null=True, blank=True)
    retorno = models.TextField(null=True, blank=True)
    documento_retorno = models.ForeignKey(Anexo, on_delete=models.CASCADE, related_name='documento_retorno', null=True, blank=True)
    status = models.CharField(max_length=20, choices=[('PENDENTE', 'Pendente'), ('APROVADA', 'Aprovada'), ('REJEITADA', 'Rejeitada')], default='PENDENTE')
    resposta = models.BooleanField(null=True, blank=True)
    created_at = models.DateField(auto_now_add=True)
    updated_at = models.DateField(auto_now=True)
    
    def __str__(self):
        return f"Contestação Multa {self.multa.id} - {self.status}"
    
class ParecerJuridico(models.Model):
    fiscalizacao = models.ForeignKey(Fiscalizacao, on_delete=models.CASCADE)
    data_parecer = models.DateField()
    anexo = models.ForeignKey(Anexo, on_delete=models.CASCADE, null=True, blank=True)
    advogado_responsavel = models.TextField()
    created_at = models.DateField(auto_now_add=True)
    updated_at = models.DateField(auto_now=True)
    
    def __str__(self):
        return f"Parecer Jurídico - Fiscalização {self.fiscalizacao.id}"