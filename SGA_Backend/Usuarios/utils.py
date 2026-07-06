from .models import Usuario
from Entidade.models import EntidadeUsuario


def UsuarioData(user):
    usuario = Usuario.objects.get(usuario_sistema=user)
    try:
        entUser = EntidadeUsuario.objects.get(usuario=usuario)
        role = entUser.papel.id
        entidade = entUser.entidade
    except EntidadeUsuario.DoesNotExist:
        role = 1
        entidade = None
    return {"usuario": usuario, "role": role, "entidade": entidade}


def papel_efetivo(user_data, entidade_recurso):
    if user_data['role'] != 2 or user_data['entidade'] is None:
        return 1

    if entidade_recurso and user_data['entidade'].id == entidade_recurso.id:
        return 2
    return 1