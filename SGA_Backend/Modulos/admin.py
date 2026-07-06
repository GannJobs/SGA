from django.contrib import admin
from .models import (
    VistoriaTecnica, ParecerTecnico, Decisao, VistoriaAnexo, ParecerAnexo
)

admin.site.register(VistoriaTecnica)
admin.site.register(ParecerTecnico)
admin.site.register(Decisao)
admin.site.register(VistoriaAnexo)
admin.site.register(ParecerAnexo)