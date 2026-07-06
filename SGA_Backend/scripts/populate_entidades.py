import os
import django
from django.db import transaction

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'SGA')
django.setup()

try:
    from Entidade.models import Entidade, DocumentacaoEntidade
except ImportError:
    exit(1)

TEMPLATES_DOCUMENTACAO = [
    {
        "tipo": 1,
        "documentos": [
            {"item": "Certidão Negativa de Débito Municipal", "descricao": "", "obrigatorio": False},
            {"item": "ART do Responsável Pelos Projetos Arquitetônicos", "descricao": "", "obrigatorio": False},
            {"item": "Projeto Arquitetônico Aprovado", "descricao": "Favor anexar o documento digital e entregar o projeto físico diretamente na secretaria para acompanhamento técnico. (obrigatório)", "obrigatorio": False},
            {"item": "RG e CPF do Responsável Legal", "descricao": "Documento de identificação com foto.", "obrigatorio": False},
            {"item": "TRA - Termo de Responsabilidade Ambiental", "descricao": "", "obrigatorio": False},
            {"item": "Documentação comprobatória de propriedade ou posse do imóvel", "descricao": "Atualizada - Emissão (30 dias).", "obrigatorio": False},
            {"item": "Comprovante de Endereço Atualizado", "descricao": "Água, Luz ou Telefone.", "obrigatorio": False}
        ]
    }
]

@transaction.atomic
def populate_documentacao():

    entidades = Entidade.objects.all()
    
    if not entidades.exists():
        return

    count_atualizados = 0
    count_ignorados = 0

    for entidade in entidades:
        
        if DocumentacaoEntidade.objects.filter(entidade=entidade).exists():
            count_ignorados += 1
            continue

        
        for template in TEMPLATES_DOCUMENTACAO:
            DocumentacaoEntidade.objects.create(
                tipo=template['tipo'],
                entidade=entidade,
                documentos=template['documentos']
            )
        
        count_atualizados += 1


if __name__ == "__main__":
    try:
        populate_documentacao()
    except Exception as e:
        pass

def run():
    populate_documentacao()