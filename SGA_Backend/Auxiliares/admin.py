from django.contrib import admin
from .models import (
    Anexo, Checklist, Divisao, SubclasseEmpreendimento,
    Tipologia, Atividade, TipologiaAtividade,
    Condicionante, Grupo, GrupoCondicionante
)

admin.site.register(Anexo)
admin.site.register(Checklist)
admin.site.register(Divisao)
admin.site.register(SubclasseEmpreendimento)
admin.site.register(Tipologia)
admin.site.register(Atividade)
admin.site.register(TipologiaAtividade)
admin.site.register(Condicionante)
admin.site.register(Grupo)
admin.site.register(GrupoCondicionante)