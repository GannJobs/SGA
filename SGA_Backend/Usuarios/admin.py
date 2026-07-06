from django.contrib import admin
from .models import Usuario, Endereco, Contato, Estado, Cidade
admin.site.register(Usuario)
admin.site.register(Endereco)
admin.site.register(Contato)
admin.site.register(Estado)
admin.site.register(Cidade)
