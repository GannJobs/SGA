import os
import django
from django.db import transaction
from django.contrib.auth.models import User
from datetime import date

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'SGA.settings')
django.setup()

from Usuarios.models import Usuario, Contato
from Entidade.models import Entidade, EntidadeUsuario, Role

def criar_superusuarios_tecnicos():
    
    
    try:
        role_externo = Role.objects.get(id=1)
        role_interno = Role.objects.get(id=2)
    except Role.DoesNotExist:
        return
    
    entidades = Entidade.objects.all()
    if not entidades:
        return
    
    
    usuarios_criados = 0
    
    for entidade in entidades:
        nome_cidade = entidade.nome.replace("Prefeitura Municipal de ", "")
        
        nome_cidade_formatado = nome_cidade.lower().replace(' ', '').replace('-', '').replace("'", "")
        email = f"tecnico@{nome_cidade_formatado}.com"
        senha = f"Tecnico{nome_cidade_formatado.capitalize()}"
        
        
        if User.objects.filter(username=email).exists():
            continue
        
        try:
            with transaction.atomic():
                user = User.objects.create_user(
                    username=email,
                    email=email,
                    password=senha,
                    first_name="Técnico",
                    last_name=nome_cidade,
                    is_staff=True,
                    is_superuser=True
                )
                
                contato = Contato.objects.create(
                    telefone="0000000000",
                    celular="0000000000"
                )
                
                endereco = entidade.endereco
                
                usuario = Usuario.objects.create(
                    usuario_sistema=user,
                    contato=contato,
                    endereco=endereco,
                    interno=True,
                    cadastrado=True,
                    cpf="00000000000"
                )
                
                EntidadeUsuario.objects.create(
                    entidade=entidade,
                    usuario=usuario,
                    papel=role_interno
                )
                
                usuarios_criados += 1
                
        except Exception as e:
            continue
    
    
    if usuarios_criados > 0:
        for entidade in entidades:
            nome_cidade = entidade.nome.replace("Prefeitura Municipal de ", "")
            nome_cidade_formatado = nome_cidade.lower().replace(' ', '').replace('-', '').replace("'", "")
            email = f"tecnico@{nome_cidade_formatado}.com"
            senha = f"Tecnico{nome_cidade_formatado.capitalize()}"
            
            if User.objects.filter(username=email).exists():
                pass

def run():
    criar_superusuarios_tecnicos()

if __name__ == "__main__":
    criar_superusuarios_tecnicos()