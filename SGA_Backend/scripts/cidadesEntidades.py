import os
import django
from django.db import transaction

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'SGA.settings')
django.setup()

try:
    from Entidade.models import Entidade, Role
    from Usuarios.models import Estado, Cidade, Endereco
except ImportError:
    exit(1)


DADOS_ROLES = [
    {"id": 1, "nome": "Externo", "descricao": "Usuário externo (Requerente/Empreendedor)"},
    {"id": 2, "nome": "Interno", "descricao": "Usuário interno (Técnico/Administrador)"},
]

PRAZOS_PADRAO = [
    {"nome": "Licenciamento Ambiental", "prazo": 360, "prazo_analise": 360},
    {"nome": "Licenciamento Ambiental", "tipoL": 1, "prazo": 360, "prazo_analise": 360},
    {"nome": "Licenciamento Ambiental", "tipoL": 2, "prazo": 360, "prazo_analise": 360},
    {"nome": "Licenciamento Ambiental", "tipoL": 3, "prazo": 360, "prazo_analise": 360},
    {"nome": "Licenciamento Ambiental", "tipoL": 4, "prazo": 360, "prazo_analise": 360},
    {"nome": "Licenciamento Ambiental", "tipoL": 5, "prazo": 360, "prazo_analise": 360},
    {"nome": "Licenciamento Ambiental", "tipoL": 6, "prazo": 360, "prazo_analise": 360},
    {"nome": "Licenciamento Ambiental", "tipoL": 7, "prazo": 360, "prazo_analise": 360},
    {"nome": "Licenciamento Ambiental", "tipoL": 8, "prazo": 360, "prazo_analise": 360},
    {"nome": "Licenciamento Ambiental", "tipoL": 9, "prazo": 360, "prazo_analise": 360},
    {"nome": "Licenciamento Ambiental", "tipoL": 10, "prazo": 360, "prazo_analise": 360}
]

TAXAS_PADRAO = [
    {"nome": "LP - Micro Porte",   "tipo": 1, "tipoL": 1, "valor":  80.00},
    {"nome": "LP - Pequeno Porte", "tipo": 1, "tipoL": 1, "valor": 120.00},
    {"nome": "LP - Médio Porte",   "tipo": 1, "tipoL": 1, "valor": 180.00},
    {"nome": "LP - Grande Porte",  "tipo": 1, "tipoL": 1, "valor": 240.00},
    {"nome": "LP - Macro Porte",   "tipo": 1, "tipoL": 1, "valor": 320.00},
    {"nome": "LI - Micro Porte",   "tipo": 1, "tipoL": 2, "valor": 100.00},
    {"nome": "LI - Pequeno Porte", "tipo": 1, "tipoL": 2, "valor": 150.00},
    {"nome": "LI - Médio Porte",   "tipo": 1, "tipoL": 2, "valor": 220.00},
    {"nome": "LI - Grande Porte",  "tipo": 1, "tipoL": 2, "valor": 300.00},
    {"nome": "LI - Macro Porte",   "tipo": 1, "tipoL": 2, "valor": 400.00},
    {"nome": "LO - Micro Porte",   "tipo": 1, "tipoL": 3, "valor": 100.00},
    {"nome": "LO - Pequeno Porte", "tipo": 1, "tipoL": 3, "valor": 150.00},
    {"nome": "LO - Médio Porte",   "tipo": 1, "tipoL": 3, "valor": 220.00},
    {"nome": "LO - Grande Porte",  "tipo": 1, "tipoL": 3, "valor": 300.00},
    {"nome": "LO - Macro Porte",   "tipo": 1, "tipoL": 3, "valor": 400.00},
    {"nome": "LS - Micro Porte",   "tipo": 1, "tipoL": 4, "valor":  70.00},
    {"nome": "LS - Pequeno Porte", "tipo": 1, "tipoL": 4, "valor": 100.00},
    {"nome": "LS - Médio Porte",   "tipo": 1, "tipoL": 4, "valor": 150.00},
    {"nome": "LS - Grande Porte",  "tipo": 1, "tipoL": 4, "valor": 200.00},
    {"nome": "LS - Macro Porte",   "tipo": 1, "tipoL": 4, "valor": 270.00},
    {"nome": "LOC - Micro Porte",   "tipo": 1, "tipoL": 5, "valor": 150.00},
    {"nome": "LOC - Pequeno Porte", "tipo": 1, "tipoL": 5, "valor": 200.00},
    {"nome": "LOC - Médio Porte",   "tipo": 1, "tipoL": 5, "valor": 350.00},
    {"nome": "LOC - Grande Porte",  "tipo": 1, "tipoL": 5, "valor": 500.00},
    {"nome": "LOC - Macro Porte",   "tipo": 1, "tipoL": 5, "valor": 650.00},
    {"nome": "LAR - Micro Porte",   "tipo": 1, "tipoL": 6, "valor":  90.00},
    {"nome": "LAR - Pequeno Porte", "tipo": 1, "tipoL": 6, "valor": 130.00},
    {"nome": "LAR - Médio Porte",   "tipo": 1, "tipoL": 6, "valor": 200.00},
    {"nome": "LAR - Grande Porte",  "tipo": 1, "tipoL": 6, "valor": 280.00},
    {"nome": "LAR - Macro Porte",   "tipo": 1, "tipoL": 6, "valor": 370.00},
    {"nome": "LIO - Micro Porte",   "tipo": 1, "tipoL": 7, "valor": 180.00},
    {"nome": "LIO - Pequeno Porte", "tipo": 1, "tipoL": 7, "valor": 250.00},
    {"nome": "LIO - Médio Porte",   "tipo": 1, "tipoL": 7, "valor": 400.00},
    {"nome": "LIO - Grande Porte",  "tipo": 1, "tipoL": 7, "valor": 550.00},
    {"nome": "LIO - Macro Porte",   "tipo": 1, "tipoL": 7, "valor": 720.00},
    {"nome": "LAU - Micro Porte",   "tipo": 1, "tipoL": 8, "valor":  80.00},
    {"nome": "LAU - Pequeno Porte", "tipo": 1, "tipoL": 8, "valor": 110.00},
    {"nome": "LAU - Médio Porte",   "tipo": 1, "tipoL": 8, "valor": 170.00},
    {"nome": "LAU - Grande Porte",  "tipo": 1, "tipoL": 8, "valor": 230.00},
    {"nome": "LAU - Macro Porte",   "tipo": 1, "tipoL": 8, "valor": 310.00},
    {"nome": "LR - Micro Porte",   "tipo": 1, "tipoL": 9, "valor": 100.00},
    {"nome": "LR - Pequeno Porte", "tipo": 1, "tipoL": 9, "valor": 150.00},
    {"nome": "LR - Médio Porte",   "tipo": 1, "tipoL": 9, "valor": 220.00},
    {"nome": "LR - Grande Porte",  "tipo": 1, "tipoL": 9, "valor": 300.00},
    {"nome": "LR - Macro Porte",   "tipo": 1, "tipoL": 9, "valor": 400.00},
    {"nome": "LAA - Micro Porte",   "tipo": 1, "tipoL": 10, "valor": 100.00},
    {"nome": "LAA - Pequeno Porte", "tipo": 1, "tipoL": 10, "valor": 150.00},
    {"nome": "LAA - Médio Porte",   "tipo": 1, "tipoL": 10, "valor": 220.00},
    {"nome": "LAA - Grande Porte",  "tipo": 1, "tipoL": 10, "valor": 300.00},
    {"nome": "LAA - Macro Porte",   "tipo": 1, "tipoL": 10, "valor": 400.00}
]

