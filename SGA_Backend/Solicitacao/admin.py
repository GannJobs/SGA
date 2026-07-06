from django.contrib import admin
from .models import (
    AnexosSolicitacao, Solicitacao, ContatoSolicitacao, PendenciasSolicitacao, SolicitacaoRelacionamentos, PagamentoTaxa,
    SolicitacaoEnquadramento, SolicitacaoMapeamento, RelatorioCondicionante, CondicionanteProcesso
)

admin.site.register(SolicitacaoEnquadramento)
admin.site.register(AnexosSolicitacao)
admin.site.register(Solicitacao)
admin.site.register(ContatoSolicitacao)
admin.site.register(PendenciasSolicitacao)
admin.site.register(SolicitacaoMapeamento)
admin.site.register(RelatorioCondicionante)
admin.site.register(CondicionanteProcesso)
admin.site.register(SolicitacaoRelacionamentos)
admin.site.register(PagamentoTaxa)
