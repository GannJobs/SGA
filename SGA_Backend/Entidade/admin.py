from django.contrib import admin
from .models import Entidade, DocumentacaoEntidade, Role, EntidadeUsuario
admin.site.register(Entidade)
admin.site.register(DocumentacaoEntidade)
admin.site.register(Role)
admin.site.register(EntidadeUsuario)