DADOS_ENTIDADES = [
    {
        "cidade": "Teste",
        "cnpj": "11.333.777/1111-22",
        "logradouro": "Av. Dom II",
        "bairro": "Centro",
        "numero": "144",
        "cep": "99999-999",
        "estado": "Bahia"
    }
]

@transaction.atomic
def populate_database():

    for item in DADOS_ROLES:
        role, created = Role.objects.update_or_create(
            id=item["id"],
            defaults={
                "nome": item["nome"],
                "descricao": item["descricao"]
            }
        )
        status = "Criado" if created else "Atualizado"


    for item in DADOS_ENTIDADES:
        estado_obj, created_est = Estado.objects.get_or_create(
            nome=item["estado"]
        )
        if created_est:
            pass

        cidade_obj, created_cid = Cidade.objects.get_or_create(
            nome=item["cidade"],
            estado=estado_obj
        )
        
        endereco_obj, created_end = Endereco.objects.update_or_create(
            logradouro=item["logradouro"],
            numero=item["numero"],
            cidade=cidade_obj,
            estado=estado_obj,
            defaults={
                "bairro": item["bairro"],
                "cep": item["cep"],
                "is_deleted": False
            }
        )

        nome_entidade = f"Prefeitura Municipal de {item['cidade']}"
        descricao_entidade = f"Entidade municipal. CNPJ: {item['cnpj']}"
        
        entidade_obj, created_ent = Entidade.objects.update_or_create(
            nome=nome_entidade,
            defaults={
                "descricao": descricao_entidade,
                "endereco": endereco_obj,
                "secretaria_nome": "Secretaria de Meio Ambiente", 
                "secreatria_sigla": "SEMMA",
                "prazos": PRAZOS_PADRAO,
                "taxas": TAXAS_PADRAO
            }
        )

        status_ent = "Criada" if created_ent else "Atualizada"


if __name__ == "__main__":
    try:
        Role.objects.count()
        populate_database()
    except Exception as e:
        pass

def run():
    populate_database()